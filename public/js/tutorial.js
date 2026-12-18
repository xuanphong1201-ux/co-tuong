import {position,initial,after,legal,check,notation} from './rules.js'

const setup=pieces=>position({3:-1,85:1,...pieces})
const read=(text,b=initial(),focus=[])=>({text,b,focus})
const task=(text,b,f,t,demo=false,s=1)=>({text,b,f,t,demo,s})
const demo=(...args)=>task(...args,true)
const lesson=(title,...steps)=>({title,steps})
const front=setup({49:7,30:-7})
const open=setup({4:0,3:0,5:-1,85:0,84:1,39:4})
const danger=setup({49:-4,54:4,63:0,64:4})
const mateBoard=position({4:-1,86:1,12:4,0:4})
const trapped=position({4:-1,86:1,12:4})
const first=initial(),center=after(first,{f:70,t:67}),horse=after(center,{f:1,t:20})
export const basics=[
 lesson('Làm quen bàn cờ',
 read('Ta là Kỳ Lão. Mỗi bên có 16 quân. Bạn cầm Đỏ ở dưới, đi trước. Hai bên luân phiên đi mỗi lượt một quân. Mục tiêu là khiến đối thủ không còn nước hợp lệ.'),
 read('Có 9 đường dọc và 10 đường ngang. Đặt quân trên 90 giao điểm, kể cả ở mép bàn. Chấm vàng là ví dụ về giao điểm, đừng đặt vào giữa ô vuông.',first,[37,39,41,43]),
 read('Dải sáng giữa bàn là sông. Từ phía Đỏ, đi lên là tiến. Khi Tốt đặt chân lên bờ bên kia, nó được đi ngang. Tượng luôn ở lại bên nhà.',first,[36,44,45,53]),
 read('Hai vùng có dấu chéo là cung, mỗi cung có 9 điểm. Tướng và hai Sĩ chỉ được đi trong cung nhà.',first,[3,4,5,12,13,14,21,22,23,66,67,68,75,76,77,84,85,86]),
 read('Hàng cuối đối xứng qua Tướng. Từ mỗi góc vào là Xe, Mã, Tượng, Sĩ. Hai Pháo ở hàng thứ ba, năm Tốt cách nhau một cột ở hàng thứ tư.',first,[81,82,83,84,85,64,70,54,56,58,60,62]),
 read('Chạm một quân để xem nước hợp lệ. Chấm xanh là điểm trống, vòng đỏ là quân có thể ăn. Đi đến chỗ đối phương sẽ lấy quân ấy khỏi bàn. Chạm lại để bỏ chọn.'),
 task('Thử đi nước đầu tiên. Chạm Tốt giữa của Đỏ rồi chạm điểm sáng ngay phía trước.',first,58,49)),
 lesson('Tướng · Giữ cung',
 read('Tướng là quân phải bảo vệ. Tướng đi ngang hoặc dọc một giao điểm, không đi chéo. Hai Tướng không được nhìn thẳng nhau trên một cột trống.',setup({}),[66,67,68,75,76,77,84,85,86]),
 demo('Quan sát Tướng tiến từ đáy cung lên tâm cung. Từ tâm, Tướng vẫn không được rời cung.',setup({}),85,76),
 task('Đưa Tướng sang phải một bước, vẫn ở hàng cuối. Đi sang trái sẽ lộ mặt với Tướng Đen.',setup({}),85,86),
 task('Tốt địch đang chiếu từ phía trước và không có quân bảo vệ. Hãy dùng Tướng ăn nó.',setup({76:-7}),85,76)),
 lesson('Sĩ · Hộ vệ',
 read('Sĩ đi chéo đúng một bước theo đường chéo trong cung. Vì thế một Sĩ chỉ đến được tâm và bốn góc. Thường nên để Sĩ che Tướng.',setup({84:2}),[66,68,76,84,86]),
 demo('Sĩ từ góc trái lên tâm cung. Từ đây Sĩ có thể trở về một trong hai góc sau.',setup({84:2}),84,76),
 task('Đưa Sĩ ở tâm đến góc trên bên phải của cung.',setup({76:2}),76,68),
 task('Dùng Sĩ từ góc phải ăn Tốt đang chiếu ở tâm cung.',setup({86:2,76:-7}),86,76)),
 lesson('Tượng · Mắt Tượng',
 read('Tượng đi chéo đúng hai điểm và không qua sông. Điểm ở giữa được gọi là mắt Tượng. Chỉ cần một quân bất kỳ đứng đó là đường đi bị chặn.',setup({83:3}),[73,75]),
 demo('Tượng đi qua mắt trống để lên giữa. Nó không thể dừng lại ở mắt.',setup({83:3}),83,67),
 task('Tốt ở bên phải đã bịt mắt Tượng. Hãy đưa Tượng chéo lên bên trái theo đường còn trống.',setup({83:3,75:7}),83,63),
 task('Ăn Mã Đen bằng Tượng. Quân ở bờ bên kia sông nằm ngoài tầm với.',setup({67:3,47:-6,27:-7}),67,47)),
 lesson('Xe · Đường thẳng',
 read('Xe đi ngang hoặc dọc bao xa cũng được nếu đường đi trống. Xe chỉ ăn được quân địch đầu tiên trên đường ấy. Một Xe trên cột trống kiểm soát cả cột.',setup({63:4})),
 demo('Xe tiến một mạch bốn bước đến bờ sông bên kia.',setup({72:4}),72,36),
 task('Đi Xe ngang sang phải tới điểm vàng. Xe không đi chéo.',setup({63:4}),63,68),
 task('Hai quân Đen đứng cùng cột. Hãy ăn quân gần hơn, vì Xe không nhảy qua nó được.',setup({72:4,36:-7,18:-5}),72,36)),
 lesson('Pháo · Tìm ngòi',
 read('Khi không ăn quân, Pháo đi như Xe. Khi ăn, phải có đúng một quân ở giữa, gọi là ngòi. Ngòi có thể thuộc bất kỳ bên nào và vẫn ở nguyên chỗ.',setup({64:5,46:7,19:-4}),[46]),
 demo('Pháo mượn Tốt làm ngòi, nhảy qua nó để ăn Xe ở xa.',setup({64:5,46:7,19:-4}),64,19),
 task('Cùng hàng với Xe nhưng chưa có ngòi. Hãy đưa Pháo đến điểm sáng để chuẩn bị tấn công theo cột.',setup({64:5,70:-4,39:7,21:-6}),64,66),
 task('Bên trái có hai ngòi, phía trước chỉ có một. Hãy ăn Mã bằng Pháo.',setup({67:5,66:7,65:-7,63:-4,40:-7,22:-6}),67,22)),
 lesson('Mã · Cản chân',
 read('Mã đi hình chữ L. Hãy hình dung một bước thẳng rồi một bước chéo ra xa. Điểm thẳng đầu tiên là chân Mã. Nếu chân bị chặn, cả hai nhánh chéo đó đều bị khóa.',setup({58:6}),[49,57,59,67]),
 demo('Mã tiến hai hàng và lệch phải một cột. Chân ngay phía trên Mã phải trống.',setup({58:6}),58,41),
 task('Tốt chặn chân phía trước. Dùng chân bên phải để đi hai cột sang phải và một hàng lên.',setup({58:6,49:7}),58,51),
 task('Quân bên trái đang chặn chân trái. Hãy dùng chân phía trước để ăn Pháo Đen.',setup({58:6,57:-7,39:-5}),58,39)),
 lesson('Tốt · Qua sông',
 read('Trước khi qua sông, Tốt chỉ tiến thẳng một điểm. Qua sông rồi, mỗi lượt có thể tiến hoặc đi ngang một điểm. Tốt không được lùi, không phong cấp và ăn giống cách đi.',front),
 demo('Tốt Đỏ từ bờ nhà tiến sang bờ đối phương. Ngay lượt sau nó có thể đi ngang.',front,49,40),
 task('Đưa Tốt qua sông. Chưa sang bờ bên kia thì không thể đi ngang.',front,49,40),
 task('Tốt đã qua sông. Đi ngang sang trái để ăn Pháo.',setup({40:7,39:-5}),40,39),
 task('Đổi vai một lượt. Đen tiến theo hướng ngược lại, về cuối bàn phía dưới. Hãy dùng Tốt Đen ăn Tốt Đỏ.',setup({31:-7,40:7}),31,40,false,-1)),
 lesson('Chiếu và thoát chiếu',
 read('Khi một quân dọa ăn Tướng ở lượt kế tiếp, đó là chiếu. Tướng bị chiếu sáng đỏ. Bên bị chiếu phải hóa giải ngay, kể cả khi đang có cơ hội ăn quân khác.',danger,[49]),
 task('Cách thứ nhất là tránh. Đưa Tướng sang phải, ra khỏi cột của Xe. Không được sang trái vì Tướng Đen đang nhìn xuống.',danger,85,86),
 task('Cách thứ hai là che. Đưa Xe ở hàng áp chót vào giữa Tướng và Xe Đen. Khi bị Mã chiếu, có thể chặn chân Mã.',danger,64,67),
 task('Cách thứ ba là ăn quân chiếu. Lần này dùng Xe Đỏ bắt Xe Đen.',setup({49:-4,45:4}),45,49),
 read('Với Pháo, có thể rút ngòi hoặc thêm một quân để có hai ngòi. Sau khi đỡ, nhớ kiểm tra cả những hướng tấn công khác.',setup({22:-5,58:4}),[58]),
 task('Pháo đang mượn chính Xe của ta làm ngòi. Hãy rút Xe sang phải một cột.',setup({22:-5,58:4}),58,59)),
 lesson('Lộ mặt Tướng',
 read('Hai Tướng không thể ở trên cùng đường dọc mà không có quân xen giữa. Quân che duy nhất bị ràng buộc, dù nó vẫn có thể đi dọc cột ấy.',position({4:-1,85:1,49:5}),[49]),
 task('Hãy giữ Pháo trên cột giữa và tiến tới bờ đối phương. Thử đi ngang để thấy vì sao bị cấm.',position({4:-1,85:1,49:5}),49,40),
 task('Tướng Đen đang khống chế cột bên phải. Đưa Tướng Đỏ vào giữa đáy cung để không lộ mặt.',open,84,85)),
 lesson('Chiếu bí và hết nước',
 read('Chiếu bí xảy ra khi Tướng đang bị chiếu và không thể thoát. Ở đây Xe trên cùng chiếu ngang, Xe thứ hai chặn đường xuống. Đen thua ngay, không cần ăn Tướng.',mateBoard,[4,13]),
 task('Đến lượt bạn. Đưa Xe ở cột trái lên hàng đầu để chiếu bí.',position({4:-1,86:1,12:4,36:4}),36,0),
 read('Nếu đến lượt Đen ở thế này, Tướng không bị chiếu nhưng cả ba lối đều bị khóa. Xe giữ bên trái và phía dưới, Tướng Đỏ giữ cột bên phải. Hết nước đi cũng là thua.',trapped,[3,5,13]),
 task('Khóa đường xuống và lối trái bằng một nước Xe ngang, để Đen hết nước đi.',position({4:-1,86:1,9:4}),9,12),
 read('Ván hòa khi cùng thế và cùng lượt xuất hiện lần thứ ba, kể cả chiếu lặp. Sau 60 lượt mỗi bên liên tiếp không ăn quân, ván cũng hòa.')),
 lesson('Giá trị và khai cuộc',
 read('Ước lượng để cân nhắc đổi quân. Xe khoảng 9 điểm, Pháo và Mã khoảng 4 đến 4,5, Sĩ và Tượng khoảng 2, Tốt 1 và mạnh hơn khi qua sông. Tướng là vô giá.'),
 read('Trước khi đi, tự hỏi đối phương đang dọa gì, quân mình có ai bảo vệ và sau khi đi có bỏ hở Tướng không. Đầu ván hãy mở đường cho Xe, đưa Mã ra, hạn chế đi Tướng sớm.'),
 read('Đọc biên bản từ bên đang đi. Đếm cột từ phải sang trái, từ 1 đến 9. Bình là đi ngang đến cột ghi sau. Tiến hoặc thoái ghi số bước nếu đi thẳng, cột đích nếu đi chéo hay đi Mã.',first,[70,67]),
 demo('Khai cuộc Pháo đầu. Đưa Pháo vào cột giữa để gây sức ép lên Tốt trung tâm.',first,70,67),
 task('Tự khai cuộc bằng Pháo đầu. Chọn Pháo bên phải của Đỏ rồi đưa vào giữa.',first,70,67),
 task('Đổi sang Đen. Đưa Mã bên trái màn hình vào trong để giữ Tốt giữa. Đây là nửa đầu của Bình phong Mã.',center,1,20,false,-1),
 task('Sau khi Đỏ cũng ra Mã, hãy đưa Mã Đen còn lại vào vị trí đối xứng. Hai Mã cùng giữ trung lộ.',after(horse,{f:82,t:65}),7,24,false,-1),
 task('Mã trái đã rời góc, Xe có đường ra. Bình Xe vào cột bên cạnh để chuẩn bị tiến.',after(after(horse,{f:82,t:65}),{f:7,t:24}),81,82))
]

// Mỗi hàng là thế xuất phát, lời gợi ý và một biến mẫu. Chấp nhận cả lời giải khác.
export const puzzles=[
 ['Song Xe',{12:4,36:4},'Một Xe giữ lối xuống. Xe kia chiếu ngang từ mép trái.',36,0],
 ['Mã trợ Xe',{20:6,44:4},'Mã đang giữ điểm ngay dưới Tướng. Hãy đưa Xe lên hàng đầu.',44,8],
 ['Xe và Pháo',{10:5,11:7,36:4},'Tốt là ngòi cho Pháo giữ đường xuống. Xe có thể chiếu ngang.',36,0],
 ['Pháo trùng',{10:6,40:5,54:5},'Mã khóa lối trái, Tướng Đỏ khóa lối phải. Đưa Pháo sau vào cột của Pháo trước.',54,58],
 ['Tốt áp thành',{22:7,45:4},'Tốt khống chế lối tiến của Tướng Đen. Chiếu ngang bằng Xe.',45,0],
 ['Khóa cung',{21:4,23:4,31:7,54:5},'Hai Xe gác hai cánh. Đưa Pháo vào sau Tốt để chiếu dọc.',54,58],
 ['Mã nhập cung',{12:4,34:6,5:-2},'Xe khóa trái và lối xuống. Đưa Mã tới cột bên phải Tướng Đen, cách hai hàng.',34,23],
 ['Pháo mượn ngòi',{12:4,40:-7,54:5},'Tốt Đen có thể làm ngòi. Đưa Pháo vào cột giữa để chiếu.',54,58],
 ['Dồn xuống cung',{9:4,27:4,31:7},'Chiếu ngang bằng Xe trước. Khi Tướng xuống, dùng Xe sau chiếu ngang lần nữa.',9,0,4,13,27,9],
 ['Hai lần chiếu',{17:4,35:4,29:6},'Từ cánh phải, lần lượt đưa hai Xe lên hai hàng đầu.',17,8,4,13,35,17]
].map(([title,map,hint,f,t,a,b,c,d])=>({title,hint,b:position({4:-1,86:1,...map}),line:[{f,t},...(a==null?[]:[{f:a,t:b},{f:c,t:d}])]}))
export const mate=(b,s)=>check(b,s)&&!legal(b,s).length
export function solve(b,s){
 return legal(b,s).find(m=>mate(after(b,m),-s))
}
export function puzzleReply(b,m,two){
 const next=after(b,m)
 if(mate(next,-1))return []
 if(!two||!check(next,-1))return null
 const replies=legal(next,-1)
 for(const r of replies)if(!solve(after(next,r),1))return null
 return [replies[0],solve(after(next,replies[0]),1)]
}
export const lessons=[...basics,...puzzles.map(p=>lesson('Sát cục · '+p.title,{...p,puzzle:true,text:'Chiếu bí trong '+(p.line.length===1?'một nước.':'hai nước chiếu liên tiếp.')+' Bạn cầm Đỏ. Hãy tìm cách khóa mọi đường thoát.'})),lesson('Trận thử cùng Kỳ Lão',{trial:true})]
export function advice(step,lang){
 if(step.puzzle)return step.hint+' '+notation(step.b,step.line[0],lang)+'.'
 if(step.f!=null)return 'Chọn quân có vòng vàng, rồi đi theo mũi tên. '+notation(step.b,step,lang)+'.'
 return step.focus?.length?'Hãy quan sát các điểm màu vàng trên bàn cờ.':'Đỏ đi trước. Chọn một quân của bên đến lượt để nhìn các nước đi.'
}
