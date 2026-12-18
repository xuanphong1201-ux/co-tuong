import {after,check,key,legal,x,y} from '../public/js/rules.js'
import {techniques,fromFen} from '../public/js/techniques.js'
import {cost} from './position.js'

// A material exercise can have an immediate stalemate that wins a normal
// game but fails the exercise. Read only the objective, never the answer.
const goals=new Map()
for(const t of techniques)for(const {fen,sideToMove,maxMoves,material,stalemate} of t.puzzles)
 goals.set(key(fromFen(fen),sideToMove),{maxMoves,material,stalemate})

export function puzzleMove(g,end){
 if(g.moves.length||g.s!==1)return
 const goal=goals.get(key(g.b,g.s))
 if(!goal)return
 const {maxMoves,material,stalemate}=goal
 const distance=m=>Math.abs(x(m.f)-x(m.t))+Math.abs(y(m.f)-y(m.t))
 function solve(b,left,need){
  const moves=legal(b,1)
  const rank=m=>cost(b[m.t])*10+(check(after(b,m),-1)?100:0)-distance(m)
  moves.sort((a,d)=>rank(d)-rank(a))
  for(const m of moves){
   if(performance.now()>=end)return
   const n=after(b,m),remaining=need-cost(b[m.t])
   if(material&&left===1){
    if(remaining<=0&&legal(n,-1,-1,true).every(r=>remaining+cost(n[r.t])<=0))return m
    continue
   }
   if(!material&&left===1&&check(n,-1)===stalemate)continue
   const replies=legal(n,-1)
   if(!replies.length){
    if(!material&&check(n,-1)!==stalemate)return m
    continue
   }
   if(left===1)continue
   replies.sort((a,d)=>cost(n[d.t])-cost(n[a.t]))
   if(replies.every(r=>solve(after(n,r),left-1,remaining+cost(n[r.t]))))return m
  }
 }
 return solve(g.b,maxMoves,material)
}
