import test from 'node:test'
import assert from 'node:assert/strict'
import {control,player,mantle,type Player} from '../sim/controller.ts'
import {dt,idle,K} from '../sim/tuning.ts'
import {clear,ray,support,travel} from '../physics/world.ts'
import {CROSS,portals,SHOT,THROW} from '../map/measurements.ts'
import {Match} from '../sim/match.ts'
function start(x:number,z:number){
 const y=support(x,z,.12)
 assert.ok(y> -1&&clear(x,y,z,1.8),'bad start '+[x,y,z])
 return Object.assign(player(0),{x,z,y})
}
function drive(p:Player,x:number,z:number,ticks:number,held=0,press=0,yaw=0){
 for(let j=0;j<ticks;j++)control(p,{...idle,x,z,yaw,held,press:j?0:press})
}
test('each portal exercised both ways at a valid height',()=>{
 for(const v of portals){
  const a=v.axis==='x'
  for(const dir of [-1,1]){
   const gap=v.style==='crawl'||v.id==='breach'||v.id==='hearth door'||v.id==='equipment'||v.id.includes('study')?.53:.43
   const x=a?v.at-dir*gap:v.c,z=a?v.c:v.at-dir*.43
   const o={x,y:(v.top+v.sill)/2,z},d={x:a?dir:0,y:0,z:a?0:dir}
   if(v.style==='glass'||v.style==='shutter'){assert.ok(ray(o,d,.86,SHOT));continue}
   assert.equal(ray(o,d,.86,SHOT),null,v.id+' shot')
   assert.equal(ray(o,d,.86,THROW,.055),null,v.id+' throw')
   if(v.style==='vent'){
    assert.ok(!clear(a?v.at:v.c,0,a?v.c:v.at,.7));continue
   }
   const low=v.style==='crawl'
   const p=low?Object.assign(player(0),{x,z,h:.7,eye:.52,stance:2,want:2}):start(x,z)
   const yaw=Math.atan2(d.x,-d.z)
   drive(p,0,1,low?30:42,0,0,yaw)
   if(low){
    assert.ok(Math.abs((a?p.x:p.z)-v.at)<.18,JSON.stringify(p))
    drive(p,0,1,2,0,K.prone,yaw)
    assert.equal(p.stance,2);assert.ok(p.eye<=.64)
    drive(p,0,1,78,0,0,yaw)
   }
   assert.ok(((a?p.x:p.z)-v.at)*dir>.31,v.id+' '+[dir,p.x,p.y,p.z,p.stance])
  }
 }
})
test('both full kitchen sprints and reverse, stop against counter edge',()=>{
 for(const s of [-1,1]){
  const p=start(s>0?-20:20,-7.13)
  drive(p,s,0,670,K.run)
  assert.ok(p.x*s>(19.6),String(p.x))
  drive(p,-s,0,695,K.run)
  assert.ok(p.x*s< (-19.6),String(p.x))
  if(s<0){
   const q=start(-16,-8.19)
   drive(q,1,0,160,K.run)
   assert.ok(q.x< -14.899&&q.x> -14.91)
   continue
  }
  const q=start(16,-7.13)
  drive(q,0,-1,160,K.run)
  assert.ok(q.z< -6.24&&q.z> -6.27)
 }
})
test('west service counter protects a low stance from either direction and leaves the south side free',()=>{
 for(const dir of [-1,1]){
  const x=-14.2-dir*1.35,z=-8.12,d={x:dir,y:0,z:0}
  for(const [mask,r] of [[SHOT,0],[THROW,.055]]){
   assert.equal(ray({x,y:.52,z},d,2.7,mask,r)?.box.id,'Wcounter')
   assert.equal(ray({x,y:1.07,z},d,2.7,mask,r),null)
   assert.equal(ray({x,y:.52,z:-6.37},d,2.7,mask,r),null)
  }
  for(const stance of [0,1,2]){
   const p=start(x,-6.37)
   p.stance=p.want=stance
   drive(p,dir,0,289,K.aim)
   assert.ok((p.x+14.2)*dir>1,JSON.stringify(p))
   assert.equal(p.stance,stance)
  }
 }
})
test('two roof bands stay supported across the court, central fall is fatal',()=>{
 for(const s of [-1,1]){
  const p=start(-4,s*3.82)
  drive(p,1,0,155,K.run)
  assert.ok(p.x>3&&p.y>-.29&&p.ground,JSON.stringify(p))
  const q=start(0,3.74*s)
  drive(q,0,-s,80)
  assert.ok(Math.abs(q.z)<4.19&&q.y>-.1)
 }
 const m=new Match(),p=m.state.players[0]
 Object.assign(p,{x:0,z:0,y:0});for(let i=0;i<104;i++)m.step(new Map())
 assert.equal(p.hp,0)
})
test('south double jump and intentional misses',()=>{
 for(const dir of [-1,1]){
 for(const launch of [41,48,54,60]){
 const p=start(CROSS-dir*6.21,11.49)
 drive(p,dir,0,launch,K.run)
 assert.ok((p.x-CROSS)*dir< -3.2)
 drive(p,dir,0,78,K.run,K.jump)
 assert.ok(p.ground&&Math.abs(p.x-CROSS)<1.22,JSON.stringify(p))
 drive(p,dir,0,5,K.run)
 drive(p,dir,0,82,K.run,K.jump)
 assert.ok(p.ground&&(p.x-CROSS)*dir>3.4,JSON.stringify(p))
 }
 const q=start(CROSS-dir*4.28,11.49);drive(q,dir,0,55);drive(q,0,0,140)
 assert.ok(q.y< -3.4)
 }
})
test('stairs blocked by cabinet, dive lands low, valid mantle clears edge',()=>{
 let p=start(0,-7.3)
 drive(p,0,1,134,K.run)
 assert.ok(p.y>.132&&p.z> -8.7)
 p=start(-8,-7.25)
 drive(p,1,0,37,K.run)
 drive(p,1,0,1,K.run,K.dive)
 assert.ok(p.dive&&p.vy>3)
 drive(p,1,0,88)
 assert.ok(p.ground&&p.stance===2)
 p=start(-15.085,-8.15)
 assert.ok(mantle(p,1,0))
 drive(p,1,0,56,0,K.jump)
 assert.ok(p.y>.9&&p.ground,JSON.stringify(p))
 p=start(-7.94,1.56)
 assert.equal(mantle(p,1,0),null)
})
test('swept high speed corner, four-way movement, brake and reversal',()=>{
 const p=start(-19.12,4.57)
 p.vx=840;p.vz=-13
 travel(p,dt)
 assert.ok(p.x< -17.48&&p.x> -17.51)
 const q=start(0,-7)
 drive(q,1,1,13,K.run)
 assert.ok(Math.hypot(q.vx,q.vz)<6.26)
 drive(q,0,0,25)
 assert.equal(q.vx,0);assert.equal(q.vz,0)
 const s=start(0,-7)
 drive(s,-1,0,44,K.run)
 assert.ok(s.vx< -6)
 drive(s,1,0,7,K.run);assert.ok(s.vx<0)
 drive(s,1,0,55,K.run);assert.ok(s.vx>6)
})
test('eye keeps momentum on slide entry and respects low headroom',()=>{
 const p=Object.assign(start(-10,1),{vz:-6.25})
 for(let j=0;j<120;j++){
  const prev=p.eye
  drive(p,0,1,1,0,j===0?K.slide:0)
  assert.ok(Math.abs(prev-p.eye)<.118)
  if(j===14)assert.ok(p.eye>.86&&p.eye<.986)
  if(j===33)assert.ok(p.eye>.85&&p.eye<.91)
  if(j===59)assert.ok(p.eye>1.09&&p.eye<1.17)
  if(j===0)assert.ok(p.h===1.05&&p.eye>1.5)
 }
 for(const dir of [-1,1]){
  const q=dir===1?Object.assign(start(4.65-.51,6.22),{vx:6.25}):Object.assign(start(6.6,4.6-.51),{vz:6.25})
  for(let j=0;j<40;j++){
   drive(q,0,1,1,0,j===0?K.slide:0,dir===1?Math.PI/2:Math.PI)
   assert.ok(clear(q.x,q.y,q.z,q.eye+.075,.074))
  }
  assert.ok((dir===1?q.x-4.65:q.z-4.6)>.5)
 }
})

test('mantle the courtyard sides both ways and stay outside the shaft',()=>{
 for(const x of [-4.15,4.15])for(const dir of [-1,1]){
  const p=start(x,dir*2.01)
  drive(p,0,-dir,1,0,K.jump)
  assert.ok(p.mantle)
  drive(p,0,-dir,55)
  assert.ok(p.ground&&p.y>.99&&Math.abs(Math.abs(p.z)-2.5)<.05)
  drive(p,0,-dir,39)
  drive(p,0,0,43)
  assert.ok(p.ground&&p.y>-.32&&p.y<.1&&Math.abs(p.z)>3,JSON.stringify(p))
  for(let i=0;i<80&&Math.abs(p.z)>3.06;i++)drive(p,0,dir,1)
  drive(p,0,dir,1,0,K.jump)
  assert.ok(p.mantle,JSON.stringify(p))
  drive(p,0,dir,94)
  drive(p,0,0,32)
  assert.ok(p.ground&&Math.abs(p.y+.045)<.001&&Math.abs(p.z)<2)
 }
})
test('the shared bedroom balcony supports an uninterrupted sprint both directions',()=>{
 for(const dir of [-1,1]){
  const p=start(dir===1?-5.85:1.933,11.49)
  drive(p,dir,0,120,K.run)
  drive(p,0,0,44)
  assert.ok(p.ground&&Math.abs(p.y+.045)<.001)
  assert.ok(Math.abs(p.x-(dir===1?1.933:-5.85))<.32)
 }
})
test('crawl round the enclosed corner from each room and exit standing',()=>{
 for(const reverse of [false,true]){
  const p=reverse?start(6.6,3.87):start(3.87,6.22)
  const enter=reverse?Math.PI:Math.PI/2,leave=reverse?-Math.PI/2:0
  drive(p,0,1,reverse?131:152,0,K.prone,enter)
  assert.ok(p.stance===2&&Math.abs(p.x-6.6)<.135&&Math.abs(p.z-6.22)<.135,JSON.stringify(p))
  drive(p,0,0,10,0,K.jump,leave)
  assert.ok(p.stance===2&&p.want===0&&p.eye<.55)
  drive(p,0,1,reverse?148:132,0,0,leave)
  assert.ok(Number(p.stance)===0&&p.ground,JSON.stringify(p))
  assert.ok(reverse?p.x<4.2:p.z<4.14)
 }
})

test('rifle step cadence matches the audio interval and uses ground distance',()=>{
 const p=Object.assign(start(-18.28,7.5),{vx:8.1*.93,yaw:Math.PI/2,slot:1,sprint:true,rush:1})
 const contacts:number[]=[]
 for(let k=0;k<169;k++)control(p,{...idle,yaw:Math.PI/2,held:K.run,z:1},c=>{if(c==='step')contacts.push(k)})
 assert.equal(contacts.length,4)
 for(let j=1;j<contacts.length;j++)assert.ok(Math.abs((contacts[j]-contacts[j-1])*dt-.2925)<.011)
 drive(p,0,0,60)
 const phase=p.stride
 drive(p,0,0,120)
 assert.equal(phase,p.stride)
 drive(p,0,0,20,0,K.jump)
 assert.ok(!p.ground&&phase===p.stride)
})
test('gallery slide recovers while the player taps aim and keeps contact phase',()=>{
 const p=Object.assign(start(-18.155,7.5),{vx:8.1,rush:1,eye:1.435})
 let phase=0
 for(let k=0;k<160;k++){
  control(p,{...idle,yaw:Math.PI/2,z:1,press:k===14?K.slide:0,held:k>=48&&k<68?K.aim:K.run})
  if(k===13)phase=p.stride
  if(k===40)assert.ok(p.eye>.84&&p.eye<.915&&p.lean<-.01)
  if(k===62)assert.ok(p.ads>.51&&p.slide>0&&p.eye>1&&p.stride===phase)
  if(k===98)assert.ok(!p.stance&&p.eye>1.4&&p.eye<1.49)
 }
 assert.ok(p.x> -9.1&&p.sprint&&p.ground)
})
test('sighted diagonal, braking, dead zone and turn through sprint carry',()=>{
 const q=start(-10,-7.13)
 q.ads=1
 drive(q,1,1,68,K.aim,0,Math.PI/4)
 const speed=Math.hypot(q.vx,q.vz)
 assert.ok(speed>2.84&&speed<=2.91&&Math.abs(q.vz)<1e-10)
 const x=q.x
 drive(q,0,0,32,K.aim)
 assert.ok(q.vx>.36&&q.vx<.70)
 drive(q,.009,0,10,K.aim)
 const stop=q.x
 assert.ok(stop-x>.43&&stop-x<.50)
 drive(q,.01,.01,155,K.aim)
 assert.equal(q.x,stop)
 drive(q,0,1,65,K.run,0,Math.PI/2)
 assert.ok(q.sprint&&q.vx>7.9&&q.ads===0)
 drive(q,0,1,2,K.run,0,Math.PI)
 assert.ok(q.vx>7&&q.vz>0&&q.sprint)
})
test('analog magnitude and normalized axes scale without diagonal speed gain',()=>{
 const speed=(x:number,z:number,held:number)=>{
  const p=start(-11,-7.13)
  drive(p,x,z,38,held)
  return Math.hypot(p.vx,p.vz)
 }
 assert.ok(Math.abs(speed(.4,0,0)/speed(1,0,0)-.4)<1e-9)
 assert.ok(speed(1,1,0)<=speed(0,1,0))
 assert.ok(speed(0,-1,K.run)<speed(1,0,K.run))
 assert.ok(speed(1,0,K.run)<speed(0,1,K.run))
 assert.ok(speed(0,-1,K.run)>7)
 const p=start(-15.085,-8.15)
 drive(p,.2,0,1,0,K.jump)
 assert.ok(p.mantle)
})
