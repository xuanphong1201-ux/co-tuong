import {after,check,game,legal,play} from '../public/js/rules.js'
import {search,values} from '../public/js/engine.js'
import {fromFen} from '../public/js/techniques.js'
import {validate} from './position.js'

// Count Red turns. Include quiet moves and every legal interposition or escape.
export function forces(b,m,left,stalemate){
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
export function guaranteed(b,m,left){
 const next=after(b,m),gain=cost(b[m.t])
 if(left===1)return gain-Math.max(0,...legal(next,-1,-1,true).map(r=>cost(next[r.t])))
 const replies=legal(next,-1)
 if(!replies.length)return -Infinity
 return gain+Math.min(...replies.map(r=>{
  const child=after(next,r)
  return Math.max(...legal(child,1).map(a=>guaranteed(child,a,left-1)))-cost(next[r.t])
 }))
}

export function verify(p){
 const g=game(fromFen(p.fen),p.sideToMove),first=p.solution[0]
 const errors=validate(g.b,g.s)
 if(errors.length)return errors.join(' ')
 if(g.s!==1||check(g.b,1))return 'Thế đầu sai lượt hoặc Đỏ đang bị chiếu.'
 if(p.solution.length!==2*p.maxMoves-1)return 'Sai số nước.'
 if(p.goal==='mate'){
  if(!forces(g.b,first,p.maxMoves,p.stalemate))return 'Đen có cách thoát.'
 }else if(!(p.material>0&&guaranteed(g.b,first,p.maxMoves)>=p.material))return 'Không bảo đảm mục tiêu ăn quân.'
 let net=0
 for(const m of p.solution){
  if(p.material&&g.s===-1){
   const reply=search(g,2,Infinity)
   if(reply?.f!==m.f||reply?.t!==m.t)return 'Nước đỡ khác kết quả máy.'
  }
  net+=g.s*cost(g.b[m.t])
  if(!play(g,m))return 'Lời giải có nước không hợp lệ.'
 }
 if(p.material){
  const loss=Math.max(0,...legal(g.b,-1,-1,true).map(r=>cost(g.b[r.t])))
  if(net-loss<p.material)return 'Chưa đủ quân sau khi Đen ăn lại.'
 }else if(g.result?.win!==1||g.result.why!==(p.stalemate?'Hết nước đi':'Chiếu bí'))return 'Sai kết quả cuối.'
 return ''
}
