import {blocks,BODY,SHOT,type Block} from '../map/measurements.ts'
export const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v))
export type XYZ={x:number,y:number,z:number}
export const top=(b:Block,z:number)=>b.y+b.h*.5+clamp(z-b.z,-b.d/2,b.d/2)*b.slope
const bins=new Map<number,Block[]>()
function cells(x:number,z:number,u:number,v:number,fn:(key:number)=>void){
 for(let a=Math.floor(x/2);a<=Math.floor(u/2);a++)for(let b=Math.floor(z/2);b<=Math.floor(v/2);b++)fn(a*1000+b)
}
for(const b of blocks)cells(b.x-b.w/2,b.z-b.d/2,b.x+b.w/2,b.z+b.d/2,k=>{
 if(!bins.has(k))bins.set(k,[])
 bins.get(k)!.push(b)
})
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
 const farX=clamp(o.x+d.x*max,-25,25),farZ=clamp(o.z+d.z*max,-14,14)
 for(const b of around(o.x,o.z,farX,farZ,pad,layer)){
  let near=0,far=max,nx=0,ny=0,nz=0
  for(let i=0;i<3;i++){
   const u=i===0?o.x-b.x:i===1?o.y-b.y-b.slope*(o.z-b.z):o.z-b.z
   const s=i===0?d.x:i===1?d.y-b.slope*d.z:d.z
   const l=(i===0?b.w:i===1?b.h:b.d)/2+pad
   if(Math.abs(s)<1e-9){if(Math.abs(u)>l){far=-1;break} continue}
   const a=(-l-u)/s,c=(l-u)/s
   if(Math.min(a,c)>near){near=Math.min(a,c);const n=-Math.sign(s);nx=i===0?n:0;ny=i===1?n:0;nz=i===2?n:-ny*b.slope}
   far=Math.min(far,Math.max(a,c))
   if(near>far)break
  }
  if(far>=near&&far>1e-7&&near<max){max=near;hit={dist:near,nx,ny,nz,box:b}}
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
 for(const b of around(x,z,x,z,r)){
  if(b.y-b.h/2<y+h-.001&&top(b,z)>y+.001&&overlap(b,x,z,r))return false
 }
 return true
}
export type Body=XYZ & {vx:number,vy:number,vz:number,h:number,ground:boolean}
// Rounded box sweep of an upright capsule projected onto the horizontal plane.
// Conservatively flatten caps for floor and overhead clearance.
export function travel(p:Body,dt:number,r=.32,step=.21){
 let dx=p.vx*dt,dz=p.vz*dt
 const grounded=p.ground&&p.vy<=0
 const nearby=around(p.x,p.z,p.x+dx,p.z+dz,r+.03)
 for(let i=0;i<5;i++){
  let t=1,nx=0,nz=0
  for(const b of nearby){
   if(b.y-b.h/2>=p.y+p.h-.0001)continue
   const up=top(b,p.z)-p.y
   if(up<=.0001)continue
   if(grounded&&up<=step&&clear(p.x+dx,p.y+up,p.z+dz,p.h,r)&&clear(p.x,p.y+up,p.z,p.h,r))continue
   const l=b.w/2,k=b.d/2,x=p.x-b.x,z=p.z-b.z
   const a=x-clamp(x,-l,l),c=z-clamp(z,-k,k),len=Math.hypot(a,c)
   if(len<r-1e-6&&len>.000001){
    p.x+=a*(r-len)/len;p.z+=c*(r-len)/len
   }
   if(Math.abs(dx)>1e-9){
    const n=-Math.sign(dx),v=(n*(l+r)-x)/dx
    if(v>=-1e-5&&v<t&&Math.abs(z+dz*v)<=k){t=Math.max(0,v);nx=n;nz=0}
   }
   if(Math.abs(dz)>1e-9){
    const n=-Math.sign(dz),v=(n*(k+r)-z)/dz
    if(v>=-1e-5&&v<t&&Math.abs(x+dx*v)<=l){t=Math.max(0,v);nz=n;nx=0}
   }
   const speed=dx*dx+dz*dz
   if(speed<1e-14)continue
   for(const sx of [-1,1])for(const sz of [-1,1]){
    const ex=x-l*sx,ez=z-k*sz,q=dx*ex+dz*ez
    const disc=q*q-speed*(ex*ex+ez*ez-r*r)
    if(disc<0||q>=0)continue
    const v=(-q-Math.sqrt(disc))/speed
    if(v>=-1e-5&&v<t&&(ex+dx*v)*sx>=0&&(ez+dz*v)*sz>=0){
     t=Math.max(0,v);nx=(ex+dx*v)/r;nz=(ez+dz*v)/r
    }
   }
  }
  const frac=Math.max(0,t-1e-6)
  p.x+=dx*frac;p.z+=dz*frac
  if(t>=1)break
  const vn=p.vx*nx+p.vz*nz
  p.vx-=vn*nx;p.vz-=vn*nz
  const dn=dx*nx+dz*nz
  dx=(dx-dn*nx)*(1-t);dz=(dz-dn*nz)*(1-t)
 }
 const floor=support(p.x,p.z,p.y+(grounded?step:.001),r-.00001)
 let next=p.y+p.vy*dt
 if(p.vy>0)for(const b of nearby){
  const under=b.y-b.h*.5
  if(under>=p.y+p.h-.0001&&next+p.h>under&&overlap(b,p.x,p.z,r)){
   next=under-p.h;p.vy=0
  }
 }
 p.ground=p.vy<=0&&next<=floor+(grounded?.125:0)
 if(p.ground){p.y=floor;p.vy=0}else p.y=next
}
