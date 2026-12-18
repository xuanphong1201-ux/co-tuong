import {fen,parseFen,validate} from './position.js'

function read(){
 try{return normalize(JSON.parse(localStorage.getItem('ky.positions')||'[]'))}
 catch{return []}
}
function normalize(items){
 if(!Array.isArray(items))throw Error()
 return items.map(({name,notes,fen:value})=>{
  if(typeof name!=='string'||!name.trim()||name.length>80||typeof notes!=='string'||notes.length>2000)throw Error()
  const position=parseFen(value)
  if(validate(position.b,position.s).length)throw Error()
  return {name,notes,fen:fen(position)}
 })
}
export function library(host,current,load,notice){
 host.innerHTML=`<section class="panel stack">
  <h3>Thế cờ đã lưu</h3>
  <input type="text" aria-label="Tên thế cờ" placeholder="Tên thế cờ" maxlength="80">
  <textarea rows="2" aria-label="Ghi chú" placeholder="Ghi chú" maxlength="2000"></textarea>
  <div class="bar"><button class="primary">Lưu thế</button><button>Xuất JSON</button><button>Nhập JSON</button></div>
  <input type="file" accept=".json,application/json" hidden>
  <div class="saves stack"></div>
 </section>
 <section class="panel stack"><h3>Kiểm tra câu đố</h3>
  <button id="verify">Kiểm tra toàn tháp</button>
  <progress hidden></progress><small role="status"></small><div class="failures"></div>
 </section>`
 const [save,download,upload,verify]=host.querySelectorAll('button')
 const [name,notes,file]=host.querySelectorAll('input,textarea')
 const list=host.querySelector('.saves')
 let items=read(),worker
 function draw(){
  list.replaceChildren()
  for(const item of items){
   const btn=document.createElement('button'),detail=document.createElement('small')
   btn.textContent=item.name
   detail.textContent=item.notes
   btn.append(detail)
   btn.onclick=()=>{
    load(parseFen(item.fen))
    name.value=item.name
    notes.value=item.notes
   }
   list.append(btn)
  }
  if(!items.length)list.textContent='Chưa có thế cờ nào.'
 }
 function persist(data){
  try{
   const next=normalize(data)
   localStorage.setItem('ky.positions',JSON.stringify(next))
   items=next
   draw()
   notice('Đã lưu '+items.length+' thế cờ.')
  }catch{notice('Không lưu được. Hãy kiểm tra dữ liệu và dung lượng trình duyệt.')}
 }
 save.onclick=()=>{
  const g=current()
  if(!name.value.trim())return notice('Hãy nhập tên thế cờ.')
  if(validate(g.b,g.s).length)return notice('Hãy sửa thế cờ trước khi lưu.')
  persist([{name:name.value.trim(),notes:notes.value,fen:fen(g)},...items])
 }
 download.onclick=()=>{
  const a=document.createElement('a')
  a.download='the-co.json'
  a.href=URL.createObjectURL(new Blob([JSON.stringify(items,null,2)],{type:'application/json'}))
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 upload.onclick=()=>file.click()
 file.onchange=async()=>{
  const data=file.files[0]
  if(!data)return
  try{
   if(data.size>5e6)throw Error()
   const incoming=normalize(JSON.parse(await data.text()))
   persist([...incoming,...items])
  }catch{notice('Tệp JSON quá lớn hoặc chứa thế cờ không hợp lệ.')}
  file.value=''
 }
 draw()
 const progress=host.querySelector('progress'),status=host.querySelector('[role=status]'),failures=host.querySelector('.failures')
 function stop(){
  worker?.terminate()
  worker=null
  verify.textContent='Kiểm tra toàn tháp'
 }
 verify.onclick=()=>{
  if(worker){stop();status.textContent='Đã dừng kiểm tra.';return}
  worker=new Worker('/admin/worker.js',{type:'module'})
  verify.textContent='Dừng kiểm tra'
  failures.replaceChildren()
  progress.hidden=false
  progress.value=0
  status.textContent='Đang kiểm tra…'
  worker.onerror=()=>{stop();status.textContent='Không thể kiểm tra. Hãy đăng nhập lại.'}
  worker.onmessage=({data:{index,total,error,label}})=>{
   progress.max=total
   progress.value=index+1
   if(error){
    const p=document.createElement('p')
    p.textContent=label+' · '+error
    failures.append(p)
   }
   status.textContent='Đã kiểm tra '+(index+1)+'/'+total+' · '+failures.childElementCount+' lỗi.'
   if(index+1===total)stop()
  }
  worker.postMessage({task:'verify'})
 }
 return stop
}
