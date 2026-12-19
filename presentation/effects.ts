import {COSMETIC} from '../map/measurements.ts'
import * as T from 'three'
import type {Event} from '../sim/match.ts'
import {aim,eye,type Player} from '../sim/controller.ts'
import {flashPos,flashPower} from './lighting.ts'
import {generator} from './fabric.ts'
import {dist} from '../sim/nav.ts'
import {sweepCapsule} from '../physics/world.ts'
const forward=new T.Vector3(0,0,1)
const rnd=generator(2719)
type FX='brass'|'spark'|'scar'|'smoke'|'fire'|'tracer'
const shapes:Record<FX,T.BufferGeometry>={
 brass:new T.CylinderGeometry(.007,.007,.026,6),spark:new T.OctahedronGeometry(.013),
 scar:new T.IcosahedronGeometry(.028,0),smoke:new T.IcosahedronGeometry(.073,1),
 fire:new T.OctahedronGeometry(.117),tracer:new T.BoxGeometry(.006,.006,1)
}
const color={brass:0xeeb976,spark:0xffd581,scar:0x201916,smoke:0xe9dfcd,fire:0xffba51,tracer:0xffdc99}
export class Effects{
 root=new T.Group()
 queue:Event[]=[]
 local=new T.Vector3()
 active=Array.from({length:145},()=>{
  const mesh=new T.Mesh(shapes.spark,new T.MeshBasicMaterial({transparent:true,depthWrite:false}))
  this.root.add(mesh);mesh.visible=false
  return {mesh,velocity:new T.Vector3(),type:'spark' as FX,time:0,duration:0}
 })
 index=0
 spawn(type:FX,pos:T.Vector3,duration:number){
  const fx=this.active[this.index++%this.active.length]
  fx.velocity.set(0,0,0);fx.type=type;fx.duration=duration;fx.time=0
  const m=fx.mesh;m.visible=true;m.position.copy(pos);m.rotation.set(0,0,0);m.scale.set(1,1,1)
  m.geometry=shapes[type];m.material.color.set(color[type]);m.material.opacity=type==='smoke'?.23:.95
  return fx
 }
 update(dt:number,p:Player,players:Player[],intensity:number){
  for(const f of this.active){
   const m=f.mesh
   if(!m.visible)continue
   f.time+=dt
   if(f.time>=f.duration){m.visible=false;continue}
   const a=f.time/f.duration
   if(f.type==='brass'||f.type==='spark'){
    const v=f.velocity,r=f.type==='brass'?.012:.004
    if(v.lengthSq()>.0001){
     const start={x:m.position.x,y:m.position.y-r,z:m.position.z}
     const hit=sweepCapsule(start,2*r,r,v.x*dt,v.y*dt,v.z*dt,COSMETIC)
     m.position.addScaledVector(v,dt*(hit?.time??1))
     if(hit){
      const {nx,ny,nz}=hit
      const bounce=-1.39*(v.x*nx+v.y*ny+v.z*nz)
      v.set(v.x+nx*bounce,v.y+ny*bounce,v.z+nz*bounce).multiplyScalar(.68)
      if(ny>.68&&Math.abs(v.y)<.105){v.set(0,0,0);continue}
     }else m.rotateZ(23*dt)
     v.y-=9.81*dt
    }
   }else m.position.addScaledVector(f.velocity,dt)
   if(f.type==='smoke')m.scale.setScalar(.35+a*2.5)
   m.material.opacity=(1-a)*(f.type==='smoke'?.17:f.type==='fire'?intensity:1)
  }
  flashPower.value*=Math.exp(-20*dt)
  for(const e of this.queue){
   if(e.type!=='shot'&&e.type!=='blast')continue
   const q=players[e.by],local=p.id===e.by
   const origin=new T.Vector3(e.x,e.y,e.z),end=e.to
   if(end&&dist(e,end)>.07){
    const point=new T.Vector3(end.x,end.y,end.z),dir=point.clone().sub(origin).normalize()
    const right=new T.Vector3(Math.cos(q.yaw),0,Math.sin(q.yaw))
    const muzzle=new T.Vector3().copy(e.muzzle??origin)
    if(!local&&dist(muzzle,point)>1){
     const streak=this.spawn('tracer',muzzle.clone().lerp(point,.47),.055)
     streak.mesh.scale.z=dist(point,muzzle)*.77
     streak.mesh.quaternion.setFromUnitVectors(forward,point.clone().sub(muzzle).normalize())
     const fire=this.spawn('fire',muzzle,.042)
     fire.mesh.material.opacity=intensity
     fire.mesh.rotation.z=rnd()
    }
    if(e.material&&e.hit===undefined){
     point.addScaledVector(dir,-.016)
     this.spawn('scar',point,5)
     for(let j=0;j<4;j++){
      const f=this.spawn('spark',point,.11+rnd()*.051)
      f.velocity.set(rnd()-.5,rnd()*.95,rnd()-.5).addScaledVector(dir,-.9)
      f.mesh.material.color.set(e.material==='iron'?0xffcb53:e.material==='wood'?0xc09662:0xe8e2d9)
     }
     this.spawn('smoke',point,.26).velocity.y=.49
    }
    const shellPos=origin.clone().lerp(muzzle,.41).addScaledVector(right,.084)
    shellPos.y-=.15
    const casing=this.spawn('brass',shellPos,.92)
    casing.velocity.copy(right).multiplyScalar(.94+rnd()*.45)
    casing.velocity.y=.47+rnd()*.8
    const smoke=this.spawn('smoke',muzzle,.178)
    smoke.velocity.y=.37
    if(local||flashPower.value<.14){flashPos.value.copy(muzzle);flashPower.value=intensity*.68}
   }
   if(e.type==='blast'){
    flashPos.value.copy(origin);flashPower.value=intensity*4.7
    for(let j=0;j<24;j++){
     const f=this.spawn(j<10?'fire':j<20?'smoke':'spark',origin,.21+rnd()*.31)
     f.velocity.set(rnd()*2-1,rnd()*2,rnd()*2-1).multiplyScalar(2.45)
     f.mesh.scale.setScalar(1.7)
    }
   }
  }
  this.queue.length=0
  const o=eye(p),d=aim(p.yaw,p.pitch);this.local.set(o.x+d.x,o.y+d.y,o.z+d.z)
 }
}
