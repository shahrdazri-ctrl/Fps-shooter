import assert from 'node:assert/strict'
import test from 'node:test'
import {CROSS} from '../map/measurements.ts'
import {Match} from '../sim/match.ts'
import {dist,line,nearest} from '../sim/nav.ts'
import {eye} from '../sim/controller.ts'
import {clear,support} from '../physics/world.ts'
import {rules} from '../sim/tuning.ts'

test('full teams start on supported, separated points outside the opposing sightline',()=>{
 const m=new Match()
 for(const p of m.state.players){
  assert.ok(clear(p.x,p.y,p.z,p.h,.35)&&nearest(p))
  assert.ok(Math.abs(support(p.x,p.z,.15)-p.y)<1e-5)
  for(const q of m.state.players)if(q!==p){
   assert.ok(dist(q,p)>=1.3)
   if(q.team!==p.team)assert.equal(line(eye(p),eye(q)),false,'line '+p.id+'→'+q.id)
  }
 }
})
test('occupied duel start loses priority on respawn',()=>{
 const m=new Match({...rules,size:1})
 const [p,q]=m.state.players
 m.damage(p,q,1000)
 Object.assign(q,{x:p.x,y:p.y,z:p.z,bot:false})
 const life=p.life
 for(let i=0;i<282;i++)m.step(new Map())
 assert.equal(p.life,life+1)
 assert.ok(p.hp===100&&dist(p,q)>1.3&&clear(p.x,p.y,p.z,p.h,.35))
})
test('a bot can replay its decisions from the same seed through multiple lives',()=>{
 const sample=(seed:number)=>{
  const m=new Match({...rules,limit:5})
  m.seed=seed;m.restart()
  m.state.players[0].bot=true
  const trace:number[][]=[]
  for(let i=0;i<2100&&!m.state.over;i++){
   m.step(new Map())
   for(const e of m.events)if(e.kill||e.type==='shot')trace.push([e.tick,e.by,e.hit??-1])
   m.events=[]
  }
  return trace
 }
 const a=sample(9744)
 assert.ok(a.length>10)
 assert.deepEqual(a,sample(9744))
 assert.notDeepEqual(a,sample(9751))
})

test('a wounded bot brakes after a scaffold landing instead of sliding off it',()=>{
 const m=new Match()
 const [p,q]=m.state.players
 Object.assign(p,{x:CROSS,y:-.1,z:11.5,vx:6.15,vz:0,hurt:.12,bot:true,yaw:Math.PI/2})
 Object.assign(q,{x:CROSS+4.25,y:-.045,z:11.5,bot:false})
 for(const other of m.state.players.slice(2))Object.assign(other,{hp:0,dead:99})
 for(let i=0;i<105;i++){
  m.step(new Map())
  assert.equal(p.slide,0)
  assert.ok(p.y>-.13)
 }
})
test('a crouched defender leaves sights and jumps to the platform from either side',()=>{
 for(const dir of [-1,1]){
  const m=new Match(),p=m.state.players[0]
  for(const other of m.state.players.slice(1))Object.assign(other,{hp:0,dead:99})
  const b=m.brains[0]
  Object.assign(p,{x:CROSS-dir*3.52,y:-.045,z:11.23,bot:true,yaw:dir*Math.PI/2,ads:1,h:1.24,stance:1,want:1,eye:1.07})
  const landing=nearest({x:CROSS-dir,y:-.1,z:11.5})!
  b.route=[landing];b.plan=1.5
  let airborne=false,landed=false
  for(let j=0;j<150;j++){
   m.step(new Map())
   if(p.vy>2)airborne=true
   if(airborne&&p.ground){landed=true;break}
  }
  assert.ok(landed&&Math.abs(p.x-CROSS)<1.34&&p.stance===0)
 }
})

test('do not attempt the east leap at walk speed during a magazine exchange',()=>{
 for(const dir of [-1,1]){
  const m=new Match(),p=m.state.players[0],b=m.brains[0]
  for(const q of m.state.players.slice(1))Object.assign(q,{hp:0,dead:99})
  Object.assign(p,{x:CROSS-dir*3.81,y:-.045,z:11.54,bot:true,yaw:dir*Math.PI/2,vx:dir*3.51,reload:.345})
  p.rounds[0]=6
  b.route=[nearest({x:CROSS-dir,y:-.1,z:11.5})!];b.plan=3
  let airborne=false,landed=false
  for(let j=0;j<318;j++){
   m.step(new Map())
   if(p.vy>2){assert.equal(p.reload,0);airborne=true}
   if(airborne&&p.ground){landed=true;break}
  }
  assert.ok(landed&&Math.abs(p.x-CROSS)<1.34)
 }
})
