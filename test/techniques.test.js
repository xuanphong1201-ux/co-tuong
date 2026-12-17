import test from 'node:test'
import assert from 'node:assert/strict'
import {game,play,legal,after,check,notation,x,y} from '../public/js/rules.js'
import {search,values} from '../public/js/engine.js'
import {techniques,fromFen} from '../public/js/techniques.js'
import {attempt,bossHint,floors} from '../public/js/tower.js'

function position({fen,sideToMove}){
 const b=fromFen(fen)
 assert.equal(sideToMove,1)
 for(const s of [1,-1]){
  const count=Array(8).fill(0),files=new Set()
  b.forEach((p,i)=>{
   if(p*s<=0)return
   const q=s*p,j=s===1?89-i:i
   count[q]++
   if(q===1)assert.ok(x(j)>=3&&x(j)<=5&&y(j)<=2)
   if(q===2)assert.ok([3,5,13,21,23].includes(j))
   if(q===3)assert.ok([2,6,18,22,26,38,42].includes(j))
   if(q===7&&y(j)<5){
    assert.ok(y(j)>=3&&x(j)%2===0&&!files.has(x(j)))
    files.add(x(j))
   }
  })
  assert.equal(count[1],1)
  count.forEach((n,p)=>assert.ok(n<=[0,1,2,2,2,2,2,5][p]))
  assert.equal(check(b,s),false,'Invalid starting check '+fen)
 }
 return game(b,sideToMove)
}

// Count Red turns. Include quiet moves and every legal interposition or escape.
function forces(b,m,left,stalemate){
 const next=after(b,m),replies=legal(next,-1)
 if(!replies.length)return check(next,-1)!==stalemate
 if(left<=1)return false
 return replies.every(r=>{
  const child=after(next,r)
  return legal(child,1).some(a=>forces(child,a,left-1,stalemate))
 })
}
const cost=p=>values[Math.abs(p)]
// Material gained through the last Red turn, less Black's best immediate capture.
function guaranteed(b,m,left){
 const next=after(b,m),gain=cost(b[m.t])
 if(left===1)return gain-Math.max(0,...legal(next,-1,-1,true).map(r=>cost(next[r.t])))
 const replies=legal(next,-1)
 if(!replies.length)return -Infinity
 return gain+Math.min(...replies.map(r=>{
  const child=after(next,r)
  return Math.max(...legal(child,1).map(a=>guaranteed(child,a,left-1)))-cost(next[r.t])
 }))
}

test('40 tầng, 80 thế riêng biệt, 8 trận Boss',()=>{
 assert.equal(techniques.length,40)
 const seen=new Set()
 for(const [i,t] of techniques.entries()){
  assert.equal(t.n,i+1)
  assert.equal(!!t.boss,t.n%5===0)
  assert.ok(t.puzzles.length>=2&&t.puzzles.length<=3)
  for(const p of t.puzzles){
   assert.ok(!seen.has(p.fen),p.fen)
   seen.add(p.fen)
  }
 }
})
for(const t of techniques)test(t.n+' · '+t.name,ctx=>{
 for(const data of [t.demo,t.boss].filter(Boolean)){
  const g=position(data)
  for(const m of data.solution)assert.ok(play(g,m),data.fen)
  if(data===t.boss)assert.ok(!g.result&&check(g.b,-1))
  else if(t.puzzles[0].material){
   const gain=g.moves.reduce((score,m)=>score-Math.sign(m.taken)*cost(m.taken),0)
   assert.ok(gain>0)
  }else{
   assert.equal(g.result?.win,1)
   assert.equal(g.result.why,t.puzzles[0].stalemate?'Hết nước đi':'Chiếu bí')
  }
 }
 for(const p of t.puzzles){
  const g=position(p),first=p.solution[0]
  assert.equal(p.solution.length,2*p.maxMoves-1)
  if(p.goal==='mate'){
   assert.ok(forces(g.b,first,p.maxMoves,p.stalemate),p.fen)
   const other=legal(g.b,1).filter(m=>(m.f!==first.f||m.t!==first.t)&&forces(g.b,m,p.maxMoves,p.stalemate))
   for(const m of other){
    const alt=attempt(g,m,p,p.solution)
    assert.ok(alt.rest)
    const variant=game(g.b)
    for(const q of [m,...alt.rest])assert.ok(play(variant,q))
    assert.equal(variant.result?.win,1)
   }
   if(other.length)ctx.diagnostic('⚠ '+p.fen+' cũng giải được bằng '+other.map(m=>notation(g.b,m)).join(', '))
  }else{
   assert.equal(p.goal,'win-material')
   assert.ok(p.material>0&&guaranteed(g.b,first,p.maxMoves)>=p.material,p.fen)
  }
  let net=0
  for(const m of p.solution){
   if(p.material&&g.s===-1){
    // Complete depth 4 with the engine's quiescence search, no clock cutoff.
    assert.deepEqual(m,search(g,2,Infinity),p.fen)
   }
   net+=g.s*cost(g.b[m.t])
   assert.ok(play(g,m),p.fen+' '+JSON.stringify(m))
  }
  if(p.material){
   const loss=Math.max(0,...legal(g.b,-1,-1,true).map(r=>cost(g.b[r.t])))
   assert.ok(net-loss>=p.material,p.fen)
  }else{
   assert.equal(g.result?.win,1)
   assert.equal(g.result.why,p.stalemate?'Hết nước đi':'Chiếu bí')
  }
 }
})

test('Gợi ý trong trận nhận ra thế đã học ngoài vị trí xuất phát',()=>{
 for(const n of [1,2,10,16,17,18,25,31]){
  const b=fromFen(techniques[n-1].puzzles[0].fen)
  const cue=bossHint(b,floors[39])
  assert.equal(cue?.technique?.n,n)
  assert.ok(play(game(b),cue.move))
 }
})
