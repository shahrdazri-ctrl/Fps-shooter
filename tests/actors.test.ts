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
