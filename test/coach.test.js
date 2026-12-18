import test from 'node:test'
import assert from 'node:assert/strict'
import {game,play,position,legal,check} from '../public/js/rules.js'
import {techniques,fromFen} from '../public/js/techniques.js'
import {choose,guard,scan,thinkTime} from '../admin/coach.js'
import {treeMoves} from '../admin/engine.js'
import {opening} from '../admin/book.js'
import {mateThreat} from '../admin/tactics.js'
import {suggestion,summary,liveReport} from '../admin/live.js'

test('Internal move lists agree with the game, including checks and captures',()=>{
 const ids=moves=>moves.map(a=>a.f*90+a.t).sort((a,b)=>a-b)
 const g=game()
 for(let i=1;i<=180&&!g.result;i++){
  const moves=legal(g.b,g.s)
  assert.deepEqual(ids(treeMoves(g.b,g.s)),ids(moves))
  assert.deepEqual(ids(treeMoves(g.b,g.s,true)),ids(moves.filter(a=>g.b[a.t])))
  assert.ok(play(g,moves[(i*137+41)%moves.length]))
 }
 for(const t of techniques)for(const p of t.puzzles){
  const b=fromFen(p.fen)
  for(const s of [1,-1])assert.deepEqual(ids(treeMoves(b,s)),ids(legal(b,s)))
 }
})

test('Clock limits, opening names and eight legal book plies',()=>{
 assert.equal(thinkTime('ai',0),4000)
 assert.equal(thinkTime('local'),4000)
 assert.equal(thinkTime('online',90000),3000)
 assert.equal(thinkTime('online',7300),365)
 const g=game()
 for(const name of ['Pháo đầu','Phi tượng','Tiên nhân chỉ lộ','Quá cung pháo'])
  assert.ok(opening(g).some(m=>m.name===name))
 assert.ok(play(g,{f:70,t:67}))
 assert.ok(opening(g).some(m=>m.name.includes('Bình phong Mã')))
 assert.ok(opening(g).some(m=>m.name.includes('Thuận pháo')))
 while(g.moves.length<8)assert.ok(play(g,opening(g)[0]))
 assert.deepEqual(opening(g),[])
})

test('Forced mate in three, and the same threat when passing',()=>{
 const b=position({4:-1,86:1,26:4,38:6,27:-7}),g=game(b)
 const threat=mateThreat(b,1,legal(b,1),Infinity,3)
 assert.equal(threat.length,5)
 assert.equal(scan(b,-1,Infinity).mate.length,5)
 const {top}=choose(g,{maxDepth:3})
 assert.equal(top[0].score,49995)
 for(const m of top[0].line)assert.ok(play(g,m))
 assert.equal(g.result.win,1)
 assert.ok(check(g.b,g.s))
})

test('Guard spots a free rook, ranks a material win first, and verifies all three',()=>{
 const b=position({4:-1,86:1,27:-4,29:4,54:7}),g=game(b)
 const snapshot=structuredClone(g)
 const v=guard(g,{line:[{f:54,t:45}],score:0})
 assert.equal(v.bad,true)
 assert.match(v.warning,/ăn Xe.*không thể ăn lại/)
 const step=choose(g,{maxDepth:2})
 assert.deepEqual(step.top[0].line[0],{f:29,t:27})
 assert.equal(step.verified,step.depth+2)
 assert.equal(step.top.length,3)
 for(const v of step.top){
  assert.ok(v.line.length>=step.verified||Math.abs(v.score)>49000)
  if(v.bad)assert.ok(v.warning)
 }
 assert.deepEqual(g,snapshot)
})

test('Five beginner sections and an explicit refutation without coordinates',()=>{
 const g=game()
 play(g,{f:70,t:67})
 const danger=scan(g.b,g.s)
 const {top,verified}=choose(g,{maxDepth:2,threat:danger})
 for(const v of top){
  const c=suggestion(g,v,top,danger,verified)
  assert.deepEqual(c.sections.map(([title])=>title),['Đi gì','Vì sao','Nếu không đi','Đối thủ có thể đáp','Kế hoạch'])
  assert.ok(c.sections.every(([,text])=>text.length>10))
  assert.doesNotMatch(JSON.stringify(c),/[a-i][0-9]/i)
 }
 play(g,{f:1,t:20})
 play(g,{f:67,t:31})
 const r=liveReport({kind:'ai',g,mySide:1})
 assert.match(r.rating,/Sai lầm.*ăn Pháo/)
 assert.ok(legal(g.b,-1,r.refutation.f).some(a=>a.t===r.refutation.t))
})

test('Summary orders the largest losses and jumps to the same review row',()=>{
 const b=game().b,played={f:70,t:67},better={f:82,t:65}
 const rows=[42,200,600,0,310].map(loss=>({side:1,b,played,better,loss}))
 const result=summary(rows,{win:-1,why:'Chiếu bí'},1)
 assert.equal(result.index,2)
 assert.match(result.title,/Vì sao thua/)
 assert.deepEqual(result.lines.map(l=>l.split(' ')[1]),['3','5','2'])
 assert.match(result.lines[0],/Mã 8 tiến 7/)
 assert.ok(result.lesson)
 const g=game(position({4:-1,86:1,26:4,38:6,27:-7}))
 for(const m of mateThreat(g.b,1,legal(g.b,1),Infinity,3))assert.ok(play(g,m))
 const report=liveReport({kind:'ai',g,mySide:1})
 assert.match(report.summary.title,/Vì sao thắng/)
 assert.equal(report.record.moves.length,report.rows.length)
 assert.ok(report.rows[report.summary.index])
})

test('① matches all 80 tower first moves, including material and stalemate goals',()=>{
 let count=0
 for(const t of techniques)for(const p of t.puzzles){
  const g=game(fromFen(p.fen),p.sideToMove)
  const step=choose(g,{maxDepth:2})
  assert.deepEqual(step?.top[0].line[0],p.solution[0],t.name+' · '+p.fen)
  count++
 }
 assert.equal(count,80)
})
