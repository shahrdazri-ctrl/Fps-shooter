import test from 'node:test'
import assert from 'node:assert/strict'
import {control,player} from '../sim/controller.ts'
import {idle,K,dt,guns} from '../sim/tuning.ts'

test('reversing aim retains phase through every partial tick in all slots',()=>{
 for(const [slot,g] of guns.entries()){
  for(let stop=1;stop<Math.ceil(g.ads/dt);stop++){
   const p=Object.assign(player(0),{x:-11,z:-7.13,slot})
   for(let j=0;j<stop;j++)control(p,{...idle,held:K.aim})
   const near=p.ads
   assert.ok(near>0&&near<1)
   control(p,idle)
   assert.ok(p.ads>=0&&p.ads<near&&near-p.ads<=dt/(.7*g.ads)+1e-9)
   const low=p.ads
   control(p,{...idle,held:K.aim})
   assert.ok(p.ads>low&&Math.abs(p.ads-low-dt/g.ads)<1e-9)
   for(let j=0;j<60;j++)control(p,idle)
   assert.equal(p.ads,0);assert.equal(p.sightExit,0)
  }
 }
})
