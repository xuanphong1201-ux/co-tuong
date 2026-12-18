import test from 'node:test'
import assert from 'node:assert/strict'
import {game,legal,play,position} from '../public/js/rules.js'
import {fromFen,techniques} from '../public/js/techniques.js'
import {explainMove,liveReport,watchFor} from '../admin/live.js'
import {mount} from '../admin/extension.js'
import {arrowPath,drawArrows} from '../admin/arrows.js'
import {grade} from '../admin/position.js'

const point=i=>[70+100*(i%9),70+100*Math.floor(i/9)]
const flipped=i=>point(89-i)
test('Mã qua chân đúng hướng, Pháo và Xe đi thẳng cả trên bàn lật',()=>{
 for(const project of [point,flipped]){
  for(const [p,f,t,corner] of [[6,82,65,64],[-6,1,20,19],[6,40,29,38],[-6,40,51,42]]){
   assert.deepEqual(arrowPath({f,t,p},project),[project(f),project(corner),project(t)])
  }
  for(const m of [{p:5,f:64,t:1},{p:-5,f:19,t:22},{p:4,f:81,t:45},{p:-4,f:0,t:8}]){
   assert.deepEqual(arrowPath(m,project),[project(m.f),project(m.t)])
  }
 }
 const svg={}
 drawArrows(svg,flipped,[{line:[{p:6,f:82,t:65}]},{line:[{p:5,f:64,t:65}]}],null)
 assert.match(svg.innerHTML,/#ffda38/)
 assert.match(svg.innerHTML,/#e1edff/)
 assert.equal(svg.innerHTML.match(/<circle/g).length,2)
 drawArrows(svg,point,[{line:[{p:5,f:64,t:65}]},{line:[{p:4,f:67,t:65}]}],null)
 const heads=[...svg.innerHTML.matchAll(/translate\(([^)]+)\) rotate/g)]
 assert.equal(new Set(heads.map(m=>m[1])).size,2)
})

test('Thầy giải thích nước đối thủ trước khi tìm phương án cho bên sắp đi',()=>{
 const g=game()
 play(g,{f:70,t:67})
 const parts=[]
 const report=liveReport({kind:'local',g,mySide:1},part=>parts.push(part))
 assert.match(parts[0].opponent,/Đỏ vừa đi Pháo 2 bình 5 — đang nhắm Tốt giữa của bạn/)
 assert.equal(parts[0].label,'đang nhắm Tốt giữa của bạn')
 assert.match(report.rating,/Đỏ · /)
 assert.match(report.warnings[0],/không thể ăn lại/)
 assert.equal(report.cases.length,3)
 assert.ok(report.cases.every(c=>c.line[0].p<0))
 assert.doesNotMatch(JSON.stringify(report),/[a-i][0-9]/i)
})

test('Lý do ăn quân, chiếu, tấn công, phòng thủ và tên bí kíp',()=>{
 const g=game(),m={f:70,t:67}
 assert.match(explainMove(g.b,{f:64,t:1}),/ăn Mã Đen/)
 assert.match(explainMove(g.b,m),/đe dọa ăn Tốt giữa Đen/)
 assert.match(explainMove(g.b,{f:82,t:65}),/bảo vệ Tốt giữa, mở đường cho Xe/)
 play(g,m)
 assert.match(explainMove(g.b,{f:1,t:20}),/bảo vệ Tốt giữa/)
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
 assert.doesNotMatch(text,/[a-i][0-9]/i)
 b[49]=0
 assert.match(watchFor(b,1)[0],/đang bị chiếu/)
})
test('Không dùng tọa độ máy trong khai cuộc hoặc các thế bí kíp',()=>{
 for(const s of [1,-1]){
  const b=game().b
  for(const m of legal(b,s))assert.doesNotMatch(explainMove(b,m),/[a-i][0-9]/i)
 }
 for(const t of techniques)for(const p of t.puzzles){
  const g=game(fromFen(p.fen))
  for(const m of p.solution){
   assert.doesNotMatch(explainMove(g.b,m,g.s),/[a-i][0-9]/i)
   assert.ok(play(g,m))
  }
 }
})
test('Chấm nước vừa đi và gợi ý thay thế khi chờ',()=>{
 assert.deepEqual([0,25,90,120,251].map(grade),['Nước hay','Tốt','Thiếu chính xác','Sai lầm','Sai lầm nghiêm trọng'])
 const g=game()
 assert.ok(play(g,{f:70,t:67}))
 assert.ok(play(g,{f:1,t:20}))
 assert.ok(play(g,{f:67,t:31}))
 const report=liveReport({kind:'ai',g,mySide:1})
 assert.equal(report.cases,undefined)
 assert.match(report.rating,/Sai lầm.*nên đi ① /)
 assert.doesNotMatch(report.rating,/[a-i][0-9]/i)
 assert.equal(g.moves.length,3)
})
test('Đổi lượt, mặc định bật, xem trước, hủy kết quả cũ và ghi nhớ lựa chọn',t=>{
 const jobs=[],storage=new Map()
 class Element{
  children=[]
  parts={}
  style={}
  querySelector(q){return this.parts[q]??=new Element()}
  setAttribute(k,v){this[k]=v}
  matches(){return false}
  append(...els){this.children.push(...els)}
  before(el){this.rail=el}
  replaceChildren(){this.children=[];this.innerHTML=''}
  remove(){this.removed=true}
  getBoundingClientRect(){return {top:0,bottom:0}}
  addEventListener(key,f){this[key]=f}
  removeEventListener(key){delete this[key]}
 }
 const globals={
  document:{head:new Element(),createElement:()=>new Element(),createElementNS:()=>new Element()},
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  ResizeObserver:class{observe(){}disconnect(){}},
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
 const canvas=new Element(),board=new Element(),table=new Element(),toolbar=new Element()
 canvas.parentElement=board;board.parentElement=table
 const surface={toolbar,canvas,point,hit:()=>82}
 let reviewed
 const panel=mount(surface,null,{openReview:data=>{reviewed=data}}),toggle=toolbar.children[0],body=table.rail,svg=board.children[0]
 const position={g:game(),kind:'local',mySide:1}
 panel.update(position)
 assert.equal(jobs.length,1)
 assert.equal(toggle['aria-pressed'],'true')
 assert.equal(body.hidden,false)
 const choices={cases:[{name:'Mã 8 tiến 7',why:'Bảo vệ Tốt',risk:'an toàn',line:[{f:82,t:65,p:6},{f:7,t:24,p:-6}]},
  {name:'Mã 2 tiến 3',why:'Mở đường cho Xe',line:[{f:88,t:69,p:6}]}]}
 jobs[0].send(choices)
 assert.match(svg.innerHTML,/#e1edff/)
 const cases=body.querySelector('.live-cases')
 const level=body.querySelector('select')
 assert.equal(level.value,'full')
 level.value='short'
 level.onchange()
 assert.equal(storage.get('ky.live.detail'),'short')
 assert.match(cases.children[0].children[0].textContent,/① Mã 8 tiến 7/)
 cases.children[0].onclick()
 assert.match(svg.innerHTML,/opacity="0.56"/)
 assert.doesNotMatch(svg.innerHTML,/#e1edff/)
 assert.equal(position.g.moves.length,0)
 canvas.pointerdown({isPrimary:true})
 jobs[0].send(choices)
 assert.equal(svg.innerHTML,'')
 const g=game()
 play(g,{f:70,t:67})
 panel.update({g,kind:'local',mySide:-1})
 assert.ok(jobs[0].stopped)
 jobs[0].send(null)
 assert.equal(cases.children.length,0)
 jobs[1].send({opponent:'Đỏ vừa đi Pháo 2 bình 5',label:'Nhắm Tốt giữa',warnings:['Coi chừng!'],rating:'Nước hay!'})
 assert.match(svg.innerHTML,/#ff5149/)
 assert.equal(body.querySelector('.live-warning').textContent,'Coi chừng!')
 assert.equal(body.querySelector('.live-current').children.length,2)
 assert.equal(body.querySelector('.live-history').children.length,2)
 jobs[1].send(choices)
 surface.onSelect(1)
 assert.equal(svg.innerHTML,'')
 const record={moves:g.moves},rows=[{}]
 jobs[1].send({summary:{title:'Vì sao thắng',lines:['Lượt 1'],index:0,lesson:'Nhìn đường chiếu.'},record,rows})
 const review=body.querySelector('.live-current').children.at(-1)
 assert.equal(review.textContent,'Xem lại ván')
 review.onclick()
 assert.deepEqual(reviewed,{record,rows,index:0})
 toggle.onclick()
 assert.equal(body.hidden,true)
 assert.ok(jobs.every(j=>j.stopped))
 panel.destroy()
 assert.ok(toggle.removed&&body.removed&&svg.removed)
 const again=mount(surface)
 again.update(position)
 assert.equal(table.rail.hidden,true)
 assert.equal(jobs.length,2)
 toolbar.children.at(-1).onclick()
 assert.equal(table.rail.hidden,false)
 assert.equal(jobs.length,3)
 again.destroy()
 assert.ok(jobs.at(-1).stopped)
})
