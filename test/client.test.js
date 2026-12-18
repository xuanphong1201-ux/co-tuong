import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {lessons} from '../public/js/tutorial.js'
import {techniques} from '../public/js/techniques.js'
import {game,play} from '../public/js/rules.js'

// Kiểm tra bản dùng file:// mà không cần thư viện DOM hoặc máy chủ.
function client(progress,options){
 const elements={},events={},store=new Map(),timers=[],paths=[]
 if(options)store.set('ky.options',JSON.stringify(options))
 if(progress)store.set('ky.progress',JSON.stringify(progress))
 const painted=new Set()
 const pen=new Proxy({fillText:text=>painted.add(text)},{get:(obj,key)=>obj[key]||(()=>pen)})
 const canvas=()=>({clientWidth:300,events:{},addEventListener(k,fn){this.events[k]=fn},getContext:()=>pen,getBoundingClientRect:()=>({left:0,top:0,width:9,height:10})})
 function element(id){
  return elements[id]??={innerHTML:'',textContent:'',showModal(){this.open=true},close(){this.open=false;this.onclose?.()},
   firstChild:canvas(),lastChild:canvas(),children:[],append(el){this.tip=el},querySelectorAll:()=>[],scrollIntoView(){}}
 }
 const env={
  document:{body:{},getElementById:element,addEventListener:(k,v)=>events[k]=v,createElement:tag=>tag==='canvas'?canvas():{style:{},setAttribute(){}},querySelector:()=>element('query')},
  localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
  location:{protocol:'file:',search:''},URLSearchParams,matchMedia:()=>({matches:true}),performance,structuredClone,
  Path2D:class{constructor(path){paths.push(path)}},
  clearTimeout(id){if(id)timers[id-1]=()=>{}},setTimeout:fn=>timers.push(fn),requestAnimationFrame(){},scrollTo(){}
 }
 env.window=env
 runInNewContext(readFileSync('public/offline.js','utf8'),env)
 return {env,element,store,paths,click:id=>events.click({target:{closest:()=>({dataset:{action:id}})}}),
  tap:i=>element('board').firstChild.onclick({clientX:i%9+.5,clientY:Math.floor(i/9)+.5}),
  painted,fire:()=>timers.shift()(),flush:()=>{while(timers.length)timers.shift()()}}
}
test('Tệp cục bộ, hai người, biên bản, hối cờ và thông báo máy chủ',()=>{
 const {click,element,tap}=client()
 assert.match(element('app').innerHTML,/Luyện tập/)
 click('invite');assert.match(element('modal').innerHTML,/Cần máy chủ/)
 click('close');click('local');click('goLocal')
 tap(70);tap(67)
 assert.match(element('last').innerHTML,/Pháo 2 bình 5/)
 click('undo')
 assert.match(element('last').innerHTML,/Chạm quân/)
})
test('Bản trực tuyến lưu biên bản đầu ván, hối và kết thúc riêng với ván mới',()=>{
 const {env,click,tap,store}=client()
 env.location.protocol='http:'
 click('local');click('goLocal')
 tap(70);tap(67)
 const moves=key=>JSON.parse(store.get('ky.'+key))?.moves
 assert.deepEqual(moves('currentGame'),[{f:70,t:67}])
 click('undo')
 assert.deepEqual(moves('currentGame'),[])
 tap(70);tap(67)
 click('giveUp')
 assert.equal(moves('currentGame'),undefined)
 click('restart')
 assert.deepEqual(moves('lastGame'),[{f:70,t:67}])
 assert.deepEqual(moves('currentGame'),[])
})
function networkClient(){
 const c=client(),{env,element}=c,events={},sent=[]
 env.location.protocol='http:'
 env.io=()=>({connected:true,on:(k,fn)=>events[k]=fn,emit:(k,v)=>sent.push([k,v])})
 const canvas=env.document.createElement
 const methods={
  setAttribute(){},focus(){},
  append(child){this.children.push(child)},
  replaceChildren(...items){this.children=items}
 }
 env.document.createElement=tag=>tag==='canvas'?canvas('canvas'):{...methods,children:[],style:{}}
 for(const id of ['seat-1','seat1','chatLog','chatText','phrases'])Object.assign(element(id),methods)
 return {...c,events,sent}
}
test('Chat trực tuyến hiển thị văn bản, đếm tin mới, giữ lịch sử và tắt tin đối thủ',()=>{
 const {events,sent,click,flush,element}=networkClient()
 click('queue')
 events.state({id:'A',ready:true,side:1,g:game(),time:[600000,600000],again:[]})
 assert.match(element('tools').innerHTML,/Cảm xúc/)
 assert.match(element('tools').innerHTML,/data-action="chat"/)
 const log=element('chatLog'),bubble=element('seat-1').children[0]
 const message={at:123,mine:false,system:false,text:'<img src=x>'}
 events.chatHistory([{at:100,system:true,text:'Đối thủ đã vào phòng.'}])
 events.chat(message)
 assert.equal(element('unread').textContent,'1')
 assert.equal(bubble.textContent,message.text)
 flush()
 assert.equal(bubble.textContent,'')
 click('chat')
 assert.equal(element('unread').textContent,'')
 assert.equal(log.children[1].textContent,message.text)
 assert.equal(log.children[1].className,'theirs')
 assert.match(log.children[1].children[0].textContent,/\d+:\d+/)
 element('phrases').children[1].onclick()
 element('chatText').value='Tới lượt bạn'
 element('chatForm').onsubmit({preventDefault(){}})
 assert.deepEqual(sent,[['chat','Nước hay!'],['chat','Tới lượt bạn']])
 events.chat({...message,mine:true,text:'Tới lượt bạn'})
 element('chatClose').onclick()
 click('chat')
 assert.equal(log.children.at(-1).className,'mine')
 element('chatMute').onchange({target:{checked:true}})
 assert.equal(log.children.length,2)
 element('chatClose').onclick()
 events.chat(message)
 assert.equal(element('unread').textContent,'')
 assert.equal(bubble.textContent,'')
})
function observe({env}){
 const positions=[],moves=[],screens=[]
 Object.assign(env.__gameHooks,{
  onGame:surface=>screens.push(surface),
  onPositionChange:p=>positions.push(p),
  onMoveMade:(m,by)=>moves.push([m.f,m.t,by])
 })
 return {positions,moves,screens}
}
test('Hai người đổi bên theo lượt, xem trước không đi quân, hối không phát nước mới',()=>{
 const c=client(),{click,tap}=c,{positions,moves,screens}=observe(c)
 click('goLocal')
 const surface=screens[0]
 surface.preview({f:70,t:67})
 assert.deepEqual(surface.current().g,game())
 tap(70);tap(67)
 assert.deepEqual(positions.map(p=>[p.kind,p.g.s,p.mySide,p.g.moves.length]),[['local',1,1,0],['local',-1,-1,1]])
 assert.equal(positions[1].g.b[67],5)
 click('undo')
 assert.deepEqual(positions.at(-1).g,game())
 assert.deepEqual(moves,[[70,67,1]])
 click('back')
 assert.equal(screens.at(-1),null)
})
test('Đấu với máy khi cầm Đen, tọa độ bàn lật và lượt đi thật',()=>{
 const c=client(),{element,env,click,tap,flush}=c,{positions,moves,screens}=observe(c)
 let job
 env.offlineWorker=null
 env.Worker=class{postMessage(){job=this}terminate(){}}
 element('level').value=1
 element('side').value=-1
 click('goAI')
 job.onmessage({data:{f:70,t:67}})
 flush()
 screens[0].preview({f:1,t:20})
 tap(89-1);tap(89-20)
 assert.deepEqual(positions.map(p=>[p.kind,p.g.s,p.mySide]),[['ai',1,-1],['ai',-1,-1],['ai',1,-1]])
 assert.deepEqual(moves,[[70,67,1],[1,20,-1]])
 assert.equal(positions[2].g.b[20],-6)
})
for(const mode of ['invite','queue'])test(mode+' · chỉ phát khi máy chủ xác nhận, khôi phục sau mất mạng',()=>{
 const c=networkClient(),{click,tap,events,sent}=c,{positions,moves,screens}=observe(c)
 const g=game()
 const sync=()=>events.state({id:'A',ready:true,side:-1,g:structuredClone({...g,keys:undefined}),time:[600000,600000],again:[]})
 click(mode)
 sync()
 play(g,{f:70,t:67});sync();sync()
 screens[0].preview({f:1,t:20})
 assert.equal(sent.length,0)
 tap(88);tap(69)
 assert.equal(sent[0][1].type,'move')
 assert.equal(positions.length,2)
 events.disconnect()
 play(g,{f:1,t:20})
 play(g,{f:82,t:65})
 events.connect()
 sync();sync()
 assert.deepEqual(positions.map(p=>[p.kind,p.g.s,p.mySide,p.g.moves.length]),[['online',1,-1,0],['online',-1,-1,1],['online',-1,-1,3]])
 assert.deepEqual(moves,[[70,67,1],[1,20,-1],[82,65,1]])
 assert.deepEqual(positions.at(-1).g.b,g.b)
})
test('Xem trước, hủy rồi lưu bộ quân trong ván đang chơi',()=>{
 const {click,element,tap,store,paths}=client()
 click('local');click('goLocal')
 tap(64);tap(1)
 assert.match(element('tray1').innerHTML,/data-piece="-6"/)
 const record=element('last').innerHTML
 click('settings')
 assert.match(element('modal').innerHTML,/value="bloodstone" selected>Ngọc Huyết & Hắc Thạch/)
 for(const title of ['Gỗ cổ điển','Biểu tượng'])assert.ok(element('modal').innerHTML.includes(title))
 const preview={...element('board').firstChild,dataset:{piece:'6'},clientWidth:70}
 element('preview').querySelectorAll=()=>[preview]
 element('skin').value='icons'
 element('skin').onchange()
 assert.equal(preview.width,70)
 assert.equal(paths.length,1)
 click('close')
 assert.equal(store.has('ky.options'),false)
 click('settings')
 element('skin').value='icons'
 element('theme').value='jade'
 element('effects').value='off'
 element('labels').checked=true
 click('save')
 const saved=JSON.parse(store.get('ky.options'))
 assert.equal(saved.skin,'icons')
 assert.equal(saved.theme,'jade')
 assert.equal(element('last').innerHTML,record)
 assert.equal(new Set(paths).size,7)
 tap(0);tap(1)
 assert.equal(paths.length,7)
})
test('Học liên tục từ bài đầu đến sát cục cuối trong bản ngoại tuyến',()=>{
 const {click,tap,flush,store,element}=client()
 click('learn')
 for(let i=0;i<lessons.length-1;i++){
  click('lesson-'+i)
  for(const step of lessons[i].steps){
   if(step.demo)flush()
   else if(step.puzzle){
    for(let j=0;j<step.line.length;j+=2){tap(step.line[j].f);tap(step.line[j].t);flush()}
   }else if(step.f!=null){tap(step.f);tap(step.t)}
   assert.doesNotMatch(element('tools').innerHTML,/data-action="next" disabled/,step.text)
   click('next')
  }
  assert.equal(JSON.parse(store.get('ky.progress')).done,i+1)
 }
})
test('Mã máy tìm nước cục bộ hoạt động độc lập',()=>{
 const {env}=client(),g=game()
 let response
 const self={postMessage:m=>response=m}
 runInNewContext(env.offlineWorker,{self,performance})
 self.onmessage({data:{g,level:2,scale:.1}})
 assert(play(g,response))
})

function solveFloor(c,i){
 const {element,click,flush,tap}=c
 click('floor-'+i)
 assert.match(element('modal').innerHTML,/Bí kíp/)
 click('climb-'+i)
 flush()
 for(const p of techniques[i].puzzles){
  click('proceed')
  for(let j=0;j<p.solution.length;j+=2){
   const {f,t}=p.solution[j]
   tap(f);tap(t);flush()
  }
  assert.match(element('feedback').textContent,/Chính xác!/,p.fen)
 }
 click('proceed')
}
test('Leo tháp ngoại tuyến · 40 tầng, mở thẻ và chuyển sang trận Boss',()=>{
 for(const [i,t] of techniques.entries()){
  const c=client({done:3,step:0,towerVersion:2,stars:Array(i).fill(2)})
  const {click,element,store}=c
  click('tower')
  solveFloor(c,i)
  const stars=JSON.parse(store.get('ky.progress')).stars
  if(t.boss){
   assert.equal(stars.length,i)
   assert.match(element('status').textContent,/Boss/)
   click('hint')
   assert.ok(element('feedback').textContent.includes(t.name))
   click('resign');click('giveUp');c.flush()
   assert.match(element('modal').innerHTML,/THẤT BẠI/)
   click('restart')
   assert.match(element('status').textContent,/Boss/)
  }else{
   assert.equal(stars[i],3)
   click('book')
   assert.ok(element('app').innerHTML.includes(t.name))
   click('card-'+i);click('review-'+i);c.flush()
   assert.match(element('status').textContent,/Minh họa/)
   click('back')
   assert.ok(element('app').innerHTML.includes('Đã thu thập '+(i+1)+'/40'))
  }
 }
})
test('Dữ liệu tháp cũ, gợi ý hai bước, thử sai và giữ điểm cao',()=>{
 const c=client({done:5,step:2,stars:[1,2,3]})
 const {click,element,tap,flush,store}=c
 const saved=()=>JSON.parse(store.get('ky.progress'))
 assert.deepEqual(saved().legacyStars,[1,2,3])
 assert.equal(saved().done,5)
 assert.match(element('notice').textContent,/sao cũ/)
 click('book')
 assert.match(element('app').innerHTML,/Đã thu thập 0\/40/)
 assert.doesNotMatch(element('app').innerHTML,/Bắt đôi/)
 for(const mistakes of [2,1,0,1]){
  click('tower');click('floor-0');click('climb-0');flush()
  for(const [i,p] of techniques[0].puzzles.entries()){
   click('proceed')
   if(!i&&mistakes===2){
    click('hint')
    assert.match(element('tools').innerHTML,/Chỉ đích/)
    click('hint')
    assert.match(element('feedback').textContent,/Đi Mã/)
   }
   if(!i&&mistakes===1){
    tap(49);tap(32)
    assert.notEqual(element('feedback').textContent,'')
   }
   for(const {f,t} of [p.solution[0],p.solution[2]]){
    tap(f);tap(t);flush()
   }
   assert.match(element('feedback').textContent,/Chính xác!/)
  }
  click('proceed')
  assert.ok(element('modal').innerHTML.includes('★'.repeat(3-mistakes)+'☆'.repeat(mistakes)))
 }
 assert.deepEqual(saved().stars,[3])
})

test('Dừng minh họa và thắng Boss bằng ván thật với máy ngoại tuyến',()=>{
 const c=client({done:2,step:0,towerVersion:2,stars:Array(14).fill(3)})
 const {env,click,element,tap,flush,store}=c
 env.Blob=Blob
 env.URL=URL
 env.Worker=class{
  terminate(){}
  postMessage(data){
   const self={postMessage:move=>this.onmessage({data:move})}
   runInNewContext(env.offlineWorker,{self,performance})
   self.onmessage({data})
  }
 }
 click('tower');click('climb-14');click('pauseDemo');flush()
 assert.match(element('tools').innerHTML,/Xem tiếp/)
 assert.match(element('last').innerHTML,/Chạm quân/)
 click('pauseDemo');flush()
 assert.match(element('feedback').textContent,/Chiếu bí/)
 click('back')
 solveFloor(c,14)
 const {f,t}=techniques[14].boss.solution[0]
 tap(f);tap(t);flush()
 assert.match(element('last').innerHTML,/Mã/)
 tap(t);tap(5);flush()
 assert.match(element('modal').innerHTML,/CHIẾN THẮNG/)
 assert.equal(JSON.parse(store.get('ky.progress')).stars[14],3)
})

test('Đổi ký hiệu trực tiếp, hủy, lưu và mở lại ván trên thiết bị nhỏ',()=>{
 const {click,tap,element,store}=client()
 click('local');click('goLocal');tap(70);tap(67)
 click('settings')
 assert.match(element('modal').innerHTML,/Hiển thị tên/)
 element('labels').checked=false
 element('moveLabels').checked=true
 element('language').value='zh'
 element('language').onchange()
 assert.match(element('last').innerHTML,/炮二平五/)
 click('close')
 assert.match(element('last').innerHTML,/Pháo 2 bình 5/)
 assert.ok(!store.has('ky.options'))
 click('settings')
 element('language').value='wxf'
 element('language').onchange()
 assert.match(element('last').innerHTML,/C2\.5/)
 element('moveLabels').checked=false
 element('moveLabels').onchange()
 assert.equal(element('last').hidden,true)
 assert.equal(element('last').innerHTML,'')
 click('save')
 const saved=JSON.parse(store.get('ky.options'))
 assert.equal(saved.language,'wxf')
 assert.equal(saved.labels,false)
 assert.equal(saved.moveLabels,false)
 const again=client(null,saved)
 again.click('local');again.click('goLocal');again.tap(70);again.tap(67)
 assert.equal(again.element('last').hidden,true)
 again.click('settings')
 assert.match(again.element('modal').innerHTML,/value="wxf" selected/)
 assert.doesNotMatch(again.element('modal').innerHTML,/id="(moveLabels|labels)" checked/)
})
test('Minh họa tháp áp dụng ký hiệu đã lưu và ẩn ký hiệu',()=>{
 for(const moveLabels of [true,false]){
  const {click,element}=client(null,{moveLabels,language:'wxf'})
  click('tower');click('climb-0')
  assert.equal(/[KAERCHP][1-9+-][.+-][1-9]/.test(element('feedback').textContent),moveLabels)
  assert.equal(element('last').hidden,!moveLabels)
 }
})

test('Bàn nhỏ hiển thị đủ tên quân, nhấn giữ xem cách đi mà không chọn quân',()=>{
 for(const labels of [true,false]){
  const {click,painted,element,fire}=client(null,{labels,skin:'bloodstone'})
  click('local');click('goLocal')
  for(const name of ['Xe','Mã','Pháo','Tốt','Sĩ','Tượng','Tướng'])assert.equal(painted.has(name),labels)
  assert.ok(painted.has('炮'))
  const board=element('board'),c=board.firstChild
  const e={clientX:7.5,clientY:7.5,pointerType:'touch'}
  c.events.pointerdown(e)
  fire()
  assert.equal(board.tip.hidden,false)
  assert.match(board.tip.textContent,/Pháo Đỏ.*ngòi/)
  c.events.pointerup(e)
  c.onclick(e)
  c.onclick({clientX:4.5,clientY:7.5})
  assert.doesNotMatch(element('last').innerHTML,/Pháo 2 bình 5/)
 }
})
