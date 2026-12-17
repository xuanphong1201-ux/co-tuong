import {initial} from './rules.js'
import {puzzles} from './tutorial.js'
const bosses=['Thạch Vệ','Trúc Kiếm','Hồ Ly','Thiết Ngưu','Hỏa Long Tướng','Lam Điểu','Bạch Hổ','Lôi Công','Thiên Lang','Băng Hậu','Mộc Linh','Xích Ưng','Độc Vương','Quỷ Diện','Phong Thần','Ảnh Kiếm','Hắc Kỵ','Thủy Quân','Hồng Liên','Kim Sư','Ngân Hồ','Vân Long','Ngọc Cơ','Minh Vương','Huyền Vũ','Thiên Ưng','Chu Tước','Bạch Long','Ma Tôn','Thiên Đế']
export const floors=bosses.map((name,i)=>{
 const n=i+1,level=Math.floor(i/6),scale=.72+(i%6)*.064
 const puzzle=n%5===0&&n<30?puzzles[[0,3,6,8,9][n/5-1]]:null
 const limit=n%6===4&&!puzzle?90-level*6:0
 const handicap=n%6===3&&!puzzle
 const b=puzzle?puzzle.b:initial()
 if(handicap){b[54]=0;if(level>=2)b[62]=0}
 const goal=puzzle?'Chiếu bí trong '+(puzzle.line.length===1?1:2)+' nước':limit?'Thắng trong '+limit+' nước':handicap?'Xuất trận thiếu '+(level>=2?2:1)+' Tốt':'Đánh bại thủ lĩnh'
 return {name,n,b,level,scale,goal,limit,puzzle}
})
export function stars(helps,turns,puzzle){
 if(helps>=2)return 1
 return !helps&&(puzzle||turns<=60)?3:2
}
