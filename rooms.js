import {randomBytes} from 'node:crypto'
import {game,play} from './public/js/rules.js'

// Không truyền mã nhận diện của người chơi cho đối thủ.
export function lobby(now=Date.now){
 const rooms=new Map()
 let waiting=null
 function room(){
  let id
  do{id=randomBytes(4).toString('hex').toUpperCase()}while(rooms.has(id))
  const r={id,seats:[],g:game(),time:[600000,600000],offer:0,again:[],stamp:now()}
  rooms.set(id,r)
  return r
 }
 function charge(r){
  if(r.seats.length<2||r.g.result)return
  const i=r.g.s===1?0:1,t=now()
  r.time[i]=Math.max(0,r.time[i]-(t-r.stamp));r.stamp=t
  const lost=r.seats.findIndex(a=>!a.socket&&t-a.gone>=60000)
  if(!r.time[i])r.g.result={win:-r.g.s,why:'Hết giờ'}
  else if(lost>=0)r.g.result={win:lost===0?-1:1,why:'Mất kết nối quá 60 giây'}
 }
 function sync(r){
  if(r.again.length===2&&r.seats.every(q=>q.socket)){
   r.seats.reverse()
   Object.assign(r,{g:game(),time:[600000,600000],stamp:now(),again:[],offer:0})
  }
  charge(r)
  r.seats.forEach(({socket,token},i)=>socket?.emit('state',{
   id:r.id,token,side:i?-1:1,ready:r.seats.length===2,
   offline:r.seats.some(a=>!a.socket),g:{...r.g,keys:undefined},time:r.time,
   offer:r.offer,again:r.again
  }))
 }
 function sit(r,socket,seat){
  if(!seat){
   seat={token:randomBytes(24).toString('hex')}
   r.seats.push(seat)
   r.stamp=now()
  }else{
   charge(r)
   if(seat.socket){seat.socket.data.r=null;seat.socket.disconnect(true)}
  }
  socket.data.r=r;seat.socket=socket;sync(r)
 }
 function connect(socket){
  socket.on('enter',data=>{
   if(socket.data.r||waiting===socket)return
   if(data?.mode==='create')return sit(room(),socket)
   if(data?.mode==='queue'){
    if(!waiting){waiting=socket;return}
    const other=waiting;waiting=null
    const r=room()
    sit(r,other);sit(r,socket);return
   }
   const r=rooms.get(data?.id)
   if(!r)return socket.emit('problem','Phòng không tồn tại hoặc đã đóng.')
   const a=r.seats.find(q=>q.token===data.token)
   if(!a&&r.seats.length>=2)return socket.emit('problem','Phòng đã đủ hai người chơi.')
   sit(r,socket,a)
  })
  socket.on('action',a=>{
   const r=socket.data.r
   if(!r||r.seats.length<2||!a)return
   const i=r.seats.findIndex(p=>p.socket===socket)
   if(i<0)return
   const s=i?-1:1
   const finished=!!r.g.result
   charge(r)
   if(!finished&&r.g.result)return sync(r)
   if(a.type==='emoji'&&['👍','👏','😅','🤝','🔥','😮'].includes(a.value)){
    if(now()-(socket.data.sent??-Infinity)>800){
     socket.data.sent=now();r.seats[1-i].socket?.emit('emoji',a.value)
    }
    return
   }
   if(r.g.result){
    if(a.type==='again'&&!r.again.includes(s)){
     r.again.push(s)
    }
   }else if(a.type==='resign')r.g.result={win:-s,why:'Xin thua'}
   else if(a.type==='draw'&&!r.offer)r.offer=s
   else if(a.type==='accept'&&r.offer===-s)r.g.result={win:0,why:'Hai bên đồng ý hòa'}
   else if(a.type==='decline'&&r.offer===-s)r.offer=0
   else if(a.type==='move'&&s===r.g.s&&play(r.g,a)){
    r.time[i]+=5000
    if(r.offer===-s)r.offer=0
   }else return
   sync(r)
  })
  socket.on('disconnect',()=>{
   if(waiting===socket)waiting=null
   const r=socket.data.r,seat=r?.seats.find(p=>p.socket===socket)
   if(!seat)return
   seat.gone=now();seat.socket=null;sync(r)
  })
 }
 function tick(){
  for(const r of rooms.values()){
   if(r.seats.every(a=>!a.socket&&now()-a.gone>300000))rooms.delete(r.id)
   else if(!r.g.result&&r.seats.length===2)sync(r)
  }
 }
 return {connect,tick}
}
