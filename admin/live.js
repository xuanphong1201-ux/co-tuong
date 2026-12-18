import {after,check,color,crossed,key,legal,names,notation,play,undo,x,y} from '../public/js/rules.js'
import {techniques} from '../public/js/techniques.js'
import {copyGame,risk} from './cases.js'
import {cost,grade} from './position.js'
import {assess,variations} from './search.js'
import {checkers,mateThreat,patterns,threats} from './tactics.js'

// The room sends the current board and reversible moves but omits search keys.
function restoreKeys(g){
 const b=g.b.slice(),keys=[key(b,g.s)]
 let s=g.s
 for(let i=g.moves.length-1;i>=0;i--){
  const m=g.moves[i]
  b[m.f]=m.p;b[m.t]=m.taken
  s=-s;keys.push(key(b,s))
 }
 return keys.reverse()
}

const file=(i,s)=>s>0?9-x(i):1+x(i)
function piece(b,i,viewer){
 const p=b[i],s=Math.sign(p),middle=Math.abs(p)===7&&x(i)===4
 const who=s===viewer?'của bạn':color(s)
 return names[Math.abs(p)]+(middle?' giữa ':' ')+who+(middle||Math.abs(p)===1?'':' ở cột '+file(i,s))
}

// Test the recapture with an enemy on the defended intersection. This respects
// screens, horse legs and pins, unlike a distance-only test.
function guards(b,s,f,t){
 const probe=b.slice()
 probe[t]=-7*s
 return legal(probe,s,f,true).some(a=>a.t===t)
}
function purpose(b,m,viewer){
 const {f,t}=m,s=Math.sign(b[f]),type=b[f]*s,n=after(b,m)
 const reasons=[],before=legal(b,s),now=legal(n,s),reply=legal(n,-s)
 const target=i=>piece(n,i,viewer)
 const attacks=now.filter(a=>n[a.t]&&(a.f===t||!before.some(q=>q.f===a.f&&q.t===a.t)))
  .sort((a,d)=>cost(n[d.t])-cost(n[a.t]))
 if(!reply.length)return check(n,-s)?'chiếu bí':'khóa nước đi cuối cùng'
 if(check(n,-s))reasons.push('chiếu Tướng '+(viewer===-s?'của bạn':color(-s)))
 if(b[t])reasons.push('ăn '+piece(b,t,viewer))
 if(check(b,s)&&!b[t]){
  const from=checkers(b,-s)[0]
  if(type===1)reasons.push('đưa Tướng ra khỏi đường chiếu')
  else if(b[from]===-6*s)reasons.push('chặn chân '+piece(b,from,viewer))
  else reasons.push('đỡ chiếu của '+piece(b,from,viewer))
 }
 if(attacks.length){
  const a=attacks[0]
  const action=a.f!==t?'mở đường cho '+target(a.f)+' bắt ':viewer===-s?'đang nhắm ':'đe dọa ăn '
  reasons.push(action+target(a.t))
 }
 if(reasons.length)return reasons.slice(0,2).join(', ')

 const enemy=legal(b,-s)
 const escaping=threats(b,-s).find(a=>a.t===f&&(a.hanging||a.cheaper))
 if(escaping&&!reply.some(a=>a.t===t))return 'tránh đòn bắt của '+piece(b,escaping.f,viewer)
 for(const a of enemy){
  if(!n[a.t]||a.t===t||a.t===f||reply.some(q=>q.f===a.f&&q.t===a.t))continue
  if(b[a.f]===-6*s)return 'chặn chân '+target(a.f)+', cứu '+target(a.t)
  return 'ngăn '+target(a.f)+' bắt '+target(a.t)
 }
 const allies=n.flatMap((p,i)=>p*s>1&&i!==t?[i]:[])
 const priority=i=>(enemy.some(a=>a.t===i)?2000:0)+(n[i]===7*s&&x(i)===4?250:0)+cost(n[i])
 const guard=allies.sort((a,d)=>priority(d)-priority(a))
  .find(i=>guards(n,s,t,i)&&!guards(b,s,f,i))
 const opened=now.find(a=>a.f!==t&&n[a.f]===4*s&&!before.some(q=>q.f===a.f&&q.t===a.t))
 if(guard!=null)reasons.push('bảo vệ '+(n[guard]===7*s&&x(guard)===4?'Tốt giữa':target(guard)))
 if(opened)reasons.push('mở đường cho Xe cột '+file(opened.f,s))
 if(reasons.length)return reasons.join(', ')

 if(type===7&&!crossed(f,s)&&crossed(t,s))return 'qua sông để Tốt có thể đi ngang'
 const available=now.filter(a=>a.f===t)
 const next=available.find(a=>check(after(n,a),-s))
 if(next)return 'chuẩn bị chiếu bằng '+notation(n,next)
 const freed=now.find(a=>a.f!==t&&a.t!==f&&!before.some(q=>q.f===a.f&&q.t===a.t))
 if(freed)return 'mở đường cho '+notation(n,freed)
 if(type===7&&!crossed(t,s))return 'chuẩn bị đưa Tốt cột '+file(t,s)+' qua sông'
 const advance=available.sort((a,d)=>Math.abs(x(a.t)-4)-Math.abs(x(d.t)-4)).find(a=>a.t!==f)
 if(advance)return 'giữ đường '+notation(n,advance)
 return 'giữ cột '+file(t,s)+' bằng '+names[type]
}

export function explainMove(b,m,viewer){
 const ids=patterns(b,m)
 const card=ids.length?' · '+techniques[ids.at(-1)-1].name:''
 return purpose(b,m,viewer)+card
}

export function watchFor(b,side){
 const enemy=-side,lines=[],checking=checkers(b,enemy)
 const name=i=>piece(b,i,side)
 if(checking.length)lines.push('Tướng của bạn đang bị chiếu. Đỡ chiếu trước nhé!')
 const attacks=threats(b,enemy)
 for(const f of new Set(attacks.map(a=>a.f))){
  const targets=attacks.filter(a=>a.f===f).map(a=>name(a.t))
  if(checking.includes(f))targets.unshift('Tướng')
  if(targets.length>=2){
   lines.push(name(f)+' đang bắt đôi '+targets.slice(0,2).join(' và ')+'.')
   break
  }
 }
 const loose=attacks.find(a=>a.hanging)
 if(loose){
  const victim=name(loose.t).replace(' của bạn','')
  lines.push('Mất '+victim+', bạn không thể ăn lại!')
 }
 if(checking.length)return lines
 const moves=legal(b,enemy)
 const mate=mateThreat(b,enemy,moves,performance.now()+75)
 if(mate){
  const when=mate.length===1?'ngay':'trong hai nước'
  lines.unshift('Đối thủ có thể chiếu bí '+when+' bằng '+notation(b,mate[0])+'.')
  return lines
 }
 if(!lines.length)for(const m of moves){
  const n=after(b,m)
  const victims=legal(n,enemy,m.t,true).filter(a=>Math.abs(n[a.t])!==7).map(a=>name(a.t))
  if(checkers(n,enemy).includes(m.t))victims.unshift('Tướng')
  if(victims.length>=2){
   lines.push('Coi chừng '+notation(b,m)+' bắt đôi '+victims.slice(0,2).join(' và ')+'.')
   break
  }
 }
 return lines
}

function verdict(g,m,local,end){
 const row=assess(g,m,{end})||assess(g,m,{level:0,end:performance.now()+60})
 if(!row)return
 const {loss,better}=row
 const label=grade(loss)
 const advice=loss>40&&better?' — nên đi ① '+notation(g.b,better):'!'
 return (local?color(g.s)+' · ':'')+label+advice
}

// Validate each ply and fill missing replies after shallow searches, stopping
// at a terminal position (including repetition and the quiet-move limit).
function suggestion(g,v,best,end){
 const next=copyGame(g),line=[],moves=[]
 for(let i=0;i<3&&!next.result;i++){
  const m=v.line[i]||variations(next,1,undefined,'vi',{level:0,end}).next().value?.top[0].line[0]
  if(!m||!play(next,m))break
  const {f,t,p,text}=next.moves.at(-1)
  moves.push(text)
  line.push({f,t,p})
 }
 const why=explainMove(g.b,line[0])
 return {line,name:moves[0],why,risk:risk(g,v,best).toLowerCase(),continuation:moves.slice(1).join(' → ')}
}

export function liveReport({g,mySide,kind,graded},publish=()=>{}){
 const start=performance.now(),local=kind==='local',report={}
 const send=part=>{Object.assign(report,part);publish(part)}
 if(!g.keys)g={...g,keys:restoreKeys(g)}
 if(local)mySide=g.s
 const before=copyGame(g),last=g.moves.at(-1)
 if(last&&(local||last.p*mySide<0)){
  undo(before)
  const why=explainMove(before.b,last,mySide)
  const who=local?color(-mySide):'Đối thủ'
  send({opponent:who+' vừa đi '+notation(before.b,last)+' — '+why+'.',label:why.split(/, | · /)[0]})
 }
 if(!g.result&&mySide===g.s)send({warnings:watchFor(g.b,mySide)})
 // A rapid reply may have cancelled grading. Recover it once on the next turn.
 const played=local?last:before.moves.at(-1)
 if(played&&!graded){
  if(!local)undo(before)
  send({rating:verdict(before,played,local,start+340)})
 }
 if(g.result||mySide!==g.s)return report
 let fallback
 for(const step of variations(g,3,undefined,'vi',{end:start+1350})){
  fallback=step
  if(step.depth<2&&!step.top[0].finish)continue
  send({depth:step.depth,cases:step.top.map(v=>suggestion(g,v,step.top[0],start+1450))})
  if(step.depth>=5)break
 }
 if(!report.cases){
  const step=fallback||variations(g,3,undefined,'vi',{level:0,end:start+1420}).next().value
  if(step)send({depth:step.depth,cases:step.top.map(v=>suggestion(g,v,step.top[0],start+1500))})
 }
 return report
}
