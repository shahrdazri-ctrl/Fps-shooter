import {test} from 'node:test'
import assert from 'node:assert/strict'
import {type Block,ALL,THROW} from '../map/measurements.ts'
import {cast,contact,distance} from '../physics/capsule.ts'
import {clear,ray,sweepCapsule,travel} from '../physics/world.ts'
import {control,eye,player} from '../sim/controller.ts'
import {dt,idle,K} from '../sim/tuning.ts'
const unit:Block={x:0,y:0,z:0,w:1,h:1,d:1,mask:ALL,slope:0,id:'test',kind:'wall',color:0,mat:'test'}
function near(a:number,b:number,tol=.00002){
 assert.ok(Math.abs(a-b)<tol,a+' vs '+b)
}
test('exact rounded head and heel contact against a box corner, including a near miss',()=>{
 const r=.32,h=1.8
 for(const sign of [1,-1]){
  const start={x:-4,y:sign===1?.5-.095:-.5+.095-h,z:.7}
  const hit=cast([unit],start,h,r,8,0,0)
  assert.ok(hit)
  const q=Math.sqrt(r*r-.225**2-.2**2)
  near(hit.time,(3.5-q)/8)
  near(hit.nx,-q/r);near(hit.ny,sign*.225/r);near(hit.nz,.2/r)
  assert.equal(cast([unit],{...start,z:.74},h,r,8,0,0),undefined)
 }
})
test('capsules starting in a cabinet, a wall or a sloping roof are separated',()=>{
 for(const [x,y,z] of [[-14.2,0,-8.1],[-14.02,0,-5.04],[0,-.33,3.643]]){
  const p=Object.assign(player(0),{x,y,z})
  assert.ok(!clear(x,y,z,p.h))
  travel(p,dt)
  assert.ok(clear(p.x,p.y,p.z,p.h))
  assert.ok(p.ground)
  const next={...p}
  travel(next,dt)
  near(p.x,next.x);near(p.y,next.y);near(p.z,next.z)
 }
})
test('simultaneous descent and forward sweep catches a thin counter, then resolves a two-wall crease',()=>{
 const p=Object.assign(player(0),{x:-16,y:1.28,z:-8.1,vx:595,vy:-290,ground:false})
 const h=sweepCapsule(p,p.h,.32,p.vx*dt,p.vy*dt,0)
 assert.equal(h?.box.id,'Wcounter')
 travel(p,dt)
 assert.ok(p.x< -14.89&&clear(p.x,p.y,p.z,p.h))
 const q=Object.assign(player(0),{x:-16.3,z:-5.22,vx:480,vz:480})
 travel(q,dt)
 near(q.x,-14.42);near(q.z,-5.02);near(q.vx,0);near(q.vz,0)
})
test('replay frame before missed roof landing from 1d38740, reflected north and south',()=>{
 for(const d of [-1,1]){
  const p=Object.assign(player(0),{x:-3.8932199883,y:-.12875,z:3.3599674439*d,
   vx:.8865484412,vy:-6.45,vz:1.2018570578*d,ground:false})
  travel(p,dt)
  assert.ok(p.ground);assert.equal(p.vy,0)
  near(p.y,-.134+(d*p.z-3.64)*.182+.32*(Math.sqrt(1+.182**2)-1))
  for(let j=0;j<44;j++){
   p.vy-=18*dt;travel(p,dt)
   assert.ok(p.ground&&p.y>-.2&&clear(p.x,p.y,p.z,p.h))
  }
 }
})
test('stairs stay supported, eye stays continuous, jump ascent ignores snapping',()=>{
 for(const run of [0,K.run]){
  const p=Object.assign(player(0),{x:0,z:-7.13})
  const levels:number[]=[]
  for(let j=0;j<162;j++){
   const y=eye(p).y
   control(p,{...idle,z:j<80?1:-1,held:run})
   assert.ok(p.ground&&p.vy===0,JSON.stringify([j,p.y,p.vy,p.z]))
   assert.ok(Math.abs(eye(p).y-y)<.055)
   if(levels.at(-1)!==p.y)levels.push(p.y)
  }
  assert.deepEqual(levels.map(y=>Math.round(y*1000)),[0,155,310,465,310,155,0])
 }
 const p=Object.assign(player(0),{x:0,z:-7.13})
 control(p,{...idle,press:K.jump})
 assert.ok(!p.ground&&p.vy>5&&p.y>0)
})
test('upward sweep catches the underside of the duct and fast throw normals have unit length',()=>{
 const p=Object.assign(player(0),{x:6.5,z:6.22,h:.7,vy:415,ground:false})
 travel(p,dt)
 near(p.y,.49);near(p.vy,0);assert.ok(!p.ground)
 const h=ray({x:0,y:3,z:3.5},{x:0,y:-1,z:0},8,THROW,.057)
 assert.equal(h?.box.id,'roof1')
 assert.ok(h&&h.nz<-.1)
 near(Math.hypot(h.nx,h.ny,h.nz),1)
})
test('fixed-seed oblique capsule sweeps agree with independently sampled box distances',()=>{
 let seed=6201
 const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const plane=contact(unit)
 for(let j=0;j<320;j++){
  const h=.66+rnd()*1.14,r=.32
  const p={x:-2,y:rnd()*2.8-2,z:rnd()*2-1}
  const ay=rnd()*3-1.5,az=rnd()*2-1
  const hit=cast([unit],p,h,r,4,ay,az)
  const gap=(t:number)=>Math.hypot(Math.max(0,Math.abs(-2+4*t)-.5),
   Math.max(0,p.y+ay*t+r-.5,-.5-(p.y+ay*t+h-r)),Math.max(0,Math.abs(p.z+az*t)-.5))-r
  if(hit){
   near(gap(hit.time),0)
   assert.ok(gap(hit.time-.0001)>0)
  }else for(let i=0;i<=200;i++)assert.ok(gap(i/200)>=-1e-8)
  const q=rnd()
  if(gap(q)>0)near(distance(unit,p.x+4*q,p.y+ay*q,p.z+az*q,h,r,plane),gap(q))
 }
})
