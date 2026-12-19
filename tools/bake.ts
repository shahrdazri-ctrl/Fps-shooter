// Bake a diffuse-return atlas and local reflection field with the same first-hit routine.
// The position grid and bottom-up world axes agree with presentation/lighting.ts.
import {execFileSync} from 'node:child_process'
import {deflateSync} from 'node:zlib'
import {mkdirSync,writeFileSync} from 'node:fs'
import * as T from 'three'
import {blocks} from '../map/measurements.ts'
import {frames} from '../map/frames.ts'
import {lamps} from '../map/lights.ts'
import {BOUNCE_WIDTH,BOUNCE_HEIGHT,PROBE_W,PROBE_H,bounceCharts,OCT} from '../map/atlas.ts'
import {decorate} from '../presentation/interior.ts'
import type {Scenery} from '../presentation/world.ts'
mkdirSync('.cache',{recursive:true});mkdirSync('public',{recursive:true})
const triangles:number[][]=[]
const geom=new T.BoxGeometry()
const linear=(color:number)=>new T.Color(color).toArray()
function mesh(g:T.BufferGeometry,x:number,y:number,z:number,w:number,h:number,d:number,col:number,mat='plain',ry=0,rx=0,rz=0,slope=0){
 const rot=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
 const pts:number[][]=[]
 for(let j=0;j<g.attributes.position.count;j++){
  const p=new T.Vector3().fromBufferAttribute(g.attributes.position,j).multiply(new T.Vector3(w,h,d)).applyQuaternion(rot)
  pts.push([x+p.x,y+p.y+p.z*slope,z+p.z])
 }
 const ids=g.index!.array,c=linear(col)
 const rho=mat==='lit'?-1:mat==='checks'?.43:mat==='wood'||mat==='cloth'||mat==='parquet'?.67:.84
 for(let i=0;i<ids.length;i+=3)triangles.push([...pts[ids[i]],...pts[ids[i+1]],...pts[ids[i+2]],...c,rho])
}
for(const f of [...blocks,...frames]){
 if(['window','rail','leaf'].includes(f.kind))continue
 const turn=f.axis?Math.atan2(-f.axis.z,f.axis.x):0
 mesh(geom,f.x,f.y,f.z,f.w,f.h,f.d,f.color,f.mat,turn,0,0,f.slope)
}
const coarse=new T.SphereGeometry(.5,6,4)
decorate({
 box:(x:number,y:number,z:number,w:number,h:number,d:number,c:number,m:string,ry:number,rx:number,rz:number,slope:number)=>{
  if(Math.max(w,h,d)<.29||Math.min(w,h,d)<.023||y< -4)return
  mesh(geom,x,y,z,w,h,d,c,m,ry,rx,rz,slope)
 },
 ball:(x:number,y:number,z:number,w:number,h:number,d:number,c:number,m:string,ry:number,rx:number,rz:number)=>{
  if(Math.max(w,h,d)<.43&&m!=='lit'||y< -4)return
  mesh(coarse,x,y,z,w,h,d,c,m,ry,rx,rz)
 },
 rod:(x:number,y:number,z:number,r:number,h:number,c:number,rx:number,rz:number,k=1,m:string)=>{
  if(r<.16||h<.1||y< -4)return
  mesh(new T.CylinderGeometry(k,1,1,7),x,y,z,r,h,r,c??0xbc8441,m,0,rx,rz)
 }
} as unknown as Scenery)
const faces:number[][]=[]
for(const [f,r] of bounceCharts){
 const {x,y,z,w,h,d}=f.b
 const size=[w,h,d],normal=[0,0,0],across=[0,0,0],down=[0,0,0]
 const k=f.side>>1,sign=f.side%2===0?1:-1
 normal[k]=sign
 if(k===0)across[2]=-sign*d
 else across[0]=k===1?w:sign*w
 if(k===1)down[2]=sign*d
 else down[1]=-h
 const o=[x,y,z].map((v,i)=>v+.5*(normal[i]*size[i]-across[i]-down[i]))
 faces.push([r.x,r.y,r.w,r.h,...o,...across,...down,...normal])
}
const samples=Math.max(8,Number(process.env.BOUNCE_SAMPLES)||80)
const input=[[BOUNCE_WIDTH,BOUNCE_HEIGHT,OCT,samples,triangles.length],...triangles,[lamps.length],
 ...lamps.map(([x,y,z,c,p])=>[x,y,z,...linear(c),p]),[faces.length],...faces].map(r=>r.map(n=>+n.toFixed(6)).join(' ')).join('\n')
console.log({triangles:triangles.length,charts:faces.length,BOUNCE_WIDTH,BOUNCE_HEIGHT,PROBE_W,PROBE_H,samples})
execFileSync('g++',['-std=c++17','-O3','-fopenmp','tools/bounce.cpp','-o','.cache/bounce'])
const data=execFileSync('.cache/bounce',[],{input,maxBuffer:100e6,env:{...process.env,OMP_NUM_THREADS:process.env.OMP_NUM_THREADS||'3'}})
const end=BOUNCE_WIDTH*BOUNCE_HEIGHT*4,probeEnd=end+PROBE_W*PROBE_H*4
if(data.length!==probeEnd+49*28*3*3)throw Error('Incorrect bake dimensions')
writeFileSync('public/radiance.bin',deflateSync(data.subarray(0,probeEnd),{level:9}))
writeFileSync('map/irradiance.json',JSON.stringify(Array.from(data.subarray(probeEnd))))
