import test from 'node:test'
import assert from 'node:assert/strict'
import {ray,clear} from '../physics/world.ts'
import {SHOT,THROW,terminals,stations} from '../map/measurements.ts'
import {control,player} from '../sim/controller.ts'
import {idle,K} from '../sim/tuning.ts'

test('the lane between watch desks and the fireplace stays clear, including a prone aim line',()=>{
 for(const s of [-1,1]){
  const z=2.4-5.8*s,p=Object.assign(player(0),{x:19.824,z})
  for(const y of [.524,1.12,1.62])assert.equal(ray({x:p.x,y,z},{x:0,y:0,z:s},11.6),null)
  for(let t=0;t<186;t++)control(p,{...idle,held:K.run,z:1,yaw:s===1?Math.PI:0})
  assert.ok((p.z-z)*s>10.9,String(p.z))
 }
})
test('work surface blocks an eye above the monitor base and allows a low line through the knee space',()=>{
 const d={x:1,y:0,z:0}
 for(const z of terminals){
  const o={x:21,y:1.162,z}
  assert.match(ray(o,d,1.8,SHOT)!.box.id,/terminal/)
  assert.match(ray(o,d,1.8,THROW,.055)!.box.id,/terminal/)
  assert.equal(ray({...o,y:1.62},d,1.8),null)
  assert.match(ray({...o,y:.796},d,1.8)!.box.id,/watch/)
  assert.equal(ray({...o,y:.524},d,1.8),null)
 }
 for(const [low] of stations){
  assert.match(ray({x:21,y:.44,z:low+.069},d,1.8)!.box.id,/leg/)
 }
 assert.equal(clear(22.28,0,-1.319,.7),true)
 assert.equal(clear(22.28,0,-1.319,1.8),false)
 assert.match(ray({x:20,y:1.226,z:1.24},d,4)!.box.id,/comms/)
 assert.match(ray({x:21.58,y:1.226,z:6.89},{x:0,y:0,z:1},4)!.box.id,/whiteboard/)
})
