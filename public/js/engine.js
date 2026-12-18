import {legal,after,check,x,y,crossed,key} from './rules.js'
export const levels=['Tập sự','Dễ','Trung bình','Khó','Cao thủ']
export const values=[0,10000,200,210,920,455,420,100]
// Bảng điểm tính từ góc nhìn Đỏ. Phản chiếu cho Đen.
const pst=values.map((v,p)=>Array.from({length:90},(_,i)=>{
 const center=4-Math.abs(4-x(i)),advance=9-y(i)
 return v+[0,-advance*6,center,center,center*3+advance*2,center*4,
  center*8+Math.min(advance,9-advance)*6,(crossed(i,1)?85+center*12:0)+advance*5-(advance===9?45:0)][p]
}))
function evaluate(b,s){
 let score=0
 for(let i=0;i<90;i++){
  const p=b[i]
  if(p)score+=p>0?pst[p][i]:-pst[-p][89-i]
 }
 return score*s
}
const same=(a,b)=>a&&a.f===b.f&&a.t===b.t
export function search(g,level=2,scale=1){
 const start=performance.now(),end=start+[90,210,620,1450,2700][level]*scale
 const max=[1,2,4,7,10][level]
 const roots=legal(g.b,g.s)
 if(!roots.length)return null
 const blunder=[.68,.22,0,0,0][level]
 if(Math.random()<blunder*(2-scale))return roots[Math.floor(Math.random()*roots.length)]
 const tree=searchTree(g,level,end)
 for(let d=1;d<=max;d++){
  try{if(tree.neg(g.b,g.s,d,-Infinity,Infinity,0,g.quiet)>49000)break}
  catch(e){if(e!==tree.timeout)throw e;break}
 }
 const best=tree.best||roots[0]
 return {f:best.f,t:best.t}
}
// Share the search with callers that need principal variations below the root.
export function searchTree(g,level,end,belowRoot=false){
 const tt=new Map(),killers=[],path=new Map()
 let nodes=0
 const timeout=Symbol()
 const tree={neg,timeout}
 for(const k of g.keys.slice(-g.quiet-1,belowRoot?undefined:-1))path.set(k,(path.get(k)||0)+1)
 function neg(b,s,depth,alpha,beta,ply,quiet,pv){
  if((++nodes&127)===0&&performance.now()>=end)throw timeout
  const id=key(b,s),count=path.get(id)||0,cacheKey=id+'/'+quiet
  const entry=tt.get(cacheKey),original=alpha
  if(count>=2||quiet>=120)return legal(b,s).length?0:-50000+ply
  if(!count&&depth>0&&entry&&entry.depth>=depth){
   if(entry.type===0||entry.type===1&&entry.score>=beta||entry.type===-1&&entry.score<=alpha){
    if(pv)pv.push(...entry.line)
    return entry.score
   }
  }
  const q=depth<=0,forced=check(b,s)
  let score=-Infinity,move
  if(q&&!forced){
   score=evaluate(b,s)
   if(score>=beta)return pv&&!legal(b,s).length?-50000+ply:beta
   alpha=Math.max(alpha,score)
  }
  const moves=legal(b,s,-1,q&&!forced)
  if(!moves.length)return q&&!forced&&legal(b,s).length?score:-50000+ply
  if(depth<=-(level<2?2:6))return evaluate(b,s)
  for(const m of moves)m.rank=same(entry?.move,m)?1e6:b[m.t]?10000+values[Math.abs(b[m.t])]*12-values[Math.abs(b[m.f])]:same(killers[ply],m)?500:0
  moves.sort((a,b)=>b.rank-a.rank)
  path.set(id,count+1)
  for(const m of moves){
   const child=pv?[]:undefined
   const value=-neg(after(b,m),-s,depth-1,-beta,-alpha,ply+1,b[m.t]?0:quiet+1,child)
   if(value>score){
    score=value;move=m
    if(pv)pv.splice(0,pv.length,{f:m.f,t:m.t},...child)
   }
   if(score>alpha)alpha=score
   if(alpha>=beta){if(!b[m.t])killers[ply]=m;break}
  }
  if(count)path.set(id,count);else path.delete(id)
  if(!q&&!count&&tt.size<60000)tt.set(cacheKey,{depth,score,move,line:pv?.slice(),type:score<=original?-1:score>=beta?1:0})
  if(!ply&&move)tree.best=move
  return score
 }
 return tree
}
