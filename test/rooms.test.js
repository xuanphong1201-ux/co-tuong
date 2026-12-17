import {lobby} from '../rooms.js'
import test from 'node:test'
import assert from 'node:assert/strict'
function client(hub,mode,meta={}){
 const events={},c={data:{},on:(k,fn)=>events[k]=fn,emit:(k,v)=>c[k]=structuredClone(v),act:(type,info)=>events.action({type,...info}),disconnect:()=>events.disconnect()}
 hub.connect(c);events.enter({mode,...meta})
 return c
}
test('Phòng riêng, chống sai lượt, đồng hồ, nối lại, hòa và tái đấu',()=>{
 let t=0
 const h=lobby(()=>t),a=client(h,'create'),{id,token}=a.state,b=client(h,'join',{id})
 assert(client(h,'join',{id}).problem)
 b.act('move',{f:1,t:20});a.act('move',{f:0,t:9})
 t=1000;a.act('move',{f:70,t:67})
 assert.equal(b.state.g.moves.length,1);assert.equal(b.state.time[0],604000)
 a.disconnect();assert(b.state.offline)
 const c=client(h,'join',{id,token})
 assert.equal(c.state.side,1);assert.equal(c.state.g.b[67],5)
 c.act('draw');b.act('accept');assert.equal(c.state.g.result.win,0)
 b.act('again');c.act('again');assert.equal(c.state.side,-1)
 assert.equal(b.state.g.moves.length,0)
 t+=600000;h.tick();assert.equal(c.state.g.result.win,-1)
})
test('Ghép cặp, hủy tìm và xử thua khi mất mạng',()=>{
 let t=0
 const h=lobby(()=>t)
 client(h,'queue').disconnect()
 const a=client(h,'queue'),b=client(h,'queue')
 assert.equal(a.state.id,b.state.id)
 b.disconnect();t=60001;h.tick();assert.equal(a.state.g.result.win,1)
})
