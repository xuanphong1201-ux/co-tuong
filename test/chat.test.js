import test from 'node:test'
import assert from 'node:assert/strict'
import {lobby} from '../rooms.js'

function client(hub,meta){
 const handlers={},messages=[],errors=[]
 const socket={
  data:{},messages,errors,
  on:(name,fn)=>handlers[name]=fn,
  emit(name,data){
   if(name==='chat')messages.push(data)
   else if(name==='chatError')errors.push(data)
   else this[name]=structuredClone(data)
  },
  send:text=>handlers.chat(text),
  act:type=>handlers.action({type}),
  disconnect:()=>handlers.disconnect()
 }
 hub.connect(socket)
 handlers.enter(meta)
 return socket
}
function pair(hub){
 const a=client(hub,{mode:'create'})
 return [a,client(hub,{id:a.state.id})]
}
const texts=c=>c.messages.filter(m=>!m.system).map(m=>m.text)

test('Chat chỉ nhận chuỗi 1–200 ký tự, bỏ ký tự điều khiển, che từ tục theo từ',()=>{
 const [a,b]=pair(lobby(()=>123))
 for(const bad of [null,42,{},['a'],{text:'a',system:true},'  ','\n\x00\u0085\u202e','a'.repeat(201)])a.send(bad)
 assert.equal(a.errors.length,8)
 assert.deepEqual(texts(b),[])
 a.send('  Chào\x00 bạn!\n\x7f\u009f\u202e  ')
 assert.deepEqual(b.messages.at(-1),{mine:false,text:'Chào bạn!',at:123,system:false})
 assert.equal(a.messages.at(-1).mine,true)
 a.send('ĐỊT! Đụ, đm vcl lồn. Đụng, buổi, ccx'.normalize('NFD'))
 a.send('🙂'.repeat(200))
 a.send('<b>Chơi tiếp?</b>')
 assert.deepEqual(texts(b),['Chào bạn!','***! ***, *** *** ***. Đụng, buổi, ccx','🙂'.repeat(200),'<b>Chơi tiếp?</b>'])
})

test('Giới hạn trượt 5 tin trong 10 giây độc lập theo socket',()=>{
 let t=0
 const [a,b]=pair(lobby(()=>t))
 a.send('1')
 t=1000
 for(let i=2;i<=5;i++)a.send(String(i))
 t=9999;a.send('chặn')
 b.send('OK')
 t=10000;a.send('6');a.send('chặn tiếp')
 assert.equal(a.errors.length,2)
 assert.deepEqual(texts(b),['1','2','3','4','5','OK','6'])
 assert.deepEqual(texts(a),texts(b))
})

test('Chỉ hai người đã ghép trong cùng phòng nhận chat, kể cả ghép ngẫu nhiên',()=>{
 const hub=lobby()
 const a=client(hub,{mode:'queue'})
 a.send('đang chờ')
 const b=client(hub,{mode:'queue'}),[c,d]=pair(hub)
 const outsider=client(hub,{id:a.state.id})
 outsider.send('giả mạo')
 a.send('A');c.send('C')
 assert.deepEqual(texts(b),['A'])
 assert.deepEqual(texts(d),['C'])
 assert.equal(outsider.chatHistory,undefined)
 assert.deepEqual(outsider.messages,[])
})

test('Vào lại nhận 50 mục gần nhất kể cả tin lúc mất mạng, không phát lại cho đối thủ',()=>{
 let t=0
 const hub=lobby(()=>t),[a,b]=pair(hub)
 const {id,token}=a.state
 for(let i=0;i<55;i++){a.send(String(i));t+=2100}
 a.disconnect();b.send('Đợi mình chút')
 const c=client(hub,{id,token})
 assert.equal(c.chatHistory.length,50)
 assert.equal(c.chatHistory[0].text,'7')
 assert.equal(c.chatHistory[0].mine,true)
 assert.equal(c.chatHistory.at(-2).system,true)
 assert.equal(c.chatHistory.at(-1).text,'Đợi mình chút')
 assert.equal(c.chatHistory.at(-1).mine,false)
 assert.equal(texts(b).length,56)
 assert.match(b.messages.at(-1).text,/Đối thủ đã kết nối lại/)
 assert(!JSON.stringify(c.chatHistory).includes(token))
})

test('Thông báo hệ thống và người gửi giữ đúng danh tính khi tái đấu đổi màu',()=>{
 const hub=lobby(),[a,b]=pair(hub)
 const {id,token}=a.state
 a.send('Chào bạn!')
 b.act('draw');b.act('draw');a.act('decline');b.act('resign')
 b.act('again');a.act('again')
 assert.equal(a.state.side,-1)
 assert.deepEqual(a.messages.filter(m=>m.system).map(m=>m.text),[
  'Đối thủ đã vào phòng.','Đối thủ đã đề nghị hòa.','Đối thủ đã xin thua.',
  'Đối thủ đã mời tái đấu.','Bắt đầu ván tái đấu. Hai bên đổi màu quân.'
 ])
 a.send('Nước hay!');a.disconnect()
 assert.match(b.messages.at(-1).text,/Đối thủ đã mất kết nối/)
 const c=client(hub,{id,token})
 assert.deepEqual(c.chatHistory.filter(m=>!m.system).map(m=>m.mine),[true,true])
})
