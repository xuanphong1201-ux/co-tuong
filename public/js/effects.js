const tau=2*Math.PI
function arc(c,r,from=0,to=tau){
 c.beginPath();c.arc(0,0,r,from,to);c.stroke()
}
function polygon(c,points){
 c.beginPath()
 for(const [a,b] of points)c.lineTo(a,b)
 c.closePath();c.fill()
}
function signature(c,p,z,dx,dy,color){
 c.strokeStyle=c.fillStyle=color;c.lineWidth=5
 switch(p){
  case 4: // Xe
   c.rotate(Math.atan2(dy,dx))
   for(let branch=-1;branch<=1;branch++){
    const d=Math.hypot(dx,dy),n=Math.ceil(d/23)
    c.beginPath();c.moveTo(0,0)
    for(let i=1;i<n;i++)c.lineTo(i*d/n,Math.sin(i*19.7+branch*7+z*20)*(18+branch*8))
    c.lineTo(d,0);c.lineWidth=branch?3:8;c.stroke()
   }
   break
  case 6: // Mã
   c.rotate(z*8);c.scale(1,.78)
   for(let i=0;i<5;i++){
    c.rotate(tau/5)
    c.beginPath();c.moveTo(25,0);c.bezierCurveTo(40,-72,80,-72,120+z*50,-28)
    c.quadraticCurveTo(54,-68,25,0);c.fill()
   }
   break
  case 5: // Pháo
   c.rotate(Math.atan2(dy,dx))
   for(let i=0;i<14;i++){
    c.fillStyle=i%2?'#ff4612':'#ff9b24'
    c.rotate(tau/14)
    polygon(c,[[-29,32],[15,78+60*Math.sin(i*11+z*7)],[28,20],[0,0]])
   }
   c.fillStyle='#ffde54';c.beginPath();c.arc(0,0,59*(1-z),0,tau);c.fill()
   break
  case 7: // Tốt
   c.rotate(-.8)
   for(let i=0;i<2;i++){
    const w=110+z*70
    polygon(c,[[-w,10],[0,-12],[w,-20],[9,9]])
    c.rotate(1.5);c.scale(.7,.7)
   }
   break
  case 1: // Tướng
   c.rotate(z*3)
   for(let i=0;i<18;i++){
    c.rotate(.28);c.lineWidth=1+i*.75
    arc(c,61+i*3,0,.29)
   }
   // Horns, snout and whiskers at the head of the spiral.
   c.save();c.translate(112,25);c.rotate(1.8)
   polygon(c,[[-39,-32],[-14,-21],[-28,-48],[3,-23],[19,-26],[35,-10],[64,-8],[69,7],[32,6],[54,18],[17,17],[-13,31],[-3,16],[-36,17],[0,0]])
   c.lineWidth=3
   for(const dy of [-1,1]){
    c.beginPath();c.moveTo(53,0);c.bezierCurveTo(90,dy*21,27,dy*55,8,dy*38);c.stroke()
   }
   c.restore();c.rotate(-5.04-z*3)
   c.font='bold 139px "STKaiti","KaiTi","Kaiti SC","Noto Serif SC",serif'
   c.textAlign='center';c.fillText('龍',0,41)
   break
  default: // Sĩ, Tượng
   c.rotate(z*2);arc(c,96);arc(c,104)
   for(let i=0;i<6;i++){
    c.rotate(tau/6);c.beginPath();c.moveTo(-84,49);c.lineTo(0,-96);c.lineTo(84,49);c.stroke()
    polygon(c,[[0,106],[-9,122],[0,158],[9,122]])
   }
 }
}
function banner(c,mate,opacity,scale){
 c.save();c.translate(470,520);c.scale(scale,scale);c.globalAlpha=opacity
 c.fillStyle='#450b0afa'
 polygon(c,[[-395,-28],[-280,-71],[94,-82],[387,-59],[321,-35],[400,-29],[344,3],[389,12],[310,49],[350,61],[-72,79],[-362,70],[-296,45],[-421,24],[-314,10]])
 for(let i=0;i<21;i++){
  c.fillStyle=i%3?'#b62d1c73':'#ea712a77'
  c.fillRect(-390+Math.sin(i*9)*50,Math.cos(i*4)*69,732+Math.cos(i*9)*73,i%4+1)
 }
 c.fillStyle='#fff0bd';c.textAlign='center';c.font='900 104px "Noto Serif","Times New Roman",serif'
 c.transform(1,-.035,-.12,1,0,0)
 c.strokeStyle='#571309';c.lineWidth=8
 const text=mate?'CHIẾU BÍ!':'CHIẾU!'
 c.strokeText(text,0,38);c.fillText(text,0,38);c.restore()
}
// Make the fracture once so its branches stay fixed as the mark fades.
function fracture(cuts,power){
 const lines=[]
 for(let i=0;i<cuts;i++){
  const a=(i+Math.random()*.52)*tau/cuts
  const length=78+Math.random()*(33+power*46)
  lines.push([a,length,Math.random()>.5?1:-1])
 }
 return (c,opacity)=>{
  c.save();c.globalAlpha=opacity
  for(const [a,d,sign] of lines){
   c.save();c.rotate(a);c.scale(1,sign)
   const seam=[[37,0],[61,-9],[65,-3],[d,-15],[68,1],[83,17],[63,0],[60,-5]]
   c.translate(0,2);c.fillStyle='#ffde90';polygon(c,seam)
   c.translate(0,-2);c.fillStyle='#431908';polygon(c,seam)
   c.restore()
  }
  c.restore()
 }
}
function debris(count,power,y){
 return Array.from({length:count},(_,i)=>{
  const a=(i+Math.random()*.6)*tau/count,r=95+Math.random()*(95+power*105)
  // Send more fragments back over the board on a back-rank capture.
  const vy=Math.sin(a)*r-60-Math.random()*108
  return {a,vx:Math.cos(a)*r,vy:y<140?vy+168:y>900?vy-90:vy,
   spin:Math.random()*16-8,w:6+Math.random()*12}
 })
}
function splinters(c,bits,z,token){
 const travel=z*(1.5-.5*z)
 for(const {a,vx,vy,w,spin} of bits){
  const x=Math.cos(a)*32+vx*travel,y=Math.sin(a)*32+vy*travel+300*z*z
  c.save();c.translate(x,y);c.rotate(a+spin*z)
  c.scale(1,.3+.7*Math.abs(Math.cos(spin*z)))
  c.globalAlpha=Math.min(1,(1-z)*2.4)
  c.fillStyle='#53250f'
  const shard=[[-w*1.34,0],[w,-w*.73],[w*.68,w*.58],[-w*.5,w*.35]]
  polygon(c,shard)
  c.translate(0,-3);c.fillStyle='#d88c41';polygon(c,shard)
  // Cut through the actual victim's painted face, including its ink and rim.
  c.clip();c.rotate(-a);c.drawImage(token,-58-29*Math.cos(a),-55-29*Math.sin(a),116,116)
  c.restore()
 }
}
function puff(c,bits,z,size){
 c.save()
 c.globalAlpha=.52*(1-z)**2
 c.strokeStyle='#fff1bf';c.lineWidth=6*(1-z)
 arc(c,43+size*Math.sqrt(z))
 const cloud=c.createRadialGradient(0,0,0,0,0,1)
 cloud.addColorStop(0,'#ffe7b5');cloud.addColorStop(1,'#ffd89300')
 for(const {a,w} of bits){
  const r=39+size*(.6+w/26)*Math.sqrt(z),s=w*(.75+z)
  c.save();c.translate(Math.cos(a)*r,Math.sin(a)*r-z*12);c.scale(s*1.6,s)
  c.fillStyle=cloud;c.fillRect(-1,-1,2,2);c.restore()
 }
 c.restore()
}
function theme(c,kind,z,dx,dy,power){
 const color=['','#ffd04d','#bd90ff','#69ebff','#78ceff','#ff6520','#66ffda','#fff6a5'][kind]
 c.save();c.globalAlpha=(1-z)**2*(.72+.28*power)
 c.shadowBlur=12;c.shadowColor=color
 signature(c,kind,z,dx,dy,color)
 c.restore()
}

// Time is measured from contact. The board, fragments and signature all
// share the same clock, including the short hold on the contact frame.
export function burst(c,start,end,hit,token,paintPieces){
 const {piece,capture,power,check,mate,full}=hit
 const [x,y]=end,heavy=capture&&full,hold=heavy?70:0
 const bits=full?debris(heavy?18+Math.round(16*power):16,power,y):[]
 const crack=heavy?fracture(7+Math.round(power*5),power):null
 const length=mate?1150:680,delay=heavy?110:0
 const duration=Math.max(heavy?850:full?300:115,check?delay+length:0)
 const style=c.canvas.parentElement.style
 function camera(ms){
  const dip=Math.max(0,1-ms/105)**2
  const shake=heavy?(6+power*4)*Math.max(0,1-ms/300)**1.55:0
  if(!dip&&!shake){style.transform='';return}
  const u=shake*Math.cos(ms*.123),v=1.8*dip+shake*.72*Math.sin(ms*.155)
  style.transform=`translate(${u}px,${v}px) scale(${1-.004*dip})`
 }
 return (elapsed,trail=false)=>{
  if(!trail&&elapsed>0&&elapsed<hold)return true
  const ms=Math.max(0,elapsed-hold)
  c.clearRect(0,0,940,1040)
  if(full)camera(ms)
  if(ms>=duration)return false
  c.save();c.translate(x,y)
  if(!trail){
   if(heavy&&ms<850)crack(c,.93*Math.min(1,(850-ms)/480))
   paintPieces(ms)
  }
  if(full&&ms<300)puff(c,bits,ms/300,heavy?84+power*46:51)
  if(heavy){
   if(ms<345){
    const z=ms/345
    c.save();c.globalAlpha=(1-z)**2;c.strokeStyle='#fffbe2'
    c.shadowColor='#ffbd50';c.shadowBlur=10;c.lineWidth=10-9*z
    arc(c,49+(132+power*92)*Math.sqrt(z))
    c.restore()
   }
   if(ms>=40&&ms<610)theme(c,Math.abs(piece),(ms-40)/570,start[0]-x,start[1]-y,power)
   if(ms<625)splinters(c,bits,ms/625,token)
   if(ms<80){
    const flash=c.createRadialGradient(0,0,10,0,0,160+power*80)
    flash.addColorStop(0,'#fff');flash.addColorStop(.32,'#fffef1c9');flash.addColorStop(1,'#fff0')
    c.save();c.globalAlpha=(1-ms/80)**2*(.7+.3*power)
    c.fillStyle=flash;c.fillRect(-240,-240,480,480);c.restore()
   }
  }
  c.restore()
  const age=ms-delay
  if(!trail&&check&&age>=0&&age<length){
   banner(c,mate,Math.min(1,(length-age)/175),full?1+.3*Math.max(0,1-age/130)**2:1)
  }
  return true
 }
}
