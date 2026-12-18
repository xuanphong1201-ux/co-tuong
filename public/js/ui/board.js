import {x,y,glyph,check,legal,names,color} from '../rules.js'
import {burst} from '../effects.js'
import {sound,vibrate} from '../audio.js'

const W=940,H=1040,TAU=Math.PI*2
const brush="'STKaiti','KaiTi','Kaiti SC','Noto Serif SC',serif"
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const smooth=t=>t*t*(3-2*t)
// Relative impact above the baseline pawn hit, indexed by the victim.
const weight=[0,1,.22,.26,1,.67,.61,0]

function circle(c,a,b,r,fill,stroke,width=2){
 c.beginPath();c.arc(a,b,r,0,TAU)
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function segment(c,a,b,u,v,col,w=2){
 c.beginPath();c.moveTo(a,b);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=w;c.stroke()
}
function gradient(g,...colors){
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
 return g
}
function layer(width,height,scale){
 const el=document.createElement('canvas')
 el.width=Math.round(width*scale);el.height=Math.round(height*scale)
 const c=el.getContext('2d')
 c.setTransform(el.width/width,0,0,el.height/height,0,0)
 return {el,c}
}
function grain(c,jade){
 // A fixed seed keeps the veins in place across resizes.
 let seed=173
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 c.save()
 for(let i=0;i<470;i++){
  const v=random()*1120-40,phase=random()*6
  c.beginPath()
  for(let u=-10;u<=970;u+=20){
   const wave=8*Math.sin(u*.008+v*.017)+3*Math.cos(u*.021-v*.035)+Math.sin(phase+u*.037)
   const knot=17*Math.exp(-(((u-650)/135)**2+((v-265)/60)**2))
   c.lineTo(u,v+wave*(jade?2:1)+knot+random()*1.3)
  }
  c.lineWidth=random()**3*6+.55
  c.strokeStyle=i%3?'#3e1408':'#fffbce';c.globalAlpha=random()*.082;c.stroke()
 }
 c.globalAlpha=.085
 for(let i=0;i<12500;i++){
  c.fillStyle=i%2?'#190a04':'#fff2cb';c.fillRect(random()*W,random()*H,random()*3+1,1.3)
 }
 c.restore()
}
function river(c){
 c.save();c.translate(70,470)
 c.beginPath();c.rect(0,0,800,100);c.clip()
 c.fillStyle=gradient(c.createLinearGradient(0,0,0,100),'#06222a','#287376','#11424c','#246367','#061c25')
 c.fillRect(0,0,800,100)
 // Nested wave crests and scattered ripples along both banks.
 for(let row=0;row<2;row++){
  c.save()
  if(row){c.translate(800,100);c.rotate(Math.PI)}
  c.strokeStyle='#a6f3ce54';c.lineWidth=1.65
  for(let i=0;i<12;i++)for(let r=13;r<37;r+=7){
   c.beginPath();c.arc(i*72, -12,r,0,Math.PI);c.stroke()
  }
  for(let i=1;i<62;i++){
   const a=i*137%800,b=5+(i*43)%77
   segment(c,a,b,a+8+i%25,b-1,'#afffeb25',2)
  }
  c.restore()
 }
 c.textAlign='center';c.shadowColor='#031523';c.shadowBlur=5;c.shadowOffsetY=3
 c.font='bold 64px '+brush;c.fillStyle='#fff1bd'
 for(const [a,t] of [[108,'楚'],[202,'河'],[598,'漢'],[692,'界']])c.fillText(t,a,70)
 c.font='bold 29px "Noto Serif","Times New Roman",serif';c.fillStyle='#fff4cf'
 c.fillText('Sông Sở · Hán Giới',400,60,270)
 for(const b of [18,84]){
  const gold='#ffd883'
  segment(c,320,b,385,b,gold,1.4);segment(c,415,b,480,b,gold,1.4)
  c.save();c.translate(400,b);c.rotate(Math.PI/4);c.fillStyle=gold;c.fillRect(-5,-5,10,10);c.restore()
 }
 c.restore()
}
function grid(c,jade){
 c.save();c.translate(70,70)
 c.beginPath()
 const line=(a,b,u,v)=>{c.moveTo(a,b);c.lineTo(u,v)}
 for(let i=0;i<10;i++){
  const n=i*100
  line(0,n,800,n)
  if(i<9){
   line(n,0,n,400);line(n,500,n,900)
   if(i===0||i===8)line(n,400,n,500)
  }
 }
 for(const a of [0,700]){
  line(300,a,500,a+200);line(500,a,300,a+200)
 }
 for(const j of [19,25,27,29,31,33,35,54,56,58,60,62,64,70]){
  for(const dx of [-1,1])for(const dy of [-1,1]){
   const a=x(j)*100+dx*8,b=y(j)*100+dy*8
   if(a<0||a>800)continue
   c.moveTo(a+dx*15,b);c.lineTo(a,b);c.lineTo(a,b+dy*15)
  }
 }
 c.rect(-8,-8,816,916)
 c.lineWidth=5.8;c.strokeStyle=jade?'#cdffe777':'#ffe6a497';c.stroke()
 c.lineWidth=3.2;c.strokeStyle=jade?'#103d36':'#522910';c.stroke()
 c.restore()
}
function surface(scale,jade){
 const {el,c}=layer(W,H,scale)
 const metal=gradient(c.createLinearGradient(30,0,810,H),'#ad5d20','#fff1aa','#b47331','#ffdf8b','#91501e','#ffe296','#b47429')
 const frame=(d,paint)=>{c.fillStyle=paint;c.fillRect(d,d,W-2*d,H-2*d)}
 frame(0,metal)
 frame(5,gradient(c.createLinearGradient(0,0,0,H),'#9d5332','#481910','#652b1c','#260e0a'))
 frame(17,metal);frame(21,'#270e09')
 frame(25,gradient(c.createRadialGradient(430,435,30,470,520,680),
  ...(jade?['#9fd1b4','#71b79f','#418876','#1b4a46']:['#f3c57d','#e7ac63','#ca8143','#874022'])))
 grain(c,jade)
 for(let i=0;i<22;i++){
  c.strokeStyle='rgba(32,9,5,'+(.15*(1-i/22)**2)+')';c.lineWidth=1.6
  c.strokeRect(25+i,25+i,W-50-i*2,H-50-i*2)
 }
 river(c);grid(c,jade)
 for(const dx of [1,-1])for(const dy of [1,-1]){
  c.save();c.translate(dx<0?W:0,dy<0?H:0);c.scale(dx,dy)
  c.fillStyle='#481b0f'
  c.beginPath();c.moveTo(6,6);c.lineTo(92,6);c.lineTo(6,92);c.fill()
  c.beginPath()
  for(let i=0;i<2;i++){
   c.moveTo(10,120);c.lineTo(10,10);c.lineTo(82,10);c.lineTo(82,21)
   c.lineTo(54,21);c.lineTo(54,33);c.lineTo(32,33);c.lineTo(32,20);c.lineTo(42,20)
   c.transform(0,1,1,0,0,0)
  }
  c.strokeStyle='#ffda81';c.lineWidth=3;c.stroke()
  circle(c,21,21,5,'#e49945','#ffec9d')
  c.restore()
 }
 return el
}

// Silhouettes in a 56-unit square. Even-odd cutouts stay open at phone sizes.
const symbols=[
 null,
 // Winged battle helmet
 'M-27 -21 Q-22 -9 -12 -11 Q-8 -17 -3 -18 L0 -27 4 -18 Q10 -16 13 -11 Q22 -10 27 -21 Q26 -6 17 -3 L21 2 16 3 21 17 8 25 8 10 13 5 4 7 0 18 -4 7 -13 5 -8 10 -8 25 -21 17 -16 3 -21 2 -17 -3 Q-26 -6 -27 -21 Z M0 -13 L4 -6 0 0 -4 -6 Z',
 // Folding fan
 'M-28 -8 Q0 -34 28 -8 L7 12 2 12 9 21 5 25 0 18 -5 25 -9 21 -2 12 -7 12 Z M-18 -9 L-12 -13 -4 7 Z M-3 -15 H3 L0 7 Z M12 -13 L18 -9 4 7 Z',
 // Elephant in profile with a curling trunk, ear and saddle blanket
 'M-19 -9 Q-13 -22 -3 -16 L4 -13 Q27 -17 27 3 L25 20 H15 L13 9 5 10 3 20 H-7 L-8 4 -12 5 Q-13 20 -22 18 Q-30 17 -27 7 L-23 8 Q-23 14 -20 11 Q-19 9 -20 1 Z M-16 -6 A2 2 0 1 0 -12 -6 A2 2 0 1 0 -16 -6 M-7 -12 Q7 -14 0 1 Q-7 1 -7 -12 Z M6 -10 V0 L13 4 20 0 V-8 L16 -9 V-3 L13 -1 10 -3 V-10 Z',
 // Chariot with pennant, drawbar and two wheels
 'M-21 -21 H-17 L1 -16 -17 -10 V-5 H9 L15 -14 H26 V-9 H19 L11 6 H-19 L-26 -5 H-21 Z M-20 16 A8 8 0 1 0 -4 16 A8 8 0 1 0 -20 16 M-15 16 A3 3 0 1 0 -9 16 A3 3 0 1 0 -15 16 M1 16 A8 8 0 1 0 17 16 A8 8 0 1 0 1 16 M6 16 A3 3 0 1 0 12 16 A3 3 0 1 0 6 16',
 // Cannon on a wheeled carriage
 'M-20 0 L-13 -16 -7 -13 -7 -10 14 -5 Q26 -1 19 11 L26 15 24 21 12 16 A14 14 0 0 0 -9 2 L-14 0 -15 2 Z M-12 14 A11 11 0 1 0 10 14 A11 11 0 1 0 -12 14 M-5 14 A4 4 0 1 0 3 14 A4 4 0 1 0 -5 14 M-27 -22 L-20 -15 -24 -13 Z M-25 -8 L-31 -6 -27 -3 Z',
 // Horse in profile
 'M-19 22 Q-17 12 -6 5 L-3 -2 -15 5 Q-21 7 -25 -2 L-14 -17 -14 -26 -6 -20 Q12 -23 20 -9 L12 -10 Q22 -5 24 6 L16 2 22 22 Z M-15 -10 L-8 -13 -10 -8 Z M-2 -15 Q11 -10 10 13 L5 6 Q6 -7 -2 -15 Z',
 // Spear and knotted streamer
 'M0 -28 L12 -6 4 -3 4 0 Q13 -6 24 2 L18 4 22 11 Q9 4 4 8 V26 H-4 V7 Q-14 6 -22 15 L-20 6 -26 5 Q-17 -4 -4 0 V-3 L-12 -6 Z M0 -19 L-3 -8 0 -6 Z'
]
const paths=[]
function emblem(c,type,paint,shade){
 const path=paths[type]??=new Path2D(symbols[type])
 c.save()
 c.lineJoin='round';c.lineWidth=3;c.strokeStyle=shade;c.stroke(path)
 c.translate(0,1.8);c.fillStyle='#93501c';c.fill(path,'evenodd')
 c.translate(0,-2.8);c.fillStyle='#fffbd4';c.fill(path,'evenodd')
 c.translate(0,1);c.fillStyle=paint;c.fill(path,'evenodd')
 c.restore()
}
function woodGrain(c,type){
 // Curving growth rings, fine fibres and a knot off the centre of the face.
 c.save();c.beginPath();c.arc(0,0,39,0,TAU);c.clip()
 c.rotate(-.32+type*.09)
 let seed=type*337
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<125;i++){
  const h=rnd()*90-45
  c.beginPath()
  for(let a=-42;a<=42;a+=2){
   const knot=11*Math.exp(-(((a-21)/14)**2+((h+14)/12)**2))
   c.lineTo(a,h+knot+2*Math.sin(h*.15+a*.066)+rnd()*.6)
  }
  c.lineWidth=.35+rnd()**4*2.5
  c.strokeStyle=i%3?'#82320c24':'#ffffd657';c.stroke()
 }
 c.restore()
}
function stone(c,red){
 const face=gradient(c.createRadialGradient(-6,-16,1,0,0,41),
  ...(red?['#f84530','#cb1220','#9a0415','#620519','#ff5830']:['#19515a','#0b3037','#061523','#040913','#17a9a7']))
 circle(c,0,0,40,face)
 c.save();c.beginPath();c.arc(0,0,39,0,TAU);c.clip()
 // Translucent inclusions near the lower lip, behind the carving.
 const light=red?'#ff8435':'#48ffe9'
 for(let i=0;i<12;i++){
  c.beginPath();c.moveTo(-43,6+i*3)
  c.bezierCurveTo(-4,57-i*2,17,9+i*4,44,-3+i)
  c.strokeStyle=light;c.lineWidth=1+i%4;c.globalAlpha=.027+i%3*.018;c.stroke()
 }
 c.globalAlpha=1
 circle(c,8,36,34,gradient(c.createRadialGradient(8,36,0,8,36,34),light+'61',light+'00'))
 c.restore()
}
function trim(c,type,gold,shadow){
 const royal=type===1,major=type>=4&&type<=6
 circle(c,0,0,36,null,shadow,2.4)
 circle(c,0,.55,36,null,gold,royal?2.2:1.15)
 if(royal)circle(c,0,0,32.5,null,gold,1.4)
 // Punched dots, flanked lozenges and the general's jewelled crest.
 for(const sign of [-1,1]){
  c.save();c.scale(sign,1)
  for(const j of [-2,-1,1,2])circle(c,37.9*Math.cos(j*.26),37.9*Math.sin(j*.26),.9,gold)
  if(type!==7){
   const r=royal?6:major?4.2:2.2
   c.beginPath();c.moveTo(36-r,0);c.lineTo(36,-r*1.45);c.lineTo(36+r,0);c.lineTo(36,r*1.45);c.closePath()
   c.lineWidth=1.6;c.strokeStyle=shadow;c.stroke();c.fillStyle=gold;c.fill()
   if(major||royal){
    circle(c,36,0,1.6,shadow)
    for(const j of [-1,1]){
     c.beginPath();c.moveTo(34,j*5);c.quadraticCurveTo(30,j*9,29,j*16)
     c.quadraticCurveTo(35,j*10,34,j*5);c.fillStyle=gold;c.fill()
    }
   }
  }
  c.restore()
 }
 if(!royal)return
 c.beginPath()
 for(const [a,b] of [[-21,-39],[-12,-36],[-11,-43],[-5,-38],[0,-48],[5,-38],[11,-43],[12,-36],[21,-39],[13,-29],[0,-31],[-13,-29]])c.lineTo(a,b)
 c.closePath();c.strokeStyle=shadow;c.lineWidth=2;c.stroke();c.fillStyle=gold;c.fill()
 circle(c,0,-38,3.8,shadow,'#fff9bf',1.3)
 circle(c,-1,-39,1,'#fff3af')
}
function inscription(c,p,icons,wood,labels,shade){
 const type=Math.abs(p)
 const metal=gradient(c.createLinearGradient(-7,labels?-30:-25,5,labels?10:25),
  '#fffedc','#fff3ad','#ffd064','#fff0a1','#fdbb4a')
 c.textAlign='center';c.textBaseline='alphabetic'
 if(icons){
  c.save();c.translate(-3,labels?-10:2)
  const scale=labels?.75:1
  c.scale(scale,scale);emblem(c,type,metal,shade);c.restore()
  // Corner seal leaves the silhouette and the lower nameplate free.
  circle(c,23,-20,10.8,shade,'#ffdc83',1.6)
  c.font='bold 17px '+brush;c.fillStyle='#fff3bd'
  c.textBaseline='middle';c.fillText(glyph(p),23,-19.5,17)
 }else{
  const t=glyph(p),height=labels?39:53
  c.font='bold 64px '+brush
  const m=c.measureText(t)
  const k=height/(Math.max(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent,m.actualBoundingBoxLeft+m.actualBoundingBoxRight)||60)
  c.save();c.translate(0,labels?-9:1)
  c.scale(k,k)
  const a=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2||0,b=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2||22
  c.lineJoin='round';c.strokeStyle=wood?'#fff2bb':shade;c.lineWidth=3.8
  c.strokeText(t,a,b+1.5)
  c.fillStyle=wood?'#fff8d0':'#a85113';c.fillText(t,a,b+2.3)
  c.fillStyle=wood?'#45110a':'#fffde1';c.fillText(t,a,b-1.3)
  c.fillStyle=wood?(p>0?'#ac0c13':'#1c1411'):metal;c.fillText(t,a,b)
  c.restore()
 }
 if(!labels)return
 c.beginPath()
 for(const [a,b] of [[-44,10],[44,10],[42,25],[43,36],[32,41],[-32,41],[-43,36],[-42,25]])c.lineTo(a,b)
 c.closePath();c.strokeStyle=shade;c.lineWidth=3;c.stroke()
 c.fillStyle=gradient(c.createLinearGradient(0,12,0,36),'#fffac6','#ffdc84','#efb355');c.fill()
 c.textBaseline='middle';c.font='bold 29px Arial,sans-serif';c.fillStyle='#2b1005'
 c.fillText(names[type],0,26,80)
}
function token(scale,p,skin,labels,rotate){
 // Keep the 116-square sprite and (58,55) origin shared by the capture shards.
 const {el,c}=layer(116,116,scale)
 c.translate(58,55)
 const wood=skin==='wood',red=p>0,type=Math.abs(p)
 const shade=wood?'#662606':red?'#520516':'#001521'
 const gold=gradient(c.createLinearGradient(-25,-31,24,32),'#fff7ab','#df8c2b','#fff7b5','#e6a447','#fff9bd')
 const bevel=gradient(c.createLinearGradient(-46,0,46,0),'#411a08','#a75b1a','#ffcc66','#9d5017','#6a2e0d','#cc7921','#491b0a')
 const rim=gradient(c.createLinearGradient(-28,-34,30,34),'#fffacf','#ffcc5b','#b95c14','#fff29c','#b66721','#ffdb78','#fffbc3','#a25013')
 if(type===1)circle(c,0,0,57,gradient(c.createRadialGradient(0,0,43,0,0,57),'#fff9b8ed','#ffcb4a80','#ffcf5800'))
 circle(c,1,6,54,gradient(c.createRadialGradient(1,6,36,1,6,54),'#150200e0','#1707009e','#18040000'))
 circle(c,0,3,45.2,bevel,'#341309',1.6)
 circle(c,0,1,44.6,null,'#ffcd6799',1.1)
 c.translate(0,-3)
 circle(c,0,0,45.2,rim,'#491e09',1.6)
 circle(c,0,0,43.8,null,'#fff3ad',1.1)
 circle(c,0,0,40.8,shade,wood?'#954717':'#652709',1.9)
 circle(c,0,0,39.9,null,gold,1.1)
 if(wood){
  circle(c,0,0,39,gradient(c.createRadialGradient(-11,-16,2,0,0,41),'#ffedbb','#ffda92','#ecad5c','#c4823d'))
  woodGrain(c,type)
 }else stone(c,red)
 c.save()
 if(rotate&&p<0)c.rotate(Math.PI)
 trim(c,type,wood?(red?'#b82c17':'#483221'):gold,wood?'#ffdc8c':shade)
 inscription(c,p,skin==='icons'&&labels,wood,labels,shade)
 c.restore()
 // Reflections stay fixed to the light source even for face-to-face play.
 c.beginPath();c.arc(0,0,38.6,3.33,5.38);c.quadraticCurveTo(-23,-14,-38,-7)
 c.fillStyle=gradient(c.createLinearGradient(-19,-34,-10,-15),'#fffef355','#ffffff00');c.fill()
 c.beginPath();c.arc(0,0,43,3.68,4.52);c.strokeStyle='#fffde9e0';c.lineWidth=2.4;c.stroke()
 circle(c,-33,-28,2.2,'#fffdeb')
 return el
}

// A size is the backing resolution (CSS size × DPR), with extra sampling at
// small sizes. Bound old resize variants while sharing art across views.
const sprites=new Map()
function sprite(size,p,skin,labels,rotate=false){
 const pixels=Math.max(160,Math.ceil(size))
 const key=[pixels,p,skin,labels,rotate&&p<0].join('/')
 if(!sprites.has(key)){
  if(sprites.size>=144)sprites.delete(sprites.keys().next().value)
  sprites.set(key,token(pixels/116,p,skin,labels,rotate))
 }
 return sprites.get(key)
}
export function paintMiniatures(root,skin,labels=false){
 for(const el of root.querySelectorAll('canvas[data-piece]')){
  const pixels=Math.round(el.clientWidth*(window.devicePixelRatio||1))
  const src=sprite(pixels,+el.dataset.piece,skin,labels)
  el.width=el.height=pixels
  const ctx=el.getContext('2d')
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(src,0,0,pixels,pixels)
 }
}

const movement=[
 '',
 'Đi ngang hoặc dọc một bước trong cung. Hai Tướng không được nhìn thẳng nhau.',
 'Đi chéo một bước trong cung.',
 'Đi chéo hai bước, không qua sông. Điểm giữa phải trống.',
 'Đi ngang hoặc dọc bao nhiêu bước cũng được nếu đường trống.',
 'Đi thẳng như Xe. Khi ăn phải nhảy qua đúng một quân làm ngòi.',
 'Đi hình chữ L, một bước thẳng rồi một bước chéo ra xa. Bước thẳng không được bị chặn.',
 'Tiến một bước. Qua sông được đi ngang một bước, không được lùi.'
]
function pieceHelp(board){
 const {c,host}=board
 if(!c.addEventListener)return
 const tip=document.createElement('div')
 tip.className='piece-help'
 tip.setAttribute('role','tooltip')
 host.append(tip)
 let timer,hideTimer,active=null,pressed=false
 function clear(){
  clearTimeout(timer);clearTimeout(hideTimer)
  active=null;tip.hidden=true
 }
 function arm(e,down){
  const i=board.hit(e),p=board.state?.b[i]
  if(!down&&active===i)return
  clear()
  if(!p)return
  active=i
  timer=setTimeout(()=>{
   if(board.state?.b[i]!==p)return
   board.held=down
   tip.textContent=names[Math.abs(p)]+' '+color(Math.sign(p))+' · '+movement[Math.abs(p)]
   tip.style.top=board.point(i)[1]<H/2?'auto':'3%'
   tip.style.bottom=board.point(i)[1]<H/2?'3%':'auto'
   tip.hidden=false
   if(down)hideTimer=setTimeout(clear,4000)
  },down?520:380)
 }
 clear()
 c.addEventListener('pointerdown',e=>{
  pressed=true;board.held=false
  arm(e,true)
 })
 c.addEventListener('pointermove',e=>{
  if(pressed){if(active!==board.hit(e))clear()}
  else if(e.pointerType==='mouse')arm(e,false)
 })
 c.addEventListener('pointerup',()=>{pressed=false;if(!board.held)clear()})
 c.addEventListener('pointercancel',()=>{pressed=false;clear()})
 c.addEventListener('pointerleave',()=>{if(!board.held)clear()})
 c.addEventListener('contextmenu',e=>e.preventDefault())
 return clear
}

let paperCache
export class Board{
 constructor(host,opt,onTap,flip=false,rotate=false){
  host.innerHTML='<canvas tabindex="0" role="application" aria-label="Bàn cờ. Dùng phím mũi tên và Enter."></canvas><div class="water"></div><div class="marks" aria-hidden="true"></div><canvas class="fx"></canvas>'
  this.c=host.firstChild;this.fx=host.lastChild;this.opt=opt;this.flip=flip;this.rotate=rotate
  this.host=host
  this.marks=host.children[2]
  this.ctx=this.c.getContext('2d')
  this.hideHelp=pieceHelp(this)
  this.c.onclick=e=>{
   if(this.held){this.held=false;return}
   const i=this.hit(e)
   if(i!=null){this.cursor=null;onTap(i)}
  }
  this.c.onkeydown=e=>{
   const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-9,ArrowDown:9}[e.key]
   this.cursor??=85
   if(d){
    e.preventDefault()
    if(this.cursor+d>=0&&this.cursor+d<90&&!(d===1&&x(this.cursor)===8||d===-1&&!x(this.cursor)))this.cursor+=d
    const i=this.index(this.cursor),p=this.state.b[i]
    this.c.ariaLabel='Cột '+(x(this.cursor)+1)+', hàng '+(y(this.cursor)+1)+(p?', '+names[Math.abs(p)]+' '+color(Math.sign(p)):', trống')
    this.draw(this.flight)
   }else if(['Enter',' '].includes(e.key)){e.preventDefault();onTap(this.index(this.cursor))}
  }
  this.refresh=()=>{if(this.state)this.show({...this.state})}
  this.resize=()=>{if(this.state&&this.pixelWidth()!==this.c.width)this.refresh()}
  window.addEventListener?.('resize',this.resize)
  reduced.addEventListener?.('change',this.refresh)
  if(window.ResizeObserver){
   this.observer=new ResizeObserver(this.resize)
   this.observer.observe(host)
  }
 }
 hit(e){
  const r=this.c.getBoundingClientRect()
  const col=Math.floor(((e.clientX-r.left)*W/r.width-20)/100)
  const row=Math.floor(((e.clientY-r.top)*H/r.height-20)/100)
  return col>=0&&col<9&&row>=0&&row<10?this.index(col+row*9):null
 }
 destroy(){
  this.hideHelp?.()
  this.observer?.disconnect()
  window.removeEventListener?.('resize',this.resize)
  reduced.removeEventListener?.('change',this.refresh)
  this.stopFlight?.()
  this.state=null
 }
 index(i){return this.flip?89-i:i}
 point(i){i=this.index(i);return [70+x(i)*100,70+y(i)*100]}
 pixelWidth(){
  // Layout width stays constant while the board recoils.
  return Math.min(2048,Math.round((this.c.clientWidth||this.c.getBoundingClientRect().width)*(window.devicePixelRatio||1)))
 }
 prepare(){
  const width=this.pixelWidth(),scale=width/W,height=Math.round(scale*H)
  if(this.c.width!==width){
   for(const el of [this.c,this.fx]){
    el.width=width;el.height=height
    el.getContext('2d').setTransform(scale,0,0,height/H,0,0)
   }
  }
  const {theme,labels,skin}=this.opt
  const key=[width,theme,skin,labels,this.rotate].join('/')
  if(this.assets?.key===key)return
  if(paperCache?.width!==width||paperCache.theme!==theme){
   paperCache={width,theme,paper:surface(scale,theme==='jade')}
  }
  const pieces={}
  for(let p=-7;p<=7;p++)if(p)pieces[p]=sprite(116*scale,p,skin,labels,this.rotate)
  this.assets={key,pieces,selected:pieces,paper:paperCache.paper}
 }
 show(state,move){
  const level=reduced.matches?'off':this.opt.effects
  const changed=this.state?.b!==state.b
  if(changed)this.hideHelp?.()
  const trail=level==='full'?this.flight?.trail:null
  if(move||changed||level!==this.level)this.stopFlight?.(!!move||!changed)
  this.state=state
  this.prepare()
  this.level=level
  const {b,s,selected}=state
  this.checked=check(b,s)
  if(this.marks){
   const mark=(i,cls)=>{
    const [a,v]=this.point(i)
    return `<i class="${cls}" style="left:${a/W*100}%;top:${v/H*100}%"></i>`
   }
   const moves=selected==null?[]:legal(b,s,selected)
   let marks=moves.map(m=>mark(m.t,b[m.t]?'attack':'rune')).join('')+
    (this.checked&&b.includes(s)?mark(b.indexOf(s),'danger'):'')
   if(level==='full'&&selected==null&&!state.result&&this.opt.skin!=='wood'){
    marks+=b.map((p,i)=>{
     if(!p)return ''
     const [u,v]=this.point(i)
     return `<span class="glint" style="left:${u/W*100}%;top:${(v-3)/H*100}%;--delay:${(u+v*.42)*.0012}s"></span>`
    }).join('')
   }
   this.marks.innerHTML=marks
  }
  if(!move){this.draw(this.flight);return}
  const capture=!!move.taken,full=level==='full'
  const mate=this.checked&&state.result?.why==='Chiếu bí'
  const power=capture?(this.checked?1:weight[Math.abs(move.taken)]):0
  this.slam(move,{piece:move.p,capture,full,check:this.checked,mate,power},trail)
 }
 slam(move,hit,trail){
  const {piece,capture,full,check,mate,power}=hit
  const a=this.point(move.f),end=this.point(move.t),start=performance.now()
  const overlay=this.fx.getContext('2d'),heavy=full&&capture
  const rise=heavy?150:115,hang=heavy?120:0,drop=heavy?68:65
  const time=full?rise+hang+drop:this.level==='low'?115:0
  const flight=this.flight={move,near:new Map(),landed:false}
  if(heavy)for(let i=0;i<90;i++){
   if(i===move.t||!this.state.b[i])continue
   const [u,v]=this.point(i),dx=u-end[0],dy=v-end[1],d=Math.hypot(dx,dy)
   if(d<205)flight.near.set(i,{dx,dy,d})
  }
  const impact=()=>{
   if(this.opt.sound)sound(capture?'capture':'move',piece,power,check,mate)
   if(this.opt.vibrate!==false)vibrate(capture,power,check,mate)
  }
  // Only moving pieces use the overlay. Leave the victim on the board until contact.
  const paintPieces=ms=>{
   const kick=Math.sin(ms*.035)*Math.max(0,1-ms/205)**2*(10+6*power)
   for(const [i,{dx,dy,d}] of flight.near){
    if(this.state.selected===i)continue
    const k=1+kick*(210-d)/110/d
    this.piece(this.state.b[i],dx*k,dy*k,0,overlay)
   }
   const squash=ms<68?1.12-.18*smooth(ms/68):.94+.06*smooth(Math.min(1,(ms-68)/82))
   const size=full?squash:1+.035*Math.max(0,1-ms/105)**2
   this.piece(piece,0,0,0,overlay,size)
  }
  let id,contact,renderImpact,previous
  this.stopFlight=finish=>{
   if(id!=null)cancelAnimationFrame(id)
   if(finish&&!flight.landed)impact()
   overlay.clearRect(0,0,W,H)
   if(this.host.style)this.host.style.transform=''
   this.flight=this.stopFlight=null
  }
  const animate=t=>{
   if(!this.c.isConnected)return
   const elapsed=Math.max(0,t-start)
   if(elapsed<time){
    // A fast reply can start while chips from the last hit are still falling.
    if(trail)trail(t)
    else if(previous)overlay.clearRect(previous[0]-170,previous[1]-110,340,320)
    const travel=Math.min(1,elapsed/rise),fall=Math.max(0,(elapsed-rise-hang)/drop)
    const height=full?(1-(1-travel)**3)*(1-fall**3):0
    const k=full?smooth(travel):smooth(elapsed/time)
    const u=a[0]+(end[0]-a[0])*k,v=a[1]+(end[1]-a[1])*k
    const lift=height*(heavy?72+power*20:38)
    previous=this.piece(piece,u,v,lift,overlay,1+height*(heavy?.32:.25),heavy?height:0)
   }else{
    if(!flight.landed){
     flight.landed=true;contact=t;trail=null
     this.draw(flight)
     impact()
     renderImpact=burst(overlay,a,end,hit,this.assets.pieces[move.taken],paintPieces)
     if(heavy)flight.trail=now=>renderImpact(now-contact,true)
    }
    if(!renderImpact(t-contact)){
     this.flight=this.stopFlight=null
     this.draw()
     return
    }
   }
   id=requestAnimationFrame(animate)
  }
  this.draw(flight)
  if(time)id=requestAnimationFrame(animate)
  else animate(start)
 }
 piece(p,a,b,lift=0,c=this.ctx,size=1+lift*.006,glow=0,art=this.assets.pieces){
  let u=a,v=b-lift
  if(lift){
   const radius=46*size+lift*.27,blur=Math.min(.9,lift/60)
   const shadow=c.createRadialGradient(a,b+8,0,a,b+8,radius)
   shadow.addColorStop(0,'#210a00a1');shadow.addColorStop(1-blur,'#210a0066');shadow.addColorStop(1,'#210a0000')
   circle(c,a,b+8,radius,shadow)
   // At the far rail, lean sideways so even a high lift stays in frame.
   const edge=Math.max(0,51*size-v)
   v+=edge;u+=(a>W/2?-1:1)*edge*.8
   if(glow){
    const light=c.createRadialGradient(u,v,40,u,v,99)
    light.addColorStop(0,'#fffde3');light.addColorStop(.53,'#ffbc3e9c');light.addColorStop(1,'#ffb72a00')
    c.save();c.globalAlpha=glow;circle(c,u,v,99,light);c.restore()
   }
  }
  c.drawImage(art[p],u-58*size,v-55*size,116*size,116*size)
  return [u,v]
 }
 draw(flight){
  const c=this.ctx,{b,s,last,selected,focus=[],hint}=this.state
  if(this.marks)this.marks.classList.toggle('moving',!!flight)
  c.drawImage(this.assets.paper,0,0,W,H)
  const ring=(i,col,r=48,w=5)=>circle(c,...this.point(i),r,null,col,w)
  if(last)for(const i of [last.f,last.t]){
   const [u,v]=this.point(i)
   circle(c,u,v,49,'#ffcc4870')
   for(const dx of [-1,1])for(const dy of [-1,1]){
    c.beginPath();c.moveTo(u+dx*26,v+dy*46);c.lineTo(u+dx*46,v+dy*46);c.lineTo(u+dx*46,v+dy*26)
    c.lineWidth=11;c.strokeStyle='#6d340e';c.stroke()
    c.lineWidth=6;c.strokeStyle='#ffef75';c.stroke()
   }
  }
  for(const i of focus)circle(c,...this.point(i),b[i]?49:26,'#ffc94477','#fff28d',6)
  for(let i=0;i<90;i++){
   if(flight?.landed&&flight.near.has(i))continue
   const p=flight?.move.t===i?(flight.landed?0:flight.move.taken):b[i]
   if(p&&i!==selected)this.piece(p,...this.point(i))
  }
  if(selected!=null){
   const [u,v]=this.point(selected)
   circle(c,u,v,78,gradient(c.createRadialGradient(u,v,39,u,v,78),'#fffba0','#ffdf47aa','#ffcc2700'))
   ring(selected,'#fff993',53,6)
   const size=1.12
   const [a,r]=this.piece(b[selected],u,v,14,c,size,.6,this.assets.selected)
   circle(c,a,r-3*size,46*size,null,'#fff9b8',3.6)
  }
  if(hint){
   const [u,v]=this.point(hint.f),[a,r]=this.point(hint.t),angle=Math.atan2(r-v,a-u)
   ring(hint.f,'#ffef7c');ring(hint.t,'#ffef7c',b[hint.t]?48:29)
   c.save();c.translate(a,r);c.rotate(angle)
   for(const [w,col] of [[14,'#733207'],[8,'#ffed78']]){
    segment(c,-Math.hypot(r-v,a-u)+40,0,-22,0,col,w)
    for(const d of [-1,1])segment(c,-42,d*15,-18,0,col,w)
   }
   c.restore()
  }
  if(this.cursor!=null)ring(this.index(this.cursor),'white',49,4)
 }
}
