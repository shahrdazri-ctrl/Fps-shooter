import test from 'node:test'
import assert from 'node:assert/strict'
import {crossCourt} from '../tools/atrium.ts'
import {player,control} from '../sim/controller.ts'
import {K,idle,tune} from '../sim/tuning.ts'
import {carriage,gait,knee} from '../sim/gait.ts'
import {clear} from '../physics/world.ts'

test('two running jumps over each roof band in both directions reach the opposite door',()=>{
 for(const side of [-1,1])for(const edge of [-1,1])for(const keys of [true,false]){
  const r=crossCourt(side,edge,false,keys)
  assert.deepEqual(r.via,['jump','jump'])
  assert.equal(r.ticks.length,4)
  assert.equal(r.lost,false)
  assert.ok(r.time>=1.8&&r.time<=2.2)
  const walk=crossCourt(side,edge,true,keys)
  assert.deepEqual(walk.via,['climb','climb'])
  assert.equal(walk.lost,false)
  assert.ok(walk.time>3.2&&walk.time<3.6)
 }
})
test('side jump folds the legs while upper body stays on the ordinary jump arc',()=>{
 const run=(x:number)=>{
  const p=Object.assign(player(0),{x,z:.18,y:-.045,vz:6.7,sprint:true,rush:1,age:1})
  const out=[]
  for(let k=0;k<43;k++){
   control(p,{...idle,yaw:Math.PI,z:1,held:K.run,press:k?0:K.jump})
   assert.ok(clear(p.x,p.y,p.z,p.h-.001,.319))
   const m=carriage(p)
   for(const i of [0,1]){
    const foot=gait(p,m,i),q=knee(m,foot)
    assert.ok(foot.y>.07&&q.y>.05)
    assert.ok(Math.abs(Math.hypot(q.x-foot.x,q.y-foot.y,q.z-foot.z)-.458)<.001)
   }
   out.push({top:p.y+p.h,eye:p.y+p.eye,tuck:p.tuck,y:p.y,hip:p.y+m.h})
  }
  return out
 }
 const rail=run(4.04),terrace=Object.assign(player(0),{x:-7.95,z:11.38,y:-.045,vx:6.7,sprint:true,rush:1,age:1})
 for(const [k,s] of rail.entries()){
  control(terrace,{...idle,yaw:Math.PI/2,z:1,held:K.run,press:k?0:K.jump})
  assert.equal(terrace.tuck,0)
  assert.ok(Math.abs(s.hip-terrace.y-carriage(terrace).h)<.001)
  assert.ok(Math.abs(s.top-terrace.y-terrace.h)<1e-6)
  assert.ok(Math.abs(s.eye-terrace.y-terrace.eye)<.001)
 }
 assert.ok(rail[40].y>1.1&&rail[40].tuck>.5)
})
test('the center rail, idle jumps and a missed leap cannot trigger a side vault',()=>{
 for(const [x,z,speed,yaw] of [[4.29,0,7,-Math.PI/2],[4.08,.46,0,Math.PI],[0,3.28,6.5,0]]){
  const p=Object.assign(player(0),{x,y:x===0?-.198:-.045,z,vx:speed*Math.sin(yaw),vz:-speed*Math.cos(yaw)})
  for(let k=0;k<140;k++){
   control(p,{...idle,yaw,z:1,held:K.run,press:k?0:K.jump})
   assert.equal(p.vault,0);assert.equal(p.tuck,0)
   if(k===0)assert.ok(p.vy<tune.jump)
  }
  if(!x)assert.ok(p.y< -2)
  if(z===0)assert.ok(p.x>3.43)
 }
})
test('a prone request in a vault waits for landing and can be cancelled without extra height',()=>{
 const start=()=>Object.assign(player(0),{x:4.04,z:.18,y:-.045,vz:6.7,sprint:true,rush:1,age:1})
 const flight=start(),queued=start(),cancelled=start()
 for(let k=0;k<94;k++){
  const u={...idle,yaw:Math.PI,z:1,held:K.run,press:k===0?K.jump:0}
  control(flight,u)
  control(queued,{...u,press:k===33?K.prone:u.press})
  control(cancelled,{...u,press:k===33||k===35?K.prone:u.press})
  assert.equal(cancelled.y+cancelled.h,flight.y+flight.h)
  assert.equal(cancelled.y+cancelled.eye,flight.y+flight.eye)
  if(!flight.ground)assert.equal(queued.y+queued.h,flight.y+flight.h)
 }
 assert.ok(queued.ground&&cancelled.ground)
 assert.equal(queued.stance,2)
 assert.equal(cancelled.stance,0)
})
