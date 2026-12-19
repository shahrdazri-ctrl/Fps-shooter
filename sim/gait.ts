import {smooth,stepLength,type Player} from './controller.ts'
import {clamp,support,sweepCapsule} from '../physics/world.ts'
import {backRoom} from './footprint.ts'
import {tune} from './tuning.ts'

// Local +Z faces down the body axis. The semiautomatic lower-body turn
// follows the view during standing and follows the footprint when prone.
export function carriage(p:Player){
 const down=p.hp===0?smooth(clamp((p.hurt-.051)/.527,0,1)):0
 const slide=smooth(clamp(p.slide/.11,0,1))
 // A rail jump raises the soles of the feet. Keep the skeleton above
 // the hips on the same arc as an ordinary jump, including the hit pose.
 const uprightEye=p.eye+p.tuck
 const low=Math.max(smooth(clamp((1.05-uprightEye)/.52,0,1)),down,slide*.84)
 const speed=Math.hypot(p.vx,p.vz),pace=smooth(clamp(speed/.94,0,1))
 const cy=Math.cos(p.bodyYaw),sy=Math.sin(p.bodyYaw)
 const dx=(-cy*p.vx-sy*p.vz)/Math.max(.001,speed)
 const dz=(sy*p.vx-cy*p.vz)/Math.max(.001,speed)
 const step=pace*(1-low)*Number(p.ground)*(1-slide)
 const rear=down?p.rear+(backRoom(p,p.bodyYaw,1.16)-p.rear)*down:slide?.42:p.rear
 const unfold=clamp(rear/tune.legReach,0,1)
 const rise=p.mantle?Math.sin(p.mantle.frac*Math.PI):0
 const h=(.936-Math.min(.333,(1.62-uprightEye)*.62)-p.tuck)*(1-low)+.307*low+.018*step*Math.abs(Math.sin(p.stride))-.135*down-.129*rise
 const hipZ=-low*unfold*.51-.12*slide
 const sway=(.027*Math.cos(p.stride)-.015*dx)*step
 const direction=p.damageYaw-p.bodyYaw
 const flinch=p.hurt<.38?(1-Math.exp(-p.hurt*73))*Math.exp(-p.hurt*12):0
 const side=Math.sin(direction)*flinch,front=Math.cos(direction)*flinch
 let headX=sway+.064*side
 const headY=p.eye*(1-down)+.182*down-.036*flinch
 let headZ=.047+.03*low-.065*front+(.019+.157*p.rush)*step*dz
 // An aggressive forward lean can exceed the radius of the upright
 // capsule. Sweep the head independently from the eye to the posed point.
 if(Math.hypot(headX,headZ)>.15&&p.hp>0){
  const hit=sweepCapsule({x:p.x,y:p.y+headY-.164,z:p.z},.328,.164,-cy*headX+sy*headZ,0,-sy*headX-cy*headZ)
  if(hit){headX*=hit.time;headZ*=hit.time}
 }
 return {down,slide,low,pace,speed,cy,sy,dx,dz,step,rear,unfold,rise,h,hipZ,sway,side,front,flinch,headX,headY,headZ}
}
export type Carriage=ReturnType<typeof carriage>
export function gait(p:Player,m:Carriage,i:number){
 const s=i?1:-1
 const {cy,sy,dx,dz,speed,step,low,slide,rear,unfold,rise}=m
 const length=stepLength(p.stance,speed)
 const phase=(p.stride/Math.PI+1+i)%2
 // A contact is the same integer stride boundary that emits sound.
 // In stance, subtract supported distance so the shoe remains stationary
 // in world space. Swing restores the two intervening steps.
 const breadth=Math.abs(dx),reach=(p.stance?.281:.363)-.132*breadth
 const liftOff=2*reach/length
 const t=clamp((phase-liftOff)/(2-liftOff),0,1)
 const q=Math.sin(Math.PI*t)
 const lead=phase<liftOff?reach-phase*length:reach*(2*smooth(t)-1)-.103*Math.sin(t*2*Math.PI)
 const spread=.134+.046*low+step*(.084*breadth+.031*q)
 const trail=clamp(rear-.048,0,1.22)
 const x=s*spread+dx*lead*step
 const z=dz*lead*step-low*trail+.235*slide+.12*s*rise+.089*s*(1-step)*(1-low)
 const wx=p.x-cy*x+sy*z,wz=p.z-sy*x-cy*z
 const base=p.ground?support(wx,wz,p.y+.22,.075):p.y
 const tucked=p.tuck/tune.railTuck
 const lift=p.ground?q*q*(.138+.115*p.rush)*step:low?.13:(.16+.071*s)*(1-.81*tucked)
 const y=.082+clamp(base-p.y,-.335,.22)+lift+rise*(.154+.075*s)+low*(1-unfold)*.127
 return {s,x,y,z,wx,wz,phase,liftOff,lift,swing:q*step,heel:Math.sin(2*t*Math.PI)*q*step}
}

// Knee pole in the body frame. Both the skin and the server sample this
// joint, even when the boot is planted on a different roof plane.
export function knee(m:Carriage,b:ReturnType<typeof gait>){
 const x=m.sway+b.s*.11,y=m.h,z=m.hipZ
 const dx=b.x-x,dy=b.y-y,dz=b.z-z
 const length=.458-m.low*(.025+.122*(1-m.unfold))
 const px=b.s*(.146+.31*m.low),py=m.low*(1-.72*m.unfold),pz=1-m.low
 const d2=dx*dx+dy*dy+dz*dz
 const t=(px*dx+py*dy+pz*dz)/Math.max(1e-8,d2)
 const u=px-t*dx,v=py-t*dy,w=pz-t*dz
 const pull=Math.sqrt(Math.max(.0004,length*length-d2*.25))/Math.max(1e-6,Math.hypot(u,v,w))
 return {x:x+dx*.5+pull*u,y:y+dy*.5+pull*v,z:z+dz*.5+pull*w}
}
