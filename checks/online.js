import {io as client} from 'socket.io-client'
import assert from 'node:assert/strict'
import {once} from 'node:events'
process.env.PORT='0'
const {http,io}=await import('../server.js')
if(!http.listening)await once(http,'listening')
const url='http://127.0.0.1:'+http.address().port
const sockets=[]
function join(meta){
 const c=client(url,{forceNew:true,reconnection:false})
 sockets.push(c)
 c.emit('enter',meta)
 return c
}
function waitFor(c,event,predicate){
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('Quá thời gian chờ máy chủ')),5000)
  function read(data){
   if(predicate(data)){
    clearTimeout(timer);c.off(event,read);resolve(data)
   }
  }
  c.on(event,read)
 })
}
const state=(c,predicate)=>waitFor(c,'state',predicate)
const chat=c=>waitFor(c,'chat',m=>!m.system)
try{
 assert.equal((await fetch(url)).status,200)
 const host=join({mode:'create'})
 const {id,token}=await state(host,o=>!o.ready)
 const guest=join({id})
 assert.equal((await state(guest,o=>o.ready)).side,-1)
 const incoming=chat(guest)
 host.emit('chat','  Chào bạn!  ')
 const message=await incoming
 assert.equal(message.text,'Chào bạn!')
 assert.equal(message.mine,false)
 assert.equal(message.system,false)
 host.emit('action',{type:'move',f:70,t:67})
 const moved=await state(guest,o=>o.g.moves.length===1)
 assert.equal(moved.g.b[67],5)
 host.disconnect()
 await state(guest,o=>o.offline)
 const returned=join({id,token})
 const history=waitFor(returned,'chatHistory',Array.isArray)
 const snap=await state(returned,o=>o.ready)
 assert.ok((await history).some(m=>m.mine&&m.text==='Chào bạn!'))
 assert.equal(snap.side,1)
 assert.equal(snap.g.moves.length,1)
 guest.emit('action',{type:'resign'})
 assert.equal((await state(returned,o=>o.g.result)).g.result.win,1)
 const first=join({mode:'queue'}),second=join({mode:'queue'})
 await Promise.all([state(first,o=>o.ready),state(second,o=>o.ready)])
 const reply=chat(first)
 second.emit('chat','Nước hay!')
 assert.equal((await reply).text,'Nước hay!')
 console.log('Đã kiểm tra phòng riêng, ghép ngẫu nhiên, chat, lịch sử khi vào lại, nước đi và xin thua.')
}finally{
 for(const c of sockets)c.disconnect()
 await new Promise(resolve=>io.close(resolve))
}
