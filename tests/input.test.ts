import test from 'node:test'
import assert from 'node:assert/strict'
import {control,player} from '../sim/controller.ts'
import {dt,idle,K,guns} from '../sim/tuning.ts'
import {clear,ray} from '../physics/world.ts'
import {SHOT,THROW} from '../map/measurements.ts'
test('fixed time scheduler across refresh rates',()=>{
 const run=(fps:number)=>{
 let bank=0,tick=0
 const p=Object.assign(player(1),{x:-11,z:-2})
 const shots:number[]=[]
 for(let i=0;i<fps*2;i++){
 bank+=1/fps
 while(bank>=dt-1e-9){
 control(p,{...idle,held:K.fire|K.aim,x:tick<60?1:0},c=>{if(c==='shot')shots.push(tick)})
 tick++;bank-=dt
 }
 }
 return {shots,x:p.x,stance:p.stance,ammo:p.rounds[0],tick}
 }
 const a=run(30)
 for(const fps of [60,120,144])assert.deepEqual(run(fps),a)
 assert.equal(a.ammo,11);assert.equal(a.tick,240)
})
test('sight and throw vents exclude motion, eastern crawl rejects standing',()=>{
 for(const l of [SHOT,THROW]){
 assert.equal(ray({x:-3.8,y:1.25,z:5.14},{x:1,y:0,z:0},.94,l,.055),null)
 assert.ok(ray({x:-3.8,y:1.58,z:5.14},{x:1,y:0,z:0},.94,l))
 }
 assert.ok(!clear(-3.3,0,5.14,.7));assert.ok(clear(4.65,0,6.22,.7));assert.ok(!clear(4.65,0,6.22,1.24))
})
test('transfer is atomic across swap',()=>{
 for(const before of [false,true]){
 let p=Object.assign(player(1),{x:-11,z:-2});p.rounds[0]=6
 control(p,{...idle,press:K.reload})
 for(let i=0;i<Math.floor(guns[0].insert/dt)+(before?-2:2);i++)control(p,idle)
 control(p,{...idle,slot:2})
 assert.equal(p.rounds[0],before?6:35);assert.equal(p.reserve[0]+p.rounds[0],146);assert.equal(p.reload,0)
 }
})
