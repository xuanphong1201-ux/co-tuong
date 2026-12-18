import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {game,play} from '../public/js/rules.js'
import {search,levels} from '../public/js/engine.js'
import {choose} from '../admin/coach.js'

const scale=Number(process.env.COACH_SCALE||.12)
const rounds=Number(process.env.COACH_ROUNDS||6)
if(isMainThread){
 const jobs=[],results=[]
 for(let i=0;i<rounds;i++)for(const level of [3,4])for(const side of [1,-1])jobs.push({side,level})
 async function run(){
  while(jobs.length){
   const data=jobs.shift()
   const row=await new Promise((resolve,reject)=>{
    const task=new Worker(new URL(import.meta.url),{workerData:data})
    task.once('error',reject)
    task.once('message',resolve)
   })
   results.push(row)
   console.log(levels[row.level],row.side===1?'Đỏ':'Đen',row.outcome,row.plies,row.why,'verified',row.verified+'/'+row.turns)
  }
 }
 console.log('Time scale',scale,'games per colour',rounds)
 await Promise.all(Array.from({length:Math.min(5,Math.max(1,availableParallelism()-1))},run))
 for(const level of [3,4]){
  const games=results.filter(r=>r.level===level)
  const [wins,draws,losses]=['W','D','L'].map(o=>games.filter(r=>r.outcome===o).length)
  const score=(wins+draws*.5)/games.length
  console.log(levels[level],{wins,draws,losses,score})
  if(level===3?losses:score<.5)process.exitCode=1
 }
}else{
 const {side,level}=workerData,g=game()
 let turns=0,verified=0
 while(!g.result){
  let m
  if(g.s===side){
   const step=choose(g,{ms:4000*scale})
   turns++
   if(step?.verified)verified++
   m=step?.top[0].line[0]
  }else m=search(g,level,scale)
  if(!play(g,m))throw Error('No legal choice at ply '+g.moves.length)
 }
 const outcome=g.result.win===side?'W':g.result.win?'L':'D'
 if(outcome==='L')console.log(g.moves.map(m=>m.text).join(' · '))
 parentPort.postMessage({side,level,outcome,turns,verified,plies:g.moves.length,why:g.result.why})
}
