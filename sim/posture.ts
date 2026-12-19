import {ray,type XYZ} from '../physics/world.ts'
// Joint targets shared by the authoritative hit test and visible skin.
// Only vector, quaternion and Euler algebra. All positions are in the
// body's frame, with +Z forward and +X to the character's left.
import {Vector3,Quaternion,Euler} from 'three'
import {plant,smooth,delta,type Player} from './controller.ts'
import {action} from './handling.ts'
import {reaction} from './recoil.ts'
import type {Carriage} from './gait.ts'

const v=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const right=v(1),up=v(0,1),forward=v(0,0,1)
function transform(){
 return {position:v(),quaternion:new Quaternion(),scale:v(1,1,1)}
}
export function toWorld(p:Player,m:Carriage,o:XYZ){
 return {x:p.x-m.cy*o.x+m.sy*o.z,y:p.y+o.y,z:p.z-m.sy*o.x-m.cy*o.z}
}
export function upper(p:Player,m:Carriage){
  const body=transform(),face=transform(),weapon=transform(),mag=transform(),motor=transform()
  const {down,low,cy,sy,step,unfold,rise,h,sway,side,front,flinch}=m
  const twist=delta(p.yaw,p.bodyYaw),roll=p.rollOver*low*Math.PI,target=v()
  body.position.set(sway,h,m.hipZ)
  const turn=twist*(.68-.62*low)+step*(.092*Math.sin(p.stride)-m.dx*.16)
  const lean=step*m.dz*(.108+.244*p.rush)
  body.quaternion.setFromEuler(new Euler(low*(.94+.37*unfold)+(1-low)*(.085+lean-.13*p.pitch+.49*rise)-front*.201,
   turn,-.158*side-.127*step*m.dx+Math.sin(p.stride)*.039*step,'YXZ'))
  body.quaternion.multiply(new Quaternion().setFromAxisAngle(up,roll))
  face.position.set(m.headX,m.headY,m.headZ)
  face.quaternion.setFromEuler(new Euler(-p.pitch*.69+down*1.2-.118*front,twist+side*.088,down*.65+Math.sin(roll)*.43-.17*side,'YXZ'))
  const {roll:drop,reach,away,draw,putAway,mech,turn:lever}=action(p)
  const {pull,rise:climb,roll:bank}=reaction(p)
  const pistol=p.slot===2,scope=p.slot===1
  const aim=smooth(p.ads),carry=p.rush*(1-aim)*(1-drop)
  const free=(1-low)*(1-drop)*(1-putAway)*(1-flinch)
  const swing=step*Math.cos(p.stride)*free*(1-aim)
  // Pivot the stock at the shoulder. The long eye line drops into the
  // comb on aim. Recoil, bolt and magazine share first-person markers.
  weapon.quaternion.setFromEuler(new Euler(-p.pitch-p.kick-climb-.36*drop+(pistol?-.282:scope?.118:.196)*carry+.82*putAway+.069*(1-aim)+.102*flinch,
   twist-p.sway+.337*carry+.042*swing,-.55*drop+.26*Math.sin(roll)-rise*.74+bank-.19*carry,'YXZ'))
  const butt=pistol?.411-.075*aim:.252-.064*aim-.068*carry
  weapon.position.set(-.132+.065*aim-.022*swing,-.242+.103*aim+low*.105+.042*drop-.43*rise-.19*putAway-.037*carry,.041)
  weapon.position.applyAxisAngle(up,twist)
  weapon.position.add(target.set(0,0,butt-pull).applyQuaternion(weapon.quaternion))
  weapon.position.x+=m.headX
  weapon.position.y+=m.headY+.032*swing
  weapon.position.z+=m.headZ-.045
  weapon.scale.z=pistol?1:scope?1.29:1
  // Fold the long gun up when the extended pose reaches a jamb. Keep
  // full aim orientation exact and use translation on the last bit of travel.
  const origin={x:p.x,y:p.y+p.eye,z:p.z}
  const tip=target.set(0,0,(pistol?.161:.562)*weapon.scale.z)
  const bore=toWorld(p,m,tip.applyQuaternion(weapon.quaternion).add(weapon.position))
  const dx=bore.x-origin.x,dy=bore.y-origin.y,dz=bore.z-origin.z
  const dist=Math.hypot(dx,dy,dz)
  const hit=dist>.20&&ray(origin,{x:dx/dist,y:dy/dist,z:dz/dist},dist,undefined,.029)
  if(hit){
   const shift=dist-hit.dist+.014
   const lift=smooth(Math.min(1,shift/.624))*(1-aim)*(1-low)*(1-drop)
   weapon.quaternion.multiply(new Quaternion().setFromAxisAngle(right,-lift*1.291))
   const pull=Math.min(.411,shift*(1-.44*lift))/dist
   weapon.position.x+=pull*(cy*dx+sy*dz)
   weapon.position.y-=pull*dy+.087*lift
   weapon.position.z-=pull*(sy*dx-cy*dz)
  }
  motor.quaternion.copy(weapon.quaternion)
  motor.position.set(0,scope?.038:0,scope?.043-.097*mech:-(pistol?.036:.055)*Math.max(mech,p.age<.09?Math.sin(Math.PI*p.age/.09):0))
  motor.position.applyQuaternion(weapon.quaternion).add(weapon.position)
  if(scope)motor.quaternion.multiply(new Quaternion().setFromAxisAngle(forward,-.65*lever))
  mag.scale.setScalar(pistol?.78:scope?.86:1)
  mag.quaternion.copy(weapon.quaternion)
  mag.position.set(.104*away,-.127-.235*away,(pistol?0:.136)*weapon.scale.z).applyQuaternion(weapon.quaternion).add(weapon.position)
  if(down){
   weapon.position.y+=(.135-weapon.position.y)*down
   motor.position.y+=(.144-motor.position.y)*down
   mag.position.y+=(.095-mag.position.y)*down
  }
  const arms=[]
  for(let i=0;i<2;i++){
   const a0=v(),a1=v(),s=i?1:-1
   a0.set(s*.224,.415,0).applyQuaternion(body.quaternion).add(body.position)
   a1.set(s*.036,i?-.048:-.085,i?(pistol?.052:scope?.317:.292):0).applyQuaternion(weapon.quaternion).add(weapon.position)
   if(i)a1.lerp(target.copy(mag.position).addScaledVector(right,.052),reach)
   if(i===Number(pistol)&&draw>0){
    target.set(scope?-.105*Math.cos(lever*.65):-.078,.038+(scope?.105*Math.sin(lever*.65):0),.043-mech*.097).applyQuaternion(weapon.quaternion).add(weapon.position)
    a1.lerp(target,draw)
   }
   if(i&&p.mantle){
    const contact=plant(p.mantle),x=contact.x-p.x,z=contact.z-p.z
    a1.lerp(target.set(-cy*x-sy*z,contact.y-p.y,sy*x-cy*z),contact.weight)
   }
   const dir=a1.clone().sub(a0),distance=dir.length()
   dir.normalize()
   const pole=v(s*.75,-.96,-.15)
   pole.addScaledVector(dir,-pole.dot(dir)).normalize()
   const elbow=a0.clone().lerp(a1,.5).addScaledVector(pole,Math.sqrt(Math.max(.0004,.325**2-distance**2*.25)))
   arms.push({shoulder:a0,elbow,hand:a1})
  }
  return {body,face,weapon,mag,motor,arms}
}
