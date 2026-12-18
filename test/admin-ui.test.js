import test from 'node:test'
import assert from 'node:assert/strict'
import {variations,assess} from '../admin/search.js'
import {idea} from '../admin/tactics.js'

// Exercise the browser controller with controllable worker completion order.
test('Đi quân, trở về nhánh cũ, chuyển tab, đổi màu và hủy lượt máy',async()=>{
 const jobs=[],elements=new Map()
 const pen=new Proxy({},{get:()=>()=>pen})
 const canvas=()=>({getContext:()=>pen,getBoundingClientRect:()=>({left:0,top:0,width:940,height:1040})})
 function element(key){
  if(!elements.has(key))elements.set(key,{
   querySelector:child=>element(key+' '+child),
   querySelectorAll:q=>q==='nav button'?tabs:q==='[data-p]'?[brush]:Array.from({length:4},(_,i)=>element(key+q+i)),
   scrollIntoView(){},insertAdjacentHTML(){},replaceChildren(){this.innerHTML=''},classList:{toggle(){}},setAttribute(){},style:{}
  })
  return elements.get(key)
 }
 const tabs=Array.from({length:5},(_,i)=>element('tab'+i))
 const brush={dataset:{p:'1'},click(){this.onclick()},setAttribute(){}}
 const root=element('root'),get=id=>root.querySelector('#'+id),panel=id=>get('partner').querySelector('#'+id)
 const board=get('board')
 Object.assign(board,{firstChild:canvas(),lastChild:canvas(),children:[]})
 globalThis.matchMedia=()=>({matches:true})
 globalThis.window={}
 Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>null},configurable:true})
 globalThis.document={createElement:canvas,getElementById:get}
 globalThis.Worker=class{
  postMessage(data){this.data=structuredClone(data);jobs.push(this)}
  terminate(){this.stopped=true}
  send(data){this.onmessage({data})}
 }
 const {mount}=await import('../admin/admin.js')
 const opt={labels:true,language:'vi',moveLabels:true}
 const view=mount({root,opt,notice:assert.fail})
 const pick=(id,dataset)=>get(id).onclick({target:{closest:()=>({dataset})}})
 const tap=i=>board.firstChild.onclick({clientX:70+i%9*100,clientY:70+Math.floor(i/9)*100})
 const complete=job=>{
  const {g,count,lang}=job.data
  const {top,depth}=variations(g,count,undefined,lang).next().value
  for(const v of top){v.steps=[];v.idea=idea(g.b,v.line[0])}
  job.send({top,depth})
 }
 complete(jobs.at(-1))
 assert.match(get('lines').innerHTML,/Trường hợp 4/)
 get('guide').onclick()
 get('walkCase').onchange({target:{value:'2'}})
 get('nextStep').onclick()
 assert.match(get('walk').innerHTML,/Hướng dẫn · 1\//)
 get('leaveLine').onclick()
 assert.match(get('path').innerHTML,/TH3/)
 get('backNode').onclick()
 complete(jobs.at(-1))
 pick('lines',{line:1})
 assert.match(get('path').innerHTML,/TH2/)
 complete(jobs.at(-1))
 assert.match(get('lines').innerHTML,/Nếu Đen đi/)
 pick('lines',{line:0})
 assert.match(get('path').innerHTML,/Đen đáp 1/)
 get('backNode').onclick()
 pick('path',{node:0})
 tap(70);tap(67)
 assert.equal(jobs.at(-1).data.g.b[67],5)
 assert.match(get('branches').innerHTML,/Đen đáp 1/)
 pick('branches',{node:3})
 const branch=jobs.at(-1).data.g
 assert.equal(branch.moves.length,2)
 tabs[4].onclick()
 panel('coach').checked=true
 panel('mySide').value='-1'
 panel('strength').value='1'
 panel('begin').onclick()
 const opening=jobs.at(-1)
 assert.equal(opening.data.level,1)
 opening.send({f:70,t:67})
 assert.equal(jobs.at(-1).data.task,'coach')
 complete(jobs.at(-1))
 panel('delegate').onclick()
 jobs.at(-1).send({f:1,t:20})
 const [grade,opponent]=jobs.slice(-2)
 assert.equal(grade.data.task,'grade')
 grade.send(assess(grade.data.g,grade.data.move))
 assert.match(panel('rating').innerHTML,/Nước hay|Tốt|Thiếu chính xác|Sai lầm/)
 panel('retry').onclick()
 assert.ok(opponent.stopped)
 opponent.send({f:82,t:65})
 assert.equal(jobs.at(-1).data.g.moves.length,1)
 panel('coach').checked=false
 panel('coach').onchange()
 assert.ok(panel('advice').hidden)
 tap(88);tap(69)
 assert.equal(jobs.at(-1).data.g.moves.length,2)
 panel('coach').checked=true;panel('coach').onchange()
 jobs.at(-1).send({f:82,t:65})
 assert.equal(jobs.at(-1).data.task,'coach')
 tabs[0].onclick()
 assert.deepEqual(jobs.at(-1).data.g,branch)
 opt.language='zh';view.redraw()
 assert.equal(jobs.at(-1).data.lang,'zh')
 view.destroy()
 assert.ok(jobs.every(job=>job.stopped))
})
