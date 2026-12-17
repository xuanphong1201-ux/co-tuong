import {basics,puzzles,puzzleReply,mate} from '../public/js/tutorial.js'
import {legal,after,check,game,play} from '../public/js/rules.js'
import {search} from '../public/js/engine.js'
import test from 'node:test'
import assert from 'node:assert/strict'
for(const l of basics)test(l.title,()=>{
 for(const [i,step] of l.steps.entries()){
  if(step.f==null)continue
  assert(!check(step.b,-(step.s||1)),'Chiếu trước ở bước '+(i+1))
  assert(legal(step.b,step.s||1,step.f).some(m=>m.t===step.t),'Bước '+(i+1))
 }
})
for(const p of puzzles)test(p.title,()=>{
 let b=p.b,s=1
 assert(!check(b,-1))
 assert(puzzleReply(b,p.line[0],p.line.length>1))
 for(const m of p.line){
  assert(legal(b,s,m.f).some(n=>n.t===m.t))
  b=after(b,m);s=-s
 }
 assert(mate(b,-1))
})
test('Máy chọn nước hợp lệ ở cả năm mức',()=>{
 const g=game()
 for(let i=0;i<5;i++)assert(play(g,search(g,i,.05)))
})
