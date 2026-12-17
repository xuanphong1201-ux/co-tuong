import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {lessons} from '../public/js/tutorial.js'
import {game,play} from '../public/js/rules.js'

// Kiểm tra bản dùng file:// mà không cần thư viện DOM hoặc máy chủ.
function client(){
 const elements={},events={},store=new Map(),timers=[],paths=[]
 const pen=new Proxy({},{get:()=>()=>pen})
 const canvas=()=>({getContext:()=>pen,getBoundingClientRect:()=>({left:0,top:0,width:9,height:10})})
 function element(id){
  return elements[id]??={innerHTML:'',textContent:'',showModal(){this.open=true},close(){this.open=false},
   firstChild:canvas(),lastChild:canvas(),children:[],querySelectorAll:()=>[],scrollIntoView(){}}
 }
 const env={
  document:{body:{},getElementById:element,addEventListener:(k,v)=>events[k]=v,createElement:canvas,querySelector:()=>element('query')},
  localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
  location:{protocol:'file:',search:''},URLSearchParams,matchMedia:()=>({matches:true}),performance,
  Path2D:class{constructor(path){paths.push(path)}},
  clearTimeout(){},setTimeout:fn=>timers.push(fn),requestAnimationFrame(){},scrollTo(){}
 }
 env.window=env
 runInNewContext(readFileSync('public/offline.js','utf8'),env)
 return {env,element,store,paths,click:id=>events.click({target:{closest:()=>({dataset:{action:id}})}}),
  tap:i=>element('board').firstChild.onclick({clientX:i%9+.5,clientY:Math.floor(i/9)+.5}),
  flush:()=>{while(timers.length)timers.shift()()}}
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
