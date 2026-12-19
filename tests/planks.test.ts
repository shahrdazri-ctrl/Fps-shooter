import test from 'node:test'
import assert from 'node:assert/strict'
import {WEST_STAGE as centre,WEST_DECK} from '../map/measurements.ts'
import {control,player} from '../sim/controller.ts'
import {clear,support} from '../physics/world.ts'
import {idle,K} from '../sim/tuning.ts'
import {Match} from '../sim/match.ts'
import {path} from '../sim/nav.ts'

test('both planter jumps with a full stop, aimed shot, then short run-up to the far side',()=>{
 for(const d of [-1,1])for(const runup of [18,21,24,27,30]){
  const p=Object.assign(player(0),{x:centre-4.45*d,y:-.045,z:11.294,yaw:d*Math.PI/2})
  const phases:number[]=[]
  for(let k=0;k<436;k++){
   const jump=k===0||k===70||k===300+runup,run=k<124||k>=300
   const was=p.ground
   control(p,{...idle,yaw:p.yaw,z:run?1:0,held:run?K.run:K.aim,press:jump?K.jump:k===230?K.fire:0})
   assert.ok(clear(p.x,p.y,p.z,p.h))
   if(!was&&p.ground)phases.push(k)
   if(k===45)assert.ok(p.mantle)
   if(k===239)assert.ok(p.rounds[0]===34&&p.ads===1&&p.vx===0&&Math.abs(p.y-WEST_DECK)<.001)
  }
  assert.deepEqual(phases,runup===18?[55,148,385,429]:[55,148,388+runup])
  assert.ok(p.ground&&Math.abs(p.y+.045)<.001&&d*(p.x-centre)>4.8)
 }
})
test('leaving the west planter without jumping drops through a genuine gap',()=>{
 for(const d of [-1,1]){
  assert.ok(support(centre-2.59*d,11.36,2)<-3)
  const p=Object.assign(player(0),{x:centre-3.65*d,y:1.05,z:11.36,yaw:d*Math.PI/2})
  for(let k=0;k<200;k++)control(p,{...idle,yaw:p.yaw,z:k<28?1:0})
  assert.ok(p.y< -3.4)
 }
})
test('bots can plan the new two-way route and cross on regular input',()=>{
 for(const dir of [1,-1])for(const z of [11.3,11.55,11.82]){
  const m=new Match(),p=m.state.players[0]
  for(const other of m.state.players.slice(1))Object.assign(other,{hp:0,dead:99})
  const b=m.brains[0],life=p.life
  Object.assign(p,{x:centre-5.34*dir,y:-.045,z,yaw:-dir*Math.PI/2,bot:true})
  b.route=path(p,{x:centre+5.34*dir,y:-.045,z:11.5})
  assert.ok(b.route.some(n=>n.z>10.48&&Math.abs(n.x-centre)<1.35))
  b.plan=9
  let climb=false,touch=false
  for(let k=0;k<410;k++){
   m.step(new Map())
   if(p.mantle)climb=true
   if(p.ground&&Math.abs(p.y-WEST_DECK)<.001)touch=true
   if(touch&&!b.bridge)break
  }
  assert.ok(climb&&touch&&p.life===life&&p.ground&&p.hp>0&&dir*(p.x-centre)>4.32,JSON.stringify(p))
 }
})
