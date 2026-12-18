import {ui} from './app.js'

const storageKey='ky.adminToken',modal=document.getElementById('modal')
let taps=[],busy=false
const request=(path,headers={},body)=>fetch('/admin/'+path,{method:'POST',headers,body,cache:'no-store'})
const verify=token=>request('session',token?{Authorization:'Bearer '+token}:{})
// The optional module may finish loading after a game has already changed.
if(ui.hooks){
 let active,version=0,view,timer
 function clear(){
  clearTimeout(timer)
  if(view)ui.hooks.onPositionChange=null
  view?.destroy()
  view=null
 }
 async function attach(surface){
  const id=++version
  active=surface
  clear()
  if(!surface)return
  try{
   const token=localStorage.getItem(storageKey)
   if(!token)return
   const current=()=>id===version&&token===localStorage.getItem(storageKey)
   const r=await verify(token)
   if(!current()||r.status!==204)return
   const expires=Number(token.split('.')[0])
   const remaining=expires-(Date.parse(r.headers.get('Date'))||Date.now())
   if(!(remaining>0))return
   timer=setTimeout(()=>attach(surface),Math.min(remaining,2147483647))
   const {mount}=await import('/admin/extension.js')
   if(!current())return
   // A module request can fail after a server restart or key rotation.
   view=mount(surface,async()=>{
    const response=await verify(token).catch(()=>null)
    if(id===version&&response?.status!==204)clear()
   },{card:ui.card,openReview:async data=>{
    if(!current()||!surface.current().g.result)return
    try{
     const res=await verify(token)
     if(!current()||res.status!==204||!surface.current().g.result)return
     await enter(data,current)
    }catch{ui.notice('Không thể mở ván. Hãy kiểm tra kết nối.')}
   }})
   ui.hooks.onPositionChange=view.update
   view.update(surface.current())
  }catch{if(id===version)clear()}
 }
 ui.hooks.onGame=attach
 window.addEventListener('storage',e=>{if(active&&(!e.key||e.key===storageKey))attach(active)})
 window.addEventListener('online',()=>{if(active)attach(active)})
 window.addEventListener('pageshow',e=>{if(active&&e.persisted)attach(active)})
}
function logout(){
 localStorage.removeItem(storageKey)
 request('logout').catch(()=>ui.notice('Chưa thể xóa phiên trên máy chủ.'))
}
async function enter(review,valid){
 const link=document.createElement('link')
 link.rel='stylesheet'
 link.href='/admin/admin.css'
 const styles=new Promise((resolve,reject)=>{link.onload=resolve;link.onerror=reject})
 document.head.append(link)
 let view
 function close(){
  ui.onDisplay=null
  view?.destroy()
  link.remove()
  ui.home()
 }
 try{
  const [{mount}]=await Promise.all([import('/admin/admin.js'),styles])
  if(review){
   if(!valid())return link.remove()
   ui.home()
  }else if(!modal.open||!document.body.classList.contains('home'))return link.remove()
  ui.screen('Phân tích thế cờ','<div id="analysis"></div>',close,'analysis')
  view=mount({...ui,root:document.getElementById('analysis'),logout:()=>{close();logout()}})
  ui.onDisplay=view.redraw
  if(review)view.openReview(review)
 }catch{
  if(!document.body.classList.contains('home'))close()
  link.remove()
  ui.notice('Không tải được bàn phân tích. Hãy tải lại trang.')
 }
}
function message(text){
 ui.dialog('Mã quản trị','<p>'+text+'</p>')
}
async function promptCode(){
 if(busy||modal.open)return
 busy=true
 message('Đang kiểm tra phiên…')
 try{
  const token=localStorage.getItem(storageKey)
  const r=await verify(token)
  if(!modal.open)return
  if(r.ok)return await enter()
  if(r.status===503)return message('Chế độ quản trị đang tắt. Máy chủ chưa đặt ADMIN_KEY.')
  if(r.status!==403)throw Error()
  localStorage.removeItem(storageKey)
  ui.dialog('Mã quản trị',`<form id="login" class="stack">
   <input type="password" aria-label="Mã quản trị" autocomplete="current-password" required autofocus>
   <small role="alert"></small><button class="primary">Đăng nhập</button></form>`)
  const form=document.getElementById('login'),input=form.querySelector('input')
  form.onsubmit=async e=>{
   e.preventDefault()
   const submit=form.querySelector('button'),error=form.querySelector('small')
   if(submit.disabled)return
   submit.disabled=true
   try{
    const res=await request('login',{'Content-Type':'application/json'},JSON.stringify({code:input.value}))
    input.value=''
    if(!form.isConnected||!modal.open)return
    if(res.ok){
     localStorage.setItem(storageKey,(await res.json()).token)
     return await enter()
    }
    if(res.status===503)return message('Chế độ quản trị đang tắt.')
    error.textContent=res.status===429?'Quá nhiều lần thử. Thử lại sau '+res.headers.get('Retry-After')+' giây.':'Mã quản trị không đúng.'
    input.focus()
   }catch{error.textContent='Không thể đăng nhập. Kiểm tra kết nối và quyền lưu trữ.'}
   finally{submit.disabled=false}
  }
 }catch{if(modal.open)message('Không thể kết nối máy chủ hoặc truy cập bộ nhớ trình duyệt.')}
 finally{busy=false}
}
document.addEventListener('click',e=>{
 if(!e.target.closest('.home .logo h1')){taps=[];return}
 const now=performance.now()
 taps=taps.filter(t=>now-t<=4000)
 taps.push(now)
 if(taps.length===7){taps=[];promptCode()}
})
