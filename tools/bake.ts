// Diffuse irradiance probes. Fibonacci sphere directions, first diffuse return plus escaped sky.
import {writeFileSync} from 'node:fs'
import {ray,type XYZ} from '../physics/world.ts'
import {BODY} from '../map/measurements.ts'
import {lamps} from '../map/lights.ts'
const channel=(v:number,i:number)=>((v>>(16-i*8))&255)/255
function direct(o:XYZ){
 const sum=[.026,.029,.037]
 for(const [x,y,z,c,power] of lamps){
  const d=Math.hypot(x-o.x,y-o.y,z-o.z)
  if(d>5.3||d<.002)continue
  const dir={x:(x-o.x)/d,y:(y-o.y)/d,z:(z-o.z)/d}
  if(ray(o,dir,d,BODY))continue
  for(let i=0;i<3;i++)sum[i]+=channel(c,i)*power*2.6/(.84+d*d)
 }
 return sum
}
const out:number[]=[]
const rays=48
for(let j=0;j<3;j++)for(let z=-14;z<=13;z++)for(let x=-24;x<=24;x++){
 const o={x:x+.03,y:.4+j*1.21,z:z+.04},gi=[0,0,0]
 for(let a=0;a<rays;a++){
  const t=a*2.3999632,v=(a+.5)/rays*2-1,k=Math.sqrt(1-v*v)
  const d={x:k*Math.cos(t),y:v,z:k*Math.sin(t)}
  const hit=ray(o,d,15,BODY)
  if(!hit||hit.box.kind==='window'){
   const strength=hit?1.96:Math.max(.12,1.51+v)
   gi.forEach((_,i)=>gi[i]+=strength*[.78,.89,1][i])
  }else if(hit.dist>.01){
   const q={x:o.x+d.x*(hit.dist-.008),y:o.y+v*(hit.dist-.008),z:o.z+d.z*(hit.dist-.008)}
   direct(q).forEach((n,i)=>gi[i]+=n*.69*channel(hit.box.color,i))
  }
 }
 for(const n of gi)out.push(Math.round(n*255/rays))
}
writeFileSync('map/irradiance.json',JSON.stringify(out))
