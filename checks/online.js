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
function state(c,predicate){
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('Quá thời gian chờ máy chủ')),5000)
  function read(data){
   if(predicate(data)){
    clearTimeout(timer);c.off('state',read);resolve(data)
   }
  }
  c.on('state',read)
 })
}
try{
 assert.equal((await fetch(url)).status,200)
 const host=join({mode:'create'})
 const {id,token}=await state(host,o=>!o.ready)
 const guest=join({id})
 assert.equal((await state(guest,o=>o.ready)).side,-1)
 host.emit('action',{type:'move',f:70,t:67})
 const moved=await state(guest,o=>o.g.moves.length===1)
 assert.equal(moved.g.b[67],5)
 host.disconnect()
 await state(guest,o=>o.offline)
 const returned=join({id,token})
 const snap=await state(returned,o=>o.ready)
 assert.equal(snap.side,1)
 assert.equal(snap.g.moves.length,1)
 guest.emit('action',{type:'resign'})
 assert.equal((await state(returned,o=>o.g.result)).g.result.win,1)
 console.log('Đã kiểm tra liên kết phòng, nước đi, vào lại và xin thua.')
}finally{
 for(const c of sockets)c.disconnect()
 await new Promise(resolve=>io.close(resolve))
}
