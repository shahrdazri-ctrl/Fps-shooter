import test from 'node:test'
import assert from 'node:assert/strict'
import {ray} from '../physics/world.ts'
import {SHOT,VISIBLE,THROW,BODY} from '../map/measurements.ts'

test('west court view and both balcony bedroom thresholds remain open beside the solid outer walls',()=>{
 for(const layer of [SHOT,VISIBLE,THROW,BODY]){
  for(const s of [-1,1]){
   const x=-5-s*.51,y=1.634
   assert.equal(ray({x,y,z:0},{x:s,y:0,z:0},1,layer),null)
   assert.match(ray({x,y,z:-2.81},{x:s,y:0,z:0},1,layer)!.box.id,/Wcourt/)
   const z=10-s*.509
   for(const x of [-5.85,1.933])assert.equal(ray({x,y,z},{x:0,y:0,z:s},1,layer),null)
   for(const x of [-13.313,-2.02]){
    const hit=ray({x,y,z},{x:0,y:0,z:s},1,layer)!
    assert.equal(hit.box.kind,x<-10?'shutter':'wall')
   }
  }
 }
})
test('opposite balcony shots cross center at standing and crouching height',()=>{
 for(const s of [-1,1])for(const y of [1.62,1.12]){
  assert.equal(ray({x:-5.364*s,y,z:0},{x:s,y:0,z:0},10.73,SHOT),null)
 }
})
