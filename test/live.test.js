import test from 'node:test'
import assert from 'node:assert/strict'
import {game,play,position} from '../public/js/rules.js'
import {fromFen,techniques} from '../public/js/techniques.js'
import {explainMove,liveReport,watchFor} from '../admin/live.js'
import {mount} from '../admin/extension.js'
import {grade} from '../admin/position.js'

test('Lý do ăn quân, chiếu, tấn công, phòng thủ và tên bí kíp',()=>{
 const g=game(),m={f:70,t:67}
 assert.match(explainMove(g.b,{f:64,t:1}),/ăn Mã Đen/)
 assert.match(explainMove(g.b,m),/đe dọa ăn Tốt Đen/)
 play(g,m)
 assert.match(explainMove(g.b,{f:1,t:20},'Đối thủ'),/Đối thủ đi Mã 2 tiến 3 để bảo vệ Tốt Đen/)
 const p=techniques[15].puzzles[0],b=fromFen(p.fen)
 const text=explainMove(b,p.solution[0])
 assert.match(text,/chiếu bí/)
 assert.match(text,/Trùng pháo/)
 assert.match(watchFor(b,-1).join(' '),/chiếu bí ngay/)
 const two=fromFen('1C2ka3/9/9/3H5/9/9/9/9/9/3K5')
 assert.match(watchFor(two,-1)[0],/chiếu bí trong hai nước/)
})
test('Cảnh báo bị chiếu, bắt đôi và mất quân không ăn lại được',()=>{
 const b=position({4:-1,85:1,49:7,40:-4,38:6,42:5})
 const text=watchFor(b,1).join(' ')
 assert.match(text,/bắt đôi/)
 assert.match(text,/không thể ăn lại/)
 b[49]=0
 assert.match(watchFor(b,1)[0],/đang bị chiếu/)
})
test('Chấm nước vừa đi và nhắc lại ý đồ của đối thủ khi chờ',()=>{
 assert.deepEqual([0,25,90,120,251].map(grade),['Nước hay','Tốt','Thiếu chính xác','Sai lầm','Sai lầm nghiêm trọng'])
 const g=game()
 assert.ok(play(g,{f:70,t:67}))
 assert.ok(play(g,{f:1,t:20}))
 assert.ok(play(g,{f:67,t:31}))
 const report=liveReport({kind:'ai',g,mySide:1})
 assert.equal(report.cases,undefined)
 assert.match(report.opponent,/Đối thủ đi Mã 2 tiến 3 để/)
 assert.match(report.rating.detail,/Tốt hơn, hãy đi/)
 assert.equal(g.moves.length,3)
})
test('Đổi lượt hủy Worker, bỏ kết quả cũ, chỉ xem trước và ghi nhớ lựa chọn',t=>{
 const jobs=[],storage=new Map(),arrows=[]
 class Element{
  children=[]
  parts={}
  querySelector(q){return this.parts[q]??=new Element()}
  setAttribute(k,v){this[k]=v}
  append(el){this.children.push(el)}
  prepend(el){this.children.unshift(el)}
  replaceChildren(){this.children=[]}
  remove(){this.removed=true}
  get childElementCount(){return this.children.length}
  getBoundingClientRect(){return {top:0}}
 }
 const globals={
  document:{head:new Element(),createElement:()=>new Element()},
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  Worker:class{
   postMessage(data){this.data=data;jobs.push(this)}
   terminate(){this.stopped=true}
   send(data){this.onmessage({data})}
  }
 }
 for(const [k,value] of Object.entries(globals)){
  const old=Object.getOwnPropertyDescriptor(globalThis,k)
  Object.defineProperty(globalThis,k,{configurable:true,value})
  t.after(()=>{if(old)Object.defineProperty(globalThis,k,old);else delete globalThis[k]})
 }
 const host=new Element(),toolbar=new Element(),surface={toolbar,host,preview:m=>arrows.push(m)}
 const panel=mount(surface),toggle=toolbar.children[0],body=host.children[0]
 const position={g:game(),kind:'local',mySide:1}
 panel.update(position)
 assert.equal(jobs.length,0)
 toggle.onclick()
 const g=game()
 play(g,{f:70,t:67})
 panel.update({g,kind:'local',mySide:-1})
 assert.ok(jobs[0].stopped)
 jobs[0].send(null)
 const cases=body.querySelector('.live-cases'),hidden=body.querySelector('input')
 assert.equal(cases.childElementCount,0)
 hidden.checked=true;hidden.onchange()
 const move={f:1,t:20}
 jobs[1].send({warnings:[],cases:[{move,why:'Bảo vệ Tốt',continuation:'Nếu đối thủ đáp…'}]})
 assert.equal(cases.hidden,true)
 body.querySelector('.live-reveal').onclick()
 assert.equal(cases.hidden,false)
 cases.children[0].onclick()
 assert.deepEqual(arrows,[move])
 assert.equal(g.moves.length,1)
 panel.update(position)
 assert.equal(arrows.at(-1),null)
 panel.destroy()
 assert.ok(jobs.every(j=>j.stopped))
 assert.ok(toggle.removed&&body.removed)
 const again=mount(surface)
 again.update(position)
 assert.equal(host.children[0].hidden,false)
 assert.equal(host.children[0].querySelector('input').checked,true)
 toolbar.children.at(-1).onclick()
 assert.equal(host.children[0].hidden,true)
 assert.ok(jobs.at(-1).stopped)
 again.destroy()
})
