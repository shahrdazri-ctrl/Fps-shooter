import {test} from 'node:test'
import assert from 'node:assert/strict'
import {control,eye,player} from '../sim/controller.ts'
import {brain,buildNav,cover,decide,dist,line} from '../sim/nav.ts'
import {K} from '../sim/tuning.ts'
import {clear} from '../physics/world.ts'

test('a wounded bot gets behind the kitchen unit, office jamb and surveillance wall using ordinary commands',()=>{
 buildNav()
 for(const [x,z,ox,oz,stance] of [[-15.5,-7.5,-10.5,-6.5,2],[19,-7.5,8,-6.5,2],[-6.5,1,-14.5,1.5,0],[20,8,17,3.5,0]]){
  const p=Object.assign(player(0),{x,z,yaw:Math.atan2(ox-x,z-oz),hp:46,hurt:0})
  const q=Object.assign(player(1),{x:ox,z:oz})
  assert.ok(line(eye(p),eye(q)))
  const b=brain()
  b.target=1;b.past=.99;b.reaction=.8
  for(let tick=121;tick<225;tick++){
   const u=decide(p,b,[p,q],tick,()=>.3)
   assert.equal(u.held&K.fire,0)
   control(p,u)
   assert.ok(p.ground&&clear(p.x,p.y,p.z,p.h-.01,.315))
  }
  assert.ok(b.hide)
  assert.ok(dist(p,b.hide.spot)<.12)
  assert.equal(p.stance,stance)
  assert.equal(line(eye(p),eye(q)),false)
  const saved={...b.hide.threat}
  q.z=oz-5
  decide(p,b,[p,q],231,()=>.3)
  assert.deepEqual(b.hide.threat,saved)
  decide(p,b,[p,q],291,()=>.3)
  assert.equal(b.hide,null)
 }
})

test('a noise alone, an adjacent attacker and an exposed platform never order a blind retreat',()=>{
 buildNav()
 const p=Object.assign(player(0),{x:-6.5,z:1,hp:39,hurt:0,yaw:Math.PI/2})
 const q=Object.assign(player(1),{x:-14.5,z:1.5,age:.04})
 const b=brain()
 decide(p,b,[p,q],121,()=>.25)
 assert.equal(b.target,-1)
 assert.ok(b.past>0)
 assert.equal(b.hide,null)
 assert.equal(cover(p,{x:-7.6,y:1.58,z:1}),null)
 p.x=0;p.z=3.5
 assert.equal(cover(p,eye(q)),null)
})

test('an empty magazine starts the reload on the way to cover',()=>{
 buildNav()
 const p=Object.assign(player(0),{x:-6.5,z:1,yaw:-Math.PI/2})
 p.rounds[0]=0
 const q=Object.assign(player(1),{x:-14.5,z:1.5})
 const b=brain()
 b.target=q.id;b.past=.99;b.reaction=1
 for(let tick=121;tick<=229;tick++)control(p,decide(p,b,[p,q],tick,()=>.2))
 assert.ok(b.hide&&p.reload>.85)
 assert.equal(line(eye(p),eye(q)),false)
})
