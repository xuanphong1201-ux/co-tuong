import {techniques} from '../public/js/techniques.js'
import {verify} from './verify.js'
import {variations,review,explainLine,assess,project} from './search.js'
import {dangers,plans,idea} from './tactics.js'
import {choose} from './coach.js'
import {notation,after} from '../public/js/rules.js'
import {liveReport} from './live.js'

self.onmessage=({data:{task,g,record,lang,move,lines,n,count,mySide,kind,graded,remaining,recommended}})=>{
 if(task==='live'){
  liveReport({g,mySide,kind,graded,remaining,recommended},part=>postMessage(part))
  postMessage({done:true})
 }else if(task==='coach'){
  choose(g,{publish:({depth,top})=>{
   for(const v of top){
    let b=g.b
    v.text=lang==='off'?'':v.line.map(m=>{
     const name=notation(b,m,lang)
     b=after(b,m)
     return name
    }).join(' · ')
    v.idea=idea(g.b,v.line[0])
   }
   postMessage({depth,top})
  }})
 }else if(task==='verify'){
  const puzzles=techniques.flatMap(t=>t.puzzles.map((p,i)=>({t,p,i})))
  for(const [index,{p,t,i}] of puzzles.entries()){
   let error
   try{error=verify(p)}catch{error='Không đọc được đề hoặc lời giải.'}
   postMessage({index,total:puzzles.length,error,label:'Tầng '+t.n+' · '+t.name+' · Thế '+(i+1)})
  }
 }else if(task==='grade'){
  postMessage(assess(g,move))
 }else if(task==='compare'){
  postMessage(lines.map(line=>project(g,line,n,lang)))
 }else if(task==='review'){
  for(const row of review(record))postMessage(row)
 }else{
  let report
  for(const {depth,top} of variations(g,count,undefined,lang)){
   for(const v of top){
    v.steps=explainLine(g.b,v.line,lang)
    v.idea=idea(g.b,v.line[0])
   }
   postMessage({depth,top})
   if(!report){
    report={...dangers(g.b,g.s,lang),plans:plans(g.b,g.s,lang)}
    postMessage({report})
   }
  }
 }
}
