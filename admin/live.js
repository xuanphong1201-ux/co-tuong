import {after,check,color,key,legal,notation,play,undo} from '../public/js/rules.js'
import {techniques} from '../public/js/techniques.js'
import {copyGame,evaluation,risk} from './cases.js'
import {grade,piece,units} from './position.js'
import {assess,variations} from './search.js'
import {checkers,idea,mateThreat,patterns,threats} from './tactics.js'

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

export function explainMove(b,m,who='Bạn'){
 const cards=patterns(b,m).map(n=>techniques[n-1].name)
 return who+' đi '+notation(b,m)+' để '+idea(b,m)+(cards.length?' (Bí kíp · '+cards.join(', ')+')':'')+'.'
}

export function watchFor(b,side){
 const enemy=-side,lines=[],checks=[],checking=checkers(b,enemy)
 if(checking.length)lines.push('Tướng của bạn đang bị chiếu. Hãy đỡ chiếu trước.')
 const attacks=threats(b,enemy)
 const hanging=[...new Set(attacks.filter(a=>a.hanging).map(a=>a.t))]
 if(hanging.length)lines.push(hanging.map(i=>piece(b,i)).join(', ')+' đang bị đe dọa, nếu mất quân bạn không thể ăn lại ngay.')
 for(const f of new Set(attacks.map(a=>a.f))){
  const targets=attacks.filter(a=>a.f===f).map(a=>piece(b,a.t))
  if(checking.includes(f))targets.unshift('Tướng')
  if(targets.length>=2){
   lines.push(piece(b,f)+' đang bắt đôi '+targets.slice(0,2).join(' và ')+'.')
   break
  }
 }
 if(checking.length)return lines
 const moves=legal(b,enemy)
 const mate=mateThreat(b,enemy,moves,performance.now()+100)
 if(mate){
  const when=mate.length===1?'ngay':'trong hai nước'
  lines.unshift('Đối thủ có thể chiếu bí '+when+' bằng '+notation(b,mate[0])+'.')
  return lines
 }
 let fork
 for(const m of moves){
  const n=after(b,m),givesCheck=check(n,side)
  if(givesCheck)checks.push(notation(b,m))
  if(fork)continue
  const targets=legal(n,enemy,m.t,true).filter(a=>Math.abs(n[a.t])!==7)
  const victims=targets.map(a=>piece(n,a.t))
  if(givesCheck&&checkers(n,enemy).includes(m.t))victims.unshift('Tướng')
  if(victims.length>=2)fork='Coi chừng '+notation(b,m)+' bắt đôi '+victims.slice(0,2).join(' và ')+'.'
 }
 if(fork)lines.push(fork)
 if(checks.length)lines.push('Đối thủ có thể chiếu bằng '+checks.slice(0,2).join(' hoặc ')+'.')
 if(!lines.length&&attacks.length){
  const {f,t}=attacks[0]
  lines.push(piece(b,f)+' đang nhắm vào '+piece(b,t)+'. Hãy giữ quân bảo vệ.')
 }
 return lines
}

function previous(g,side,local,end){
 const before=copyGame(g)
 let rating,opponent
 // Also recover the last evaluation when a fast reply interrupted grading.
 for(let i=0;i<(local?1:2)&&before.moves.length;i++){
  const m=before.moves.at(-1)
  undo(before)
  if(before.s!==side&&!local){
   opponent=explainMove(before.b,m,'Đối thủ')
   continue
  }
  const row=assess(before,m,{end})||assess(before,m,{level:0,end:performance.now()+100})
  if(!row)continue
  const {loss,better,response}=row
  let detail=explainMove(before.b,m,local?color(before.s):'Bạn')
  if(loss){
   detail+=loss>49000?' Nước này thay đổi kết quả bắt buộc.':' Mất '+units(loss)+' tốt so với phương án tốt nhất.'
   if(response)detail+=' Đối thủ có thể đáp '+notation(after(before.b,m),response)+'.'
   if(better)detail+=' '+explainMove(before.b,better,'Tốt hơn, hãy')
  }
  rating={label:grade(loss),detail}
 }
 return {rating,opponent}
}

// Shallow searches can stop before the third ply. Complete just the preview
// with the same engine, checking for terminal positions after each move.
function continuation(g,line,end){
 const next=copyGame(g),names=[]
 for(let i=0;i<3&&!next.result;i++){
  const m=line[i]||variations(next,1,undefined,'vi',{level:0,end}).next().value?.top[0].line[0]
  if(!m)break
  const name=notation(next.b,m)
  if(!play(next,m))break
  names.push(name)
 }
 if(names.length===3)return 'Nếu đối thủ đáp '+names[1]+', bạn tiếp '+names[2]+'.'
 if(names.length===2)return 'Đối thủ có thể đáp '+names[1]+'. '+(next.result?.why||'')
 return next.result?.why||'Chưa tính được nước đáp.'
}

export function liveReport({g,mySide,kind}){
 const start=performance.now()
 if(!g.keys)g={...g,keys:restoreKeys(g)}
 const report=previous(g,mySide,kind==='local',start+480)
 report.warnings=g.result?[]:watchFor(g.b,mySide)
 if(g.result||mySide!==g.s)return report
 let top
 for(const step of variations(g,3,undefined,'vi',{end:start+1400})){
  top=step.top
  if(step.depth>=3)break
 }
 top??=variations(g,3,undefined,'vi',{level:0,end:start+1550}).next().value?.top
 report.cases=top?.map(v=>({
  move:v.line[0],evaluation:evaluation(v,g.s),risk:risk(g,v,top[0]),
  why:explainMove(g.b,v.line[0]),continuation:continuation(g,v.line,start+1720)
 }))
 return report
}
