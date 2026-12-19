import test from 'node:test'
import assert from 'node:assert/strict'
import {ray,clear} from '../physics/world.ts'
import {SHOT,THROW,supper} from '../map/measurements.ts'

test('dining cover from both sides, including the gap below the apron',()=>{
 const {x,z}=supper
 for(const sign of [-1,1]){
  const o={x:x-sign*1.05,y:1.62,z},d={x:sign,y:0,z:0}
  for(const y of [1.62,1.12,.524]){
   assert.equal(ray({...o,y},d,2.1),null)
  }
  assert.equal(ray({...o,y:.76},d,2.1)?.box.id,'dinner')
  assert.match(ray({...o,y:.524,z:z+.486},d,2.1,SHOT)!.box.id,/back/)
  assert.match(ray({...o,y:.524,z:z+.89},d,2.1,THROW,.055)!.box.id,/post/)
 }
 assert.ok(!clear(x,0,z,.7))
 assert.ok(clear(x,.821,z,1.8))
})
test('salon spring blocks grazing projectiles but leaves the rounded opening clear',()=>{
 const d={x:1,y:0,z:0}
 assert.match(ray({x:-17,y:3.018,z:6.265},d,1.2)!.box.id,/spring/)
 assert.equal(ray({x:-17,y:2.664,z:6.265},d,1.2),null)
})
