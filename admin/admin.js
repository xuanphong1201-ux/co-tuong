import {Board,paintMiniatures} from '../public/js/ui/board.js'
import {game,play,undo,names,color,result,check,moveNames} from '../public/js/rules.js'
import {techniques} from '../public/js/techniques.js'
import {parseFen,fen,material,validate,units,cost,replay} from './position.js'
import {gameReview} from './review.js'
import {library} from './library.js'
import {VariationTree,copyGame,same,navigation,caseCards,evaluation,compare} from './cases.js'
import {companion} from './companion.js'
import {purpose} from './tactics.js'

const sides=[1,-1],types=[1,2,3,4,5,6,7]
const palette=sides.map(s=>types.map(p=>`<button data-p="${s*p}" aria-label="${names[p]} ${color(s)}"><canvas data-piece="${s*p}"></canvas>${names[p]}</button>`).join('')).join('')
const tabs=['Phân tích','Xếp thế','Duyệt ván','Tiện ích','Đánh kèm AI']
function layout(){
 return `<div class="workspace">
 <div class="bar">
  <button id="open">Mở thế</button><button id="flip">Lật bàn</button><button id="undo">Lùi nước</button>
 </div>
 <div id="board"></div>
 <div class="bar reading"><strong id="turn"></strong><span id="advantage"></span></div>
 <div class="meter"><div></div></div>
 <div id="errors" role="alert"></div>
 <div id="walk"></div>
 </div>
 <div class="sidebar">
  <nav class="bar">${tabs.map(title=>'<button>'+title+'</button>').join('')}</nav>
  <div id="live">
   <section class="panel stack">
    <div class="bar"><h3 id="depth">Các biến</h3><button id="guide">Hướng dẫn</button></div>
    <div id="path"></div>
    <div class="bar"><button id="backNode">Quay lại</button><button id="compare">So sánh</button></div>
    <details><summary>Cây biến</summary><div id="branches"></div></details>
    <div id="lines" class="cases"></div>
   </section>
   <section class="panel stack"><h3>Hướng dẫn phân tích</h3>
    <h4>Cân bằng lực lượng</h4><div id="material"></div>
    <h4>Đe dọa</h4><div id="threats"></div>
    <h4>Nhận diện chiêu</h4><div id="cards"></div>
    <h4>Kế hoạch gợi ý</h4><div id="plans"></div>
   </section>
  </div>
  <section class="panel stack" id="editor" hidden>
   <div class="bar"><h3>Xếp thế</h3><select id="side" aria-label="Bên đi"><option value="1">Đỏ đi</option><option value="-1">Đen đi</option></select></div>
   <div id="palette">${palette}</div>
   <div class="bar"><button data-p="0">Tẩy</button><button id="clear">Bàn trống</button><button id="done" class="primary">Xong</button></div>
   <small>Chọn quân rồi chạm để đặt. Kéo quân trên bàn để di chuyển. Tọa độ a0 ở góc trái phía Đỏ.</small>
  </section>
  <div id="review" hidden></div>
  <div id="extras" hidden></div>
  <div id="partner" hidden></div>
  <div class="bar"><button id="export">Xuất FEN</button><button id="copy">Sao chép biên bản</button></div>
  <button id="logout">Đăng xuất quản trị</button>
 </div>`
}

function balance(b){
 const [red,black]=sides.map(s=>material(b,s)),diff=red.total-black.total
 return `<table><thead><tr><th>Quân</th><th>Giá trị</th><th>Đỏ</th><th>Đen</th></tr></thead>
 <tbody>${types.map(p=>`<tr><td>${names[p]}</td><td>${p===1?'—':units(cost(p))}</td><td>${red.counts[p]}</td><td>${black.counts[p]}</td></tr>`).join('')}
 <tr><th colspan="2">Tổng (tốt)</th><th>${units(red.total)}</th><th>${units(black.total)}</th></tr></tbody></table>
 <small>${diff?color(Math.sign(diff))+' hơn '+units(Math.abs(diff))+' tốt.':'Hai bên ngang quân.'} Không tính Tướng.</small>`
}
function arrows(board,top){
 return top.map(({line:[m]},i)=>{
  const [a,b]=board.point(m.f),[c,d]=board.point(m.t)
  const angle=Math.atan2(d-b,c-a)*180/Math.PI,length=Math.hypot(c-a,d-b)
  return `<g transform="translate(${a} ${b}) rotate(${angle})" opacity="${[1,.62,.44,.3,.2][i]}">
   <path d="M25 -7 H${length-46} v-13 L${length-10} 0 l-36 20 v-13 H25Z" fill="${i?'#ffe8aa':'#ffcf32'}" stroke="#583008" stroke-width="4"/></g>`
 }).reverse().join('')
}

export function mount({root,opt,dialog,card,notice,logout}){
 root.innerHTML=layout()
 const $=id=>root.querySelector('#'+id)
 const board=new Board($('board'),opt,tap)
 $('board').insertAdjacentHTML('beforeend','<svg id="arrows" viewBox="0 0 940 1040" aria-hidden="true"></svg>')
 const tabs=[...root.querySelectorAll('nav button')]
 const panes=['live','editor','review','extras','partner']
 let g=game(),mode=0,brush=1,selected=null,worker,top=[],steps=[],report,walk,drag
 const language=()=>opt.moveLabels?opt.language:'off'
 const partner=companion($('partner'),board,language,notice)
 let tree,analysisFlip=false
 const current=()=>mode===4?partner.game:g
 const review=gameReview($('review'),(next,m)=>{
  if(m)play(next,m)
  g=next
  change(m?0:2)
  if(matchMedia('(max-width:849px)').matches)$('board').scrollIntoView({block:'start'})
 },language)
 const stopVerifier=library($('extras'),current,p=>load(game(p.b,p.s)),notice)
 const stop=()=>{worker?.terminate();worker=null}
 function change(index){
  if(walk){
   for(const [i,m] of walk.line.slice(0,walk.i).entries())tree.branch(m,i?undefined:walk.rank)
   g=tree.current.g
  }
  if(mode===4){partner.pause();board.flip=analysisFlip}
  if(index===4)analysisFlip=board.flip
  mode=index
  $('open').disabled=mode===4
  panes.forEach((id,i)=>{
   tabs[i].setAttribute('aria-pressed',i===index)
   $(id).hidden=i!==index
  })
  $('board').classList.toggle('editing',mode===1)
  if(mode===1)paintMiniatures($('palette'),opt.skin,opt.labels)
  refresh()
 }
 tabs.forEach((btn,i)=>btn.onclick=()=>change(i))
 function load(next,record){
  walk=null
  g=next
  review.reset(record)
  change(validate(g.b,g.s).length?1:0)
  window.scrollTo(0,0)
 }
 function edit(b,s=g.s){
  g=game(b,s)
  refresh()
 }
 function paint(){
  if(mode===4)return partner.paint()
  board.show({...g,selected,last:g.moves.at(-1)})
  $('turn').textContent=color(g.s)+' đi'+(g.b.includes(g.s)&&check(g.b,g.s)?' · Chiếu':'')
  $('arrows').innerHTML=selected!=null?'':arrows(board,walk?(walk.line[walk.i]?[{line:[walk.line[walk.i]]}]:[]):top)
 }
 function tap(i){
  if(mode===4)return partner.tap(i)
  if(mode===1){
   const b=g.b.slice()
   b[i]=brush
   edit(b)
  }else if(!walk&&mode===0&&!g.result&&!validate(g.b,g.s).length){
   if(g.b[i]*g.s>0)selected=selected===i?null:i
   else if(selected!=null&&branch({f:selected,t:i}))return
   else selected=null
   paint()
  }
 }
 function renderCards(){
  const links=new Map()
  steps.forEach((step,i)=>step.cards.forEach(n=>{if(!links.has(n))links.set(n,'Bước '+(i+1))}))
  report?.cards.forEach(n=>{if(!links.has(n))links.set(n,'Đe dọa')})
  $('cards').innerHTML=[...links].map(([n,label])=>`<button data-card="${n}">${label} · ${techniques[n-1].name}<small>Sổ bí kíp · Tầng ${n}</small></button>`).join('')||'Chưa nhận ra chiêu trong biến chính.'
 }
 $('cards').onclick=e=>{
  const n=e.target.closest('button')?.dataset.card
  if(n)card(Number(n))
 }
 function analyse(){
  const task=worker=new Worker('/admin/worker.js',{type:'module'})
  task.onerror=()=>{if(task===worker)$('depth').textContent='Lỗi phân tích. Hãy đăng nhập lại.'}
  task.onmessage=({data})=>{
   if(task!==worker)return
   if(data.report){
    report=data.report
    const paragraphs=items=>items.map(t=>'<p>'+t+'</p>').join('')
    $('threats').innerHTML=paragraphs(report.lines)||'Chưa thấy đòn chiếu hoặc quân bị đe dọa trực tiếp.'
    $('plans').innerHTML=paragraphs(report.plans)
   }else{
    top=data.top
    steps=top[0].steps
    $('depth').textContent='Độ sâu '+data.depth
    $('guide').disabled=false
    $('advantage').textContent=evaluation(top[0],g.s)
    root.querySelector('.meter div').style.width=50+50*Math.tanh(top[0].score*g.s/600)+'%'
    $('lines').innerHTML=caseCards(g,top,language(),!!tree.current.parent)
    $('compare').disabled=top.length<2
    paint()
   }
   renderCards()
  }
  task.postMessage({task:'analyse',g,lang:language(),count:tree.current.parent?3:4})
 }
 function navigate(){
  g=tree.current.g
  refresh()
 }
 function branch(move){
  const rank=top.findIndex(v=>same(v.line[0],move))+1
  if(!tree.branch(move,rank))return false
  navigate()
  return true
 }
 function renderTree(){
  const {path,rows}=navigation(tree,language())
  $('path').innerHTML=path
  $('branches').innerHTML=rows
  $('backNode').disabled=!tree.current.parent
 }
 $('path').onclick=$('branches').onclick=e=>{
  const btn=e.target.closest('[data-node]')
  if(btn&&tree.go(+btn.dataset.node))navigate()
 }
 $('backNode').onclick=()=>{if(tree.back())navigate()}
 $('compare').onclick=()=>compare(dialog,g,top,language())
 function refresh(){
  stop()
  top=[];steps=[];report=null;walk=null;selected=null
  $('walk').replaceChildren()
  $('side').value=g.s
  const errors=validate(g.b,g.s)
  $('errors').textContent=errors.join(' ')
  $('done').disabled=!!errors.length
  $('undo').disabled=!g.moves.length||mode!==0
  $('compare').disabled=$('guide').disabled=true
  $('lines').replaceChildren()
  $('advantage').textContent=''
  root.querySelector('.meter div').style.width='50%'
  if(mode===4){
   $('arrows').replaceChildren()
   $('errors').textContent=''
   partner.resume()
   return
  }
  if(!errors.length)g.result=result(g)
  if(mode===0){
   if(tree?.current.g!==g){tree=new VariationTree(g);g=tree.current.g}
   renderTree()
  }
  paint()
  if(mode!==0)return
  $('material').innerHTML=balance(g.b)
  const text=errors.length?'Hãy sửa thế cờ.':g.result?.why||'Đang tính…'
  for(const id of ['depth','threats','plans','cards'])$(id).textContent=text
  if(!errors.length&&!g.result)analyse()
 }
 function startWalk(i){
  if(!top[i])return
  stop()
  walk={line:top[i].line,i:0,rank:i+1}
  g=copyGame(tree.current.g)
  selected=null
  $('guide').disabled=$('undo').disabled=true
  $('advantage').textContent=''
  root.querySelector('.meter div').style.width='50%'
  $('live').hidden=true
  moveStep(0)
  $('walk').scrollIntoView({block:'nearest'})
 }
 function moveStep(delta){
  if(delta===1&&play(g,walk.line[walk.i]))walk.i++
  if(delta===-1&&walk.i){undo(g);walk.i--}
  const {line,i}=walk
  const before=copyGame(g)
  if(i)undo(before)
  const why=purpose(before.b,line[Math.max(0,i-1)],language())
  $('walk').innerHTML=`<section class="panel stack">
   <label>Chọn biến <select id="walkCase">${top.map((v,k)=>'<option value="'+k+'">Trường hợp '+(k+1)+'</option>').join('')}</select></label>
   <strong>Hướng dẫn · ${i}/${line.length}</strong>
   <p>${why}</p>
   <div class="bar"><button id="previous" ${i?'':'disabled'}>Trước</button><button id="nextStep" ${i===line.length?'disabled':''}>Tiếp</button><button id="leaveLine">Phân tích tại đây</button></div>
   </section>`
  $('walkCase').value=walk.rank-1
  $('walkCase').onchange=e=>startWalk(+e.target.value)
  $('previous').onclick=()=>moveStep(-1)
  $('nextStep').onclick=()=>moveStep(1)
  $('leaveLine').onclick=()=>change(0)
  paint()
 }
 $('guide').onclick=()=>startWalk(0)
 $('lines').onclick=e=>{
  const button=e.target.closest('button')
  if(button)branch(top[button.dataset.line].line[0])
 }
 $('undo').onclick=()=>{
  if(tree.back())return navigate()
  g=copyGame(g);undo(g);refresh()
 }
 $('flip').onclick=()=>{board.flip=!board.flip;paint()}
 $('side').onchange=e=>edit(g.b,Number(e.target.value))
 $('clear').onclick=()=>edit(Array(90).fill(0))
 $('done').onclick=()=>change(0)
 $('logout').onclick=logout
 const brushes=[...$('editor').querySelectorAll('[data-p]')]
 for(const button of brushes)button.onclick=()=>{
  brush=Number(button.dataset.p)
  for(const btn of brushes)btn.setAttribute('aria-pressed',button===btn)
 }
 brushes[0].click()
 const hit=e=>board.hit(e)
 const click=board.c.onclick
 board.c.onclick=e=>{if(mode!==1)click(e)}
 board.c.onpointerdown=e=>{
  if(mode!==1||!e.isPrimary)return
  drag=hit(e)
  board.c.setPointerCapture(e.pointerId)
 }
 board.c.onpointercancel=()=>{drag=null;paint()}
 board.c.onpointermove=e=>{
  if(drag==null||!g.b[drag])return
  const t=hit(e)
  $('arrows').innerHTML=t==null||t===drag?'':arrows(board,[{line:[{f:drag,t}]}])
 }
 board.c.onpointerup=e=>{
  if(mode!==1||drag==null||!e.isPrimary)return
  const f=drag,t=hit(e)
  drag=null
  if(board.held)return paint()
  if(t===f)return tap(t)
  if(t==null||!g.b[f])return paint()
  const b=g.b.slice()
  b[t]=b[f];b[f]=0
  edit(b)
 }
 function open(){
  dialog('Mở thế',`<div class="bar"><button id="initial">Khai cuộc</button><button id="blank">Bàn trống</button></div>
   <button id="currentGame">Ván đang chơi</button><button id="lastGame">Ván đã kết thúc</button>
   <textarea id="fenInput" rows="3" placeholder="Dán FEN" aria-label="Dán FEN"></textarea>
   <small id="loadError" role="alert"></small><button class="primary" id="import">Mở FEN</button>`)
  const field=id=>document.getElementById(id)
  field('initial').onclick=()=>{field('modal').close();load(game())}
  field('blank').onclick=()=>{field('modal').close();load(game(Array(90).fill(0)))}
  for(const id of ['currentGame','lastGame']){
   const btn=field(id)
   try{
    const record=JSON.parse(localStorage.getItem('ky.'+id))
    if(!record){btn.disabled=true;continue}
    btn.textContent+=' · '+record.kind+' ('+record.moves.length+')'
    btn.onclick=()=>{
     try{
      const next=replay(record)
      field('modal').close()
      load(next,record)
     }catch{field('loadError').textContent='Biên bản không hợp lệ.'}
    }
   }catch{btn.disabled=true}
  }
  field('import').onclick=()=>{
   try{
    const {b,s}=parseFen(field('fenInput').value)
    field('modal').close()
    load(game(b,s))
   }catch(e){field('loadError').textContent=e.message}
  }
 }
 $('open').onclick=open
 function showText(title,text){
  dialog(title,'<textarea rows="5" readonly aria-label="Nội dung"></textarea><button id="copyText">Sao chép</button>')
  const area=document.querySelector('#modal textarea')
  area.value=text
  area.select()
  document.getElementById('copyText').onclick=async()=>{
   try{
    area.select()
    if(navigator.clipboard)await navigator.clipboard.writeText(text)
    else if(!document.execCommand('copy'))throw Error()
    document.getElementById('modal').close()
    notice('Đã sao chép.')
   }catch{area.select();area.focus()}
  }
 }
 $('export').onclick=()=>showText('FEN hiện tại',fen(current()))
 $('copy').onclick=()=>{
  const record=current(),moves=moveNames(record,opt.language)
  const text=record.moves.map((m,i)=>(i+1)+'. '+color(Math.sign(m.p))+' · '+moves[i]).join('\n')
  if(!text)return notice('Chưa có nước đi.')
  showText('Biên bản',text)
 }
 change(0)
 function redraw(){
  review.redraw()
  if(mode===4)return partner.redraw()
  if(walk)return moveStep(0)
  if(mode===1)paintMiniatures($('palette'),opt.skin,opt.labels)
  refresh()
 }
 function openReview(data){
  g=replay({...data.record,moves:[]})
  change(2)
  review.open(data)
 }
 return {redraw,openReview,destroy(){stop();partner.stop();review.stop();stopVerifier();board.destroy()}}
}
