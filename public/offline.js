// Tạo bằng node offline.js
(()=>{
window.offlineWorker="const modules={};\nmodules[\"rules.js\"]=(()=>{\n// 0..89 từ góc trên trái. Đỏ dương, Đen âm. K A E R C H P.\nconst names=['','Tướng','Sĩ','Tượng','Xe','Pháo','Mã','Tốt']\nconst glyph=p=>(p>0?' 帥仕相俥炮傌兵':' 將士象車砲馬卒')[Math.abs(p)]\nconst color=s=>s===1?'Đỏ':'Đen'\nconst x=i=>i%9\nconst y=i=>Math.floor(i/9)\nconst crossed=(i,s)=>s===1?i<45:i>=45\nfunction initial(){\n const row=[4,6,3,2,1,2,3,6,4,0,0,0,0,0,0,0,0,0,0,5,0,0,0,0,0,5,0,7,0,7,0,7,0,7,0,7,...Array(9).fill(0)]\n return row.map(p=>-p||0).concat(row.reverse())\n}\nfunction position(map){\n const b=Array(90).fill(0)\n for(const [i,p] of Object.entries(map)) b[i]=p\n return b\n}\nconst orth=[[1,0],[-1,0],[0,1],[0,-1]], diag=[[1,1],[1,-1],[-1,1],[-1,-1]]\nconst jumps=diag.flatMap(([a,b])=>[[a*2,b],[a,b*2]])\nconst inside=(a,b)=>a>=0&&a<9&&b>=0&&b<10\nconst palace=(a,b,s)=>a>=3&&a<=5&&(s===1?b>=7:b<=2)\n// Tìm đòn chiếu từ vị trí Tướng. Sĩ và Tượng đối phương không thể sang cung này.\nfunction check(b,s){\n const k=b.indexOf(s)\n if(k<0)return true\n const u=x(k),v=y(k)\n for(const [dx,dy] of orth){\n  let screen=false\n  for(let a=u+dx,r=v+dy;inside(a,r);a+=dx,r+=dy){\n   const p=-s*b[r*9+a]\n   if(!p)continue\n   if(screen){if(p===5)return true;break}\n   if(p===4||p===1&&!dx||p===7&&a===u+dx&&r===v+dy&&dy!==s)return true\n   screen=true\n  }\n }\n for(const [a,r] of jumps){\n  if(inside(u+a,v+r)&&b[k+a+9*r]===-6*s&&!b[k+Math.sign(a)+9*Math.sign(r)])return true\n }\n return false\n}\nfunction legal(b,s,only=-1,captures=false){\n const moves=[]\n for(let f=only<0?0:only;f<(only<0?90:only+1);f++){\n  const p=b[f]*s\n  if(!(p>0))continue\n  const u=x(f),v=y(f)\n  function add(a,r){\n   if(!inside(a,r))return\n   const t=r*9+a,q=b[t]\n   if(q*s>0||q===-s||captures&&!q)return\n   b[t]=s*p;b[f]=0\n   if(!check(b,s))moves.push({f,t})\n   b[f]=s*p;b[t]=q\n  }\n  if(p===4||p===5){\n   for(const [dx,dy] of orth){\n    let screen=false\n    for(let a=u+dx,r=v+dy;inside(a,r);a+=dx,r+=dy){\n     if(!b[r*9+a]){if(!screen&&!captures)add(a,r);continue}\n     if(p===4||screen){add(a,r);break}\n     screen=true\n    }\n   }\n  }else if(p===6){\n   for(const [dx,dy] of jumps)if(!b[f+(Math.abs(dx)===2?dx/2:9*dy/2)])add(u+dx,v+dy)\n  }else if(p===3){\n   for(const [dx,dy] of diag){\n    const t=f+2*(dx+9*dy)\n    if(!crossed(t,s)&&!b[f+dx+9*dy])add(u+dx*2,v+dy*2)\n   }\n  }else if(p===7){\n   add(u,v-s)\n   if(crossed(f,s)){add(u+1,v);add(u-1,v)}\n  }else{\n   for(const [dx,dy] of p===1?orth:diag)if(palace(u+dx,v+dy,s))add(u+dx,v+dy)\n  }\n }\n return moves\n}\nfunction after(b,{f,t}){\n const next=b.slice();next[t]=next[f];next[f]=0;return next\n}\nfunction notation(b,{f,t}){\n const s=Math.sign(b[f]),p=Math.abs(b[f]),file=i=>s===1?9-x(i):x(i)+1\n const line=b.map((q,i)=>q===b[f]&&x(i)===x(f)?i:-1).filter(i=>i>=0)\n if(s===-1)line.reverse()\n const rank=line.indexOf(f)\n const which=line.length===1?file(f):rank===0?'trước':rank===line.length-1?'sau':'giữa '+rank\n const dir=(y(f)-y(t))*s\n return names[p]+' '+which+' '+(!dir?'bình':dir>0?'tiến':'thoái')+' '+(!dir||[2,3,6].includes(p)?file(t):Math.abs(dir))\n}\nconst key=(b,s)=>s+':'+b.join(',')\nfunction game(b=initial(),s=1){\n return {b,s,quiet:0,keys:[key(b,s)],moves:[],result:null}\n}\nfunction result(g){\n const {b,s,keys,quiet}=g\n if(!legal(b,s).length)return {win:-s,why:check(b,s)?'Chiếu bí':'Hết nước đi'}\n if(quiet>=120)return {win:0,why:'60 nước không ăn quân'}\n if(keys.filter(k=>k===keys.at(-1)).length>=3)return {win:0,why:'Lặp thế ba lần'}\n return null\n}\nfunction play(g,m){\n if(g.result||!m||!Number.isInteger(m.f)||m.f<0||m.f>=90||!legal(g.b,g.s,m.f).some(a=>a.t===m.t))return false\n const {f,t}=m\n g.moves.push({f,t,p:g.b[f],taken:g.b[t],text:notation(g.b,m),quiet:g.quiet})\n g.quiet=g.b[t]?0:g.quiet+1\n g.b=after(g.b,m);g.s=-g.s;g.keys.push(key(g.b,g.s));g.result=result(g)\n return true\n}\nfunction undo(g){\n const m=g.moves.pop()\n if(!m)return\n g.b=g.b.slice();g.b[m.f]=m.p;g.b[m.t]=m.taken\n g.s=-g.s;g.quiet=m.quiet;g.keys.pop();g.result=null\n}\nfunction explain(b,f,t){\n const p=Math.abs(b[f]),a=Math.abs(x(f)-x(t)),r=Math.abs(y(f)-y(t)),s=Math.sign(b[f])\n if(b[t]*s>0)return 'Quân cùng phe đang đứng đó. Hãy chọn một điểm trống hoặc quân địch.'\n if(p<=2&&!palace(x(t),y(t),s))return 'Tướng và Sĩ phải ở trong cung có hai đường chéo.'\n if(p===1&&a+r!==1)return 'Tướng chỉ đi một bước ngang hoặc dọc.'\n if(p===2&&(a!==1||r!==1))return 'Sĩ chỉ đi chéo một bước.'\n if(p===3){\n  if(crossed(t,s))return 'Tượng phải ở bên sông của mình.'\n  if(a!==2||r!==2)return 'Tượng đi chéo đúng hai điểm.'\n  if(b[(f+t)/2])return 'Mắt Tượng bị chặn. Hãy dời quân ở giữa đường chéo trước.'\n }\n if(p===6){\n  if(a*r!==2)return 'Mã đi hình chữ L, hai điểm theo một hướng và một điểm sang bên.'\n  if(b[f+(a===2?Math.sign(t%9-f%9):9*Math.sign(t-f))])return 'Mã bị cản chân. Điểm sát Mã theo hướng đi hai bước phải trống.'\n }\n if(p===7&&(a+r!==1||(y(t)-y(f))*s>0||a&&!crossed(f,s)))return 'Tốt tiến một bước, qua sông mới được đi ngang và không bao giờ lùi.'\n if(p===4||p===5){\n  if(a&&r)return 'Xe và Pháo chỉ đi theo đường thẳng ngang hoặc dọc.'\n  const d=Math.sign(t-f)*(a?1:9)\n  let n=0\n  for(let i=f+d;i!==t;i+=d)if(b[i])n++\n  if(p===5&&b[t]&&n!==1)return 'Pháo cần đúng một quân làm ngòi để ăn. Hiện có '+n+' quân ở giữa.'\n  if(n&&!(p===5&&b[t]))return 'Đường đã bị chặn. Khi đi đến điểm trống, quân này không thể nhảy qua quân khác.'\n }\n const next=after(b,{f,t}),k=next.indexOf(s),j=next.indexOf(-s)\n if(x(k)===x(j)&&!next.slice(Math.min(k,j)+9,Math.max(k,j)).some((q,i)=>i%9===0&&q))return 'Nước này làm lộ mặt Tướng. Phải có quân che giữa hai Tướng cùng cột.'\n return 'Sau nước này Tướng của bạn vẫn bị tấn công. Hãy tránh, che đường chiếu hoặc ăn quân chiếu.'\n}\n\nreturn {names,glyph,color,x,y,crossed,initial,position,check,legal,after,notation,key,game,result,play,undo,explain}\n})();\nmodules[\"engine.js\"]=(()=>{\nconst {legal,after,check,x,y,crossed,key}=modules[\"rules.js\"];\nconst levels=['Tập sự','Dễ','Trung bình','Khó','Cao thủ']\nconst values=[0,10000,200,210,920,455,420,100]\n// Bảng điểm tính từ góc nhìn Đỏ. Phản chiếu cho Đen.\nconst pst=values.map((v,p)=>Array.from({length:90},(_,i)=>{\n const center=4-Math.abs(4-x(i)),advance=9-y(i)\n return v+[0,-advance*6,center,center,center*3+advance*2,center*4,\n  center*8+Math.min(advance,9-advance)*6,(crossed(i,1)?85+center*12:0)+advance*5-(advance===9?45:0)][p]\n}))\nfunction evaluate(b,s){\n let score=0\n for(let i=0;i<90;i++){\n  const p=b[i]\n  if(p)score+=p>0?pst[p][i]:-pst[-p][89-i]\n }\n return score*s\n}\nconst same=(a,b)=>a&&a.f===b.f&&a.t===b.t\nfunction search(g,level=2,scale=1){\n const start=performance.now(),end=start+[90,210,620,1450,2700][level]*scale\n const max=[1,2,4,7,10][level],tt=new Map(),killers=[],path=new Map()\n const roots=legal(g.b,g.s)\n if(!roots.length)return null\n const blunder=[.68,.22,0,0,0][level]\n if(Math.random()<blunder*(2-scale))return roots[Math.floor(Math.random()*roots.length)]\n let best=roots[0],nodes=0\n const timeout=Symbol()\n for(const k of g.keys.slice(-g.quiet-1,-1))path.set(k,(path.get(k)||0)+1)\n function neg(b,s,depth,alpha,beta,ply,quiet){\n  if((++nodes&127)===0&&performance.now()>=end)throw timeout\n  const id=key(b,s),count=path.get(id)||0,cacheKey=id+'/'+quiet\n  const entry=tt.get(cacheKey),original=alpha\n  if(count>=2||quiet>=120)return legal(b,s).length?0:-50000+ply\n  if(!count&&depth>0&&entry&&entry.depth>=depth){\n   if(entry.type===0||entry.type===1&&entry.score>=beta||entry.type===-1&&entry.score<=alpha)return entry.score\n  }\n  const q=depth<=0,forced=check(b,s)\n  let score=-Infinity,move\n  if(q&&!forced){\n   score=evaluate(b,s)\n   if(score>=beta)return beta\n   alpha=Math.max(alpha,score)\n  }\n  const moves=legal(b,s,-1,q&&!forced)\n  if(!moves.length)return q&&!forced&&legal(b,s).length?score:-50000+ply\n  if(depth<=-(level<2?2:6))return evaluate(b,s)\n  for(const m of moves)m.rank=same(entry?.move,m)?1e6:b[m.t]?10000+values[Math.abs(b[m.t])]*12-values[Math.abs(b[m.f])]:same(killers[ply],m)?500:0\n  moves.sort((a,b)=>b.rank-a.rank)\n  path.set(id,count+1)\n  for(const m of moves){\n   const value=-neg(after(b,m),-s,depth-1,-beta,-alpha,ply+1,b[m.t]?0:quiet+1)\n   if(value>score){score=value;move=m}\n   if(score>alpha)alpha=score\n   if(alpha>=beta){if(!b[m.t])killers[ply]=m;break}\n  }\n  if(count)path.set(id,count);else path.delete(id)\n  if(!q&&!count&&tt.size<60000)tt.set(cacheKey,{depth,score,move,type:score<=original?-1:score>=beta?1:0})\n  if(!ply&&move)best=move\n  return score\n }\n for(let d=1;d<=max;d++){\n  try{if(neg(g.b,g.s,d,-Infinity,Infinity,0,g.quiet)>49000)break}\n  catch(e){if(e!==timeout)throw e;break}\n }\n return {f:best.f,t:best.t}\n}\n\nreturn {levels,values,search}\n})();\nmodules[\"ai.worker.js\"]=(()=>{\nconst {search}=modules[\"engine.js\"];\nself.onmessage=({data:{g,level,scale}})=>self.postMessage(search(g,level,scale))\n\nreturn {}\n})();\n";
const modules={};
modules["rules.js"]=(()=>{
// 0..89 từ góc trên trái. Đỏ dương, Đen âm. K A E R C H P.
const names=['','Tướng','Sĩ','Tượng','Xe','Pháo','Mã','Tốt']
const glyph=p=>(p>0?' 帥仕相俥炮傌兵':' 將士象車砲馬卒')[Math.abs(p)]
const color=s=>s===1?'Đỏ':'Đen'
const x=i=>i%9
const y=i=>Math.floor(i/9)
const crossed=(i,s)=>s===1?i<45:i>=45
function initial(){
 const row=[4,6,3,2,1,2,3,6,4,0,0,0,0,0,0,0,0,0,0,5,0,0,0,0,0,5,0,7,0,7,0,7,0,7,0,7,...Array(9).fill(0)]
 return row.map(p=>-p||0).concat(row.reverse())
}
function position(map){
 const b=Array(90).fill(0)
 for(const [i,p] of Object.entries(map)) b[i]=p
 return b
}
const orth=[[1,0],[-1,0],[0,1],[0,-1]], diag=[[1,1],[1,-1],[-1,1],[-1,-1]]
const jumps=diag.flatMap(([a,b])=>[[a*2,b],[a,b*2]])
const inside=(a,b)=>a>=0&&a<9&&b>=0&&b<10
const palace=(a,b,s)=>a>=3&&a<=5&&(s===1?b>=7:b<=2)
// Tìm đòn chiếu từ vị trí Tướng. Sĩ và Tượng đối phương không thể sang cung này.
function check(b,s){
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
function legal(b,s,only=-1,captures=false){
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
function after(b,{f,t}){
 const next=b.slice();next[t]=next[f];next[f]=0;return next
}
function notation(b,{f,t}){
 const s=Math.sign(b[f]),p=Math.abs(b[f]),file=i=>s===1?9-x(i):x(i)+1
 const line=b.map((q,i)=>q===b[f]&&x(i)===x(f)?i:-1).filter(i=>i>=0)
 if(s===-1)line.reverse()
 const rank=line.indexOf(f)
 const which=line.length===1?file(f):rank===0?'trước':rank===line.length-1?'sau':'giữa '+rank
 const dir=(y(f)-y(t))*s
 return names[p]+' '+which+' '+(!dir?'bình':dir>0?'tiến':'thoái')+' '+(!dir||[2,3,6].includes(p)?file(t):Math.abs(dir))
}
const key=(b,s)=>s+':'+b.join(',')
function game(b=initial(),s=1){
 return {b,s,quiet:0,keys:[key(b,s)],moves:[],result:null}
}
function result(g){
 const {b,s,keys,quiet}=g
 if(!legal(b,s).length)return {win:-s,why:check(b,s)?'Chiếu bí':'Hết nước đi'}
 if(quiet>=120)return {win:0,why:'60 nước không ăn quân'}
 if(keys.filter(k=>k===keys.at(-1)).length>=3)return {win:0,why:'Lặp thế ba lần'}
 return null
}
function play(g,m){
 if(g.result||!m||!Number.isInteger(m.f)||m.f<0||m.f>=90||!legal(g.b,g.s,m.f).some(a=>a.t===m.t))return false
 const {f,t}=m
 g.moves.push({f,t,p:g.b[f],taken:g.b[t],text:notation(g.b,m),quiet:g.quiet})
 g.quiet=g.b[t]?0:g.quiet+1
 g.b=after(g.b,m);g.s=-g.s;g.keys.push(key(g.b,g.s));g.result=result(g)
 return true
}
function undo(g){
 const m=g.moves.pop()
 if(!m)return
 g.b=g.b.slice();g.b[m.f]=m.p;g.b[m.t]=m.taken
 g.s=-g.s;g.quiet=m.quiet;g.keys.pop();g.result=null
}
function explain(b,f,t){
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

return {names,glyph,color,x,y,crossed,initial,position,check,legal,after,notation,key,game,result,play,undo,explain}
})();
modules["engine.js"]=(()=>{
const {legal,after,check,x,y,crossed,key}=modules["rules.js"];
const levels=['Tập sự','Dễ','Trung bình','Khó','Cao thủ']
const values=[0,10000,200,210,920,455,420,100]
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
function search(g,level=2,scale=1){
 const start=performance.now(),end=start+[90,210,620,1450,2700][level]*scale
 const max=[1,2,4,7,10][level],tt=new Map(),killers=[],path=new Map()
 const roots=legal(g.b,g.s)
 if(!roots.length)return null
 const blunder=[.68,.22,0,0,0][level]
 if(Math.random()<blunder*(2-scale))return roots[Math.floor(Math.random()*roots.length)]
 let best=roots[0],nodes=0
 const timeout=Symbol()
 for(const k of g.keys.slice(-g.quiet-1,-1))path.set(k,(path.get(k)||0)+1)
 function neg(b,s,depth,alpha,beta,ply,quiet){
  if((++nodes&127)===0&&performance.now()>=end)throw timeout
  const id=key(b,s),count=path.get(id)||0,cacheKey=id+'/'+quiet
  const entry=tt.get(cacheKey),original=alpha
  if(count>=2||quiet>=120)return legal(b,s).length?0:-50000+ply
  if(!count&&depth>0&&entry&&entry.depth>=depth){
   if(entry.type===0||entry.type===1&&entry.score>=beta||entry.type===-1&&entry.score<=alpha)return entry.score
  }
  const q=depth<=0,forced=check(b,s)
  let score=-Infinity,move
  if(q&&!forced){
   score=evaluate(b,s)
   if(score>=beta)return beta
   alpha=Math.max(alpha,score)
  }
  const moves=legal(b,s,-1,q&&!forced)
  if(!moves.length)return q&&!forced&&legal(b,s).length?score:-50000+ply
  if(depth<=-(level<2?2:6))return evaluate(b,s)
  for(const m of moves)m.rank=same(entry?.move,m)?1e6:b[m.t]?10000+values[Math.abs(b[m.t])]*12-values[Math.abs(b[m.f])]:same(killers[ply],m)?500:0
  moves.sort((a,b)=>b.rank-a.rank)
  path.set(id,count+1)
  for(const m of moves){
   const value=-neg(after(b,m),-s,depth-1,-beta,-alpha,ply+1,b[m.t]?0:quiet+1)
   if(value>score){score=value;move=m}
   if(score>alpha)alpha=score
   if(alpha>=beta){if(!b[m.t])killers[ply]=m;break}
  }
  if(count)path.set(id,count);else path.delete(id)
  if(!q&&!count&&tt.size<60000)tt.set(cacheKey,{depth,score,move,type:score<=original?-1:score>=beta?1:0})
  if(!ply&&move)best=move
  return score
 }
 for(let d=1;d<=max;d++){
  try{if(neg(g.b,g.s,d,-Infinity,Infinity,0,g.quiet)>49000)break}
  catch(e){if(e!==timeout)throw e;break}
 }
 return {f:best.f,t:best.t}
}

return {levels,values,search}
})();
modules["tutorial.js"]=(()=>{
const {position,initial,after,legal,check,notation}=modules["rules.js"];

const setup=pieces=>position({3:-1,85:1,...pieces})
const read=(text,b=initial(),focus=[])=>({text,b,focus})
const task=(text,b,f,t,demo=false,s=1)=>({text,b,f,t,demo,s})
const demo=(...args)=>task(...args,true)
const lesson=(title,...steps)=>({title,steps})
const front=setup({49:7,30:-7})
const open=setup({4:0,3:0,5:-1,85:0,84:1,39:4})
const danger=setup({49:-4,54:4,63:0,64:4})
const mateBoard=position({4:-1,86:1,12:4,0:4})
const trapped=position({4:-1,86:1,12:4})
const first=initial(),center=after(first,{f:70,t:67}),horse=after(center,{f:1,t:20})
const basics=[
 lesson('Làm quen bàn cờ',
 read('Ta là Kỳ Lão. Mỗi bên có 16 quân. Bạn cầm Đỏ ở dưới, đi trước. Hai bên luân phiên đi mỗi lượt một quân. Mục tiêu là khiến đối thủ không còn nước hợp lệ.'),
 read('Có 9 đường dọc và 10 đường ngang. Đặt quân trên 90 giao điểm, kể cả ở mép bàn. Chấm vàng là ví dụ về giao điểm, đừng đặt vào giữa ô vuông.',first,[37,39,41,43]),
 read('Dải sáng giữa bàn là sông. Từ phía Đỏ, đi lên là tiến. Khi Tốt đặt chân lên bờ bên kia, nó được đi ngang. Tượng luôn ở lại bên nhà.',first,[36,44,45,53]),
 read('Hai vùng có dấu chéo là cung, mỗi cung có 9 điểm. Tướng và hai Sĩ chỉ được đi trong cung nhà.',first,[3,4,5,12,13,14,21,22,23,66,67,68,75,76,77,84,85,86]),
 read('Hàng cuối đối xứng qua Tướng. Từ mỗi góc vào là Xe, Mã, Tượng, Sĩ. Hai Pháo ở hàng thứ ba, năm Tốt cách nhau một cột ở hàng thứ tư.',first,[81,82,83,84,85,64,70,54,56,58,60,62]),
 read('Chạm một quân để xem nước hợp lệ. Chấm xanh là điểm trống, vòng đỏ là quân có thể ăn. Đi đến chỗ đối phương sẽ lấy quân ấy khỏi bàn. Chạm lại để bỏ chọn.'),
 task('Thử đi nước đầu tiên. Chạm Tốt giữa của Đỏ rồi chạm điểm sáng ngay phía trước.',first,58,49)),
 lesson('Tướng · Giữ cung',
 read('Tướng là quân phải bảo vệ. Tướng đi ngang hoặc dọc một giao điểm, không đi chéo. Hai Tướng không được nhìn thẳng nhau trên một cột trống.',setup({}),[66,67,68,75,76,77,84,85,86]),
 demo('Quan sát Tướng tiến từ đáy cung lên tâm cung. Từ tâm, Tướng vẫn không được rời cung.',setup({}),85,76),
 task('Đưa Tướng sang phải một bước, vẫn ở hàng cuối. Đi sang trái sẽ lộ mặt với Tướng Đen.',setup({}),85,86),
 task('Tốt địch đang chiếu từ phía trước và không có quân bảo vệ. Hãy dùng Tướng ăn nó.',setup({76:-7}),85,76)),
 lesson('Sĩ · Hộ vệ',
 read('Sĩ đi chéo đúng một bước theo đường chéo trong cung. Vì thế một Sĩ chỉ đến được tâm và bốn góc. Thường nên để Sĩ che Tướng.',setup({84:2}),[66,68,76,84,86]),
 demo('Sĩ từ góc trái lên tâm cung. Từ đây Sĩ có thể trở về một trong hai góc sau.',setup({84:2}),84,76),
 task('Đưa Sĩ ở tâm đến góc trên bên phải của cung.',setup({76:2}),76,68),
 task('Dùng Sĩ từ góc phải ăn Tốt đang chiếu ở tâm cung.',setup({86:2,76:-7}),86,76)),
 lesson('Tượng · Mắt Tượng',
 read('Tượng đi chéo đúng hai điểm và không qua sông. Điểm ở giữa được gọi là mắt Tượng. Chỉ cần một quân bất kỳ đứng đó là đường đi bị chặn.',setup({83:3}),[73,75]),
 demo('Tượng đi qua mắt trống để lên giữa. Nó không thể dừng lại ở mắt.',setup({83:3}),83,67),
 task('Tốt ở bên phải đã bịt mắt Tượng. Hãy đưa Tượng chéo lên bên trái theo đường còn trống.',setup({83:3,75:7}),83,63),
 task('Ăn Mã Đen bằng Tượng. Quân ở bờ bên kia sông nằm ngoài tầm với.',setup({67:3,47:-6,27:-7}),67,47)),
 lesson('Xe · Đường thẳng',
 read('Xe đi ngang hoặc dọc bao xa cũng được nếu đường đi trống. Xe chỉ ăn được quân địch đầu tiên trên đường ấy. Một Xe trên cột trống kiểm soát cả cột.',setup({63:4})),
 demo('Xe tiến một mạch bốn bước đến bờ sông bên kia.',setup({72:4}),72,36),
 task('Đi Xe ngang sang phải tới điểm vàng. Xe không đi chéo.',setup({63:4}),63,68),
 task('Hai quân Đen đứng cùng cột. Hãy ăn quân gần hơn, vì Xe không nhảy qua nó được.',setup({72:4,36:-7,18:-5}),72,36)),
 lesson('Pháo · Tìm ngòi',
 read('Khi không ăn quân, Pháo đi như Xe. Khi ăn, phải có đúng một quân ở giữa, gọi là ngòi. Ngòi có thể thuộc bất kỳ bên nào và vẫn ở nguyên chỗ.',setup({64:5,46:7,19:-4}),[46]),
 demo('Pháo mượn Tốt làm ngòi, nhảy qua nó để ăn Xe ở xa.',setup({64:5,46:7,19:-4}),64,19),
 task('Cùng hàng với Xe nhưng chưa có ngòi. Hãy đưa Pháo đến điểm sáng để chuẩn bị tấn công theo cột.',setup({64:5,70:-4,39:7,21:-6}),64,66),
 task('Bên trái có hai ngòi, phía trước chỉ có một. Hãy ăn Mã bằng Pháo.',setup({67:5,66:7,65:-7,63:-4,40:-7,22:-6}),67,22)),
 lesson('Mã · Cản chân',
 read('Mã đi hình chữ L. Hãy hình dung một bước thẳng rồi một bước chéo ra xa. Điểm thẳng đầu tiên là chân Mã. Nếu chân bị chặn, cả hai nhánh chéo đó đều bị khóa.',setup({58:6}),[49,57,59,67]),
 demo('Mã tiến hai hàng và lệch phải một cột. Chân ngay phía trên Mã phải trống.',setup({58:6}),58,41),
 task('Tốt chặn chân phía trước. Dùng chân bên phải để đi hai cột sang phải và một hàng lên.',setup({58:6,49:7}),58,51),
 task('Quân bên trái đang chặn chân trái. Hãy dùng chân phía trước để ăn Pháo Đen.',setup({58:6,57:-7,39:-5}),58,39)),
 lesson('Tốt · Qua sông',
 read('Trước khi qua sông, Tốt chỉ tiến thẳng một điểm. Qua sông rồi, mỗi lượt có thể tiến hoặc đi ngang một điểm. Tốt không được lùi, không phong cấp và ăn giống cách đi.',front),
 demo('Tốt Đỏ từ bờ nhà tiến sang bờ đối phương. Ngay lượt sau nó có thể đi ngang.',front,49,40),
 task('Đưa Tốt qua sông. Chưa sang bờ bên kia thì không thể đi ngang.',front,49,40),
 task('Tốt đã qua sông. Đi ngang sang trái để ăn Pháo.',setup({40:7,39:-5}),40,39),
 task('Đổi vai một lượt. Đen tiến theo hướng ngược lại, về cuối bàn phía dưới. Hãy dùng Tốt Đen ăn Tốt Đỏ.',setup({31:-7,40:7}),31,40,false,-1)),
 lesson('Chiếu và thoát chiếu',
 read('Khi một quân dọa ăn Tướng ở lượt kế tiếp, đó là chiếu. Tướng bị chiếu sáng đỏ. Bên bị chiếu phải hóa giải ngay, kể cả khi đang có cơ hội ăn quân khác.',danger,[49]),
 task('Cách thứ nhất là tránh. Đưa Tướng sang phải, ra khỏi cột của Xe. Không được sang trái vì Tướng Đen đang nhìn xuống.',danger,85,86),
 task('Cách thứ hai là che. Đưa Xe ở hàng áp chót vào giữa Tướng và Xe Đen. Khi bị Mã chiếu, có thể chặn chân Mã.',danger,64,67),
 task('Cách thứ ba là ăn quân chiếu. Lần này dùng Xe Đỏ bắt Xe Đen.',setup({49:-4,45:4}),45,49),
 read('Với Pháo, có thể rút ngòi hoặc thêm một quân để có hai ngòi. Sau khi đỡ, nhớ kiểm tra cả những hướng tấn công khác.',setup({22:-5,58:4}),[58]),
 task('Pháo đang mượn chính Xe của ta làm ngòi. Hãy rút Xe sang phải một cột.',setup({22:-5,58:4}),58,59)),
 lesson('Lộ mặt Tướng',
 read('Hai Tướng không thể ở trên cùng đường dọc mà không có quân xen giữa. Quân che duy nhất bị ràng buộc, dù nó vẫn có thể đi dọc cột ấy.',position({4:-1,85:1,49:5}),[49]),
 task('Hãy giữ Pháo trên cột giữa và tiến tới bờ đối phương. Thử đi ngang để thấy vì sao bị cấm.',position({4:-1,85:1,49:5}),49,40),
 task('Tướng Đen đang khống chế cột bên phải. Đưa Tướng Đỏ vào giữa đáy cung để không lộ mặt.',open,84,85)),
 lesson('Chiếu bí và hết nước',
 read('Chiếu bí xảy ra khi Tướng đang bị chiếu và không thể thoát. Ở đây Xe trên cùng chiếu ngang, Xe thứ hai chặn đường xuống. Đen thua ngay, không cần ăn Tướng.',mateBoard,[4,13]),
 task('Đến lượt bạn. Đưa Xe ở cột trái lên hàng đầu để chiếu bí.',position({4:-1,86:1,12:4,36:4}),36,0),
 read('Nếu đến lượt Đen ở thế này, Tướng không bị chiếu nhưng cả ba lối đều bị khóa. Xe giữ bên trái và phía dưới, Tướng Đỏ giữ cột bên phải. Hết nước đi cũng là thua.',trapped,[3,5,13]),
 task('Khóa đường xuống và lối trái bằng một nước Xe ngang, để Đen hết nước đi.',position({4:-1,86:1,9:4}),9,12),
 read('Ván hòa khi cùng thế và cùng lượt xuất hiện lần thứ ba, kể cả chiếu lặp. Sau 60 lượt mỗi bên liên tiếp không ăn quân, ván cũng hòa.')),
 lesson('Giá trị và khai cuộc',
 read('Ước lượng để cân nhắc đổi quân. Xe khoảng 9 điểm, Pháo và Mã khoảng 4 đến 4,5, Sĩ và Tượng khoảng 2, Tốt 1 và mạnh hơn khi qua sông. Tướng là vô giá.'),
 read('Trước khi đi, tự hỏi đối phương đang dọa gì, quân mình có ai bảo vệ và sau khi đi có bỏ hở Tướng không. Đầu ván hãy mở đường cho Xe, đưa Mã ra, hạn chế đi Tướng sớm.'),
 read('Đọc biên bản từ bên đang đi. Đếm cột từ phải sang trái, từ 1 đến 9. Bình là đi ngang đến cột ghi sau. Tiến hoặc thoái ghi số bước nếu đi thẳng, cột đích nếu đi chéo hay đi Mã.',first,[70,67]),
 demo('Pháo 2 bình 5 là Pháo đầu. Đưa Pháo vào cột giữa để gây sức ép lên Tốt trung tâm.',first,70,67),
 task('Tự khai cuộc bằng Pháo đầu. Chọn Pháo bên phải của Đỏ rồi đưa vào giữa.',first,70,67),
 task('Đổi sang Đen. Đưa Mã bên trái màn hình vào trong để giữ Tốt giữa. Đây là nửa đầu của Bình phong Mã.',center,1,20,false,-1),
 task('Sau khi Đỏ cũng ra Mã, hãy đưa Mã Đen còn lại vào vị trí đối xứng. Hai Mã cùng giữ trung lộ.',after(horse,{f:82,t:65}),7,24,false,-1),
 task('Mã trái đã rời góc, Xe có đường ra. Bình Xe vào cột bên cạnh để chuẩn bị tiến.',after(after(horse,{f:82,t:65}),{f:7,t:24}),81,82))
]

// Mỗi hàng là thế xuất phát, lời gợi ý và một biến mẫu. Chấp nhận cả lời giải khác.
const puzzles=[
 ['Song Xe',{12:4,36:4},'Một Xe giữ lối xuống. Xe kia chiếu ngang từ mép trái.',36,0],
 ['Mã trợ Xe',{20:6,44:4},'Mã đang giữ điểm ngay dưới Tướng. Hãy đưa Xe lên hàng đầu.',44,8],
 ['Xe và Pháo',{10:5,11:7,36:4},'Tốt là ngòi cho Pháo giữ đường xuống. Xe có thể chiếu ngang.',36,0],
 ['Pháo trùng',{10:6,40:5,54:5},'Mã khóa lối trái, Tướng Đỏ khóa lối phải. Đưa Pháo sau vào cột của Pháo trước.',54,58],
 ['Tốt áp thành',{22:7,45:4},'Tốt khống chế lối tiến của Tướng Đen. Chiếu ngang bằng Xe.',45,0],
 ['Khóa cung',{21:4,23:4,31:7,54:5},'Hai Xe gác hai cánh. Đưa Pháo vào sau Tốt để chiếu dọc.',54,58],
 ['Mã nhập cung',{12:4,34:6,5:-2},'Xe khóa trái và lối xuống. Đưa Mã tới cột bên phải Tướng Đen, cách hai hàng.',34,23],
 ['Pháo mượn ngòi',{12:4,40:-7,54:5},'Tốt Đen có thể làm ngòi. Đưa Pháo vào cột giữa để chiếu.',54,58],
 ['Dồn xuống cung',{9:4,27:4,31:7},'Chiếu ngang bằng Xe trước. Khi Tướng xuống, dùng Xe sau chiếu ngang lần nữa.',9,0,4,13,27,9],
 ['Hai lần chiếu',{17:4,35:4,29:6},'Từ cánh phải, lần lượt đưa hai Xe lên hai hàng đầu.',17,8,4,13,35,17]
].map(([title,map,hint,f,t,a,b,c,d])=>({title,hint,b:position({4:-1,86:1,...map}),line:[{f,t},...(a==null?[]:[{f:a,t:b},{f:c,t:d}])]}))
const mate=(b,s)=>check(b,s)&&!legal(b,s).length
function solve(b,s){
 return legal(b,s).find(m=>mate(after(b,m),-s))
}
function puzzleReply(b,m,two){
 const next=after(b,m)
 if(mate(next,-1))return []
 if(!two||!check(next,-1))return null
 const replies=legal(next,-1)
 for(const r of replies)if(!solve(after(next,r),1))return null
 return [replies[0],solve(after(next,replies[0]),1)]
}
const lessons=[...basics,...puzzles.map(p=>lesson('Sát cục · '+p.title,{...p,puzzle:true,text:'Chiếu bí trong '+(p.line.length===1?'một nước.':'hai nước chiếu liên tiếp.')+' Bạn cầm Đỏ. Hãy tìm cách khóa mọi đường thoát.'})),lesson('Trận thử cùng Kỳ Lão',{trial:true})]
function advice(step){
 if(step.puzzle)return step.hint+' '+notation(step.b,step.line[0])+'.'
 if(step.f!=null)return 'Chọn quân có vòng vàng, rồi đi theo mũi tên. '+notation(step.b,step)+'.'
 return step.focus?.length?'Hãy quan sát các điểm màu vàng trên bàn cờ.':'Đỏ đi trước. Chọn một quân của bên đến lượt để nhìn các nước đi.'
}

return {basics,puzzles,mate,solve,puzzleReply,lessons,advice}
})();
modules["tower.js"]=(()=>{
const {initial}=modules["rules.js"];
const {puzzles}=modules["tutorial.js"];
const bosses=['Thạch Vệ','Trúc Kiếm','Hồ Ly','Thiết Ngưu','Hỏa Long Tướng','Lam Điểu','Bạch Hổ','Lôi Công','Thiên Lang','Băng Hậu','Mộc Linh','Xích Ưng','Độc Vương','Quỷ Diện','Phong Thần','Ảnh Kiếm','Hắc Kỵ','Thủy Quân','Hồng Liên','Kim Sư','Ngân Hồ','Vân Long','Ngọc Cơ','Minh Vương','Huyền Vũ','Thiên Ưng','Chu Tước','Bạch Long','Ma Tôn','Thiên Đế']
const floors=bosses.map((name,i)=>{
 const n=i+1,level=Math.floor(i/6),scale=.72+(i%6)*.064
 const puzzle=n%5===0&&n<30?puzzles[[0,3,6,8,9][n/5-1]]:null
 const limit=n%6===4&&!puzzle?90-level*6:0
 const handicap=n%6===3&&!puzzle
 const b=puzzle?puzzle.b:initial()
 if(handicap){b[54]=0;if(level>=2)b[62]=0}
 const goal=puzzle?'Chiếu bí trong '+(puzzle.line.length===1?1:2)+' nước':limit?'Thắng trong '+limit+' nước':handicap?'Xuất trận thiếu '+(level>=2?2:1)+' Tốt':'Đánh bại thủ lĩnh'
 return {name,n,b,level,scale,goal,limit,puzzle}
})
function stars(helps,turns,puzzle){
 if(helps>=2)return 1
 return !helps&&(puzzle||turns<=60)?3:2
}

return {floors,stars}
})();
modules["online.js"]=(()=>{
// Chỉ tải thư viện khi vào phòng. Chế độ tệp cục bộ luôn dùng được khi không có mạng.
function connect(mode,id,cb){
 let socket,closed=false,token
 function start(){
  if(closed)return
  socket=window.io({forceNew:true})
  socket.on('connect',()=>{
   try{token??=localStorage.getItem('ky.room.'+id)}catch{}
   socket.emit('enter',{mode:id?'join':mode,id,token})
  })
  socket.on('state',state=>{
   id=state.id;token=state.token
   try{
    localStorage.setItem('ky.room.'+id,token)
    if(location.search!=='?room='+id)history.replaceState(null,'','?room='+id)
   }catch{}
   cb.state(state)
  })
  socket.on('problem',cb.error)
  socket.on('emoji',cb.emoji)
  socket.on('connect_error',()=>cb.status('Chưa kết nối được máy chủ. Đang thử lại…'))
  socket.on('disconnect',reason=>cb.status(reason==='io server disconnect'?'Phòng đã mở ở cửa sổ khác.':'Mất kết nối. Đang vào lại phòng…'))
 }
 if(window.io)start()
 else{
  const script=document.createElement('script')
  script.src='/socket.io/socket.io.js';script.onload=start
  script.onerror=()=>{if(!closed)cb.error('Chế độ này cần máy chủ Cờ Tướng. Hãy mở liên kết từ máy chủ đang chạy npm start.')}
  document.head.append(script)
 }
 return {
  send(type,info={}){if(socket?.connected)socket.emit('action',{type,...info})},
  close(){closed=true;socket?.removeAllListeners();socket?.disconnect()
   if(location.search)history.replaceState(null,'',location.pathname)
  }
 }
}

return {connect}
})();
modules["effects.js"]=(()=>{
const tau=2*Math.PI
function arc(c,r,from=0,to=tau){
 c.beginPath();c.arc(0,0,r,from,to);c.stroke()
}
function polygon(c,points){
 c.beginPath()
 for(const [a,b] of points)c.lineTo(a,b)
 c.closePath();c.fill()
}
function signature(c,p,z,dx,dy,color){
 c.strokeStyle=c.fillStyle=color;c.lineWidth=5
 switch(p){
  case 4: // Xe
   c.rotate(Math.atan2(dy,dx))
   for(let branch=-1;branch<=1;branch++){
    const d=Math.hypot(dx,dy),n=Math.ceil(d/23)
    c.beginPath();c.moveTo(0,0)
    for(let i=1;i<n;i++)c.lineTo(i*d/n,Math.sin(i*19.7+branch*7+z*20)*(18+branch*8))
    c.lineTo(d,0);c.lineWidth=branch?3:8;c.stroke()
   }
   break
  case 6: // Mã
   c.rotate(z*8);c.scale(1,.78)
   for(let i=0;i<5;i++){
    c.rotate(tau/5)
    c.beginPath();c.moveTo(25,0);c.bezierCurveTo(40,-72,80,-72,120+z*50,-28)
    c.quadraticCurveTo(54,-68,25,0);c.fill()
   }
   break
  case 5: // Pháo
   c.rotate(Math.atan2(dy,dx))
   for(let i=0;i<14;i++){
    c.fillStyle=i%2?'#ff4612':'#ff9b24'
    c.rotate(tau/14)
    polygon(c,[[-29,32],[15,78+60*Math.sin(i*11+z*7)],[28,20],[0,0]])
   }
   c.fillStyle='#ffde54';c.beginPath();c.arc(0,0,59*(1-z),0,tau);c.fill()
   break
  case 7: // Tốt
   c.rotate(-.8)
   for(let i=0;i<2;i++){
    const w=110+z*70
    polygon(c,[[-w,10],[0,-12],[w,-20],[9,9]])
    c.rotate(1.5);c.scale(.7,.7)
   }
   break
  case 1: // Tướng
   c.rotate(z*3)
   for(let i=0;i<18;i++){
    c.rotate(.28);c.lineWidth=1+i*.75
    arc(c,61+i*3,0,.29)
   }
   // Horns, snout and whiskers at the head of the spiral.
   c.save();c.translate(112,25);c.rotate(1.8)
   polygon(c,[[-39,-32],[-14,-21],[-28,-48],[3,-23],[19,-26],[35,-10],[64,-8],[69,7],[32,6],[54,18],[17,17],[-13,31],[-3,16],[-36,17],[0,0]])
   c.lineWidth=3
   for(const dy of [-1,1]){
    c.beginPath();c.moveTo(53,0);c.bezierCurveTo(90,dy*21,27,dy*55,8,dy*38);c.stroke()
   }
   c.restore();c.rotate(-5.04-z*3)
   c.font='bold 139px "STKaiti","KaiTi","Kaiti SC","Noto Serif SC",serif'
   c.textAlign='center';c.fillText('龍',0,41)
   break
  default: // Sĩ, Tượng
   c.rotate(z*2);arc(c,96);arc(c,104)
   for(let i=0;i<6;i++){
    c.rotate(tau/6);c.beginPath();c.moveTo(-84,49);c.lineTo(0,-96);c.lineTo(84,49);c.stroke()
    polygon(c,[[0,106],[-9,122],[0,158],[9,122]])
   }
 }
}
function banner(c,mate,opacity,scale){
 c.save();c.translate(470,520);c.scale(scale,scale);c.globalAlpha=opacity
 c.fillStyle='#450b0afa'
 polygon(c,[[-395,-28],[-280,-71],[94,-82],[387,-59],[321,-35],[400,-29],[344,3],[389,12],[310,49],[350,61],[-72,79],[-362,70],[-296,45],[-421,24],[-314,10]])
 for(let i=0;i<21;i++){
  c.fillStyle=i%3?'#b62d1c73':'#ea712a77'
  c.fillRect(-390+Math.sin(i*9)*50,Math.cos(i*4)*69,732+Math.cos(i*9)*73,i%4+1)
 }
 c.fillStyle='#fff0bd';c.textAlign='center';c.font='900 104px "Noto Serif","Times New Roman",serif'
 c.transform(1,-.035,-.12,1,0,0)
 c.strokeStyle='#571309';c.lineWidth=8
 const text=mate?'CHIẾU BÍ!':'CHIẾU!'
 c.strokeText(text,0,38);c.fillText(text,0,38);c.restore()
}
// Make the fracture once so its branches stay fixed as the mark fades.
function fracture(cuts,power){
 const lines=[]
 for(let i=0;i<cuts;i++){
  const a=(i+Math.random()*.52)*tau/cuts
  const length=78+Math.random()*(33+power*46)
  lines.push([a,length,Math.random()>.5?1:-1])
 }
 return (c,opacity)=>{
  c.save();c.globalAlpha=opacity
  for(const [a,d,sign] of lines){
   c.save();c.rotate(a);c.scale(1,sign)
   const seam=[[37,0],[61,-9],[65,-3],[d,-15],[68,1],[83,17],[63,0],[60,-5]]
   c.translate(0,2);c.fillStyle='#ffde90';polygon(c,seam)
   c.translate(0,-2);c.fillStyle='#431908';polygon(c,seam)
   c.restore()
  }
  c.restore()
 }
}
function debris(count,power,y){
 return Array.from({length:count},(_,i)=>{
  const a=(i+Math.random()*.6)*tau/count,r=95+Math.random()*(95+power*105)
  // Send more fragments back over the board on a back-rank capture.
  const vy=Math.sin(a)*r-60-Math.random()*108
  return {a,vx:Math.cos(a)*r,vy:y<140?vy+168:y>900?vy-90:vy,
   spin:Math.random()*16-8,w:6+Math.random()*12}
 })
}
function splinters(c,bits,z,token){
 const travel=z*(1.5-.5*z)
 for(const {a,vx,vy,w,spin} of bits){
  const x=Math.cos(a)*32+vx*travel,y=Math.sin(a)*32+vy*travel+300*z*z
  c.save();c.translate(x,y);c.rotate(a+spin*z)
  c.scale(1,.3+.7*Math.abs(Math.cos(spin*z)))
  c.globalAlpha=Math.min(1,(1-z)*2.4)
  c.fillStyle='#53250f'
  const shard=[[-w*1.34,0],[w,-w*.73],[w*.68,w*.58],[-w*.5,w*.35]]
  polygon(c,shard)
  c.translate(0,-3);c.fillStyle='#d88c41';polygon(c,shard)
  // Cut through the actual victim's painted face, including its ink and rim.
  c.clip();c.rotate(-a);c.drawImage(token,-58-29*Math.cos(a),-55-29*Math.sin(a),116,116)
  c.restore()
 }
}
function puff(c,bits,z,size){
 c.save()
 c.globalAlpha=.52*(1-z)**2
 c.strokeStyle='#fff1bf';c.lineWidth=6*(1-z)
 arc(c,43+size*Math.sqrt(z))
 const cloud=c.createRadialGradient(0,0,0,0,0,1)
 cloud.addColorStop(0,'#ffe7b5');cloud.addColorStop(1,'#ffd89300')
 for(const {a,w} of bits){
  const r=39+size*(.6+w/26)*Math.sqrt(z),s=w*(.75+z)
  c.save();c.translate(Math.cos(a)*r,Math.sin(a)*r-z*12);c.scale(s*1.6,s)
  c.fillStyle=cloud;c.fillRect(-1,-1,2,2);c.restore()
 }
 c.restore()
}
function theme(c,kind,z,dx,dy,power){
 const color=['','#ffd04d','#bd90ff','#69ebff','#78ceff','#ff6520','#66ffda','#fff6a5'][kind]
 c.save();c.globalAlpha=(1-z)**2*(.72+.28*power)
 c.shadowBlur=12;c.shadowColor=color
 signature(c,kind,z,dx,dy,color)
 c.restore()
}

// Time is measured from contact. The board, fragments and signature all
// share the same clock, including the short hold on the contact frame.
function burst(c,start,end,hit,token,paintPieces){
 const {piece,capture,power,check,mate,full}=hit
 const [x,y]=end,heavy=capture&&full,hold=heavy?70:0
 const bits=full?debris(heavy?18+Math.round(16*power):16,power,y):[]
 const crack=heavy?fracture(7+Math.round(power*5),power):null
 const length=mate?1150:680,delay=heavy?110:0
 const duration=Math.max(heavy?850:full?300:115,check?delay+length:0)
 const style=c.canvas.parentElement.style
 function camera(ms){
  const dip=Math.max(0,1-ms/105)**2
  const shake=heavy?(6+power*4)*Math.max(0,1-ms/300)**1.55:0
  if(!dip&&!shake){style.transform='';return}
  const u=shake*Math.cos(ms*.123),v=1.8*dip+shake*.72*Math.sin(ms*.155)
  style.transform=`translate(${u}px,${v}px) scale(${1-.004*dip})`
 }
 return (elapsed,trail=false)=>{
  if(!trail&&elapsed>0&&elapsed<hold)return true
  const ms=Math.max(0,elapsed-hold)
  c.clearRect(0,0,940,1040)
  if(full)camera(ms)
  if(ms>=duration)return false
  c.save();c.translate(x,y)
  if(!trail){
   if(heavy&&ms<850)crack(c,.93*Math.min(1,(850-ms)/480))
   paintPieces(ms)
  }
  if(full&&ms<300)puff(c,bits,ms/300,heavy?84+power*46:51)
  if(heavy){
   if(ms<345){
    const z=ms/345
    c.save();c.globalAlpha=(1-z)**2;c.strokeStyle='#fffbe2'
    c.shadowColor='#ffbd50';c.shadowBlur=10;c.lineWidth=10-9*z
    arc(c,49+(132+power*92)*Math.sqrt(z))
    c.restore()
   }
   if(ms>=40&&ms<610)theme(c,Math.abs(piece),(ms-40)/570,start[0]-x,start[1]-y,power)
   if(ms<625)splinters(c,bits,ms/625,token)
   if(ms<80){
    const flash=c.createRadialGradient(0,0,10,0,0,160+power*80)
    flash.addColorStop(0,'#fff');flash.addColorStop(.32,'#fffef1c9');flash.addColorStop(1,'#fff0')
    c.save();c.globalAlpha=(1-ms/80)**2*(.7+.3*power)
    c.fillStyle=flash;c.fillRect(-240,-240,480,480);c.restore()
   }
  }
  c.restore()
  const age=ms-delay
  if(!trail&&check&&age>=0&&age<length){
   banner(c,mate,Math.min(1,(length-age)/175),full?1+.3*Math.max(0,1-age/130)**2:1)
  }
  return true
 }
}

return {burst}
})();
modules["audio.js"]=(()=>{
let context,master,mix,wood,noiseBuffer,volume=.9

function setVolume(value){
 volume=Math.max(0,Math.min(1,value))
 if(master)master.gain.setTargetAtTime(volume,context.currentTime,.008)
}
function gain(output,value){
 const node=context.createGain()
 node.gain.value=value
 node.connect(output)
 return node
}
function saturate(output,drive){
 const node=context.createWaveShaper()
 node.curve=Float32Array.from({length:2049},(_,i)=>.98*Math.tanh(drive*(i/1024-1)))
 node.oversample='2x'
 node.connect(output)
 return node
}
function setup(){
 master=gain(context.destination,volume)
 const compressor=context.createDynamicsCompressor()
 compressor.threshold.value=-12
 compressor.knee.value=8
 compressor.ratio.value=5
 compressor.attack.value=.002
 compressor.release.value=.16
 // Leave headroom for simultaneous check and capture transients.
 compressor.connect(saturate(master,1.35))
 mix=gain(compressor,.85)
 wood=saturate(mix,2.4)

 // Reuse one noise bed and one short stereo room for the entire session.
 const rate=context.sampleRate
 noiseBuffer=context.createBuffer(1,rate,rate)
 const data=noiseBuffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 const room=context.createConvolver(),impulse=context.createBuffer(2,Math.floor(rate*.47),rate)
 for(let ch=0;ch<2;ch++){
  const samples=impulse.getChannelData(ch)
  for(let i=Math.floor(.012*rate);i<samples.length;i++){
   samples[i]=(Math.random()*2-1)*(1-i/samples.length)**4
  }
 }
 room.buffer=impulse
 wood.connect(room)
 room.connect(gain(mix,.28))
}
function unlock(){
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!Audio)return
 try{
  context??=new Audio({latencyHint:'interactive'})
  if(context.state!=='running')context.resume().catch(()=>{})
  if(!master)setup()
 }catch{
  // A browser can deny audio. Retry on the next gesture.
  context=master=null
 }
}

function vary(amount){return 1+amount*(2*Math.random()-1)}

// Schedule every layer on the audio clock, including the delayed signature.
function sound(type,piece=0,power=1,check=false,mate=false){
 if(!master||!volume)return
 const now=context.currentTime,pitch=vary(.045),level=vary(.06)
 function envelope(source,bus,delay,duration,peak,attack){
  const t=now+delay,node=gain(bus,0),g=node.gain
  source.connect(node)
  g.setValueAtTime(0,t)
  g.linearRampToValueAtTime(peak*level,t+attack)
  g.exponentialRampToValueAtTime(peak*.001,t+duration)
  return t
 }
 function tone(bus,delay,hz,end,duration,peak,wave='sine',attack=.002){
  const o=context.createOscillator()
  o.type=wave
  const t=envelope(o,bus,delay,duration,peak,attack)
  o.frequency.setValueAtTime(hz*pitch,t)
  o.frequency.exponentialRampToValueAtTime(end*pitch,t+Math.min(duration*.65,.28))
  o.start(t);o.stop(t+duration)
 }
 function noise(bus,delay,hz,end,q,duration,peak,attack=.001){
  const s=context.createBufferSource(),filter=context.createBiquadFilter()
  s.buffer=noiseBuffer
  filter.type='bandpass';filter.Q.value=q
  const t=envelope(filter,bus,delay,duration,peak,attack)
  filter.frequency.setValueAtTime(hz*pitch,t)
  filter.frequency.exponentialRampToValueAtTime(end*pitch,t+duration)
  s.connect(filter);s.start(t,Math.random()*(1-duration));s.stop(t+duration)
 }
 function signature(kind,k){
  const t=.105
  switch(kind){
   case 4: // Xe – rolling thunder
    for(let i=0;i<3;i++){
     noise(wood,t+i*.115,290-i*55,62,.55,.68,k*2.6,.022)
     tone(mix,t+i*.115,85-i*9,38,.46,k*.36,'triangle',.015)
    }
    break
   case 6: // Mã – sweeping wind
    noise(wood,t,2450,170,.85,.44,k*1.45,.093)
    break
   case 5: // Pháo – blast and rumble
    noise(wood,t,3700,90,.45,.55,k*1.85)
    tone(wood,t,155,32,.52,k*.72,'triangle')
    break
   case 7: // Tốt – inharmonic metal strike
    for(const f of [790,1260,2080,3130])tone(mix,t,f,f*.994,.44,k*135/f)
    break
   case 1: // Tướng – beating, detuned growl
    for(const f of [71,76,114])tone(wood,t,f,39,.81,k*.27,'sawtooth',.07)
    noise(wood,t,840,160,1.6,.76,k*1.55,.085)
    break
   default: // Sĩ, Tượng – scattering crystal
    for(let i=0;i<8;i++){
     const f=(1170+320*i)*vary(.08)
     tone(mix,t+i*.023,f,f*1.015,.39,k*.095)
    }
  }
 }
 function drum(t,k){
  noise(mix,t,820,320,1,.13,k*.83)
  tone(mix,t,166,58,.52,k*.89)
  tone(mix,t,248,158,.34,k*.34,'triangle')
 }
 function gong(t,k){
  noise(wood,t,1350,390,1,.23,k*.94)
  for(const [i,f] of [174,177,268,403,593,942,1437].entries()){
   const hz=f*(mate?.73:1)
   tone(mix,t,hz*1.03,hz,(mate?3:1.7)-i*.14,k*.37/(1+i*.46),'sine',.024)
  }
 }
 if(type==='tap')return tone(mix,0,650,485,.075,.095)
 const capture=type==='capture',k=.7+.3*power
 // Contact tick, resonant hardwood face and the hollow board underneath.
 const bus=capture?wood:mix,hit=capture?k:.67
 noise(bus,0,2250,1550,1.6,.055,hit*1.65)
 tone(bus,0,610,495,.082,hit*.31)
 tone(bus,.003,123,64,.19,hit*.78)
 if(capture){
  noise(wood,0,3900,960,.78,.094,k*1.62)
  noise(wood,.017,1260,580,1.2,.13,k*1.3)
  tone(mix,0,60,35,.42,k*1.18)
  tone(wood,.006,190,77,.32,k*.61,'triangle')
  signature(Math.abs(piece),k)
 }
 if(mate){
  for(let i=0;i<7;i++)drum(.04+i*.074,.43+i*.09)
  drum(.59,1.23);gong(.59,1.55)
 }else if(check){
  drum(.044,1);gong(.17,1)
 }
}

function vibrate(capture,power,check,mate){
 const pulse=ms=>Math.round(ms*(.75+.5*power))
 const pattern=mate?[80,40,80,40,160,60,220]:check?[60,40,60]:
  capture?[pulse(40),30,pulse(80)]:15
 try{window.navigator?.vibrate?.(pattern)}catch{}
}

return {setVolume,unlock,sound,vibrate}
})();
modules["ui/board.js"]=(()=>{
const {x,y,glyph,check,legal,names,color}=modules["rules.js"];
const {burst}=modules["effects.js"];
const {sound,vibrate}=modules["audio.js"];

const W=940,H=1040,TAU=Math.PI*2
const brush="'STKaiti','KaiTi','Kaiti SC','Noto Serif SC',serif"
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const smooth=t=>t*t*(3-2*t)
// Relative impact above the baseline pawn hit, indexed by the victim.
const weight=[0,1,.22,.26,1,.67,.61,0]

function circle(c,a,b,r,fill,stroke,width=2){
 c.beginPath();c.arc(a,b,r,0,TAU)
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function segment(c,a,b,u,v,col,w=2){
 c.beginPath();c.moveTo(a,b);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=w;c.stroke()
}
function gradient(g,...colors){
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
 return g
}
function layer(width,height,scale){
 const el=document.createElement('canvas')
 el.width=Math.round(width*scale);el.height=Math.round(height*scale)
 const c=el.getContext('2d')
 c.setTransform(el.width/width,0,0,el.height/height,0,0)
 return {el,c}
}
function grain(c,jade){
 // A fixed seed keeps the veins in place across resizes.
 let seed=173
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 c.save()
 for(let i=0;i<470;i++){
  const v=random()*1120-40,phase=random()*6
  c.beginPath()
  for(let u=-10;u<=970;u+=20){
   const wave=8*Math.sin(u*.008+v*.017)+3*Math.cos(u*.021-v*.035)+Math.sin(phase+u*.037)
   const knot=17*Math.exp(-(((u-650)/135)**2+((v-265)/60)**2))
   c.lineTo(u,v+wave*(jade?2:1)+knot+random()*1.3)
  }
  c.lineWidth=random()**3*6+.55
  c.strokeStyle=i%3?'#3e1408':'#fffbce';c.globalAlpha=random()*.082;c.stroke()
 }
 c.globalAlpha=.085
 for(let i=0;i<12500;i++){
  c.fillStyle=i%2?'#190a04':'#fff2cb';c.fillRect(random()*W,random()*H,random()*3+1,1.3)
 }
 c.restore()
}
function river(c){
 c.save();c.translate(70,470)
 c.beginPath();c.rect(0,0,800,100);c.clip()
 c.fillStyle=gradient(c.createLinearGradient(0,0,0,100),'#06222a','#287376','#11424c','#246367','#061c25')
 c.fillRect(0,0,800,100)
 // Nested wave crests and scattered ripples along both banks.
 for(let row=0;row<2;row++){
  c.save()
  if(row){c.translate(800,100);c.rotate(Math.PI)}
  c.strokeStyle='#a6f3ce54';c.lineWidth=1.65
  for(let i=0;i<12;i++)for(let r=13;r<37;r+=7){
   c.beginPath();c.arc(i*72, -12,r,0,Math.PI);c.stroke()
  }
  for(let i=1;i<62;i++){
   const a=i*137%800,b=5+(i*43)%77
   segment(c,a,b,a+8+i%25,b-1,'#afffeb25',2)
  }
  c.restore()
 }
 c.textAlign='center';c.shadowColor='#031523';c.shadowBlur=5;c.shadowOffsetY=3
 c.font='bold 64px '+brush;c.fillStyle='#fff1bd'
 for(const [a,t] of [[108,'楚'],[202,'河'],[598,'漢'],[692,'界']])c.fillText(t,a,70)
 c.font='bold 29px "Noto Serif","Times New Roman",serif';c.fillStyle='#fff4cf'
 c.fillText('Sông Sở · Hán Giới',400,60,270)
 for(const b of [18,84]){
  const gold='#ffd883'
  segment(c,320,b,385,b,gold,1.4);segment(c,415,b,480,b,gold,1.4)
  c.save();c.translate(400,b);c.rotate(Math.PI/4);c.fillStyle=gold;c.fillRect(-5,-5,10,10);c.restore()
 }
 c.restore()
}
function grid(c,jade){
 c.save();c.translate(70,70)
 c.beginPath()
 const line=(a,b,u,v)=>{c.moveTo(a,b);c.lineTo(u,v)}
 for(let i=0;i<10;i++){
  const n=i*100
  line(0,n,800,n)
  if(i<9){
   line(n,0,n,400);line(n,500,n,900)
   if(i===0||i===8)line(n,400,n,500)
  }
 }
 for(const a of [0,700]){
  line(300,a,500,a+200);line(500,a,300,a+200)
 }
 for(const j of [19,25,27,29,31,33,35,54,56,58,60,62,64,70]){
  for(const dx of [-1,1])for(const dy of [-1,1]){
   const a=x(j)*100+dx*8,b=y(j)*100+dy*8
   if(a<0||a>800)continue
   c.moveTo(a+dx*15,b);c.lineTo(a,b);c.lineTo(a,b+dy*15)
  }
 }
 c.rect(-8,-8,816,916)
 c.lineWidth=5.8;c.strokeStyle=jade?'#cdffe777':'#ffe6a497';c.stroke()
 c.lineWidth=3.2;c.strokeStyle=jade?'#103d36':'#522910';c.stroke()
 c.restore()
}
function surface(scale,jade){
 const {el,c}=layer(W,H,scale)
 const metal=gradient(c.createLinearGradient(30,0,810,H),'#ad5d20','#fff1aa','#b47331','#ffdf8b','#91501e','#ffe296','#b47429')
 const frame=(d,paint)=>{c.fillStyle=paint;c.fillRect(d,d,W-2*d,H-2*d)}
 frame(0,metal)
 frame(5,gradient(c.createLinearGradient(0,0,0,H),'#9d5332','#481910','#652b1c','#260e0a'))
 frame(17,metal);frame(21,'#270e09')
 frame(25,gradient(c.createRadialGradient(430,435,30,470,520,680),
  ...(jade?['#9fd1b4','#71b79f','#418876','#1b4a46']:['#f3c57d','#e7ac63','#ca8143','#874022'])))
 grain(c,jade)
 for(let i=0;i<22;i++){
  c.strokeStyle='rgba(32,9,5,'+(.15*(1-i/22)**2)+')';c.lineWidth=1.6
  c.strokeRect(25+i,25+i,W-50-i*2,H-50-i*2)
 }
 river(c);grid(c,jade)
 for(const dx of [1,-1])for(const dy of [1,-1]){
  c.save();c.translate(dx<0?W:0,dy<0?H:0);c.scale(dx,dy)
  c.fillStyle='#481b0f'
  c.beginPath();c.moveTo(6,6);c.lineTo(92,6);c.lineTo(6,92);c.fill()
  c.beginPath()
  for(let i=0;i<2;i++){
   c.moveTo(10,120);c.lineTo(10,10);c.lineTo(82,10);c.lineTo(82,21)
   c.lineTo(54,21);c.lineTo(54,33);c.lineTo(32,33);c.lineTo(32,20);c.lineTo(42,20)
   c.transform(0,1,1,0,0,0)
  }
  c.strokeStyle='#ffda81';c.lineWidth=3;c.stroke()
  circle(c,21,21,5,'#e49945','#ffec9d')
  c.restore()
 }
 return el
}

// Silhouettes in a 56-unit square. Even-odd cutouts stay open at phone sizes.
const symbols=[
 null,
 // Winged battle helmet
 'M-27 -21 Q-22 -9 -12 -11 Q-8 -17 -3 -18 L0 -27 4 -18 Q10 -16 13 -11 Q22 -10 27 -21 Q26 -6 17 -3 L21 2 16 3 21 17 8 25 8 10 13 5 4 7 0 18 -4 7 -13 5 -8 10 -8 25 -21 17 -16 3 -21 2 -17 -3 Q-26 -6 -27 -21 Z M0 -13 L4 -6 0 0 -4 -6 Z',
 // Folding fan
 'M-28 -8 Q0 -34 28 -8 L7 12 2 12 9 21 5 25 0 18 -5 25 -9 21 -2 12 -7 12 Z M-18 -9 L-12 -13 -4 7 Z M-3 -15 H3 L0 7 Z M12 -13 L18 -9 4 7 Z',
 // Elephant in profile with a curling trunk, ear and saddle blanket
 'M-19 -9 Q-13 -22 -3 -16 L4 -13 Q27 -17 27 3 L25 20 H15 L13 9 5 10 3 20 H-7 L-8 4 -12 5 Q-13 20 -22 18 Q-30 17 -27 7 L-23 8 Q-23 14 -20 11 Q-19 9 -20 1 Z M-16 -6 A2 2 0 1 0 -12 -6 A2 2 0 1 0 -16 -6 M-7 -12 Q7 -14 0 1 Q-7 1 -7 -12 Z M6 -10 V0 L13 4 20 0 V-8 L16 -9 V-3 L13 -1 10 -3 V-10 Z',
 // Chariot with pennant, drawbar and two wheels
 'M-21 -21 H-17 L1 -16 -17 -10 V-5 H9 L15 -14 H26 V-9 H19 L11 6 H-19 L-26 -5 H-21 Z M-20 16 A8 8 0 1 0 -4 16 A8 8 0 1 0 -20 16 M-15 16 A3 3 0 1 0 -9 16 A3 3 0 1 0 -15 16 M1 16 A8 8 0 1 0 17 16 A8 8 0 1 0 1 16 M6 16 A3 3 0 1 0 12 16 A3 3 0 1 0 6 16',
 // Cannon on a wheeled carriage
 'M-20 0 L-13 -16 -7 -13 -7 -10 14 -5 Q26 -1 19 11 L26 15 24 21 12 16 A14 14 0 0 0 -9 2 L-14 0 -15 2 Z M-12 14 A11 11 0 1 0 10 14 A11 11 0 1 0 -12 14 M-5 14 A4 4 0 1 0 3 14 A4 4 0 1 0 -5 14 M-27 -22 L-20 -15 -24 -13 Z M-25 -8 L-31 -6 -27 -3 Z',
 // Horse in profile
 'M-19 22 Q-17 12 -6 5 L-3 -2 -15 5 Q-21 7 -25 -2 L-14 -17 -14 -26 -6 -20 Q12 -23 20 -9 L12 -10 Q22 -5 24 6 L16 2 22 22 Z M-15 -10 L-8 -13 -10 -8 Z M-2 -15 Q11 -10 10 13 L5 6 Q6 -7 -2 -15 Z',
 // Spear and knotted streamer
 'M0 -28 L12 -6 4 -3 4 0 Q13 -6 24 2 L18 4 22 11 Q9 4 4 8 V26 H-4 V7 Q-14 6 -22 15 L-20 6 -26 5 Q-17 -4 -4 0 V-3 L-12 -6 Z M0 -19 L-3 -8 0 -6 Z'
]
const paths=[]
function emblem(c,type,paint,shade){
 const path=paths[type]??=new Path2D(symbols[type])
 c.save()
 c.lineJoin='round';c.lineWidth=3;c.strokeStyle=shade;c.stroke(path)
 c.translate(0,1.8);c.fillStyle='#93501c';c.fill(path,'evenodd')
 c.translate(0,-2.8);c.fillStyle='#fffbd4';c.fill(path,'evenodd')
 c.translate(0,1);c.fillStyle=paint;c.fill(path,'evenodd')
 c.restore()
}
function woodGrain(c,type){
 // Curving growth rings, fine fibres and a knot off the centre of the face.
 c.save();c.beginPath();c.arc(0,0,39,0,TAU);c.clip()
 c.rotate(-.32+type*.09)
 let seed=type*337
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<125;i++){
  const h=rnd()*90-45
  c.beginPath()
  for(let a=-42;a<=42;a+=2){
   const knot=11*Math.exp(-(((a-21)/14)**2+((h+14)/12)**2))
   c.lineTo(a,h+knot+2*Math.sin(h*.15+a*.066)+rnd()*.6)
  }
  c.lineWidth=.35+rnd()**4*2.5
  c.strokeStyle=i%3?'#82320c24':'#ffffd657';c.stroke()
 }
 c.restore()
}
function stone(c,red){
 const face=gradient(c.createRadialGradient(-6,-16,1,0,0,41),
  ...(red?['#f84530','#cb1220','#9a0415','#620519','#ff5830']:['#19515a','#0b3037','#061523','#040913','#17a9a7']))
 circle(c,0,0,40,face)
 c.save();c.beginPath();c.arc(0,0,39,0,TAU);c.clip()
 // Translucent inclusions near the lower lip, behind the carving.
 const light=red?'#ff8435':'#48ffe9'
 for(let i=0;i<12;i++){
  c.beginPath();c.moveTo(-43,6+i*3)
  c.bezierCurveTo(-4,57-i*2,17,9+i*4,44,-3+i)
  c.strokeStyle=light;c.lineWidth=1+i%4;c.globalAlpha=.027+i%3*.018;c.stroke()
 }
 c.globalAlpha=1
 circle(c,8,36,34,gradient(c.createRadialGradient(8,36,0,8,36,34),light+'61',light+'00'))
 c.restore()
}
function trim(c,type,gold,shadow){
 const royal=type===1,major=type>=4&&type<=6
 circle(c,0,0,36,null,shadow,2.4)
 circle(c,0,.55,36,null,gold,royal?2.2:1.15)
 if(royal)circle(c,0,0,32.5,null,gold,1.4)
 // Punched dots, flanked lozenges and the general's jewelled crest.
 for(const sign of [-1,1]){
  c.save();c.scale(sign,1)
  for(const j of [-2,-1,1,2])circle(c,37.9*Math.cos(j*.26),37.9*Math.sin(j*.26),.9,gold)
  if(type!==7){
   const r=royal?6:major?4.2:2.2
   c.beginPath();c.moveTo(36-r,0);c.lineTo(36,-r*1.45);c.lineTo(36+r,0);c.lineTo(36,r*1.45);c.closePath()
   c.lineWidth=1.6;c.strokeStyle=shadow;c.stroke();c.fillStyle=gold;c.fill()
   if(major||royal){
    circle(c,36,0,1.6,shadow)
    for(const j of [-1,1]){
     c.beginPath();c.moveTo(34,j*5);c.quadraticCurveTo(30,j*9,29,j*16)
     c.quadraticCurveTo(35,j*10,34,j*5);c.fillStyle=gold;c.fill()
    }
   }
  }
  c.restore()
 }
 if(!royal)return
 c.beginPath()
 for(const [a,b] of [[-21,-39],[-12,-36],[-11,-43],[-5,-38],[0,-48],[5,-38],[11,-43],[12,-36],[21,-39],[13,-29],[0,-31],[-13,-29]])c.lineTo(a,b)
 c.closePath();c.strokeStyle=shadow;c.lineWidth=2;c.stroke();c.fillStyle=gold;c.fill()
 circle(c,0,-38,3.8,shadow,'#fff9bf',1.3)
 circle(c,-1,-39,1,'#fff3af')
}
function inscription(c,p,icons,wood,labels,shade){
 const type=Math.abs(p)
 const metal=gradient(c.createLinearGradient(-7,labels?-30:-25,5,labels?10:25),
  '#fffedc','#fff3ad','#ffd064','#fff0a1','#fdbb4a')
 c.textAlign='center';c.textBaseline='alphabetic'
 if(icons){
  c.save();c.translate(-3,labels?-10:2)
  const scale=labels?.75:1
  c.scale(scale,scale);emblem(c,type,metal,shade);c.restore()
  // Corner seal leaves the silhouette and the lower nameplate free.
  circle(c,23,-20,10.8,shade,'#ffdc83',1.6)
  c.font='bold 17px '+brush;c.fillStyle='#fff3bd'
  c.textBaseline='middle';c.fillText(glyph(p),23,-19.5,17)
 }else{
  const t=glyph(p),height=labels?39:53
  c.font='bold 64px '+brush
  const m=c.measureText(t)
  const k=height/(Math.max(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent,m.actualBoundingBoxLeft+m.actualBoundingBoxRight)||60)
  c.save();c.translate(0,labels?-9:1)
  c.scale(k,k)
  const a=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2||0,b=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2||22
  c.lineJoin='round';c.strokeStyle=wood?'#fff2bb':shade;c.lineWidth=3.8
  c.strokeText(t,a,b+1.5)
  c.fillStyle=wood?'#fff8d0':'#a85113';c.fillText(t,a,b+2.3)
  c.fillStyle=wood?'#45110a':'#fffde1';c.fillText(t,a,b-1.3)
  c.fillStyle=wood?(p>0?'#ac0c13':'#1c1411'):metal;c.fillText(t,a,b)
  c.restore()
 }
 if(!labels)return
 c.beginPath()
 for(const [a,b] of [[-37,13],[37,13],[33,24],[34,30],[24,36],[-24,36],[-34,30],[-33,24]])c.lineTo(a,b)
 c.closePath();c.strokeStyle=shade;c.lineWidth=3;c.stroke()
 c.fillStyle=gradient(c.createLinearGradient(0,12,0,36),'#fffac6','#ffdc84','#efb355');c.fill()
 c.textBaseline='middle';c.font='bold 21px Arial,sans-serif';c.fillStyle='#2b1005'
 c.fillText(names[type],0,25.5,61)
}
function token(scale,p,skin,labels,rotate){
 // Keep the 116-square sprite and (58,55) origin shared by the capture shards.
 const {el,c}=layer(116,116,scale)
 c.translate(58,55)
 const wood=skin==='wood',red=p>0,type=Math.abs(p)
 const shade=wood?'#662606':red?'#520516':'#001521'
 const gold=gradient(c.createLinearGradient(-25,-31,24,32),'#fff7ab','#df8c2b','#fff7b5','#e6a447','#fff9bd')
 const bevel=gradient(c.createLinearGradient(-46,0,46,0),'#411a08','#a75b1a','#ffcc66','#9d5017','#6a2e0d','#cc7921','#491b0a')
 const rim=gradient(c.createLinearGradient(-28,-34,30,34),'#fffacf','#ffcc5b','#b95c14','#fff29c','#b66721','#ffdb78','#fffbc3','#a25013')
 if(type===1)circle(c,0,0,57,gradient(c.createRadialGradient(0,0,43,0,0,57),'#fff9b8ed','#ffcb4a80','#ffcf5800'))
 circle(c,1,6,54,gradient(c.createRadialGradient(1,6,36,1,6,54),'#150200e0','#1707009e','#18040000'))
 circle(c,0,3,45.2,bevel,'#341309',1.6)
 circle(c,0,1,44.6,null,'#ffcd6799',1.1)
 c.translate(0,-3)
 circle(c,0,0,45.2,rim,'#491e09',1.6)
 circle(c,0,0,43.8,null,'#fff3ad',1.1)
 circle(c,0,0,40.8,shade,wood?'#954717':'#652709',1.9)
 circle(c,0,0,39.9,null,gold,1.1)
 if(wood){
  circle(c,0,0,39,gradient(c.createRadialGradient(-11,-16,2,0,0,41),'#ffedbb','#ffda92','#ecad5c','#c4823d'))
  woodGrain(c,type)
 }else stone(c,red)
 c.save()
 if(rotate&&p<0)c.rotate(Math.PI)
 trim(c,type,wood?(red?'#b82c17':'#483221'):gold,wood?'#ffdc8c':shade)
 inscription(c,p,skin==='icons',wood,labels,shade)
 c.restore()
 // Reflections stay fixed to the light source even for face-to-face play.
 c.beginPath();c.arc(0,0,38.6,3.33,5.38);c.quadraticCurveTo(-23,-14,-38,-7)
 c.fillStyle=gradient(c.createLinearGradient(-19,-34,-10,-15),'#fffef355','#ffffff00');c.fill()
 c.beginPath();c.arc(0,0,43,3.68,4.52);c.strokeStyle='#fffde9e0';c.lineWidth=2.4;c.stroke()
 circle(c,-33,-28,2.2,'#fffdeb')
 return el
}

// A size is the backing resolution (CSS size × DPR), with extra sampling at
// small sizes. Bound old resize variants while sharing art across views.
const sprites=new Map()
function sprite(size,p,skin,labels,rotate=false){
 const pixels=Math.max(160,Math.ceil(size))
 const key=[pixels,p,skin,labels,rotate&&p<0].join('/')
 if(!sprites.has(key)){
  if(sprites.size>=144)sprites.delete(sprites.keys().next().value)
  sprites.set(key,token(pixels/116,p,skin,labels,rotate))
 }
 return sprites.get(key)
}
function paintMiniatures(root,skin,labels=false){
 for(const el of root.querySelectorAll('canvas[data-piece]')){
  const pixels=Math.round(el.clientWidth*(window.devicePixelRatio||1))
  const src=sprite(pixels,+el.dataset.piece,skin,labels)
  el.width=el.height=pixels
  const ctx=el.getContext('2d')
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(src,0,0,pixels,pixels)
 }
}

let paperCache
class Board{
 constructor(host,opt,onTap,flip=false,rotate=false){
  host.innerHTML='<canvas tabindex="0" role="application" aria-label="Bàn cờ. Dùng phím mũi tên và Enter."></canvas><div class="water"></div><div class="marks" aria-hidden="true"></div><canvas class="fx"></canvas>'
  this.c=host.firstChild;this.fx=host.lastChild;this.opt=opt;this.flip=flip;this.rotate=rotate
  this.host=host
  this.marks=host.children[2]
  this.ctx=this.c.getContext('2d')
  this.c.onclick=e=>{
   const r=this.c.getBoundingClientRect()
   const col=Math.floor(((e.clientX-r.left)*W/r.width-20)/100)
   const row=Math.floor(((e.clientY-r.top)*H/r.height-20)/100)
   if(col>=0&&col<9&&row>=0&&row<10){this.cursor=null;onTap(this.index(col+row*9))}
  }
  this.c.onkeydown=e=>{
   const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-9,ArrowDown:9}[e.key]
   this.cursor??=85
   if(d){
    e.preventDefault()
    if(this.cursor+d>=0&&this.cursor+d<90&&!(d===1&&x(this.cursor)===8||d===-1&&!x(this.cursor)))this.cursor+=d
    const i=this.index(this.cursor),p=this.state.b[i]
    this.c.ariaLabel='Cột '+(x(this.cursor)+1)+', hàng '+(y(this.cursor)+1)+(p?', '+names[Math.abs(p)]+' '+color(Math.sign(p)):', trống')
    this.draw(this.flight)
   }else if(['Enter',' '].includes(e.key)){e.preventDefault();onTap(this.index(this.cursor))}
  }
  this.refresh=()=>{if(this.state)this.show({...this.state})}
  this.resize=()=>{if(this.state&&this.pixelWidth()!==this.c.width)this.refresh()}
  window.addEventListener?.('resize',this.resize)
  reduced.addEventListener?.('change',this.refresh)
  if(window.ResizeObserver){
   this.observer=new ResizeObserver(this.resize)
   this.observer.observe(host)
  }
 }
 destroy(){
  this.observer?.disconnect()
  window.removeEventListener?.('resize',this.resize)
  reduced.removeEventListener?.('change',this.refresh)
  this.stopFlight?.()
  this.state=null
 }
 index(i){return this.flip?89-i:i}
 point(i){i=this.index(i);return [70+x(i)*100,70+y(i)*100]}
 pixelWidth(){
  // Layout width stays constant while the board recoils.
  return Math.min(2048,Math.round((this.c.clientWidth||this.c.getBoundingClientRect().width)*(window.devicePixelRatio||1)))
 }
 prepare(){
  const width=this.pixelWidth(),scale=width/W,height=Math.round(scale*H)
  if(this.c.width!==width){
   for(const el of [this.c,this.fx]){
    el.width=width;el.height=height
    el.getContext('2d').setTransform(scale,0,0,height/H,0,0)
   }
  }
  const {theme,labels,skin}=this.opt
  const compact=labels&&this.c.clientWidth*92/W<40
  const key=[width,theme,skin,labels,compact,this.rotate].join('/')
  if(this.assets?.key===key)return
  if(paperCache?.width!==width||paperCache.theme!==theme){
   paperCache={width,theme,paper:surface(scale,theme==='jade')}
  }
  const pieces={},selected={}
  for(let p=-7;p<=7;p++)if(p){
   pieces[p]=sprite(116*scale,p,skin,labels&&!compact,this.rotate)
   selected[p]=compact?sprite(116*scale,p,skin,true,this.rotate):pieces[p]
  }
  this.assets={key,pieces,selected,paper:paperCache.paper}
 }
 show(state,move){
  const level=reduced.matches?'off':this.opt.effects
  const changed=this.state?.b!==state.b
  const trail=level==='full'?this.flight?.trail:null
  if(move||changed||level!==this.level)this.stopFlight?.(!!move||!changed)
  this.state=state
  this.prepare()
  this.level=level
  const {b,s,selected}=state
  this.checked=check(b,s)
  if(this.marks){
   const mark=(i,cls)=>{
    const [a,v]=this.point(i)
    return `<i class="${cls}" style="left:${a/W*100}%;top:${v/H*100}%"></i>`
   }
   const moves=selected==null?[]:legal(b,s,selected)
   let marks=moves.map(m=>mark(m.t,b[m.t]?'attack':'rune')).join('')+
    (this.checked&&b.includes(s)?mark(b.indexOf(s),'danger'):'')
   if(level==='full'&&selected==null&&!state.result&&this.opt.skin!=='wood'){
    marks+=b.map((p,i)=>{
     if(!p)return ''
     const [u,v]=this.point(i)
     return `<span class="glint" style="left:${u/W*100}%;top:${(v-3)/H*100}%;--delay:${(u+v*.42)*.0012}s"></span>`
    }).join('')
   }
   this.marks.innerHTML=marks
  }
  if(!move){this.draw(this.flight);return}
  const capture=!!move.taken,full=level==='full'
  const mate=this.checked&&state.result?.why==='Chiếu bí'
  const power=capture?(this.checked?1:weight[Math.abs(move.taken)]):0
  this.slam(move,{piece:move.p,capture,full,check:this.checked,mate,power},trail)
 }
 slam(move,hit,trail){
  const {piece,capture,full,check,mate,power}=hit
  const a=this.point(move.f),end=this.point(move.t),start=performance.now()
  const overlay=this.fx.getContext('2d'),heavy=full&&capture
  const rise=heavy?150:115,hang=heavy?120:0,drop=heavy?68:65
  const time=full?rise+hang+drop:this.level==='low'?115:0
  const flight=this.flight={move,near:new Map(),landed:false}
  if(heavy)for(let i=0;i<90;i++){
   if(i===move.t||!this.state.b[i])continue
   const [u,v]=this.point(i),dx=u-end[0],dy=v-end[1],d=Math.hypot(dx,dy)
   if(d<205)flight.near.set(i,{dx,dy,d})
  }
  const impact=()=>{
   if(this.opt.sound)sound(capture?'capture':'move',piece,power,check,mate)
   if(this.opt.vibrate!==false)vibrate(capture,power,check,mate)
  }
  // Only moving pieces use the overlay. Leave the victim on the board until contact.
  const paintPieces=ms=>{
   const kick=Math.sin(ms*.035)*Math.max(0,1-ms/205)**2*(10+6*power)
   for(const [i,{dx,dy,d}] of flight.near){
    if(this.state.selected===i)continue
    const k=1+kick*(210-d)/110/d
    this.piece(this.state.b[i],dx*k,dy*k,0,overlay)
   }
   const squash=ms<68?1.12-.18*smooth(ms/68):.94+.06*smooth(Math.min(1,(ms-68)/82))
   const size=full?squash:1+.035*Math.max(0,1-ms/105)**2
   this.piece(piece,0,0,0,overlay,size)
  }
  let id,contact,renderImpact,previous
  this.stopFlight=finish=>{
   if(id!=null)cancelAnimationFrame(id)
   if(finish&&!flight.landed)impact()
   overlay.clearRect(0,0,W,H)
   if(this.host.style)this.host.style.transform=''
   this.flight=this.stopFlight=null
  }
  const animate=t=>{
   if(!this.c.isConnected)return
   const elapsed=Math.max(0,t-start)
   if(elapsed<time){
    // A fast reply can start while chips from the last hit are still falling.
    if(trail)trail(t)
    else if(previous)overlay.clearRect(previous[0]-170,previous[1]-110,340,320)
    const travel=Math.min(1,elapsed/rise),fall=Math.max(0,(elapsed-rise-hang)/drop)
    const height=full?(1-(1-travel)**3)*(1-fall**3):0
    const k=full?smooth(travel):smooth(elapsed/time)
    const u=a[0]+(end[0]-a[0])*k,v=a[1]+(end[1]-a[1])*k
    const lift=height*(heavy?72+power*20:38)
    previous=this.piece(piece,u,v,lift,overlay,1+height*(heavy?.32:.25),heavy?height:0)
   }else{
    if(!flight.landed){
     flight.landed=true;contact=t;trail=null
     this.draw(flight)
     impact()
     renderImpact=burst(overlay,a,end,hit,this.assets.pieces[move.taken],paintPieces)
     if(heavy)flight.trail=now=>renderImpact(now-contact,true)
    }
    if(!renderImpact(t-contact)){
     this.flight=this.stopFlight=null
     this.draw()
     return
    }
   }
   id=requestAnimationFrame(animate)
  }
  this.draw(flight)
  if(time)id=requestAnimationFrame(animate)
  else animate(start)
 }
 piece(p,a,b,lift=0,c=this.ctx,size=1+lift*.006,glow=0,art=this.assets.pieces){
  let u=a,v=b-lift
  if(lift){
   const radius=46*size+lift*.27,blur=Math.min(.9,lift/60)
   const shadow=c.createRadialGradient(a,b+8,0,a,b+8,radius)
   shadow.addColorStop(0,'#210a00a1');shadow.addColorStop(1-blur,'#210a0066');shadow.addColorStop(1,'#210a0000')
   circle(c,a,b+8,radius,shadow)
   // At the far rail, lean sideways so even a high lift stays in frame.
   const edge=Math.max(0,51*size-v)
   v+=edge;u+=(a>W/2?-1:1)*edge*.8
   if(glow){
    const light=c.createRadialGradient(u,v,40,u,v,99)
    light.addColorStop(0,'#fffde3');light.addColorStop(.53,'#ffbc3e9c');light.addColorStop(1,'#ffb72a00')
    c.save();c.globalAlpha=glow;circle(c,u,v,99,light);c.restore()
   }
  }
  c.drawImage(art[p],u-58*size,v-55*size,116*size,116*size)
  return [u,v]
 }
 draw(flight){
  const c=this.ctx,{b,s,last,selected,focus=[],hint}=this.state
  if(this.marks)this.marks.classList.toggle('moving',!!flight)
  c.drawImage(this.assets.paper,0,0,W,H)
  const ring=(i,col,r=48,w=5)=>circle(c,...this.point(i),r,null,col,w)
  if(last)for(const i of [last.f,last.t]){
   const [u,v]=this.point(i)
   circle(c,u,v,49,'#ffcc4870')
   for(const dx of [-1,1])for(const dy of [-1,1]){
    c.beginPath();c.moveTo(u+dx*26,v+dy*46);c.lineTo(u+dx*46,v+dy*46);c.lineTo(u+dx*46,v+dy*26)
    c.lineWidth=11;c.strokeStyle='#6d340e';c.stroke()
    c.lineWidth=6;c.strokeStyle='#ffef75';c.stroke()
   }
  }
  for(const i of focus)circle(c,...this.point(i),b[i]?49:26,'#ffc94477','#fff28d',6)
  for(let i=0;i<90;i++){
   if(flight?.landed&&flight.near.has(i))continue
   const p=flight?.move.t===i?(flight.landed?0:flight.move.taken):b[i]
   if(p&&i!==selected)this.piece(p,...this.point(i))
  }
  if(selected!=null){
   const [u,v]=this.point(selected)
   circle(c,u,v,78,gradient(c.createRadialGradient(u,v,39,u,v,78),'#fffba0','#ffdf47aa','#ffcc2700'))
   ring(selected,'#fff993',53,6)
   const size=1.12
   const [a,r]=this.piece(b[selected],u,v,14,c,size,.6,this.assets.selected)
   circle(c,a,r-3*size,46*size,null,'#fff9b8',3.6)
  }
  if(hint){
   const [u,v]=this.point(hint.f),[a,r]=this.point(hint.t),angle=Math.atan2(r-v,a-u)
   ring(hint.f,'#ffef7c');ring(hint.t,'#ffef7c',b[hint.t]?48:29)
   c.save();c.translate(a,r);c.rotate(angle)
   for(const [w,col] of [[14,'#733207'],[8,'#ffed78']]){
    segment(c,-Math.hypot(r-v,a-u)+40,0,-22,0,col,w)
    for(const d of [-1,1])segment(c,-42,d*15,-18,0,col,w)
   }
   c.restore()
  }
  if(this.cursor!=null)ring(this.index(this.cursor),'white',49,4)
 }
}

return {paintMiniatures,Board}
})();
modules["icons.js"]=(()=>{
const paths={
 back:'M20 12H4m7-7-7 7 7 7',
 next:'m9 5 7 7-7 7',
 sound:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6',
 settings:'M10 2h4l.8 2.6 2.3 1.3 2.7-.5 2 3.5-1.9 2v2.2l1.9 2-2 3.5-2.7-.5-2.3 1.3L14 22h-4l-.8-2.6-2.3-1.3-2.7.5-2-3.5 1.9-2v-2.2l-1.9-2 2-3.5 2.7.5 2.3-1.3z M16 12a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
 hint:'M9 17C9 14 5 13 5 9a7 7 0 0 1 14 0c0 4-4 5-4 8z M10 21h4',
 undo:'M9 5 3 11l6 6M4 11h10q7 0 7 8',
 history:'M4 5h2m4 0h10M4 12h2m4 0h10M4 19h2m4 0h10',
 resign:'M5 21V4q4-3 8 0t7 0v10q-4 3-7 0t-8 0',
 new:'M20 5v6h-6m6-1a8 8 0 1 0-2 8',
 emoji:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 14q4 6 8 0M9 9h.1M15 9h.1',
 draw:'M4 9h16M4 15h16'
}
function icon(id,size=22){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.85"><path d="'+paths[id]+'"/></svg>'
}
const art=i=>'<i class="art" aria-hidden="true" style="--pos:'+i%3*50+'% '+Math.floor(i/3)*100+'%"></i>'

return {icon,art}
})();
modules["app.js"]=(()=>{
const {game,play,undo,legal,check,after,notation,explain,names,color}=modules["rules.js"];
const {levels,values}=modules["engine.js"];
const {lessons,advice,puzzleReply}=modules["tutorial.js"];
const {floors,stars}=modules["tower.js"];
const {connect}=modules["online.js"];
const {Board,paintMiniatures}=modules["ui/board.js"];
const {icon,art}=modules["icons.js"];
const {unlock,sound,setVolume}=modules["audio.js"];

const $=id=>document.getElementById(id)
const app=$('app'),modal=$('modal')
let session,connection,back,noticeTimer
function load(key,fallback){
 try{return JSON.parse(localStorage.getItem('ky.'+key))??fallback}catch{return fallback}
}
function save(key,data){
 try{localStorage.setItem('ky.'+key,JSON.stringify(data))}catch{notice('Trình duyệt không cho lưu tiến độ.')}
}
const opt={sound:true,volume:90,vibrate:true,labels:true,theme:'wood',skin:'bloodstone',effects:matchMedia('(prefers-reduced-motion: reduce)').matches?'off':'full',...load('options',{})}
function syncAudio(){
 setVolume(opt.sound?opt.volume/100:0)
 if(opt.sound)unlock()
}
setVolume(opt.sound?opt.volume/100:0)
const progress=load('progress',{done:0,stars:[],step:0})
const persist=()=>save('progress',progress)
function notice(text){
 $('notice').textContent=text;clearTimeout(noticeTimer)
 noticeTimer=setTimeout(()=>$('notice').textContent='',3200)
}
const button=(action,title,cls='',extra='')=>`<button class="${cls}" data-action="${action}" ${extra}>${title}</button>`
const round=(action,title,id=action)=>button(action,icon(id),'round',`title="${title}" aria-label="${title}"`)
function dialog(title,body,actions=button('close','Đóng')){
 modal.innerHTML=`<div class="stack"><h2>${title}</h2>${body}<div class="actions">${actions}</div></div>`
 if(!modal.open)modal.showModal()
}
function confirmAction(text,action,title){
 dialog(text,'',button('close','Hủy')+button(action,title,'primary'))
}
function header(title){
 $('top').innerHTML=(title?round('back','Quay lại')+`<h2>${title}</h2>`:'')+round('sound',opt.sound?'Tắt âm thanh':'Bật âm thanh',opt.sound?'sound':'mute')+round('settings','Cài đặt')
}
function screen(title,html,go=home,cls=''){
 session?.board?.destroy()
 window.clearInterval?.(session?.watch)
 session?.worker?.terminate();session=null
 modal.close()
 back=go;document.body.className=cls+' fx-'+opt.effects;header(title);app.innerHTML=html
 window.scrollTo(0,0)
}
function home(){
 connection?.close();connection=null
 const modes=[['learn','Luyện tập','Học từ đầu · '+progress.done+'/'+lessons.length+' bài'],['ai','Đấu với máy','5 cấp độ từ Tập sự đến Cao thủ'],['tower','Leo tháp','Tầng '+Math.min(30,progress.stars.length+1)+'/30 · '+progress.stars.reduce((a,b)=>a+b,0)+' sao']]
 screen('',`<div class="logo"><h1>Cờ Tướng</h1><span class="seal" aria-hidden="true">象棋</span><div class="tag">Kỳ đạo giang hồ</div></div>
 <div class="menu">${modes.map(([id,title,sub],i)=>button(id,art(i)+`<span><strong>${title}</strong><small>${sub}</small></span>`+icon('next',24),'mode '+['green','red','blue'][i])).join('')}
 <div class="divider">Đối kháng</div>
 <div class="pvp">${[['local','Chơi cùng máy'],['invite','Mời bạn bè'],['queue','Tìm trận ngẫu nhiên']].map(([id,title],i)=>button(id,art(i+3)+title)).join('')}</div></div>`,null,'home')
}
const select=(key,items,current)=>`<select id="${key}">${items.map(([v,label])=>`<option value="${v}" ${v==current?'selected':''}>${label}</option>`).join('')}</select>`
const toggle=(key,label,value)=>`<label>${label}<input type="checkbox" id="${key}" ${value?'checked':''}></label>`
const skins=[['bloodstone','Ngọc Huyết & Hắc Thạch'],['wood','Gỗ cổ điển'],['icons','Biểu tượng']]
const miniature=p=>`<canvas data-piece="${p}" aria-hidden="true"></canvas>`
function settings(){
 dialog('Cài đặt',`<div class="piece-options">
 <label for="skin">Quân cờ</label>${select('skin',skins,opt.skin)}
 <div id="preview" aria-label="Xem trước quân cờ">${[1,-6,5,-1].map(miniature).join('')}</div>
 ${toggle('labels','Tên quân tiếng Việt',opt.labels)}
 <small>Trên bàn nhỏ, tên hiện khi chọn quân.</small></div>
 <label>Bàn cờ ${select('theme',[['wood','Gỗ trầm'],['jade','Ngọc bích']],opt.theme)}</label>
 <label>Hiệu ứng ${select('effects',[['full','Đầy đủ'],['low','Nhẹ'],['off','Tối giản']],opt.effects)}</label>`+
 toggle('soundOn','Âm thanh',opt.sound)+
 `<label>Âm lượng <input type="range" id="volume" min="0" max="100" value="${Number(opt.volume)}"></label>`+
 toggle('vibrate','Rung',opt.vibrate),
 button('close','Hủy')+button('save','Lưu','primary'))
 const preview=()=>paintMiniatures($('preview'),$('skin').value,$('labels').checked)
 $('skin').onchange=$('labels').onchange=preview
 preview()
}
function configure(local=false){
 dialog(local?'Chơi cùng máy':'Đấu với máy',local?`<p>Hai người thay phiên trên một thiết bị. Đỏ đi trước.</p>`+toggle('rotate','Xoay quân Đen cho người ngồi đối diện',true):
 `<label>Độ khó ${select('level',levels.map((l,i)=>[i,l]),1)}</label><label>Chọn bên ${select('side',[[1,'Đỏ · đi trước'],[-1,'Đen · đi sau']],1)}</label>
 <small>Khó cho hối cờ hai lần, Cao thủ một lần. Các mức khác không giới hạn.</small>`,
 button('close','Quay lại')+button(local?'goLocal':'goAI','Bắt đầu','primary'))
}
function learn(){
 const n=progress.done
 screen('Luyện tập',`<div class="panel stack"><div class="between">${art(0)}<div><h2>Đường học cờ</h2><p>Đã hoàn thành ${n}/${lessons.length} bài</p></div></div>
 <progress value="${n}" max="${lessons.length}"></progress>
 ${button('lesson-'+Math.min(n,lessons.length-1),n?'Tiếp tục luyện tập':'Bắt đầu bài đầu tiên','primary')}</div>
 <div class="stack">${lessons.map((l,i)=>button('lesson-'+i,`<span class="number">${i<n?'✓':i+1}</span>${l.title}${icon(i>n?'lock':'next',19)}`,'row '+(i===n?'current':''),i>n?'disabled':'')).join('')}</div>`)
}
function tower(){
 const n=progress.stars.length
 screen('Leo tháp',`<div class="panel flex">${art(2)}<div><h3>Tháp Thiên Vân · ${n}/30</h3><small>Thắng để mở tầng kế. Mỗi tầng có tối đa 3 sao.</small></div></div>
 <div class="tower">${floors.map((f,i)=>button('floor-'+i,`<span class="number">${f.n}</span><span>${f.name}<br><small>${f.goal}</small><br><span class="stars">${'★'.repeat(progress.stars[i]||0)+'☆'.repeat(3-(progress.stars[i]||0))}</span></span>${icon(i>n?'lock':'next',18)}`,'row '+(i===Math.min(n,29)?'current':''),i>n?'disabled':'')).join('')}</div>`)
 document.querySelector('.current')?.scrollIntoView({block:'center'})
}
function floorInfo(i){
 const f=floors[i]
 dialog('Tầng '+f.n+' · '+f.name,`<h3>${f.goal}</h3><p>${f.puzzle?'Giải thế cờ bằng các nước chiếu liên tiếp.':'Máy ở mức '+levels[f.level]+'. Bạn cầm Đỏ.'}</p>
 <small>Thắng được 2 sao. Đạt 3 sao khi thắng trong 60 nước mà không cần trợ giúp. Dùng gợi ý, hối cờ hoặc thử sai từ hai lần trở lên chỉ được 1 sao.</small>`,
 button('close','Quay lại')+button('climb-'+i,'Khiêu chiến','primary'))
}
function openLesson(i,j=0){
 const step=lessons[i].steps[j]
 if(i===progress.done){progress.step=j;persist()}
 if(step.trial)return start({kind:'trial',i,level:0})
 start({kind:'lesson',i,j,step:{...step}})
}
function advance(){
 const {i,j}=session,more=j+1<lessons[i].steps.length
 if(more)return openLesson(i,j+1)
 if(i===progress.done){progress.done++;progress.step=0;persist()}
 dialog('Hoàn thành bài '+(i+1),`<p>Bạn đã nắm được bài “${lessons[i].title}”. Tiếp theo là ${lessons[i+1].title}.</p>`,button('learn','Danh sách')+button('lesson-'+(i+1),'Bài tiếp theo','primary'))
}
function climb(i){
 const floor=floors[i]
 start({kind:'tower',floor,level:floor.level,step:floor.puzzle?{...floor.puzzle,puzzle:true}:null})
}
const tool=(id,text,disabled=false)=>button(id,icon(id,20)+text,'',disabled?'disabled':'')
function playerPanel(side,name){
 return `<section class="player ${side>0?'red':'black'}" id="seat${side}">
 <span class="medallion">${miniature(side)}</span>
 <div class="identity"><div><strong>${name}</strong> <b>${color(side)}</b></div>
 <div class="tray" id="tray${side}" aria-label="Quân đã ăn"></div></div>
 <div class="timing"><span class="turn">Lượt ${color(side)}</span>
 <div class="clock" title="Thời gian"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg><time id="time${side}">0:00</time></div></div></section>`
}
function start(config){
 const {kind,i,step,floor,online}=config
 const teaching=kind==='lesson',local=kind==='local',trial=kind==='trial'
 const title=teaching?lessons[i].title:floor?'Tầng '+floor.n+' · '+floor.name:trial?'Trận thử':local?'Chơi cùng máy':online?'Phòng '+online.id:'Đấu với máy'
 const go=teaching||trial?learn:floor?tower:home
 const bottom=config.side||1
 const opponent=local?'Kỳ thủ 2':online?'Đối thủ':floor?floor.name:'Máy · '+levels[config.level]
 screen(title,`<div id="status" role="status"></div>
 ${teaching||trial?`<div class="guide"><span class="sage" aria-hidden="true"></span><div><strong>Kỳ Lão</strong><p id="speech">${step?.text||'Một ván thật với máy Tập sự. Ta sẽ gợi ý cho bạn mỗi lượt. Hãy thử chơi trọn ván!'}</p></div></div>`:''}
 ${teaching?'':playerPanel(-bottom,opponent)}
 <div class="table"><div id="board"></div><div id="files" aria-label="Số cột"></div></div>
 ${teaching?'':playerPanel(bottom,local?'Kỳ thủ 1':'Bạn')}
 <div class="record"><div id="last" tabindex="0" aria-label="Lịch sử nước đi"></div>
 <div id="feedback" aria-live="polite"></div></div><div id="tools"></div><div id="extra"></div>`,go,'play '+(teaching?'lesson':trial?'trial':'match'))
 const g=online?.g||game(step?.b||floor?.b,step?.s)
 const a=session={side:1,helps:0,undos:0,...config,teaching,trial,local,g,
  selected:null,done:false,busy:false,limit:config.level===4?1:config.level===3?2:Infinity}
 a.board=new Board($('board'),opt,tap,a.side===-1,config.rotate)
 if(!teaching&&!online){
  a.elapsed={1:0,'-1':0}
  a.watch=window.setInterval?.(()=>updateClocks(a),500)
 }
 render()
 if(step?.demo)demonstrate()
 else if(!teaching&&!online)nextTurn()
}
function later(fn,ms){
 const a=session
 setTimeout(()=>{if(session===a)fn()},ms)
}
function feedback(msg){$('feedback').textContent=msg}
function demonstrate(){
 const a=session
 a.g=game(a.step.b,a.step.s);a.busy=true;a.done=false;a.hint=a.step
 render()
 later(()=>{
  play(a.g,a.step);a.busy=false;a.done=true;a.hint=null
  render(a.g.moves.at(-1))
 },950)
}
function paint(move){
 const {board,g,selected,step,hint,done}=session
 const focus=done?[]:step?.focus||(step?.f!=null?[step.f,step.t]:[])
 board.show({...g,selected,focus,hint,last:g.moves.at(-1)},move)
}
function clock(ms){
 const t=Math.ceil(ms/1000)
 return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
}
// Local clocks only display time spent at the board. Timed rooms use server values.
function updateClocks(a){
 if(a.elapsed){
  const now=performance.now()
  if(a.running)a.elapsed[a.running]+=now-a.stamp
  a.running=a.g.result?0:a.g.s
  a.stamp=now
 }
 for(const side of [1,-1]){
  const value=a.online?clock(a.online.time[side>0?0:1]):clock(Math.floor(a.elapsed[side]/1000)*1000)
  const el=$('time'+side)
  if(el.textContent!==value)el.textContent=value
 }
}
function status(){
 const {g,teaching,online,floor,i,j}=session
 const checked=check(g.b,g.s),turn=color(g.s)
 const count=g.moves.length
 const detail=teaching?'Bước '+(j+1)+'/'+lessons[i].steps.length:online?.offline?'Đối thủ mất mạng · 60 giây':floor?.limit?'Còn '+(floor.limit-Math.ceil(count/2))+' nước':floor?.goal
 $('status').textContent=[g.result?.why||((teaching?'Lượt '+turn:'')+(checked?' Chiếu!':'')),detail].filter(Boolean).join(' · ')
 if(!teaching)updateClocks(session)
 if(session.historyCount===count&&session.historyResult===g.result?.why)return
 session.historyCount=count;session.historyResult=g.result?.why
 if(!teaching)for(const side of [1,-1]){
  $('seat'+side).className='player '+(side>0?'red':'black')+(!g.result&&side===g.s?' active':'')
  const taken=new Map()
  for(const {taken:p} of g.moves)if(p*side<0)taken.set(p,(taken.get(p)||0)+1)
  $('tray'+side).innerHTML=taken.size?[...taken].map(([p,n])=>
   `<span role="img" title="${n} ${names[Math.abs(p)]} ${color(-side)}">${miniature(p)}${n>1?'<sup>'+n+'</sup>':''}</span>`
  ).join(''):'<small>Chưa ăn quân</small>'
 }
 if(!teaching)paintMiniatures(app,opt.skin)
 const reverse=(teaching||session.local)&&g.s<0
 $('files').innerHTML=Array.from({length:9},(_,k)=>'<span>'+(reverse?k+1:9-k)+'</span>').join('')
 const strip=$('last')
 strip.innerHTML=g.moves.map((m,k)=>`<span class="chip ${m.p>0?'red':''}"><b>${Math.floor(k/2)+1}.</b> ${m.text}${m.taken?' × '+names[Math.abs(m.taken)]:''}</span>`).join('')||'<small>Chạm quân để xem nước đi</small>'
 strip.scrollLeft=strip.scrollWidth
}
function render(move){
 const a=session,{g,step,teaching,j,done,online}=a
 paint(move);status()
 if(teaching){
  $('tools').innerHTML=`<div class="actions">${button('prev','Trước','',j?'':'disabled')}${button('hint','Gợi ý')}${step.demo||step.puzzle?button('repeat','Làm lại'):''}${button('next',j===lessons[a.i].steps.length-1?'Hoàn tất':'Tiếp','primary',!done&&(step.f!=null||step.puzzle)?'disabled':'')}</div>`
 }else{
  $('tools').innerHTML=`<div class="tools">${online?tool('draw','Cầu hòa',!!g.result||!!online.offer)+tool('emoji','Cảm xúc'):tool('undo','Hối cờ'+(a.limit<Infinity?' '+(a.limit-a.undos):''),!!step||!!g.result||!g.moves.length||a.undos>=a.limit||a.side===-1&&g.moves.length===1)+tool('hint','Gợi ý',!!g.result)}${tool('history','Biên bản')}${tool('resign','Xin thua',!!g.result)}${online?'':tool('new','Ván mới')}</div>`
  if(online)onlineOptions()
  if(g.result)$('extra').innerHTML=`<div class="actions">${button('result','Xem kết quả','primary')}</div>`
 }
}
function tap(t){
 const a=session,{g,step,teaching,side,local}=a
 if(a.busy||a.done||g.result||!local&&!teaching&&g.s!==side)return
 if(step?.demo)return
 if(g.b[t]*g.s>0){
  a.selected=a.selected===t?null:t
  if(opt.sound)sound('tap')
  if(a.selected!=null&&!legal(g.b,g.s,t).length)feedback('Quân này chưa có nước đi an toàn. Hãy chọn quân khác.')
  else if(step?.f!=null&&a.selected!=null&&t!==step.f)feedback('Bài này cần dùng '+names[Math.abs(g.b[step.f])]+'. Hãy tìm vòng vàng.')
  else if(!a.trial)feedback('')
  paint();return
 }
 const f=a.selected
 if(f==null)return feedback('Chọn một quân '+color(g.s)+' trước, rồi chạm điểm đến.')
 if(!legal(g.b,g.s,f).some(m=>m.t===t))return feedback(explain(g.b,f,t))
 const m={f,t}
 if(step?.puzzle)return tryPuzzle(m)
 if(teaching&&step.f!=null&&(f!==step.f||t!==step.t)){
  return feedback('Nước này hợp lệ nhưng chưa đạt mục tiêu. Hãy thử '+notation(g.b,step)+' để đến đúng điểm sáng.')
 }
 if(teaching&&step.f==null)return feedback('Đây là bước quan sát. Chọn Tiếp để sang phần thực hành.')
 if(a.online){connection.send('move',m);return}
 applyMove(m)
}
function tryPuzzle(m){
 const a=session,{g,step}=a
 const line=puzzleReply(g.b,m,step.line.length===3)
 if(!line){
  a.helps++
  const next=after(g.b,m),escape=legal(next,-1)[0]
  return feedback(!check(next,-1)?'Tướng Đen chưa bị chiếu. Hãy tìm nước tấn công trực tiếp.':!escape?'Thử lại.':'Đen có thể đáp '+notation(next,escape)+'. Hãy khóa hết đường thoát trong số nước yêu cầu.')
 }
 if(!line.length)return applyMove(m)
 a.busy=true;play(g,m);a.selected=a.hint=null;render(g.moves.at(-1));feedback('Đúng hướng! Hãy xem Đen đáp lại.')
 later(()=>{
  play(g,line[0]);a.busy=false
  a.step={...step,b:g.b,line:[line[1]],hint:'Còn một nước chiếu bí.'}
  render(g.moves.at(-1));feedback('Còn một nước. Hãy chiếu bí ngay.')
 },850)
}
function applyMove(m){
 const a=session,{g,teaching,floor}=a
 if(!play(g,m))return
 a.worker?.terminate();a.worker=null
 a.selected=a.hint=null
 if(floor?.limit&&!g.result&&g.moves.length>=floor.limit*2-1)g.result={win:-1,why:'Vượt giới hạn nước đi'}
 if(teaching)a.done=true
 feedback(teaching?'Chính xác! '+g.moves.at(-1).text+'. '+(g.result?.why||'Bạn đã hoàn thành bước này.'):'')
 render(g.moves.at(-1))
 if(!teaching)nextTurn()
}
function resultDialog(){
 const {g,online,local,side,floor,trial,rating}=session
 const r=g.result
 const outcome=!r.win?'draw':local||r.win===side?'win':'loss'
 const title=`<span class="outcome ${outcome}">${!r.win?'VÁN HÒA':outcome==='win'?'CHIẾN THẮNG':'THẤT BẠI'}</span>${local&&r.win?'<small>Phe '+color(r.win)+' thắng</small>':''}`
 const replay=online?(online.again.includes(side)?button('close','Đã mời tái đấu'):button('again','Tái đấu','primary')):button('restart','Chơi lại','primary')
 const next=rating&&floor.n<30?button('floor-'+floor.n,'Tầng sau','primary'):''
 dialog(title,`<p>${r.why} · ${g.moves.length} lượt đi</p>${rating?`<h2 class="stars">${'★'.repeat(rating)+'☆'.repeat(3-rating)}</h2><p>${floor.n===30?'Bạn đã chinh phục đỉnh tháp!':'Đã mở tầng '+(floor.n+1)}</p>`:''}${trial&&r.why!=='Xin thua'?'<p>Đã hoàn thành khóa học. Hãy thử sức ở tháp Thiên Vân!</p>':''}
 ${online?.again.includes(-side)?'<p>Đối thủ mời bạn tái đấu.</p>':''}`,
 button('back','Quay lại')+button('close','Xem bàn')+replay+next)
}
function finish(){
 const a=session,{trial,g,floor}=a
 a.worker?.terminate();a.busy=false;a.hint=null
 if(floor&&g.result.win===1){
  a.rating=stars(a.helps,Math.ceil(g.moves.length/2),floor.puzzle)
  progress.stars[floor.n-1]=Math.max(progress.stars[floor.n-1]||0,a.rating);persist()
 }
 if(trial&&g.result.why!=='Xin thua'){progress.done=lessons.length;progress.step=0;persist()}
 later(()=>{if(g.result)resultDialog()},g.result.why==='Chiếu bí'?1820:510)
}
function warning(g){
 if(check(g.b,g.s))return 'Bạn đang bị chiếu! Hãy tránh, che hoặc ăn quân chiếu. '
 const threats=legal(g.b,-g.s,-1,true).sort((m,n)=>values[Math.abs(g.b[n.t])]-values[Math.abs(g.b[m.t])])
 for(const m of threats){
  if(!legal(after(g.b,m),g.s,-1,true).some(n=>n.t===m.t))
   return names[Math.abs(g.b[m.t])]+' ở cột '+(9-m.t%9)+' đang bị đe dọa mà không có quân bảo vệ. '
 }
 return ''
}
function think(hint=false){
 const a=session,{g,level,floor}=a
 if(a.worker)return
 const started=performance.now(),count=g.moves.length,position=g.b
 if(!hint){a.busy=true;feedback('Máy đang suy nghĩ…')}
 else if(!a.trial)feedback('Đang tìm nước đi…')
 const url=window.offlineWorker&&URL.createObjectURL(new Blob([window.offlineWorker],{type:'text/javascript'}))
 const worker=url?new Worker(url):new Worker('./js/ai.worker.js',{type:'module'})
 if(url)URL.revokeObjectURL(url)
 a.worker=worker
 function receive(m){
  worker.terminate()
  if(a!==session||worker!==a.worker)return
  a.worker=null
  if(g.result||count!==g.moves.length)return
  if(hint){
   a.hint=m;paint()
   feedback((a.trial?warning(g):'')+'Gợi ý · '+notation(g.b,m)+'.')
  }else later(()=>{
   if(g.moves.length!==count||g.b!==position||g.result)return
   a.busy=false;applyMove(m)
  },Math.max(0,470-performance.now()+started))
 }
 worker.onmessage=e=>receive(e.data)
 worker.onerror=()=>{notice('Không thể chạy bộ máy phân tích. Đang dùng nước dự phòng.');receive(legal(g.b,g.s)[0])}
 worker.postMessage({g,level:hint?2:level,scale:hint?.62:floor?.scale||1})
}
function nextTurn(){
 const a=session,{g,side,local,trial}=a
 if(g.result)return finish()
 if(!local&&g.s!==side)think()
 else if(trial){feedback(warning(g));think(true)}
}
function hint(){
 const a=session,{g,step,teaching}=a
 if(step){
  if(a.done||step.demo)return feedback('Có thể xem lại ví dụ hoặc chuyển sang bước tiếp theo.')
  if(step.puzzle||step.f!=null){
   a.helps++;a.hint=step.puzzle?step.line[0]:step;paint()
  }
  feedback(advice(step));return
 }
 if(a.busy||g.result||teaching)return
 if(a.hint)return feedback('Gợi ý · '+notation(g.b,a.hint))
 if(!a.worker){a.helps++;think(true)}
}
function takeBack(){
 const a=session,{g,side,local}=a
 if(!g.moves.length||g.result||a.undos>=a.limit)return
 a.worker?.terminate();a.worker=null
 a.busy=false;a.hint=a.selected=null
 undo(g)
 if(!local&&g.s!==side)undo(g)
 a.undos++;a.helps++
 feedback('Đã hối cờ.');render();nextTurn()
}
function restart(){
 const {kind,level,side,rotate,floor,i,j}=session
 if(floor)return climb(floor.n-1)
 if(kind==='lesson')return openLesson(i,j)
 start({kind,level,side,rotate,i})
}
function moveHistory(){
 const list=session.g.moves
 const lines=list.map((m,i)=>(i%2?'':'<span>'+(i/2+1)+'.</span>')+'<span>'+m.text+'</span>').join('')
 dialog('Biên bản',lines?'<div class="history">'+lines+'</div>':'<p>Chưa có nước đi.</p>')
 const box=modal.querySelector('.history')
 if(box)box.scrollTop=box.scrollHeight
}
function onlineOptions(){
 const {online:o,side}=session
 $('extra').innerHTML=o.offer===-side?'<div class="panel stack">Đối thủ đề nghị hòa.<div class="actions">'+button('decline','Từ chối')+button('accept','Đồng ý','primary')+'</div></div>':o.offer?'<p class="strip">Đã gửi đề nghị hòa.</p>':''
}
function network(mode,id){
 if(location.protocol==='file:')return dialog('Cần máy chủ','<p>Đấu trực tuyến cần máy chủ Cờ Tướng. Hãy mở đường dẫn từ máy chủ đang chạy npm start. Bạn vẫn có thể luyện tập, leo tháp và đấu cùng máy.</p>')
 screen(mode==='queue'?'Tìm trận ngẫu nhiên':'Mời bạn bè',`<div class="panel stack">${art(mode==='queue'?5:4)}<h2 id="net">Đang kết nối…</h2><div id="room"></div>${button('home','Quay lại')}</div>`)
 if(mode==='queue')$('net').textContent='Đang tìm đối thủ…'
 let disconnected=false
 const msg=text=>{
  disconnected=true
  if($('net'))$('net').textContent=text
  else if(session?.online)feedback(text)
 }
 connection=connect(mode,id,{error:msg,status:msg,emoji:e=>notice('Đối thủ  '+e),state:o=>{
  if(disconnected){
   if($('net'))$('net').textContent='Đang chờ bạn vào phòng'
   else if(session?.online)feedback('')
   disconnected=false
  }
  if(!o.ready){
   if(!$('room')||$('link'))return
   $('net').textContent='Đang chờ bạn vào phòng'
   $('room').innerHTML=`<div class="stack"><p>Phòng ${o.id} · 10 phút + 5 giây mỗi lượt</p><input id="link" type="text" readonly aria-label="Liên kết phòng"><div class="actions">${button('copy','Sao chép link','primary')}${button('share','Chia sẻ')}</div><small>Gửi liên kết cho người bạn muốn đấu. Dùng địa chỉ mạng của máy chủ để chơi trên thiết bị khác.</small></div>`
   $('link').value=location.href
   return
  }
  const a=session
  if(!a||a.side!==o.side||a.g.moves.length>o.g.moves.length){
   start({kind:'online',online:o,side:o.side})
   if(o.g.result)finish()
   return
  }
  const changed=a.g.moves.length!==o.g.moves.length,ended=!a.g.result&&o.g.result,again=o.again.length!==a.online.again.length
  const offers=a.online.offer!==o.offer
  a.online=o;a.g=o.g
  if(changed){a.selected=null;feedback('');render(o.g.moves.at(-1))}
  else if(ended||offers)render()
  else status()
  if(ended)finish()
  if(again&&o.g.result)resultDialog()
 }})
}
async function copyLink(share){
 const link=$('link')
 try{
  if(share&&navigator.share){await navigator.share({title:'Mời đấu Cờ Tướng',url:link.value});return}
  if(navigator.clipboard)await navigator.clipboard.writeText(link.value)
  else{link.select();if(!document.execCommand('copy'))throw Error()}
  notice('Đã sao chép liên kết.')
 }catch(e){if(e.name!=='AbortError'){link.select();notice('Hãy sao chép liên kết đã chọn.')}}
}
function leave(){
 if(session&&!session.teaching&&!session.g.result&&(session.g.moves.length||session.online))
  confirmAction(session.online?'Rời phòng và xin thua?':'Rời ván đang chơi?','leave','Rời ván')
 else back?.()
}
function changeSound(){
 opt.sound=!opt.sound;save('options',opt)
 header(document.querySelector('#top h2')?.textContent||'')
 syncAudio()
 if(opt.sound)sound('tap')
}
const actions={
 home,learn,tower,back:leave,leave:()=>{if(session?.online)connection.send('resign');back()},
 settings,sound:changeSound,close:()=>modal.close(),
 save:()=>{
  Object.assign(opt,{sound:$('soundOn').checked,volume:+$('volume').value,vibrate:$('vibrate').checked,
   labels:$('labels').checked,theme:$('theme').value,skin:$('skin').value,effects:$('effects').value})
  syncAudio()
  document.body.className=document.body.className.replace(/fx-\w+/,'fx-'+opt.effects)
  save('options',opt);modal.close();header(document.querySelector('#top h2')?.textContent||'')
  if(session){paint();paintMiniatures(app,opt.skin)}
 },
 local:()=>configure(true),ai:()=>configure(),
 goLocal:()=>start({kind:'local',rotate:$('rotate').checked}),
 goAI:()=>start({kind:'ai',level:+$('level').value,side:+$('side').value}),
 invite:()=>network('create'),queue:()=>network('queue'),copy:()=>copyLink(false),share:()=>copyLink(true),
 hint,undo:takeBack,history:moveHistory,repeat:restart,restart,
 prev:()=>openLesson(session.i,session.j-1),next:advance,
 new:()=>session.g.result?restart():confirmAction('Chơi lại từ đầu?','restart','Ván mới'),
 resign:()=>confirmAction('Bạn muốn xin thua?','giveUp','Xin thua'),
 giveUp:()=>{
  modal.close()
  if(session.online)return connection.send('resign')
  session.g.result={win:session.local?-session.g.s:-session.side,why:'Xin thua'}
  render();finish()
 },
 result:resultDialog,
 emoji:()=>dialog('Gửi cảm xúc','<div class="actions">'+['👍','👏','😅','🤝','🔥','😮'].map((e,i)=>button('send-'+i,e)).join('')+'</div>'),
 draw:()=>connection.send('draw'),accept:()=>connection.send('accept'),decline:()=>connection.send('decline'),
 again:()=>{modal.close();connection.send('again')}
}
// Touch browsers may only allow resume during the release gesture.
function enableAudio(){if(opt.sound)unlock()}
document.addEventListener('pointerup',enableAudio,{capture:true,passive:true})
document.addEventListener('touchend',enableAudio,{capture:true,passive:true})
document.addEventListener('keydown',enableAudio,true)
document.addEventListener('click',e=>{
 const btn=e.target.closest('button[data-action]')
 if(!btn||btn.disabled)return
 if(opt.sound)unlock()
 const [id,index]=btn.dataset.action.split('-'),i=Number(index)
 if(id==='lesson')openLesson(i,i===progress.done?progress.step:0)
 else if(id==='floor')floorInfo(i)
 else if(id==='climb')climb(i)
 else if(id==='send'){connection.send('emoji',{value:btn.textContent});modal.close()}
 else actions[id]?.()
})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.open)leave()})
const roomId=new URLSearchParams(location.search).get('room')
home()
if(roomId)network('join',roomId)

return {}
})();
})();