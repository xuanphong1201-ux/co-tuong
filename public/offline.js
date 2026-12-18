// Tạo bằng node offline.js
(()=>{
window.offlineWorker="const modules={};\nmodules[\"rules.js\"]=(()=>{\n// 0..89 từ góc trên trái. Đỏ dương, Đen âm. K A E R C H P.\nconst names=['','Tướng','Sĩ','Tượng','Xe','Pháo','Mã','Tốt']\nconst glyph=p=>(p>0?' 帥仕相俥炮傌兵':' 將士象車砲馬卒')[Math.abs(p)]\nconst color=s=>s===1?'Đỏ':'Đen'\nconst x=i=>i%9\nconst y=i=>Math.floor(i/9)\nconst crossed=(i,s)=>s===1?i<45:i>=45\nfunction initial(){\n const row=[4,6,3,2,1,2,3,6,4,0,0,0,0,0,0,0,0,0,0,5,0,0,0,0,0,5,0,7,0,7,0,7,0,7,0,7,...Array(9).fill(0)]\n return row.map(p=>-p||0).concat(row.reverse())\n}\nfunction position(map){\n const b=Array(90).fill(0)\n for(const [i,p] of Object.entries(map)) b[i]=p\n return b\n}\nconst orth=[[1,0],[-1,0],[0,1],[0,-1]], diag=[[1,1],[1,-1],[-1,1],[-1,-1]]\nconst jumps=diag.flatMap(([a,b])=>[[a*2,b],[a,b*2]])\nconst inside=(a,b)=>a>=0&&a<9&&b>=0&&b<10\nconst palace=(a,b,s)=>a>=3&&a<=5&&(s===1?b>=7:b<=2)\n// Tìm đòn chiếu từ vị trí Tướng. Sĩ và Tượng đối phương không thể sang cung này.\nfunction check(b,s){\n const k=b.indexOf(s)\n if(k<0)return true\n const u=x(k),v=y(k)\n for(const [dx,dy] of orth){\n  let screen=false\n  for(let a=u+dx,r=v+dy;inside(a,r);a+=dx,r+=dy){\n   const p=-s*b[r*9+a]\n   if(!p)continue\n   if(screen){if(p===5)return true;break}\n   if(p===4||p===1&&!dx||p===7&&a===u+dx&&r===v+dy&&dy!==s)return true\n   screen=true\n  }\n }\n for(const [a,r] of jumps){\n  if(inside(u+a,v+r)&&b[k+a+9*r]===-6*s&&!b[k+Math.sign(a)+9*Math.sign(r)])return true\n }\n return false\n}\nfunction legal(b,s,only=-1,captures=false){\n const moves=[]\n for(let f=only<0?0:only;f<(only<0?90:only+1);f++){\n  const p=b[f]*s\n  if(!(p>0))continue\n  const u=x(f),v=y(f)\n  function add(a,r){\n   if(!inside(a,r))return\n   const t=r*9+a,q=b[t]\n   if(q*s>0||q===-s||captures&&!q)return\n   b[t]=s*p;b[f]=0\n   if(!check(b,s))moves.push({f,t})\n   b[f]=s*p;b[t]=q\n  }\n  if(p===4||p===5){\n   for(const [dx,dy] of orth){\n    let screen=false\n    for(let a=u+dx,r=v+dy;inside(a,r);a+=dx,r+=dy){\n     if(!b[r*9+a]){if(!screen&&!captures)add(a,r);continue}\n     if(p===4||screen){add(a,r);break}\n     screen=true\n    }\n   }\n  }else if(p===6){\n   for(const [dx,dy] of jumps)if(!b[f+(Math.abs(dx)===2?dx/2:9*dy/2)])add(u+dx,v+dy)\n  }else if(p===3){\n   for(const [dx,dy] of diag){\n    const t=f+2*(dx+9*dy)\n    if(!crossed(t,s)&&!b[f+dx+9*dy])add(u+dx*2,v+dy*2)\n   }\n  }else if(p===7){\n   add(u,v-s)\n   if(crossed(f,s)){add(u+1,v);add(u-1,v)}\n  }else{\n   for(const [dx,dy] of p===1?orth:diag)if(palace(u+dx,v+dy,s))add(u+dx,v+dy)\n  }\n }\n return moves\n}\nfunction after(b,{f,t}){\n const next=b.slice();next[t]=next[f];next[f]=0;return next\n}\nfunction notation(b,{f,t},lang='vi'){\n const s=Math.sign(b[f]),p=Math.abs(b[f]),file=i=>s===1?9-x(i):x(i)+1\n const line=b.map((q,i)=>q===b[f]&&x(i)===x(f)?i:-1).filter(i=>i>=0)\n if(s===-1)line.reverse()\n const rank=line.indexOf(f)\n const which=line.length===1?file(f):rank===0?'trước':rank===line.length-1?'sau':'giữa '+rank\n const dir=(y(f)-y(t))*s\n const target=!dir||[2,3,6].includes(p)?file(t):Math.abs(dir)\n if(lang==='off')return names[p]\n const single=line.length===1,front=rank===0,rear=rank===line.length-1\n if(lang==='zh'){\n  const digits='〇一二三四五六七八九',symbol=(s>0?' 帥仕相車炮馬兵':' 將士象車砲馬卒')[p]\n  const order=front?'前':rear?'後':line.length===3?'中':digits[rank+1]\n  return (single?symbol+digits[file(f)]:order+symbol)+(!dir?'平':dir>0?'進':'退')+digits[target]\n }\n if(lang==='wxf'){\n  const symbol=' KAERCHP'[p]\n  const source=single?symbol+file(f):p===7&&line.length>2?String(rank+1)+file(f):symbol+(front?'+':'-')\n  return source+(!dir?'.':dir>0?'+':'-')+target\n }\n return names[p]+' '+which+' '+(!dir?'bình':dir>0?'tiến':'thoái')+' '+target\n}\n// Reconstruct the file order at each turn, including pieces captured later.\nfunction moveNames(g,lang){\n const b=g.b.slice(),list=[]\n for(let i=g.moves.length-1;i>=0;i--){\n  const m=g.moves[i]\n  b[m.f]=m.p;b[m.t]=m.taken\n  list[i]=notation(b,m,lang)\n }\n return list\n}\nconst key=(b,s)=>s+':'+b.join(',')\nfunction game(b=initial(),s=1){\n return {b,s,quiet:0,keys:[key(b,s)],moves:[],result:null}\n}\nfunction result(g){\n const {b,s,keys,quiet}=g\n if(!legal(b,s).length)return {win:-s,why:check(b,s)?'Chiếu bí':'Hết nước đi'}\n if(quiet>=120)return {win:0,why:'60 nước không ăn quân'}\n if(keys.filter(k=>k===keys.at(-1)).length>=3)return {win:0,why:'Lặp thế ba lần'}\n return null\n}\nfunction play(g,m){\n if(g.result||!m||!Number.isInteger(m.f)||m.f<0||m.f>=90||!legal(g.b,g.s,m.f).some(a=>a.t===m.t))return false\n const {f,t}=m\n g.moves.push({f,t,p:g.b[f],taken:g.b[t],text:notation(g.b,m),quiet:g.quiet})\n g.quiet=g.b[t]?0:g.quiet+1\n g.b=after(g.b,m);g.s=-g.s;g.keys.push(key(g.b,g.s));g.result=result(g)\n return true\n}\nfunction undo(g){\n const m=g.moves.pop()\n if(!m)return\n g.b=g.b.slice();g.b[m.f]=m.p;g.b[m.t]=m.taken\n g.s=-g.s;g.quiet=m.quiet;g.keys.pop();g.result=null\n}\nfunction explain(b,f,t){\n const p=Math.abs(b[f]),a=Math.abs(x(f)-x(t)),r=Math.abs(y(f)-y(t)),s=Math.sign(b[f])\n if(b[t]*s>0)return 'Quân cùng phe đang đứng đó. Hãy chọn một điểm trống hoặc quân địch.'\n if(p<=2&&!palace(x(t),y(t),s))return 'Tướng và Sĩ phải ở trong cung có hai đường chéo.'\n if(p===1&&a+r!==1)return 'Tướng chỉ đi một bước ngang hoặc dọc.'\n if(p===2&&(a!==1||r!==1))return 'Sĩ chỉ đi chéo một bước.'\n if(p===3){\n  if(crossed(t,s))return 'Tượng phải ở bên sông của mình.'\n  if(a!==2||r!==2)return 'Tượng đi chéo đúng hai điểm.'\n  if(b[(f+t)/2])return 'Mắt Tượng bị chặn. Hãy dời quân ở giữa đường chéo trước.'\n }\n if(p===6){\n  if(a*r!==2)return 'Mã đi hình chữ L, hai điểm theo một hướng và một điểm sang bên.'\n  if(b[f+(a===2?Math.sign(t%9-f%9):9*Math.sign(t-f))])return 'Mã bị cản chân. Điểm sát Mã theo hướng đi hai bước phải trống.'\n }\n if(p===7&&(a+r!==1||(y(t)-y(f))*s>0||a&&!crossed(f,s)))return 'Tốt tiến một bước, qua sông mới được đi ngang và không bao giờ lùi.'\n if(p===4||p===5){\n  if(a&&r)return 'Xe và Pháo chỉ đi theo đường thẳng ngang hoặc dọc.'\n  const d=Math.sign(t-f)*(a?1:9)\n  let n=0\n  for(let i=f+d;i!==t;i+=d)if(b[i])n++\n  if(p===5&&b[t]&&n!==1)return 'Pháo cần đúng một quân làm ngòi để ăn. Hiện có '+n+' quân ở giữa.'\n  if(n&&!(p===5&&b[t]))return 'Đường đã bị chặn. Khi đi đến điểm trống, quân này không thể nhảy qua quân khác.'\n }\n const next=after(b,{f,t}),k=next.indexOf(s),j=next.indexOf(-s)\n if(x(k)===x(j)&&!next.slice(Math.min(k,j)+9,Math.max(k,j)).some((q,i)=>i%9===0&&q))return 'Nước này làm lộ mặt Tướng. Phải có quân che giữa hai Tướng cùng cột.'\n return 'Sau nước này Tướng của bạn vẫn bị tấn công. Hãy tránh, che đường chiếu hoặc ăn quân chiếu.'\n}\n\nreturn {names,glyph,color,x,y,crossed,initial,position,check,legal,after,notation,moveNames,key,game,result,play,undo,explain}\n})();\nmodules[\"engine.js\"]=(()=>{\nconst {legal,after,check,x,y,crossed,key}=modules[\"rules.js\"];\nconst levels=['Tập sự','Dễ','Trung bình','Khó','Cao thủ']\nconst values=[0,10000,200,210,920,455,420,100]\n// Bảng điểm tính từ góc nhìn Đỏ. Phản chiếu cho Đen.\nconst pst=values.map((v,p)=>Array.from({length:90},(_,i)=>{\n const center=4-Math.abs(4-x(i)),advance=9-y(i)\n return v+[0,-advance*6,center,center,center*3+advance*2,center*4,\n  center*8+Math.min(advance,9-advance)*6,(crossed(i,1)?85+center*12:0)+advance*5-(advance===9?45:0)][p]\n}))\nfunction evaluate(b,s){\n let score=0\n for(let i=0;i<90;i++){\n  const p=b[i]\n  if(p)score+=p>0?pst[p][i]:-pst[-p][89-i]\n }\n return score*s\n}\nconst same=(a,b)=>a&&a.f===b.f&&a.t===b.t\nfunction search(g,level=2,scale=1){\n const start=performance.now(),end=start+[90,210,620,1450,2700][level]*scale\n const max=[1,2,4,7,10][level]\n const roots=legal(g.b,g.s)\n if(!roots.length)return null\n const blunder=[.68,.22,0,0,0][level]\n if(Math.random()<blunder*(2-scale))return roots[Math.floor(Math.random()*roots.length)]\n const tree=searchTree(g,level,end)\n for(let d=1;d<=max;d++){\n  try{if(tree.neg(g.b,g.s,d,-Infinity,Infinity,0,g.quiet)>49000)break}\n  catch(e){if(e!==tree.timeout)throw e;break}\n }\n const best=tree.best||roots[0]\n return {f:best.f,t:best.t}\n}\n// Share the search with callers that need principal variations below the root.\nfunction searchTree(g,level,end,belowRoot=false){\n const tt=new Map(),killers=[],path=new Map()\n let nodes=0\n const timeout=Symbol()\n const tree={neg,timeout}\n for(const k of g.keys.slice(-g.quiet-1,belowRoot?undefined:-1))path.set(k,(path.get(k)||0)+1)\n function neg(b,s,depth,alpha,beta,ply,quiet,pv){\n  if((++nodes&127)===0&&performance.now()>=end)throw timeout\n  const id=key(b,s),count=path.get(id)||0,cacheKey=id+'/'+quiet\n  const entry=tt.get(cacheKey),original=alpha\n  if(count>=2||quiet>=120)return legal(b,s).length?0:-50000+ply\n  if(!count&&depth>0&&entry&&entry.depth>=depth){\n   if(entry.type===0||entry.type===1&&entry.score>=beta||entry.type===-1&&entry.score<=alpha){\n    if(pv)pv.push(...entry.line)\n    return entry.score\n   }\n  }\n  const q=depth<=0,forced=check(b,s)\n  let score=-Infinity,move\n  if(q&&!forced){\n   score=evaluate(b,s)\n   if(score>=beta)return pv&&!legal(b,s).length?-50000+ply:beta\n   alpha=Math.max(alpha,score)\n  }\n  const moves=legal(b,s,-1,q&&!forced)\n  if(!moves.length)return q&&!forced&&legal(b,s).length?score:-50000+ply\n  if(depth<=-(level<2?2:6))return evaluate(b,s)\n  for(const m of moves)m.rank=same(entry?.move,m)?1e6:b[m.t]?10000+values[Math.abs(b[m.t])]*12-values[Math.abs(b[m.f])]:same(killers[ply],m)?500:0\n  moves.sort((a,b)=>b.rank-a.rank)\n  path.set(id,count+1)\n  for(const m of moves){\n   const child=pv?[]:undefined\n   const value=-neg(after(b,m),-s,depth-1,-beta,-alpha,ply+1,b[m.t]?0:quiet+1,child)\n   if(value>score){\n    score=value;move=m\n    if(pv)pv.splice(0,pv.length,{f:m.f,t:m.t},...child)\n   }\n   if(score>alpha)alpha=score\n   if(alpha>=beta){if(!b[m.t])killers[ply]=m;break}\n  }\n  if(count)path.set(id,count);else path.delete(id)\n  if(!q&&!count&&tt.size<60000)tt.set(cacheKey,{depth,score,move,line:pv?.slice(),type:score<=original?-1:score>=beta?1:0})\n  if(!ply&&move)tree.best=move\n  return score\n }\n return tree\n}\n\nreturn {levels,values,search,searchTree}\n})();\nmodules[\"ai.worker.js\"]=(()=>{\nconst {search}=modules[\"engine.js\"];\nself.onmessage=({data:{g,level,scale}})=>self.postMessage(search(g,level,scale))\n\nreturn {}\n})();\n";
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
function notation(b,{f,t},lang='vi'){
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
function moveNames(g,lang){
 const b=g.b.slice(),list=[]
 for(let i=g.moves.length-1;i>=0;i--){
  const m=g.moves[i]
  b[m.f]=m.p;b[m.t]=m.taken
  list[i]=notation(b,m,lang)
 }
 return list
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

return {names,glyph,color,x,y,crossed,initial,position,check,legal,after,notation,moveNames,key,game,result,play,undo,explain}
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
function searchTree(g,level,end,belowRoot=false){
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

return {levels,values,search,searchTree}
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
 demo('Khai cuộc Pháo đầu. Đưa Pháo vào cột giữa để gây sức ép lên Tốt trung tâm.',first,70,67),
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
function advice(step,lang){
 if(step.puzzle)return step.hint+' '+notation(step.b,step.line[0],lang)+'.'
 if(step.f!=null)return 'Chọn quân có vòng vàng, rồi đi theo mũi tên. '+notation(step.b,step,lang)+'.'
 return step.focus?.length?'Hãy quan sát các điểm màu vàng trên bàn cờ.':'Đỏ đi trước. Chọn một quân của bên đến lượt để nhìn các nước đi.'
}

return {basics,puzzles,mate,solve,puzzleReply,lessons,advice}
})();
modules["techniques.js"]=(()=>{
// Từ hàng đáy Đen đến hàng đáy Đỏ. Chữ hoa là Đỏ, chữ thường là Đen.
// Mỗi nước ghi xyXY, tọa độ từ 0 ở góc trên trái, giống rules.js.
const chapters=['Nền tảng chiến thuật','Sát cục Xe','Sát cục Pháo','Sát cục Mã','Sát cục Tốt và tàn cuộc']
const symbols=' KAERCHP'
function fromFen(fen){
 const rows=fen.split('/')
 if(rows.length!==10)throw Error(fen)
 return rows.flatMap(row=>{
  const cells=[...row].flatMap(c=>{
   if(/[1-9]/.test(c))return Array(Number(c)).fill(0)
   const p=symbols.indexOf(c.toUpperCase())
   if(p<=0)throw Error(fen)
   return [p*(c===c.toUpperCase()?1:-1)]
  })
  if(cells.length!==9)throw Error(fen)
  return cells
 })
}
function line(fen,moves){
 const solution=moves.split(' ').map(([x,y,u,v])=>({f:+x+9*y,t:+u+9*v}))
 return {fen,sideToMove:1,solution}
}
function puzzle(fen,moves,material=0,stalemate=false){
 const data=line(fen,moves)
 return {...data,goal:material?'win-material':'mate',material,stalemate,maxMoves:(data.solution.length+1)/2}
}
function floor(n,name,chineseName,keyIdea,explanation,demo,puzzles,boss){
 const chapter=chapters[[10,15,22,32,40].findIndex(last=>n<=last)]
 return {n,name,chineseName,chapter,keyIdea,explanation,demo,puzzles,boss}
}

const techniques=[
 floor(1,'Bắt đôi',
  '捉双',
  'Một nước Mã nhắm hai quân',
  'Hãy tìm hai quân Đen không bảo vệ được nhau. Đưa Mã đến điểm có thể ăn cả hai, rồi xem Đen cứu quân nào. Nhớ kiểm tra hai chân Mã trước khi nhảy.',
  line('4k4/9/7c1/9/3c5/6H2/9/9/9/3K5','6553 7262 5334'),[
   puzzle('4k4/9/1c7/9/5c3/4H4/9/9/9/5K3','4533 5444 3312',455),
   puzzle('5k3/9/3c5/p8/7c1/6H2/9/9/9/3K5','6553 0304 5374',455)
  ]),
 floor(2,'Bắt đôi có chiếu',
  '将军捉子',
  'Chiếu Tướng rồi ăn Xe',
  'Mã nhảy đến nơi vừa chiếu vừa nhìn sang Xe. Đen phải cứu Tướng trước, nên bạn có thời gian ăn Xe.',
  line('4k4/9/8r/7H1/9/9/9/9/9/3K5','7361 4050 6182'),[
   puzzle('4k4/9/r8/3H5/9/9/9/9/9/5K3','3321 4030 2102',920),
   puzzle('3ak4/9/8r/6pH1/9/1c7/9/9/9/3K5','7361 4050 6182',920)
  ]),
 floor(3,'Ghim quân',
  '牵制',
  'Pháo dùng Tốt làm ngòi để ghim Mã',
  'Nhìn dọc hàng có Mã và Pháo Đen phía sau. Nếu Mã rời hàng, giữa hai Pháo chỉ còn Tốt Đỏ làm ngòi. Nếu Đen cứu Pháo, hãy ăn Mã.',
  line('4k4/9/9/1c2h1P2/9/7C1/9/9/9/3K5','7573 4335 7313'),[
   puzzle('4k4/9/9/2P1h2c1/9/9/1C7/9/9/5K3','1613 7323 1343',320),
   puzzle('4k4/9/9/9/3P1h2c/9/2C6/9/9/3K5','2624 8434 2454',320)
  ]),
 floor(4,'Ghim tướng',
  '牵将',
  'Quân che Tướng không thể tự ý rời đường',
  'Đặt Xe cùng cột với Tướng để giữ chân Mã ở giữa. Với Pháo, cần thêm một quân làm ngòi để khi Mã đi, Tướng lập tức bị chiếu.',
  line('4k4/9/9/4h4/9/9/1R7/9/9/3K5','1646 4050 4643'),[
   puzzle('4k4/9/9/4h4/9/9/1R7/9/9/5K3','1646 4030 4643',420),
   puzzle('4k4/9/9/4h4/9/4P4/1C7/9/9/3K5','1646 4050 4643',420)
  ]),
 floor(5,'Xiên',
  '串打',
  'Chiếu quân phía trước để ăn quân phía sau',
  'Tìm một hàng có Tướng và Mã Đen. Đưa Xe tới đầu hàng để chiếu, buộc Tướng tránh ra và để lộ Mã.',
  line('2h1k4/9/9/9/9/9/7R1/9/9/3K5','7670 4041 7020'),[
   puzzle('4k2h1/9/9/9/9/9/2R6/9/9/5K3','2620 4041 2070',420),
   puzzle('9/1h2k4/9/4p4/9/9/7R1/9/9/3K5','7671 4140 7111',420)
  ],line('4k2h1/9/1c3a3/p3p1p1r/9/9/P1R1P1P2/2H3HC1/4A4/2E2K3','2620')),
 floor(6,'Chiếu rút ăn quân',
  '抽将得子',
  'Một quân mở đường, quân kia chiếu',
  'Dời Xe khỏi chân Mã để Mã chiếu, đồng thời nhắm vào Xe Đen. Cũng có thể rút Xe hoặc Mã khỏi đường Pháo, miễn là vẫn còn đúng một ngòi.',
  line('4k4/1r7/4P4/4R3p/9/9/4C4/9/9/3K5','4313 4050 1311'),[
   puzzle('4k4/2HR5/9/7r1/9/9/9/9/9/3K5','3133 4050 3373',920),
   puzzle('4k4/r8/9/4H4/9/4P4/4C4/9/9/5K3','4322 0141 2241',920)
  ]),
 floor(7,'Cối xay gió',
  '反复抽将',
  'Rút Xe rồi trả Xe về chân Mã',
  'Xe đi ăn quân và mở chân Mã cho Mã chiếu. Khi Tướng tránh, kéo Xe về chiếu để ép Tướng trở lại. Lúc đó Xe có thể rút lần nữa.',
  line('3ak4/h4RH2/3P5/4Hh3/5P3/9/9/9/9/5K3','5153 4041 5351 4140 5101'),[
   puzzle('4ka3/2HR3h1/5P3/3hH4/3P5/9/9/9/9/3K5','3133 4041 3331 4140 3171',840),
   puzzle('4ka3/2HR2h2/5P3/3rH4/3P5/9/9/9/9/3K5','3133 4041 3331 4140 3161',1340)
  ]),
 floor(8,'Vây bắt quân',
  '捉死子',
  'Tốt chặn chân Mã ở góc',
  'Mã trong góc chỉ có hai hướng nhảy. Một chân đã bị quân nhà chặn, hãy dùng Tốt chặn nốt chân kia và dọa ăn Mã.',
  line('4k2ch/7P1/9/9/9/9/9/9/9/3K5','7181 7050 8180'),[
   puzzle('hc2k4/9/P8/9/9/9/9/9/9/5K3','0201 1012 0100',420),
   puzzle('4k1ech/9/8P/6p2/9/9/9/9/9/3K5','8281 7072 8180',420)
  ]),
 floor(9,'Thí quân',
  '弃子引离',
  'Đổi Mã lấy Xe',
  'Đôi khi có thể cho đối thủ ăn quân đang chiếu. Hãy tính thêm một lượt để thấy Xe Đen bị kéo đến chỗ Xe Đỏ bắt được.',
  line('3akar2/4h3R/9/5H3/9/9/9/9/9/3K5','5361 6061 8161'),[
   puzzle('2raka3/1R2h4/9/3H5/9/9/9/9/9/5K3','3321 2021 1121',500),
   puzzle('2raka3/R3h4/9/1H4p2/9/9/9/9/9/5K3','1321 2021 0121',500)
  ]),
 floor(10,'Lộ mặt tướng',
  '白脸将',
  'Tướng giữ một cột, Xe hoặc Pháo chiếu bên cạnh',
  'Hai Tướng không được nhìn thẳng nhau. Khi cột của Tướng Đỏ đã thông, Tướng Đen không thể chạy vào đó. Dùng Xe hoặc Pháo khóa đường còn lại.',
  line('5k3/9/5P3/7C1/9/9/9/9/9/4K4','7353'),[
   puzzle('3k5/9/9/2R6/9/9/9/9/9/4K4','2333'),
   puzzle('1C2ka3/9/9/3H5/9/9/9/9/9/3K5','3321 4041 1011')
  ],line('3k2e2/8r/9/p1R3p1r/9/1c7/P5P2/2H3HC1/9/2EAK4','2333')),
 floor(11,'Song xa thác',
  '双车错',
  'Hai Xe chia nhau đường chiếu và đường thoát',
  'Một Xe giữ hàng ngay trước mặt Tướng, Xe kia chiếu ngang hàng đáy. Khi Tướng bị ép sang bên, hai Xe cũng có thể chia nhau giữ hai cột dọc.',
  line('4k4/7R1/9/9/9/1R7/9/9/9/5K3','1510'),[
   puzzle('4k4/2R6/9/9/9/9/6R2/9/9/3K5','6660'),
   puzzle('4k4/4a1R2/9/9/9/3R5/9/9/9/3K5','6160 4150 3545')
  ]),
 floor(12,'Xe đuổi',
  '抽屉杀',
  'Xe tiến lùi trên cột có Tướng bảo vệ',
  'Đặt Xe trên cột của Tướng mình để Tướng địch không thể ăn Xe. Chiếu ngang rồi kéo Xe theo Tướng, để Pháo phía sau giữ đường lui.',
  line('2Chhk3/4R4/5c3/9/9/9/9/9/9/4K4','4140 5051 4041'),[
   puzzle('4RhC2/3k5/3c5/9/9/9/9/9/9/4K4','4041'),
   puzzle('3khhC2/4R4/3c5/9/9/9/9/9/9/4K4','4140 3031 4041')
  ]),
 floor(13,'Cắt cổ',
  '大刀剜心',
  'Phá Sĩ giữa rồi đưa Xe thứ hai vào',
  'Sĩ ở giữa cung thường che đường tấn công. Hãy ăn Sĩ, kể cả khi phải thí Xe. Khi Tướng chạy hoặc Sĩ bên cạnh ăn lại, dùng Xe thứ hai chiếu bí.',
  line('3akh3/2R1a4/2R6/9/9/9/9/9/9/4K4','2141 3041 2220'),[
   puzzle('4k4/4a1R1R/9/9/9/9/9/9/9/3K5','6141 4050 8151'),
   puzzle('3hka3/4a1R1R/9/9/9/9/9/9/9/4K4','6141 5041 8180')
  ]),
 floor(14,'Tam xa công sĩ',
  '三车闹士',
  'Hai Tốt trong cung tiếp sức cho Xe',
  'Tốt qua sông đi ngang được nên rất mạnh khi áp sát cung. Dùng hai Tốt giữ hai bên, rồi phối hợp với Xe để phá đôi Sĩ.',
  line('3ak4/3PaP2R/7h1/9/9/9/9/9/9/5K3','5141 3041 8141'),[
   puzzle('4ka3/R2PaP3/1h7/9/9/9/9/9/9/3K5','3141 5041 0141'),
   puzzle('4k4/Rh1PaP3/4e4/9/9/9/9/9/9/4K4','0100 4130 3141')
  ]),
 floor(15,'Thiết môn xuyên',
  '铁门栓',
  'Pháo giữa ghim Sĩ và Tượng, Xe chiếu đáy',
  'Khi trước Pháo có hai quân che Tướng, quân này đi thì quân kia thành ngòi. Đưa Xe xuống hàng đáy để chiếu khi chúng không thể ra đỡ.',
  line('4k4/4a4/4e4/1R7/9/4C4/9/9/9/3K5','1310'),[
   puzzle('4k4/4a4/4e4/9/6R2/9/4C4/9/9/5K3','6460'),
   puzzle('4k4/R2ha4/4e4/9/9/9/4C4/9/9/3K5','0100 3110 0010')
  ],line('2e1k4/c3a2h1/4e4/p1p5r/6R2/9/P1P1C1P2/2H3HC1/4A4/2E2K3','6460')),
 floor(16,'Trùng pháo',
  '重炮',
  'Pháo gần Tướng làm ngòi cho Pháo sau',
  'Xếp hai Pháo trên cột giữa, cùng hướng về Tướng. Nếu Đen chèn một quân trước cả hai, chính quân ấy lại làm ngòi cho Pháo gần.',
  line('3aka3/9/9/9/4C4/9/7C1/9/9/3K5','7646'),[
   puzzle('3aka3/9/9/4C4/9/9/6C2/9/9/5K3','6646'),
   puzzle('3k1a3/9/R8/6C2/9/4C4/9/9/9/5K3','0232 3040 6343')
  ]),
 floor(17,'Trùng pháo sườn',
  '肋道重炮',
  'Chồng hai Pháo trên cột cạnh cung',
  'Khi Tướng dạt sang mép cung, hãy nhìn dọc cột đó. Xếp hai Pháo cùng cột sau khi khóa đường quay về giữa.',
  line('5k3/9/7C1/9/9/9/5C3/9/9/4K4','7252'),[
   puzzle('3k5/9/9/3C5/9/9/6C2/9/9/4K4','6636'),
   puzzle('4k4/4a4/9/3H2C2/9/3C5/9/9/9/5K3','3321 4030 6333')
  ]),
 floor(18,'Trùng pháo đáy',
  '底线重炮',
  'Hai Pháo cùng chiếu theo hàng ngang cuối bàn',
  'Tìm đường đưa cả hai Pháo xuống hàng đáy bên Đen. Pháo ở xa bắn qua Pháo gần, còn quân hỗ trợ chặn đường Tướng bước lên.',
  line('5k1C1/1R7/9/9/9/8C/9/9/9/4K4','8580'),[
   puzzle('1C1k5/8R/9/C8/9/9/9/9/9/4K4','0300'),
   puzzle('C3k4/3h5/R8/1C7/9/9/9/9/9/5K3','0242 4030 1310')
  ]),
 floor(19,'Muộn cung pháo',
  '闷宫炮',
  'Mượn Sĩ đối phương làm ngòi',
  'Khi cửa cung bị quân Đen lấp kín, Tướng không có chỗ tránh. Đưa Pháo xuống đáy, dùng Sĩ đứng cạnh Tướng làm ngòi để chiếu.',
  line('3aka3/4c4/9/9/6C2/9/9/9/9/3K5','6460'),[
   puzzle('3aka3/4c4/9/1C7/9/9/9/9/9/5K3','1310'),
   puzzle('2eaka3/4c4/9/8C/9/9/9/9/9/3K5','8380')
  ]),
 floor(20,'Thiên địa pháo',
  '天地炮',
  'Hai Pháo ghim theo hai hướng, Xe kết thúc',
  'Pháo giữa nhìn thẳng vào cung, Pháo đáy nhìn ngang qua hàng phòng thủ. Khi Sĩ và Tượng không thể rời vị trí an toàn, hãy đưa Xe vào chiếu.',
  line('C1eak4/4a4/4e3R/9/9/4C4/9/9/9/3K5','8280'),[
   puzzle('4kae1C/4a4/4e4/1R7/9/9/4C4/9/9/5K3','1310'),
   puzzle('4kae1C/3ha1R2/4e4/9/9/9/4C4/9/9/3K5','6141 4030 4140')
  ],line('4kae1C/c3a4/3he4/pRr3p2/9/9/P1P1C1P2/2H3H2/4A4/2E2K3','1310')),
 floor(21,'Pháo kẹp Xe',
  '夹车炮',
  'Xe rời giữa hai Pháo để mở hàng',
  'Hai Pháo đứng cùng hàng với Xe ở giữa. Đưa Xe xuống đáy chiếu, đồng thời để hai Pháo chồng lên nhau khóa hàng phía trước.',
  line('4k4/4a1CRC/9/9/9/9/9/9/9/5K3','7170 4150 7050'),[
   puzzle('4k4/CRC6/9/9/9/9/9/9/9/5K3','1110'),
   puzzle('4k4/CRC1h4/9/9/9/9/9/9/9/5K3','1110 4120 1020')
  ]),
 floor(22,'Song pháo',
  '双杯献酒',
  'Phá Tượng đáy rồi chiếu ngạt',
  'Một Pháo có thể nhảy qua ngòi để ăn Tượng ở hàng đáy. Nếu Đen ăn lại, hãy xem Pháo thứ hai có thể chiếm đúng điểm đó và chiếu tiếp không.',
  line('CheHka3/4h2R1/9/2p6/9/2C6/9/9/9/3K5','0020 4120 2520'),[
   puzzle('3akaehC/4c4/9/9/9/6C2/9/9/9/5K3','8060'),
   puzzle('3akHehC/1R2h4/9/6p2/9/6C2/9/9/9/5K3','8060 4160 6560')
  ]),
 floor(23,'Ngọa tào mã',
  '卧槽马',
  'Mã chiếu từ bên hông cung',
  'Đưa Mã tới điểm cách Tướng hai cột và một hàng để chiếu. Khi Tướng phải ra khỏi chỗ kín, dùng Xe cắt đường chạy.',
  line('R2ak4/9/9/5H3/9/9/9/9/9/5K3','5361 4041 0001'),[
   puzzle('4ka3/9/6R2/3H5/9/9/9/9/9/3K5','3321 4041 6261'),
   puzzle('4k4/4h4/R8/1H7/9/9/9/9/9/5K3','1321 4030 0232')
  ]),
 floor(24,'Quải giác mã',
  '挂角马',
  'Mã nhảy vào góc cung để chiếu',
  'Từ góc ngoài của cung, Mã chiếu chéo tới Tướng ở giữa hàng đáy. Quan sát hướng Tướng chạy để đánh ngang bằng Xe hoặc đánh dọc bằng Pháo.',
  line('3ak4/1R7/9/5H3/9/9/9/9/9/3K5','5332 4050 1151'),[
   puzzle('4ka3/7R1/9/3H5/9/9/9/9/9/5K3','3352 4030 7131'),
   puzzle('4k4/7R1/3a5/CH7/9/9/9/9/9/3K5','1332 4030 0333')
  ]),
 floor(25,'Mã hậu pháo',
  '马后炮',
  'Mã khóa hai bên và làm ngòi cho Pháo',
  'Đặt Mã cách Tướng hai bước trên một đường thẳng. Mã giữ hai ô cạnh Tướng, Pháo đứng sau Mã và chiếu qua đúng một ngòi.',
  line('4k4/9/4H4/7C1/9/9/9/9/9/3K5','7343'),[
   puzzle('4k4/9/4H4/9/9/6C2/9/9/9/3K5','6545'),
   puzzle('4k4/5P3/3a5/CH7/9/9/9/9/9/3K5','1332 4030 0333')
  ],line('3ak1e2/c8/1h2H4/p5p1r/9/6C2/P1P3P2/2H4R1/4A4/2EK5','6545')),
 floor(26,'Song mã ẩm tuyền / Song mã',
  '双马饮泉',
  'Một Mã khóa lối, một Mã chiếu',
  'Dùng Mã đầu tiên ép Tướng ra khỏi hàng đáy. Giữ Mã ấy để cắt đường về, rồi nhảy Mã thứ hai tới điểm chiếu.',
  line('3ak2H1/2P6/9/5H3/9/9/9/9/9/5K3','5361 4041 7062'),[
   puzzle('1H2ka3/6P2/9/3H5/9/9/9/9/9/3K5','3321 4041 1022'),
   puzzle('1H2ka3/5h3/9/3H5/9/9/9/9/9/3K5','3321 4041 1022')
  ]),
 floor(27,'Kim câu mã',
  '金钩马',
  'Nhử Sĩ rời giữa cung trước khi nhảy Mã',
  'Nếu vào góc cung quá sớm, Mã có thể bị Sĩ ăn. Hãy thí Xe hoặc Tốt để kéo Sĩ ra, rồi mới dùng Mã chiếu.',
  line('3ak4/4aP1R1/9/7H1/9/9/9/9/9/5K3','5150 4150 7352'),[
   puzzle('4ka3/2RPa4/2h6/1H7/9/9/9/9/9/3K5','3130 4130 1332'),
   puzzle('4kh3/2R1a4/9/1H7/9/3R5/9/9/9/3K5','3530 4130 1332')
  ]),
 floor(28,'Bát giác mã',
  '八角马',
  'Mã ở góc cung giữ các điểm quanh Tướng',
  'Mã ở góc ngoài của cung có thể nhìn tới tám điểm khi không bị cản chân. Giữ Mã tại đó để khóa lối thoát, rồi đưa Xe đến chiếu.',
  line('4k4/3Ra4/3H5/9/9/9/9/9/9/4K4','3141 4050 4151'),[
   puzzle('3k5/9/5Hh2/9/6R2/9/9/9/9/5K3','6434'),
   puzzle('4k4/4aR3/5H3/9/9/9/9/9/9/4K4','5141 4030 4131')
  ]),
 floor(29,'Mã câu cá',
  '钓鱼马',
  'Mã đứng hàng thứ ba giữ hai lối trong cung',
  'Đếm từ đáy bên Đen, đặt Mã ở hàng thứ ba, sát bên cung. Mã giữ một góc và điểm giữa cung để Xe có thể ép sát Tướng.',
  line('4k4/9/4e1H1R/9/9/9/9/9/9/5K3','8280 4260 8060'),[
   puzzle('4ka3/9/2H6/9/9/1R7/9/9/9/5K3','1510'),
   puzzle('4k4/R3a4/2H6/9/9/9/9/9/9/3K5','0100 4130 0030')
  ]),
 floor(30,'Hổ hình mã',
  '高钓马',
  'Mã lùi một hàng vẫn giữ cửa cung',
  'Từ hàng thứ tư tính từ đáy Đen, Mã khống chế điểm ngay trước Tướng ở mép cung. Để Mã giữ nguyên chỗ, dùng Xe chiếu theo hướng còn trống.',
  line('5k3/9/9/6H2/R8/9/9/9/9/3K5','0400'),[
   puzzle('3k5/9/9/2H3R2/9/9/9/9/9/5K3','6360'),
   puzzle('4k4/9/R3e4/2H6/9/9/9/9/9/4K4','0242 4030 4232')
  ],line('3k2e2/c3a4/3h5/p1H1p1R1r/9/9/P1P3P2/2H4C1/4A4/2E2K3','6360')),
 floor(31,'Mã chiếu rút',
  '闪马将',
  'Rút Xe khỏi chân Mã',
  'Mã đã ở đúng tầm nhưng bị Xe nhà cản chân. Dời Xe để Mã chiếu và dùng chính Xe giữ lối chạy của Tướng.',
  line('3ak4/5RH2/9/9/9/9/9/9/9/5K3','5111'),[
   puzzle('4k4/2HR5/9/9/9/9/9/9/9/3K5','3151'),
   puzzle('4k4/2HRh4/9/9/9/9/9/9/9/4K4','3132 4050 3252')
  ]),
 floor(32,'Muộn sát',
  '闷杀',
  'Mã chiếu khi quân Đen tự bịt cửa',
  'Nhìn xem Tướng có bị Sĩ và quân nhà bao quanh không. Nhảy Mã đến điểm chiếu có chân trống mà Đen không thể chặn.',
  line('H2aka3/4h4/9/9/9/9/9/9/9/3K5','0021'),[
   puzzle('H2aka3/4h4/9/9/9/9/9/9/9/3K5','0021'),
   puzzle('2Haka3/4h4/9/9/9/9/9/9/9/5K3','2032')
  ]),
 floor(33,'Song quỷ xao môn',
  '双鬼拍门',
  'Hai Tốt áp sát hai bên cửa cung',
  'Hai Tốt giữ hai cột sườn khiến Tướng khó lách sang bên. Chọn Tốt có quân bảo vệ để bước vào chiếu, giữ Tốt còn lại che đường thoát.',
  line('4k4/3P1P3/9/9/9/9/9/9/9/5K3','5141'),[
   puzzle('4k4/3PaP3/9/9/9/9/9/9/9/3K5','3141'),
   puzzle('3ak4/3P1P3/9/9/9/9/9/9/9/3K5','3130')
  ]),
 floor(34,'Thái giám đuổi vua',
  '太监追皇帝',
  'Tốt tiến từng bước có quân bảo vệ',
  'Tốt không thể lùi nên hãy tính trước chỗ đứng kế tiếp. Nhờ Tướng hoặc Xe bảo vệ, Tốt có thể đuổi Tướng đối phương đến tận đáy.',
  line('9/5k3/9/5P3/9/4R4/9/9/9/5K3','5352 5150 5251'),[
   puzzle('9/3k5/9/3P5/9/4R4/9/9/9/3K5','3332 3130 3231'),
   puzzle('3k5/4h4/3P5/9/9/3R5/9/9/9/5K3','3231 3040 3130')
  ]),
 floor(35,'Tốt trung cung',
  '小鬼坐龙庭',
  'Tốt ở tâm cung giữ ba điểm',
  'Tốt ở giữa cung địch có thể ăn tới trước và sang hai bên. Đừng vội dời Tốt, hãy dùng Xe đánh vào đường Tướng còn đứng.',
  line('5k3/4P4/1h7/1R7/9/9/9/9/9/3K5','1353'),[
   puzzle('3k5/4P4/6h2/9/9/6R2/9/9/9/5K3','6535'),
   puzzle('3k5/4P4/3aR4/9/9/9/9/9/9/3K5','4232')
  ],line('4kae2/c2PaP3/1h7/p3p1p1r/9/9/PRP3P2/2H3HC1/4A4/2EK5','3141')),
 floor(36,'Song tướng / Chiếu đôi',
  '双将',
  'Một nước tạo hai đường chiếu',
  'Xe rời chân Mã và đồng thời tự chiếu Tướng. Đen phải hóa giải cả hai đòn trong một lượt nên chỉ đỡ một đường là chưa đủ.',
  line('4k4/4aRH2/3a5/9/9/9/9/9/9/5K3','5150'),[
   puzzle('3ak4/2HRa4/9/9/9/9/9/9/9/3K5','3130'),
   puzzle('4k4/2HRa4/5a3/9/9/9/9/9/9/3K5','3130')
  ]),
 floor(37,'Vây khốn hết nước',
  '困毙',
  'Đi một nước chờ để khóa lối cuối cùng',
  'Trong cờ tướng, bên đến lượt mà không có nước hợp lệ sẽ thua dù không bị chiếu. Hãy đếm các lối Tướng có thể đi rồi khóa điểm cuối mà không chiếu.',
  line('5k3/9/5P3/9/9/9/9/9/9/3K5','3949'),[
   puzzle('3k5/9/9/9/9/4R4/9/9/9/5K3','4541',0,true),
   puzzle('3k5/9/3P5/9/9/9/9/9/9/3K5','3949',0,true)
  ]),
 floor(38,'Xe thắng Mã',
  '单车胜单马',
  'Dồn Mã và Tướng vào cùng một hàng',
  'Ở tàn cuộc, hãy tìm lúc Mã đứng xa Tướng và không được bảo vệ. Chiếu xiên bằng Xe để Tướng tránh đi rồi ăn Mã, đưa về thế Xe đấu Tướng trơ.',
  line('1h2k4/9/9/9/9/7R1/9/9/9/5K3','7570 4041 7010'),[
   puzzle('4k1h2/9/9/9/9/9/2R6/9/9/3K5','2620 4041 2060',420),
   puzzle('1h2k4/9/9/9/7R1/9/9/9/9/5K3','7470 4041 7010',420)
  ]),
 floor(39,'Tổng hợp · Mã dẫn Pháo',
  '马炮联攻',
  'Mã ép Tướng, Pháo chặn lối',
  'Mở đầu bằng một nước Ngọa tào mã. Sau khi Tướng chạy, tìm ngòi ngay trên hàng mới hoặc xếp hai Pháo vào cột sườn.',
  line('3ak3C/9/9/5H3/9/9/9/9/9/5K3','5361 4041 8081'),[
   puzzle('C3ka3/9/9/3H5/9/9/9/9/9/3K5','3321 4041 0001'),
   puzzle('4k4/4h4/9/3H2C2/9/3C5/9/9/9/5K3','3321 4030 6333')
  ]),
 floor(40,'Tổng hợp · Phá cung',
  '破宫绝杀',
  'Phá quân giữ cung rồi chiếu dứt điểm',
  'Nhìn xem Sĩ giữa đang che cho Tướng hay đang bị Pháo ghim. Dùng Xe mở cửa, rồi chọn Xe hoặc Mã kết thúc theo vị trí mới của Sĩ.',
  line('3hk4/4a1R2/9/7H1/9/9/9/5R3/9/5K3','5750 4150 7352'),[
   puzzle('4kae1C/3ha1R2/4e4/9/9/9/4C4/9/9/4K4','6141 4030 4140'),
   puzzle('4khe2/2R1a4/9/1H7/9/9/3R5/9/9/3K5','3630 4130 1332')
  ],line('4khe2/c1R1a4/1h7/pH2p1p1r/9/9/P1PR2P2/2H4C1/4A4/2EK5','3630'))
]

return {chapters,fromFen,techniques}
})();
modules["tower.js"]=(()=>{
const {after,legal,check,notation,x,y}=modules["rules.js"];
const {values}=modules["engine.js"];
const {techniques,fromFen}=modules["techniques.js"];

const floors=techniques.map(t=>({...t,level:t.n<=10?0:t.n<=25?1:2,scale:.75,
 b:t.boss&&fromFen(t.boss.fen)}))
const stars=helps=>Math.max(1,3-helps)
function migrate(progress){
 if(progress.towerVersion===2)return false
 const reset=!!progress.stars?.length
 if(reset)progress.legacyStars=progress.stars
 progress.stars=[]
 progress.towerVersion=2
 return reset
}
const objectives={
 320:'Ăn Mã, có thể mất một Tốt',420:'Ăn Mã',455:'Ăn Pháo',500:'Thí Mã để ăn Xe',
 840:'Ăn cả hai Mã',920:'Ăn Xe',1340:'Ăn Xe và Mã'
}
function goal(p){
 const target=p.stalemate?'Làm Đen hết nước mà không chiếu':objectives[p.material]||'Chiếu bí'
 return target+' trong '+p.maxMoves+' nước Đỏ'
}
const same=(a,b)=>a.f===b.f&&a.t===b.t
const won=(b,p)=>!legal(b,-1).length&&check(b,-1)!==p.stalemate
const cost=p=>values[Math.abs(p)]
// The authored line uses the engine's defence. Allow equivalent finishes and
// alternate forced wins, including quiet first moves in two-turn problems.
function attempt(g,m,p,line,lang){
 const b=g.b,next=after(b,m),reply=legal(next,-1)
 if(same(m,line[0]))return {rest:line.slice(1)}
 if(!p.material){
  if(won(next,p))return {rest:[]}
  if(!reply.length)return {error:p.stalemate?'Đây là chiếu bí. Hãy thử khóa lối mà không chiếu.':'Đen hết nước nhưng chưa bị chiếu. Hãy tìm đòn chiếu bí.'}
  let defence=reply[0],rest
  if(line.length===3){
   for(const r of reply){
    const child=after(next,r),wins=legal(child,1).filter(q=>won(after(child,q),p))
    if(!wins.length){defence=r;rest=null;break}
    if(!rest||wins.length<rest.count)rest={count:wins.length,moves:[r,wins[0]]}
   }
   if(rest)return {rest:rest.moves}
  }
  return {error:'Đen còn '+notation(next,defence,lang)+'. '+(p.stalemate?'Hãy khóa cả đường này.':'Hãy chặn lối đỡ đó rồi chiếu bí.')}
 }
 const net=g.moves.reduce((v,a)=>v-Math.sign(a.taken)*cost(a.taken),0)+cost(b[m.t])
 const counter=reply.find(r=>net-cost(next[r.t])<p.material&&next[r.t]>0)
 if(net>=p.material&&!counter)return {rest:[]}
 if(line.length===1){
  if(counter)return {error:'Đen có thể ăn lại bằng '+notation(next,counter,lang)+'. Hãy tính cả quân mình sẽ mất.'}
  return {error:'Chưa ăn đủ quân. Mục tiêu là '+objectives[p.material].toLowerCase()+'.'}
 }
 if(!reply.length)return {error:'Bạn đã thắng ván, nhưng hãy thử lại để luyện cách ăn quân. '+p.idea}
 if(line.length===3){
  // For an unexpected try, show an actual refutation or accept a forced gain.
  let best
  for(const r of reply){
   const child=after(next,r)
   let answer
   for(const q of legal(child,1,-1,true)){
    const last=after(child,q)
    const loss=Math.max(0,...legal(last,-1,-1,true).map(t=>cost(last[t.t])))
    const score=net-cost(next[r.t])+cost(child[q.t])-loss
    if(!answer||answer.score<score)answer={score,moves:[r,q]}
   }
   if(!answer||answer.score<p.material)
    return {error:'Sau '+notation(next,r,lang)+', bạn không thể ăn đủ quân an toàn ở lượt cuối. '+p.idea}
   if(!best||answer.score<best.score)best=answer
  }
  return {rest:best.moves}
 }
 return {error:'Hãy ăn quân đầu tiên sao cho Mã chiếu và Xe còn đường quay lại.'}
}

function remove(b,i){
 const a=b.slice();a[i]=0;return a
}
// Identify tactics in the live game, even after the opening position changes.
function bossHint(b,floor){
 if(b.every((p,i)=>p===floor.b[i]))return {move:floor.boss.solution[0],technique:floor}
 const moves=legal(b,1)
 for(const m of moves){
  const n=after(b,m)
  if(!check(n,-1)||legal(n,-1).length)continue
  const k=n.indexOf(-1)
  let number
  for(const [i,p] of n.entries()){
   if(p!==5||x(i)!==x(k)&&y(i)!==y(k))continue
   const screens=[]
   const stride=x(i)===x(k)?9:1
   for(let j=Math.min(i,k)+stride;j<Math.max(i,k);j+=stride)
    if(n[j])screens.push(n[j])
   if(screens.length!==1)continue
   if(screens[0]===6)number=25
   if(screens[0]===5)number=y(k)===y(i)?18:x(k)===4?16:17
  }
  const general=n.indexOf(1)
  if(!number&&legal(remove(n,general),-1,k).some(r=>x(r.t)===x(general)))number=10
  if(b[m.f]===4&&check(remove(n,m.t),-1)&&
   n.some((p,i)=>p===6&&!check(remove(n,i),-1)))number=31
  return {move:m,technique:number<=floor.n?floors[number-1]:null,mate:true}
 }
 for(const m of moves){
  if(b[m.f]!==6)continue
  const n=after(b,m),targets=legal(n,1,m.t,true).filter(q=>[4,5].includes(-n[q.t]))
  const royal=check(n,-1)
  if(targets.length<(royal?1:2))continue
  if(legal(n,-1).every(r=>{
   const child=after(n,r)
   return legal(child,1,m.t,true).some(q=>targets.some(t=>q.t===(t.t===r.f?r.t:t.t)))
  }))return {move:m,technique:floors[royal?1:0]}
 }
 return null
}

return {floors,stars,migrate,goal,attempt,bossHint}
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
  socket.on('chat',cb.chat)
  socket.on('chatHistory',cb.chatHistory)
  socket.on('chatError',cb.chatError)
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
  chat(text){
   if(!socket?.connected)return false
   socket.emit('chat',text)
   return true
  },
  send(type,info={}){if(socket?.connected)socket.emit('action',{type,...info})},
  close(){closed=true;socket?.removeAllListeners();socket?.disconnect()
   if(location.search)history.replaceState(null,'',location.pathname)
  }
 }
}

return {connect}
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
 if(type==='chat'){
  tone(mix,0,740,740,.17,.055)
  return tone(mix,.065,988,988,.22,.045)
 }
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
modules["chat.js"]=(()=>{
const {sound}=modules["audio.js"];

const phrases=['Chào bạn!','Nước hay!','Đợi mình chút','Chơi thêm ván nữa?','Cảm ơn ván cờ!']
const $=id=>document.getElementById(id)

// Only static controls go in the game template. All room content is plain text.
const chatPanel=`<dialog id="chat" aria-labelledby="chatTitle">
 <header><h3 id="chatTitle">Trò chuyện</h3>
  <label><input type="checkbox" id="chatMute">Tắt chat đối thủ</label>
  <button id="chatClose" aria-label="Đóng trò chuyện" autofocus>×</button>
 </header>
 <div id="chatLog" role="log" aria-label="Tin nhắn trong phòng" tabindex="0"></div>
 <div id="chatError" role="status"></div>
 <div id="phrases" aria-label="Gửi nhanh"></div>
 <form id="chatForm">
  <input type="text" id="chatText" placeholder="Nhập tin nhắn…" aria-label="Tin nhắn, tối đa 200 ký tự" autocomplete="off" enterkeyhint="send">
  <button class="primary" type="submit">Gửi</button>
 </form>
</dialog>`

function createChat(connection,id){
 const key='ky.chatMute.'+id
 let muted=false,messages=[],unread=0,panel,log,input,bubble,timer,lastDraft=''
 try{muted=sessionStorage.getItem(key)==='1'}catch{}
 const time=new Intl.DateTimeFormat('vi-VN',{hour:'2-digit',minute:'2-digit'})
 const opponent=m=>!m.system&&!m.mine

 function badge(){
  $('unread').textContent=unread?String(unread):''
 }
 function row(m){
  const line=document.createElement('p'),stamp=document.createElement('time')
  line.className=m.system?'system':m.mine?'mine':'theirs'
  line.textContent=m.text
  stamp.textContent=time.format(m.at)
  line.append(stamp)
  return line
 }
 function refresh(){
  log.replaceChildren(...messages.filter(m=>!muted||!opponent(m)).map(row))
  log.scrollTop=log.scrollHeight
 }
 function receive(m){
  messages.push(m)
  if(messages.length>50)messages.shift()
  if(muted&&opponent(m))return
  if(panel.open){
   const follow=m.mine||log.scrollHeight-log.scrollTop-log.clientHeight<32
   log.append(row(m))
   if(log.childElementCount>50)log.firstChild.remove()
   if(follow)log.scrollTop=log.scrollHeight
  }else if(opponent(m)){
   unread++;badge()
   bubble.textContent=m.text
   clearTimeout(timer)
   timer=setTimeout(()=>bubble.textContent='',3000)
   sound('chat')
  }
 }
 function error(text){
  $('chatError').textContent=text
  if(!input.value)input.value=lastDraft
 }
 function send(text,typed){
  lastDraft=''
  text=text.trim().normalize('NFC')
  if(!text)return
  if([...text].length>200)return error('Tin nhắn tối đa 200 ký tự.')
  if(!connection.chat(text))return error('Mất kết nối. Hãy thử lại khi vào lại phòng.')
  $('chatError').textContent=''
  if(typed){lastDraft=text;input.value='';input.focus()}
 }
 // Keep the composer above the software keyboard when only the visual viewport shrinks.
 const viewport=window.visualViewport
 function fit(){
  if(!viewport)return
  panel.style.bottom=Math.max(0,window.innerHeight-viewport.height-viewport.offsetTop)+'px'
  panel.style.maxHeight=Math.floor(viewport.height*.83)+'px'
 }
 function open(){
  unread=0;badge()
  clearTimeout(timer);bubble.textContent=''
  fit()
  viewport?.addEventListener('resize',fit)
  viewport?.addEventListener('scroll',fit)
  panel.showModal()
  refresh()
  if(matchMedia('(pointer:fine)').matches)input.focus()
 }
 function detach(){
  viewport?.removeEventListener('resize',fit)
  viewport?.removeEventListener('scroll',fit)
 }
 function close(){
  clearTimeout(timer);bubble.textContent=''
  detach()
  panel.close()
 }
 function mount(seat){
  panel=$('chat');log=$('chatLog');input=$('chatText')
  bubble=document.createElement('div')
  bubble.className='chatBubble'
  bubble.setAttribute('role','status')
  seat.append(bubble)
  panel.onclose=detach
  panel.onclick=e=>{if(e.target===panel&&e.clientY<panel.getBoundingClientRect().top)close()}
  $('chatClose').onclick=close
  $('chatMute').checked=muted
  $('chatMute').onchange=e=>{
   muted=e.target.checked
   try{sessionStorage.setItem(key,muted?'1':'0')}catch{}
   refresh()
  }
  for(const text of phrases){
   const button=document.createElement('button')
   button.textContent=text
   button.onclick=()=>send(text,false)
   $('phrases').append(button)
  }
  $('chatForm').onsubmit=e=>{e.preventDefault();send(input.value,true)}
  input.oninput=()=>$('chatError').textContent=''
 }
 return {mount,badge,open,close,receive,error,restore(list){
  messages=list
  if(panel.open)refresh()
 }}
}

return {chatPanel,createChat}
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
 for(const [a,b] of [[-44,10],[44,10],[42,25],[43,36],[32,41],[-32,41],[-43,36],[-42,25]])c.lineTo(a,b)
 c.closePath();c.strokeStyle=shade;c.lineWidth=3;c.stroke()
 c.fillStyle=gradient(c.createLinearGradient(0,12,0,36),'#fffac6','#ffdc84','#efb355');c.fill()
 c.textBaseline='middle';c.font='bold 29px Arial,sans-serif';c.fillStyle='#2b1005'
 c.fillText(names[type],0,26,80)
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
 inscription(c,p,skin==='icons'&&labels,wood,labels,shade)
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

const movement=[
 '',
 'Đi ngang hoặc dọc một bước trong cung. Hai Tướng không được nhìn thẳng nhau.',
 'Đi chéo một bước trong cung.',
 'Đi chéo hai bước, không qua sông. Điểm giữa phải trống.',
 'Đi ngang hoặc dọc bao nhiêu bước cũng được nếu đường trống.',
 'Đi thẳng như Xe. Khi ăn phải nhảy qua đúng một quân làm ngòi.',
 'Đi hình chữ L, một bước thẳng rồi một bước chéo ra xa. Bước thẳng không được bị chặn.',
 'Tiến một bước. Qua sông được đi ngang một bước, không được lùi.'
]
function pieceHelp(board){
 const {c,host}=board
 if(!c.addEventListener)return
 const tip=document.createElement('div')
 tip.className='piece-help'
 tip.setAttribute('role','tooltip')
 host.append(tip)
 let timer,hideTimer,active=null,pressed=false
 function clear(){
  clearTimeout(timer);clearTimeout(hideTimer)
  active=null;tip.hidden=true
 }
 function arm(e,down){
  const i=board.hit(e),p=board.state?.b[i]
  if(!down&&active===i)return
  clear()
  if(!p)return
  active=i
  timer=setTimeout(()=>{
   if(board.state?.b[i]!==p)return
   board.held=down
   tip.textContent=names[Math.abs(p)]+' '+color(Math.sign(p))+' · '+movement[Math.abs(p)]
   tip.style.top=board.point(i)[1]<H/2?'auto':'3%'
   tip.style.bottom=board.point(i)[1]<H/2?'3%':'auto'
   tip.hidden=false
   if(down)hideTimer=setTimeout(clear,4000)
  },down?520:380)
 }
 clear()
 c.addEventListener('pointerdown',e=>{
  pressed=true;board.held=false
  arm(e,true)
 })
 c.addEventListener('pointermove',e=>{
  if(pressed){if(active!==board.hit(e))clear()}
  else if(e.pointerType==='mouse')arm(e,false)
 })
 c.addEventListener('pointerup',()=>{pressed=false;if(!board.held)clear()})
 c.addEventListener('pointercancel',()=>{pressed=false;clear()})
 c.addEventListener('pointerleave',()=>{if(!board.held)clear()})
 c.addEventListener('contextmenu',e=>e.preventDefault())
 return clear
}

let paperCache
class Board{
 constructor(host,opt,onTap,flip=false,rotate=false){
  host.innerHTML='<canvas tabindex="0" role="application" aria-label="Bàn cờ. Dùng phím mũi tên và Enter."></canvas><div class="water"></div><div class="marks" aria-hidden="true"></div><canvas class="fx"></canvas>'
  this.c=host.firstChild;this.fx=host.lastChild;this.opt=opt;this.flip=flip;this.rotate=rotate
  this.host=host
  this.marks=host.children[2]
  this.ctx=this.c.getContext('2d')
  this.hideHelp=pieceHelp(this)
  this.c.onclick=e=>{
   if(this.held){this.held=false;return}
   const i=this.hit(e)
   if(i!=null){this.cursor=null;onTap(i)}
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
 hit(e){
  const r=this.c.getBoundingClientRect()
  const col=Math.floor(((e.clientX-r.left)*W/r.width-20)/100)
  const row=Math.floor(((e.clientY-r.top)*H/r.height-20)/100)
  return col>=0&&col<9&&row>=0&&row<10?this.index(col+row*9):null
 }
 destroy(){
  this.hideHelp?.()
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
  const key=[width,theme,skin,labels,this.rotate].join('/')
  if(this.assets?.key===key)return
  if(paperCache?.width!==width||paperCache.theme!==theme){
   paperCache={width,theme,paper:surface(scale,theme==='jade')}
  }
  const pieces={}
  for(let p=-7;p<=7;p++)if(p)pieces[p]=sprite(116*scale,p,skin,labels,this.rotate)
  this.assets={key,pieces,selected:pieces,paper:paperCache.paper}
 }
 show(state,move){
  const level=reduced.matches?'off':this.opt.effects
  const changed=this.state?.b!==state.b
  if(changed)this.hideHelp?.()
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
 chat:'M8 18l-5 4V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3z M8 9h8M8 13h5',
 draw:'M4 9h16M4 15h16'
}
function icon(id,size=22){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.85"><path d="'+paths[id]+'"/></svg>'
}
const art=i=>'<i class="art" aria-hidden="true" style="--pos:'+i%3*50+'% '+Math.floor(i/3)*100+'%"></i>'

return {icon,art}
})();
modules["app.js"]=(()=>{
const {game,play,undo,legal,check,after,notation,moveNames,explain,names,color}=modules["rules.js"];
const {levels,values}=modules["engine.js"];
const {lessons,advice,puzzleReply}=modules["tutorial.js"];
const {floors,stars,migrate,goal,attempt,bossHint}=modules["tower.js"];
const {chapters,fromFen}=modules["techniques.js"];
const {connect}=modules["online.js"];
const {createChat,chatPanel}=modules["chat.js"];
const {Board,paintMiniatures}=modules["ui/board.js"];
const {icon,art}=modules["icons.js"];
const {unlock,sound,setVolume}=modules["audio.js"];

const $=id=>document.getElementById(id)
const app=$('app'),modal=$('modal')
let session,connection,back,noticeTimer
const hooks=window.__gameHooks={}
function load(key,fallback){
 try{return JSON.parse(localStorage.getItem('ky.'+key))??fallback}catch{return fallback}
}
function save(key,data){
 try{localStorage.setItem('ky.'+key,JSON.stringify(data))}catch{notice('Trình duyệt không cho lưu tiến độ.')}
}
const opt={sound:true,volume:90,vibrate:true,labels:true,moveLabels:true,language:'vi',theme:'wood',skin:'bloodstone',effects:matchMedia('(prefers-reduced-motion: reduce)').matches?'off':'full',...load('options',{})}
const lang=()=>opt.moveLabels?opt.language:'off'
const describe=(b,m)=>notation(b,m,lang())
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
 session?.surface?.onHeader?.()
}
function screen(title,html,go=home,cls=''){
 if(session?.surface)hooks.onGame?.(null)
 session?.chat?.close()
 session?.board?.destroy()
 window.clearInterval?.(session?.watch)
 session?.worker?.terminate();session=null
 modal.close()
 back=go;document.body.className=cls+' fx-'+opt.effects;header(title);app.innerHTML=html
 window.scrollTo(0,0)
}
const ui={screen,home,opt,notice,dialog,hooks,card:n=>floorInfo(n-1,false,true)}
function home(){
 connection?.close();connection=null
 const modes=[['learn','Luyện tập','Học từ đầu · '+progress.done+'/'+lessons.length+' bài'],['ai','Đấu với máy','5 cấp độ từ Tập sự đến Cao thủ'],['tower','Leo tháp','Tầng '+Math.min(floors.length,progress.stars.length+1)+'/'+floors.length+' · '+progress.stars.reduce((a,b)=>a+b,0)+' sao']]
 screen('',`<div class="logo"><h1>Cờ Tướng</h1><span class="seal" aria-hidden="true">象棋</span><div class="tag">Kỳ đạo giang hồ</div></div>
 <div class="menu">${modes.map(([id,title,sub],i)=>button(id,art(i)+`<span><strong>${title}</strong><small>${sub}</small></span>`+icon('next',24),'mode '+['green','red','blue'][i])).join('')}
 ${button('book','Sổ bí kíp · '+collected(),'book-link')}
 <div class="divider">Đối kháng</div>
 <div class="pvp">${[['local','Chơi cùng máy'],['invite','Mời bạn bè'],['queue','Tìm trận ngẫu nhiên']].map(([id,title],i)=>button(id,art(i+3)+title)).join('')}</div></div>`,null,'home')
}
const select=(key,items,current)=>`<select id="${key}">${items.map(([v,label])=>`<option value="${v}" ${v==current?'selected':''}>${label}</option>`).join('')}</select>`
const toggle=(key,label,value)=>`<label>${label}<input type="checkbox" id="${key}" ${value?'checked':''}></label>`
const skins=[['bloodstone','Ngọc Huyết & Hắc Thạch'],['wood','Gỗ cổ điển'],['icons','Biểu tượng']]
const miniature=p=>`<canvas data-piece="${p}" aria-hidden="true"></canvas>`
function updateDisplay(){
 if(session){
  paint()
  historyStrip(session.g)
  const history=app.querySelector?.('[data-action=history]')
  if(history)history.disabled=!opt.moveLabels
  if(session.feedback)session.feedback()
 }
 ui.onDisplay?.()
}
function displayOptions(){
 return {labels:$('labels').checked,moveLabels:$('moveLabels').checked??true,language:$('language').value||'vi'}
}
function settings(){
 dialog('Cài đặt',`<div class="piece-options">
 <label for="skin">Quân cờ</label>${select('skin',skins,opt.skin)}
 <div id="preview" aria-label="Xem trước quân cờ">${[1,-6,5,-1].map(miniature).join('')}</div>
 </div>
 <section class="piece-options"><h3>Hiển thị tên</h3>
 ${toggle('labels','Tên quân tiếng Việt trên quân cờ',opt.labels)}
 ${toggle('moveLabels','Tên nước cờ',opt.moveLabels)}
 <label>Ngôn ngữ ký hiệu ${select('language',[['vi','Tiếng Việt'],['zh','Chữ Hán'],['wxf','Quốc tế']],opt.language)}</label></section>
 <label>Bàn cờ ${select('theme',[['wood','Gỗ trầm'],['jade','Ngọc bích']],opt.theme)}</label>
 <label>Hiệu ứng ${select('effects',[['full','Đầy đủ'],['low','Nhẹ'],['off','Tối giản']],opt.effects)}</label>`+
 toggle('soundOn','Âm thanh',opt.sound)+
 `<label>Âm lượng <input type="range" id="volume" min="0" max="100" value="${Number(opt.volume)}"></label>`+
 toggle('vibrate','Rung',opt.vibrate),
 button('close','Hủy')+button('save','Lưu','primary'))
 const preview=()=>paintMiniatures($('preview'),$('skin').value,$('labels').checked??opt.labels)
 const previous={labels:opt.labels,moveLabels:opt.moveLabels,language:opt.language}
 modal.onclose=()=>{
  modal.onclose=null
  Object.assign(opt,previous)
  updateDisplay()
 }
 $('skin').onchange=preview
 for(const key of ['labels','moveLabels','language'])$(key).onchange=()=>{
  Object.assign(opt,displayOptions())
  preview()
  updateDisplay()
 }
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
const collected=()=> 'Đã thu thập '+progress.stars.length+'/'+floors.length
const starText=n=>'★'.repeat(n)+'☆'.repeat(3-n)
function tower(){
 const n=progress.stars.length
 screen('Leo tháp',`<div class="panel between"><div><h3>Tháp Thiên Vân</h3><small>${collected()}</small></div>${button('book','Sổ bí kíp')}</div>
 <div class="tower">${floors.map((f,i)=>{
  const heading=f.chapter!==floors[i-1]?.chapter?`<h3 class="chapter">${chapters.indexOf(f.chapter)+1} · ${f.chapter}</h3>`:''
  return button('floor-'+i,`<span class="number">${f.n}</span><span>${f.name}<br><small>${f.puzzles.length} thế cờ${f.boss?' · Boss ⚔ '+levels[f.level]:''}</small><br><span class="stars">${starText(progress.stars[i]||0)}</span></span>${icon(i>n?'lock':'next',18)}`,'row '+(i===Math.min(n,floors.length-1)?'current':''),i>n?'disabled':'')+heading
 }).join('')}</div>`)
 document.querySelector('.current')?.scrollIntoView({block:'center'})
}
function book(){
 screen('Sổ bí kíp',`<div class="panel between"><h3>${collected()}</h3>${button('tower','Leo tháp')}</div>`+
 chapters.map((chapter,k)=>`<h3 class="chapter">${k+1} · ${chapter}</h3><div class="cards">${floors.filter(f=>f.chapter===chapter).map(f=>{
  const i=f.n-1,s=progress.stars[i]
  return button('card-'+i,`<small>Tầng ${f.n}</small><span class="crest">${s?f.chineseName:'象'}</span>
   <strong>${s?f.name:'Chưa mở'}</strong>${s?'<span class="stars">'+starText(s)+'</span>':icon('lock',18)}`,'scroll-card',s?'':'disabled')
 }).join('')}</div>`).join(''))
}
function floorInfo(i,review=false,reference=false){
 const f=floors[i]
 if(!f||!reference&&(i>progress.stars.length||review&&!progress.stars[i]))return
 dialog('Bí kíp · Tầng '+f.n,`<div class="manual"><small>${f.chapter}</small>
  <h2>${f.name}</h2><div lang="zh">${f.chineseName}</div>
  <p>${f.explanation}</p><strong>${f.keyIdea}</strong></div>
  <small>${f.puzzles.length} thế cờ${f.boss?' · Boss đấu máy '+levels[f.level]:''}. Giải đúng hết, không cần trợ giúp được 3 sao. Một lần được 2 sao, từ hai lần được 1 sao. Mỗi lần gợi ý hoặc hối cờ tính một lần.</small>`,
 button('close','Quay lại')+(reference?'':button((review?'review-':'climb-')+i,'Xem minh họa','primary')))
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
function climb(i,review=false){
 const floor=floors[i]
 if(!floor||i>progress.stars.length)return
 towerStep({floor,review,helps:0},-1)
}
function towerStep({floor,review,helps},j){
 const config={kind:'tower',floor,review,helps,j,level:floor.level}
 if(j===floor.puzzles.length)return start(config)
 const demo=j<0,data=demo?floor.demo:floor.puzzles[j]
 const step={...data,b:fromFen(data.fen),s:data.sideToMove,demo,puzzle:!demo,line:data.solution,
  idea:floor.keyIdea,text:demo?floor.keyIdea:goal(data)}
 start({...config,step})
}
function towerTools(a){
 const {floor,j,done,step,busy}=a
 const last=j===floor.puzzles.length-1
 const label=last?floor.boss?'Đấu Boss':'Nhận sao':j<0?'Giải thế':'Thế tiếp'
 $('tools').innerHTML='<div class="actions">'+button('repeat',j<0?'Xem lại':'Làm lại')+
  (step.demo?(done?'':button('pauseDemo',a.paused?'Xem tiếp':'Tạm dừng')):button('hint',a.focus?'Chỉ đích':'Gợi ý','',busy||done||a.hint?'disabled':''))+
  button('proceed',label,'primary',done?'':'disabled')+'</div>'
}
function pauseDemo(){
 const a=session
 if(!a?.step?.demo||!a.floor||a.done)return
 a.paused=!a.paused
 towerTools(a)
 if(!a.paused&&a.resume){
  const resume=a.resume
  a.resume=null
  resume()
 }
}
function towerDemo(){
 const a=session,{g,step}=a
 a.busy=true
 function schedule(fn,ms){
  later(()=>{
   if(a.paused)a.resume=fn
   else fn()
  },ms)
 }
 function preview(){
  const m=step.line[g.moves.length]
  a.hint=m
  const {b,s}=g
  feedback(()=>color(s)+(opt.moveLabels?' · '+describe(b,m):' đi quân')+(b[m.t]?' · ăn '+names[Math.abs(b[m.t])]:''))
  paint()
  schedule(()=>{
   play(g,m);a.hint=null
   a.done=g.moves.length===step.line.length
   render(g.moves.at(-1))
   if(a.done){
    a.busy=false
    const taken=g.moves.filter(q=>q.taken<0).map(q=>names[-q.taken])
    feedback(g.result?.why||'Đỏ đã ăn '+taken.join(' và ')+'. Đến lượt bạn tự giải.')
   }else{
    const targets=legal(g.b,1,m.t,true).map(q=>names[-g.b[q.t]])
    if(g.s===-1&&targets.length)feedback((check(g.b,-1)?'Chiếu! ':'')+'Đỏ đang nhắm vào '+targets.join(' và ')+'.')
    else if(check(g.b,-1))feedback('Tướng Đen đang bị chiếu. Hãy xem Đen đỡ thế nào.')
    schedule(preview,1150)
   }
  },1600)
 }
 preview()
}
function solveTower(m){
 const a=session,{step,g}=a
 const {rest,error}=attempt(g,m,step,step.line,lang())
 if(error){
  a.helps++;a.selected=null;paint()
  const original=lang()
  return feedback(()=>lang()===original?error:attempt(g,m,step,step.line,lang()).error)
 }
 play(g,m)
 a.hint=a.focus=a.selected=null
 a.done=!rest.length
 a.busy=!a.done
 render(g.moves.at(-1))
 if(a.done){
  feedback('Chính xác! '+(g.result?.why||a.floor.keyIdea))
  if(a.j===a.floor.puzzles.length-1&&!a.floor.boss)award(a)
  return
 }
 feedback('Đúng hướng! Xem Đen chống đỡ.')
 later(()=>{
  play(g,rest[0]);a.busy=false;step.line=rest.slice(1)
  render(g.moves.at(-1))
  feedback(()=>'Đen đi '+moveNames(g,lang()).at(-1)+'. Còn '+Math.ceil(step.line.length/2)+' nước Đỏ.')
 },900)
}
function award(a){
 const i=a.floor.n-1
 a.rating=stars(a.helps)
 progress.stars[i]=Math.max(progress.stars[i]||0,a.rating)
 persist()
}
function proceed(){
 const a=session
 if(!a?.done||!a.floor)return
 if(!a.rating)return towerStep(a,a.j+1)
 const n=a.floor.n
 dialog('Đã thu thập · '+a.floor.name,`<h2 class="stars">${starText(a.rating)}</h2>
  <p>${collected()} · ${a.helps} lần cần trợ giúp hoặc thử sai.</p>`,
 button('tower','Leo tháp')+button('book','Sổ bí kíp')+(n<floors.length?button('floor-'+n,'Tầng sau','primary'):''))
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
 const teaching=kind==='lesson'||!!(floor&&step),local=kind==='local',trial=kind==='trial'
 const title=teaching&&!floor?lessons[i].title:floor?'Tầng '+floor.n+' · '+floor.name:trial?'Trận thử':local?'Chơi cùng máy':online?'Phòng '+online.id:'Đấu với máy'
 const go=floor?config.review?book:tower:teaching||trial?learn:home
 const bottom=config.side||1
 const opponent=local?'Kỳ thủ 2':online?'Đối thủ':floor?'Boss · '+levels[config.level]:'Máy · '+levels[config.level]
 screen(title,`<div id="status" role="status"></div>
 ${teaching||trial?`<div class="guide"><span class="sage" aria-hidden="true"></span><div><strong>Kỳ Lão</strong><p id="speech">${step?.text||'Một ván thật với máy Tập sự. Ta sẽ gợi ý cho bạn mỗi lượt. Hãy thử chơi trọn ván!'}</p></div></div>`:''}
 ${teaching?'':playerPanel(-bottom,opponent)}
 <div class="table"><div id="board"></div><div id="files" aria-label="Số cột"></div></div>
 ${teaching?'':playerPanel(bottom,local?'Kỳ thủ 1':'Bạn')}
 <div class="record"><div id="last" tabindex="0" aria-label="Lịch sử nước đi"></div>
 <div id="feedback" aria-live="polite"></div></div><div id="tools"></div><div id="extra"></div>`+(online?chatPanel:''),go,'play '+(teaching?'lesson':trial?'trial':'match'))
 const g=online?.g||game(step?.b||floor?.b,step?.s)
 const a=session={side:1,helps:0,undos:0,...config,teaching,trial,local,g,
  selected:null,done:false,busy:false,limit:config.level===4?1:config.level===3?2:Infinity}
 a.board=new Board($('board'),opt,tap,a.side===-1,config.rotate)
 if(['ai','local','online'].includes(kind)){
  a.surface={
   toolbar:$('top'),host:$('feedback').parentElement,
   canvas:a.board.c,point:i=>a.board.point(i),hit:e=>a.board.hit(e),
   get selected(){return a.selected},
   current:()=>({kind,mySide:local?a.g.s:a.side,g:structuredClone(a.g),
    remaining:a.online?.time?.[a.side>0?0:1]}),
   preview(move){
    if(session!==a)return
    a.overlay=move
    paint()
   }
  }
  hooks.onGame?.(a.surface)
 }
 if(online)a.chat.mount($('seat'+(-bottom)))
 if(!teaching&&!online){
  a.elapsed={1:0,'-1':0}
  a.watch=window.setInterval?.(()=>updateClocks(a),500)
 }
 render()
 if(floor&&step?.demo)towerDemo()
 else if(step?.demo)demonstrate()
 else if(!teaching&&!online)nextTurn()
}
function later(fn,ms){
 const a=session
 setTimeout(()=>{if(session===a)fn()},ms)
}
function feedback(msg){
 session.feedback=typeof msg==='function'?()=>$('feedback').textContent=msg():null
 if(session.feedback)session.feedback()
 else $('feedback').textContent=msg
}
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
 const focus=done?[]:session.focus||step?.focus||(step?.f!=null?[step.f,step.t]:[])
 board.show({...g,selected,focus,hint:session.overlay||hint,last:g.moves.at(-1)},move)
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
 const detail=floor?(teaching?(j<0?'Minh họa · '+Math.min(count+1,session.step.line.length)+'/'+session.step.line.length:'Thế '+(j+1)+'/'+floor.puzzles.length):'Boss · Thắng máy để qua tầng'):
  teaching?'Bước '+(j+1)+'/'+lessons[i].steps.length:online?.offline?'Đối thủ mất mạng · 60 giây':''
 $('status').textContent=[g.result?.why||((teaching?'Lượt '+turn:'')+(checked?' Chiếu!':'')),detail].filter(Boolean).join(' · ')
 if(!teaching)updateClocks(session)
 if(session.historyCount===count&&session.historyResult===g.result?.why)return
 const previous=session.historyCount
 session.historyCount=count;session.historyResult=g.result?.why
 if(session.surface){
  if(hooks.onMoveMade&&previous<count)for(const m of g.moves.slice(previous))hooks.onMoveMade({...m},Math.sign(m.p))
  hooks.onPositionChange?.(session.surface.current())
 }
 if(location.protocol!=='file:'&&(!teaching||floor)){
  const record={kind:floor?'Leo tháp · '+floor.n:online?'Trực tuyến':session.local?'Chơi cùng máy':'Đấu với máy',
   b:session.step?.b||floor?.b||undefined,s:session.step?.s||1,moves:g.moves.map(({f,t})=>({f,t}))}
  if(g.result||floor&&session.done){
   save('lastGame',record)
   save('currentGame',null)
  }else save('currentGame',record)
 }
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
 historyStrip(g)
}
function historyStrip(g){
 const strip=$('last')
 strip.hidden=!opt.moveLabels
 if(strip.hidden){strip.innerHTML='';return}
 const moves=moveNames(g,lang())
 strip.innerHTML=g.moves.map((m,k)=>`<span class="chip ${m.p>0?'red':''}"><b>${Math.floor(k/2)+1}.</b> ${moves[k]}${m.taken?' × '+names[Math.abs(m.taken)]:''}</span>`).join('')||'<small>Chạm quân để xem nước đi</small>'
 strip.scrollLeft=strip.scrollWidth
}
function render(move){
 const a=session,{g,step,teaching,j,done,online}=a
 if(a.historyCount!==g.moves.length||g.result)a.overlay=null
 paint(move);status()
 if(a.floor&&step)return towerTools(a)
 if(teaching){
  $('tools').innerHTML=`<div class="actions">${button('prev','Trước','',j?'':'disabled')}${button('hint','Gợi ý')}${step.demo||step.puzzle?button('repeat','Làm lại'):''}${button('next',j===lessons[a.i].steps.length-1?'Hoàn tất':'Tiếp','primary',!done&&(step.f!=null||step.puzzle)?'disabled':'')}</div>`
 }else{
  const controls=online?tool('draw','Cầu hòa',!!g.result||!!online.offer)+tool('emoji','Cảm xúc')+
   button('chat',icon('chat',20)+'Chat<span id="unread"></span>','','aria-haspopup="dialog" aria-controls="chat"'):
   tool('undo','Hối cờ'+(a.limit<Infinity?' '+(a.limit-a.undos):''),!!step||!!g.result||!g.moves.length||a.undos>=a.limit||a.side===-1&&g.moves.length===1)+tool('hint','Gợi ý',!!g.result)
  $('tools').innerHTML=`<div class="tools">${controls}${tool('history','Biên bản',!opt.moveLabels)}${tool('resign','Xin thua',!!g.result)}${online?'':tool('new','Ván mới')}</div>`
  if(online){onlineOptions();a.chat.badge()}
  if(g.result)$('extra').innerHTML=`<div class="actions">${button('result','Xem kết quả','primary')}</div>`
 }
}
function tap(t){
 const a=session,{g,step,teaching,side,local}=a
 if(a.busy||a.done||g.result||!local&&!teaching&&g.s!==side)return
 if(step?.demo)return
 if(g.b[t]*g.s>0){
  a.selected=a.selected===t?null:t
  a.surface?.onSelect?.(a.selected)
  if(opt.sound)sound('tap')
  if(a.selected!=null&&!legal(g.b,g.s,t).length)feedback('Quân này chưa có nước đi an toàn. Hãy chọn quân khác.')
  else if(step?.f!=null&&a.selected!=null&&t!==step.f)feedback('Bài này cần dùng '+names[Math.abs(g.b[step.f])]+'. Hãy tìm vòng vàng.')
  else if(!a.trial)feedback('')
  paint();return
 }
 const f=a.selected
 if(f==null)return feedback('Chọn một quân '+color(g.s)+' trước, rồi chạm điểm đến.')
 if(!legal(g.b,g.s,f).some(m=>m.t===t)){
  if(a.floor&&step?.puzzle)a.helps++
  return feedback(explain(g.b,f,t))
 }
 const m={f,t}
 if(step?.puzzle)return a.floor?solveTower(m):tryPuzzle(m)
 if(teaching&&step.f!=null&&(f!==step.f||t!==step.t)){
  return feedback(()=>'Nước này hợp lệ nhưng chưa đạt mục tiêu. Hãy thử '+describe(g.b,step)+' để đến đúng điểm sáng.')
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
  return feedback(()=>!check(next,-1)?'Tướng Đen chưa bị chiếu. Hãy tìm nước tấn công trực tiếp.':!escape?'Thử lại.':'Đen có thể đáp '+describe(next,escape)+'. Hãy khóa hết đường thoát trong số nước yêu cầu.')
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
 const a=session,{g,teaching}=a
 if(!play(g,m))return
 a.worker?.terminate();a.worker=null
 a.selected=a.hint=null
 if(teaching)a.done=true
 feedback(teaching?()=>'Chính xác! '+(opt.moveLabels?moveNames(g,lang()).at(-1)+'. ':'')+(g.result?.why||'Bạn đã hoàn thành bước này.'):'')
 render(g.moves.at(-1))
 if(!teaching)nextTurn()
}
function resultDialog(){
 session.chat?.close()
 const {g,online,local,side,floor,trial,rating}=session
 const r=g.result
 const outcome=!r.win?'draw':local||r.win===side?'win':'loss'
 const title=`<span class="outcome ${outcome}">${!r.win?'VÁN HÒA':outcome==='win'?'CHIẾN THẮNG':'THẤT BẠI'}</span>${local&&r.win?'<small>Phe '+color(r.win)+' thắng</small>':''}`
 const replay=online?(online.again.includes(side)?button('close','Đã mời tái đấu'):button('again','Tái đấu','primary')):button('restart','Chơi lại','primary')
 const next=rating&&floor.n<floors.length?button('floor-'+floor.n,'Tầng sau','primary'):''
 dialog(title,`<p>${r.why} · ${g.moves.length} lượt đi</p>${rating?`<h2 class="stars">${'★'.repeat(rating)+'☆'.repeat(3-rating)}</h2><p>${floor.n===floors.length?'Bạn đã chinh phục đỉnh tháp!':'Đã mở tầng '+(floor.n+1)}</p>`:''}${trial&&r.why!=='Xin thua'?'<p>Đã hoàn thành khóa học. Hãy thử sức ở tháp Thiên Vân!</p>':''}
 ${online?.again.includes(-side)?'<p>Đối thủ mời bạn tái đấu.</p>':''}`,
 button('back','Quay lại')+button('close','Xem bàn')+replay+next)
}
function finish(){
 const a=session,{trial,g,floor}=a
 a.worker?.terminate();a.busy=false;a.hint=null
 if(floor&&g.result.win===1)award(a)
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
   feedback(()=>(a.trial?warning(g):'')+'Gợi ý · '+describe(g.b,m)+'.')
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
 if(a.floor&&step){
  if(a.busy||a.done||step.demo||a.hint)return
  const m=step.line[0]
  a.helps++
  if(!a.focus){
   a.focus=[m.f]
   feedback('Hãy dùng '+names[g.b[m.f]]+' được khoanh sáng. '+step.idea)
  }else{
   a.focus=null;a.hint=m
   feedback(()=>'Đi '+describe(g.b,m)+'.')
  }
  render();return
 }
 if(step){
  if(a.done||step.demo)return feedback('Có thể xem lại ví dụ hoặc chuyển sang bước tiếp theo.')
  if(step.puzzle||step.f!=null){
   a.helps++;a.hint=step.puzzle?step.line[0]:step;paint()
  }
  feedback(()=>advice(step,lang()));return
 }
 if(a.busy||g.result||teaching)return
 if(a.hint)return feedback(()=>'Gợi ý · '+describe(g.b,a.hint))
 if(a.worker)return
 a.helps++
 if(a.floor){
  const cue=bossHint(g.b,a.floor)
  if(cue){
   a.hint=cue.move;paint()
   const t=cue.technique
   feedback(()=>(t?t.name+' · '+t.keyIdea:'Chiếu bí')+'. '+describe(g.b,a.hint)+'.')
   return
  }
 }
 think(true)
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
 if(floor){
  if(session.step)return towerStep(session,j)
  return towerStep({...session,helps:session.helps+1},j)
 }
 if(kind==='lesson')return openLesson(i,j)
 start({kind,level,side,rotate,i})
}
function moveHistory(){
 const list=session.g.moves
 const moves=moveNames(session.g,lang())
 const lines=list.map((m,i)=>(i%2?'':'<span>'+(i/2+1)+'.</span>')+'<span>'+moves[i]+'</span>').join('')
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
 let disconnected=false,chat
 const msg=text=>{
  disconnected=true
  if($('net'))$('net').textContent=text
  else if(session?.online)feedback(text)
 }
 connection=connect(mode,id,{error:msg,status:msg,emoji:e=>notice('Đối thủ  '+e),
  chat:m=>chat?.receive(m),chatHistory:list=>chat?.restore(list),chatError:text=>chat?.error(text),state:o=>{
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
   chat??=createChat(connection,o.id)
   start({kind:'online',online:o,side:o.side,chat})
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
 home,learn,tower,book,proceed,pauseDemo,back:leave,leave:()=>{if(session?.online)connection.send('resign');back()},
 settings,sound:changeSound,close:()=>modal.close(),
 save:()=>{
  Object.assign(opt,{sound:$('soundOn').checked,volume:+$('volume').value,vibrate:$('vibrate').checked,
   ...displayOptions(),theme:$('theme').value,skin:$('skin').value,effects:$('effects').value})
  syncAudio()
  document.body.className=document.body.className.replace(/fx-\w+/,'fx-'+opt.effects)
  modal.onclose=null
  save('options',opt);modal.close();header(document.querySelector('#top h2')?.textContent||'')
  updateDisplay()
  if(session)paintMiniatures(app,opt.skin)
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
 chat:()=>session.chat.open(),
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
 else if(id==='card')floorInfo(i,true)
 else if(id==='climb'||id==='review')climb(i,id==='review')
 else if(id==='send'){connection.send('emoji',{value:btn.textContent});modal.close()}
 else actions[id]?.()
})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.open&&!$('chat')?.open)leave()})
const roomId=new URLSearchParams(location.search).get('room')
const resetTower=migrate(progress)
if(resetTower)persist()
home()
if(resetTower)notice('Tháp mới có 40 bí kíp. Đã lưu riêng sao cũ và bắt đầu từ tầng 1.')
if(roomId)network('join',roomId)

return {ui}
})();
})();