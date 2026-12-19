import {barrel} from '../sim/barrel.ts'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {surface} from './fabric.ts'
import {clamp} from '../physics/world.ts'
import {smooth,plant,type Player} from '../sim/controller.ts'
import {guns,scopeCurve,highCarry,tune} from '../sim/tuning.ts'
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const alloy=0x414953,edge=0x677079,brass=0xc78c4d,poly=0x1d222a,wrap=0x30353d,skin=0x985438
function material(color:number,metal=.22,roughness=.53,cloth=false){
 return new T.MeshStandardMaterial({color,metalness:metal,roughness,map:cloth?surface('cloth'):null})
}
const metal=material(alloy,.54,.36),silver=material(edge,.51,.41),bronze=material(brass,.54,.4),dark=material(poly,.29,.51),rubber=material(wrap,.02,.78,true),glove=material(0x55493a,.04,.82,true),flesh=material(skin,.03,.81)
export function mesh(root:T.Object3D,g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number){
 const object=new T.Mesh(g,m);object.position.set(x,y,z);root.add(object);return object
}
export const shape=(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,r=.005)=>mesh(p,r&&Math.min(w,h,d)>.006?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m,x,y,z)
export function bulb(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
 const b=mesh(p,new T.SphereGeometry(1,10,7),m,x,y,z)
 b.scale.set(w,h,d);return b
}
function tube(root:T.Object3D,m:T.Material,x:number,y:number,z:number,r:number,h:number,r2=r,n=16){
 const b=mesh(root,new T.CylinderGeometry(r,r2,h,n),m,x,y,z);b.rotation.x=Math.PI/2;return b
}
export function batch(group:T.Group){
 const batches=new Map<T.Material,T.BufferGeometry[]>()
 for(const node of group.children.slice())if(node instanceof T.Mesh){
  node.updateMatrix()
  const g=node.geometry.index?node.geometry.toNonIndexed():node.geometry.clone()
  g.applyMatrix4(node.matrix)
  if(!batches.has(node.material))batches.set(node.material,[])
  batches.get(node.material)!.push(g)
  node.removeFromParent()
 }
 for(const [m,gs] of batches)mesh(group,mergeGeometries(gs),m,0,0,0)
}
const lensMaterial=new T.MeshStandardMaterial({color:0x294953,roughness:.19,metalness:.42})
function weapon(i:number){
 const root=new T.Group(),slide=new T.Group(),mag=new T.Group(),trigger=new T.Group(),muzzle=new T.Group()
 const rifle=i===1,handgun=i===2
 const h=rifle?.127:handgun?.057:.103
 const body=rifle?material(0x276e69,.47):i===0?material(0x49514d,.42):metal
 const length=handgun?.165:rifle?.64:.49
 root.add(mag,slide,trigger,muzzle)
 muzzle.position.set(0,.017,-length)
 shape(root,dark,0,-.082,.025,.053,.148,.064,.012).rotation.x=-.274
 for(let j=0;j<9;j++)shape(root,rubber,0,-.054-j*.011,.023+j*.003,.055,.005,.062,.002).rotation.x=-.265
 shape(root,dark,0,-.079,-.029,.017,.012,.076)
 shape(root,metal,0,-.051,-.064,.017,.065,.012).rotation.x=-.19
 trigger.position.set(0,-.026,-.023)
 shape(trigger,silver,0,-.022,0,.012,.045,.012).rotation.x=-.27
 const magZ=handgun?.029:-.111
 mag.position.set(0,-.039,magZ);mag.rotation.x=handgun?-.25:.14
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
  if(rifle){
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
  }else{
   for(const z of [.016,-.03]){
    mesh(root,new T.TorusGeometry(.034,.0055,7,28),dark,0,h,z)
    for(const f of [-1,1])shape(root,metal,f*.032,h-.011,z,.011,.049,.014)
   }
   for(let j=0;j<8;j++){
    const a=j*Math.PI/7
    shape(root,body,.034*Math.cos(a),h+.034*Math.sin(a),-.007,.01,.016,.052,.002).rotation.z=a
   }
   shape(root,bronze,0,h-.009,-.373,.004,.018,.006,.001)
   for(const f of [-1,1])shape(root,metal,.019*f,h-.015,-.373,.006,.04,.01,.002)
  }
 }
 for(const g of [mag,slide,trigger,root])batch(g)
 return {root,slide,mag,trigger,muzzle,h,magZ}
}
// Weighted sleeve with three bones, including the wrist cuff. Local +Y points toward the palm.
function sleeve(){
 const geometry=new T.CylinderGeometry(1,1,1,20,30,true)
 geometry.translate(0,.5,0)
 const pos=geometry.attributes.position,indices:number[]=[],weights:number[]=[]
 for(let i=0;i<pos.count;i++){
  const t=pos.getY(i),w=smooth(clamp((t-.21)*1.68,0,1)),end=smooth(clamp((t-.78)*4.55,0,1))
  const r=.071-.032*t+Math.sin(t*47)*.0035+Math.sin(t*73+pos.getX(i)*4)*.0018
  pos.setXYZ(i,pos.getX(i)*r,t,pos.getZ(i)*r*.88)
  indices.push(0,1,2,0);weights.push((1-w)*(1-end),w*(1-end),end,0)
 }
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
 geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 geometry.computeVertexNormals()
 const bones=[new T.Bone(),new T.Bone(),new T.Bone()]
 bones[0].add(bones[1]);bones[1].add(bones[2]);bones[1].position.y=.52;bones[2].position.y=.39
 const m=new T.SkinnedMesh(geometry,rubber);m.add(bones[0]);m.bind(new T.Skeleton(bones))
 m.frustumCulled=false
 return {m,bones}
}
function hand(side:number){
 const palm=new T.Group()
 bulb(palm,glove,.033*side,0,.002,.027,.052,.057)
 shape(palm,rubber,.052*side,0,.009,.018,.068,.083,.009)
 for(let i=0;i<4;i++){
  const z=.033-i*.022
  bulb(palm,dark,.051*side,.021,z,.014,.019,.012)
  bulb(palm,glove,.031*side,.04,z,.016,.023,.0117).rotation.z=side*.57
  bulb(palm,i===3?flesh:rubber,.005*side,.057,z,.026,.012,.011)
  bulb(palm,glove,-.019*side,.047,z,.011,.017,.011).rotation.z=-side*.46
  shape(palm,bronze,.061*side,-.008,z,.002,.014,.002,.0004)
 }
 bulb(palm,glove,-.028*side,-.017,.02,.016,.026,.037).rotation.x=.62
 bulb(palm,rubber,-.036*side,.001,.045,.015,.023,.019)
 bulb(palm,glove,.015*side,-.042,.042,.041,.034,.038)
 for(let i=0;i<4;i++)tube(palm,i===2?glove:rubber,.024*side,-.05,.062+i*.009,.045-i*.001,.013).rotation.x=2.08
 batch(palm)
 return palm
}
const up=v(0,1,0)
export class ViewRig {
 scene=new T.Scene()
 camera=new T.PerspectiveCamera(56,1,.012,5)
 items=guns.map((_,i)=>weapon(i))
 arms=[-1,1].map(side=>({side,palm:hand(side),...sleeve()}))
 fill=new T.HemisphereLight(0xe6edf5,0x926952,1.7)
 flash=new T.PointLight(0xff9753,0,1.7)
 flare=new T.Group()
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
  for(let j=0;j<6;j++){
   const m=new T.MeshBasicMaterial({color:j%2?0xffeb94:0xffb332,transparent:true,opacity:.65,blending:T.AdditiveBlending})
   const f=mesh(this.flare,new T.OctahedronGeometry(.04),m,0,0,0);f.rotation.z=j*1.05;f.scale.set(.48,2.78,1)
  }
 }
 update(p:Player,seconds:number,time:number,motion:number,flash:number,world?:T.PerspectiveCamera){
  const i=p.slot,w=this.items[i],g=guns[i],scope=i===1
  for(const a of this.items)a.root.visible=w===a
  const a=smooth(p.ads),free=1-a
  const speed=Math.min(1,Math.hypot(p.vx,p.vz)/5)*(p.ground?1:.15)
  const stride=p.stride
  const r=p.reload/(g.reload+(p.empty?.26:0))
  const reload=Math.sin(Math.PI*r)**.7
  const away=clamp((p.reload-.24)/.28,0,1)*(1-clamp((p.reload-g.insert+.31)/.31,0,1))
  const mag=smooth(clamp(p.reload/.32,0,1))*smooth(clamp((g.insert+.36-p.reload)/.36,0,1))
  const cycle=scope?clamp((p.age-.27)/.48,0,1):0
  const bolt=Math.sin(cycle*Math.PI)
  const shot=Math.exp(-p.age*21)*(i===1?1.6:1)
  const swap=Math.sin(Math.PI*p.swap/.38)
  const low=p.slide>0?Math.sin(Math.PI*p.slide/tune.slide):p.dive?1:0
  const mantle=p.mantle?Math.sin(Math.PI*p.mantle.frac):0
  const {fraction}=barrel(p)
  const tuck=smooth(clamp((1-fraction)*2.3,0,1))*free
  const inert=motion*free*(1-reload)
  this.lag.x=clamp(this.lag.x-(p.yaw-this.prevYaw)*.048,-.034,.034)*Math.exp(-seconds*12)
  this.lag.y=clamp(this.lag.y-(p.pitch-this.prevPitch)*.051,-.026,.026)*Math.exp(-seconds*14)
  this.prevYaw=p.yaw;this.prevPitch=p.pitch
  const hipX=scope?.28:.184
  const hipZ=scope?-.582:i===2?-.434:-.403
  const lateral=scope?Math.pow(free,2):free
  const height=scope?Math.pow(free,1.45):free
  w.root.position.set(hipX*lateral+(.017*Math.sin(stride)*speed+this.lag.x)*inert-.042*reload,
   -w.h-(i===2?.119:.082)*height-.058*low*free+(.013*Math.sin(2*stride)*speed+.0026*Math.sin(time*2.8)+this.lag.y-p.land*.29)*inert+.075*reload-.34*(swap+mantle)-.056*tuck,
   hipZ+((scope?-.249:i===2?-.303:-.239)-hipZ)*a+.041*shot+.096*tuck-.051*reload)
  w.root.rotation.set(.069*shot*free+.55*reload-.36*tuck-.53*swap,
   .156*free+.29*reload+.18*tuck,
   -.055*free-.41*low*free-.72*reload-.23*bolt+.035*speed*inert*Math.cos(stride),'YXZ')
  if(scope){
   // Back-project the rear ring and solve root translation against its animated pivot.
   const phase=p.ads*(scopeCurve.length-1),index=Math.min(scopeCurve.length-2,Math.floor(phase))
   const [u,vv,diam]=scopeCurve[index].map((k,j)=>k+(scopeCurve[index+1][j]-k)*(phase-index))
   const scale=2*Math.tan(this.camera.fov*Math.PI/360)
   const z=.135/(diam*scale)
   const ring=v(0,w.h,.119).applyQuaternion(w.root.quaternion)
   const reach=clamp(1.778/this.camera.aspect,.67,1.06)
   w.root.position.set((u-.5)*this.camera.aspect*z*scale*reach-ring.x+this.lag.x*inert-.068*reload,
    (.5-vv)*z*scale-ring.y+.063*reload+.012*Math.sin(2*stride)*speed*inert-.053*low*free-.35*(swap+mantle)-.064*tuck,
    -z-ring.z+.052*shot+.066*tuck-.016*reload)
  }
  const high=smooth(clamp(p.rush,0,1))*free*(1-reload)*(1-tuck)*(1-swap)
  if(high>0){
   const h=highCarry[i]
   const dir=(p.vx*Math.cos(p.yaw)+p.vz*Math.sin(p.yaw))*.16
   // The support wrist crests close to each audible step. Keep the
   // heavier rifle's vertical travel distinct from the one-handed sidearm.
   const wave=Math.cos(2*stride+.23)*.86+Math.cos(4*stride-.21)*.14
   const lift=wave*(i===1?.059:i===0?.038:.029)-.008*Math.cos(stride)
   const drift=Math.cos(stride+.28)*(i===1?.039:.026)
   w.root.position.lerp(v(h.x+inert*(drift*speed+this.lag.x)-dir*.01,
    h.y+inert*(lift*speed+this.lag.y),h.z+motion*.008*Math.sin(stride)),high)
   const carry=new T.Quaternion().setFromEuler(new T.Euler(h.pitch,h.yaw+dir*.085,h.roll+.041*Math.cos(stride)*motion,'YXZ'))
   w.root.quaternion.slerp(carry,high)
  }
  // Keep the optic centred even with the barrel against a wall. As
  // space closes the hand targets follow the shortened shoulder reach.
  const retract=Math.max(.215,fraction)
  w.root.position.multiplyScalar(retract)
  w.root.scale.setScalar(retract)
  w.mag.position.y=-.039-away*.29;w.mag.position.x=-away*.057
  w.mag.rotation.z=.27*away
  w.slide.position.z=.04*Math.exp(-p.age*47)+.092*bolt
  w.trigger.rotation.x=shot*.29
  w.root.updateMatrixWorld(true)
  this.muzzle.setFromMatrixPosition(w.muzzle.matrixWorld)
  this.flash.position.copy(this.muzzle);this.flare.position.copy(this.muzzle);this.flare.rotation.z=p.serial*3.8
  this.flash.intensity=flash*1.2;this.flare.visible=flash>.03;this.flare.scale.setScalar(flash)
  this.lens.set(0,w.h,scope?.119:i===2?.035:.016).applyMatrix4(w.root.matrixWorld).project(this.camera)
  for(const arm of this.arms){
   const {side:s,palm,m,bones}=arm,left=s<0
   const grip=left?(i===2?v(-.013,-.083,-.008):v(-.008,-.047,-.298)):v(.009,-.083,.021)
   if(left)grip.lerp(v(w.mag.position.x-.008,w.mag.position.y-.085,w.magZ),mag)
   else grip.lerp(v(.078,-.013,-.017+w.slide.position.z),bolt)
   palm.position.copy(grip.applyMatrix4(w.root.matrixWorld))
   palm.quaternion.copy(w.root.quaternion)
   palm.rotateX(left&&i!==2?-1.11*(1-mag)-.12:.05);palm.rotateZ(left?.53*(1-mag):.09)
   if(left&&p.mantle&&world){
    const q=plant(p.mantle)
    const at=world.worldToLocal(v(q.x,q.y,q.z))
    // A shorter viewmodel lens must still project the palm to the
    // same screen pixel as the world ledge. Fade when looking away.
    const factor=Math.tan(this.camera.fov*Math.PI/360)/Math.tan(world.fov*Math.PI/360)
    at.x*=factor;at.y*=factor
    const reach=q.weight*clamp((-at.z-.03)/.12,0,1)
    at.clampLength(0,.58)
    palm.position.lerp(at,reach)
    palm.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(-1.56,.07,.12)),reach)
   }
   const wrist=v(.023*s,-.052,.054).applyQuaternion(palm.quaternion).add(palm.position)
   const shoulder=v(.21*s,-.223,.124),pole=v(.67*s,-1,.25),dir=wrist.clone().sub(shoulder)
   const l=dir.length();dir.normalize();pole.addScaledVector(dir,-pole.dot(dir)).normalize()
   const elbow=shoulder.clone().lerp(wrist,.52).addScaledVector(pole,Math.sqrt(Math.max(.009,.38**2-l*l/4)))
   const d=wrist.clone().sub(elbow)
   m.position.copy(elbow);m.scale.y=d.length();m.quaternion.setFromUnitVectors(up,d.normalize())
   bones[1].rotation.z=s*(.023+.024*mag);bones[2].rotation.x=-.045+.06*reload
  }
 }
}
