// The old query is still the closest-point ray used for bullet impacts.
// Exercise a repeatable mix of traversals and partly blocked lines.
import {ray,type XYZ} from '../physics/world.ts'
import {VISIBLE} from '../map/measurements.ts'
import {line,dist} from '../sim/nav.ts'
let seed=Number(process.env.SEED)||9742
function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const n=Number(process.env.COUNT)||2048
const places=Array.from({length:n},()=>{
 const x=random()*46-23,z=random()*24-12
 const a={x,y:.5+random()*1.2,z}
 const b={x:Math.min(23,Math.max(-23,x+random()*28-14)),y:.5+random()*1.2,z:Math.min(12,Math.max(-12,z+random()*28-14))}
 return {a,b}
})
function old(a:XYZ,b:XYZ){
 const d=dist(a,b)||1
 return !ray(a,{x:(b.x-a.x)/d,y:(b.y-a.y)/d,z:(b.z-a.z)/d},d,VISIBLE)
}
const base=places.map(({a,b})=>old(a,b))
console.log(n,'lines',base.filter(Boolean).length,'unoccluded')
for(const [i,{a,b}] of places.entries()){
 if(line(a,b)!==base[i])throw Error(JSON.stringify({a,b,index:i}))
}
for(const fn of [old,line]){
 let open=0
 const times:number[]=[]
 for(let it=0;it<29;it++){
  const t=performance.now()
  for(const {a,b} of places)if(fn(a,b))open++
  if(it>=5)times.push(performance.now()-t)
 }
 times.sort((a,b)=>a-b)
 console.log(fn.name,open,'open, batch ms p50/p95',times[12].toFixed(3),times[22].toFixed(3))
}
