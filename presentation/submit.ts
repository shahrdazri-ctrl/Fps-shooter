import * as T from 'three'
import {cell} from '../map/visibility.ts'

// Reuse uploaded vertex buffers. One conservative world-space bound
// per group, then keep the original triangle order (equal-depth decals).
type Group={room?:string,box:T.Box3,id:number}
export class Submission{
 private groups:Group[]=[]
 private index:T.BufferAttribute
 private streamed:T.BufferAttribute
 private bins:Uint32Array
 private active:Uint8Array
 private planes:Float32Array
 private geometry:T.BufferGeometry
 private twoSided:boolean
 constructor(mesh:T.Mesh,twoSided:boolean){
  const g=this.geometry=mesh.geometry,src=this.index=g.getIndex()!
  this.twoSided=twoSided
  this.streamed=new T.BufferAttribute(src.array.slice(),1).setUsage(T.DynamicDrawUsage)
  this.bins=new Uint32Array(src.count/3)
  this.planes=new Float32Array(src.count/3*4)
  const bins=new Map<string,Group>()
  const points=g.getAttribute('position')
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),mid=new T.Vector3()
  for(let j=0,p=0;j<src.count;j+=3,p+=4){
   a.fromBufferAttribute(points,src.array[j])
   b.fromBufferAttribute(points,src.array[j+1])
   c.fromBufferAttribute(points,src.array[j+2])
   mid.copy(a).add(b).add(c).multiplyScalar(1/3)
   const radius=Math.sqrt(Math.max(a.distanceToSquared(mid),b.distanceToSquared(mid),c.distanceToSquared(mid)))
   const room=Math.min(a.y,b.y,c.y)<-.18||Math.max(a.y,b.y,c.y)>3.29?undefined:cell(mid.x,mid.z,radius+.08)
   const k=[room,Math.floor(mid.x/3),Math.floor(mid.y/4),Math.floor(mid.z/3)].join('/')
   let bin=bins.get(k)
   if(!bin){bin={room,box:new T.Box3(),id:bins.size};bins.set(k,bin)}
   bin.box.expandByPoint(a).expandByPoint(b).expandByPoint(c)
   this.bins[j/3]=bin.id
   b.sub(a).cross(c.sub(a)).normalize()
   this.planes[p]=b.x;this.planes[p+1]=b.y;this.planes[p+2]=b.z;this.planes[p+3]=b.dot(a)-.003
  }
  this.groups=[...bins.values()]
  for(const group of this.groups)group.box.expandByScalar(.01)
  this.active=new Uint8Array(bins.size)
 }
 restore(){
  this.geometry.setIndex(this.index)
  this.geometry.setDrawRange(0,Infinity)
 }
 update(cam:T.Vector3,view:T.Frustum,visible:Set<string>|null){
  const {x,y,z}=cam,planes=this.planes,src=this.index.array,dst=this.streamed.array
  const {active,bins,twoSided}=this
  let n=0
  for(const group of this.groups){
   active[group.id]=Number((!group.room||!visible||visible.has(group.room))&&view.intersectsBox(group.box))
  }
  for(let i=0,j=0,p=0;i<bins.length;i++,j+=3,p+=4){
   if(!active[bins[i]]||(!twoSided&&x*planes[p]+y*planes[p+1]+z*planes[p+2]<planes[p+3]))continue
   dst[n++]=src[j];dst[n++]=src[j+1];dst[n++]=src[j+2]
  }
  this.geometry.setIndex(this.streamed)
  this.geometry.setDrawRange(0,n)
  if(n){
   this.streamed.clearUpdateRanges()
   this.streamed.addUpdateRange(0,n)
   this.streamed.needsUpdate=true
  }
 }
}
