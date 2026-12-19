import {execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
import {deflateSync} from 'node:zlib'
import {blocks} from '../map/measurements.ts'
import {lamps} from '../map/lights.ts'
import {charts,WIDTH,HEIGHT,PADDING} from '../map/atlas.ts'
import {decorate} from '../presentation/interior.ts'
import type {Scenery} from '../presentation/world.ts'
mkdirSync('.cache',{recursive:true});mkdirSync('public',{recursive:true})
const scene:number[][]=[]
function add(x:number,y:number,z:number,w:number,h:number,d:number){
 scene.push([x-w*.5,y-h*.5,z-d*.5,x+w*.5,y+h*.5,z+d*.5])
}
for(const b of blocks){
 if(['window','rail','leaf'].includes(b.kind))continue
 add(b.x,b.y,b.z,b.w,b.h,b.d)
}
decorate({box:(x:number,y:number,z:number,w:number,h:number,d:number,_col:number,m:string,ry:number,rx:number,rz:number)=>{
 if(m==='lit'||ry||rx||rz||Math.min(w,h,d)<.048||Math.max(w,h,d)<.26||Math.abs(z)>14)return
 add(x,y,z,w,h,d)
},ball:()=>{},rod:()=>{}} as unknown as Scenery)
const faces:number[][]=[]
for(const [b,set] of charts){
 const {x,y,z,w,h,d}=b
 for(const f of set){
  if(!f.x)continue
  const size=[w,h,d],normal=[0,0,0],across=[0,0,0],down=[0,0,0]
  const k=f.side>>1,sign=f.side%2===0?1:-1
  normal[k]=sign
  if(k===0)across[2]=-sign*d
  else across[0]=k===1?w:sign*w
  if(k===1)down[2]=sign*d
  else down[1]=-h
  const origin=[x,y,z].map((v,i)=>v+.5*(normal[i]*size[i]-across[i]-down[i]))
  faces.push([f.x,f.y,f.w,f.h,...origin,...across,...down,...normal])
 }
}
const rays=Number(process.env.SAMPLES)||48
const input=[[WIDTH,HEIGHT,PADDING,rays,scene.length],...scene,[lamps.length],...lamps.map(([x,y,z,,p])=>[x,y,z,p]),[faces.length],...faces].map(r=>r.join(' ')).join('\n')
console.log({WIDTH,HEIGHT,proxies:scene.length,charts:faces.length,rays})
execFileSync('g++',['-std=c++17','-O3','-fopenmp','tools/transport.cpp','-o','.cache/transport'])
const data=execFileSync('.cache/transport',[],{input,maxBuffer:100e6,env:{...process.env,OMP_NUM_THREADS:process.env.OMP_NUM_THREADS||'3'}})
if(data.length!==WIDTH*HEIGHT*4)throw Error('Truncated map')
writeFileSync('public/transport.bin',deflateSync(data,{level:9}))
