import {frames} from '../map/frames.ts'
import {cast,contact,distance,tolerance,type Contact} from './capsule.ts'
import {blocks,BODY,SHOT,VISIBLE,type Block} from '../map/measurements.ts'
export const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v))
export type XYZ={x:number,y:number,z:number}
export const top=(b:Block,z:number)=>b.y+b.h*.5+clamp(z-b.z,-b.d/2,b.d/2)*b.slope
const bins=new Map<number,Block[]>()
function cells(x:number,z:number,u:number,v:number,fn:(key:number)=>void){
 for(let a=Math.floor(x/2);a<=Math.floor(u/2);a++)for(let b=Math.floor(z/2);b<=Math.floor(v/2);b++)fn(a*1000+b)
}
for(const b of [...blocks,...frames]){
 const w=b.axis?Math.abs(b.axis.x)*b.w+Math.abs(b.axis.z)*b.d:b.w
 const d=b.axis?Math.abs(b.axis.z)*b.w+Math.abs(b.axis.x)*b.d:b.d
 cells(b.x-w/2,b.z-d/2,b.x+w/2,b.z+d/2,k=>{
 if(!bins.has(k))bins.set(k,[])
  bins.get(k)!.push(b)
 })
}
// Visibility needs just one occluder. Walk the 2 m grid along the
// segment rather than testing every block in its enclosing rectangle.
// Retain the normalized distances and slab tolerances of the impact ray.
const screens=new Map<number,Block[]>()
for(const [key,bin] of bins)screens.set(key,bin.filter(b=>b.mask&VISIBLE))
function blocked(key:number,a:XYZ,dx:number,dy:number,dz:number,n:number){
 const walls=screens.get(key)
 if(!walls)return false
 for(let j=0;j<walls.length;j++){
  const b=walls[j],c=b.axis?.x??1,s=b.axis?.z??0
  const x=a.x-b.x,z=a.z-b.z
  let near=0,far=n
  for(let i=0;i<3;i++){
   const u=i===0?x*c+z*s:i===1?a.y-b.y-b.slope*z:z*c-x*s
   const v=i===0?dx*c+dz*s:i===1?dy-b.slope*dz:dz*c-dx*s
   const l=(i===0?b.w:i===1?b.h:b.d)*.5
   if(Math.abs(v)<1e-9){if(Math.abs(u)>l){far=-1;break}continue}
   const t=(-l-u)/v,end=(l-u)/v
   near=Math.max(near,Math.min(t,end))
   far=Math.min(far,Math.max(t,end))
   if(near>far)break
  }
  if(far>=near&&far>1e-7&&near<n)return true
 }
 return false
}
export function visible(a:XYZ,b:XYZ){
 const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,n=Math.hypot(x,y,z)||1
 if(!Number.isFinite(x+y+z))return false
 const dx=x/n,dy=y/n,dz=z/n
 let i=Math.floor(a.x*.5),j=Math.floor(a.z*.5)
 const ei=Math.floor(b.x*.5),ej=Math.floor(b.z*.5)
 const sx=Math.sign(x),sz=Math.sign(z)
 let tx=dx?(2*(i+Number(dx>0))-a.x)/dx:Infinity
 let tz=dz?(2*(j+Number(dz>0))-a.z)/dz:Infinity
 const ux=2/Math.abs(dx),uz=2/Math.abs(dz)
 for(;;){
  if(blocked(i*1000+j,a,dx,dy,dz,n))return false
  if(i===ei&&j===ej)return true
  // A corner touch can meet an edge on either intermediate cell.
  if(i!==ei&&j!==ej&&Math.abs(tx-tz)<1e-8){
   if(blocked((i+sx)*1000+j,a,dx,dy,dz,n)||blocked(i*1000+j+sz,a,dx,dy,dz,n))return false
   i+=sx;j+=sz;tx+=ux;tz+=uz
  }else if(j===ej||i!==ei&&tx<tz){i+=sx;tx+=ux}
  else{j+=sz;tz+=uz}
 }
}
const visited=new Map<Block,number>()
let search=0
function around(x:number,z:number,u:number,v:number,r:number,layer=BODY) {
 const list:Block[]=[]
 search++
 cells(Math.min(x,u)-r,Math.min(z,v)-r,Math.max(x,u)+r,Math.max(z,v)+r,k=>{
 for(const b of bins.get(k)??[])if((b.mask&layer)&&visited.get(b)!==search){list.push(b);visited.set(b,search)}
 })
 return list
}
export type Hit={dist:number,nx:number,ny:number,nz:number,box:Block}
export function ray(o:XYZ,d:XYZ,max=40,layer=SHOT,pad=0):Hit|null{
 let hit:Hit|null=null
 if(pad>0){
  const start={x:o.x,y:o.y-pad,z:o.z}
  const h=sweepCapsule(start,pad*2,pad,d.x*max,d.y*max,d.z*max,layer)
  if(h)return {box:h.box,dist:h.time*max,nx:h.nx,ny:h.ny,nz:h.nz}
  return null
 }
 const farX=clamp(o.x+d.x*max,-25,25),farZ=clamp(o.z+d.z*max,-14,14)
 for(const b of around(o.x,o.z,farX,farZ,pad,layer)){
  let near=0,far=max,nx=0,ny=0,nz=0
  const c=b.axis?.x??1,sn=b.axis?.z??0
  const x=o.x-b.x,z=o.z-b.z
  for(let i=0;i<3;i++){
   const u=i===0?x*c+z*sn:i===1?o.y-b.y-b.slope*z:z*c-x*sn
   const s=i===0?d.x*c+d.z*sn:i===1?d.y-b.slope*d.z:d.z*c-d.x*sn
   const l=(i===0?b.w:i===1?b.h:b.d)/2
   if(Math.abs(s)<1e-9){if(Math.abs(u)>l){far=-1;break} continue}
   const a=(-l-u)/s,end=(l-u)/s
   if(Math.min(a,end)>near){near=Math.min(a,end);const n=-Math.sign(s);nx=i===0?n:0;ny=i===1?n:0;nz=i===2?n:-ny*b.slope}
   far=Math.min(far,Math.max(a,end))
   if(near>far)break
  }
  if(far>=near&&far>1e-7&&near<max){max=near;hit={dist:near,nx:nx*c-nz*sn,ny,nz:nz*c+nx*sn,box:b}}
 }
 return hit
}
function overlap(b:Block,x:number,z:number,r:number){
 return Math.max(0,Math.abs(x-b.x)-b.w/2)**2+Math.max(0,Math.abs(z-b.z)-b.d/2)**2<r*r
}
export function support(x:number,z:number,max:number,r=.22){
 let y=-99
 for(const b of around(x,z,x,z,r)){
  const h=top(b,z)
  if(h>y&&h<=max+.00001&&overlap(b,x,z,r))y=h
 }
 return y
}
export function clear(x:number,y:number,z:number,h:number,r=.32){
 r=Math.min(h*.5,r)
 const solids=around(x,z,x,z,r)
 const plane=contact(solids[0])
 for(const b of solids){
  const allowance=b.slope?r*(Math.sqrt(1+b.slope*b.slope)-1):0
  if(distance(b,x,y,z,h,r,plane)<-.001-allowance)return false
 }
 return true
}
export type Body=XYZ & {vx:number,vy:number,vz:number,h:number,ground:boolean}

export function sweepCapsule(p:XYZ,h:number,r:number,dx:number,dy:number,dz:number,mask=BODY){
 const solids=around(p.x,p.z,p.x+dx,p.z+dz,r+.0001,mask)
 return cast(solids,p,h,r,dx,dy,dz)
}
const usable=.67
const skin=.00002
function project(p:Body,nx:number,ny:number,nz:number){
 const dot=p.vx*nx+p.vy*ny+p.vz*nz
 if(dot<0){p.vx-=nx*dot;p.vy-=ny*dot;p.vz-=nz*dot}
}
function separate(p:Body,r:number,solids:Block[]){
 const plane=contact(solids[0])
 for(let i=0;i<8;i++){
  let deepest:Contact|undefined
  for(const b of solids){
   const g=distance(b,p.x,p.y,p.z,p.h,r,plane)
   if(g< -tolerance&&(!deepest||g<deepest.gap))deepest={...plane}
  }
  if(!deepest)return
  const {nx,ny,nz,gap}=deepest
  p.x+=nx*(skin-gap);p.y+=ny*(skin-gap);p.z+=nz*(skin-gap)
  project(p,nx,ny,nz)
  solids=around(p.x,p.z,p.x,p.z,r+.02)
 }
}
function stepSurface(b:Block){return b.kind==='floor'||b.id.startsWith('step')}
// Explicitly allow the sole to straddle the nose of a stair, until
// the centre of the capsule has advanced over that tread.
function climb(p:Body,b:Block,r:number,step:number,dx:number,dz:number){
 if(!stepSurface(b)||b.slope||dx*dx+dz*dz<1e-14)return false
 const up=top(b,p.z)-p.y
 if(up<=skin||up>step+skin)return false
 const y=p.y+up
 if(sweepCapsule(p,p.h,r,0,up+skin,0))return false
 const lifted={x:p.x,y:y+skin,z:p.z}
 if(sweepCapsule(lifted,p.h,r,dx,0,dz))return false
 const x=p.x+dx,z=p.z+dz
 const u=clamp(x,b.x-b.w/2+skin,b.x+b.w/2-skin)
 const v=clamp(z,b.z-b.d/2+skin,b.z+b.d/2-skin)
 if((x-u)**2+(z-v)**2>r*r)return false
 const landing=ray({x:u,y:y+.02,z:v},{x:0,y:-1,z:0},.021,BODY)
 if(landing?.box!==b||landing.ny<usable||!clear(x,y,z,p.h,r))return false
 p.y=y;p.x=x;p.z=z;p.vy=0;p.ground=true
 return true
}
function settle(p:Body,r:number,step:number,attached:boolean,fromY:number){
 p.ground=false
 // A glancing hit on trim can steer the remaining motion uphill.
 // The slope tangent then has positive Y even with zero jump impulse.
 if(attached)p.vy=Math.min(0,p.vy)
 if(p.vy>tolerance)return
 let reach=attached?.088:skin*2
 // A descending step can use the height of one tread, but the same
 // allowance would make a running jump stick to the edge of a balcony.
 if(attached){
  let tread=-Infinity
  const ceiling=Math.max(fromY,p.y)+skin
  for(const b of around(p.x,p.z,p.x,p.z,r+.11)){
   if(!b.id.startsWith('step'))continue
   if(Math.abs(fromY-top(b,p.z))<.001&&overlap(b,p.x,p.z,r+.11))reach=step
   if(!overlap(b,p.x,p.z,r-.0002))continue
   const h=top(b,p.z)
   if(h<=ceiling&&p.y-h<=step)tread=Math.max(tread,h)
  }
  if(tread!==-Infinity&&clear(p.x,tread,p.z,p.h,r)){
   p.y=tread;p.vy=0;p.ground=true;return
  }
 }
 const floor=sweepCapsule(p,p.h,r,0,-reach,0)
 if(floor&&floor.ny>=usable){
  p.y-=reach*floor.time;p.ground=true;p.vy=0
 }
}
// Continuous motion in three axes. Contacts remove velocity directed
// into the surface. The next sweep starts at the resolved position,
// including when a crease or a corner introduces a second normal.
export function travel(p:Body,dt:number,r=.32,step=.21){
 const grounded=p.ground&&p.vy<=0
 r=Math.min(r,p.h*.5)
 separate(p,r,around(p.x,p.z,p.x,p.z,r+.02))
 const startY=p.y
 let dx=p.vx*dt,dy=p.vy*dt,dz=p.vz*dt,landed=false
 for(let i=0;i<7;i++){
  if(dx*dx+dy*dy+dz*dz<1e-18)break
  const c=sweepCapsule(p,p.h,r,dx,dy,dz)
  if(!c){p.x+=dx;p.y+=dy;p.z+=dz;break}
  const {time:t,nx,ny,nz,box:b}=c
  p.x+=dx*t;p.y+=dy*t;p.z+=dz*t
  dx*=1-t;dy*=1-t;dz*=1-t
  if((grounded||landed)&&climb(p,b,r,step,dx,dz))return
  if(ny>=usable&&dy<=0){
   // Remove landing velocity without turning impact energy into lateral
   // thrust. A sloping support continues along its actual tangent.
   p.vy=0;landed=true
   dy=b.slope*dz
   if(nx*dx+ny*dy+nz*dz>=-1e-11)continue
  }
  // A near-vertical surface must not convert a horizontal run to a jump.
  if(ny>0&&ny<usable&&nx*dx+nz*dz<0&&dy<=0){
   const len=Math.sqrt(nx*nx+nz*nz)
   project(p,nx/len,0,nz/len)
   const k=(dx*nx+dz*nz)/(len*len)
   dx-=k*nx;dz-=k*nz
  }
  const dn=Math.min(0,dx*nx+dy*ny+dz*nz)
  dx-=dn*nx;dy-=dn*ny;dz-=dn*nz
  project(p,nx,ny,nz)
 }
 settle(p,r,step,grounded||landed,grounded?startY:p.y)
}
