import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {surface} from './fabric.ts'
const alloy=0x414953,edge=0x677079,brass=0xc78c4d,poly=0x1d222a,wrap=0x30353d,skin=0x985438
export function material(color:number,metal=.22,roughness=.53,cloth=false){
 return new T.MeshStandardMaterial({color,metalness:metal,roughness,map:cloth?surface('cloth'):null})
}
export const metal=material(alloy,.54,.36),silver=material(edge,.51,.41),bronze=material(brass,.54,.4),dark=material(poly,.29,.51),rubber=material(wrap,.02,.78,true),glove=material(0x55493a,.04,.82,true),flesh=material(skin,.03,.81)
export function mesh(root:T.Object3D,g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number){
 const object=new T.Mesh(g,m);object.position.set(x,y,z);root.add(object);return object
}
export const shape=(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,r=.005)=>mesh(p,r&&Math.min(w,h,d)>.006?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m,x,y,z)
export function bulb(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
 const b=mesh(p,new T.SphereGeometry(1,10,7),m,x,y,z)
 b.scale.set(w,h,d);return b
}
export function tube(root:T.Object3D,m:T.Material,x:number,y:number,z:number,r:number,h:number,r2=r,n=16){
 const b=mesh(root,new T.CylinderGeometry(r,r2,h,n),m,x,y,z);b.rotation.x=Math.PI/2;return b
}
export function batch(group:T.Group){
 const batches=new Map<T.Material,T.BufferGeometry[]>()
 for(const node of group.children.slice())if(node instanceof T.Mesh){
  node.updateMatrix()
  const g=node.geometry.index?node.geometry.toNonIndexed():node.geometry.clone()
  g.applyMatrix4(node.matrix)
  if(node.material.vertexColors)unwrap(g)
  if(!batches.has(node.material))batches.set(node.material,[])
  batches.get(node.material)!.push(g)
  node.removeFromParent()
 }
 for(const [m,gs] of batches)mesh(group,mergeGeometries(gs),m,0,0,0)
}

// Soft edge wear follows the normal of each bevel. Detail maps keep a
// common physical scale, including on small screws and folding hardware.
export function finish(color:number,metal=.48,roughness=.37,pattern='anodized'){
 const m=material(color,metal,roughness)
 m.map=surface(pattern)
 m.roughnessMap=m.map
 m.vertexColors=true
 return m
}
function unwrap(g:T.BufferGeometry){
 const {position:p,normal,uv}=g.attributes,shade=[]
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const nx=Math.abs(normal.getX(i)),ny=Math.abs(normal.getY(i)),nz=Math.abs(normal.getZ(i))
  const edge=1-Math.max(nx,ny,nz)
  const light=1+Math.min(.8,edge*2.7)*(.78+.22*Math.cos(x*947+z*540+y*809))
  shade.push(light,light,light)
  uv.setXY(i,(nz>.65?x:z)*5,(ny>.65?x:y)*5)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(shade,3))
}
export function cap(root:T.Object3D,mat:T.Material,x:number,y:number,z:number,r:number,depth:number,n=12){
 const q=tube(root,mat,x,y,z,r,depth,r,n)
 q.rotation.set(0,0,Math.PI/2)
 return q
}
export function screw(root:T.Object3D,x:number,y:number,z:number,r:number){
 const side=Math.sign(x)
 cap(root,dark,x,y,z,r*1.25,.0016,16)
 cap(root,silver,x+side*.0009,y,z,r,.0017,16)
 cap(root,dark,x+side*.0018,y,z,r*.53,.0004,6).rotation.x=z*72
 shape(root,metal,x+side*.0021,y,z,.00045,r*.16,r*.78,0).rotation.x=z*72
}
// Closed chamfered cross sections, arbitrary sweep along Z. The profile
// can vary around the ejection port, front block and the stock.
type Course=[number,number,number,number,number]
export function shell(root:T.Object3D,m:T.Material,sections:Course[]){
 const points:number[]=[],indices:number[]=[],uv:number[]=[]
 for(const [z,y,w,h,d] of sections){
  const x=w/2,l=y-h/2,t=y+h/2,k=points.length/3
  for(const [u,v] of [[-x,l+d],[-x+d,l],[x-d,l],[x,l+d],[x,t-d],[x-d,t],[-x+d,t],[-x,t-d]]){
   points.push(u,v,z);uv.push(z*6.2,v*6.2)
  }
  if(k)for(let i=0;i<8;i++){
   const a=k-8+i,b=k-8+(i+1)%8
   indices.push(a,b,b+8,a,b+8,a+8)
  }
 }
 const e=points.length/3-8
 for(let i=1;i<7;i++)indices.push(0,i+1,i,e,e+i,e+i+1)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices)
 const flat=g.toNonIndexed()
 flat.computeVertexNormals()
 return mesh(root,flat,m,0,0,0)
}
