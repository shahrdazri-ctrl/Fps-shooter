import assert from 'node:assert/strict'
import test from 'node:test'
import {control,player,plant,traverse,delta} from '../sim/controller.ts'
import {idle,K,tune,dt} from '../sim/tuning.ts'
import {backRoom} from '../sim/footprint.ts'
import {zones} from '../sim/match.ts'
import {clear,sweepCapsule} from '../physics/world.ts'
import {Actor} from '../presentation/actors.ts'

test('prone full turn next to both edges of a bed preserves view aim and a clear swept footprint',()=>{
 for(const [x,yaw] of [[-6.79,0],[-6.77,Math.PI],[-6.81,Math.PI/2]]){
  const p=Object.assign(player(0),{x,z:6.55,yaw,bodyYaw:yaw})
  const a=new Actor(0)
  let slip=0,lift=0,full=0
  for(let i=0;i<360;i++){
   const theta=yaw+Math.PI*2*Math.max(i-40,0)/295
   const from=p.bodyYaw
   control(p,{...idle,yaw:theta,press:i===0?K.prone:0})
   assert.equal(p.yaw,theta)
   assert.equal(p.stance,2)
   assert.ok(Math.abs(delta(from,p.bodyYaw))<=tune.crawlTurn*dt+.00001)
   slip=Math.max(slip,Math.abs(p.rollOver));lift=Math.max(lift,p.rear)
   const r=p.rear,dx=-Math.sin(p.bodyYaw)*r,dz=Math.cos(p.bodyYaw)*r
   assert.ok(r<=backRoom(p,p.bodyYaw)+1e-6)
   assert.equal(sweepCapsule({x,y:.026,z:p.z},.56,tune.legRadius,dx,0,dz),undefined)
   if(i<40)continue
   a.update(p);a.root.updateMatrixWorld(true)
   for(const idx of [6,9]){
    const foot=a.bones[idx].position.clone().applyMatrix4(a.root.matrixWorld)
    assert.ok(clear(foot.x,foot.y-.065,foot.z,.14,.065))
   }
   for(const [c,r] of zones(p))assert.ok(clear(c.x,c.y-r,c.z,2*r,r))
   if(p.rear>1.2)full++
  }
  assert.ok(slip>.7&&lift>1.2&&full>30,[slip,lift,full].join(' '))
 }
})
test('crawling past a low frame leaves room to turn and extend boots again on exit',()=>{
 const p=Object.assign(player(0),{x:3.87,z:6.22,bodyYaw:Math.PI/2})
 for(let i=0;i<330;i++){
  control(p,{...idle,press:i===0?K.prone:0,z:1,yaw:i<152?Math.PI/2:0})
  assert.ok(p.rear<=backRoom(p,p.bodyYaw)+1e-6)
  assert.ok(clear(p.x,p.y,p.z,p.h))
 }
 assert.ok(p.z<3.2&&p.rear>1.1)
})
test('test mantle chord not just endpoints, stop cleanly if a correction moves the destination',()=>{
 const p=Object.assign(player(0),{x:-15.085,z:-8.15,yaw:Math.PI/2})
 const behind={x:-13.18,y:0,z:p.z}
 assert.ok(clear(behind.x,behind.y,behind.z,p.h))
 assert.ok(!traverse(p,behind,p.h))
 control(p,{...idle,yaw:p.yaw,press:K.jump})
 assert.ok(p.mantle)
 p.mantle.end={x:-13.18,y:0,z:p.z}
 for(let i=0;i<54;i++){
  control(p,{...idle,yaw:p.yaw})
  assert.ok(clear(p.x,p.y,p.z,p.h))
 }
 assert.ok(!p.mantle&&p.x< -14.89&&p.ground)
})
test('the support hand meets the traced lip during the committed phase of a climb',()=>{
 const p=Object.assign(player(0),{x:-15.085,z:-8.15,yaw:Math.PI/2,bodyYaw:Math.PI/2})
 const a=new Actor(0)
 let count=0
 for(let i=0;i<58;i++){
  control(p,{...idle,press:i===0?K.jump:0,yaw:p.yaw,pitch:-.71})
  a.update(p);a.root.updateMatrixWorld(true)
  if(!p.mantle)continue
  const target=plant(p.mantle)
  if(target.weight<1)continue
  const hand=a.bones[15].position.clone().applyMatrix4(a.root.matrixWorld)
  assert.ok(Math.abs(hand.x+14.58)<1e-5&&Math.abs(hand.y-1.023)<1e-5&&Math.abs(hand.z-target.z)<1e-5)
  count++
 }
 assert.ok(count>=10&&p.y>.98)
})
test('buffered jump expires, repeated jumps have a cost and a full rest restores height',()=>{
 function jump(when:number){
  const p=Object.assign(player(0),{x:-11,z:-7})
  const starts:number[]=[],speeds:number[]=[]
  for(let i=0;i<240;i++){
   const ground=p.ground
   control(p,{...idle,press:i===0||i===when?K.jump:0})
   if(ground&&!p.ground){starts.push(i);speeds.push(p.vy)}
  }
  return {starts,speeds}
 }
 const chain=jump(69)
 assert.deepEqual(chain.starts,[0,73])
 assert.ok(chain.speeds[1]<chain.speeds[0]&&chain.speeds[1]>5)
 assert.deepEqual(jump(46).starts,[0])
 assert.equal(jump(150).speeds[1],chain.speeds[0])
})
test('low tap and hold have different release and launch ticks in all four directions',()=>{
 for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1]]){
  for(const hold of [5,26]){
   const p=Object.assign(player(0),{x:-19.47,z:6.25,vx:x*6,vz:-z*6})
   for(let k=0;k<=hold;k++){
    control(p,{...idle,x,z,held:K.run|(k===hold?0:K.low),press:k===0?K.low:0})
    if(k<Math.min(25,hold))assert.ok(!p.slide&&!p.dive)
   }
   assert.ok(hold>5?p.dive:!!p.slide)
   assert.ok(p.vx*x-p.vz*z>5)
  }
 }
})
