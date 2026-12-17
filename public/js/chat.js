import {sound} from './audio.js'

const phrases=['Chào bạn!','Nước hay!','Đợi mình chút','Chơi thêm ván nữa?','Cảm ơn ván cờ!']
const $=id=>document.getElementById(id)

// Only static controls go in the game template. All room content is plain text.
export const chatPanel=`<dialog id="chat" aria-labelledby="chatTitle">
 <header><h3 id="chatTitle">Trò chuyện</h3>
  <label><input type="checkbox" id="chatMute">Tắt chat đối thủ</label>
  <button id="chatClose" aria-label="Đóng trò chuyện" autofocus>×</button>
 </header>
 <div id="chatLog" role="log" aria-label="Tin nhắn trong phòng" tabindex="0"></div>
 <div id="chatError" role="status"></div>
 <div id="phrases" aria-label="Gửi nhanh"></div>
 <form id="chatForm">
  <input type="text" id="chatText" placeholder="Nhập tin nhắn…" aria-label="Tin nhắn, tối đa 200 ký tự" autocomplete="off" enterkeyhint="send">
  <button class="primary" type="submit">Gửi</button>
 </form>
</dialog>`

export function createChat(connection,id){
 const key='ky.chatMute.'+id
 let muted=false,messages=[],unread=0,panel,log,input,bubble,timer,lastDraft=''
 try{muted=sessionStorage.getItem(key)==='1'}catch{}
 const time=new Intl.DateTimeFormat('vi-VN',{hour:'2-digit',minute:'2-digit'})
 const opponent=m=>!m.system&&!m.mine

 function badge(){
  $('unread').textContent=unread?String(unread):''
 }
 function row(m){
  const line=document.createElement('p'),stamp=document.createElement('time')
  line.className=m.system?'system':m.mine?'mine':'theirs'
  line.textContent=m.text
  stamp.textContent=time.format(m.at)
  line.append(stamp)
  return line
 }
 function refresh(){
  log.replaceChildren(...messages.filter(m=>!muted||!opponent(m)).map(row))
  log.scrollTop=log.scrollHeight
 }
 function receive(m){
  messages.push(m)
  if(messages.length>50)messages.shift()
  if(muted&&opponent(m))return
  if(panel.open){
   const follow=m.mine||log.scrollHeight-log.scrollTop-log.clientHeight<32
   log.append(row(m))
   if(log.childElementCount>50)log.firstChild.remove()
   if(follow)log.scrollTop=log.scrollHeight
  }else if(opponent(m)){
   unread++;badge()
   bubble.textContent=m.text
   clearTimeout(timer)
   timer=setTimeout(()=>bubble.textContent='',3000)
   sound('chat')
  }
 }
 function error(text){
  $('chatError').textContent=text
  if(!input.value)input.value=lastDraft
 }
 function send(text,typed){
  lastDraft=''
  text=text.trim().normalize('NFC')
  if(!text)return
  if([...text].length>200)return error('Tin nhắn tối đa 200 ký tự.')
  if(!connection.chat(text))return error('Mất kết nối. Hãy thử lại khi vào lại phòng.')
  $('chatError').textContent=''
  if(typed){lastDraft=text;input.value='';input.focus()}
 }
 // Keep the composer above the software keyboard when only the visual viewport shrinks.
 const viewport=window.visualViewport
 function fit(){
  if(!viewport)return
  panel.style.bottom=Math.max(0,window.innerHeight-viewport.height-viewport.offsetTop)+'px'
  panel.style.maxHeight=Math.floor(viewport.height*.83)+'px'
 }
 function open(){
  unread=0;badge()
  clearTimeout(timer);bubble.textContent=''
  fit()
  viewport?.addEventListener('resize',fit)
  viewport?.addEventListener('scroll',fit)
  panel.showModal()
  refresh()
  if(matchMedia('(pointer:fine)').matches)input.focus()
 }
 function detach(){
  viewport?.removeEventListener('resize',fit)
  viewport?.removeEventListener('scroll',fit)
 }
 function close(){
  clearTimeout(timer);bubble.textContent=''
  detach()
  panel.close()
 }
 function mount(seat){
  panel=$('chat');log=$('chatLog');input=$('chatText')
  bubble=document.createElement('div')
  bubble.className='chatBubble'
  bubble.setAttribute('role','status')
  seat.append(bubble)
  panel.onclose=detach
  panel.onclick=e=>{if(e.target===panel&&e.clientY<panel.getBoundingClientRect().top)close()}
  $('chatClose').onclick=close
  $('chatMute').checked=muted
  $('chatMute').onchange=e=>{
   muted=e.target.checked
   try{sessionStorage.setItem(key,muted?'1':'0')}catch{}
   refresh()
  }
  for(const text of phrases){
   const button=document.createElement('button')
   button.textContent=text
   button.onclick=()=>send(text,false)
   $('phrases').append(button)
  }
  $('chatForm').onsubmit=e=>{e.preventDefault();send(input.value,true)}
  input.oninput=()=>$('chatError').textContent=''
 }
 return {mount,badge,open,close,receive,error,restore(list){
  messages=list
  if(panel.open)refresh()
 }}
}
