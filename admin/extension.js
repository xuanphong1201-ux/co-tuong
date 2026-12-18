const read=key=>localStorage.getItem('ky.live.'+key)==='1'
function save(key,on){
 try{localStorage.setItem('ky.live.'+key,on?'1':'0')}catch{}
}

export function mount(surface,onLoadError){
 const {host,toolbar,preview}=surface
 let enabled=read('open'),position,worker,timer,selected
 const css=document.createElement('link')
 css.rel='stylesheet'
 css.href='/admin/live.css'
 document.head.append(css)
 const toggle=document.createElement('button')
 toggle.className='round live-toggle'
 toggle.title='Thầy kèm'
 toggle.setAttribute('aria-label',toggle.title)
 toggle.setAttribute('aria-controls','live')
 toggle.textContent='✦'
 surface.onHeader=()=>toolbar.append(toggle)
 surface.onHeader()
 const panel=document.createElement('details')
 panel.id='live'
 panel.open=!read('compact')
 panel.innerHTML=`<summary>Thầy kèm <span></span></summary>
  <div class="live-body">
   <label><input type="checkbox">Ẩn gợi ý đến khi bấm</label>
   <div role="status"></div>
   <button class="live-reveal">Xem gợi ý</button>
   <div class="live-cases"></div>
  </div>`
 host.prepend(panel)
 const find=q=>panel.querySelector(q)
 const title=find('span'),hidden=find('input'),info=find('[role=status]')
 const reveal=find('.live-reveal'),cases=find('.live-cases'),body=find('.live-body')
 hidden.checked=read('hide')
 function clearPreview(){
  if(!selected)return
  selected.setAttribute('aria-pressed','false')
  selected=null
  preview(null)
 }
 panel.ontoggle=()=>{
  save('compact',!panel.open)
  if(!panel.open)clearPreview()
 }
 function conceal(){
  clearPreview()
  cases.hidden=hidden.checked
  reveal.hidden=!hidden.checked||!cases.childElementCount
 }
 hidden.onchange=()=>{save('hide',hidden.checked);conceal()}
 reveal.onclick=()=>{reveal.hidden=true;cases.hidden=false;cases.firstChild?.focus({preventScroll:true})}
 function stop(){
  clearTimeout(timer)
  worker?.terminate()
  worker=null
 }
 function show({rating,opponent,warnings,cases:choices}){
  if(rating){
   title.textContent+=' · '+rating.label
   const row=document.createElement('details')
   row.open=!choices
   const label=position.kind==='local'?'Nước vừa đi':'Nước của bạn'
   row.innerHTML='<summary>'+rating.label+' · '+label+'</summary>'+rating.detail
   info.append(row)
  }
  if(opponent){
   const p=document.createElement('p')
   p.textContent=opponent
   info.append(p)
  }
  if(warnings.length){
   const p=document.createElement('p')
   p.className='live-warning'
   p.textContent=warnings.join(' ')
   info.append(p)
  }
  for(const [i,c] of (choices||[]).entries()){
   const button=document.createElement('button')
   button.setAttribute('aria-pressed','false')
   button.innerHTML=`<strong>Trường hợp ${i+1}</strong> · ${c.evaluation} · ${c.risk}<br>${c.why}<small>${c.continuation}</small>`
   button.onclick=()=>{
    const same=selected===button
    clearPreview()
    if(same)return
    selected=button
    button.setAttribute('aria-pressed','true')
    preview(c.move)
    body.scrollTop+=button.getBoundingClientRect().top-body.getBoundingClientRect().top
   }
   cases.append(button)
  }
  conceal()
 }
 function update(next){
  position=next
  stop()
  clearPreview()
  cases.replaceChildren()
  info.replaceChildren()
  reveal.hidden=true
  panel.hidden=!enabled
  toggle.setAttribute('aria-expanded',String(enabled))
  if(!enabled)return
  const {g,mySide,kind}=position
  const mine=g.s===mySide&&!g.result
  title.textContent=g.result?.why||(kind==='local'?'Lượt '+(g.s===1?'Đỏ':'Đen'):mine?'Đến lượt bạn':'Lượt đối thủ')
  body.scrollTop=0
  info.textContent='Đang xem thế cờ…'
  function fail(){
   stop()
   info.textContent='Chưa thể phân tích thế cờ.'
  }
  try{
   const job=worker=new Worker('/admin/worker.js',{type:'module'})
   job.onmessage=({data})=>{
    if(worker!==job)return
    stop()
    info.replaceChildren()
    show(data)
   }
   job.onerror=()=>{
    if(worker!==job)return
    fail()
    onLoadError?.()
   }
   job.postMessage({task:'live',...position})
   timer=setTimeout(fail,2200)
  }catch{fail()}
 }
 toggle.onclick=()=>{
  enabled=!enabled
  save('open',enabled)
  update(position)
 }
 function destroy(){
  stop()
  clearPreview()
  surface.onHeader=null
  toggle.remove()
  panel.remove()
  css.remove()
 }
 return {update,destroy}
}
