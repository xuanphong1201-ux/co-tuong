import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {once} from 'node:events'
import {runInNewContext} from 'node:vm'
import express from 'express'
import {adminRoutes} from '../admin-auth.js'

async function setup(t,key='test-only'){
 let now=Date.now()
 const app=express()
 app.use('/admin',adminRoutes(key,()=>now))
 const server=app.listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>server.close())
 const send=(path,opts)=>fetch('http://127.0.0.1:'+server.address().port+'/admin/'+path,opts)
 const login=code=>send('login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code})})
 const get=(token,path='admin.js')=>send(path,{headers:{Authorization:'Bearer '+token}})
 return {send,login,get,tick:ms=>{now+=ms}}
}

test('Mã quản trị và tất cả tệp riêng đều cần xác thực',async t=>{
 const {send,get,login}=await setup(t)
 assert.equal((await login('sai')).status,401)
 const res=await login('test-only')
 assert.equal(res.status,200)
 const {token}=await res.json()
 for(const file of ['admin.js','admin.css','worker.js','search.js','position.js','review.js','tactics.js','verify.js','library.js','cases.js','companion.js','extension.js','arrows.js','live.js','live.css','book.js','engine.js','coach.js','puzzles.js']){
  assert.equal((await send(file)).status,403)
  const r=await get(token,file)
  assert.equal(r.status,200)
  assert.match(r.headers.get('cache-control'),/no-store/)
  assert.ok((await r.text()).length>0)
 }
 const session=await send('session',{method:'POST',headers:{Authorization:'Bearer '+token}})
 assert.equal(session.status,204)
 const cookie=session.headers.get('set-cookie')
 assert.match(cookie,/HttpOnly/)
 assert.equal((await send('admin.js',{headers:{cookie:cookie.split(';')[0]}})).status,200)
 assert.match((await send('logout',{method:'POST'})).headers.get('set-cookie'),/ky_admin=;/)
 assert.doesNotMatch(readFileSync('public/offline.js','utf8'),/admin\.js|Mã quản trị|Phân tích thế cờ|ky\.adminToken/)
})
test('Ván thường chỉ nạp tiện ích sau khi xác minh, bỏ phiên cũ khi rời bàn',async()=>{
 const main=readFileSync('public/js/main.js','utf8')
 for(const file of ['public/js/app.js','public/js/main.js','public/offline.js','public/css/main.css','public/index.html']){
  assert.doesNotMatch(readFileSync(file,'utf8'),/Thầy kèm|Đánh kèm AI|Ẩn gợi ý đến khi bấm|Trường hợp 1|companion|liveReport|ky\.live\./i)
 }
 const code=main.replace(/^import .*$/m,'').replace("import('/admin/extension.js')",'load()')
 const hooks={},requests=[],events={},updates=[]
 let token,status=403,loads=0,closed=0,expire
 const surface={current:()=>42}
 runInNewContext(code,{
  ui:{hooks},window:{addEventListener:(k,f)=>events[k]=f},
  document:{getElementById(){},addEventListener(){}},
  clearTimeout(){},setTimeout(fn){expire=fn},
  localStorage:{getItem:()=>token},
  fetch:async(path,opts)=>{
   requests.push([path,opts.headers.Authorization])
   return {status,headers:{get:()=>new Date().toUTCString()}}
  },
  load:async()=>{loads++;return {mount:()=>({update:p=>updates.push(p),destroy(){closed++}})}}
 })
 await hooks.onGame(surface)
 assert.deepEqual(requests,[])
 assert.equal(loads,0)
 token=Date.now()+60000+'.test'
 await hooks.onGame(surface)
 assert.deepEqual(requests,[['/admin/session','Bearer '+token]])
 assert.equal(loads,0)
 status=204
 const pending=hooks.onGame(surface)
 await hooks.onGame(null)
 await pending
 assert.equal(loads,0)
 await hooks.onGame(surface)
 assert.equal(loads,1)
 assert.deepEqual(updates,[42])
 status=403
 await expire()
 assert.equal(closed,1)
 assert.equal(loads,1)
 assert.equal(hooks.onPositionChange,null)
})
test('Chặn lần thử thứ sáu trong 10 phút',async t=>{
 const {login,tick}=await setup(t)
 for(let i=0;i<5;i++)assert.equal((await login('x')).status,401)
 assert.equal((await login('test-only')).status,429)
 tick(600000)
 assert.equal((await login('test-only')).status,200)
})
test('Từ chối chữ ký, hạn dùng bị sửa và mã hết hạn sau 30 ngày',async t=>{
 const {login,get,tick}=await setup(t)
 const {token}=await (await login('test-only')).json()
 assert.equal((await get('9'+token.slice(1))).status,403)
 assert.equal((await get(token.slice(0,-1)+(token.endsWith('a')?'b':'a'))).status,403)
 tick(30*86400000-1)
 assert.equal((await get(token)).status,200)
 tick(1)
 assert.equal((await get(token)).status,403)
})
test('Tắt quản trị khi thiếu ADMIN_KEY',async t=>{
 const {login,send}=await setup(t,'')
 assert.equal((await login('')).status,503)
 assert.equal((await send('session',{method:'POST'})).status,503)
 assert.equal((await send('admin.js')).status,403)
})

test('Kiểm tra điều kiện mở hộp thoại và từ chối đường dẫn cũ',async()=>{
 const code=readFileSync('public/js/main.js','utf8').replace(/^import .*$/m,'')
 function menu(search,status){
  let click,time=0
  const modal={},form={querySelector:()=>({})},requests=[]
  const ui={dialog(title,body){Object.assign(modal,{title,body,open:true})}}
  const document={
   body:{classList:{contains:name=>name==='home'}},
   getElementById:id=>id==='modal'?modal:form,
   addEventListener:(name,fn)=>{if(name==='click')click=fn}
  }
  runInNewContext(code,{ui,document,performance:{now:()=>time},location:{search},URLSearchParams,
   localStorage:{getItem:()=>null,removeItem(){}},
   fetch:async url=>{requests.push(url);return {status,ok:false}}
  })
  return {modal,requests,tap(ms=180,hit=true){
   time+=ms
   click({target:{closest:q=>hit&&q==='.home .logo h1'}})
  }}
 }
 const a=menu('',403)
 for(let i=0;i<6;i++)a.tap()
 assert.equal(a.requests.length,0)
 a.tap(3100)
 const slow=menu('',403)
 for(let i=0;i<7;i++)slow.tap(670)
 assert.equal(slow.requests.length,0)
 const interrupted=menu('',403)
 for(let i=0;i<6;i++)interrupted.tap()
 interrupted.tap(100,false)
 interrupted.tap()
 assert.equal(interrupted.requests.length,0)
 const b=menu('?admin',503)
 await new Promise(resolve=>setImmediate(resolve))
 assert.deepEqual(a.requests,['/admin/session'])
 assert.equal(a.modal.title,'Mã quản trị')
 assert.match(a.modal.body,/type="password"/)
 assert.deepEqual(b.requests,[])
 assert.equal(b.modal.open,undefined)
})
