import * as T from 'three'
import {batch,mesh} from './rig.ts'
import type {Player} from '../sim/controller.ts'
import {rules} from '../sim/tuning.ts'
import {clamp} from '../physics/world.ts'
function shape(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,_radius=0){
 return mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z)
}
function bulb(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
 const a=mesh(p,new T.SphereGeometry(1,9,6),m,x,y,z);a.scale.set(w,h,d);return a
}
const charcoal=new T.MeshStandardMaterial({color:0x202124,roughness:.85}),metal=new T.MeshStandardMaterial({color:0x313339}),web=new T.MeshStandardMaterial({color:0x535441}),mask=new T.MeshStandardMaterial({color:0x101215})
export class Actor {
 root=new T.Group()
 spine=new T.Group()
 legs=[new T.Group(),new T.Group()]
 arms=[new T.Group(),new T.Group()]
 barrel=new T.Group()
 shadow=new T.Group()
 constructor(team:number){
 const cloth=new T.MeshStandardMaterial({color:team?0x745343:0x41535d})
 const marker=new T.MeshBasicMaterial({color:team?0xff734c:0x44e4e7})
 const b=this.spine
 this.root.add(b,...this.legs)
 shape(b,cloth,0,.26,0,.422,.515,.279,.09)
 shape(b,web,0,.285,.039,.471,.414,.301,.066)
 shape(b,charcoal,0,.22,-.16,.386,.34,.12,.041)
 shape(b,marker,0,.37,-.223,.271,.035,.016)
 shape(b,charcoal,0,.027,0,.457,.075,.32,.024)
 for(let j=-1;j<2;j++)shape(b,web,j*.119,.174,-.217,.102,.19,.074,.013)
 bulb(b,charcoal,0,.653,0,.134,.183,.153)
 bulb(b,web,0,.747,0,.166,.13,.183)
 shape(b,mask,0,.667,.11,.259,.106,.128,.04)
 shape(b,marker,0,.67,.172,.219,.019,.011,.003)
 shape(b,marker,0,.365,.194,.23,.035,.011,.003)
 for(let j=0;j<2;j++){
  const s=j?1:-1,l=this.legs[j],a=this.arms[j]
  l.position.x=s*.128
  mesh(l,new T.CapsuleGeometry(.117,.26,3,8),cloth,0,-.179,0)
  shape(l,charcoal,0,-.59,.01,.182,.462,.191,.047)
  shape(l,web,0,-.401,.084,.188,.188,.106,.051)
  shape(l,mask,0,-.841,.057,.194,.179,.3,.042)
  a.position.set(s*.246,.418,0)
  mesh(a,new T.CapsuleGeometry(.089,.246,3,8),cloth,0,-.151,0)
  shape(a,marker,0,-.082,0,.183,.056,.186,.019)
  shape(a,charcoal,-s*.071,-.327,.145,.149,.15,.371,.05).rotation.y=-s*.37
  bulb(a,mask,-s*.105,-.299,.31,.084,.082,.093)
  b.add(a);batch(l);batch(a)
 }
 shape(this.barrel,metal,0,0,.13,.087,.137,.629,.021)
 shape(this.barrel,mask,0,.014,.452,.046,.052,.33)
 shape(this.barrel,metal,0,-.131,.169,.064,.201,.079)
 this.barrel.position.set(-.102,.418,.251);b.add(this.barrel)
 batch(b);batch(this.barrel)
 for(let j=0;j<3;j++){
  const disk=mesh(this.shadow,new T.CircleGeometry(.56-j*.126,16),new T.MeshBasicMaterial({color:0x1a1111,transparent:true,opacity:.16,depthWrite:false}),0,.016,0)
  disk.rotation.x=-Math.PI/2
 }
 }
 update(p:Player){
 const down=p.hp===0?clamp((rules.respawn-p.dead)*3,0,1):0
 const low=p.stance===2,crouch=p.stance===1
 const pace=Math.min(1,Math.hypot(p.vx,p.vz)/4)
 const walk=Math.sin(p.stride)*pace
 this.root.position.set(p.x,p.y+(low?.33:crouch?.558:.936)+Math.abs(walk)*.026,p.z)
 this.shadow.position.set(p.x,p.y,p.z);this.shadow.visible=p.ground
 this.root.rotation.set((low?1.45:0)+down*1.5,Math.PI-p.bodyYaw,0,'YXZ')
 this.root.position.y*=1-.73*down
 this.spine.rotation.set(-p.pitch*.43-.14*p.ads,p.bodyYaw-p.yaw,p.hurt<.145?.12:0,'YXZ')
 this.barrel.rotation.x=-p.pitch*.5+p.reload*.22
 for(let j=0;j<2;j++){
  const s=j?1:-1
  this.legs[j].scale.y=crouch?.66:1
  this.legs[j].rotation.x=s*walk*.63-(crouch?.36:0)
  this.legs[j].rotation.z=.08*s+walk*.18*Math.sin(p.yaw)
  this.arms[j].rotation.x=-.94-.29*p.ads+.16*walk*s+(j||!p.reload?0:.53)
 }
 }
}
