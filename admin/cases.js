import {after,play,color,notation,legal} from '../public/js/rules.js'
import {units,cost} from './position.js'

export const copyGame=g=>({...g,b:g.b.slice(),moves:g.moves.slice(),keys:g.keys.slice()})
export const same=(a,b)=>a.f===b.f&&a.t===b.t

export class VariationTree{
 constructor(g){
  this.current={id:0,g:copyGame(g),label:'Thế gốc',children:[]}
  this.nodes=[this.current]
 }
 get path(){
  const path=[]
  for(let n=this.current;n;n=n.parent)path.unshift(n)
  return path
 }
 go(id){
  if(!this.nodes[id])return false
  this.current=this.nodes[id]
  return true
 }
 back(){return this.go(this.current.parent?.id)}
 branch(move,rank){
  const parent=this.current
  const child=parent.children.find(n=>same(n.move,move))
  if(child)return this.go(child.id)
  const g=copyGame(parent.g)
  if(!play(g,move))return false
  const side=color(parent.g.s)
  const label=rank?(parent.parent?side+' đáp ':'TH')+rank:side+' tự đi '+(parent.children.length+1)
  this.current={parent,g,move,label,id:this.nodes.length,children:[]}
  parent.children.push(this.current)
  this.nodes.push(this.current)
  return true
 }
}

export function navigation(tree,lang){
 const button=(node,detail=false)=>{
  const name=detail&&node.move&&lang!=='off'?' · '+notation(node.parent.g.b,node.move,lang):''
  return `<button data-node="${node.id}" aria-pressed="${node===tree.current}">${node.label}${name}</button>`
 }
 const rows=[]
 function visit(node,depth){
  rows.push(`<div style="padding-left:${depth*14}px">${depth?'└ ':''}${button(node,true)}</div>`)
  for(const child of node.children)visit(child,depth+1)
 }
 visit(tree.nodes[0],0)
 return {path:tree.path.map(n=>button(n)).join(' › '),rows:rows.join('')}
}

export function evaluation(v,s){
 const score=v.score*s,winner=color(Math.sign(score))
 if(!score)return 'Cân bằng'
 if(v.finish)return winner+' · '+v.finish+' sau '+Math.ceil(v.line.length/2)+' nước'
 if(Math.abs(score)>49000)return winner+' thắng bắt buộc'
 return winner+' +'+units(Math.abs(score))+' tốt'
}
export function risk(g,v,best){
 if(v.bad)return 'Sai lầm'
 const loss=best.score-v.score,m=v.line[0],b=after(g.b,m)
 if(loss>100)return 'Sai lầm'
 const exposed=legal(b,-g.s,-1,true).some(r=>r.t===m.t&&cost(b[r.t])>cost(g.b[m.t])&&
  !legal(after(b,r),g.s,-1,true).some(a=>a.t===m.t))
 return loss>40||exposed?'Mạo hiểm':'An toàn'
}
export function caseCards(g,top,lang,reply=false){
 return top.map((v,i)=>{
  const move=notation(g.b,v.line[0],lang)
  const label=reply?color(g.s)+' đáp '+(i+1):'Trường hợp '+(i+1)
  const lead=reply?'Nếu '+color(g.s)+' đi '+move+' thì '+v.idea:
   move+' · '+v.idea[0].toUpperCase()+v.idea.slice(1)
  const danger=risk(g,v,top[0])
  return `<button class="case" data-line="${i}">
   <strong>${label} <span class="risk">${danger}</span></strong>
   <b>${evaluation(v,g.s)}</b> · ${lead}.
   ${v.text&&v.line.length>1?'<small>'+v.text+'</small>':''}</button>`
 }).join('')
}

function outcome(r,index){
 const sides=r.sides.map((s,i)=>`<p><b>${color(i?-1:1)}</b> · ${units(s.material)} tốt<br>
  Phòng thủ · ${s.checked?'Đang bị chiếu · ':''}${s.guards} Sĩ/Tượng · ${s.escapes} lối đi cho Tướng</p>`)
 return `<section><h4>TH${index+1} · ${r.count} lượt</h4>
  <strong>${r.result?(r.result.win?color(r.result.win)+' thắng':'Hòa')+' · '+r.result.why:evaluation(r,1)}</strong>
  ${sides.join('')}<small>${r.text}</small></section>`
}
export function compare(dialog,g,top,lang){
 const options=top.map((v,i)=>`<option value="${i}">TH${i+1} · ${notation(g.b,v.line[0],lang)}</option>`).join('')
 dialog('So sánh hai trường hợp',`<div class="comparison">
  <select aria-label="Trường hợp A">${options}</select><select aria-label="Trường hợp B">${options}</select></div>
  <label>Số lượt đi <select id="horizon">${Array.from({length:10},(_,i)=>'<option>'+(i+1)+'</option>').join('')}</select></label>
  <small>Mỗi lượt là một nước của Đỏ hoặc Đen. Máy đi tiếp nếu biến đã chọn ngắn hơn.</small>
  <div class="comparison" id="outcomes" role="status"></div>`)
 const modal=document.getElementById('modal'),[a,b,n]=modal.querySelectorAll('select')
 const host=modal.querySelector('#outcomes')
 b.value='1';n.value='4'
 let worker
 function stop(){worker?.terminate();worker=null}
 function run(){
  stop()
  if(a.value===b.value){host.textContent='Chọn hai trường hợp khác nhau.';return}
  const indices=[+a.value,+b.value]
  host.textContent='Đang tính…'
  const job=worker=new Worker('/admin/worker.js',{type:'module'})
  job.onerror=()=>{if(job===worker){stop();host.textContent='Không thể so sánh hai biến.'}}
  job.onmessage=({data})=>{
   if(job!==worker)return
   stop()
   host.innerHTML=data.map((r,i)=>outcome(r,indices[i])).join('')
  }
  job.postMessage({task:'compare',g,lines:indices.map(i=>top[i].line),n:+n.value,lang})
 }
 a.onchange=b.onchange=n.onchange=run
 modal.addEventListener('close',stop,{once:true})
 run()
}
