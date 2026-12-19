import {test} from 'node:test'
import assert from 'node:assert/strict'
import {control,player} from '../sim/controller.ts'
import {buildNav,path,brain,decide,dist} from '../sim/nav.ts'
import {clear,support} from '../physics/world.ts'

test('bot movement traverses both roof slopes, inside and outside edges, and returns by the balcony rail',()=>{
 buildNav()
 // Hold one goal fixed to isolate the local steering from route selection.
 for(const side of [-1,1])for(const band of [-1,1]){
  for(const [a,z] of [[3,3],[3.5,3.5],[3,0],[0,0],[0,3],[4,3]]){
   const p=Object.assign(player(0),{x:4*side,z:a*band,yaw:-side*Math.PI/2,pitch:0,y:support(4*side,a*band,.1)})
   const b=brain(),goal={x:-4*side,z:band*z,y:support(-4*side,z*band,.1)}
   b.plan=100;b.variant=1;b.route=path(p,goal)
   assert.ok(b.route.length>10)
   let timer=0,climbing=false,mantles=0,jumps=0
   while(timer<830&&b.route.length){
    const u=decide(p,b,[p],timer++,()=>.15)
    control(p,u)
    if(!climbing&&p.mantle)mantles++
    if(p.vy>4.8)jumps++
    climbing=!!p.mantle
    assert.ok(p.y>-.4&&clear(p.x,p.y,p.z,p.h-.01,.315))
   }
   assert.ok(dist(p,goal)<.41,[side,band,a,z,p.x,p.z].join('/'))
   assert.equal(jumps,0)
   assert.equal(mantles,Number(a===0)+Number(z===0))
  }
 }
})
