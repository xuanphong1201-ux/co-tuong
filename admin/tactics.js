import {after,legal,check,notation,x,y,names,color} from '../public/js/rules.js'
import {techniques} from '../public/js/techniques.js'
import {cost,piece,square} from './position.js'

const without=(b,i)=>b.map((p,j)=>i===j?0:p)
const indices=(b,p)=>b.flatMap((q,i)=>q===p?[i]:[])

export function threats(b,s){
 return legal(b,s,-1,true).map(m=>{
  const hanging=!legal(after(b,m),-s,-1,true).some(r=>r.t===m.t)
  return {...m,hanging,cheaper:cost(b[m.f])<cost(b[m.t])}
 }).sort((a,d)=>cost(b[d.t])-cost(b[a.t]))
}

// Replace the piece with a hypothetical capturer to test legal recaptures.
// This also accounts for a pinned defender or a blocked horse's leg.
export function loosePieces(b,s){
 return b.flatMap((p,i)=>{
  if(p*s<4||p*s>6)return []
  const probe=b.slice()
  probe[i]=-7*s
  return legal(probe,s,-1,true).some(m=>m.t===i)?[]:[i]
 })
}

// The occupied intersections between two orthogonal points, nearest first.
function screens(b,f,t){
 if(f===t||x(f)!==x(t)&&y(f)!==y(t))return null
 const step=(x(f)===x(t)?9:1)*Math.sign(t-f),list=[]
 for(let i=f+step;i!==t;i+=step)if(b[i])list.push(i)
 return list
}
export function checkers(b,s){
 const k=b.indexOf(-s)
 return b.flatMap((p,i)=>{
  const a=Math.abs(x(i)-x(k)),d=Math.abs(y(i)-y(k))
  switch(p*s){
   case 4:case 5:return screens(b,i,k)?.length===p*s-4?[i]:[]
   case 6:return a*d===2&&!b[i+(a===2?Math.sign(x(k)-x(i)):9*Math.sign(k-i))]?[i]:[]
   case 7:return k===i-9*s||!d&&a===1?[i]:[]
   default:return []
  }
 })
}
export function pins(b,s){
 const list=[]
 for(const from of [...indices(b,4*s),...indices(b,5*s)]){
  b.forEach((p,to)=>{
   if(p*s>=0)return
   const ray=screens(b,from,to)
   if(ray?.length!==b[from]*s-3)return
   for(const i of ray)if(b[i]*s<0&&b[i]!==-s&&cost(b[i])<cost(p))
    list.push({from,i,to,royal:p===-s})
  })
 }
 return list
}

export function patterns(b,m){
 const s=Math.sign(b[m.f]),n=after(b,m),k=n.indexOf(-s),own=n.indexOf(s)
 const checking=checkers(n,s),found=new Set()
 const targets=legal(n,s,m.t,true)
 if(targets.length+(checking.includes(m.t)?1:0)>=2)found.add(checking.includes(m.t)?2:1)
 for(const pin of pins(n,s)){
  if(pin.from===m.t||screens(n,pin.from,pin.to).includes(m.t)||screens(b,pin.from,pin.to)?.includes(m.f))
   found.add(pin.royal?4:3)
 }
 if(!checking.length){
  if(!legal(n,-s).length)found.add(37)
  return [...found]
 }
 const mate=!legal(n,-s).length
 if(checking.length>1)found.add(36)
 const old=checkers(b,s)
 if(legal(without(n,own),-s,k).some(q=>x(q.t)===x(own)))found.add(10)
 for(const i of checking){
  const type=n[i]*s
  if(i!==m.t&&!old.includes(i)&&(type===6||screens(b,i,k)?.includes(m.f))){
   found.add(6)
   if(type===6)found.add(31)
  }
  if(type===5){
   const screen=screens(n,i,k)[0]
   if(n[screen]===5*s)found.add(y(k)===y(i)?18:x(k)===4?16:17)
   if(n[screen]===6*s)found.add(25)
   if(n[screen]===-2*s&&mate)found.add(19)
  }
  if(type===6){
   const rank=s===1?y(i):9-y(i),edge=Math.abs(x(i)-4)
   if(rank===1&&edge===2)found.add(23)
   if(rank===2&&edge===1)found.add(24)
   if(mate&&indices(n,6*s).some(h=>h!==i&&legal(without(n,h),-s,k).length))found.add(26)
   if(mate&&n.filter((p,j)=>p*s<0&&Math.abs(x(j)-x(k))+Math.abs(y(j)-y(k))===1).length>=2)found.add(32)
  }
  if(type===4&&mate){
   if(indices(n,4*s).some(r=>r!==i&&legal(without(n,r),-s,k).length))found.add(11)
   if(y(i)===y(k)&&x(k)===4&&indices(n,5*s).some(c=>x(c)===4&&screens(n,c,k)?.length===2))found.add(15)
   for(const h of indices(n,6*s)){
    if(!legal(without(n,h),-s,k).length)continue
    const rank=s===1?y(h):9-y(h),edge=Math.abs(x(h)-4)
    if(rank===2&&edge===1)found.add(28)
    if(rank===2&&edge===2)found.add(29)
    if(rank===3&&edge===2)found.add(30)
   }
  }
  if(type===4&&n.some((p,j)=>p*s<=-4&&screens(n,i,j)?.length===1&&screens(n,i,j)[0]===k))found.add(5)
 }
 return [...found]
}

// Report only forced mates. Every legal defence must still allow mate.
export function mateThreat(b,s,moves=legal(b,s),end=Infinity,limit=2){
 function prove(board,choices,left,checksOnly){
  const quiet=[]
  function tryMove(m,n){
   const replies=legal(n,-s)
   if(!replies.length)return check(n,-s)?[m]:undefined
   if(left===1)return
   let longest=[]
   for(const r of replies){
    if(performance.now()>=end)return
    const child=after(n,r),win=prove(child,legal(child,s),left-1,checksOnly)
    if(!win)return
    if(win.length+2>longest.length)longest=[m,r,...win]
   }
   return longest
  }
  for(const m of choices){
   const n=after(board,m)
   if(!check(n,-s)){
    if(left>1&&!checksOnly)quiet.push(m)
    continue
   }
   const win=tryMove(m,n)
   if(win)return win
  }
  for(const m of quiet){
   if(performance.now()>=end)return
   const win=tryMove(m,after(board,m))
   if(win)return win
  }
 }
 for(let depth=1;depth<=limit;depth++){
  if(depth>1&&performance.now()>=end)return
  // Prioritize forcing lines, then include quiet threats as time permits.
  const win=depth===3&&prove(b,moves,depth,true)||prove(b,moves,depth,false)
  if(win)return win
 }
}

export function dangers(b,turn,lang){
 const lines=[],cards=[]
 if(check(b,turn))lines.push('Tướng '+color(turn)+' đang bị '+checkers(b,-turn).map(i=>piece(b,i)).join(' và ')+' chiếu.')
 for(const s of [turn,-turn]){
  const side=color(s)
  if(s!==turn&&check(b,turn))continue
  const moves=legal(b,s),checks=moves.filter(m=>check(after(b,m),-s))
  const mate=mateThreat(b,s,moves)
  if(mate){
   const last=mate.at(-1),before=mate.slice(0,-1).reduce(after,b)
   const ids=patterns(before,last)
   const id=ids.find(n=>[15,16,17,18,19,23,24,25,31,32].includes(n))
   if(id)cards.push(id)
   const prefix=s===turn?'':'Nếu '+color(turn)+' bỏ qua đe dọa, '
   lines.push(prefix+side+' có thể chiếu bí trong '+Math.ceil(mate.length/2)+' nước'+(lang==='off'?'':' bằng '+notation(b,mate[0],lang))+(id?' (mẫu '+techniques[id-1].name+')':'')+'.')
  }
  if(checks.length)lines.push(side+' có '+checks.length+' nước chiếu'+(lang==='off'?'.':' · '+checks.slice(0,4).map(m=>notation(b,m,lang)).join(', ')+(checks.length>4?'…':'.')))
  const attacks=threats(b,s)
  for(const t of attacks){
   if(!t.hanging&&!t.cheaper)continue
   lines.push(piece(b,t.f)+' nhắm vào '+piece(b,t.t)+(t.cheaper?' có giá trị cao hơn':'')+(t.hanging?' mà đối thủ không thể ăn lại':'')+'.')
  }
  if(!check(b,-s)){
   const loose=loosePieces(b,-s).filter(i=>!attacks.some(m=>m.t===i))
   if(loose.length)lines.push('Quân chưa được bảo vệ trực tiếp gồm '+loose.map(i=>piece(b,i)).join(', ')+'.')
  }
 }
 return {lines,cards}
}

export function idea(b,m){
 const s=Math.sign(b[m.f]),n=after(b,m),reasons=[]
 const type=names[Math.abs(b[m.f])]
 if(check(b,s)){
  const attacker=checkers(b,-s)[0]
  if(b[m.f]===s)reasons.push('đưa Tướng ra khỏi đường chiếu')
  else if(attacker!==m.t)reasons.push('hóa giải đòn chiếu của '+piece(b,attacker))
 }
 if(b[m.t])reasons.push('ăn '+piece(b,m.t))
 if(check(n,-s))reasons.push(legal(n,-s).length?'chiếu Tướng '+color(-s):'chiếu bí')
 else if(!legal(n,-s).length)reasons.push('khóa lối cuối cùng của Tướng')
 const target=legal(n,s,m.t,true).sort((a,d)=>cost(n[d.t])-cost(n[a.t]))[0]
 if(target)reasons.push('đe dọa ăn '+piece(n,target.t))
 if(!reasons.length){
  for(const q of threats(b,-s)){
   if(!q.hanging)continue
   if(q.t===m.f&&!legal(n,-s,-1,true).some(a=>a.t===m.t)){
    reasons.push('đưa '+type+' ra khỏi tầm bắt của '+piece(b,q.f));break
   }
   if(q.t===m.f)continue
   const attack=legal(n,-s,q.f,true).find(a=>a.t===q.t)
   if(!attack){reasons.push('chặn đường bắt '+piece(b,q.t)+' của '+piece(b,q.f));break}
   if(legal(after(n,attack),s,m.t,true).some(a=>a.t===q.t)){reasons.push('bảo vệ '+piece(n,q.t));break}
  }
 }
 if(!reasons.length){
  const diff=legal(n,s,m.t).length-legal(b,s,m.f).length
  const k=n.indexOf(-s),dist=i=>Math.abs(x(i)-x(k))+Math.abs(y(i)-y(k))
  reasons.push(diff>0?'mở thêm '+diff+' lựa chọn cho '+type:dist(m.t)<dist(m.f)?'đưa '+type+' đến gần Tướng '+color(-s):'điều '+type+' đến '+square(m.t)+' để kiểm soát '+legal(n,s,m.t).length+' điểm')
 }
 return reasons.join(' và ')
}
export function purpose(b,m,lang){
 return color(Math.sign(b[m.f]))+' đi '+notation(b,m,lang)+' để '+idea(b,m)+'.'
}

export function plans(b,s,lang){
 const choices=legal(b,s),ideas=[]
 if(!choices.length)return []
 if(check(b,s))ideas.push('Ưu tiên giải chiếu. '+color(s)+' có '+choices.length+' cách đỡ.')
 const risk=threats(b,-s).find(t=>t.hanging)
 if(risk&&!check(b,s))ideas.push('Cứu hoặc bảo vệ '+piece(b,risk.t)+' trước khi '+piece(b,risk.f)+' ăn quân.')
 const k=b.indexOf(-s),guards=indices(b,-2*s).length+indices(b,-3*s).length
 if(guards<3)ideas.push('Cung '+color(-s)+' chỉ còn '+guards+' Sĩ và Tượng. Tập trung quân vào lộ '+(s>0?9-x(k):1+x(k))+' để ép Tướng.')
 const open=choices.find(m=>b[m.f]===4*s&&x(m.f)!==x(m.t)&&!b.some((p,i)=>p&&x(i)===x(m.t)&&i!==m.t&&(y(i)-y(m.t))*s<0))
 if(open)ideas.push('Cân nhắc '+notation(b,open,lang)+' để đưa Xe ra cột trống, có thể tiến sâu mà không bị chắn.')
 const active=choices.filter(m=>[4,5,6].includes(b[m.f]*s)&&!b[m.t]).map(m=>{
  const next=after(b,m)
  const gain=legal(next,s,m.t).length-legal(b,s,m.f).length
  const exposed=legal(next,-s,-1,true).some(q=>q.t===m.t)
  const home=y(m.f)===(s===1?9:0)
  return {m,gain,exposed,priority:gain+(home?2:0)}
 }).filter(a=>!a.exposed&&a.gain>0).sort((a,d)=>d.priority-a.priority)[0]
 if(active?.gain>0)ideas.push('Thử '+notation(b,active.m,lang)+' để '+piece(b,active.m.f)+' có thêm '+active.gain+' điểm đến.')
 const escapes=legal(b,s,b.indexOf(s)).length
 if(!escapes)ideas.push('Tướng '+color(s)+' không có lối đi. Giữ quân che cung và tính trước nước đỡ chiếu.')
 else ideas.push('Giữ đường lui cho Tướng '+color(s)+' qua '+legal(b,s,b.indexOf(s)).map(m=>square(m.t)).join(', ')+'.')
 if(ideas.length<2){
  const loose=loosePieces(b,s)
  if(loose.length)ideas.push('Tìm cách nối quân để bảo vệ '+piece(b,loose[0])+' trước khi tiến sâu.')
  else ideas.push('Chú ý các nước mở đường cho Xe và Pháo khi còn '+guards+' quân Sĩ, Tượng giữ cung '+color(-s)+'.')
 }
 return ideas.slice(0,3)
}
