import test from 'node:test'
import assert from 'node:assert/strict'
import {game,initial,position,play,after} from '../public/js/rules.js'
import {techniques,fromFen} from '../public/js/techniques.js'
import {validate,material,parseFen,fen,classify,replay,accuracy} from '../admin/position.js'
import {patterns,threats,dangers,plans} from '../admin/tactics.js'
import {variations,review,explainLine} from '../admin/search.js'
import {verify} from '../admin/verify.js'

const sparse=pieces=>position({4:-1,84:1,...pieces})
test('Giá trị quân và FEN hai bên',()=>{
 const b=sparse({10:-7,22:4,40:6})
 assert.equal(material(b,1).total,1340)
 assert.equal(material(b,-1).counts[7],1)
 for(const board of [initial(),b])for(const s of [1,-1]){
  const data={b:board,s}
  assert.deepEqual(parseFen(fen(data)),data)
 }
 assert.throws(()=>parseFen('9/9/9 w'))
 assert.throws(()=>parseFen(fen(game()).replace(' w',' x')))
})
test('Quân treo, quân rẻ bắt quân đắt và quân có thể ăn lại',()=>{
 const b=sparse({45:7,36:-4})
 const attack=threats(b,1).find(t=>t.t===36)
 assert.ok(attack.hanging&&attack.cheaper)
 b[37]=-4
 assert.equal(threats(b,1).find(t=>t.t===36).hanging,false)
})
test('Bắt đôi, ghim Tướng và chiếu rút',()=>{
 assert.ok(patterns(sparse({49:6,19:-5,41:-5}),{f:49,t:30}).includes(1))
 assert.ok(patterns(sparse({55:4,31:-6}),{f:55,t:58}).includes(4))
 assert.ok(patterns(sparse({58:4,31:4}),{f:31,t:28}).includes(6))
})
test('Nhận diện các sát cục của Sổ bí kíp từ hai hướng',()=>{
 for(const n of [1,2,3,4,5,6,10,15,16,17,18,19,23,24,25,28,29,30,31,32,36,37]){
  const {fen,solution}=techniques[n-1].demo
  for(const s of [1,-1]){
   let b=fromFen(fen)
   if(s<0)b=b.reverse().map(p=>-p)
   const ids=[]
   for(let m of solution){
    if(s<0)m={f:89-m.f,t:89-m.t}
    ids.push(...patterns(b,m))
    b=after(b,m)
   }
   assert.ok(ids.includes(n),'Tầng '+n)
  }
 }
})
test('Từ chối thế sai quân, sai điểm, lộ mặt và sai lượt chiếu',()=>{
 assert.deepEqual(validate(initial(),1),[])
 for(const b of [position({}),sparse({8:2}),sparse({80:3}),sparse({70:7}),sparse({36:-7,27:-7}),sparse({38:4,39:4,40:4})])
  assert.ok(validate(b,1).length)
 assert.match(validate(position({4:-1,85:1}),1).join(),/đối mặt/)
 assert.match(validate(sparse({40:4}),1).join(),/bị chiếu/)
 assert.deepEqual(validate(sparse({40:4}),-1),[])
})
test('Ngưỡng điểm mất và duyệt ván',()=>{
 assert.deepEqual([0,15,40,100,250,251].map(classify),['Nước hay (!!)','Chính xác','Tốt','Thiếu chính xác (?!)','Sai lầm (?)','Sai lầm nghiêm trọng (??)'])
 const data={moves:[{f:70,t:67},{f:19,t:22}]}
 const rows=[...review(data)]
 assert.equal(replay(data).moves.length,2)
 assert.deepEqual(rows.map(r=>r.side),[1,-1])
 assert.ok(rows.every(r=>r.loss>=0&&r.why))
 assert.equal(accuracy([{side:1,loss:0}],1),'100%')
})
test('Ba biến hợp lệ, tăng độ sâu, hướng dẫn, chiếu bí và kiểm đề',()=>{
 const g=game(),search=variations(g)
 for(let d=1;d<=3;d++){
  const {depth,top}=search.next().value
  assert.equal(depth,d)
  assert.equal(new Set(top.map(v=>JSON.stringify(v.line[0]))).size,3)
  for(const {line} of top){
   const copy=game()
   assert.ok(line.every(m=>play(copy,m)))
   assert.ok(explainLine(g.b,line).every(step=>step.why))
  }
 }
 const puzzle=techniques[15].puzzles[0],b=fromFen(puzzle.fen)
 assert.ok(dangers(b,1).cards.includes(16))
 assert.ok(dangers(b,-1).cards.includes(16))
 assert.ok(plans(g.b,g.s).length>=2)
 assert.equal(variations(game(b)).next().value.top[0].finish,'Chiếu bí')
 assert.equal(verify(puzzle),'')
 assert.ok(verify({...puzzle,maxMoves:4}))
})

import {VariationTree,navigation,risk} from '../admin/cases.js'
import {takeBack,grade,warnings} from '../admin/companion.js'
import {project} from '../admin/search.js'

test('Cây biến giữ các nhánh cũ, cho phép tự đi và quay về thế gốc',()=>{
 const g=game(),tree=new VariationTree(g)
 const first={f:70,t:67},reply={f:1,t:20}
 assert.equal(tree.back(),false)
 assert.equal(tree.branch({f:0,t:9}),false)
 assert.ok(tree.branch(first,2))
 assert.ok(tree.branch(reply,1))
 const saved=tree.current
 assert.deepEqual(tree.path.map(n=>n.label),['Thế gốc','TH2','Đen đáp 1'])
 assert.match(navigation(tree,'wxf').rows,/H2\+3/)
 assert.doesNotMatch(navigation(tree,'off').rows,/H2\+3/)
 assert.ok(tree.back())
 assert.equal(tree.current.g.s,-1)
 assert.ok(tree.branch({f:7,t:24}))
 assert.equal(tree.current.parent.children.length,2)
 assert.ok(tree.go(0))
 assert.deepEqual(tree.current.g,g)
 assert.ok(tree.branch(first,2))
 assert.ok(tree.branch(reply))
 assert.equal(tree.current,saved)
 assert.equal(tree.nodes.length,4)
 assert.equal(saved.g.moves.length,2)
 assert.equal(saved.g.keys.length,3)
 assert.deepEqual(g,game())
})
test('So sánh tính đúng quân sau từng lượt và dừng khi chiếu bí',()=>{
 const g=game(),line=[{f:64,t:1},{f:0,t:1}]
 const a=project(g,line,1,'wxf'),b=project(g,line,2,'off')
 assert.equal(a.sides[0].material-b.sides[0].material,455)
 assert.equal(a.text,'C8+7')
 assert.equal(b.text,'')
 assert.equal(b.sides[0].guards,4)
 assert.ok(Number.isFinite(b.score))
 assert.deepEqual(g,game())
 const p=techniques[15].puzzles[0]
 const mate=project(game(fromFen(p.fen)),p.solution,6)
 assert.equal(mate.result.why,'Chiếu bí')
 assert.equal(mate.count,1)
 assert.ok(mate.sides[1].checked)
})
test('Trợ lý chấm điểm, báo nguy, lùi cả lượt cho hai màu',()=>{
 assert.deepEqual([0,20,41,101].map(grade),['Nước hay','Tốt','Thiếu chính xác','Sai lầm'])
 const g=game()
 assert.match(warnings(g),/Pháo Đen đang nhắm Mã của bạn/)
 const best={line:[{f:70,t:67}],score:100}
 assert.deepEqual([100,50,-10].map(score=>risk(g,{...best,score},best)),['An toàn','Mạo hiểm','Sai lầm'])
 assert.ok(play(g,best.line[0]))
 assert.equal(takeBack(g,-1),false)
 assert.ok(play(g,{f:1,t:20}))
 assert.ok(play(g,{f:82,t:65}))
 assert.ok(takeBack(g,-1))
 assert.equal(g.moves.length,1)
 assert.equal(g.s,-1)
 assert.ok(takeBack(g,1))
 assert.deepEqual(g,game())
})
