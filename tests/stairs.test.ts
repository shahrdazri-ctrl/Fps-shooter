import test from 'node:test'
import assert from 'node:assert/strict'
import {climb,climbStart,exitTick,apex,attempt} from '../tools/stairs.ts'
import {stairs,steps} from '../map/measurements.ts'
import {footing} from '../map/footing.ts'
import {control,eye} from '../sim/controller.ts'
import {clear} from '../physics/world.ts'
import {Match} from '../sim/match.ts'
import {dt,idle,rules,K} from '../sim/tuning.ts'
test('V5 two ten-tread flights are clear with a continuous clock through the turn',()=>{
 const p=climbStart()
 let high=0,rises=0,warn=-1
 const surfaces=new Set()
 for(let i=0;i<exitTick;i++){
  const y=eye(p).y
  control(p,climb(i))
  assert.ok(clear(p.x,p.y,p.z,p.h,.315))
  assert.ok(Math.abs(eye(p).y-y)<.05)
  if(p.y>high+.1){high=p.y;rises++}
  surfaces.add(footing(p.x,p.z,p.y))
  if(warn<0&&p.outside)warn=i
  if(warn>=0)assert.ok(Math.abs(p.outside-(i-warn+1)*dt)<1e-8)
 }
 assert.equal(rises,20)
 assert.equal(warn,71)
 assert.ok(Math.abs(p.y-stairs.level)<1e-6&&p.z>stairs.exit&&p.ground)
 assert.deepEqual(surfaces,new Set(['textile','tile','wood','roof']))
})
test('V5 reaches the opposite roof after a short pause, early jump falls and late diagonal reaches tiles',()=>{
 const p=apex()
 assert.equal(attempt(p,29,0).band,'miss')
 assert.equal(attempt(p,39,.366).band,'south')
 const straight=[]
 for(let i=30;i<=45;i++)if(attempt(p,i,0).band==='south')straight.push(i)
 assert.deepEqual(straight,[36,37,38,39,40])
 for(let i=0;i<35;i++)control(p,{...idle,yaw:Math.PI})
 const result=attempt(p,41,0)
 assert.equal(result.band,'south')
 assert.equal(result.uncovered,0)
 assert.ok(Math.abs(result.peak-82*1001/30000)<.035)
})
test('the warning clears on retreat down the original flight',()=>{
 const p=climbStart()
 for(let i=0;i<76;i++)control(p,climb(i))
 assert.ok(p.outside>0)
 for(let i=0;i<120;i++)control(p,{...idle,z:1,held:K.run,yaw:Math.PI})
 assert.equal(p.outside,0)
 assert.ok(p.z>stairs.toe&&p.ground&&Math.abs(p.y)<1e-6&&p.x<stairs.x)
})
test('expiry costs one life on the half landing with no team point and no timer on respawn',()=>{
 const m=new Match({...rules,size:1}),[p,q]=m.state.players
 p.bot=q.bot=false
 Object.assign(p,{x:steps.l,z:steps.turn-.621,y:stairs.level/2})
 const life=p.life
 for(let i=1;i<360;i++)m.step(new Map())
 assert.ok(p.hp>0)
 m.step(new Map())
 assert.equal(p.hp,0)
 assert.equal(p.deaths,1)
 assert.deepEqual(m.state.scores,[0,0])
 for(let i=0;i<rules.respawn/dt+2;i++)m.step(new Map())
 assert.equal(p.life,life+1)
 assert.equal(p.outside,0)
 assert.equal(p.hp,rules.hp)
})
