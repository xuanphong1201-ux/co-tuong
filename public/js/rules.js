// 0..89 từ góc trên trái. Đỏ dương, Đen âm. K A E R C H P.
export const names=['','Tướng','Sĩ','Tượng','Xe','Pháo','Mã','Tốt']
export const glyph=p=>(p>0?' 帥仕相俥炮傌兵':' 將士象車砲馬卒')[Math.abs(p)]
export const color=s=>s===1?'Đỏ':'Đen'
export const x=i=>i%9
export const y=i=>Math.floor(i/9)
export const crossed=(i,s)=>s===1?i<45:i>=45
export function initial(){
 const row=[4,6,3,2,1,2,3,6,4,0,0,0,0,0,0,0,0,0,0,5,0,0,0,0,0,5,0,7,0,7,0,7,0,7,0,7,...Array(9).fill(0)]
 return row.map(p=>-p||0).concat(row.reverse())
}
export function position(map){
 const b=Array(90).fill(0)
 for(const [i,p] of Object.entries(map)) b[i]=p
 return b
}
const orth=[[1,0],[-1,0],[0,1],[0,-1]], diag=[[1,1],[1,-1],[-1,1],[-1,-1]]
const jumps=diag.flatMap(([a,b])=>[[a*2,b],[a,b*2]])
const inside=(a,b)=>a>=0&&a<9&&b>=0&&b<10
const palace=(a,b,s)=>a>=3&&a<=5&&(s===1?b>=7:b<=2)
// Tìm đòn chiếu từ vị trí Tướng. Sĩ và Tượng đối phương không thể sang cung này.
export function check(b,s){
 const k=b.indexOf(s)
 if(k<0)return true
 const u=x(k),v=y(k)
 for(const [dx,dy] of orth){
  let screen=false
  for(let a=u+dx,r=v+dy;inside(a,r);a+=dx,r+=dy){
   const p=-s*b[r*9+a]
   if(!p)continue
   if(screen){if(p===5)return true;break}
   if(p===4||p===1&&!dx||p===7&&a===u+dx&&r===v+dy&&dy!==s)return true
   screen=true
  }
 }
 for(const [a,r] of jumps){
  if(inside(u+a,v+r)&&b[k+a+9*r]===-6*s&&!b[k+Math.sign(a)+9*Math.sign(r)])return true
 }
 return false
}
export function legal(b,s,only=-1,captures=false){
 const moves=[]
 for(let f=only<0?0:only;f<(only<0?90:only+1);f++){
  const p=b[f]*s
  if(!(p>0))continue
  const u=x(f),v=y(f)
  function add(a,r){
   if(!inside(a,r))return
   const t=r*9+a,q=b[t]
   if(q*s>0||q===-s||captures&&!q)return
   b[t]=s*p;b[f]=0
   if(!check(b,s))moves.push({f,t})
   b[f]=s*p;b[t]=q
  }
  if(p===4||p===5){
   for(const [dx,dy] of orth){
    let screen=false
    for(let a=u+dx,r=v+dy;inside(a,r);a+=dx,r+=dy){
     if(!b[r*9+a]){if(!screen&&!captures)add(a,r);continue}
     if(p===4||screen){add(a,r);break}
     screen=true
    }
   }
  }else if(p===6){
   for(const [dx,dy] of jumps)if(!b[f+(Math.abs(dx)===2?dx/2:9*dy/2)])add(u+dx,v+dy)
  }else if(p===3){
   for(const [dx,dy] of diag){
    const t=f+2*(dx+9*dy)
    if(!crossed(t,s)&&!b[f+dx+9*dy])add(u+dx*2,v+dy*2)
   }
  }else if(p===7){
   add(u,v-s)
   if(crossed(f,s)){add(u+1,v);add(u-1,v)}
  }else{
   for(const [dx,dy] of p===1?orth:diag)if(palace(u+dx,v+dy,s))add(u+dx,v+dy)
  }
 }
 return moves
}
export function after(b,{f,t}){
 const next=b.slice();next[t]=next[f];next[f]=0;return next
}
export function notation(b,{f,t},lang='vi'){
 const s=Math.sign(b[f]),p=Math.abs(b[f]),file=i=>s===1?9-x(i):x(i)+1
 const line=b.map((q,i)=>q===b[f]&&x(i)===x(f)?i:-1).filter(i=>i>=0)
 if(s===-1)line.reverse()
 const rank=line.indexOf(f)
 const which=line.length===1?file(f):rank===0?'trước':rank===line.length-1?'sau':'giữa '+rank
 const dir=(y(f)-y(t))*s
 const target=!dir||[2,3,6].includes(p)?file(t):Math.abs(dir)
 if(lang==='off')return names[p]
 const single=line.length===1,front=rank===0,rear=rank===line.length-1
 if(lang==='zh'){
  const digits='〇一二三四五六七八九',symbol=(s>0?' 帥仕相車炮馬兵':' 將士象車砲馬卒')[p]
  const order=front?'前':rear?'後':line.length===3?'中':digits[rank+1]
  return (single?symbol+digits[file(f)]:order+symbol)+(!dir?'平':dir>0?'進':'退')+digits[target]
 }
 if(lang==='wxf'){
  const symbol=' KAERCHP'[p]
  const source=single?symbol+file(f):p===7&&line.length>2?String(rank+1)+file(f):symbol+(front?'+':'-')
  return source+(!dir?'.':dir>0?'+':'-')+target
 }
 return names[p]+' '+which+' '+(!dir?'bình':dir>0?'tiến':'thoái')+' '+target
}
// Reconstruct the file order at each turn, including pieces captured later.
export function moveNames(g,lang){
 const b=g.b.slice(),list=[]
 for(let i=g.moves.length-1;i>=0;i--){
  const m=g.moves[i]
  b[m.f]=m.p;b[m.t]=m.taken
  list[i]=notation(b,m,lang)
 }
 return list
}
export const key=(b,s)=>s+':'+b.join(',')
export function game(b=initial(),s=1){
 return {b,s,quiet:0,keys:[key(b,s)],moves:[],result:null}
}
export function result(g){
 const {b,s,keys,quiet}=g
 if(!legal(b,s).length)return {win:-s,why:check(b,s)?'Chiếu bí':'Hết nước đi'}
 if(quiet>=120)return {win:0,why:'60 nước không ăn quân'}
 if(keys.filter(k=>k===keys.at(-1)).length>=3)return {win:0,why:'Lặp thế ba lần'}
 return null
}
export function play(g,m){
 if(g.result||!m||!Number.isInteger(m.f)||m.f<0||m.f>=90||!legal(g.b,g.s,m.f).some(a=>a.t===m.t))return false
 const {f,t}=m
 g.moves.push({f,t,p:g.b[f],taken:g.b[t],text:notation(g.b,m),quiet:g.quiet})
 g.quiet=g.b[t]?0:g.quiet+1
 g.b=after(g.b,m);g.s=-g.s;g.keys.push(key(g.b,g.s));g.result=result(g)
 return true
}
export function undo(g){
 const m=g.moves.pop()
 if(!m)return
 g.b=g.b.slice();g.b[m.f]=m.p;g.b[m.t]=m.taken
 g.s=-g.s;g.quiet=m.quiet;g.keys.pop();g.result=null
}
export function explain(b,f,t){
 const p=Math.abs(b[f]),a=Math.abs(x(f)-x(t)),r=Math.abs(y(f)-y(t)),s=Math.sign(b[f])
 if(b[t]*s>0)return 'Quân cùng phe đang đứng đó. Hãy chọn một điểm trống hoặc quân địch.'
 if(p<=2&&!palace(x(t),y(t),s))return 'Tướng và Sĩ phải ở trong cung có hai đường chéo.'
 if(p===1&&a+r!==1)return 'Tướng chỉ đi một bước ngang hoặc dọc.'
 if(p===2&&(a!==1||r!==1))return 'Sĩ chỉ đi chéo một bước.'
 if(p===3){
  if(crossed(t,s))return 'Tượng phải ở bên sông của mình.'
  if(a!==2||r!==2)return 'Tượng đi chéo đúng hai điểm.'
  if(b[(f+t)/2])return 'Mắt Tượng bị chặn. Hãy dời quân ở giữa đường chéo trước.'
 }
 if(p===6){
  if(a*r!==2)return 'Mã đi hình chữ L, hai điểm theo một hướng và một điểm sang bên.'
  if(b[f+(a===2?Math.sign(t%9-f%9):9*Math.sign(t-f))])return 'Mã bị cản chân. Điểm sát Mã theo hướng đi hai bước phải trống.'
 }
 if(p===7&&(a+r!==1||(y(t)-y(f))*s>0||a&&!crossed(f,s)))return 'Tốt tiến một bước, qua sông mới được đi ngang và không bao giờ lùi.'
 if(p===4||p===5){
  if(a&&r)return 'Xe và Pháo chỉ đi theo đường thẳng ngang hoặc dọc.'
  const d=Math.sign(t-f)*(a?1:9)
  let n=0
  for(let i=f+d;i!==t;i+=d)if(b[i])n++
  if(p===5&&b[t]&&n!==1)return 'Pháo cần đúng một quân làm ngòi để ăn. Hiện có '+n+' quân ở giữa.'
  if(n&&!(p===5&&b[t]))return 'Đường đã bị chặn. Khi đi đến điểm trống, quân này không thể nhảy qua quân khác.'
 }
 const next=after(b,{f,t}),k=next.indexOf(s),j=next.indexOf(-s)
 if(x(k)===x(j)&&!next.slice(Math.min(k,j)+9,Math.max(k,j)).some((q,i)=>i%9===0&&q))return 'Nước này làm lộ mặt Tướng. Phải có quân che giữa hai Tướng cùng cột.'
 return 'Sau nước này Tướng của bạn vẫn bị tấn công. Hãy tránh, che đường chiếu hoặc ăn quân chiếu.'
}
