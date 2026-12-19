import test from 'node:test'
import assert from 'node:assert/strict'
import {ray} from '../physics/world.ts'
import {BODY,SHOT,VISIBLE,COSMETIC,CAMERA,THROW,INTERACT,casements} from '../map/measurements.ts'
import {line} from '../sim/nav.ts'
import {barrel} from '../sim/barrel.ts'
import {player,eye} from '../sim/controller.ts'
import {Match} from '../sim/match.ts'
import {dist} from '../sim/nav.ts'
const toZ={x:0,y:0,z:1}
test('a balcony gap is open to bullets, debris and sight but guarded for traversal and throws',()=>{
 const gap={x:-19.67,y:.61,z:12},post={...gap,x:-19.76}
 for(const mask of [BODY,THROW,CAMERA,INTERACT]){
  assert.equal(ray(gap,toZ,.5,mask)?.box.kind,'rail')
 }
 for(const mask of [SHOT,VISIBLE,COSMETIC]){
  assert.equal(ray(gap,toZ,.5,mask),null)
  assert.equal(ray(post,toZ,.5,mask)?.box.kind,'bar')
  assert.equal(ray({...gap,y:1},toZ,.5,mask)?.box.kind,'bar')
 }
 assert.ok(line(gap,{...gap,z:12.5}))
 assert.ok(!line(post,{...post,z:12.5}))
})
test('open leaf uses oriented glazing bars and an empty pane in each casement',()=>{
 for(const {x,z,dx,dz,top,reach} of casements){
  const d={x:dz,y:0,z:-dx}
  const start=(k:number,y:number)=>({x:x+dx*reach*k-d.x*.14,y,z:z+dz*reach*k-d.z*.14})
  const pane=start(.66,top*.5),rail=start(.66,.072+2*(top-.133)/5),muntin=start(.5,top*.5)
  assert.equal(ray(pane,d,.28,SHOT),null)
  assert.equal(ray(pane,d,.28,THROW)?.box.kind,'leaf')
  for(const o of [rail,muntin]){
   const hit=ray(o,d,.28,SHOT)!
   assert.equal(hit.box.kind,'member')
   assert.ok(Math.abs(hit.nx*d.x+hit.nz*d.z+1)<1e-6)
   assert.ok(Math.abs(hit.dist-(o===rail?.108:.115))<1e-6)
   const pad=ray(o,d,.28,COSMETIC,.006)!
   assert.ok(Math.abs(hit.dist-pad.dist-.006)<1e-6)
  }
 }
})
test('the proud edge of a doorway catches both a muzzle and a moving capsule',()=>{
 for(const mask of [SHOT,CAMERA,INTERACT,THROW,BODY]){
  const hit=ray({x:-9.7,y:.94,z:6.805},{x:1,y:0,z:0},1,mask,mask===BODY?.088:0)
  assert.equal(hit?.box.kind,'trim')
 }
})

test('crouched bore catches a counter even when the reticle sees the next room',()=>{
 const m=new Match(),p=Object.assign(player(0),{x:-15.105,y:0,z:-8.12,eye:1.07,yaw:Math.PI/2,ads:1})
 for(const q of m.state.players)q.hp=0
 const dir={x:1,y:0,z:0}
 assert.equal(ray(eye(p),dir,1.7,SHOT),null)
 for(const i of [0,1,2]){
  p.slot=i
  const {tip,hit}=barrel(p)
  assert.equal(hit?.box.id,i===2?undefined:'Wcounter')
  m.emit('shot',p)
  const e=m.events.pop()!
  assert.deepEqual(e.muzzle,tip)
  if(i!==2){
   assert.equal(e.material,'wood')
   assert.ok(dist(tip,e.to!)<.04)
  }
 }
})
test('clearance follows pitch and aim, stays independent of the spread sample',()=>{
 const p=Object.assign(player(0),{x:-7.38,y:0,z:-7,eye:1.62,yaw:Math.PI*.5})
 for(const i of [0,1,2])for(const ads of [0,.3,1])for(const pitch of [-1,-.5,0,.5,1]){
  Object.assign(p,{slot:i,ads,pitch})
  const view=barrel(p)
  assert.ok(!view.hit)
  p.spread=.075
  assert.deepEqual(barrel(p).tip,view.tip)
  assert.ok(Math.abs(dist(eye(p),view.tip)-view.length)<1e-10)
  p.spread=0
 }
})
