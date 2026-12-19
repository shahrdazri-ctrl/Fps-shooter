import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {control,player} from '../sim/controller.ts'
import {idle,tune} from '../sim/tuning.ts'
import {clear} from '../physics/world.ts'

test('recorded crawl commands reproduce both planes, preserve clearance and fit the two viewer intervals',()=>{
 const input=readFileSync('docs/reference/elbow.csv','utf8').trim().split('\n').slice(1).map(s=>s.split(',').map(Number))
 for(const direction of [0,1]){
  const rows=input.filter(r=>r[0]===direction)
  const [,,,x,eye,z,yaw]=rows[0]
  const p=Object.assign(player(0),{x,z,h:tune.height[2],eye,stance:2,want:2,yaw,bodyYaw:yaw,vx:direction?0:tune.crawl,vz:direction?tune.crawl:0})
  let end=0
  for(const [,tick,time,posX,camY,posZ,look,pitch,stance,,forward,side] of rows){
   assert.ok(Math.hypot(p.x-posX,p.z-posZ,p.eye-camY)<.0001)
   assert.equal(p.stance,stance)
   assert.ok(clear(p.x,p.y,p.z,p.h,.319)&&p.ground)
   if(!end&&(direction?p.x<4.65:p.z<4.6))end=tick
   assert.ok(Math.abs(time-tick/120)<.00001)
   control(p,{...idle,yaw:look,pitch,x:side,z:forward})
  }
  assert.ok(end>0)
  for(const span of [46,49])assert.ok(Math.abs(end/4-span)<=4)
 }
})
