// Replays player commands against the browser's Match and actual first-person rig.
// Writes one row per physics tick. No game clock or input is inferred from wall time.
import {chromium} from 'playwright'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir=process.argv[2]||'.cache/traces'
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
 const page=await b.newPage({viewport:{width:640,height:360}})
 page.on('pageerror',console.error)
 await page.goto(process.env.URL||'http://127.0.0.1:5173')
 await page.waitForFunction(()=>window.parallax)
 const result=await page.evaluate(async()=>{
  const a=window.parallax
  a.freeze(true);await a.lightmap
  const r=a.render,m=a.local(),rig=r.rig
  const shot=1,aim=2,run=4,jump=8,prone=32,reload=64,slide=256,dive=512
  const frames=['name,tick,seconds,axis_x,axis_z,buttons,edges,slot,x,y,z,vx,vy,vz,stance,eye,camera_y,yaw,pitch,roll,ads,fire_ready,rounds,reload,accepted,sight_u,sight_v,grip_u,grip_v,mag_u,mag_v,muzzle_u,muzzle_v,rotation_x,rotation_y,rotation_z,phase,stride,wrist_u,wrist_v,world_fov,body_yaw,rear,roll_over,jump_rest']
  const summary={},contactError=[],effects=[]
  // Set an explicit starting coordinate and freeze all other players to isolate traces.
  function play(name,ticks,init,cmd){
   m.seed=9742;m.restart()
   const s=m.state,p=s.players[0]
   for(const q of s.players){q.bot=false;if(q!==p){q.hp=0;q.dead=10000}}
   Object.assign(p,{x:-11,y:0,z:-7.13,yaw:Math.PI/2,pitch:0,bodyYaw:Math.PI/2},init)
   rig.lag.set(0,0,0);rig.prevYaw=p.yaw;rig.prevPitch=p.pitch
   const vector=r.camera.position.clone()
   function project(obj){
    return vector.copy(obj).project(rig.camera).toArray().slice(0,2).map((x,i)=>.5+x*(i?-.5:.5))
   }
   const pos={...p}
   let firstAim=-1,settle=-1,peak=0,aligned=0,seat=-1
   const shots=[],contacts=[]
   for(let k=0;k<ticks;k++){
    const u={seq:k+1,x:0,z:0,yaw:p.yaw,pitch:p.pitch,held:0,press:0,slot:-1,...cmd(k,p)}
    m.step(new Map([[0,u]]))
    const events=m.events.splice(0),firing=events.some(e=>e.type==='shot')
    if(firing)shots.push(k)
    if(events.some(e=>e.type==='seat'))seat=k
    if(p.ads>0&&firstAim<0)firstAim=k
    if(p.ads>=1&&settle<0)settle=k
    r.positionCamera(p)
    rig.update(p,1/120,k/120,1,0,r.camera)
    if(name==='burst'||name==='bolt'){
     r.fx.local.copy(rig.muzzle).applyMatrix4(r.camera.matrixWorld)
     r.effects(events,p)
     r.fx.update(1/120,p,s.players,.5)
     for(const e of events)if(e.type==='shot'||e.type==='eject'){
      const f=r.fx.active.filter(f=>f.mesh.visible&&f.shotId===e.shotId&&f.time===0)
      const scar=f.find(f=>f.type==='scar')
      const normal=scar?vector.set(0,0,1).applyQuaternion(scar.mesh.quaternion).dot(e.normal):0
      effects.push({name,k,shot:e.shotId,type:e.type,material:e.material,blocked:e.blocked,normal,fx:f.map(f=>f.type)})
     }
    }
    const weapon=rig.items[p.slot]
    const optic=rig.lens
    if(p.ads===1&&p.age>(p.slot===1?1:.3)&&!p.reload&&!p.swap){
     aligned=Math.max(aligned,Math.hypot(optic.x*320,optic.y*180))
    }
    const ready=+(!p.swap&&!p.mantle&&!p.reload&&p.cycle<=1e-7&&!p.recovery&&p.rounds[p.slot]>0)
    peak=Math.max(peak,Math.hypot(p.vx,p.vz))
    if(events.length)contacts.push([k,...events.map(e=>e.type)])
    const left=rig.arms.find(arm=>arm.side===-1)
    const q=left.palm.position
    if(name==='mantle-palm'&&k>=8&&k<=18){
     // Known edge and direction in this fixture. Project independently
     // of the viewmodel lens to test the actual two-camera composition.
     const mark=vector.set(-14.58,1.023,-8.322).project(r.camera)
     const actual=q.clone().project(rig.camera)
     contactError.push(Math.hypot((actual.x-mark.x)*320,(actual.y-mark.y)*180))
    }
    const wrist=left.wrist.clone()
    const band=wrist.lerp(left.elbow,.19)
    const mag=weapon.mag.getWorldPosition(vector)
    const uv=project(mag)
    const phase=p.mantle?'mantle':p.dive?'dive':p.slide?'slide':p.ground?p.sprint?'sprint':'supported':'air'
    frames.push([name,k,(k+1)/120,u.x,u.z,u.held,u.press,p.slot,p.x,p.y,p.z,p.vx,p.vy,p.vz,p.stance,p.eye,r.camera.position.y,p.yaw+p.sway,p.pitch+p.kick,r.camera.rotation.z,p.ads,ready,p.rounds[p.slot],p.reload,+firing,.5+optic.x*.5,.5-optic.y*.5,...project(q),...uv,...project(rig.muzzle),...weapon.root.rotation.toArray().slice(0,3),phase,p.stride,...project(band),r.camera.fov,p.bodyYaw,p.rear,p.rollOver,p.jumpRest].map(x=>typeof x==='number'?+x.toFixed(6):x).join(','))
   }
   summary[name]={ticks,peak,firstAim,settle,shots,seat,aligned,end:[p.x,p.y,p.z,p.stance,p.rounds[p.slot]],metres:Math.hypot(pos.x-p.x,pos.z-p.z),contacts}
  }
  // Constant speed runs. Start with a contact under the left foot.
  for(const [name,slot,speed] of [['gait',0,8.1],['gait-rifle',1,8.1*.93]]){
   play(name,169,{x:-18.28,z:7.5,vx:speed,rush:1,sprint:true,eye:1.435,slot},()=>({held:run,z:1}))
  }
  play('rise',160,{x:-18.155,z:7.5,vx:8.1,rush:1,sprint:true,eye:1.435},k=>({held:k<48||k>=68?run:aim,z:1,press:k===14?slide:0}))
  play('accelerate',174,{},k=>({held:k<104?run:0,z:k<104?1:0}))
  play('reverse',162,{},k=>({held:run,z:k<91?1:-1}))
  play('strafe',199,{x:-6.7,yaw:0},k=>({x:k<104?1:-1,held:k<110?aim:run}))
  play('left-turn',140,{x:-10,z:1,yaw:1.47},k=>({x:-1,held:run,yaw:1.47+k*.004}))
  play('rush-burst',170,{},k=>({z:1,held:k<65?run:k<144?aim|shot:run,press:k===65?shot:0}))
  play('slide',138,{x:1.36,z:6.22,yaw:Math.PI/2},k=>({z:1,held:k<55?run:aim,press:k===49?slide:k===85?shot:0}))
  play('duct',316,{x:1.36,z:6.22,yaw:Math.PI/2},k=>({z:k<273?1:0,held:k<55?run:0,press:k===49?slide:0,yaw:Math.PI/2*Math.max(0,Math.min(1,(131-k)/44))}))
  play('dive',161,{x:-10,z:-6.9,yaw:0},k=>({z:1,x:-.82,held:run,press:k===32?dive:0}))
  play('crawl',180,{x:2,z:6.87,yaw:0,bodyYaw:0},k=>({x:0,press:k===0?prone:0,yaw:k*.035}))
  play('bed-turn',215,{x:-6.79,z:6.55,yaw:0,bodyYaw:0},k=>({press:k===0?prone:0,yaw:2*Math.PI*Math.max(0,k-36)/175}))
  play('buffer',196,{x:-10,z:-7.13},k=>({press:k===0||k===69?jump:0}))
  play('aperture',92,{x:3.97,z:6.22,yaw:Math.PI/2},k=>({press:k===0?prone:k===61?shot:0,held:aim}))
  play('balcony',234,{x:3.79,y:-.045,z:11.49},k=>({z:1,held:run,press:k===60||k===143?jump:0}))
  for(const d of [-1,1]){
   play(d<0?'planter':'planter-reverse',428,{x:-12.75-4.45*d,y:-.045,z:11.294,yaw:d*Math.PI/2,bodyYaw:d*Math.PI/2},k=>{
    const move=k<124||k>=300
    return {z:move?1:0,held:move?run:aim,press:[0,70,324].includes(k)?jump:k===230?shot:0}
   })
  }
  play('mantle',90,{x:-15.085,z:-8.15,yaw:Math.PI/2},k=>({press:k===0?jump:0}))
  play('mantle-palm',90,{x:-15.085,z:-8.15,yaw:Math.PI/2,pitch:-.69},k=>({press:k===0?jump:0}))
  play('blocked',40,{x:-7.94,z:1.56},k=>({press:k===0?jump:0}))
  play('scope',120,{x:-8,z:11.49,y:-.045,slot:1},k=>({held:k>=8&&k<80?aim:0}))
  play('bolt',194,{x:-8,z:11.49,y:-.045,slot:1},k=>({held:aim,press:k===60||k===122||k===189?shot:0}))
  play('burst',212,{},k=>({held:aim|(k>=38&&k<183?shot:0)}))
  play('reload',256,{rounds:[7,5,12]},k=>({yaw:Math.PI/2+k*.0025,press:k===12?reload:0}))
  play('empty',275,{rounds:[0,5,12]},k=>({press:k===12?reload:0}))
  play('cancel',180,{rounds:[12,5,12]},k=>({press:k===9?reload:k===94?shot:0}))
  play('swap',165,{},k=>({z:k<60?1:0,held:k<60?run:aim,slot:k===39?2:-1,press:k===134?shot:0}))
  // Project a zero-spread accepted hit against the camera at the instant
  // the weapon fires, before applying the reaction to the next frame.
  const zero=[]
  const p=m.state.players[0]
  for(let i=0;i<3;i++){
   Object.assign(p,{x:-11,z:-7.13,y:0,yaw:Math.PI/2,pitch:0,slot:i,ads:1,age:15,kick:0,sway:0,cycle:0,spread:0})
   m.rnd=()=>0
   r.positionCamera(p)
   rig.update(p,1/120,0,1,0)
   const optic=rig.lens
   const e={}
   m.shoot(e,p)
   const xyz=r.camera.position.clone().copy(e.to).project(r.camera)
   zero.push({weapon:i,opticPx:Math.hypot(optic.x*320,optic.y*180),hitPx:Math.hypot(xyz.x*320,xyz.y*180),material:e.material})
  }
  return {zero,summary,contactError,effects,csv:frames.join('\n')+'\n'}
 })
 writeFileSync(dir+'/ticks.csv',result.csv)
 writeFileSync(dir+'/summary.json',JSON.stringify(result.summary,null,2))
 writeFileSync(dir+'/alignment.json',JSON.stringify(result.zero,null,2))
 writeFileSync(dir+'/palm.json',JSON.stringify(result.contactError,null,2))
 assert.equal(result.contactError.length,11)
 assert.ok(Math.max(...result.contactError)<.5)
 for(const point of result.zero)assert.ok(point.hitPx<2&&point.opticPx<2)
 const {summary:s}=result
 for(const [name,d] of Object.entries(s))console.log(name,d.end.map(n=>+n.toFixed(2)).join(),d.shots.length,d.settle,d.aligned.toFixed(2))
 for(const d of [-1,1]){
  const q=s[d<0?'planter':'planter-reverse']
  assert.ok(q.end[1]>-.06&&d*(q.end[0]+12.75)>4.8)
  assert.deepEqual(q.shots,[230])
 }
 writeFileSync(dir+'/effects.json',JSON.stringify(result.effects,null,2))
 const impacts=result.effects.filter(e=>e.fx.includes('scar'))
 assert.ok(impacts.length>=15&&impacts.every(e=>e.normal>.999))
 const ids=new Set()
 for(const e of result.effects){
  assert.ok(e.shot&&e.fx.length>0)
  if(e.type==='shot'){
   assert.ok(!ids.has(e.shot))
   ids.add(e.shot)
   assert.equal(e.fx.includes('brass'),e.name==='burst')
   assert.equal(e.fx.includes('tracer'),!e.blocked)
  }else{
   assert.ok(ids.has(e.shot))
   assert.deepEqual(e.fx,['brass'])
  }
 }
 assert.equal(ids.size,17)
 assert.equal(result.effects.length,18)
 assert.equal(s.burst.shots.length,15)
 assert.equal(s.bolt.shots.length,2)
 assert.ok(s.slide.end[0]>6.3&&s.slide.end[3]===2&&s.dive.end[3]===2)
 assert.ok(s.duct.end[2]<4.15&&s.duct.end[3]===0)
 assert.ok(s.balcony.end[0]>13.45&&s.balcony.end[1]>-.06&&s.mantle.end[1]>.9)
 assert.ok(s.reload.seat===147&&s.cancel.seat===-1)
 for(const key of ['scope','burst','swap'])assert.ok(s[key].aligned<=2,'Off axis '+key)
}finally{await b.close()}
