// Board.point projects intersections into the same 940 × 1040 space as the canvas.
// Travel along the long axis first, through the horse's blockable leg.
export function arrowPath({f,t,p},point){
 const a=point(f),b=point(t)
 if(Math.abs(p)!==6)return [a,b]
 const horizontal=Math.abs(b[0]-a[0])>Math.abs(b[1]-a[1])
 return [a,horizontal?[b[0],a[1]]:[a[0],b[1]],b]
}

const metals=['#ffda38','#e1edff','#ed914d']
const angle=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0])
const shift=([x,y],r,d)=>[x+Math.cos(r)*d,y+Math.sin(r)*d]

export function drawArrows(svg,point,choices,selected,recent){
 const arrows=selected==null?
  choices.map(({line},i)=>({move:line[0],rank:i,number:i+1})):
  choices[selected].line.map((move,i)=>({move,rank:selected,number:i+1,faded:i>0}))
 if(recent&&selected==null)arrows.push({move:recent.move,red:true})
 const badges=[],paths=[],centres=[]
 for(const {move,rank,number,faded,red} of arrows){
  const points=arrowPath(move,point),end=points.at(-1)
  const startAngle=angle(points[0],points[1]),r=angle(points.at(-2),end)
  const fill=red?'#ff5149':metals[rank],stroke=red?'#5e0908':'#2b1b12'
  const width=red?15:faded?11:[22,16,14][rank]
  const opacity=faded ? .56 : 1
  // Distinct lanes keep e.g. a horse and cannon arriving on the same
  // intersection individually visible, even along the same final segment.
  const shared=arrows.filter(a=>a.move.t===move.t)
  // Keep lanes in screen order even when the two heads face one another.
  const direction=Math.abs(r)>Math.PI/2||r===-Math.PI/2?-1:1
  const offset=(shared.findIndex(a=>a.move===move)-(shared.length-1)/2)*30*direction
  const tip=shift(end,r+Math.PI/2,offset)
  points[0]=shift(points[0],startAngle,red?9:31)
  points[0]=shift(points[0],startAngle+Math.PI/2,offset)
  if(points.length===3)points[1]=shift(shift(points[1],r+Math.PI/2,offset),startAngle+Math.PI/2,offset)
  points[points.length-1]=shift(tip,r,-31)
  const d='M'+points.join(' L')
  const half=shared.length>1?18:width+10
  paths.unshift(`<g opacity="${opacity}" stroke-linecap="round" stroke-linejoin="round" fill="none">
   <path d="${d}" stroke="${stroke}" stroke-width="${width+9}"/>
   <path d="${d}" stroke="${fill}" stroke-width="${width}"/>
   <path transform="translate(${tip}) rotate(${r*180/Math.PI})" d="M3 0 L-38 ${half} L-32 0 L-38 -${half}Z" fill="${fill}" stroke="${stroke}" stroke-width="4"/>
  </g>`)
  if(red)continue
  const side=offset<0?-1:1
  // Moves arriving from opposite directions can put both badges on one side.
  const slots=[side,-side,0,2,side*.5,-side*.5,side*1.5,-side*1.5]
   .map(d=>shift(end,r+d*Math.PI/2,shared.length>1?46:38))
  const [x,y]=slots.find(([x,y])=>x>29&&x<911&&y>29&&y<1011&&
   centres.every(([u,v])=>Math.hypot(x-u,y-v)>57))||slots[0]
  centres.push([x,y])
  badges.push(`<g transform="translate(${x} ${y})" opacity="${opacity}">
   <circle r="26" fill="${fill}" stroke="${stroke}" stroke-width="5"/>
   <text y="14" text-anchor="middle" fill="#21140b" font-family="Arial,sans-serif" font-weight="900" font-size="40">${number}</text>
  </g>`)
 }
 svg.innerHTML=paths.join('')+badges.join('')
}
