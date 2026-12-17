// Tạo bản tệp cục bộ chỉ bằng Node. Khi chạy qua HTTP luôn dùng trực tiếp ES modules.
import {readFileSync,writeFileSync} from 'node:fs'
import {posix} from 'node:path'
function pack(entry){
 const seen=new Set()
 let out='const modules={};\n'
 function include(name){
  if(seen.has(name))return
  seen.add(name)
  const exports=[]
  const body=readFileSync('public/js/'+name,'utf8')
   .replace(/^import (\{[^}]+\}) from '([^']+)'$/gm,(_,vars,src)=>{
    const dep=posix.join(posix.dirname(name),src)
    include(dep)
    return 'const '+vars+'=modules['+JSON.stringify(dep)+'];'
   })
   .replace(/^export (const|function|class) (\w+)/gm,(_,type,key)=>{
    exports.push(key)
    return type+' '+key
   })
  out+='modules['+JSON.stringify(name)+']=(()=>{\n'+body+'\nreturn {'+exports.join(',')+'}\n})();\n'
 }
 include(entry);return out
}
const worker=pack('ai.worker.js')
const file='// Tạo bằng node offline.js\n(()=>{\nwindow.offlineWorker='+JSON.stringify(worker)+';\n'+pack('app.js')+'})();'
new Function(file)
writeFileSync('public/offline.js',file)
