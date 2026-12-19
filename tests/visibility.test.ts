import test from 'node:test'
import assert from 'node:assert/strict'
import {cell,visible} from '../map/visibility.ts'
import {clear,ray} from '../physics/world.ts'
import {SHOT} from '../map/measurements.ts'
test('portal culling preserves visible rays, excludes obstructed rooms and opens near thresholds',()=>{
 let seed=19
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 let samples=0,hidden=0
 for(let j=0;j<9200;j++){
  const x=rnd()*45-22.5,z=rnd()*21-9.5,y=.45+rnd()*1.42
  const a=rnd()*Math.PI*2,h=.8
  const mask=visible(x,z,a,h)
  if(!mask||!clear(x,0,z,y,.22))continue
  if(mask.size<8)hidden++
  const b=a+(rnd()-.5)*h*2,f={x:Math.sin(b),y:0,z:-Math.cos(b)}
  const r=ray({x,y,z},f,24,SHOT)
  for(let u=.38;u<(r?.dist??24);u+=.32){
   const room=cell(x+u*f.x,z+u*f.z,.1)
   if(!room)continue
   samples++
   assert.ok(mask.has(room),[room,x,z,a,b,u].join(' '))
  }
 }
 assert.ok(samples>5000&&hidden>300)
 assert.equal(visible(4.65,7.7,0,.9),null)
})
