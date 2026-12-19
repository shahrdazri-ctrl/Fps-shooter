import {cone,react,relax} from './recoil.ts'
import {handling,abortTime,cycle,exchange} from './handling.ts'
import {alignBody} from './footprint.ts'
import {dt,tune as t,guns,K,rules,type Input} from './tuning.ts'
import {clamp,clear,travel,ray,support,sweepCapsule,type XYZ} from '../physics/world.ts'
import {CAMERA,INTERACT,stairs,steps} from '../map/measurements.ts'
export const approach=(a:number,b:number,step:number)=>a+clamp(b-a,-step,step)
export const ease=(a:number,b:number,k:number)=>a+(b-a)*(1-Math.exp(-k*dt))
export const delta=(a:number,b:number)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
export type Mantle={start:XYZ,end:XYZ,ledge:XYZ,frac:number}
export function player(id:number){
 return {id,team:id%2,bot:true,life:0,frags:0,deaths:0,hp:rules.hp,outside:0,dead:0,hurt:10,damageYaw:0,
 x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,bodyYaw:0,pitch:0,h:t.height[0],eye:t.eye[0],eyeRate:0,ground:true,land:0,
 stance:0,want:0,lowTime:0,jumpBuffer:0,jumpRest:0,tuck:0,vault:0,rear:0,rollOver:0,dive:false,slide:0,mantle:null as Mantle|null,cool:0,
 sprint:false,rush:0,stride:0,lean:0,turn:0,slot:0,to:0,swap:0,chamber:guns.map(()=>false),rounds:guns.map(g=>g.mag),reserve:guns.map(g=>g.res),grenades:1,
 reload:0,aborted:0,retractTime:0,finishBolt:false,boltPaused:0,boltSerial:0,wantReload:false,empty:false,ads:0,sightExit:0,recovery:0,fireQueue:0,age:10,cycle:0,shots:0,kick:0,sway:0,spread:0,kickV:0,serial:0}
}
export type Player=ReturnType<typeof player>
export function eye(p:Player):XYZ{return {x:p.x,y:p.y+p.eye,z:p.z}}
export function aim(yaw:number,pitch:number){return {x:Math.sin(yaw)*Math.cos(pitch),y:Math.sin(pitch),z:-Math.cos(yaw)*Math.cos(pitch)}}
export const smooth=(k:number)=>k*k*(3-2*k)
// Distance per alternating foot contact. Speed, not the sprint button,
// controls cadence while braking, aiming, or reversing.
export function stepLength(stance:number,speed:number){
 if(stance)return stance===1?t.stepCrouch:t.stepCrawl
 const mix=smooth(clamp((speed-t.walk)/(t.run*.91-t.walk),0,1))
 return t.stepWalk+(t.stepSprint-t.stepWalk)*mix
}
export function arc(m:Mantle,k:number):XYZ{
 const {start:a,end:b}=m,f=smooth(clamp((k-.47)/.53,0,1))
 return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*smooth(Math.min(k*2.17,1))+.055*Math.sin(Math.PI*k),z:a.z+(b.z-a.z)*f}
}
export function plant(m:Mantle){
 const {start,end,ledge,frac}=m
 const dx=end.x-start.x,dz=end.z-start.z,n=Math.hypot(dx,dz)||1
 const weight=smooth(clamp(frac/.13,0,1))*smooth(clamp((.59-frac)/.24,0,1))
 return {x:ledge.x+.172*dz/n,y:ledge.y+.033,z:ledge.z-.172*dx/n,weight}
}
export function traverse(a:XYZ,b:XYZ,h:number){
 if(!clear(b.x,b.y,b.z,h,t.radius))return false
 const c=sweepCapsule(a,h,t.radius,b.x-a.x,b.y-a.y,b.z-a.z)
 return !c||c.time>=1-1e-5||c.time>0&&Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)*(1-c.time)<.00001
}
export function mantle(p:Player,dx:number,dz:number){
 const direction={x:dx,y:0,z:dz}
 const hit=ray({x:p.x,y:p.y+.592,z:p.z},direction,t.ledgeReach,INTERACT)
  ??ray({x:p.x,y:p.y+.44,z:p.z},direction,t.ledgeReach,INTERACT)
 if(!hit)return null
 const rail=hit.box.kind==='rail'&&hit.box.id.includes('court side')
 if(!rail&&hit.box.kind!=='cover')return null
 const start={x:p.x,y:p.y,z:p.z}
 const reach=hit.dist+(rail?.04:.36)
 const x=p.x+reach*dx,z=p.z+reach*dz,y=support(x,z,p.y+(rail?1.36:t.ledgeMax),.13)
 if(y<p.y+t.ledgeMin||Math.abs(y-hit.box.y-hit.box.h/2)>.01)return null
 const contact=ray({x,y:y+.03,z},{x:0,y:-1,z:0},.06,INTERACT)
 if(!contact||contact.ny<.67||contact.box!==hit.box)return null
 const m={start,end:{x,y,z},ledge:{x:p.x+hit.dist*dx,y,z:p.z+hit.dist*dz},frac:0}
 let last=start
 for(let j=1;j<=24;j++){
  const q=arc(m,j/24)
  if(!traverse(last,q,p.h))return null
  last=q
 }
 return m
}
export type Cue='shot'|'dry'|'magOut'|'present'|'grip'|'eject'|'bolt'|'reload'|'seat'|'swap'|'step'|'land'|'slide'|'dive'|'throw'|'blast'|'bounce'|'down'
export type Emit=(type:Cue,p:Player)=>void
function posture(p:Player,level:number){
 while(level<2&&!clear(p.x,p.y,p.z,t.height[level],t.radius-.001))level++
 p.stance=level;p.h=t.height[level]
}
// Keep the evaluated action alive during a cancel. The elapsed value
// freezes and its influence fades at 120 Hz, including in prediction.
function interrupt(p:Player){
 if(!p.reload)return
 const g=guns[p.slot],h=handling[p.slot]
 p.aborted=p.reload;p.retractTime=abortTime
 if(p.reload>=h.detach&&p.reload<g.insert)p.recovery=Math.max(p.recovery,abortTime)
 p.reload=0
}
// A running takeoff at the side rails can clear the top by folding
// both legs. The upper trajectory still uses the ordinary jump impulse.
// A failed or shallow approach must still collide with the rail.
function runningRail(p:Player,dx:number,dz:number){
 if(p.y>.08||p.y<-.33||Math.abs(p.x)>5.2||Math.abs(p.z)>4.61)return false
 const hit=ray({x:p.x,y:p.y+.59,z:p.z},{x:dx,y:0,z:dz},t.railReach,INTERACT)
 if(!hit||hit.box.kind!=='rail')return false
 return hit.box.id.includes('court side')||
  hit.box.id.includes('court railing')&&Math.abs(p.z+dz*hit.dist)>1.46
}
function fold(p:Player){
 if(p.ground||p.stance||!p.vault){
  p.vault=p.tuck=0
  return
 }
 const phase=p.vault
 const wanted=t.railTuck*smooth(clamp(phase/.21,0,1))*smooth(clamp((.605-phase)/.20,0,1))
 let dy=wanted-p.tuck
 if(dy<0){
  // The leg extension sweeps as well. Only unfold into the space below
  // the hips that is still clear after a late landing on the rail.
  const hit=sweepCapsule(p,t.height[0]-p.tuck,t.radius,0,dy,0)
  if(hit)dy*=Math.max(0,hit.time-.0001)
 }
 p.y+=dy;p.tuck+=dy;p.eye-=dy;p.h=t.height[0]-p.tuck
 p.vault=phase>.61&&p.tuck<1e-5?0:phase+dt
}
function move(p:Player,u:Input,emit:Emit){
 const sx=Math.sin(p.yaw),cz=Math.cos(p.yaw)
 const inputLength=Math.hypot(u.x,u.z)
 const factor=inputLength>.02?1/Math.max(1,inputLength):0,dx=(u.x*cz+u.z*sx)*factor,dz=(u.x*sx-u.z*cz)*factor
 const speed=Math.hypot(p.vx,p.vz),moving=Math.hypot(dx,dz)>.02
 const run=!!(u.held&K.run)&&moving&&!(u.held&(K.aim|K.fire))&&!p.reload
 p.jumpRest=Math.max(0,p.jumpRest-dt)
 p.cool=Math.max(0,p.cool-dt);p.land*=Math.exp(-12*dt)
 if(p.mantle){
  const m=p.mantle
  m.frac=Math.min(1,m.frac+dt/t.mantleTime)
  const q=arc(m,m.frac)
  if(!traverse(p,q,p.h)){p.mantle=null;p.ground=false;return}
  Object.assign(p,q)
  p.rush=ease(p.rush,0,17);p.lean=ease(p.lean,0,13)
  alignBody(p)
  if(m.frac>=1){
   p.mantle=null;p.ground=true;p.recovery=Math.max(p.recovery,.044)
  }
  return
 }
 let slide=!!(u.press&K.slide),dive=!!(u.press&K.dive)
 if(u.press&K.low)p.lowTime=.0001
 if(p.lowTime>0){
  p.lowTime+=dt
  if(!(u.held&K.low)){
   if(speed>4.25)slide=true
   else p.want=p.stance===0?1:0
   p.lowTime=0
  }else if(p.lowTime>=t.lowHold){
   if(speed>4.25)dive=true
   else p.want=2
   p.lowTime=0
  }
 }
 if(u.press&K.prone)p.want=(p.vault?p.want:p.stance)===2?0:2
 if(!p.cool&&p.ground&&speed>4.1&&p.stance===0&&(slide||dive)){
  p.cool=t.lowCooldown;p.want=dive?2:0;p.slide=dive?0:t.slide;p.dive=dive
  if(dive){p.vy=t.dive;p.ground=false}
  const s=(dive?t.diveSpeed:t.slideSpeed)/speed;p.vx*=s;p.vz*=s
  emit(dive?'dive':'slide',p)
 }
 if(u.press&K.jump){
  if(p.stance&&p.ground){p.want=0;p.slide=0}
  else p.jumpBuffer=t.jumpBuffer
 }
 if(p.jumpBuffer>0&&p.ground&&!p.slide){
  p.jumpBuffer=0
  const direction=Math.hypot(dx,dz)
  p.mantle=mantle(p,moving?dx/direction:sx,moving?dz/direction:-cz)
  if(p.mantle){
   p.vx=p.vz=p.vy=0;p.sprint=p.ground=false;p.lowTime=0
   interrupt(p);p.fireQueue=0
   return
  }
  if(run&&speed>=4.25&&runningRail(p,dx/direction,dz/direction))p.vault=dt
  p.vy=t.jump*(1-t.jumpPenalty*p.jumpRest/t.jumpRefresh)
  p.jumpRest=t.jumpRefresh;p.ground=false
 }
 p.jumpBuffer=Math.max(0,p.jumpBuffer-dt)
 p.slide=Math.max(0,p.slide-dt)
 // Queue stance requests until contact. A prone toggle must not
 // discard the folded height and let a second toggle lift the torso.
 if(p.vault&&!p.ground)p.stance=0
 else posture(p,p.slide||p.dive?2:p.want)
 fold(p)
 // A seated slide has a different profile from a crawl. Keep a low
 // envelope if a step or an overhang already constrains the shoulders.
 if(p.slide&&clear(p.x,p.y,p.z,t.slideHeight,t.radius))p.h=t.slideHeight
 p.sprint=run&&!p.stance&&p.ground&&!p.slide&&!p.dive&&p.age>.14
 p.rush=ease(p.rush,Number(p.sprint),p.sprint?10:18)
 // Preserve fractional input. Blend the directional weights by angle,
 // including diagonal and backward sprints. Reversals retain momentum.
 const length=inputLength||1
 const sideWeight=(u.x/length)**2,backWeight=(Math.min(0,u.z)/length)**2
 const directional=1-sideWeight*(1-(run?t.runSide:t.strafeScale))-backWeight*(1-(run?t.runBack:t.backScale))
 const hip=p.stance===2?t.crawl:p.stance===1?t.crouch:p.sprint?t.run:!p.ground&&run?(p.vault?t.railPace:t.airRun):t.walk
 const sight=p.stance?hip*t.lowAimScale:t.aimWalk
 const target=(hip+(sight-hip)*p.ads)*directional*(p.slot===1?.93:1)
 if(p.slide){
  const drag=Math.exp(-dt*t.drag)
  p.vx=p.vx*drag+dx*dt*2;p.vz=p.vz*drag+dz*dt*2
 }else{
  const x=dx*target-p.vx,z=dz*target-p.vz
  // Braking measurements are from established ADS walking speeds.
  // Preserve the faster hip brake when clearing sprint velocity.
  const floorAccel=t.accel+(t.aimAccel-t.accel)*p.ads
  const brake=t.brake+(t.aimBrake-t.brake)*p.ads*smooth(clamp((t.walk+.75-speed)/1.06,0,1))
  const rate=p.ground?(moving?floorAccel:brake):p.dive?t.diveAccel:p.vault?t.railAir:t.airAccel
  const k=Math.min(1,rate*dt/(Math.hypot(x,z)||1))
  p.vx+=x*k;p.vz+=z*k
 }
 const a=p.x,b=p.z,was=p.ground,priorY=p.y
 p.vy-=t.gravity*dt
 const impact=p.vy
 travel(p,dt,t.radius,t.step)
 // Keep eye height continuous across a discrete riser. The eye spring
 // catches up in world space. Ordinary sloped travel follows the feet.
 const rise=p.y-priorY
 if(p.ground&&was&&Math.abs(rise)>.03&&Math.abs(rise)<=t.step+.001)p.eye-=rise
 if(p.ground&&!was){p.land=clamp(-impact*.018,0,.2);p.dive=false;emit('land',p)}
 alignBody(p)
 if(p.ground&&!p.slide){
  const before=Math.floor(p.stride/Math.PI)
  const moved=Math.hypot(p.x-a,p.z-b)
  p.stride+=moved*Math.PI/stepLength(p.stance,moved/dt)
  if(Math.floor(p.stride/Math.PI)!==before)emit('step',p)
 }
 // Bounded screen roll. A forward slide rolls briefly toward the shoulder.
 // This never changes view yaw, pitch or the shot direction.
 const side=clamp((p.vx*cz+p.vz*sx)/t.run,-1,1)
 const slip=p.slide?smooth(clamp(p.slide/t.slide,0,1)):0
 const roll=p.dive?-t.leanDive*(.36+.64*side):p.slide?-t.leanSlide*(1+side)*slip:-t.leanSide*t.run*side
 p.lean=ease(p.lean,roll,t.leanRate)
 // Exact damped step for the eye, independent of instantaneous collision height.
 // This also handles a reversal before the old target has settled.
 // The eye starts to recover while the legs are still sliding. A short
 // overhead ray below limits the lift inside a real opening.
 const seated=t.slide-p.slide<t.slideRise?t.slideEye:t.slideExit
 const high=t.eye[0]+(t.sprintEye-t.eye[0])*p.rush
 const targetEye=p.slide?seated:p.stance?t.eye[p.stance]:high-p.tuck
 const omega=p.slide?t.eyeSlide:p.dive?t.eyeDive:t.eyeStand
 const distance=p.eye-targetEye,decay=Math.exp(-omega*dt)
 const c=p.eyeRate+omega*distance
 p.eye=targetEye+(distance+c*dt)*decay
 p.eyeRate=(p.eyeRate-omega*c*dt)*decay
 if(p.eye>p.h-.11){
  const headroom=ray({x:p.x,y:p.y+.35,z:p.z},{x:0,y:1,z:0},p.eye-.35,CAMERA,.105)
  if(headroom){p.eye=.35+headroom.dist;p.eyeRate=Math.min(0,p.eyeRate)}
 }
}
export function control(p:Player,u:Input,emit:Emit=()=>{}){
 p.yaw=u.yaw;p.pitch=clamp(u.pitch,-1.52,1.52)
 p.retractTime=Math.max(0,p.retractTime-dt)
 if(!p.retractTime)p.aborted=0
 p.hurt+=dt
 if(p.hurt>rules.regenDelay)p.hp=Math.min(rules.hp,p.hp+rules.regen*dt)
 if(p.sprint)p.recovery=.106
 move(p,u,emit)
 // Beyond the first stair turn, re-enter either below the upper floor
 // over the court or back down the lower steps. Never reset at the apex.
 const flight=p.x>steps.west&&p.x<steps.east&&p.z<stairs.warning
 const upper=Math.abs(p.x)<4&&p.z< -4.36&&p.y>2.42
 const falling=p.outside>0&&p.y>1.84&&p.z>=-4.36
 p.outside=flight||upper||falling?p.outside+dt:0
 p.recovery=Math.max(0,p.recovery-dt);p.age+=dt
 if(p.slot===1&&!p.swap&&!p.reload&&!p.mantle){
  if(p.age>=cycle.spent&&p.age<cycle.spent+dt)emit('eject',p)
  if(p.age>=cycle.drop&&p.age<cycle.drop+dt)emit('bolt',p)
 }
 relax(p)
 p.cycle=Math.max(-dt,p.cycle-dt)
 if(u.slot>=0&&u.slot<3&&p.slot!==u.slot&&!p.swap){
  // The Morrow cannot bypass its action by holstering between shots.
  // Resume at the last mechanical phase after drawing it again.
  if(p.slot===1&&p.age<cycle.grip)p.boltPaused=Math.max(cycle.release,p.age)
  p.wantReload=false
  interrupt(p);p.swap=exchange;p.to=u.slot;p.fireQueue=0;emit('swap',p)
 }
 if(p.swap>0){
  p.swap=Math.max(0,p.swap-dt)
  if(p.swap<exchange*.5&&p.slot!==p.to){p.slot=p.to;p.age=10;p.cycle=.15;p.shots=0}
  if(!p.swap&&p.slot===1&&p.boltPaused){
   p.age=p.boltPaused;p.boltPaused=0
   p.cycle=Math.max(60/guns[1].rpm-p.age,cycle.grip-p.age)
  }
 }
 const i=p.slot,g=guns[i]
 if(u.press&K.fire)p.fireQueue=.15
 const trigger=p.fireQueue>0||!!(u.held&K.fire&&g.auto)
 p.fireQueue=Math.max(0,p.fireQueue-dt)
 if(p.reload>0){
  if(trigger&&p.rounds[i]>0&&!p.chamber[i]&&!p.finishBolt)interrupt(p)
  else{
   const before=p.reload,h=handling[i],end=g.reload+(p.empty?h.extra:0)
   p.reload+=dt
   const crosses=(t:number)=>before<t&&p.reload>=t
   if(crosses(h.detach))emit('magOut',p)
   if(crosses(h.present))emit('present',p)
   if(crosses(g.insert)){
    const n=Math.min(g.mag-p.rounds[i],p.reserve[i]);p.rounds[i]+=n;p.reserve[i]-=n;p.chamber[i]=p.empty;emit('seat',p)
   }
   if(p.empty&&crosses(p.finishBolt?end-.107:h.close)){
    p.chamber[i]=false
    emit('bolt',p)
   }
   if(crosses(p.empty?end-.049:h.grip))emit('grip',p)
   if(p.reload>=end){p.reload=0;p.finishBolt=false}
  }
 }
 // Returning to a seated empty reload must still run the bolt.
 if(!p.swap&&!p.reload&&!p.mantle&&p.chamber[i]){p.empty=true;p.finishBolt=true;p.reload=g.reload}
 if((u.press&K.reload)&&!p.reload&&!p.swap&&!p.mantle&&p.rounds[i]<g.mag&&p.reserve[i]>0)p.wantReload=true
 if(p.mantle||trigger&&p.rounds[i]>0)p.wantReload=false
 if(p.wantReload&&!p.aborted&&(i!==1||p.age>=cycle.grip)){
  p.wantReload=false
  p.reload=.0001
  p.finishBolt=false;p.aborted=0;p.retractTime=0;p.empty=!p.rounds[i];emit('reload',p)
 }
 const ready=!p.reload&&!p.swap&&!p.mantle
 if(ready&&p.grenades&&u.press&K.throw){p.grenades--;p.recovery=.32;emit('throw',p)}
 const ads=!!(ready&&u.held&K.aim)&&!(i===1&&p.age>.083&&p.age<cycle.forward)
 // Keep a continuous reversible transition even on very short taps.
 p.ads=approach(p.ads,+ads,dt/(g.ads*(ads?1:i===0?.70:.78)))
 p.sightExit=approach(p.sightExit,+!ads,dt*(ads?10:16))
 if(!p.ads)p.sightExit=0
 if(!trigger||!ready||p.cycle>1e-7||p.recovery>0)return
 p.fireQueue=0
 if(!p.rounds[i]){if(u.press&K.fire)emit('dry',p);return}
 p.cycle=(p.age>60/g.rpm+dt?0:p.cycle)+60/g.rpm
 p.spread=cone(p,smooth(p.ads))
 p.rounds[i]--;p.serial++;p.shots++;p.age=0
 if(i===1)p.boltSerial=p.serial
 emit('shot',p)
 react(p)
}
