import {reaction} from '../sim/recoil.ts'
import {makeFlare} from './flash.ts'
import {action,handling} from '../sim/handling.ts'
import {barrel} from '../sim/barrel.ts'
import * as T from 'three'
import {material,shape,bulb,tube,batch,metal,silver,bronze,dark,rubber} from './model.ts'
import {arm,grasp,solveArm} from './arm.ts'
import {compact} from './compact.ts'
import {clamp} from '../physics/world.ts'
import {smooth,delta,plant,type Player} from '../sim/controller.ts'
import {guns,scopeCurve,highCarry,tune} from '../sim/tuning.ts'
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const lensMaterial=new T.MeshStandardMaterial({color:0x294953,roughness:.19,metalness:.42})
function weapon(i:number){
 const root=new T.Group(),slide=new T.Group(),mag=new T.Group(),trigger=new T.Group(),muzzle=new T.Group()
 const rifle=i===1,handgun=i===2
 const h=rifle?.127:handgun?.057:.103
 const body=rifle?material(0x276e69,.47):i===0?material(0x49514d,.42):metal
 const length=handgun?.165:rifle?.64:.49
 root.add(mag,slide,trigger,muzzle)
 muzzle.position.set(0,.017,-length)
 shape(root,dark,0,-.082,.025,.041,.148,.054,.012).rotation.x=-.274
 shape(root,rubber,0,-.097,.052,.038,.113,.013,.005).rotation.x=-.274
 shape(root,metal,0,-.151,.044,.046,.013,.061,.004).rotation.x=-.274
 for(let j=0;j<9;j++)shape(root,rubber,0,-.054-j*.011,.018+j*.003,.044,.005,.051,.002).rotation.x=-.265
 shape(root,dark,0,-.079,-.029,.017,.012,.076)
 shape(root,metal,0,-.051,-.064,.017,.065,.012).rotation.x=-.19
 trigger.position.set(0,-.026,-.023)
 shape(trigger,silver,0,-.022,0,.012,.045,.012).rotation.x=-.27
 const magZ=handgun?.029:-.111
 mag.position.set(0,-.039,magZ);mag.rotation.x=handgun?-.25:.14
 if(!i){
  compact(root,mag,slide,h)
 }else{
 shape(mag,metal,0,-.075,0,.046,.178,.069,.007)
 shape(mag,bronze,0,.018,0,.03,.012,.056)
 for(let k=0;k<3;k++)shape(mag,dark,0,-.084,(k-1)*.018,.048,.127,.009,.002)
 shape(mag,rubber,0,-.16,0,.055,.022,.078)
 if(handgun){
  shape(root,rubber,0,-.015,-.048,.056,.045,.191)
  shape(slide,body,0,.019,-.048,.062,.048,.213)
  shape(slide,dark,0,.046,.035,.048,.014,.028)
  for(const s of [-1,1])shape(slide,silver,s*.018,h,.035,.011,.019,.02)
  shape(slide,bronze,0,h,-.133,.006,.018,.009,.002)
  for(let j=0;j<9;j++)shape(slide,dark,0,.016,.046-j*.006,.063,.043,.002,.0008)
  tube(root,silver,0,.017,-.148,.017,.034)
 }else{
  shape(root,body,0,-.011,-.054,.075,.081,.258,.009)
  shape(root,metal,0,.023,-.082,.068,.055,.324,.01)
  shape(root,dark,0,-.042,-.112,.081,.048,.101,.008)
  shape(root,rubber,0,.009,.158,.062,.06,.218,.017)
  shape(root,body,0,-.019,.238,.073,.116,.092,.014)
  shape(root,dark,0,-.034,.288,.078,.158,.034,.011)
  tube(root,metal,0,.017,-(length+.198)/2,.016,length-.198)
  tube(root,dark,0,.017,-length+.038,.023,.076)
  for(let j=0;j<6;j++)tube(root,silver,0,.017,-length+.013+j*.007,.024,.002)
  shape(root,body,0,.006,-.293,.069,.082,.219,.013)
  for(let j=0;j<11;j++){
   shape(root,dark,0,.019,-.202-j*.018,.0705,.021,.01,.004)
   shape(root,rubber,0,-.019,-.202-j*.018,.071,.027,.006,.002)
  }
  shape(root,dark,0,.052,-.136,.049,.013,.49)
  for(let j=0;j<30;j++)shape(root,j%6===0?silver:metal,0,.061,.092-j*.016,.048,.008,.011,.0018)
  for(const f of [-1,1]){
   shape(root,dark,f*.037,.001,-.041,.005,.039,.129,.002)
   shape(root,bronze,f*.04,-.018,-.016,.003,.004,.056,.001)
   for(let j=0;j<6;j++){
    tube(root,silver,f*.039,-.02,.055-j*.042,.0064,.005,.0064,6).rotation.set(0,0,Math.PI/2)
    shape(root,dark,f*.042,-.02,.055-j*.042,.002,.002,.008,.0004)
   }
  }
  shape(slide,silver,0,.004,-.052,.079,.021,.083)
  shape(slide,metal,.055,.002,-.021,.05,.012,.013)
  bulb(slide,dark,.084,.003,-.021,.013,.014,.014)
  shape(root,dark,0,.073,-.013,.062,.019,.115)
   for(const z of [-.143,.006]){
    shape(root,dark,0,.085,z,.053,.068,.031)
    tube(root,bronze,0,h,z,.047,.025,.047,32)
   }
   tube(root,body,0,h,-.042,.038,.265,.038,40)
   tube(root,dark,0,h,-.176,.044,.085,.058,40)
   tube(root,body,0,h,.052,.065,.074,.047,48)
   tube(root,metal,0,h,.098,.068,.026,.068,64)
   for(let k=0;k<3;k++)tube(root,k===1?bronze:body,0,h,.109+k*.003,.068-k*.002,.004,.068-k*.002,64)
   tube(root,lensMaterial,0,h,.118,.055,.002,.055,64)
   for(let k=0;k<2;k++){
    const knob=tube(root,dark,k?.046:0,k?h:h+.049,-.073,.023,.036,.023,20)
    knob.rotation.set(0,0,k?Math.PI*.5:0)
   }
 }
 }
 for(const g of [mag,slide,trigger,root])batch(g)
 const rear=v(0,h,rifle?.119:handgun?.035:.016)
 const front=v(0,h,rifle?-.179:handgun?-.133:-.032)
 const grip=v(-.004,-.092,.017)
 const support=handgun?v(-.026,-.093,-.023):rifle?v(-.004,-.029,-.298):v(-.002,-.086,-.275)
 return {root,slide,mag,trigger,muzzle,h,magZ,rear,front,grip,support}
}
export class ViewRig {
 scene=new T.Scene()
 camera=new T.PerspectiveCamera(56,1,.012,5)
 items=guns.map((_,i)=>weapon(i))
 arms=[-1,1].map(arm)
 fill=new T.HemisphereLight(0xe6edf5,0x926952,1.7)
 flash=new T.PointLight(0xff9753,0,1.7)
 flame=makeFlare()
 flare=this.flame.flare
 lag=v()
 prevYaw=0;prevPitch=0
 muzzle=v()
 lens=v()
 constructor(){
  const main=new T.DirectionalLight(0xffe4c1,2.4);main.position.set(-3,4,1)
  const rim=new T.DirectionalLight(0xb8daff,2.95);rim.position.set(1,3,-4)
  this.scene.add(main,rim,this.fill,this.flash,this.flare)
  for(const a of this.arms)this.scene.add(a.palm,a.m)
  for(const w of this.items)this.scene.add(w.root)
 }
 update(p:Player,seconds:number,time:number,motion:number,flash:number,world?:T.PerspectiveCamera){
  const i=p.slot,w=this.items[i],h=handling[i],scope=i===1
  for(const a of this.items)a.root.visible=w===a
  const a=smooth(p.ads),free=1-a
  const speed=Math.min(1,Math.hypot(p.vx,p.vz)/5)*(p.ground?1:.15)
  const stride=p.stride
  const clip=action(p),{roll:reload,away,reach:mag,draw:bolt,putAway:swap,lift:chamber}=clip
  const {power:shot,pull,roll,rise}=reaction(p)
  // On V1 the case narrows near the HUD decrement. Hold the gun
  // a little farther out during the burst and kick back into the hand.
  const braced=i===0?.031*a*Math.exp(-Math.max(0,p.age-.068)*24):0
  const low=p.slide>0?Math.sin(Math.PI*p.slide/tune.slide):p.dive?1:0
  const mantle=p.mantle?Math.sin(Math.PI*p.mantle.frac):0
  const {fraction}=barrel(p)
  const tuck=smooth(clamp((1-fraction)*2.3,0,1))*free
  const inert=motion*free*(1-reload)
  this.lag.x=clamp(this.lag.x-delta(this.prevYaw,p.yaw)*.048,-.034,.034)*Math.exp(-seconds*12)
  this.lag.y=clamp(this.lag.y-(p.pitch-this.prevPitch)*.051,-.026,.026)*Math.exp(-seconds*14)
  this.prevYaw=p.yaw;this.prevPitch=p.pitch
  const hipX=scope?.28:i===0?.138:.184
  const hipZ=scope?-.582:i===2?-.434:-.428
  // V1 7028–7035. The rear window moves inboard before approaching
  // the eye. On release, the shoulder rolls out earlier.
  const exit=p.sightExit||0
  const gather=i===0?free**3.2+(free**.55-free**3.2)*exit:free
  const spill=!i?exit*free*4*a:0
  const lateral=scope?Math.pow(free,2):gather+.98*spill*a**5
  const height=scope?Math.pow(free,1.45):gather
  const depth=i===0?smooth(clamp((p.ads-.29)/.71,0,1)):a
  w.root.position.set(hipX*lateral+(.017*Math.sin(stride)*speed+this.lag.x)*inert+clip.x,
   -w.h-(i===2?.119:i===0?.018:.082)*height-.033*spill-(i===0?.024:.058)*low*gather+(.013*Math.sin(2*stride)*speed+.0026*Math.sin(time*2.8)+this.lag.y-p.land*.29)*inert+clip.y-.51*swap-.34*mantle-.056*tuck,
   hipZ+((scope?-.249:i===2?-.303:-.239)-hipZ)*depth+pull*(1-.43*a)-braced+.096*tuck+clip.z)
  w.root.rotation.set(rise*free+clip.pitch-.36*tuck-.91*swap+.08*chamber,
   (i===0?.055:.156)*free+clip.yaw+.18*tuck+.12*swap,
   (i===0?.017:-.055)*free-.41*low*gather+clip.bank-.16*bolt+.25*swap*clip.swap+.035*speed*inert*Math.cos(stride)+roll*motion*free,'YXZ')
  if(!i){
   // Compensate sight displacement from shoulder roll, not translation.
   const displacement=w.rear.clone().applyQuaternion(w.root.quaternion).sub(w.rear)
   w.root.position.addScaledVector(displacement,-(1-reload)*(1-tuck))
  }
  if(scope){
   // Back-project the rear ring and solve root translation against its animated pivot.
   const phase=p.ads*(scopeCurve.length-1),index=Math.min(scopeCurve.length-2,Math.floor(phase))
   const [u,vv,diam]=scopeCurve[index].map((k,j)=>k+(scopeCurve[index+1][j]-k)*(phase-index))
   const scale=2*Math.tan(this.camera.fov*Math.PI/360)
   const z=.135/(diam*scale)
   const ring=w.rear.clone().applyQuaternion(w.root.quaternion)
   const reach=clamp(1.778/this.camera.aspect,.67,1.06)
   w.root.position.set((u-.5)*this.camera.aspect*z*scale*reach-ring.x+this.lag.x*inert+clip.x,
    (.5-vv)*z*scale-ring.y+clip.y+.012*Math.sin(2*stride)*speed*inert-.053*low*free-.51*swap-.35*mantle-.064*tuck,
    -z-ring.z+pull*.64+.066*tuck+clip.z)
  }
  w.root.position.y+=.031*chamber
  w.root.position.x-=.044*chamber
  const high=smooth(clamp(p.rush,0,1))*free*(1-reload)*(1-tuck)*(1-swap)
  if(high>0){
   const h=highCarry[i]
   const dir=(p.vx*Math.cos(p.yaw)+p.vz*Math.sin(p.yaw))*.16
   // The support wrist crests close to each audible step. Keep the
   // heavier rifle's vertical travel distinct from the one-handed sidearm.
   const wave=Math.cos(2*stride+.23)*.86+Math.cos(4*stride-.21)*.14
   const lift=wave*(i===1?.054:i===0?.038:.029)-.008*Math.cos(stride)
   const drift=Math.cos(stride+.28)*(i===1?.079:.026)
   w.root.position.lerp(v(h.x+inert*(drift*speed+this.lag.x)-dir*.01,
    h.y+inert*(lift*speed+this.lag.y),h.z+motion*.008*Math.sin(stride)),high)
   const carry=new T.Quaternion().setFromEuler(new T.Euler(h.pitch,h.yaw+dir*.085,h.roll+.041*Math.cos(stride)*motion,'YXZ'))
   w.root.quaternion.slerp(carry,high)
  }
  // Keep the optic centred even with the barrel against a wall. As
  // space closes the hand targets follow the shortened shoulder reach.
  // Uniform view scaling preserves projected size and sight alignment.
  // Bring the long rifle closer to the shoulder without stretching bones.
  const distance=w.root.position.length()
  const scale=scope?1-.267*smooth(clamp((distance-.378)/.321,0,1)):1
  const retract=Math.max(.215,fraction)*scale
  w.root.position.multiplyScalar(retract)
  w.root.scale.setScalar(retract)
  // Keep a single parent for the entire pass. Pull straight out of the
  // feed lips, rotate only once clear, then exchange below the viewport.
  const angle=i===2?-.25:.14
  w.mag.position.set(0,-.039-away*h.reach*Math.cos(angle),w.magZ-away*h.reach*Math.sin(angle))
  const travel=v(-.102,-h.port,.096).applyQuaternion(w.root.quaternion.clone().invert())
  w.mag.position.addScaledVector(travel,clip.loose)
  w.mag.rotation.set(angle+.065*clip.loose,-.28*clip.loose,.27*clip.loose)
  w.slide.position.z=h.rack*Math.max(clip.mech,scope?0:Math.exp(-p.age*47))
  w.slide.rotation.z=scope?.97*clip.turn:0
  w.trigger.rotation.x=shot*.29
  w.root.updateMatrixWorld(true)
  this.muzzle.setFromMatrixPosition(w.muzzle.matrixWorld)
  this.flash.position.copy(this.muzzle);this.flare.position.copy(this.muzzle);this.flare.rotation.z=p.serial*3.8
  this.flash.intensity=flash*.89;this.flare.visible=flash>.025
  this.flare.scale.setScalar(retract*(1+.31*Math.sin(p.serial*3.79)))
  this.flame.glow.opacity=flash
  this.lens.copy(w.rear).applyMatrix4(w.root.matrixWorld).project(this.camera)
  for(const arm of this.arms){
   const {side:s,palm}=arm,left=s<0
   const grip=(left?w.support:w.grip).clone()
   if(left){
    const fingers=v(-.003,i===2?-.146:-.081,0)
    grip.lerp(fingers.applyQuaternion(w.mag.quaternion).add(w.mag.position),mag)
    // Lift the fingertips around the edge of the well during release.
    grip.x-=.057*clip.gripChange
    grip.y-=.026*clip.gripChange
    if(i===2)grip.lerp(v(-.013,.029,.017+w.slide.position.z),bolt)
   }
   else if(i!==2){
    const lever=v(scope?.084:.064,scope?.003:.012,scope?-.021:-.042)
    grip.lerp(lever.applyQuaternion(w.slide.quaternion).add(w.slide.position),bolt)
    grip.x+=.027*4*bolt*(1-bolt)
   }
   palm.position.copy(grip.applyMatrix4(w.root.matrixWorld))
   palm.quaternion.copy(w.root.quaternion)
   const rifle=left&&scope?1-mag:0
   let relax=0
   palm.scale.setScalar(retract)
   if(left){
    if(scope)palm.rotateZ(1.44).rotateX(-1.36)
    else if(i===2)palm.rotateZ(.62).rotateX(-.35)
    else palm.rotateX(-.11)
    palm.quaternion.slerp(w.root.quaternion.clone().multiply(w.mag.quaternion),mag)
    palm.rotateY(.26*clip.gripChange)
    if(i===2)palm.rotateZ(-1.52*bolt)
    relax=.74*clip.gripChange+(i===2?.47*bolt:0)
   }else{
    palm.rotateX(-.27)
    if(i!==2){
     palm.rotateZ(.24*bolt)
     relax=.38*bolt+.53*4*bolt*(1-bolt)
    }
   }
   if(left&&i===0&&high>0){
    // V1 6869. The off hand releases the vertical handle and drives
    // opposite the carry before returning to the same contact.
    const drop=smooth(clamp(high*1.28,0,1))
    relax=.85*drop
    palm.position.lerp(v(-.155,-.258-.057*Math.sin(stride),-.42-.085*Math.cos(stride)).multiplyScalar(retract),drop)
    palm.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(.27,.07,.61)),drop)
   }
   if(left&&p.mantle&&world){
    const q=plant(p.mantle)
    const at=world.worldToLocal(v(q.x,q.y,q.z))
    // A shorter viewmodel lens must still project the palm to the
    // same screen pixel as the world ledge. Fade when looking away.
    const factor=Math.tan(this.camera.fov*Math.PI/360)/Math.tan(world.fov*Math.PI/360)
    at.x*=factor;at.y*=factor
    const reach=q.weight*clamp((-at.z-.03)/.12,0,1)
    at.clampLength(0,.58)
    relax+=(1-relax)*reach;palm.scale.lerp(v(1,1,1),reach)
    palm.position.lerp(at,reach)
    palm.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(.09,.07,-1.57)),reach)
   }
   grasp(arm,relax,rifle,shot,left&&i===2?1-mag:0)
   solveArm(arm,low,bolt,tuck)
  }
 }
}
