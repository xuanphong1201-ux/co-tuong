import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,position,check,legal,after,result,game,play,undo,notation} from '../public/js/rules.js'
function perft(b,s,d){
 const moves=legal(b,s)
 return d===1?moves.length:moves.reduce((v,m)=>v+perft(after(b,m),-s,d-1),0)
}
for(const [i,n] of [44,1920,79666].entries())test('Perft '+(i+1),()=>assert.equal(perft(initial(),1,i+1),n))
const board=pieces=>position({4:-1,86:1,...pieces})
const can=(b,f,t)=>legal(b,Math.sign(b[f]),f).some(m=>m.t===t)
test('Lộ mặt và tự chiếu',()=>{
 const b=position({4:-1,85:1,40:4})
 assert(!can(b,40,39));assert(can(b,40,31))
 assert(check(after(b,{f:40,t:39}),-1))
 assert(!can(board({5:-4,50:4}),50,51))
})
test('Pháo cần đúng một ngòi',()=>{
 for(const [map,ok] of [[{},false],[{36:-7},true],[{36:7,27:7},false]])assert.equal(can(board({54:5,18:-4,...map}),54,18),ok)
 assert(!can(board({54:5,36:7}),54,18))
})
test('Chân Mã',()=>{
 assert(can(board({40:6}),40,21));assert(!can(board({40:6,31:7}),40,21))
 assert(check(board({67:-6}),1));assert(!check(board({67:-6,76:7}),1))
})
test('Mắt Tượng và sông',()=>{
 assert(can(board({83:3}),83,63));assert(!can(board({83:3,73:7}),83,63));assert(!can(board({47:3}),47,27))
})
test('Cung và Tốt',()=>{
 assert(!can(board({77:2}),77,69));assert(!can(board({}),86,87))
 assert(can(board({36:7}),36,37));assert(!can(board({45:7}),45,46));assert(!can(board({36:7}),36,45))
})
test('Chiếu bí',()=>assert.deepEqual(result(game(board({0:4,12:4}),-1)),{win:1,why:'Chiếu bí'}))
test('Hết nước vẫn thua',()=>assert.deepEqual(result(game(board({12:4}),-1)),{win:1,why:'Hết nước đi'}))
test('Ký pháp, lặp thế và hối cờ',()=>{
 const g=game()
 assert.equal(notation(g.b,{f:70,t:67}),'Pháo 2 bình 5')
 assert.equal(notation(g.b,{f:82,t:65}),'Mã 8 tiến 7')
 for(let i=0;i<2;i++)for(const [f,t] of [[82,65],[1,20],[65,82],[20,1]])assert(play(g,{f,t}))
 assert.equal(g.result.win,0);undo(g);assert.equal(g.result,null)
 g.quiet=119;play(g,{f:0,t:1});assert.equal(g.result.why,'60 nước không ăn quân')
})

test('Ký hiệu Việt, Hán, WXF theo hướng đi của cả hai bên',()=>{
 for(const [b,f,t,vi,zh,wxf] of [
  [position({70:4}),70,43,'Xe 2 tiến 3','車二進三','R2+3'],
  [initial(),70,67,'Pháo 2 bình 5','炮二平五','C2.5'],
  [initial(),1,20,'Mã 2 tiến 3','馬二進三','H2+3'],
  [initial(),83,67,'Tượng 7 tiến 5','相七進五','E7+5'],
  [initial(),3,13,'Sĩ 4 tiến 5','士四進五','A4+5'],
  [initial(),85,76,'Tướng 5 tiến 1','帥五進一','K5+1'],
  [initial(),27,36,'Tốt 1 tiến 1','卒一進一','P1+1'],
  [position({20:-6}),20,1,'Mã 3 thoái 2','馬三退二','H3-2'],
  [position({45:4,72:4}),45,46,'Xe trước bình 8','前車平八','R+.8']
 ])assert.deepEqual(['vi','zh','wxf'].map(lang=>notation(b,{f,t},lang)),[vi,zh,wxf])
})
