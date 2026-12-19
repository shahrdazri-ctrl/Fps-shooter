import assert from 'node:assert/strict'
import test from 'node:test'
import {clear,sweepCapsule,ray} from '../physics/world.ts'
import {BODY,SHOT,VISIBLE,THROW,room,worktop,comparisonFov} from '../map/measurements.ts'
import {footing} from '../map/footing.ts'
test('west entry, washroom sill, turn radius and reverse clear the lever side',()=>{
 for(const x of [-12.64,-12.35,-12.074])for(const h of [1.84,1.195,.675]){
  const p={x,y:.002,z:-2.883},end=-11.821
  assert.ok(clear(x,p.y,end,h))
  assert.equal(sweepCapsule(p,h,.32,0,0,end-p.z),undefined)
  assert.equal(sweepCapsule({...p,z:end},h,.32,0,0,p.z-end),undefined)
 }
 assert.equal(footing(-12.39,-11.087),'textile')
 assert.equal(room(-12.4,-11.29),'Bath')
 assert.equal(room(-15.259,-10.103),'West kitchen')
 assert.ok(Math.abs(comparisonFov(46)!-57.48)<.1)
 assert.equal(comparisonFov(45),undefined)
})
test('west basin, leaf and return block at distinct elevations',()=>{
 for(const mask of [BODY,SHOT,VISIBLE,THROW]){
  const o={x:-12.398,y:.736,z:-10.922}
  assert.equal(ray(o,{x:1,y:0,z:0},1.4,mask)?.box.id,'Wbasin')
  assert.equal(ray({...o,y:1.135},{x:1,y:0,z:0},1.4,mask),null)
  assert.equal(ray(o,{x:-1,y:0,z:0},1.4,mask)?.box.id,'Wwash leaf')
  for(const z of [worktop.tip-.01,worktop.tip-1.8]){
   const start={x:-16,y:.931,z},d={x:1,y:0,z:0}
   assert.equal(ray(start,d,2.4,mask)?.box.id,'Wcounter')
   if(z> -9)assert.equal(ray({...start,y:1.124},d,2.4,mask),null)
  }
 }
})
