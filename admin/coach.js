import {after,check,legal,names,notation,color,play} from '../public/js/rules.js'
import {cost} from './position.js'
import {copyGame,same} from './cases.js'
import {coachTree} from './engine.js'
import {opening} from './book.js'
import {puzzleMove} from './puzzles.js'
import {mateThreat,threats} from './tactics.js'

export function thinkTime(kind,remaining=Infinity){
 return kind==='online'?Math.max(0,Math.min(3000,remaining*.05)):4000
}

// A legal exchange on one point, including defenders uncovered by a capture.
// Either side can stop trading. A pinned defender cannot recapture.
export function exchange(b,s,m){
 const n=after(b,m)
 let answer=0
 for(const r of legal(n,-s,-1,true)){
  if(r.t===m.t)answer=Math.max(answer,exchange(n,-s,r))
 }
 return cost(b[m.t])-answer
}

// Give the other side the move. Only report a mate if every defence failed.
export function scan(b,s,end=performance.now()+100){
 const checked=check(b,s),attacks=threats(b,-s)
 for(const m of attacks)m.gain=exchange(b,-s,m)
 attacks.sort((a,d)=>d.gain-a.gain)
 if(checked)return {checked,attacks}
 const moves=legal(b,-s)
 let fork,discovery
 for(const m of moves){
  const n=after(b,m),targets=legal(n,-s,-1,true)
  const victims=targets.filter(a=>a.f===m.t&&Math.abs(n[a.t])!==7).map(a=>a.t)
  if(check(n,s))victims.unshift(n.indexOf(s))
  if(!fork&&victims.length>=2&&!legal(n,s,-1,true).some(a=>a.t===m.t))fork={m,victims}
  const opened=targets.find(a=>a.f!==m.t&&!attacks.some(q=>same(q,a))&&exchange(n,-s,a)>0)
  if(opened&&!discovery)discovery={m,opened}
 }
 return {attacks,fork,discovery,mate:mateThreat(b,-s,moves,end,3)}
}

export function guard(g,v,threat,end){
 const {b,s}=g,[m]=v.line,next=copyGame(g)
 let net=0,loss='',warning=''
 for(const a of v.line){
  const taken=next.b[a.t],side=next.s
  if(!play(next,a))break
  net+=s*side*cost(taken)
  if(taken&&s!==side)loss=color(side)+' có thể '+next.moves.at(-1).text+' ăn '+names[Math.abs(taken)]+' của bạn.'
 }
 const child=after(b,m),replies=legal(child,-s)
 let mate=v.score< -49000
 const win=v.score>49000
 let danger=0
 if(!replies.length)v.finish=check(child,-s)?'Chiếu bí':'Hết nước đi'
 if(!next.result||next.moves.length>g.moves.length+1){
  for(const a of replies){
   const n=after(child,a)
   if(check(n,s)&&!legal(n,s).length){
    warning=color(-s)+' sẽ '+notation(child,a)+' chiếu bí.'
    mate=true
    v={...v,line:[m,a],score:-49998}
    danger=50000;break
   }
   if(!child[a.t])continue
   const lost=exchange(child,-s,a)-cost(b[m.t])
   if(lost>danger){
    danger=lost
    warning=color(-s)+' có thể '+notation(child,a)+' ăn '+names[Math.abs(child[a.t])]+
     (legal(n,s,-1,true).some(r=>r.t===a.t)?', đổi quân như vậy bạn bị thiệt.':' mà bạn không thể ăn lại.')
   }
  }
 }
 if(mate&&!warning.includes('chiếu bí'))warning='Đối thủ có đường thắng bắt buộc'+(replies.length&&v.line[1]?' sau '+notation(child,v.line[1]):'')+'.'
 if(!win&&!mate&&threat?.mate&&replies.length){
  const line=mateThreat(child,-s,replies,Math.min(end,performance.now()+20),3)
  if(line){
   mate=true
   warning=color(-s)+' có thể '+notation(child,line[0])+' rồi chiếu bí.'
   v={...v,score:-49999+line.length,line:[m,...line]}
  }
 }
 if(!warning&&net<0)warning=loss
 const bad=mate||!win&&(danger>0||net<0)
 return {...v,bad,warning,danger:Math.max(danger,-net,0)}
}

function rank(g,top,preferred,threat,end){
 const checked=top.map(v=>guard(g,v,threat,end))
 const priority=v=>{
  if(Math.abs(v.score)>49000)return v.score
  const bonus=preferred&&same(preferred,v.line[0])?58:0
  // The search score already prices the loss. Break close decisions in
  // favour of safety without counting a long exchange twice.
  return v.score+bonus-(v.bad?Math.min(125,v.danger+25):0)
 }
 return checked.sort((a,b)=>priority(b)-priority(a))
}

// Never combine two partially searched depths. The previous complete set
// remains available if the clock expires while checking a new candidate.
export function choose(g,{ms=4000,end=performance.now()+ms,publish=()=>{},maxDepth=32,threat}={}){
 if(g.result||performance.now()>=end)return
 const tree=coachTree(g,end),book=opening(g),goal=puzzleMove(g,end),preferred=goal||book[0]
 threat??=scan(g.b,g.s,performance.now()+Math.min(100,(end-performance.now())*.035))
 let previous,result,stable=0,fallback
 function report(top,depth,verified){
  top=rank(g,top,preferred,threat,end)
  if(goal)top.sort((a,b)=>Number(same(goal,b.line[0]))-Number(same(goal,a.line[0])))
  const name=book.find(m=>same(m,top[0].line[0]))?.name
  stable=result&&same(result.top[0].line[0],top[0].line[0])?stable+1:1
  result={depth,verified,top,opening:name}
  publish(result)
 }
 try{
  for(let depth=1;depth<=maxDepth;depth++){
   let top=tree.main(depth,previous,preferred,!!goal)
   if(!top.length)return
   fallback={top,depth}
   if(depth<2&&top[0].score<49999&&end-performance.now()>1000){previous=top;continue}
   for(let d=depth+1;d<=depth+2;d++){
    top=top.map(v=>tree.verify(v,d))
   }
   report(top,depth,depth+2)
   previous=top
   if(result.top[0].score>49000||depth>=8&&stable>=3)break
  }
 }catch(e){if(e!==tree.timeout)throw e}
 if(!result&&fallback)report(fallback.top,fallback.depth,0)
 return result
}
