import {blocks,type Block} from './measurements.ts'
export const WIDTH=2048, PADDING=2
type Face={b:Block,side:number,w:number,h:number,x:number,y:number}
export const charts=new Map<Block,Face[]>()
const faces:Face[]=[]
for(const b of blocks){
 if(['bar','window','rail','leaf'].includes(b.kind)||b.slope)continue
 const set:Face[]=[]
 charts.set(b,set)
 for(let side=0;side<6;side++){
  const res=b.kind==='floor'||b.kind==='wall'?26:17
  const w=Math.max(2,Math.ceil((side<2?b.d:b.w)*res))
  const h=Math.max(2,Math.ceil((side===2||side===3?b.d:b.h)*res))
  const f={b,side,w,h,x:0,y:0}
  set.push(f)
  if(b.kind==='ceiling'&&side!==3||b.kind==='floor'&&side!==2)continue
  faces.push(f)
 }
}
let u=0,v=0,row=0
for(const f of faces.sort((a,b)=>b.h-a.h)){
 const w=f.w+PADDING*2,h=f.h+PADDING*2
 if(u+w>WIDTH){u=0;v+=row;row=0}
 f.x=u+PADDING;f.y=v+PADDING;u+=w;row=Math.max(row,h)
}
export const HEIGHT=v+row

// The first diffuse return varies more slowly than penumbrae. Use a second,
// individually padded chart for each receiving face, with a quarter the linear density.
export const BOUNCE_WIDTH=1024
export const bounceCharts=new Map<Face,{x:number,y:number,w:number,h:number}>()
let a=0,b=0,t=0
for(const f of faces){
 const w=Math.max(2,Math.ceil(f.w/4)),h=Math.max(2,Math.ceil(f.h/4))
 if(a+w+2>BOUNCE_WIDTH){a=0;b+=t;t=0}
 bounceCharts.set(f,{x:a+1,y:b+1,w,h})
 a+=w+2;t=Math.max(t,h+2)
}
export const BOUNCE_HEIGHT=b+t
export const OCT=16,PROBE_W=49*OCT,PROBE_H=28*3*OCT
