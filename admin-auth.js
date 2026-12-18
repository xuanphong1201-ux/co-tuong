import express from 'express'
import {createHash,createHmac,timingSafeEqual} from 'node:crypto'
import {fileURLToPath} from 'node:url'

const lifetime=30*86400000,windowMs=10*60000
const digest=text=>createHash('sha256').update(text).digest()
const cookie='ky_admin'

export function adminRoutes(key=process.env.ADMIN_KEY,now=Date.now){
 const router=express.Router(),attempts=new Map()
 const enabled=!!key?.trim()
 const expected=digest(key||'')
 const secret=createHmac('sha256',expected).update('ky/admin/v1').digest()
 const sign=payload=>createHmac('sha256',secret).update(payload).digest('base64url')
 function valid(token){
  if(!enabled||!/^\d{13}\.[\w-]{43}$/.test(token))return false
  const [expiry,mac]=token.split('.')
  return timingSafeEqual(Buffer.from(sign(expiry)),Buffer.from(mac))&&Number(expiry)>now()
 }
 // A path-scoped session cookie lets native module imports and Workers authenticate
 // without including the localStorage credential in URLs or access logs.
 const options=req=>({path:'/admin',httpOnly:true,sameSite:'strict',secure:req.secure})
 router.use((req,res,next)=>{
  res.set('Cache-Control','private, no-store')
  res.set('Cross-Origin-Resource-Policy','same-origin')
  next()
 })
 router.post('/logout',(req,res)=>res.clearCookie(cookie,options(req)).sendStatus(204))
 router.post('/login',express.json({limit:'4kb'}),(req,res)=>{
  if(!enabled)return res.sendStatus(503)
  const time=now()
  for(const [ip,list] of attempts){
   if(list.at(-1)<=time-windowMs)attempts.delete(ip)
   else break
  }
  const recent=(attempts.get(req.ip)||[]).filter(t=>t>time-windowMs)
  if(recent.length>=5){
   res.set('Retry-After',String(Math.ceil((recent[0]+windowMs-time)/1000)))
   return res.sendStatus(429)
  }
  const code=req.body?.code
  if(typeof code!=='string'||!timingSafeEqual(expected,digest(code))){
   attempts.delete(req.ip)
   attempts.set(req.ip,[...recent,time])
   return res.sendStatus(401)
  }
  attempts.delete(req.ip)
  const expiry=String(time+lifetime),token=expiry+'.'+sign(expiry)
  res.cookie(cookie,token,options(req)).json({token})
 })
 const bearer=req=>req.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1]
 router.post('/session',(req,res)=>{
  if(!enabled)return res.sendStatus(503)
  const token=bearer(req)
  if(!valid(token))return res.sendStatus(403)
  res.cookie(cookie,token,options(req)).sendStatus(204)
 })
 router.use((req,res,next)=>{
  const token=req.get('authorization')?bearer(req):req.get('cookie')?.match(/(?:^|;\s*)ky_admin=([^;]+)/)?.[1]
  if(!valid(token))return res.sendStatus(403)
  next()
 })
 router.use(express.static(fileURLToPath(new URL('./admin/',import.meta.url)),{index:false,redirect:false}))
 router.use((err,req,res,next)=>res.sendStatus(err.status===413?413:400))
 return router
}
