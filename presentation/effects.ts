import {COSMETIC} from '../map/measurements.ts'
import * as T from 'three'
import type {Event} from '../sim/match.ts'
import {type Player} from '../sim/controller.ts'
import {flashPos,flashPower} from './lighting.ts'
import {generator} from './fabric.ts'
import {dist} from '../sim/nav.ts'
import {sweepCapsule} from '../physics/world.ts'
const forward=new T.Vector3(0,0,1)
const rnd=generator(2719)
type FX='brass'|'spark'|'scar'|'smoke'|'fire'|'tracer'
function casing(){
 // Turn the rim, extractor groove and hollow case in one strip. Bake
 // a cylindrical highlight so brass remains legible in dark rooms.
 const points=[[0,-13],[6.9,-13],[6.9,-11],[5.71,-10.8],[5.71,-9.2],[6.7,-8.5],
  [6.28,12.6],[6.28,13],[5.71,13],[5.46,8],[0,7]].map(([x,y])=>new T.Vector2(x*.001,y*.001))
 const g=new T.LatheGeometry(points,12)
 const colors=[]
 for(let j=0;j<g.attributes.position.count;j++){
  const i=j%points.length,t=j/points.length*Math.PI/6
  const k=i>7?.091:i===6?.9:.47+.22*Math.cos(t)+.66*Math.max(0,Math.cos(2*t+.8))**4
  colors.push(k,.89*k,.71*k)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return g
}
const shapes:Record<FX,T.BufferGeometry>={
 brass:casing(),spark:new T.OctahedronGeometry(.013),
 scar:new T.CircleGeometry(.026,8),smoke:new T.IcosahedronGeometry(.073,1),
 fire:new T.OctahedronGeometry(.117),tracer:new T.BoxGeometry(.006,.006,1)
}
const color={brass:0xeeb976,spark:0xffd581,scar:0x201916,smoke:0xe9dfcd,fire:0xffba51,tracer:0xffdc99}
for(const g of Object.values(shapes))if(!g.attributes.color){
 g.setAttribute('color',new T.BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3))
}
export class Effects{
 root=new T.Group()
 queue:Event[]=[]
 local=new T.Vector3()
 active=Array.from({length:145},()=>{
  const mesh=new T.Mesh(shapes.spark,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}))
  this.root.add(mesh);mesh.visible=false
  return {mesh,velocity:new T.Vector3(),type:'spark' as FX,shotId:'',time:0,duration:0}
 })
 index=0
 spawn(type:FX,pos:T.Vector3,duration:number,shotId=''){
  const fx=this.active[this.index++%this.active.length]
  fx.velocity.set(0,0,0);fx.type=type;fx.shotId=shotId;fx.duration=duration;fx.time=0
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
   if(e.type!=='shot'&&e.type!=='eject'&&e.type!=='blast')continue
   const q=players[e.by],local=p.id===e.by&&e.life===p.life&&e.slot===p.slot
   const origin=new T.Vector3(e.x,e.y,e.z),end=e.to,id=e.shotId
   const intended=new T.Vector3().copy(e.muzzle??origin)
   const muzzle=local&&!e.blocked?this.local:intended
   if(q&&q.life===e.life&&(e.type==='eject'||(e.type==='shot'&&e.slot!==1))){
    const right=new T.Vector3(Math.cos(q.yaw),0,Math.sin(q.yaw))
    const port=origin.clone().lerp(muzzle,.41).addScaledVector(right,.079)
    if(e.type==='eject'&&!local)port.addScaledVector(new T.Vector3(Math.sin(q.yaw),0,-Math.cos(q.yaw)),.37)
    port.y-=.064
    const casing=this.spawn('brass',port,.92,id)
    casing.velocity.copy(right).multiplyScalar(1.04+rnd()*.48)
    casing.velocity.y=.51+rnd()*.8
    casing.mesh.rotation.x=rnd()*3
   }
   if(end&&dist(e,end)>.008){
    const point=new T.Vector3(end.x,end.y,end.z),dir=point.clone().sub(origin).normalize()
    const range=dist(muzzle,point)
    if(!e.blocked&&range>.64){
     const streak=this.spawn('tracer',muzzle.clone().lerp(point,local?.31:.5),.043,id)
     streak.mesh.scale.z=range*(local?.56:.93)
     streak.mesh.quaternion.setFromUnitVectors(forward,point.clone().sub(muzzle).normalize())
    }
    if(!local){
     const fire=this.spawn('fire',muzzle,.042,id)
     fire.mesh.material.opacity=intensity
     fire.mesh.rotation.z=rnd()
    }
    if(e.material&&e.hit===undefined&&e.normal){
     const normal=new T.Vector3().copy(e.normal)
     if(normal.lengthSq()<.01)normal.copy(dir).negate()
     point.addScaledVector(normal,.003)
     const scar=this.spawn('scar',point,5,id)
     scar.mesh.quaternion.setFromUnitVectors(forward,normal)
     const metal=e.material==='iron',wood=['wood','parquet','shutter'].includes(e.material)
     const brittle=['tile','glass'].includes(e.material)
     const tint=metal?0xffb04c:wood?0x9a7146:brittle?0xc7dfef:0xd7cab9
     for(let j=0;j<(metal?6:wood?4:3);j++){
      const f=this.spawn('spark',point,.11+rnd()*(metal?.167:.093),id)
      f.velocity.set(rnd()-.5,rnd()-.34,rnd()-.5).addScaledVector(normal,.72+rnd()).multiplyScalar(metal?2.27:1)
      f.mesh.material.color.set(tint)
      f.mesh.scale.set(.61,wood?1.65:metal?2.4:1,.53)
     }
     if(!metal){
      const dust=this.spawn('smoke',point,.26,id)
      dust.velocity.copy(normal).multiplyScalar(.28);dust.velocity.y+=.39
      dust.mesh.material.color.set(tint)
     }
    }else if(e.hit!==undefined){
     const tuft=this.spawn('smoke',point,.084,id)
     tuft.mesh.material.color.set(0x684743);tuft.velocity.copy(dir).multiplyScalar(-.41)
    }
    const smoke=this.spawn('smoke',muzzle,.167,id)
    smoke.velocity.copy(dir).multiplyScalar(.69);smoke.velocity.y+=.33
    if(local||flashPower.value<.14){flashPos.value.copy(intended);flashPower.value=intensity*.68}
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
 }
}
