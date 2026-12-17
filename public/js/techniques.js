// Từ hàng đáy Đen đến hàng đáy Đỏ. Chữ hoa là Đỏ, chữ thường là Đen.
// Mỗi nước ghi xyXY, tọa độ từ 0 ở góc trên trái, giống rules.js.
export const chapters=['Nền tảng chiến thuật','Sát cục Xe','Sát cục Pháo','Sát cục Mã','Sát cục Tốt và tàn cuộc']
const symbols=' KAERCHP'
export function fromFen(fen){
 const rows=fen.split('/')
 if(rows.length!==10)throw Error(fen)
 return rows.flatMap(row=>{
  const cells=[...row].flatMap(c=>{
   if(/[1-9]/.test(c))return Array(Number(c)).fill(0)
   const p=symbols.indexOf(c.toUpperCase())
   if(p<=0)throw Error(fen)
   return [p*(c===c.toUpperCase()?1:-1)]
  })
  if(cells.length!==9)throw Error(fen)
  return cells
 })
}
function line(fen,moves){
 const solution=moves.split(' ').map(([x,y,u,v])=>({f:+x+9*y,t:+u+9*v}))
 return {fen,sideToMove:1,solution}
}
function puzzle(fen,moves,material=0,stalemate=false){
 const data=line(fen,moves)
 return {...data,goal:material?'win-material':'mate',material,stalemate,maxMoves:(data.solution.length+1)/2}
}
function floor(n,name,chineseName,keyIdea,explanation,demo,puzzles,boss){
 const chapter=chapters[[10,15,22,32,40].findIndex(last=>n<=last)]
 return {n,name,chineseName,chapter,keyIdea,explanation,demo,puzzles,boss}
}

export const techniques=[
 floor(1,'Bắt đôi',
  '捉双',
  'Một nước Mã nhắm hai quân',
  'Hãy tìm hai quân Đen không bảo vệ được nhau. Đưa Mã đến điểm có thể ăn cả hai, rồi xem Đen cứu quân nào. Nhớ kiểm tra hai chân Mã trước khi nhảy.',
  line('4k4/9/7c1/9/3c5/6H2/9/9/9/3K5','6553 7262 5334'),[
   puzzle('4k4/9/1c7/9/5c3/4H4/9/9/9/5K3','4533 5444 3312',455),
   puzzle('5k3/9/3c5/p8/7c1/6H2/9/9/9/3K5','6553 0304 5374',455)
  ]),
 floor(2,'Bắt đôi có chiếu',
  '将军捉子',
  'Chiếu Tướng rồi ăn Xe',
  'Mã nhảy đến nơi vừa chiếu vừa nhìn sang Xe. Đen phải cứu Tướng trước, nên bạn có thời gian ăn Xe.',
  line('4k4/9/8r/7H1/9/9/9/9/9/3K5','7361 4050 6182'),[
   puzzle('4k4/9/r8/3H5/9/9/9/9/9/5K3','3321 4030 2102',920),
   puzzle('3ak4/9/8r/6pH1/9/1c7/9/9/9/3K5','7361 4050 6182',920)
  ]),
 floor(3,'Ghim quân',
  '牵制',
  'Pháo dùng Tốt làm ngòi để ghim Mã',
  'Nhìn dọc hàng có Mã và Pháo Đen phía sau. Nếu Mã rời hàng, giữa hai Pháo chỉ còn Tốt Đỏ làm ngòi. Nếu Đen cứu Pháo, hãy ăn Mã.',
  line('4k4/9/9/1c2h1P2/9/7C1/9/9/9/3K5','7573 4335 7313'),[
   puzzle('4k4/9/9/2P1h2c1/9/9/1C7/9/9/5K3','1613 7323 1343',320),
   puzzle('4k4/9/9/9/3P1h2c/9/2C6/9/9/3K5','2624 8434 2454',320)
  ]),
 floor(4,'Ghim tướng',
  '牵将',
  'Quân che Tướng không thể tự ý rời đường',
  'Đặt Xe cùng cột với Tướng để giữ chân Mã ở giữa. Với Pháo, cần thêm một quân làm ngòi để khi Mã đi, Tướng lập tức bị chiếu.',
  line('4k4/9/9/4h4/9/9/1R7/9/9/3K5','1646 4050 4643'),[
   puzzle('4k4/9/9/4h4/9/9/1R7/9/9/5K3','1646 4030 4643',420),
   puzzle('4k4/9/9/4h4/9/4P4/1C7/9/9/3K5','1646 4050 4643',420)
  ]),
 floor(5,'Xiên',
  '串打',
  'Chiếu quân phía trước để ăn quân phía sau',
  'Tìm một hàng có Tướng và Mã Đen. Đưa Xe tới đầu hàng để chiếu, buộc Tướng tránh ra và để lộ Mã.',
  line('2h1k4/9/9/9/9/9/7R1/9/9/3K5','7670 4041 7020'),[
   puzzle('4k2h1/9/9/9/9/9/2R6/9/9/5K3','2620 4041 2070',420),
   puzzle('9/1h2k4/9/4p4/9/9/7R1/9/9/3K5','7671 4140 7111',420)
  ],line('4k2h1/9/1c3a3/p3p1p1r/9/9/P1R1P1P2/2H3HC1/4A4/2E2K3','2620')),
 floor(6,'Chiếu rút ăn quân',
  '抽将得子',
  'Một quân mở đường, quân kia chiếu',
  'Dời Xe khỏi chân Mã để Mã chiếu, đồng thời nhắm vào Xe Đen. Cũng có thể rút Xe hoặc Mã khỏi đường Pháo, miễn là vẫn còn đúng một ngòi.',
  line('4k4/1r7/4P4/4R3p/9/9/4C4/9/9/3K5','4313 4050 1311'),[
   puzzle('4k4/2HR5/9/7r1/9/9/9/9/9/3K5','3133 4050 3373',920),
   puzzle('4k4/r8/9/4H4/9/4P4/4C4/9/9/5K3','4322 0141 2241',920)
  ]),
 floor(7,'Cối xay gió',
  '反复抽将',
  'Rút Xe rồi trả Xe về chân Mã',
  'Xe đi ăn quân và mở chân Mã cho Mã chiếu. Khi Tướng tránh, kéo Xe về chiếu để ép Tướng trở lại. Lúc đó Xe có thể rút lần nữa.',
  line('3ak4/h4RH2/3P5/4Hh3/5P3/9/9/9/9/5K3','5153 4041 5351 4140 5101'),[
   puzzle('4ka3/2HR3h1/5P3/3hH4/3P5/9/9/9/9/3K5','3133 4041 3331 4140 3171',840),
   puzzle('4ka3/2HR2h2/5P3/3rH4/3P5/9/9/9/9/3K5','3133 4041 3331 4140 3161',1340)
  ]),
 floor(8,'Vây bắt quân',
  '捉死子',
  'Tốt chặn chân Mã ở góc',
  'Mã trong góc chỉ có hai hướng nhảy. Một chân đã bị quân nhà chặn, hãy dùng Tốt chặn nốt chân kia và dọa ăn Mã.',
  line('4k2ch/7P1/9/9/9/9/9/9/9/3K5','7181 7050 8180'),[
   puzzle('hc2k4/9/P8/9/9/9/9/9/9/5K3','0201 1012 0100',420),
   puzzle('4k1ech/9/8P/6p2/9/9/9/9/9/3K5','8281 7072 8180',420)
  ]),
 floor(9,'Thí quân',
  '弃子引离',
  'Đổi Mã lấy Xe',
  'Đôi khi có thể cho đối thủ ăn quân đang chiếu. Hãy tính thêm một lượt để thấy Xe Đen bị kéo đến chỗ Xe Đỏ bắt được.',
  line('3akar2/4h3R/9/5H3/9/9/9/9/9/3K5','5361 6061 8161'),[
   puzzle('2raka3/1R2h4/9/3H5/9/9/9/9/9/5K3','3321 2021 1121',500),
   puzzle('2raka3/R3h4/9/1H4p2/9/9/9/9/9/5K3','1321 2021 0121',500)
  ]),
 floor(10,'Lộ mặt tướng',
  '白脸将',
  'Tướng giữ một cột, Xe hoặc Pháo chiếu bên cạnh',
  'Hai Tướng không được nhìn thẳng nhau. Khi cột của Tướng Đỏ đã thông, Tướng Đen không thể chạy vào đó. Dùng Xe hoặc Pháo khóa đường còn lại.',
  line('5k3/9/5P3/7C1/9/9/9/9/9/4K4','7353'),[
   puzzle('3k5/9/9/2R6/9/9/9/9/9/4K4','2333'),
   puzzle('1C2ka3/9/9/3H5/9/9/9/9/9/3K5','3321 4041 1011')
  ],line('3k2e2/8r/9/p1R3p1r/9/1c7/P5P2/2H3HC1/9/2EAK4','2333')),
 floor(11,'Song xa thác',
  '双车错',
  'Hai Xe chia nhau đường chiếu và đường thoát',
  'Một Xe giữ hàng ngay trước mặt Tướng, Xe kia chiếu ngang hàng đáy. Khi Tướng bị ép sang bên, hai Xe cũng có thể chia nhau giữ hai cột dọc.',
  line('4k4/7R1/9/9/9/1R7/9/9/9/5K3','1510'),[
   puzzle('4k4/2R6/9/9/9/9/6R2/9/9/3K5','6660'),
   puzzle('4k4/4a1R2/9/9/9/3R5/9/9/9/3K5','6160 4150 3545')
  ]),
 floor(12,'Xe đuổi',
  '抽屉杀',
  'Xe tiến lùi trên cột có Tướng bảo vệ',
  'Đặt Xe trên cột của Tướng mình để Tướng địch không thể ăn Xe. Chiếu ngang rồi kéo Xe theo Tướng, để Pháo phía sau giữ đường lui.',
  line('2Chhk3/4R4/5c3/9/9/9/9/9/9/4K4','4140 5051 4041'),[
   puzzle('4RhC2/3k5/3c5/9/9/9/9/9/9/4K4','4041'),
   puzzle('3khhC2/4R4/3c5/9/9/9/9/9/9/4K4','4140 3031 4041')
  ]),
 floor(13,'Cắt cổ',
  '大刀剜心',
  'Phá Sĩ giữa rồi đưa Xe thứ hai vào',
  'Sĩ ở giữa cung thường che đường tấn công. Hãy ăn Sĩ, kể cả khi phải thí Xe. Khi Tướng chạy hoặc Sĩ bên cạnh ăn lại, dùng Xe thứ hai chiếu bí.',
  line('3akh3/2R1a4/2R6/9/9/9/9/9/9/4K4','2141 3041 2220'),[
   puzzle('4k4/4a1R1R/9/9/9/9/9/9/9/3K5','6141 4050 8151'),
   puzzle('3hka3/4a1R1R/9/9/9/9/9/9/9/4K4','6141 5041 8180')
  ]),
 floor(14,'Tam xa công sĩ',
  '三车闹士',
  'Hai Tốt trong cung tiếp sức cho Xe',
  'Tốt qua sông đi ngang được nên rất mạnh khi áp sát cung. Dùng hai Tốt giữ hai bên, rồi phối hợp với Xe để phá đôi Sĩ.',
  line('3ak4/3PaP2R/7h1/9/9/9/9/9/9/5K3','5141 3041 8141'),[
   puzzle('4ka3/R2PaP3/1h7/9/9/9/9/9/9/3K5','3141 5041 0141'),
   puzzle('4k4/Rh1PaP3/4e4/9/9/9/9/9/9/4K4','0100 4130 3141')
  ]),
 floor(15,'Thiết môn xuyên',
  '铁门栓',
  'Pháo giữa ghim Sĩ và Tượng, Xe chiếu đáy',
  'Khi trước Pháo có hai quân che Tướng, quân này đi thì quân kia thành ngòi. Đưa Xe xuống hàng đáy để chiếu khi chúng không thể ra đỡ.',
  line('4k4/4a4/4e4/1R7/9/4C4/9/9/9/3K5','1310'),[
   puzzle('4k4/4a4/4e4/9/6R2/9/4C4/9/9/5K3','6460'),
   puzzle('4k4/R2ha4/4e4/9/9/9/4C4/9/9/3K5','0100 3110 0010')
  ],line('2e1k4/c3a2h1/4e4/p1p5r/6R2/9/P1P1C1P2/2H3HC1/4A4/2E2K3','6460')),
 floor(16,'Trùng pháo',
  '重炮',
  'Pháo gần Tướng làm ngòi cho Pháo sau',
  'Xếp hai Pháo trên cột giữa, cùng hướng về Tướng. Nếu Đen chèn một quân trước cả hai, chính quân ấy lại làm ngòi cho Pháo gần.',
  line('3aka3/9/9/9/4C4/9/7C1/9/9/3K5','7646'),[
   puzzle('3aka3/9/9/4C4/9/9/6C2/9/9/5K3','6646'),
   puzzle('3k1a3/9/R8/6C2/9/4C4/9/9/9/5K3','0232 3040 6343')
  ]),
 floor(17,'Trùng pháo sườn',
  '肋道重炮',
  'Chồng hai Pháo trên cột cạnh cung',
  'Khi Tướng dạt sang mép cung, hãy nhìn dọc cột đó. Xếp hai Pháo cùng cột sau khi khóa đường quay về giữa.',
  line('5k3/9/7C1/9/9/9/5C3/9/9/4K4','7252'),[
   puzzle('3k5/9/9/3C5/9/9/6C2/9/9/4K4','6636'),
   puzzle('4k4/4a4/9/3H2C2/9/3C5/9/9/9/5K3','3321 4030 6333')
  ]),
 floor(18,'Trùng pháo đáy',
  '底线重炮',
  'Hai Pháo cùng chiếu theo hàng ngang cuối bàn',
  'Tìm đường đưa cả hai Pháo xuống hàng đáy bên Đen. Pháo ở xa bắn qua Pháo gần, còn quân hỗ trợ chặn đường Tướng bước lên.',
  line('5k1C1/1R7/9/9/9/8C/9/9/9/4K4','8580'),[
   puzzle('1C1k5/8R/9/C8/9/9/9/9/9/4K4','0300'),
   puzzle('C3k4/3h5/R8/1C7/9/9/9/9/9/5K3','0242 4030 1310')
  ]),
 floor(19,'Muộn cung pháo',
  '闷宫炮',
  'Mượn Sĩ đối phương làm ngòi',
  'Khi cửa cung bị quân Đen lấp kín, Tướng không có chỗ tránh. Đưa Pháo xuống đáy, dùng Sĩ đứng cạnh Tướng làm ngòi để chiếu.',
  line('3aka3/4c4/9/9/6C2/9/9/9/9/3K5','6460'),[
   puzzle('3aka3/4c4/9/1C7/9/9/9/9/9/5K3','1310'),
   puzzle('2eaka3/4c4/9/8C/9/9/9/9/9/3K5','8380')
  ]),
 floor(20,'Thiên địa pháo',
  '天地炮',
  'Hai Pháo ghim theo hai hướng, Xe kết thúc',
  'Pháo giữa nhìn thẳng vào cung, Pháo đáy nhìn ngang qua hàng phòng thủ. Khi Sĩ và Tượng không thể rời vị trí an toàn, hãy đưa Xe vào chiếu.',
  line('C1eak4/4a4/4e3R/9/9/4C4/9/9/9/3K5','8280'),[
   puzzle('4kae1C/4a4/4e4/1R7/9/9/4C4/9/9/5K3','1310'),
   puzzle('4kae1C/3ha1R2/4e4/9/9/9/4C4/9/9/3K5','6141 4030 4140')
  ],line('4kae1C/c3a4/3he4/pRr3p2/9/9/P1P1C1P2/2H3H2/4A4/2E2K3','1310')),
 floor(21,'Pháo kẹp Xe',
  '夹车炮',
  'Xe rời giữa hai Pháo để mở hàng',
  'Hai Pháo đứng cùng hàng với Xe ở giữa. Đưa Xe xuống đáy chiếu, đồng thời để hai Pháo chồng lên nhau khóa hàng phía trước.',
  line('4k4/4a1CRC/9/9/9/9/9/9/9/5K3','7170 4150 7050'),[
   puzzle('4k4/CRC6/9/9/9/9/9/9/9/5K3','1110'),
   puzzle('4k4/CRC1h4/9/9/9/9/9/9/9/5K3','1110 4120 1020')
  ]),
 floor(22,'Song pháo',
  '双杯献酒',
  'Phá Tượng đáy rồi chiếu ngạt',
  'Một Pháo có thể nhảy qua ngòi để ăn Tượng ở hàng đáy. Nếu Đen ăn lại, hãy xem Pháo thứ hai có thể chiếm đúng điểm đó và chiếu tiếp không.',
  line('CheHka3/4h2R1/9/2p6/9/2C6/9/9/9/3K5','0020 4120 2520'),[
   puzzle('3akaehC/4c4/9/9/9/6C2/9/9/9/5K3','8060'),
   puzzle('3akHehC/1R2h4/9/6p2/9/6C2/9/9/9/5K3','8060 4160 6560')
  ]),
 floor(23,'Ngọa tào mã',
  '卧槽马',
  'Mã chiếu từ bên hông cung',
  'Đưa Mã tới điểm cách Tướng hai cột và một hàng để chiếu. Khi Tướng phải ra khỏi chỗ kín, dùng Xe cắt đường chạy.',
  line('R2ak4/9/9/5H3/9/9/9/9/9/5K3','5361 4041 0001'),[
   puzzle('4ka3/9/6R2/3H5/9/9/9/9/9/3K5','3321 4041 6261'),
   puzzle('4k4/4h4/R8/1H7/9/9/9/9/9/5K3','1321 4030 0232')
  ]),
 floor(24,'Quải giác mã',
  '挂角马',
  'Mã nhảy vào góc cung để chiếu',
  'Từ góc ngoài của cung, Mã chiếu chéo tới Tướng ở giữa hàng đáy. Quan sát hướng Tướng chạy để đánh ngang bằng Xe hoặc đánh dọc bằng Pháo.',
  line('3ak4/1R7/9/5H3/9/9/9/9/9/3K5','5332 4050 1151'),[
   puzzle('4ka3/7R1/9/3H5/9/9/9/9/9/5K3','3352 4030 7131'),
   puzzle('4k4/7R1/3a5/CH7/9/9/9/9/9/3K5','1332 4030 0333')
  ]),
 floor(25,'Mã hậu pháo',
  '马后炮',
  'Mã khóa hai bên và làm ngòi cho Pháo',
  'Đặt Mã cách Tướng hai bước trên một đường thẳng. Mã giữ hai ô cạnh Tướng, Pháo đứng sau Mã và chiếu qua đúng một ngòi.',
  line('4k4/9/4H4/7C1/9/9/9/9/9/3K5','7343'),[
   puzzle('4k4/9/4H4/9/9/6C2/9/9/9/3K5','6545'),
   puzzle('4k4/5P3/3a5/CH7/9/9/9/9/9/3K5','1332 4030 0333')
  ],line('3ak1e2/c8/1h2H4/p5p1r/9/6C2/P1P3P2/2H4R1/4A4/2EK5','6545')),
 floor(26,'Song mã ẩm tuyền / Song mã',
  '双马饮泉',
  'Một Mã khóa lối, một Mã chiếu',
  'Dùng Mã đầu tiên ép Tướng ra khỏi hàng đáy. Giữ Mã ấy để cắt đường về, rồi nhảy Mã thứ hai tới điểm chiếu.',
  line('3ak2H1/2P6/9/5H3/9/9/9/9/9/5K3','5361 4041 7062'),[
   puzzle('1H2ka3/6P2/9/3H5/9/9/9/9/9/3K5','3321 4041 1022'),
   puzzle('1H2ka3/5h3/9/3H5/9/9/9/9/9/3K5','3321 4041 1022')
  ]),
 floor(27,'Kim câu mã',
  '金钩马',
  'Nhử Sĩ rời giữa cung trước khi nhảy Mã',
  'Nếu vào góc cung quá sớm, Mã có thể bị Sĩ ăn. Hãy thí Xe hoặc Tốt để kéo Sĩ ra, rồi mới dùng Mã chiếu.',
  line('3ak4/4aP1R1/9/7H1/9/9/9/9/9/5K3','5150 4150 7352'),[
   puzzle('4ka3/2RPa4/2h6/1H7/9/9/9/9/9/3K5','3130 4130 1332'),
   puzzle('4kh3/2R1a4/9/1H7/9/3R5/9/9/9/3K5','3530 4130 1332')
  ]),
 floor(28,'Bát giác mã',
  '八角马',
  'Mã ở góc cung giữ các điểm quanh Tướng',
  'Mã ở góc ngoài của cung có thể nhìn tới tám điểm khi không bị cản chân. Giữ Mã tại đó để khóa lối thoát, rồi đưa Xe đến chiếu.',
  line('4k4/3Ra4/3H5/9/9/9/9/9/9/4K4','3141 4050 4151'),[
   puzzle('3k5/9/5Hh2/9/6R2/9/9/9/9/5K3','6434'),
   puzzle('4k4/4aR3/5H3/9/9/9/9/9/9/4K4','5141 4030 4131')
  ]),
 floor(29,'Mã câu cá',
  '钓鱼马',
  'Mã đứng hàng thứ ba giữ hai lối trong cung',
  'Đếm từ đáy bên Đen, đặt Mã ở hàng thứ ba, sát bên cung. Mã giữ một góc và điểm giữa cung để Xe có thể ép sát Tướng.',
  line('4k4/9/4e1H1R/9/9/9/9/9/9/5K3','8280 4260 8060'),[
   puzzle('4ka3/9/2H6/9/9/1R7/9/9/9/5K3','1510'),
   puzzle('4k4/R3a4/2H6/9/9/9/9/9/9/3K5','0100 4130 0030')
  ]),
 floor(30,'Hổ hình mã',
  '高钓马',
  'Mã lùi một hàng vẫn giữ cửa cung',
  'Từ hàng thứ tư tính từ đáy Đen, Mã khống chế điểm ngay trước Tướng ở mép cung. Để Mã giữ nguyên chỗ, dùng Xe chiếu theo hướng còn trống.',
  line('5k3/9/9/6H2/R8/9/9/9/9/3K5','0400'),[
   puzzle('3k5/9/9/2H3R2/9/9/9/9/9/5K3','6360'),
   puzzle('4k4/9/R3e4/2H6/9/9/9/9/9/4K4','0242 4030 4232')
  ],line('3k2e2/c3a4/3h5/p1H1p1R1r/9/9/P1P3P2/2H4C1/4A4/2E2K3','6360')),
 floor(31,'Mã chiếu rút',
  '闪马将',
  'Rút Xe khỏi chân Mã',
  'Mã đã ở đúng tầm nhưng bị Xe nhà cản chân. Dời Xe để Mã chiếu và dùng chính Xe giữ lối chạy của Tướng.',
  line('3ak4/5RH2/9/9/9/9/9/9/9/5K3','5111'),[
   puzzle('4k4/2HR5/9/9/9/9/9/9/9/3K5','3151'),
   puzzle('4k4/2HRh4/9/9/9/9/9/9/9/4K4','3132 4050 3252')
  ]),
 floor(32,'Muộn sát',
  '闷杀',
  'Mã chiếu khi quân Đen tự bịt cửa',
  'Nhìn xem Tướng có bị Sĩ và quân nhà bao quanh không. Nhảy Mã đến điểm chiếu có chân trống mà Đen không thể chặn.',
  line('H2aka3/4h4/9/9/9/9/9/9/9/3K5','0021'),[
   puzzle('H2aka3/4h4/9/9/9/9/9/9/9/3K5','0021'),
   puzzle('2Haka3/4h4/9/9/9/9/9/9/9/5K3','2032')
  ]),
 floor(33,'Song quỷ xao môn',
  '双鬼拍门',
  'Hai Tốt áp sát hai bên cửa cung',
  'Hai Tốt giữ hai cột sườn khiến Tướng khó lách sang bên. Chọn Tốt có quân bảo vệ để bước vào chiếu, giữ Tốt còn lại che đường thoát.',
  line('4k4/3P1P3/9/9/9/9/9/9/9/5K3','5141'),[
   puzzle('4k4/3PaP3/9/9/9/9/9/9/9/3K5','3141'),
   puzzle('3ak4/3P1P3/9/9/9/9/9/9/9/3K5','3130')
  ]),
 floor(34,'Thái giám đuổi vua',
  '太监追皇帝',
  'Tốt tiến từng bước có quân bảo vệ',
  'Tốt không thể lùi nên hãy tính trước chỗ đứng kế tiếp. Nhờ Tướng hoặc Xe bảo vệ, Tốt có thể đuổi Tướng đối phương đến tận đáy.',
  line('9/5k3/9/5P3/9/4R4/9/9/9/5K3','5352 5150 5251'),[
   puzzle('9/3k5/9/3P5/9/4R4/9/9/9/3K5','3332 3130 3231'),
   puzzle('3k5/4h4/3P5/9/9/3R5/9/9/9/5K3','3231 3040 3130')
  ]),
 floor(35,'Tốt trung cung',
  '小鬼坐龙庭',
  'Tốt ở tâm cung giữ ba điểm',
  'Tốt ở giữa cung địch có thể ăn tới trước và sang hai bên. Đừng vội dời Tốt, hãy dùng Xe đánh vào đường Tướng còn đứng.',
  line('5k3/4P4/1h7/1R7/9/9/9/9/9/3K5','1353'),[
   puzzle('3k5/4P4/6h2/9/9/6R2/9/9/9/5K3','6535'),
   puzzle('3k5/4P4/3aR4/9/9/9/9/9/9/3K5','4232')
  ],line('4kae2/c2PaP3/1h7/p3p1p1r/9/9/PRP3P2/2H3HC1/4A4/2EK5','3141')),
 floor(36,'Song tướng / Chiếu đôi',
  '双将',
  'Một nước tạo hai đường chiếu',
  'Xe rời chân Mã và đồng thời tự chiếu Tướng. Đen phải hóa giải cả hai đòn trong một lượt nên chỉ đỡ một đường là chưa đủ.',
  line('4k4/4aRH2/3a5/9/9/9/9/9/9/5K3','5150'),[
   puzzle('3ak4/2HRa4/9/9/9/9/9/9/9/3K5','3130'),
   puzzle('4k4/2HRa4/5a3/9/9/9/9/9/9/3K5','3130')
  ]),
 floor(37,'Vây khốn hết nước',
  '困毙',
  'Đi một nước chờ để khóa lối cuối cùng',
  'Trong cờ tướng, bên đến lượt mà không có nước hợp lệ sẽ thua dù không bị chiếu. Hãy đếm các lối Tướng có thể đi rồi khóa điểm cuối mà không chiếu.',
  line('5k3/9/5P3/9/9/9/9/9/9/3K5','3949'),[
   puzzle('3k5/9/9/9/9/4R4/9/9/9/5K3','4541',0,true),
   puzzle('3k5/9/3P5/9/9/9/9/9/9/3K5','3949',0,true)
  ]),
 floor(38,'Xe thắng Mã',
  '单车胜单马',
  'Dồn Mã và Tướng vào cùng một hàng',
  'Ở tàn cuộc, hãy tìm lúc Mã đứng xa Tướng và không được bảo vệ. Chiếu xiên bằng Xe để Tướng tránh đi rồi ăn Mã, đưa về thế Xe đấu Tướng trơ.',
  line('1h2k4/9/9/9/9/7R1/9/9/9/5K3','7570 4041 7010'),[
   puzzle('4k1h2/9/9/9/9/9/2R6/9/9/3K5','2620 4041 2060',420),
   puzzle('1h2k4/9/9/9/7R1/9/9/9/9/5K3','7470 4041 7010',420)
  ]),
 floor(39,'Tổng hợp · Mã dẫn Pháo',
  '马炮联攻',
  'Mã ép Tướng, Pháo chặn lối',
  'Mở đầu bằng một nước Ngọa tào mã. Sau khi Tướng chạy, tìm ngòi ngay trên hàng mới hoặc xếp hai Pháo vào cột sườn.',
  line('3ak3C/9/9/5H3/9/9/9/9/9/5K3','5361 4041 8081'),[
   puzzle('C3ka3/9/9/3H5/9/9/9/9/9/3K5','3321 4041 0001'),
   puzzle('4k4/4h4/9/3H2C2/9/3C5/9/9/9/5K3','3321 4030 6333')
  ]),
 floor(40,'Tổng hợp · Phá cung',
  '破宫绝杀',
  'Phá quân giữ cung rồi chiếu dứt điểm',
  'Nhìn xem Sĩ giữa đang che cho Tướng hay đang bị Pháo ghim. Dùng Xe mở cửa, rồi chọn Xe hoặc Mã kết thúc theo vị trí mới của Sĩ.',
  line('3hk4/4a1R2/9/7H1/9/9/9/5R3/9/5K3','5750 4150 7352'),[
   puzzle('4kae1C/3ha1R2/4e4/9/9/9/4C4/9/9/4K4','6141 4030 4140'),
   puzzle('4khe2/2R1a4/9/1H7/9/9/3R5/9/9/3K5','3630 4130 1332')
  ],line('4khe2/c1R1a4/1h7/pH2p1p1r/9/9/P1PR2P2/2H4C1/4A4/2EK5','3630'))
]
