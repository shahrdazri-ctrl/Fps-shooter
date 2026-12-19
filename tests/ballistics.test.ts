import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,type Event} from '../sim/match.ts'
import {player,control,eye,aim} from '../sim/controller.ts'
import {shotDirection,shotKey} from '../sim/ballistics.ts'
import {K,idle} from '../sim/tuning.ts'
import {recoil} from '../sim/recoil.ts'

test('shot identity partitions lives, rounds and shooters and is independent of random bot draws',()=>{
 const m=new Match(),p=m.state.players[0]
 const keys=new Set<string>()
 for(let k=0;k<1000;k++){
  Object.assign(p,{serial:k%10,life:(k/10|0)%10,id:k/100|0,spread:.08})
  const key=shotKey(1,p),dir=shotDirection(key,p)
  assert.notEqual(key,shotKey(2,p))
  m.rnd();m.rnd()
  assert.deepEqual(dir,shotDirection(key,p))
  assert.ok(Math.abs(Math.hypot(dir.x,dir.y,dir.z)-1)<1e-8)
  keys.add(key)
 }
 assert.equal(keys.size,1000)
})
for(const [slot,r] of recoil.entries())test('profile '+slot+' fires along the pre-kick direction, recovers while tracking and resets',()=>{
 const p=Object.assign(player(0),{slot,x:-11,z:-7.13,ads:1}),m=new Match()
 m.state.players=[p]
 const yaw=Math.PI/2
 const tick=(press=0,pitch=-.1)=>control(p,{...idle,press,yaw,held:K.aim,pitch},m.emit)
 tick(K.fire)
 const e=m.events.find(e=>e.type==='shot')!
 assert.ok(e.shotId&&e.direction&&e.normal&&e.material)
 const target=aim(yaw,-.1)
 assert.ok(Math.abs(e.direction.y-target.y)<.0003)
 assert.ok(Math.abs(e.normal.x**2+e.normal.y**2+e.normal.z**2-1)<1e-7)
 assert.ok(p.kick>.007)
 for(let j=0;j<140;j++)tick(0,-.17)
 assert.equal(p.pitch,-.17);assert.equal(p.yaw,yaw)
 assert.ok(Math.abs(p.kick)<.0001&&Math.abs(p.sway)<.0001)
 assert.equal(p.shots,0)
 assert.ok(140/120>r.reset)
 assert.equal(m.events.filter(e=>e.type==='eject'&&e.shotId===shotKey(1,p)).length,+(slot===1))
})
test('a suppressed bore produces a single blocking surface even when the eye can see beyond it',()=>{
 const m=new Match(),p=m.state.players[0]
 Object.assign(p,{x:-14.92,z:-8.322,y:0,pitch:0,yaw:Math.PI/2,ads:0,eye:1.128})
 const e:Event={...eye(p),type:'shot',by:0,id:1,life:1,tick:1,slot:0}
 m.shoot(e,p)
 assert.ok(e.blocked&&e.normal&&e.material&&e.to!.x<-13.85)
 assert.equal(e.hit,undefined)
})

test('a face above the west counter takes the shot and the hidden lower body does not',()=>{
 for(const [height,visible] of [[1.62,true],[.51,false]] as const){
  const m=new Match(),[p,q]=m.state.players
  Object.assign(p,{x:-16.35,z:-8.13,yaw:Math.PI/2,pitch:Math.atan((height-1.62)/3.35),ads:1,slot:1})
  Object.assign(q,{x:-13,z:-8.13,yaw:-Math.PI/2,bodyYaw:-Math.PI/2})
  m.state.players=[p,q]
  const e:Event={...eye(p),type:'shot',by:0,id:1,life:1,tick:1,slot:1}
  m.shoot(e,p)
  if(visible)assert.ok(e.head&&e.hit===1&&e.kill)
  else assert.ok(e.normal&&!e.hit&&q.hp===100)
 }
})
