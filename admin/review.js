import {accuracy,units,replay} from './position.js'
import {feedbackFor} from './search.js'
import {notation,color} from '../public/js/rules.js'

export function gameReview(host,jump,language){
 host.innerHTML=`<section class="panel stack">
  <h3>Duyệt lại ván</h3>
  <small id="source"></small><button class="primary">Phân tích từng nước</button>
  <progress hidden></progress><small role="status"></small>
  <div id="graph"></div><div id="alternative"></div>
  <div id="scores"></div>
 </section>`
 const find=s=>host.querySelector(s)
 const run=find('button'),progress=find('progress'),status=find('[role=status]')
 const graph=find('#graph'),alt=find('#alternative'),list=find('#scores')
 let worker,record,index,rows
 function stop(){
  worker?.terminate()
  worker=null
  run.textContent='Phân tích từng nước'
 }
 function reset(data){
  stop()
  record=data
  rows=[]
  index=-1
  find('#source').textContent=record?record.kind+' · '+record.moves.length+' lượt đi':'Chọn “Mở thế” để tải ván đang chơi hoặc ván gần nhất.'
  run.disabled=!record?.moves.length
  progress.hidden=true
  for(const node of [status,graph,alt,list])node.replaceChildren()
 }
 function paint(){
  const scores=[rows[0].before,...rows.map(r=>r.score)]
  const x=i=>i*320/rows.length,y=v=>50-45*Math.tanh(v/600)
  const path=scores.map((v,i)=>x(i)+','+y(v)).join(' ')
  graph.innerHTML=`<small>Đỏ ưu thế ↑ · Đen ưu thế ↓</small>
   <svg viewBox="0 0 320 100" role="img" aria-label="Diễn biến lợi thế theo lượt">
    <rect width="320" height="50" fill="#832f2e66"/>
    <path d="M0 50H320" stroke="#fff6" stroke-dasharray="3 4"/>
    <polyline points="${path}" fill="none" stroke="#f6d492" stroke-width="2"/>
    ${index>=0?`<circle cx="${x(index+1)}" cy="${y(scores[index+1])}" r="4" fill="white"/>`:''}
   </svg>`
  status.textContent=rows.length+'/'+record.moves.length+' · Độ chính xác · Đỏ '+accuracy(rows,1)+' · Đen '+accuracy(rows,-1)
 }
 function select(i,redraw=false){
  index=i
  const r=rows[i]
  const at=n=>replay({...record,moves:record.moves.slice(0,n)})
  if(!redraw)jump(at(i+1))
  const {move,why}=feedbackFor(r,language())
  for(const btn of list.children)btn.setAttribute('aria-pressed',btn===list.children[i])
  alt.textContent=(i+1)+'. '+(move?move+' · ':'')+r.grade+' · '+(r.loss>49000?'Thay đổi kết quả bắt buộc.':'Mất '+units(r.loss)+' tốt.')+' '+(r.better?'Gợi ý khác · ':'')+why
  if(r.better){
   const button=document.createElement('button')
   button.textContent='Thử nước gợi ý'
   button.onclick=()=>jump(at(i),r.better)
   alt.append(button)
  }
  paint()
  if(!redraw)alt.scrollIntoView({block:'nearest'})
 }
 function label(i){
  const r=rows[i],lang=language()
  return (i+1)+'. '+color(r.side)+' · '+(lang==='off'?'':notation(r.b,r.played,lang)+' · ')+r.grade
 }
 function redraw(){
  rows.forEach((r,i)=>list.children[i].textContent=label(i))
  if(index>=0)select(index,true)
 }
 graph.onclick=e=>{
  if(!rows.length)return
  const rect=graph.getBoundingClientRect()
  select(Math.max(0,Math.min(rows.length-1,Math.round((e.clientX-rect.left)*rows.length/rect.width)-1)))
 }
 run.onclick=()=>{
  if(worker){stop();status.textContent+=' · Đã dừng';return}
  reset(record)
  worker=new Worker('/admin/worker.js',{type:'module'})
  progress.hidden=false
  progress.max=record.moves.length
  progress.value=0
  run.textContent='Dừng phân tích'
  worker.onerror=()=>{stop();status.textContent='Không thể duyệt ván. Hãy kiểm tra phiên đăng nhập.'}
  worker.onmessage=({data:r})=>{
   append(r)
   paint()
   if(rows.length===record.moves.length)stop()
  }
  worker.postMessage({task:'review',record})
 }
 function append(r){
  const i=rows.push(r)-1,btn=document.createElement('button')
  btn.textContent=label(i)
  btn.onclick=()=>select(i)
  list.append(btn)
  progress.value=rows.length
 }
 function open({record,rows,index}){
  reset(record)
  rows.forEach(append)
  if(rows[index])select(index)
 }
 reset(null)
 return {reset,stop,redraw,open}
}
