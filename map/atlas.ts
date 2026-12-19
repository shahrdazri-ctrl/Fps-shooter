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
