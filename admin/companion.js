import {game,play,undo,check,color,names,moveNames,legal} from '../public/js/rules.js'
import {levels} from '../public/js/engine.js'
import {caseCards,copyGame} from './cases.js'
import {feedbackFor} from './search.js'
import {square,units} from './position.js'
import {threats} from './tactics.js'

export function grade(loss){
 return loss===0?'Nước hay':loss<=40?'Tốt':loss<=100?'Thiếu chính xác':'Sai lầm'
}
export function warnings({b,s}){
 if(check(b,s))return 'Tướng của bạn đang bị chiếu. Hãy đỡ chiếu trước.'
 const attacks=threats(b,-s).sort((a,d)=>Number(d.hanging)-Number(a.hanging))
 return attacks.slice(0,3).map(m=>
  names[Math.abs(b[m.f])]+' '+color(-s)+' đang nhắm '+names[Math.abs(b[m.t])]+' của bạn ở '+square(m.t)+(m.hanging?' (không thể ăn lại).':'.')
 ).join(' ')
}
export function takeBack(g,side){
 const index=g.moves.findLastIndex(m=>m.p*side>0)
 if(index<0)return false
 while(g.moves.length>index)undo(g)
 return true
}

export function companion(host,board,language,notice){
 host.innerHTML=`<section class="panel stack">
  <h3>Đánh kèm AI</h3>
  <label>Bạn cầm <select id="mySide"><option value="1">Đỏ</option><option value="-1">Đen</option></select></label>
  <label>Độ khó <select id="strength">${levels.map((l,i)=>'<option value="'+i+'">'+l+'</option>').join('')}</select></label>
  <button id="begin" class="primary">Bắt đầu</button>
  <strong id="matchState" role="status"></strong>
  <div class="bar"><button id="retry">Đi lại</button><button id="delegate">Để AI đi thay</button></div>
  <small id="moves"></small>
  <label>Trợ lý AI <input type="checkbox" checked id="coach"></label>
 </section>
 <section class="panel stack" id="advice">
  <div id="rating" role="status"></div>
  <p id="warning"></p>
  <details open id="suggestions"><summary>Trường hợp gợi ý</summary><div class="cases"></div></details>
 </section>`
 const find=id=>host.querySelector('#'+id)
 const cases=host.querySelector('.cases'),coach=find('coach'),state=find('matchState')
 let g=game(),side=1,level=2,started=false,selected=null,flip=false
 let engine,analysis,grading,last,row,top=[]
 find('strength').value=level
 function stopAnalysis(){
  analysis?.terminate();analysis=null
  grading?.terminate();grading=null
  top=[]
 }
 function stop(){
  engine?.terminate();engine=null
  stopAnalysis()
  selected=null
 }
 function pause(){flip=board.flip;stop()}
 function paint(){
  board.show({...g,selected,last:g.moves.at(-1)})
  document.getElementById('turn').textContent=g.result?.why||color(g.s)+' đi'
 }
 function rating(){
  if(!row){find('rating').textContent=last?'Đang chấm nước…':'';return}
  const {move,why}=feedbackFor(row,language())
  const change=row.loss>49000?'Thay đổi kết quả bắt buộc.':row.loss?'Mất '+units(row.loss)+' tốt.':''
  find('rating').innerHTML=`<strong>${grade(row.loss)}${move?' · '+move:''}</strong>
   <p>${change} ${row.loss?'Gợi ý tốt hơn · '+why:'Đúng lựa chọn của máy. '+why}</p>`
 }
 function evaluateLast(){
  if(!last||row||grading)return
  const job=grading=new Worker('/admin/worker.js',{type:'module'})
  job.onmessage=({data})=>{
   if(grading!==job)return
   job.terminate();grading=null;row=data;rating()
  }
  job.onerror=()=>{if(grading===job){job.terminate();grading=null;last=null;find('rating').textContent='Không thể chấm nước.'}}
  job.postMessage({task:'grade',...last})
 }
 function suggest(){
  const job=analysis=new Worker('/admin/worker.js',{type:'module'})
  cases.textContent='Đang tìm phương án…'
  job.onmessage=({data})=>{
   if(analysis!==job)return
   top=data.top
   cases.innerHTML=caseCards(g,top,language())
  }
  job.onerror=()=>{if(analysis===job)cases.textContent='Không thể tải gợi ý.'}
  job.postMessage({task:'coach',g,lang:language()})
 }
 function refresh(){
  paint()
  const mine=started&&!g.result&&!engine&&g.s===side
  find('retry').disabled=!g.moves.some(m=>m.p*side>0)
  find('delegate').disabled=!mine
  const moves=language()==='off'?[]:moveNames(g,language())
  find('moves').textContent=moves.slice(-6).join(' · ')
  state.textContent=!started?'Chọn bên và độ khó để bắt đầu.':g.result?
   (g.result.win?color(g.result.win)+' thắng':'Hòa')+' · '+g.result.why:
   color(side)+' · '+levels[level]+' · '+(mine?'Đến lượt bạn':'Máy đang suy nghĩ…')
  find('advice').hidden=!coach.checked||!started
  find('suggestions').hidden=!mine
  find('warning').textContent=''
  if(!coach.checked||!started){cases.replaceChildren();find('rating').replaceChildren();return}
  rating()
  evaluateLast()
  if(mine){
   find('warning').textContent=warnings(g)
   if(!analysis)suggest()
  }
 }
 function think(){
  const job=engine=new Worker('/js/ai.worker.js',{type:'module'})
  refresh()
  job.onmessage=({data})=>{if(engine===job)move(data)}
  job.onerror=()=>{
   if(engine!==job)return
   notice('Máy gặp lỗi. Đang dùng nước dự phòng.')
   move(legal(g.b,g.s)[0])
  }
  job.postMessage({g,level:g.s===side?Math.max(level,2):level})
 }
 function resume(){
  board.flip=flip
  if(started&&!g.result&&g.s!==side)think()
  else refresh()
 }
 function move(m){
  const before=g.s===side&&coach.checked?copyGame(g):null
  if(!play(g,m))return
  engine?.terminate();engine=null
  analysis?.terminate();analysis=null
  selected=null;top=[]
  if(before){
   grading?.terminate();grading=null
   last={g:before,move:m};row=null
  }
  if(!g.result&&g.s!==side)think()
  else refresh()
 }
 function tap(i){
  if(!started||engine||g.result||g.s!==side)return
  if(g.b[i]*side>0){selected=selected===i?null:i;paint()}
  else if(selected!=null)move({f:selected,t:i})
 }
 cases.onclick=e=>{
  const btn=e.target.closest('[data-line]')
  if(btn&&top[btn.dataset.line]&&!engine&&g.s===side)move(top[btn.dataset.line].line[0])
 }
 find('begin').onclick=()=>{
  stop();g=game();last=row=null
  side=+find('mySide').value;level=+find('strength').value;flip=side<0
  started=true;find('begin').textContent='Ván mới'
  resume()
 }
 find('delegate').onclick=()=>{selected=null;analysis?.terminate();analysis=null;think()}
 find('retry').onclick=()=>{
  if(!takeBack(g,side))return
  stop();last=row=null;refresh()
 }
 coach.onchange=()=>{
  stopAnalysis()
  if(!coach.checked)last=row=null
  refresh()
 }
 return {pause,resume,tap,paint,stop,get game(){return g},redraw(){stopAnalysis();refresh()}}
}
