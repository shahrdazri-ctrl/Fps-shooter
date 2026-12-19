import test from 'node:test'
import assert from 'node:assert/strict'
import {Actor} from '../presentation/actors.ts'
import {player} from '../sim/controller.ts'
import {support} from '../physics/world.ts'

test('shared skinned actor places resting feet on both roof slopes and stairs',()=>{
 const a=new Actor(0)
 assert.equal(a.skin.geometry,new Actor(0).skin.geometry)
 for(const [x,z,yaw] of [[0,3.83,Math.PI/2],[0,-3.82,-Math.PI/2],[0,-8.23,Math.PI/2],[-10,1,0]]){
  const y=support(x,z,1)
  const p=Object.assign(player(0),{x,y,z,bodyYaw:yaw,yaw})
  a.update(p);a.root.updateMatrixWorld(true)
  for(const idx of [6,9]){
   const foot=a.bones[idx].position.clone().applyMatrix4(a.root.matrixWorld)
   const contact=support(foot.x,foot.z,y+.22,.075)
   assert.ok(Math.abs(foot.y-.082-contact)<.0001,[x,z,foot.y,contact].join(' '))
  }
 }
})
test('prone, swap, kick, full turn, fall and mid reload keep actor transforms finite',()=>{
 const a=new Actor(1)
 for(let k=0;k<=120;k++){
  const t=k/120
  const p=Object.assign(player(1),{x:-10,z:1,slot:k%3,stance:2,eye:.52,bodyYaw:0,yaw:t*6.28,age:t,pitch:t*3-1.5,reload:t,dead:2.5-t,hp:k>70?0:100})
  a.update(p);a.root.updateMatrixWorld(true)
  for(const bone of a.bones)assert.ok(bone.matrixWorld.elements.every(Number.isFinite))
 }
})

import {stepLength} from '../sim/controller.ts'
import {carriage,gait} from '../sim/gait.ts'
import {zones,Match} from '../sim/match.ts'
import {dt,tune,rules} from '../sim/tuning.ts'
import {cycle} from '../sim/handling.ts'

test('both feet retain a contact through the stance interval in five directions and speeds',()=>{
 const a=new Actor(0)
 for(const [yaw,vx,vz,stance] of [[0,0,-3.55,0],[Math.PI/2,8.1,0,0],[0,2.91,0,0],[0,0,2.46,0],[Math.PI/2,2.83,0,1]]){
  const p=Object.assign(player(0),{vx,vz,stance,yaw,bodyYaw:yaw,h:tune.height[stance],eye:tune.eye[stance]})
  const speed=Math.hypot(vx,vz),len=stepLength(stance,speed)
  for(const i of [0,1]){
   const foot=a.bones[i?9:6],start=foot.position.clone()
   for(let j=0;j<45;j++){
    p.x=-10+vx*j*dt;p.z=-7.13+vz*j*dt;p.stride=(1-i+j*dt*speed/len)*Math.PI
    const sample=gait(p,carriage(p),i)
    if(sample.phase>=sample.liftOff)break
    a.update(p);a.root.updateMatrixWorld(true)
    const pos=foot.position.clone().applyMatrix4(a.root.matrixWorld)
    if(!j)start.copy(pos)
    assert.ok(start.distanceTo(pos)<1e-6)
   }
  }
 }
})
test('yaw, step, flinch, airborne legs and a crouch share server head and knee centers',()=>{
 const a=new Actor(1),p=Object.assign(player(1),{x:-11,z:-7.14,vz:-5,damageYaw:.78})
 for(let i=0;i<=120;i++){
  p.hurt=i*dt;p.bodyYaw=p.yaw=-1.81+i*.04;p.stride=i*.17;p.ground=i%3!==0
  p.stance=i%2;p.eye=tune.eye[p.stance];p.h=tune.height[p.stance]
  a.update(p);a.root.updateMatrixWorld(true)
  const z=zones(p)
  for(const j of [1,5,8,6,9]){
   const pt=a.bones[j].position.clone().applyMatrix4(a.root.matrixWorld)
   assert.ok(z.some(([q,,s])=>Math.hypot(q.x-pt.x,q.y-pt.y,q.z-pt.z)<1e-6&&(j===1?s>1:s<1)))
  }
 }
})
test('a hit rolls the torso away from the incoming side and recovers without touching aim',()=>{
 const a=new Actor(0),p=Object.assign(player(0),{x:-10,z:-7,hurt:.04,damageYaw:Math.PI/2})
 a.update(p)
 assert.ok(a.bones[1].position.x>.03)
 p.damageYaw=-p.damageYaw;a.update(p)
 assert.ok(a.bones[1].position.x<-.03)
 p.hurt=.5;a.update(p)
 assert.equal(a.bones[1].position.x,0)
 assert.equal(p.yaw,0)
})
test('custom spawn delay leaves the same collapse curve and a fresh pose on return',()=>{
 for(const respawn of [.8,2.5]){
  const m=new Match({...rules,respawn,size:1}),[p,q]=m.state.players
  q.bot=false
  m.damage(p,q,101)
  const y=[]
  for(let j=0;j<Math.ceil(respawn/dt)+2;j++){
   m.step(new Map())
   y.push(carriage(p).headY)
  }
  assert.ok(y[4]>1.57&&y[39]<1&&y[69]<.2)
  assert.equal(p.hp,100);assert.ok(carriage(p).headY>1.6)
 }
})
test('the third person bolt hand leaves at lift and reattaches to the grip',()=>{
 const p=Object.assign(player(0),{slot:1,x:-10,z:-7})
 const a=new Actor(0)
 function hand(age:number){
  p.age=age;a.update(p)
  return a.bones[12].position.clone().sub(a.bones[2].position).applyQuaternion(a.bones[2].quaternion.clone().invert())
 }
 const start=hand(cycle.release)
 const end=hand(cycle.back)
 assert.ok(Math.abs(end.z+.054)<1e-6)
 assert.ok(Math.abs(end.y-.038-.105*Math.sin(.65))<1e-6)
 assert.ok(Math.abs(end.x+.105*Math.cos(.65))<1e-6)
 assert.ok(start.distanceTo(hand(cycle.grip))<1e-5)
})

test('third person muzzle follows world aim during a fast turn including a prone roll',()=>{
 const p=Object.assign(player(1),{x:-10,z:-7,ads:1,pitch:.36})
 const a=new Actor(1)
 for(let i=-40;i<=40;i++){
  p.rollOver=i<0?Math.sin(i*.1):0;p.stance=i<0?2:0;p.eye=tune.eye[p.stance];p.rear=i<0?1.26:0
  p.slot=Math.abs(i)%3;p.bodyYaw=.41;p.yaw=i*.12
  a.update(p);a.root.updateMatrixWorld(true)
  const ray=a.bones[2].position.clone().set(0,0,1).transformDirection(a.bones[2].matrixWorld)
  assert.ok(Math.abs(ray.y-Math.sin(p.pitch))<1e-5)
  assert.ok(Math.abs(ray.x-Math.cos(p.pitch)*Math.sin(p.yaw))<1e-5)
  assert.ok(Math.abs(ray.z+Math.cos(p.pitch)*Math.cos(p.yaw))<1e-5)
 }
})
