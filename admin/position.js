import {x,y,names,color,check,game,play} from '../public/js/rules.js'
import {fromFen} from '../public/js/techniques.js'
import {values} from '../public/js/engine.js'

export const cost=p=>values[Math.abs(p)]
export const units=n=>(n/100).toLocaleString('vi-VN',{maximumFractionDigits:2})
export const square=i=>'abcdefghi'[x(i)]+(9-y(i))
export const piece=(b,i)=>names[Math.abs(b[i])]+' '+color(Math.sign(b[i]))+' ('+square(i)+')'

export function parseFen(input){
 try{
  if(input.length>256)throw Error()
  const [rows,side='w',...rest]=input.trim().split(/\s+/)
  if(!/^[wrb]$/.test(side)||rest.length&& !/^- - \d+ [1-9]\d*$/.test(rest.join(' ')))throw Error()
  const b=fromFen(rows.replace(/[BNbn]/g,c=>({B:'E',N:'H',b:'e',n:'h'})[c]))
  return {b,s:side==='b'?-1:1}
 }catch{throw Error('FEN không hợp lệ. Cần 10 hàng, mỗi hàng 9 điểm, bên đi là w hoặc b.')}
}
export function fen({b,s}){
 const rows=[]
 for(let i=0;i<90;i+=9){
  rows.push(b.slice(i,i+9).map(p=>(p>0?' KAERCHP':' kaerchp')[Math.abs(p)]).join('').replace(/ +/g,m=>m.length))
 }
 return rows.join('/')+(s===1?' w':' b')+' - - 0 1'
}

export function validate(b,s){
 if(!Array.isArray(b)||b.length!==90||!b.every(p=>Number.isInteger(p)&&Math.abs(p)<=7)||![1,-1].includes(s))
  return ['Dữ liệu bàn cờ không hợp lệ.']
 const errors=[]
 for(const side of [1,-1]){
  const counts=Array(8).fill(0),files=new Set()
  b.forEach((p,i)=>{
   const q=p*side
   if(q<=0)return
   counts[q]++
   const j=side===1?89-i:i
   if(q===1&&(x(j)<3||x(j)>5||y(j)>2)||
      q===2&&![3,5,13,21,23].includes(j)||
      q===3&&![2,6,18,22,26,38,42].includes(j)||
      q===7&&y(j)<5&&(y(j)<3||x(j)%2||files.has(x(j))))
    errors.push(piece(b,i)+' không thể ở điểm này.')
   if(q===7&&y(j)<5)files.add(x(j))
  })
  if(counts[1]!==1)errors.push(color(side)+' cần đúng một Tướng.')
  for(let p=2;p<=7;p++)if(counts[p]>(p===7?5:2))
   errors.push(color(side)+' có quá nhiều '+names[p]+'.')
 }
 if(errors.length)return errors
 const a=b.indexOf(-1),k=b.indexOf(1)
 if(x(a)===x(k)&&!b.some((p,i)=>p&&i>a&&i<k&&x(i)===x(k)))errors.push('Hai Tướng đang đối mặt.')
 else if(check(b,-s))errors.push('Chưa đến lượt '+color(-s)+' nhưng Tướng '+color(-s)+' đang bị chiếu.')
 return errors
}

export function replay({b,s,moves}){
 const g=game(b,s)
 if(validate(g.b,g.s).length||!Array.isArray(moves)||!moves.every(m=>play(g,m)))
  throw Error('Biên bản không hợp lệ.')
 return g
}

export function material(b,side){
 const counts=Array(8).fill(0)
 for(const p of b)if(p*side>0)counts[p*side]++
 const total=counts.reduce((v,n,i)=>i>1?v+n*values[i]:v,0)
 return {counts,total}
}

// Loss is measured at a common search depth in hundredths of a pawn.
export function grade(loss){
 return loss===0?'Nước hay':loss<=40?'Tốt':loss<=100?'Thiếu chính xác':loss<=250?'Sai lầm':'Sai lầm nghiêm trọng'
}
export function classify(loss){
 if(loss<=0)return 'Nước hay (!!)'
 if(loss<=15)return 'Chính xác'
 if(loss<=40)return 'Tốt'
 if(loss<=100)return 'Thiếu chính xác (?!)'
 if(loss<=250)return 'Sai lầm (?)'
 return 'Sai lầm nghiêm trọng (??)'
}
export function accuracy(rows,s){
 const side=rows.filter(r=>r.side===s)
 return side.length?Math.round(100*side.reduce((sum,r)=>sum+Math.exp(-r.loss/200),0)/side.length)+'%':'—'
}
