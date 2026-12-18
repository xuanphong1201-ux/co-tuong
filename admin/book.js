import {after,initial,key,legal} from '../public/js/rules.js'

// File pairs in board order, starting from the standard position. Mirror each
// line so the same replies work against either central cannon.
const lines=[
 ['Pháo đầu đối Bình phong Mã','77-47 10-22 19-27 70-62 09-19 00-10 66-65 23-24'],
 ['Pháo đầu đối Bình phong Mã','77-47 10-22 79-67 70-62 89-79 80-70 26-25 63-64'],
 ['Pháo đầu đối Bình phong Mã','77-47 70-62 19-27 10-22 09-19 00-10 66-65 23-24'],
 ['Pháo đầu đối Thuận pháo','77-47 72-42 79-67 70-62 89-79 80-70 19-27 10-22'],
 ['Phi tượng','29-47 72-42 19-27 70-62 09-19 80-70 79-67 10-22'],
 ['Tiên nhân chỉ lộ','26-25 12-22 77-47 70-62 79-67 80-70 89-79 23-24'],
 ['Quá cung pháo','77-27 10-22 79-67 70-62 89-79 80-70 19-07 23-24'],
 ['Khởi Mã đối Pháo đầu','19-27 72-42 79-67 70-62 09-19 80-70 26-25 10-22'],
 ['Khởi Mã đối Pháo đầu','19-27 72-42 77-47 70-62 79-67 80-70 89-79 10-22']
]
const book=new Map()
for(const [name,line] of lines)for(const mirror of [false,true]){
 let b=initial(),s=1
 const index=([file,rank])=>(mirror?8-file:+file)+9*rank
 for(const [i,pair] of line.split(' ').entries()){
  const [f,t]=pair.split('-').map(index),id=key(b,s)
  if(!legal(b,s,f).some(m=>m.t===t))throw Error(name+' · '+pair)
  const entries=book.get(id)||[]
  if(!entries.some(e=>e.f===f&&e.t===t))entries.push({f,t,name:i===0?name.split(' đối ')[0]:name})
  book.set(id,entries)
  b=after(b,{f,t});s=-s
 }
}
export function opening({b,s,moves}){
 return moves.length<8?book.get(key(b,s))||[]:[]
}
