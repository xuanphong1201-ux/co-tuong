// Search-only board. Root moves and displayed continuations use the game rules.
// Inside the tree, pack f,t into one integer and make/unmake in place.
import {legal,x,y,crossed} from '../public/js/rules.js'
import {values} from '../public/js/engine.js'

const squares=Array.from({length:90},(_,i)=>i)
const at=(a,r)=>a<0||a>8||r<0||r>9?-1:r*9+a
const orth=[[0,1],[0,-1],[1,0],[-1,0]]
const rays=squares.map(f=>orth.map(([a,r])=>{
 const list=[]
 for(let n=1;;n++){
  const t=at(x(f)+a*n,y(f)+r*n)
  if(t<0)return list
  list.push(t)
 }
}))
const jumps=squares.map(()=>[]),legs=squares.map(()=>[])
const steps=Array.from({length:15},(_,i)=>squares.map(f=>{
 const p=i-7,s=Math.sign(p),moves=[]
 function add(a,r,block=90){
  const t=at(x(f)+a,y(f)+r)
  if(t<0)return
  if(Math.abs(p)<=2&&(x(t)<3||x(t)>5||(s>0?y(t)<7:y(t)>2)))return
  if(Math.abs(p)===3&&crossed(t,s))return
  moves.push(t,block)
 }
 for(const [a,r] of orth){
  if(p===s)add(a,r)
  if(p===7*s&&(r===-s||!r&&crossed(f,s)))add(a,r)
  for(const d of [-1,1]){
   const u=a+r*d,v=r+a*d
   if(a&&p===2*s)add(u,v)
   if(a&&p===3*s)add(2*u,2*v,f+u+9*v)
   if(p===6){
    const t=at(x(f)+u+a,y(f)+v+r),leg=f+a+9*r
    if(t>=0){jumps[f].push(t,leg);legs[t].push(f,leg)}
   }
  }
 }
 return Math.abs(p)===6?jumps[f]:moves
}))

function attacked(b,k,s){
 for(let d=0;d<4;d++){
  const ray=rays[k][d]
  let screen=false
  for(let j=0;j<ray.length;j++){
   const p=-s*b[ray[j]]
   if(!p)continue
   if(screen){if(p===5)return true;break}
   if(p===4||p===1&&d<2||p===7&&!j&&(d>=2||orth[d][1]===-s))return true
   screen=true
  }
 }
 const list=legs[k]
 for(let i=0;i<list.length;i+=2)if(b[list[i]]===-6*s&&!b[list[i+1]])return true
 return false
}

function generate(b,s,captures,out){
 let n=0
 for(let f=0;f<90;f++){
  const p=b[f]*s
  if(p<=0)continue
  if(p===4||p===5){
   for(let d=0;d<4;d++){
    const ray=rays[f][d]
    let screen=false
    for(let j=0;j<ray.length;j++){
     const t=ray[j],q=b[t]*s
     if(!q){if(!screen&&!captures)out[n++]=90*f+t;continue}
     if(p===5&&!screen){screen=true;continue}
     if(q< -1)out[n++]=90*f+t
     break
    }
   }
  }else{
   const list=steps[b[f]+7][f]
   for(let i=0;i<list.length;i+=2){
    const t=list[i],q=b[t]*s
    if((q< -1||!q&&!captures)&&!b[list[i+1]])out[n++]=90*f+t
   }
  }
 }
 return n
}
const unpack=m=>({f:Math.floor(m/90),t:m%90})
const pack=m=>90*m.f+m.t
export function treeMoves(board,s,captures=false){
 const b=Int8Array.from([...board,0]),out=[],k=b.indexOf(s)
 generate(b,s,captures,out)
 return out.map(unpack).filter(({f,t})=>{
  const victim=b[t]
  b[t]=b[f];b[f]=0
  const ok=!attacked(b,k===f?t:k,s)
  b[f]=b[t];b[t]=victim
  return ok
 })
}

// Positional terms are deliberately smaller than an exchange.
const pst=Array.from({length:15},(_,i)=>squares.map(f=>{
 const p=Math.abs(i-7),s=Math.sign(i-7),r=s===1?9-y(f):y(f),c=4-Math.abs(4-x(f))
 const bonus=[0,-12*r+6*c,c*3,c*2,5*c+(r?18:0)+2*Math.min(r,7),
  4*c+(r>=2&&r<=5?12:0),10*c+Math.min(9-r,r)*9+(r?0:-18),
  6*r+(r>=5?75+14*c:0)-(r===9?70:0)][p]
 return s*(values[p]+bonus)
}))
let seed=14231
function random(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed}
const zobrist=()=>pst.map((row,i)=>row.map(()=>i===7?0:random()))
const lo=zobrist(),hi=zobrist()
const id=(a,b,s)=>(a>>>0)*2097152+(b&1048575)*2+(s===1?1:0)
const MATE=50000,INF=60000
const storeScore=(score,ply)=>score>49000?score+ply:score< -49000?score-ply:score

export function coachTree(g,end){
 const b=Int8Array.from([...g.b,0]),s=g.s,kings=[b.indexOf(-1),0,b.indexOf(1)]
 const frames=Array.from({length:80},()=>({moves:new Uint16Array(256),rank:new Int32Array(256),a:0,b:0,line:[]}))
 const history=new Int32Array(16200),path=[],prior=[],tt=new Map(),timeout=Symbol()
 let nodes=0,base=0,h1=0,h2=0
 for(let i=0;i<90;i++){
  const p=b[i]+7
  base+=pst[p][i];h1^=lo[p][i];h2^=hi[p][i]
 }
 for(const key of g.keys.slice(-g.quiet-1,-1)){
  const [side,cells]=key.split(':')
  let a=0,d=0
  cells.split(',').forEach((v,i)=>{a^=lo[+v+7][i];d^=hi[+v+7][i]})
  prior.push(id(a,d,+side))
 }
 const roots=legal(g.b,s).map(pack).sort((a,d)=>values[Math.abs(b[d%90])]-values[Math.abs(b[a%90])])
 const killers=(frame,m)=>m===frame.a?90000:m===frame.b?85000:0
 function neg(s,depth,alpha,beta,ply,quiet,score,a,d,checked,extensions,qply,allowNull){
  if((++nodes&255)===0&&performance.now()>=end)throw timeout
  const frame=frames[ply],{moves,rank,line}=frame
  line.length=0
  const hash=id(a,d,s),original=alpha
  let seen=0
  for(let i=ply-2;i>=Math.max(0,ply-quiet);i-=2)if(path[i]===hash)seen++
  if(quiet>ply)for(const old of prior)if(old===hash)seen++
  if(seen>=2||quiet>=120)return legal(Array.from(b.subarray(0,90)),s).length?0:ply-MATE
  if(ply>=76)return score*s
  path[ply]=hash
  if(checked&&depth>=0&&extensions<3){depth++;extensions++}
  const q=depth<=0,entry=q?null:tt.get(hash)
  if(!seen&&entry&&entry.depth===depth&&entry.quiet===quiet){
   const v=storeScore(entry.score,-ply)
   if(!entry.bound||entry.bound===1&&v>=beta||entry.bound===-1&&v<=alpha){
    line.push(...entry.line)
    return v
   }
  }
  const stand=s*score
  if(allowNull&&!checked&&depth>=4&&beta===alpha+1&&stand>=beta&&Math.abs(beta)<48000){
   let heavy=0
   for(let i=0;i<90;i++)if(b[i]*s>=4&&b[i]*s<=6)heavy++
   if(heavy>=3){
    const v=-neg(-s,depth-3-Math.floor(depth/6),-beta,1-beta,ply+1,0,score,a,d,false,extensions,0,false)
    if(v>=beta)return beta
   }
  }
  const captures=q&&!checked&&qply>0
  let n=generate(b,s,captures,moves),best=q&&!checked?stand:-INF,found=0,move=0
  const offset=s>0?8100:0,k=kings[s+1]
  for(let i=0;i<n;i++){
   const m=moves[i],f=m/90|0,t=m%90
   rank[i]=m===entry?.move?1000000:b[t]?100000+values[Math.abs(b[t])]*12-values[Math.abs(b[f])]:
    killers(frame,m)+history[offset+m]+s*(pst[b[f]+7][t]-pst[b[f]+7][f])
  }
  for(let i=0;i<n;i++){
   let j=i
   for(let l=i+1;l<n;l++)if(rank[l]>rank[j])j=l
   const m=moves[j],f=m/90|0,t=m%90,p=b[f],v=b[t]
   moves[j]=moves[i];rank[j]=rank[i]
   b[t]=p;b[f]=0
   if(attacked(b,k===f?t:k,s)){b[f]=p;b[t]=v;continue}
   found++
   const gives=attacked(b,kings[1-s],-s)
   if(q&&!checked){
    alpha=Math.max(alpha,stand)
    if(alpha>=beta||!v&&!gives||qply>=10){
     b[f]=p;b[t]=v
     if(alpha>=beta||qply>=10)return stand
     continue
    }
   }
   if(k===f)kings[s+1]=t
   const next=score+pst[p+7][t]-pst[p+7][f]-pst[v+7][t]
   const u=a^lo[p+7][f]^lo[p+7][t]^lo[v+7][t],w=d^hi[p+7][f]^hi[p+7][t]^hi[v+7][t]
   const search=(depthLeft,high)=>-neg(-s,depthLeft,-high,-alpha,ply+1,v?0:quiet+1,next,u,w,gives,extensions,q?qply+1:0,true)
   const reduce=depth>=3&&found>4&&!v&&!checked&&!gives&&!killers(frame,m)?(found>12&&depth>=5?2:1):0
   let value=search(depth-1-reduce,found===1?beta:alpha+1)
   if(reduce&&value>alpha)value=search(depth-1,alpha+1)
   if(found>1&&value>alpha&&value<beta)value=search(depth-1,beta)
   kings[s+1]=k;b[f]=p;b[t]=v
   if(value>best){
    best=value;move=m
    line.length=0;line.push(m,...frames[ply+1].line)
   }
   alpha=Math.max(alpha,value)
   if(alpha>=beta){
    if(!v&&!q){
     if(frame.a!==m){frame.b=frame.a;frame.a=m}
     history[offset+m]=Math.min(70000,history[offset+m]+depth*depth)
    }
    break
   }
  }
  if(!found&&captures){
   // A quiet escape is enough to stand pat. No legal move loses in Xiangqi.
   n=generate(b,s,false,moves)
   for(let i=0;i<n;i++){
    const f=moves[i]/90|0,t=moves[i]%90,v=b[t]
    b[t]=b[f];b[f]=0
    const safe=!attacked(b,k===f?t:k,s)
    b[f]=b[t];b[t]=v
    if(safe)return stand
   }
  }
  if(!found)return ply-MATE
  if(!q&&!seen&&tt.size<180000&&(!entry||entry.depth<=depth)){
   tt.set(hash,{depth,quiet,score:storeScore(best,ply),move,line:line.slice(),bound:best<=original?-1:best>=beta?1:0})
  }
  return best
 }
 path[0]=id(h1,h2,s)
 function root(m,depth,alpha,beta){
  const f=m/90|0,t=m%90,p=b[f],v=b[t]
  b[t]=p;b[f]=0
  if(p===s)kings[1+s]=t
  const value=-neg(-s,depth-1,-beta,-alpha,1,v?0:g.quiet+1,base+pst[p+7][t]-pst[p+7][f]-pst[v+7][t],
   h1^lo[p+7][f]^lo[p+7][t]^lo[v+7][t],h2^hi[p+7][f]^hi[p+7][t]^hi[v+7][t],
   attacked(b,kings[1-s],-s),0,0,true)
  b[f]=p;b[t]=v
  if(p===s)kings[1+s]=f
  return {score:value,line:[unpack(m),...frames[1].line.map(unpack)]}
 }
 function exact(m,depth,guess){
  if(guess==null)return root(m,depth,-INF,INF)
  let range=40
  while(range<2048){
   const v=root(m,depth,guess-range,guess+range)
   if(Math.abs(v.score-guess)<range)return v
   range*=4
  }
  return root(m,depth,-INF,INF)
 }
 function main(depth,previous=[],preferred,required=false){
  const top=[]
  for(const m of roots){
   const threshold=top[2]?.score
   if(threshold!=null&&root(m,depth,threshold,threshold+1).score<=threshold)continue
   const v=exact(m,depth,previous.find(r=>pack(r.line[0])===m)?.score)
   top.push(v)
   top.sort((a,b)=>b.score-a.score)
   if(top.length>3)top.pop()
  }
  if(preferred&&!top.some(v=>pack(v.line[0])===pack(preferred))){
   const book=exact(pack(preferred),depth)
   if(required||book.score>=top[0].score-65)top[top.length-1]=book
  }
  roots.unshift(...top.map(v=>roots.splice(roots.indexOf(pack(v.line[0])),1)[0]))
  return top
 }
 return {main,verify:(v,depth)=>exact(pack(v.line[0]),depth,v.score),timeout,get nodes(){return nodes}}
}
