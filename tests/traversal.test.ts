import test from 'node:test'
import assert from 'node:assert/strict'
import {control,player,mantle,type Player} from '../sim/controller.ts'
import {dt,idle,K} from '../sim/tuning.ts'
import {clear,ray,support,travel} from '../physics/world.ts'
import {portals,SHOT,THROW} from '../map/measurements.ts'
import {Match} from '../sim/match.ts'
function start(x:number,z:number){
 const y=support(x,z,.12)
 assert.ok(y> -1&&clear(x,y,z,1.8),'bad start '+[x,y,z])
 return Object.assign(player(0),{x,z,y})
}
function drive(p:Player,x:number,z:number,ticks:number,held=0,press=0,yaw=0){
 for(let j=0;j<ticks;j++)control(p,{...idle,x,z,yaw,held,press:j?0:press})
}
test('each portal exercised both ways at a valid height',()=>{
 for(const v of portals){
  const a=v.axis==='x'
  for(const dir of [-1,1]){
   const gap=v.style==='crawl'||v.id==='breach'||v.id.includes('study')?.53:.43
   const x=a?v.at-dir*gap:v.c,z=a?v.c:v.at-dir*.43
   const o={x,y:(v.top+v.sill)/2,z},d={x:a?dir:0,y:0,z:a?0:dir}
   if(v.style==='glass'||v.style==='shutter'){assert.ok(ray(o,d,.86,SHOT));continue}
   assert.equal(ray(o,d,.86,SHOT),null,v.id+' shot')
   assert.equal(ray(o,d,.86,THROW,.055),null,v.id+' throw')
   if(v.style==='vent'){
    assert.ok(!clear(a?v.at:v.c,0,a?v.c:v.at,.7));continue
   }
   const p=start(x,z)
   const low=v.style==='crawl'
   drive(p,d.x,-d.z,low?54:42,0,low?K.prone:0,0)
   if(low){
    assert.ok(Math.abs(p.x-5)<.18,JSON.stringify(p))
    drive(p,d.x,-d.z,2,0,K.prone)
    assert.equal(p.stance,2);assert.ok(p.eye<=.64)
    drive(p,d.x,-d.z,78)
   }
   assert.ok(((a?p.x:p.z)-v.at)*dir>.31,v.id+' '+[dir,p.x,p.y,p.z,p.stance])
  }
 }
})
test('both full kitchen sprints and reverse, stop against counter edge',()=>{
 for(const s of [-1,1]){
  const p=start(s>0?-20:11,-7.13)
  drive(p,s,0,670,K.run)
  assert.ok(p.x*s>(s>0?10.6:19.6),String(p.x))
  drive(p,-s,0,695,K.run)
  assert.ok(p.x*s< (s>0?-19.6:-10.25),String(p.x))
  const q=start(s<0?-16:7,-7.13)
  drive(q,0,-1,160,K.run)
  assert.ok(q.z< -6.24&&q.z> -6.27)
 }
})
test('two roof bands stay supported across the court, central fall is fatal',()=>{
 for(const s of [-1,1]){
  const p=start(-4,s*3.82)
  drive(p,1,0,155,K.run)
  assert.ok(p.x>3&&p.y>-.29&&p.ground,JSON.stringify(p))
  const q=start(0,3.74*s)
  drive(q,0,-s,80)
  assert.ok(Math.abs(q.z)<4.19&&q.y>-.1)
 }
 const m=new Match(),p=m.state.players[0]
 Object.assign(p,{x:0,z:0,y:0});for(let i=0;i<104;i++)m.step(new Map())
 assert.equal(p.hp,0)
})
test('south double jump and intentional misses',()=>{
 for(const dir of [-1,1]){
 for(const launch of [41,48,54,60]){
 const p=start(-dir*6.21,11.49)
 drive(p,dir,0,launch,K.run)
 assert.ok(p.x*dir< -3.2)
 drive(p,dir,0,78,K.run,K.jump)
 assert.ok(p.ground&&Math.abs(p.x)<1.22,JSON.stringify(p))
 drive(p,dir,0,5,K.run)
 drive(p,dir,0,82,K.run,K.jump)
 assert.ok(p.ground&&p.x*dir>3.4,JSON.stringify(p))
 }
 const q=start(-dir*4.28,11.49);drive(q,dir,0,55);drive(q,0,0,140)
 assert.ok(q.y< -3.4)
 }
})
test('stairs blocked by cabinet, dive lands low, valid mantle clears edge',()=>{
 let p=start(0,-7.3)
 drive(p,0,1,134,K.run)
 assert.ok(p.y>.132&&p.z> -8.7)
 p=start(-8,-7.25)
 drive(p,1,0,37,K.run)
 drive(p,1,0,1,K.run,K.dive)
 assert.ok(p.dive&&p.vy>3)
 drive(p,1,0,88)
 assert.ok(p.ground&&p.stance===2)
 p=start(-16,-6.44)
 assert.ok(mantle(p,0,1))
 drive(p,0,-1,56,0,K.jump)
 assert.ok(p.y>.9&&p.ground,JSON.stringify(p))
 p=start(-7.94,1.56)
 assert.equal(mantle(p,1,0),null)
})
test('swept high speed corner, four-way movement, brake and reversal',()=>{
 const p=start(-19.12,4.57)
 p.vx=840;p.vz=-13
 travel(p,dt)
 assert.ok(p.x< -17.48&&p.x> -17.51)
 const q=start(0,-7)
 drive(q,1,1,13,K.run)
 assert.ok(Math.hypot(q.vx,q.vz)<6.26)
 drive(q,0,0,25)
 assert.equal(q.vx,0);assert.equal(q.vz,0)
 const s=start(0,-7)
 drive(s,-1,0,44,K.run)
 assert.ok(s.vx< -6)
 drive(s,1,0,7,K.run);assert.ok(s.vx<0)
 drive(s,1,0,55,K.run);assert.ok(s.vx>6)
})
test('eye keeps momentum on slide entry and respects low headroom',()=>{
 const p=Object.assign(start(-10,1),{vz:-6.25})
 for(let j=0;j<120;j++){
  const prev=p.eye
  drive(p,0,1,1,0,j===0?K.slide:0)
  assert.ok(Math.abs(prev-p.eye)<.118)
  if(j===14)assert.ok(p.eye<.62)
  if(j===0)assert.ok(p.h===.7&&p.eye>1.5)
 }
 for(const dir of [-1,1]){
  const q=Object.assign(start(5-dir*.51,7.76),{vx:6.25*dir})
  for(let j=0;j<40;j++){
   drive(q,dir,0,1,0,j===0?K.slide:0)
   assert.ok(clear(q.x,q.y,q.z,q.eye+.075,.074))
  }
  assert.ok((q.x-5)*dir>.5)
 }
})
