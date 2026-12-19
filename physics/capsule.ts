// Vertical capsule versus a finite, optionally sloping prism. The sphere
// centre is at foot + radius. Expand the prism down by the length of the
// capsule's spine. This preserves both rounded ends on tilted surfaces.
import type {Block} from '../map/measurements.ts'
import type {XYZ} from './world.ts'
export type Contact={box:Block,nx:number,ny:number,nz:number,time:number,gap:number}
export const tolerance=.000002
const limit=(x:number,k:number)=>Math.max(-k,Math.min(k,x))
export function contact(b:Block):Contact{
 return {box:b,nx:0,ny:0,nz:0,time:0,gap:0}
}
// In the YZ cross section the two long edges are parallel. Clamp along
// the vertical ends first, then project to a finite sloping edge if needed.
export function distance(b:Block,x:number,y:number,z:number,h:number,r:number,out:Contact){
 const s=b.slope,l=b.w*.5,k=b.d*.5,hi=b.h*.5,lo=-hi-Math.max(0,h-2*r)
 x-=b.x;z-=b.z;y+=r-b.y
 const dx=x-limit(x,l)
 let q=limit(z,k)
 const v=y-s*q
 let dy=0
 if(v<lo||v>hi){
  const edge=v>hi?hi:lo
  if(s)q=limit((z+s*(y-edge))/(1+s*s),k)
  dy=y-edge-s*q
 }
 const dz=z-q,len=Math.sqrt(dx*dx+dy*dy+dz*dz)
 out.box=b
 if(len>1e-11){
  out.nx=dx/len;out.ny=dy/len;out.nz=dz/len
  return out.gap=len-r
 }
 // The spine penetrates the solid. Project out through the closest face,
 // even for an exactly centred start where the nearest-point vector is zero.
 const ax=l-Math.abs(x),az=k-Math.abs(z)
 const up=hi-v,down=v-lo,inv=s?1/Math.sqrt(1+s*s):1
 const ay=Math.min(up,down)*inv
 if(ay<ax&&ay<az){
  out.nx=0;out.ny=up<=down?inv:-inv;out.nz=-s*out.ny
 }else if(ax<az){
  out.nx=x>=0?1:-1;out.ny=0;out.nz=0
 }else{
  out.nx=0;out.ny=0;out.nz=z>=0?1:-1
 }
 return out.gap=-r-Math.min(ax,ay,az)
}
export function cast(solids:readonly Block[],p:XYZ,h:number,r:number,dx:number,dy:number,dz:number):Contact|undefined{
 let hit:Contact|undefined,first=1
 const loX=Math.min(p.x,p.x+dx)-r,hiX=Math.max(p.x,p.x+dx)+r
 const loZ=Math.min(p.z,p.z+dz)-r,hiZ=Math.max(p.z,p.z+dz)+r
 const loY=Math.min(p.y,p.y+dy),hiY=Math.max(p.y,p.y+dy)+h
 const plane=contact(solids[0])
 for(const b of solids){
  // Fine wooden rails only enter the shot and debris casts. Their local
  // up is identical to world up, so the capsule itself is unchanged.
  if(b.axis){
   const {x:c,z:s}=b.axis,x=p.x-b.x,z=p.z-b.z
   const origin={x:c*x+s*z,y:p.y,z:c*z-s*x}
   const q=cast([{...b,x:0,z:0,axis:undefined}],origin,h,r,c*dx+s*dz,dy,c*dz-s*dx)
   if(q&&q.time<=first){
    first=q.time
    hit={...q,box:b,nx:c*q.nx-s*q.nz,nz:c*q.nz+s*q.nx}
   }
   continue
  }
  const extent=.5*(b.h+Math.abs(b.slope)*b.d)
  if(b.y+extent<loY||b.y-extent>hiY||b.x+b.w*.5<loX||b.x-b.w*.5>hiX||
     b.z+b.d*.5<loZ||b.z-b.d*.5>hiZ)continue
  // Exact tangency against contiguous floor pieces or a flush wall
  // cannot obstruct parallel travel.
  if((b.y+extent<=loY+1e-10&&dy>=0)||(b.y-extent>=hiY-1e-10&&dy<=0)||
     (b.x+b.w*.5<=loX+1e-10&&dx>=0)||(b.x-b.w*.5>=hiX-1e-10&&dx<=0)||
     (b.z+b.d*.5<=loZ+1e-10&&dz>=0)||(b.z-b.d*.5>=hiZ-1e-10&&dz<=0))continue
  // A closest point on a convex offset gives a separating plane. Motion
  // cannot touch before crossing that plane, so this advance is conservative
  // at any velocity, even when the end point is beyond a thin surface.
  let t=0
  for(let j=0;j<16;j++){
   const gap=distance(b,p.x+dx*t,p.y+dy*t,p.z+dz*t,h,r,plane)
   const toward=-(dx*plane.nx+dy*plane.ny+dz*plane.nz)
   if(toward<=1e-11)break
   if(gap<=tolerance||j===15){
    // In a grazing case that hasn't converged, stop at the safe lower bound.
    hit={...plane,time:t};first=t
    break
   }
   t+=gap/toward
   if(t>first+1e-12)break
   t=Math.min(first,t)
  }
 }
 return hit
}
