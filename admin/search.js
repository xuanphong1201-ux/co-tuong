import {after,legal,check,notation,play,game} from '../public/js/rules.js'
import {searchTree} from '../public/js/engine.js'
import {classify,cost,material} from './position.js'
import {patterns,purpose} from './tactics.js'

function describe(b,line,lang){
 let end=b
 const text=line.map(m=>{
  const name=notation(end,m,lang)
  end=after(end,m)
  return name
 }).join(' · ')
 return {text:lang==='off'?'':text,end}
}

// The first K moves get full windows. Later moves must beat the Kth score.
// Search the played move first in review so its score is exact, even on a blunder.
export function* variations(g,count=3,played,lang,{end=Infinity,level=2}={}){
 const {b,s}=g,tree=searchTree(g,level,end,true)
 const moves=legal(b,s).sort((a,d)=>cost(b[d.t])-cost(b[a.t]))
 if(!moves.length||g.result)return
 if(played){
  const i=moves.findIndex(m=>m.f===played.f&&m.t===played.t)
  if(i<0)throw Error('Nước đi không hợp lệ.')
  moves.unshift(...moves.splice(i,1))
 }
 for(let depth=1;depth<=12;depth++){
  const top=[]
  let actual,response
  for(const m of moves){
   const pv=[],alpha=top.length<count?-Infinity:top.at(-1).score
   let score
   try{score=-tree.neg(after(b,m),-s,depth-1,-Infinity,-alpha,1,b[m.t]?0:g.quiet+1,pv)}
   catch(e){
    if(e===tree.timeout)return // Only publish complete depths.
    throw e
   }
   if(played&&m===moves[0]){
    actual=score
    response=pv[0]
   }
   if(score<=alpha)continue
   top.push({line:[m,...pv],score})
   top.sort((a,d)=>d.score-a.score)
   if(top.length>count)top.pop()
  }
  for(const v of top){
   const {text,end}=describe(b,v.line,lang)
   v.text=text
   if(Math.abs(v.score)>49000){
    const loser=-s*Math.sign(v.score)
    if(!legal(end,loser).length)v.finish=check(end,loser)?'Chiếu bí':'Hết nước đi'
   }
  }
  yield {depth,top,actual,response}
  if(played){
   if(depth>=2)return
   continue
  }
  if(top[0].finish)return
  moves.unshift(...top.map(v=>moves.splice(moves.indexOf(v.line[0]),1)[0]))
 }
}

export function explainLine(b,line,lang){
 const steps=[]
 for(const m of line){
  steps.push({why:purpose(b,m,lang),cards:patterns(b,m)})
  b=after(b,m)
 }
 return steps
}

// Compare both moves at the same depth, including forced replies and captures.
function twoPly(g,played,options){
 const search=variations(g,1,played,undefined,options)
 const first=search.next().value
 return search.next().value||first
}
export function assess(g,m,options){
 const result=twoPly(g,m,options)
 if(!result)return
 const {top,actual,response}=result
 const best=top[0],alt=best.line[0],loss=Math.max(0,best.score-actual)
 return {side:g.s,score:actual*g.s,before:best.score*g.s,loss,grade:classify(loss),
  b:g.b,played:m,response,better:alt.f!==m.f||alt.t!==m.t?alt:null}
}
export function feedbackFor(row,lang){
 const {b,played,better,response,loss}=row
 let why=purpose(b,better||played,lang)
 if(loss&&response)why+=' Nếu đi như trong ván, đối thủ có thể đáp '+notation(after(b,played),response,lang)+'.'
 return {move:lang==='off'?'':notation(b,played,lang),why}
}
export function* review(record){
 const g=game(record.b,record.s)
 for(const m of record.moves){
  const row=assess(g,m)
  if(!play(g,m))throw Error('Biên bản không hợp lệ.')
  yield {...row,...feedbackFor(row)}
 }
}

export function project(position,line,n,lang){
 const g={...position,moves:position.moves.slice(),keys:position.keys.slice()}
 const moves=[]
 for(let i=0;i<n&&!g.result;i++){
  const m=line[i]||twoPly(g).top[0].line[0]
  if(!play(g,m))throw Error('Biến không hợp lệ.')
  moves.push(m)
 }
 const sides=[1,-1].map(s=>({
  material:material(g.b,s).total,
  guards:g.b.filter(p=>p*s===2||p*s===3).length,
  checked:check(g.b,s),
  escapes:legal(g.b,s,g.b.indexOf(s)).length
 }))
 const score=g.result?g.result.win*50000:twoPly(g).top[0].score*g.s
 return {sides,score,result:g.result,count:moves.length,text:describe(position.b,moves,lang).text}
}
