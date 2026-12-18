import {ui} from './app.js'

const storageKey='ky.adminToken',modal=document.getElementById('modal')
let taps=[],busy=false
const request=(path,headers={},body)=>fetch('/admin/'+path,{method:'POST',headers,body,cache:'no-store'})
function logout(){
 localStorage.removeItem(storageKey)
 request('logout').catch(()=>ui.notice('Chưa thể xóa phiên trên máy chủ.'))
}
async function enter(){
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
  if(!modal.open||!document.body.classList.contains('home'))return link.remove()
  ui.screen('Phân tích thế cờ','<div id="analysis"></div>',close,'analysis')
  view=mount({...ui,root:document.getElementById('analysis'),logout:()=>{close();logout()}})
  ui.onDisplay=view.redraw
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
  const r=await request('session',token?{Authorization:'Bearer '+token}:{})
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
