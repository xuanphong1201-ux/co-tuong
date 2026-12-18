import {after,check,color,crossed,key,legal,names,notation,play,undo,x,y} from '../public/js/rules.js'
import {choose,scan,thinkTime} from './coach.js'
import {coachTree} from './engine.js'
import {techniques} from '../public/js/techniques.js'
import {copyGame,same} from './cases.js'
import {cost,grade} from './position.js'
import {assess,review} from './search.js'
import {checkers,patterns,threats} from './tactics.js'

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

export function watchFor(b,side,danger=scan(b,side)){
 const enemy=-side,lines=[],checking=checkers(b,enemy)
 const name=i=>piece(b,i,side)
 const {attacks,mate,fork,discovery}=danger
 if(checking.length)lines.push('Tướng của bạn đang bị chiếu. Đỡ chiếu trước nhé!')
 if(mate){
  const when=['ngay','trong hai nước','trong ba nước'][(mate.length-1)/2]
  lines.push(color(enemy)+' có thể chiếu bí '+when+' bằng '+notation(b,mate[0])+'.')
 }
 for(const f of new Set(attacks.map(a=>a.f))){
  const targets=attacks.filter(a=>a.f===f).map(a=>name(a.t))
  if(checking.includes(f))targets.unshift('Tướng')
  if(targets.length>=2){
   lines.push(name(f)+' đang bắt đôi (nhắm cùng lúc hai quân) là '+targets.slice(0,2).join(' và ')+'.')
   break
  }
 }
 const loose=attacks.find(a=>a.gain>0)
 if(loose)lines.push(name(loose.f)+' có thể ăn '+name(loose.t)+(loose.hanging?', bạn không thể ăn lại!':'. Dù ăn lại, bạn vẫn thiệt quân.'))
 if(fork)lines.push('Coi chừng '+notation(b,fork.m)+' bắt đôi (cùng nhắm '+fork.victims.slice(0,2).map(name).join(' và ')+').')
 if(discovery){
  const {m,opened}=discovery
  lines.push(notation(b,m)+' sẽ mở đường cho '+name(opened.f)+' ăn '+name(opened.t)+'.')
 }
 return lines
}

function consequence(b,m,viewer){
 const s=Math.sign(b[m.f]),n=after(b,m)
 const take=b[m.t]?' ăn '+piece(b,m.t,viewer):''
 const attack=check(n,-s)?(legal(n,-s).length?' chiếu Tướng':' chiếu bí'):''
 return color(s)+' có thể '+notation(b,m)+take+(take&&attack?' và':'')+attack
}

function plan(b,m,opponent=false){
 const s=Math.sign(b[m.f]),n=after(b,m),type=b[m.f]*s
 if(!legal(n,-s).length)return 'Ván cờ kết thúc ngay sau nước này.'
 const options=legal(n,s)
 const rook=options.find(a=>n[a.f]===4*s&&a.f!==m.t&&!legal(b,s,a.f).some(r=>same(a,r)))
 const prefix=opponent?color(s)+' có thể ':''
 if(rook)return prefix+(opponent?'tận':'Tận')+' dụng đường vừa mở để đưa Xe ra bằng '+notation(n,rook)+' khi có dịp.'
 const next=options.find(a=>a.f===m.t&&check(after(n,a),-s))
 if(next)return prefix+(opponent?'chuẩn':'Chuẩn')+' bị chiếu bằng '+notation(n,next)+' nếu đường đi vẫn còn trống.'
 if(opponent){
  const guard=options.find(a=>a.f===m.t&&n[a.t]&&a.t!==m.f)
  if(guard)return 'Nếu bạn không ngăn, '+consequence(n,guard,-s)+'.'
  const advance=options.find(a=>a.f===m.t&&(y(m.t)-y(a.t))*s>0)
  if(advance)return prefix+'tiến thêm bằng '+notation(n,advance)+' để đến gần phía bạn hơn.'
  return color(s)+' đang củng cố cột '+file(m.t,s)+'. Chưa thấy đòn ăn quân ngay từ '+names[type]+' này.'
 }
 if(type===7)return crossed(m.t,s)?'Dùng Tốt đã qua sông đi ngang để ép Tướng đối phương.':'Bảo vệ Tốt trên đường qua sông để sau đó Tốt đi ngang được.'
 if(type<=3||check(b,s))return 'Giữ Sĩ và Tượng gần Tướng, rồi tìm cách đổi bớt quân đang tấn công.'
 if(type===4)return 'Giữ Xe trên đường thoáng để có thể chuyển sang cột của Tướng đối phương.'
 if(type===5)return 'Giữ một quân làm ngòi (quân làm bệ cho Pháo nhảy qua) giữa Pháo và mục tiêu.'
 return 'Giữ trống chân Mã (điểm sát Mã theo hướng nhảy hai bước) để Mã có thể tới gần Tướng đối phương.'
}

function alternative(g,m,top,danger){
 const {b,s}=g
 if(danger.checked){
  const other=top.find(v=>!same(v.line[0],m))
  return other?'Bạn không thể bỏ qua nước chiếu. Cũng có thể đỡ bằng '+notation(b,other.line[0])+'.':'Nếu không đỡ, Tướng vẫn bị chiếu. Đây là cách đỡ duy nhất.'
 }
 const risk=watchFor(b,s,danger)[0]
 if(risk)return 'Nếu bạn không ngăn đòn này, '+risk[0].toLowerCase()+risk.slice(1)
 const other=top.find(v=>v.line[1]&&!same(v.line[0],m))
 if(!other)return 'Chưa thấy đòn bắt quân ngay nếu bạn chọn cách khác.'
 const [a,r]=other.line
 return 'Nếu bạn đi '+notation(b,a)+' trước, '+consequence(after(b,a),r,s)+'.'+(other.bad?' '+other.warning:' Chưa thấy thiệt quân ngay.')
}

export function suggestion(g,v,top,danger,verified){
 const next=copyGame(g),line=[],moves=[],boards=[]
 for(const m of v.line.slice(0,3)){
  if(next.result)break
  boards.push(next.b)
  if(!play(next,m))break
  const {f,t,p,text}=next.moves.at(-1)
  moves.push(text)
  line.push({f,t,p})
 }
 const {b,s}=g,[m,reply,follow]=line,type=names[Math.abs(m.p)]
 const side=(x(m.f)-4)*s,where=side<0?' bên trái':side>0?' bên phải':' ở giữa'
 const dir=(y(m.f)-y(m.t))*s
 const action=dir>0?' lên':dir<0?' lùi về':(x(m.t)-x(m.f))*s>0?' sang phải':' sang trái'
 const why=purpose(b,m,s),cards=patterns(b,m).map(n=>({n,name:techniques[n-1].name}))
 let reason=why[0].toUpperCase()+why.slice(1)+'.'
 const saved=danger.attacks.find(a=>a.gain>0&&a.t!==m.f&&a.t!==m.t&&
  !threats(boards[1]||next.b,-s).some(q=>same(q,a)&&q.hanging))
 if(saved&&!check(b,s))reason+=' Trước đó '+piece(b,saved.f,s)+' có thể ăn '+piece(b,saved.t,s)+'.'
 if(m.p*s===5&&b[m.t])reason+=' Pháo ăn được vì có đúng một ngòi (quân làm bệ cho Pháo nhảy qua).'
 if(why.includes('chặn chân'))reason+=' Cản Mã là đứng chặn điểm sát Mã trên đường nó nhảy.'
 let response=reply?consequence(boards[1],reply,s)+'.':next.result?next.result.why+'.':'Chưa đủ thời gian để xác định nước đáp.'
 if(follow)response+=' Khi đó bạn đi '+moves[2]+' để '+purpose(boards[2],follow,s)+'.'
 const sections=[
  ['Đi gì','Đưa '+type+where+action+' ('+moves[0]+').'],
  ['Vì sao',reason],
  ['Nếu không đi',alternative(g,m,top,danger)],
  ['Đối thủ có thể đáp',response],
  ['Kế hoạch',plan(b,m)]
 ]
 const loss=top[0].score-v.score
 const risk=v.bad||loss>100?'sai lầm':!verified||v.warning||loss>40?'mạo hiểm':'an toàn'
 return {line,name:moves[0],why,risk,warning:v.warning,sections,cards,continuation:moves.slice(1).join(' → ')}
}

function verdict(g,m,local,end,recommended){
 const row=assess(g,m,{end})
 if(!row)return {}
 let {loss,better,response}=row
 const {b,s}=g,child=after(b,m)
 if(recommended&&legal(b,s,recommended.f).some(a=>same(a,recommended))){
  if(same(recommended,m))return {rating:(local?color(s)+' · ':'')+'Bạn đã đi theo ① · '+notation(b,m)+'.'}
  // Compare the move actually shown to the player with the move played.
  // Keep the last complete pair when the next iteration times out.
  const tree=coachTree(g,end)
  try{
   for(let depth=2;depth<=6&&performance.now()<end;depth++){
    const best=tree.verify({line:[recommended]},depth)
    const actual=tree.verify({line:[m]},depth)
    loss=Math.max(0,best.score-actual.score)
    better=recommended
    response=actual.line[1]
   }
  }catch(e){if(e!==tree.timeout)throw e}
 }
 const label=(local?color(s)+' · ':'')+grade(loss)
 if(loss<=40||!better||!response)return {rating:label+'!'}
 const victim=child[response.t]
 const loose=victim&&!legal(after(child,response),s,-1,true).some(a=>a.t===response.t)
 const issue=loose?piece(child,response.t,s)+' không còn ai bảo vệ. ':
  check(after(child,response),s)?'Tướng của bạn bị tấn công. ':'Bạn bỏ lỡ cơ hội '+purpose(b,better,s)+'. '
 const rating=label+': '+issue+consequence(child,response,s)+'. Bạn nên đi ① '+notation(b,better)+' để '+purpose(b,better,s)+'.'
 return {rating,refutation:{f:response.f,t:response.t,p:child[response.f]}}
}

export function summary(rows,result,viewer){
 const points=rows.map((r,index)=>({...r,index})).filter(r=>r.better&&r.loss>0)
  .sort((a,b)=>b.loss-a.loss).slice(0,3)
 const title=!result.win?'Vì sao hòa':viewer?result.win===viewer?'Vì sao thắng':'Vì sao thua':'Vì sao '+color(result.win)+' thắng'
 const lines=points.map(({side,index,b,played,better,response})=>{
  const n=after(b,played)
  return 'Lượt '+(index+1)+' · '+color(side)+' đi '+notation(b,played)+'. '+
   (response?consequence(n,response)+'. ':'')+'Nên đi '+notation(b,better)+' để '+purpose(b,better)+'.'
 })
 const first=points[0]
 let lesson='Trước khi đi, kiểm tra các nước chiếu và ăn quân của đối thủ.'
 if(first){
  const {b,played,response}=first,n=after(b,played)
  if(response&&n[response.t])lesson='Trước khi rời vị trí, xem ai còn bảo vệ '+names[Math.abs(n[response.t])]+'.'
  else if(response&&check(after(n,response),first.side))lesson='Tìm đường lui cho Tướng trước khi để đối thủ chiếu.'
 }
 if(result.why==='Hết giờ')lesson='Dành thời gian cho những lượt cuối, nhất là khi phải đỡ chiếu.'
 return {title:title+' · '+result.why,lines,lesson,index:first?.index??Math.max(0,rows.length-1)}
}

export function liveReport({g,mySide,kind,graded,remaining,recommended},publish=()=>{}){
 const start=performance.now(),local=kind==='local',report={}
 const budget=thinkTime(kind,remaining),end=start+budget
 const send=part=>{Object.assign(report,part);publish(part)}
 if(!g.keys)g={...g,keys:restoreKeys(g)}
 if(local)mySide=g.s
 const before=copyGame(g),last=g.moves.at(-1)
 if(last&&(local||last.p*mySide<0)){
  undo(before)
  const why=explainMove(before.b,last,mySide)
  const who=local?color(-mySide):'Đối thủ'
  send({opponent:who+' vừa đi '+notation(before.b,last)+' — '+why+'. '+plan(before.b,last,true),label:why.split(/, | · /)[0]})
 }
 if(g.result){
  const origin=copyGame(g)
  while(origin.moves.length)undo(origin)
  const record={b:origin.b,s:origin.s,kind:local?'Chơi cùng máy':kind==='online'?'Trực tuyến':'Đấu với máy',moves:g.moves.map(({f,t})=>({f,t}))}
  const rows=Array.from(review(record))
  send({summary:summary(rows,g.result,local?0:mySide),record,rows})
  return report
 }
 const mine=mySide===g.s
 if(mine&&budget<10)return report
 const threat=mine?scan(g.b,mySide,start+Math.min(110,budget*.04)):null
 const warnings=mine?watchFor(g.b,mySide,threat):[]
 if(mine)send({warnings})
 const played=local?last:before.moves.at(-1)
 if(played&&!graded&&(!mine||budget>=450)){
  if(!local)undo(before)
  const feedback=verdict(before,played,local,mine?start+Math.min(360,budget*.18):start+700,recommended)
  if(mine&&!local)delete feedback.refutation
  if(feedback.rating)send(feedback)
 }
 if(!mine)return report
 choose(g,{end,threat,publish:({depth,verified,top,opening})=>{
  const cases=top.map(v=>suggestion(g,v,top,threat,verified))
  const notices=warnings.slice()
  if(top.every(v=>v.bad))notices.unshift('Thế khó — nước ít thiệt nhất là '+cases[0].name+'.')
  if(!verified)notices.unshift('Chưa đủ thời gian kiểm tra sâu các nước đáp.')
  send({depth,verified,opening,cases,warnings:notices})
 }})
 return report
}
