import test from 'node:test'
import assert from 'node:assert/strict'
import {Worker} from 'node:worker_threads'
import {caseCards} from '../admin/cases.js'
import {feedbackFor} from '../admin/search.js'
import {game,play} from '../public/js/rules.js'
import {techniques,fromFen} from '../public/js/techniques.js'

// Adapt just the message boundary. The implementation inside the thread is
// the same ES module loaded by the browser.
function run(data,complete){
 const entry=new URL('../admin/worker.js',import.meta.url)
 const code=`const {parentPort}=require('node:worker_threads')
 globalThis.self=globalThis
 globalThis.postMessage=value=>parentPort.postMessage(value)
 import(${JSON.stringify(entry.href)}).then(()=>parentPort.on('message',data=>self.onmessage({data})))`
 const worker=new Worker(code,{eval:true})
 return new Promise((resolve,reject)=>{
  const messages=[]
  worker.on('error',reject)
  worker.on('message',message=>{
   messages.push(message)
   if(complete(message,messages))resolve(messages)
  })
  worker.postMessage(data)
 }).finally(()=>worker.terminate())
}

test('Worker trong ván trực tuyến khôi phục lịch sử, chấm nước và gợi ý cho Đen',{timeout:10000},async()=>{
 const g=game()
 play(g,{f:70,t:67})
 play(g,{f:1,t:20})
 play(g,{f:82,t:65})
 const messages=await run({task:'live',kind:'online',mySide:-1,g:{...g,keys:undefined}},m=>m.done)
 const report=Object.assign({},...messages)
 assert.match(messages[0].opponent,/Đối thủ vừa đi Mã 8 tiến 7 — /)
 assert.ok(report.rating)
 assert.ok(Array.isArray(report.warnings))
 const steps=messages.filter(m=>m.cases)
 assert.equal(steps[0].depth,2)
 assert.ok(steps.every((m,i)=>!i||m.depth>steps[i-1].depth))
 assert.doesNotMatch(JSON.stringify(messages),/[a-i][0-9]/i)
 assert.equal(report.cases.length,3)
 for(const c of report.cases){
  const preview=structuredClone(g)
  assert.equal(c.line.length,3)
  for(const m of c.line){
   assert.equal(preview.b[m.f],m.p)
   assert.ok(play(preview,m))
  }
  assert.match(c.continuation,/ → /)
  assert.match(c.risk,/an toàn|mạo hiểm|sai lầm/)
  assert.ok(c.name&&c.why)
 }
})
test('Worker trả biến, chiêu, hướng dẫn và báo cáo', {timeout:10000},async()=>{
 const g=game(fromFen(techniques[15].puzzles[0].fen))
 const [search,{report}]=await run({task:'analyse',g},message=>message.report)
 assert.equal(search.top[0].finish,'Chiếu bí')
 assert.ok(search.top[0].steps[0].cards.includes(16))
 assert.ok(report.lines.some(text=>text.includes('Trùng pháo')))
})
test('Worker duyệt từng lượt và có thể dừng khi đang tăng độ sâu',{timeout:10000},async()=>{
 const record={moves:[{f:70,t:67},{f:19,t:22}]}
 const rows=await run({task:'review',record},(_,list)=>list.length===2)
 assert.deepEqual(rows.map(r=>r.side),[1,-1])
 const live=await run({task:'analyse',g:game()},m=>m.depth===2)
 assert.equal(live.at(-1).top.length,3)
})
test('Worker kiểm tra hết 80 câu đố',{timeout:30000},async()=>{
 const results=await run({task:'verify'},m=>m.index+1===m.total)
 assert.equal(results.length,80)
 assert.deepEqual(results.filter(r=>r.error),[])
})

test('Worker phân nhánh, so sánh, gợi ý và chấm nước cùng độ sâu',{timeout:15000},async()=>{
 const g=game()
 const [root]=await run({task:'analyse',g,count:4,lang:'wxf'},m=>m.top)
 assert.equal(root.top.length,4)
 assert.match(caseCards(g,root.top,'wxf'),/Trường hợp 4/)
 assert.ok(root.top.every(v=>v.idea&&/[KAERCHP]\d[.+-]\d/.test(v.text)))
 const lines=root.top.slice(0,2).map(v=>v.line)
 const [results]=await run({task:'compare',g,lines,n:3,lang:'zh'},()=>true)
 for(const r of results){
  assert.equal(r.count,3)
  assert.equal(r.sides.length,2)
  assert.match(r.text,/[平進退]/)
 }
 const move={f:70,t:67}
 const [row]=await run({task:'grade',g,move},()=>true)
 assert.equal(feedbackFor(row,'wxf').move,'C2.5')
 assert.ok(row.loss>=0)
 assert.ok(play(g,move))
 const replies=await run({task:'coach',g,lang:'off'},m=>m.depth===3)
 const {top}=replies.at(-1)
 assert.equal(top.length,3)
 const cards=caseCards(g,top,'off',true)
 assert.match(cards,/Nếu Đen đi .* thì /)
 assert.doesNotMatch(cards,/\d (bình|tiến|thoái) \d/)
 assert.ok(top.every(v=>!v.text))
})
