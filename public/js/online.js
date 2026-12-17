// Chỉ tải thư viện khi vào phòng. Chế độ tệp cục bộ luôn dùng được khi không có mạng.
export function connect(mode,id,cb){
 let socket,closed=false,token
 function start(){
  if(closed)return
  socket=window.io({forceNew:true})
  socket.on('connect',()=>{
   try{token??=localStorage.getItem('ky.room.'+id)}catch{}
   socket.emit('enter',{mode:id?'join':mode,id,token})
  })
  socket.on('state',state=>{
   id=state.id;token=state.token
   try{
    localStorage.setItem('ky.room.'+id,token)
    if(location.search!=='?room='+id)history.replaceState(null,'','?room='+id)
   }catch{}
   cb.state(state)
  })
  socket.on('problem',cb.error)
  socket.on('emoji',cb.emoji)
  socket.on('chat',cb.chat)
  socket.on('chatHistory',cb.chatHistory)
  socket.on('chatError',cb.chatError)
  socket.on('connect_error',()=>cb.status('Chưa kết nối được máy chủ. Đang thử lại…'))
  socket.on('disconnect',reason=>cb.status(reason==='io server disconnect'?'Phòng đã mở ở cửa sổ khác.':'Mất kết nối. Đang vào lại phòng…'))
 }
 if(window.io)start()
 else{
  const script=document.createElement('script')
  script.src='/socket.io/socket.io.js';script.onload=start
  script.onerror=()=>{if(!closed)cb.error('Chế độ này cần máy chủ Cờ Tướng. Hãy mở liên kết từ máy chủ đang chạy npm start.')}
  document.head.append(script)
 }
 return {
  chat(text){
   if(!socket?.connected)return false
   socket.emit('chat',text)
   return true
  },
  send(type,info={}){if(socket?.connected)socket.emit('action',{type,...info})},
  close(){closed=true;socket?.removeAllListeners();socket?.disconnect()
   if(location.search)history.replaceState(null,'',location.pathname)
  }
 }
}
