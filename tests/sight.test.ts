import test from 'node:test'
import assert from 'node:assert/strict'
import {ray,visible,type XYZ} from '../physics/world.ts'
import {VISIBLE} from '../map/measurements.ts'
function equal(a:XYZ,b:XYZ){
 const n=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)||1
 const d={x:(b.x-a.x)/n,y:(b.y-a.y)/n,z:(b.z-a.z)/n}
 const hit=ray(a,d,n,VISIBLE)
 if(!!hit===visible(a,b))assert.fail(JSON.stringify({a,b,hit}))
}
test('sight traversal matches full-precision ray queries on axis, grid corners, verticals and zero-length lines',()=>{
 for(let x=-20;x<=20;x+=2)for(let z=-10;z<=10;z+=2)for(const sign of [-1,1]){
  const a={x,z,y:.52}
  equal(a,a);equal(a,{x,z,y:4})
  equal(a,{x:x+sign*3.9,y:1.57,z})
  equal(a,{x,y:1.08,z:z+sign*3.9})
  for(const dir of [-1,1])equal(a,{x:x+sign*3.9,z:z+dir*3.9,y:1.62})
 }
 assert.equal(visible({x:NaN,y:0,z:0},{x:0,y:0,z:0}),false)
})
test('sight traversal returns the same answer on long and short slanted segments',()=>{
 let seed=104729
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const p=()=>({x:rnd()*46-23,y:rnd()*5-.5,z:rnd()*24-12})
 for(let j=0;j<12000;j++)equal(p(),p())
})
