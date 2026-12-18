import {drawArrows} from './arrows.js'

function enabledHere(){
 try{return localStorage.getItem('ky.live.open')!=='0'}catch{return true}
}

// Keep the portrait inside the strip reserved alongside (or above) the board.
// Pointer capture lets a drag finish beyond it without intercepting board input.
function dock(avatar,rail,bubble,scroll){
 let drag,moved=false
 avatar.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  avatar.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,box:rail.getBoundingClientRect()}
  moved=false
 }
 avatar.onpointermove=e=>{
  if(!drag||!e.isPrimary)return
  if(!moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return
  moved=true
  const {left,top,width,height}=drag.box,size=avatar.offsetWidth
  const x=Math.max(0,Math.min(width-size,e.clientX-left-size/2))
  const y=Math.max(0,Math.min(height-size,e.clientY-top-size/2))
  avatar.style.left=x+'px'
  rail.style.setProperty('--dock-y',100*y/Math.max(1,height-size)+'%')
  rail.dataset.edge=x+size/2>width/2?'right':'left'
 }
 avatar.onpointerup=avatar.onpointercancel=avatar.onlostpointercapture=()=>{
  drag=null
  avatar.style.left=''
 }
 avatar.onclick=e=>{
  if(moved&&e.detail)return
  bubble.hidden=!bubble.hidden
  avatar.setAttribute('aria-expanded',String(!bubble.hidden))
  scroll()
 }
}

export function mount(surface,onLoadError,{card,openReview}={}){
 const {canvas,toolbar,point}=surface,board=canvas.parentElement
 let enabled=enabledHere(),position,worker,timer,flash,selection=null,recent,hidden
 let pending,recommended,choices=[],history=[],messages=[],gradedAt=-1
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

 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 940 1040')
 svg.setAttribute('class','live-arrows')
 svg.setAttribute('aria-hidden','true')
 svg.style.pointerEvents='none'
 const tag=document.createElement('span')
 tag.className='live-tag'
 tag.hidden=true
 board.append(svg,tag)
 const rail=document.createElement('aside')
 rail.id='live'
 rail.innerHTML=`<button class="live-avatar" aria-label="Thu gọn hoặc mở lời khuyên" aria-controls="live-chat" aria-expanded="true"></button>
  <div id="live-chat">
   <div class="live-heading"><strong>Thầy kèm</strong><span role="status"></span></div>
   <p class="live-warning" role="alert"></p>
   <div class="live-log" tabindex="0" aria-label="Lời khuyên gần đây">
    <div class="live-history"></div>
    <div class="live-current" aria-live="polite"></div>
    <div class="live-opening"></div>
    <div class="live-cases"></div>
    <div class="live-cards"></div>
    <label class="live-setting">Mức giải thích: <select aria-label="Mức giải thích"><option value="full">Chi tiết</option><option value="short">Ngắn</option></select></label>
   </div>
  </div>`
 board.parentElement.before(rail)
 const find=q=>rail.querySelector(q),avatar=find('.live-avatar')
 const status=find('[role=status]'),warning=find('.live-warning'),log=find('.live-log')
 const past=find('.live-history'),current=find('.live-current'),cases=find('.live-cases')
 const level=find('select'),links=find('.live-cards'),opening=find('.live-opening')
 try{level.value=localStorage.getItem('ky.live.detail')==='short'?'short':'full'}catch{}
 level.onchange=()=>{
  try{localStorage.setItem('ky.live.detail',level.value)}catch{}
  const i=selection
  selection=null
  suggest(choices)
  if(i!=null)cases.children[i].onclick()
 }
 function scroll(){
  // Keep the best move in view, even when the three replies need scrolling.
  const overflow=log.scrollHeight-log.clientHeight
  const start=past.offsetHeight+(past.offsetHeight?4:0)
  log.scrollTop=overflow<=start+12?start:Math.min(overflow,start+(choices.length?current.offsetHeight:0))
 }
 dock(avatar,rail,find('#live-chat'),scroll)
 const resize=new ResizeObserver(scroll)
 resize.observe(log)

 function draw(){
  tag.hidden=hidden||!recent||selection!=null
  if(hidden)svg.replaceChildren()
  else drawArrows(svg,point,choices,selection,recent)
 }
 function hide(){
  hidden=true
  if(selection!=null)cases.children[selection].setAttribute('aria-pressed','false')
  selection=null
  links.replaceChildren()
  if(pending)suggest(pending)
  draw()
 }
 function press(e){
  if(!enabled||!position||!e.isPrimary)return
  const {g,mySide}=position
  if(g.s===mySide&&g.b[surface.hit(e)]*mySide>0)hide()
 }
 canvas.addEventListener('pointerdown',press,{passive:true})
 surface.onSelect=hide
 function stop(){
  clearTimeout(timer)
  worker?.terminate()
  worker=null
  status.className=''
 }
 function message(parent,text,cls){
  const p=document.createElement('p')
  p.className=cls
  p.textContent=text
  parent.append(p)
 }
 function suggest(next){
  pending=null
  choices=next
  links.replaceChildren()
  cases.replaceChildren()
  for(const [i,c] of choices.entries()){
   const btn=document.createElement('button')
   btn.setAttribute('aria-pressed','false')
   const name=document.createElement('strong'),extra=document.createElement('span'),detail=document.createElement('small')
   name.textContent='①②③'[i]+' '+c.name
   const lead=c.why.split(/, | · /)[0]
   extra.textContent=c.why.slice(lead.length)+' ('+c.risk+')'
   if(level.value!=='short'&&c.sections){
    for(const [title,text] of c.sections){
     const section=document.createElement('span'),label=document.createElement('b')
     label.textContent=title+': '
     section.append(label,text)
     detail.append(section)
    }
   }else detail.textContent=c.continuation?'Tiếp theo · '+c.continuation:''
   btn.append(name,': '+lead,extra)
   if(c.warning||c.risk==='sai lầm'){
    const alert=document.createElement('b')
    alert.className='live-danger'
    alert.textContent=(c.risk==='sai lầm'?'Sai lầm · ':'Chú ý · ')+(c.warning||'Có nước tốt hơn.')
    btn.append(alert)
   }
   btn.append(detail)
   btn.onclick=()=>{
    if(surface.selected!=null)return
    // Freeze a tapped line so a later search depth cannot swap it mid-preview.
    selection=selection===i?null:i
    links.replaceChildren()
    if(selection==null&&pending)return suggest(pending)
    if(selection!=null)for(const {n,name} of c.cards||[]){
     const link=document.createElement('button')
     link.textContent='Sổ bí kíp · '+name
     link.onclick=()=>card?.(n)
     links.append(link)
    }
    hidden=false
    for(const [j,b] of [...cases.children].entries())b.setAttribute('aria-pressed',String(selection===j))
    draw()
    const r=btn.getBoundingClientRect(),box=log.getBoundingClientRect()
    if(r.bottom-r.top>box.bottom-box.top)log.scrollTop+=r.top-box.top
    else if(r.bottom>box.bottom)log.scrollTop+=r.bottom-box.bottom
    else if(r.top<box.top)log.scrollTop-=box.top-r.top
   }
   cases.append(btn)
  }
  draw()
 }
 function update(next){
  const {g,mySide,kind}=next,count=g.moves.length,last=g.moves.at(-1)
  const previous=position?.g.moves.length
  const advanced=previous==null||count>previous
  if(advanced&&previous!=null){
   if(choices.length)recommended=choices[0].line[0]
   history=history.concat(messages,warning.textContent,choices.map((c,i)=>'①②③'[i]+' '+c.name+' · '+c.why)).filter(Boolean).slice(-6)
  }else if(!advanced){
   recommended=null
   history=[]
   gradedAt=-1
  }
  position=next
  stop()
  clearTimeout(flash)
  pending=null;choices=[];messages=[];recent=null;selection=null
  hidden=!enabled||surface.selected!=null
  draw()
  rail.hidden=!enabled
  toggle.setAttribute('aria-pressed',String(enabled))
  if(!enabled)return
  const mine=g.s===mySide&&!g.result
  const title=g.result?.why||(kind==='local'?'Lượt '+(mySide===1?'Đỏ':'Đen'):mine?'Đến lượt bạn':'Lượt đối thủ')
  const gradeIndex=kind==='local'||g.s!==mySide?count:count-1
  past.replaceChildren()
  for(const text of history)message(past,text,'')
  cases.replaceChildren()
  current.replaceChildren()
  links.replaceChildren()
  opening.textContent=''
  warning.textContent=''
  status.textContent=mine?'Thầy đang suy nghĩ…':title
  status.className=mine?'live-thinking':''
  scroll()
  if(!mine&&!last&&!g.result)return
  function finish(){
   stop()
   status.textContent=mine&&!choices.length?'Chưa thể phân tích thế cờ.':title
  }
  function show(data){
   if(data.done)return finish()
   if(data.opponent){
    messages.push(data.opponent)
    message(current,data.opponent,'live-opponent')
    if(advanced&&mine){
     recent={move:last}
     tag.textContent=data.label
     draw()
     flash=setTimeout(()=>{recent=null;draw()},2000)
    }
   }
   if(data.rating){
    gradedAt=gradeIndex
    messages.push(data.rating)
    message(current,data.rating,'live-rating')
   }
   if(data.refutation){
    clearTimeout(flash)
    recent={move:data.refutation}
    tag.textContent='Nước đáp · '+data.rating.split(':')[0]
    draw()
    flash=setTimeout(()=>{recent=null;draw()},4200)
   }
   if(data.summary){
    const {title,lines,lesson,index}=data.summary
    current.replaceChildren()
    message(current,title,'live-rating')
    for(const line of lines)message(current,line,'')
    message(current,'Ghi nhớ · '+lesson,'')
    const btn=document.createElement('button')
    btn.textContent='Xem lại ván'
    btn.onclick=()=>openReview?.({record:data.record,rows:data.rows,index})
    current.append(btn)
   }
   if(data.warnings)warning.textContent=data.warnings.join(' ')
   if(data.cases)opening.textContent=data.opening?'Khai cuộc: '+data.opening:''
   if(data.cases&&mine){
    if(selection!=null||cases.matches(':active')){
     pending=data.cases
     const current=choices[selection]
     if(!current)return
     const match=pending.find(c=>c.name===current.name)
     if(match&&!match.warning&&match.risk!=='sai lầm')return
     selection=null
    }
    const first=!choices.length
    suggest(data.cases)
    if(!first)return
   }
   scroll()
  }
  try{
   const job=worker=new Worker('/admin/worker.js',{type:'module'})
   job.onmessage=({data})=>{if(worker===job)show(data)}
   job.onerror=()=>{
    if(worker!==job)return
    finish()
    onLoadError?.()
   }
   job.postMessage({task:'live',...position,recommended,graded:gradedAt===gradeIndex})
   if(!g.result)timer=setTimeout(finish,kind==='online'?4200:5300)
  }catch{finish()}
 }
 toggle.onclick=()=>{
  enabled=!enabled
  try{localStorage.setItem('ky.live.open',enabled?'1':'0')}catch{}
  update(position)
 }
 function destroy(){
  stop()
  clearTimeout(flash)
  canvas.removeEventListener('pointerdown',press)
  resize.disconnect()
  surface.onHeader=surface.onSelect=null
  for(const el of [toggle,rail,svg,tag,css])el.remove()
 }
 return {update,destroy}
}
