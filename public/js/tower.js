import {after,legal,check,notation,x,y} from './rules.js'
import {values} from './engine.js'
import {techniques,fromFen} from './techniques.js'

export const floors=techniques.map(t=>({...t,level:t.n<=10?0:t.n<=25?1:2,scale:.75,
 b:t.boss&&fromFen(t.boss.fen)}))
export const stars=helps=>Math.max(1,3-helps)
export function migrate(progress){
 if(progress.towerVersion===2)return false
 const reset=!!progress.stars?.length
 if(reset)progress.legacyStars=progress.stars
 progress.stars=[]
 progress.towerVersion=2
 return reset
}
const objectives={
 320:'Ăn Mã, có thể mất một Tốt',420:'Ăn Mã',455:'Ăn Pháo',500:'Thí Mã để ăn Xe',
 840:'Ăn cả hai Mã',920:'Ăn Xe',1340:'Ăn Xe và Mã'
}
export function goal(p){
 const target=p.stalemate?'Làm Đen hết nước mà không chiếu':objectives[p.material]||'Chiếu bí'
 return target+' trong '+p.maxMoves+' nước Đỏ'
}
const same=(a,b)=>a.f===b.f&&a.t===b.t
const won=(b,p)=>!legal(b,-1).length&&check(b,-1)!==p.stalemate
const cost=p=>values[Math.abs(p)]
// The authored line uses the engine's defence. Allow equivalent finishes and
// alternate forced wins, including quiet first moves in two-turn problems.
export function attempt(g,m,p,line,lang){
 const b=g.b,next=after(b,m),reply=legal(next,-1)
 if(same(m,line[0]))return {rest:line.slice(1)}
 if(!p.material){
  if(won(next,p))return {rest:[]}
  if(!reply.length)return {error:p.stalemate?'Đây là chiếu bí. Hãy thử khóa lối mà không chiếu.':'Đen hết nước nhưng chưa bị chiếu. Hãy tìm đòn chiếu bí.'}
  let defence=reply[0],rest
  if(line.length===3){
   for(const r of reply){
    const child=after(next,r),wins=legal(child,1).filter(q=>won(after(child,q),p))
    if(!wins.length){defence=r;rest=null;break}
    if(!rest||wins.length<rest.count)rest={count:wins.length,moves:[r,wins[0]]}
   }
   if(rest)return {rest:rest.moves}
  }
  return {error:'Đen còn '+notation(next,defence,lang)+'. '+(p.stalemate?'Hãy khóa cả đường này.':'Hãy chặn lối đỡ đó rồi chiếu bí.')}
 }
 const net=g.moves.reduce((v,a)=>v-Math.sign(a.taken)*cost(a.taken),0)+cost(b[m.t])
 const counter=reply.find(r=>net-cost(next[r.t])<p.material&&next[r.t]>0)
 if(net>=p.material&&!counter)return {rest:[]}
 if(line.length===1){
  if(counter)return {error:'Đen có thể ăn lại bằng '+notation(next,counter,lang)+'. Hãy tính cả quân mình sẽ mất.'}
  return {error:'Chưa ăn đủ quân. Mục tiêu là '+objectives[p.material].toLowerCase()+'.'}
 }
 if(!reply.length)return {error:'Bạn đã thắng ván, nhưng hãy thử lại để luyện cách ăn quân. '+p.idea}
 if(line.length===3){
  // For an unexpected try, show an actual refutation or accept a forced gain.
  let best
  for(const r of reply){
   const child=after(next,r)
   let answer
   for(const q of legal(child,1,-1,true)){
    const last=after(child,q)
    const loss=Math.max(0,...legal(last,-1,-1,true).map(t=>cost(last[t.t])))
    const score=net-cost(next[r.t])+cost(child[q.t])-loss
    if(!answer||answer.score<score)answer={score,moves:[r,q]}
   }
   if(!answer||answer.score<p.material)
    return {error:'Sau '+notation(next,r,lang)+', bạn không thể ăn đủ quân an toàn ở lượt cuối. '+p.idea}
   if(!best||answer.score<best.score)best=answer
  }
  return {rest:best.moves}
 }
 return {error:'Hãy ăn quân đầu tiên sao cho Mã chiếu và Xe còn đường quay lại.'}
}

function remove(b,i){
 const a=b.slice();a[i]=0;return a
}
// Identify tactics in the live game, even after the opening position changes.
export function bossHint(b,floor){
 if(b.every((p,i)=>p===floor.b[i]))return {move:floor.boss.solution[0],technique:floor}
 const moves=legal(b,1)
 for(const m of moves){
  const n=after(b,m)
  if(!check(n,-1)||legal(n,-1).length)continue
  const k=n.indexOf(-1)
  let number
  for(const [i,p] of n.entries()){
   if(p!==5||x(i)!==x(k)&&y(i)!==y(k))continue
   const screens=[]
   const stride=x(i)===x(k)?9:1
   for(let j=Math.min(i,k)+stride;j<Math.max(i,k);j+=stride)
    if(n[j])screens.push(n[j])
   if(screens.length!==1)continue
   if(screens[0]===6)number=25
   if(screens[0]===5)number=y(k)===y(i)?18:x(k)===4?16:17
  }
  const general=n.indexOf(1)
  if(!number&&legal(remove(n,general),-1,k).some(r=>x(r.t)===x(general)))number=10
  if(b[m.f]===4&&check(remove(n,m.t),-1)&&
   n.some((p,i)=>p===6&&!check(remove(n,i),-1)))number=31
  return {move:m,technique:number<=floor.n?floors[number-1]:null,mate:true}
 }
 for(const m of moves){
  if(b[m.f]!==6)continue
  const n=after(b,m),targets=legal(n,1,m.t,true).filter(q=>[4,5].includes(-n[q.t]))
  const royal=check(n,-1)
  if(targets.length<(royal?1:2))continue
  if(legal(n,-1).every(r=>{
   const child=after(n,r)
   return legal(child,1,m.t,true).some(q=>targets.some(t=>q.t===(t.t===r.f?r.t:t.t)))
  }))return {move:m,technique:floors[royal?1:0]}
 }
 return null
}
