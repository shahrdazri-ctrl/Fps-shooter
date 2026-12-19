// The head and shoulders move under the main capsule. Sweep a second
// volume from the shoulders to both boots, including intervening torso.
// The lower body stays put when twisting the camera around a corner.
// Pull the knees in before extending along a newly clear direction.
import type {Player} from './controller.ts'
import {tune as t,dt} from './tuning.ts'
import {sweepCapsule,clamp} from '../physics/world.ts'

const angle=(a:number,b:number)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
export function backRoom(p:Player,yaw:number,reach=t.legReach){
 const {x,y,z}=p
 const hit=sweepCapsule({x,y:y+.026,z},.56,t.legRadius,-Math.sin(yaw)*reach,0,Math.cos(yaw)*reach)
 return hit?Math.max(0,hit.time*reach-.008):reach
}
export function alignBody(p:Player){
 const low=p.stance===2&&!p.slide
 const speed=Math.hypot(p.vx,p.vz)
 if(!low){
  p.bodyYaw+=clamp(angle(p.bodyYaw,p.yaw),-dt*t.turnRate,dt*t.turnRate)
  p.rear=Math.max(0,p.rear-8*dt)
  p.rollOver*=Math.exp(-dt*11)
  return
 }
 const moving=speed>.25,heading=moving?Math.atan2(p.vx,-p.vz):p.bodyYaw
 const stride=(p.dive?t.diveTurn:t.crawlTurn)*dt
 const view=p.dive&&moving?heading:p.yaw
 const turn=clamp(angle(p.bodyYaw,view),-stride,stride)
 const wanted=p.bodyYaw+turn
 let yaw=wanted,length=backRoom(p,yaw)
 const min=Math.min(.92,p.rear)
 if(length<min||length<t.kneeReach){
  const old=backRoom(p,p.bodyYaw)
  if(old>length){yaw=p.bodyYaw;length=old}
  if(length<t.kneeReach||moving&&length<min){
   // Try both directions at a bounded speed. Favour pulling through
   // the opening along the direction of travel when equally clear.
   for(const sign of [-1,1]){
    const a=p.bodyYaw+sign*stride,n=backRoom(p,a)
    if(n>length+.00001||moving&&n>=length&&Math.abs(angle(a,heading))<Math.abs(angle(yaw,heading))){
     yaw=a;length=n
    }
   }
  }
 }
 p.bodyYaw=yaw
 p.rear=Math.min(length,p.rear+dt*t.unfold)
 // A turn beyond the shoulder rolls the torso toward the back while
 // preserving the independent sight direction and the planted feet.
 const twist=angle(yaw,p.yaw)
 const side=p.rollOver&&Math.abs(twist)>2.5?Math.sign(p.rollOver):Math.sign(twist)
 const amount=clamp((Math.abs(twist)-.82)/2.12,0,1)
 const target=side*amount*amount*(3-2*amount)
 p.rollOver+=(target-p.rollOver)*(1-Math.exp(-dt*16))
}
