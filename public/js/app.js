import {game,play,undo,legal,check,after,notation,moveNames,explain,names,color} from './rules.js'
import {levels,values} from './engine.js'
import {lessons,advice,puzzleReply} from './tutorial.js'
import {floors,stars,migrate,goal,attempt,bossHint} from './tower.js'
import {chapters,fromFen} from './techniques.js'
import {connect} from './online.js'
import {createChat,chatPanel} from './chat.js'
import {Board,paintMiniatures} from './ui/board.js'
import {icon,art} from './icons.js'
import {unlock,sound,setVolume} from './audio.js'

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
export const ui={screen,home,opt,notice,dialog,hooks,card:n=>floorInfo(n-1,false,true)}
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
