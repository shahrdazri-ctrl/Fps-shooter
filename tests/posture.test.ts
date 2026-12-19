import test from 'node:test'
import assert from 'node:assert/strict'
import {Actor} from '../presentation/actors.ts'
import {player} from '../sim/controller.ts'
import {carriage} from '../sim/gait.ts'
import {upper,toWorld} from '../sim/posture.ts'
import {zones} from '../sim/match.ts'
import {clear} from '../physics/world.ts'

test('arm targets stay at the visible shoulders, elbows and grips while turning, running, reloading or swapping',()=>{
 const a=new Actor(1)
 const q=Object.assign(player(1),{x:-11,z:-7.134})
 for(let i=0;i<142;i++){
  q.bodyYaw=i*.102;q.yaw=q.bodyYaw+Math.cos(i*.114)*.6
  q.slot=i%3;q.pitch=.161*Math.sin(i*.073)
  q.rush=i<50?.96:0;q.vz=i<50?-7.47:0
  q.ads=i<50?0:i<80?.947:0
  q.reload=i>80&&i<129?(i-80)*.033:0;q.swap=i>=130?.18:0
  q.stride=i*.115
  a.update(q);a.root.updateMatrixWorld(true)
  const pieces=zones(q)
  for(let k=10;k<=15;k++){
   const pt=a.bones[k].position.clone().applyMatrix4(a.root.matrixWorld)
   assert.ok(pieces.some(([v,,scale])=>scale<1&&pt.distanceTo(v as typeof pt)<1e-5),[k,i,pt.toArray()].join(' '))
  }
 }
})
test('a running head and gun tuck against a wall without giving an attacker a target through it',()=>{
 const a=new Actor(1)
 for(const z of [-9,-3.5,1.5,8.5])for(const slot of [0,1,2]){
  const q=Object.assign(player(1),{x:-22.572,z,bodyYaw:-Math.PI/2,yaw:-Math.PI/2,vx:-8,rush:1,eye:1.435,slot})
  assert.ok(clear(q.x,0,q.z,q.h))
  const m=carriage(q),pose=upper(q,m)
  const [h,r]=zones(q)[0]
  assert.ok(m.headZ<.168,String(z))
  assert.ok(clear(h.x,h.y-r,h.z,2*r,r))
  for(const [c,r,s] of zones(q).filter(zone=>zone[2]===.79)){
   assert.ok(c.x-r>=-22.901&&s<1)
  }
  a.update(q)
  assert.ok(toWorld(q,m,pose.weapon.position).x>-22.906)
 }
})
test('window run hand span, scoped pitch and forward lean agree across the transition to aim',()=>{
 const a=new Actor(1)
 for(const slot of [0,1,2])for(let j=0;j<=16;j++)for(let i=0;i<16;i++){
  const ads=j/16,rush=1-ads
  const q=Object.assign(player(1),{x:20.715,z:1.561,vz:-7.8*rush,rush,ads,stride:i*Math.PI/8,eye:1.62-.185*rush,bodyYaw:0,yaw:-.317,slot})
  a.update(q)
  for(const k of [10,13])assert.ok(a.bones[k].position.distanceTo(a.bones[k+2].position)<.65)
  if(!ads&&slot===1){
   assert.ok(a.bones[1].position.z>.193)
   const up=a.bones[1].position.clone().set(0,0,1).applyQuaternion(a.bones[2].quaternion).y
   assert.ok(up<-.092&&up>-.286)
  }
 }
})
