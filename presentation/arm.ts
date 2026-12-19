import * as T from 'three'
import {clamp} from '../physics/world.ts'
import {smooth} from '../sim/controller.ts'
import {surface} from './fabric.ts'
import {metal,bronze,dark,tube,shape,batch} from './model.ts'

const point=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const forward=point(0,0,-1)
const cloth=new T.MeshStandardMaterial({map:surface('cloth'),vertexColors:true,roughness:.81,side:T.DoubleSide})
const glove=new T.MeshStandardMaterial({map:surface('cloth'),vertexColors:true,roughness:.63,side:T.DoubleSide})
const web=0x242932,edge=0x4a5157,thread=0x989182,pad=0x10161e,hem=0x343c45
const leather=0x30363a,hide=0xb56543,pink=0xd8906b
const k=(a:number)=>clamp(a,0,1)
const color=new T.Color()
type Binding=[number,number?,number?]
type Section=[number,number,number,number,number]
class Tailor{
 points:number[]=[]
 uv:number[]=[]
 tint:number[]=[]
 indices:number[]=[]
 joints:number[]=[]
 weights:number[]=[]
 dot(x:number,y:number,z:number,u:number,v:number,c:number,skin:Binding,light=1){
  this.points.push(x,y,z);this.uv.push(u,v)
  color.set(c).multiplyScalar(light)
  this.tint.push(color.r,color.g,color.b)
  const [a,b=0,w=0]=skin
  this.joints.push(a,b,0,0);this.weights.push(1-w,w,0,0)
 }
 // Rings ordered along +Z. The duplicated seam permits a wrapped weave.
 link(n:number,reverse=false){
  const first=this.points.length/3-2*(n+1)
  for(let j=0;j<n;j++){
   const a=first+j,b=a+n+1
   if(reverse)this.indices.push(a,b,a+1,b,b+1,a+1)
   else this.indices.push(a,a+1,b,a+1,b+1,b)
  }
 }
 form(sections:Section[],c:number,skin:Binding,n=14){
  for(const [i,[z,x,y,a,b]] of sections.entries()){
   for(let j=0;j<=n;j++){
    const t=j*Math.PI*2/n
    this.dot(x+a*Math.cos(t),y+b*Math.sin(t),z,j/n*.57,z*3,c,skin,.92+.08*Math.sin(t))
   }
   if(i)this.link(n)
  }
 }
 welt(path:T.Vector3[],radius:number,tint:number,bone=0){
  const tube=new T.TubeGeometry(new T.CatmullRomCurve3(path),Math.max(4,path.length*2),radius,5)
  const p=tube.attributes.position,first=this.points.length/3
  for(let i=0;i<p.count;i++)this.dot(p.getX(i),p.getY(i),p.getZ(i),i*.5,0,tint,[bone])
  for(const a of tube.index!.array)this.indices.push(first+a)
 }
 finish(mat:T.Material,bones:T.Bone[]){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.points,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(this.tint,3))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.joints,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(this.weights,4))
  g.setIndex(this.indices)
  g.computeVertexNormals()
  const m=new T.SkinnedMesh(g,mat)
  for(const bone of bones)if(!bone.parent)m.add(bone)
  m.updateMatrixWorld(true)
  m.bind(new T.Skeleton(bones));m.frustumCulled=false
  return m
 }
}
const lengths=[
 [.037,.026,.023],[.039,.027,.024],[.037,.025,.022],[.031,.023,.02],[.039,.034,.034]
]
const sizes=[.0113,.0116,.0111,.0101,.0147]
function hand(s:number){
 const skin=new Tailor(),palm=new T.Group()
 const wrist=point(.04*s,-.015,.078)
 const bones=[new T.Bone()]
 // Heel, thenar eminence and the clamshell on the back of the hand.
 skin.form([
  [-.026,s*.041,.005,.002,.021],[-.021,s*.044,.004,.011,.036],
  [-.011,s*.042,.003,.016,.045],[.004,s*.041,0,.019,.049],
  [.028,s*.04,-.001,.018,.048],[.045,s*.032,-.004,.027,.045],
  [.06,s*.027,-.007,.035,.042],[.075,s*.035,-.012,.036,.036],
  [.092,s*.041,-.015,.035,.032],[.105,s*.04,-.016,.03,.031],
  [.109,s*.04,-.016,.001,.001]
 ],leather,[0],22)
 skin.form([
  [-.013,s*.047,0,.004,.027],[-.004,s*.053,.001,.009,.034],
  [.018,s*.052,0,.011,.035],[.04,s*.05,-.005,.009,.031],
  [.05,s*.046,-.009,.004,.022]
 ],web,[0])
 for(const t of [-1,1]){
  skin.welt([point(s*.055,t*.036,0),point(s*.056,t*.034,.02),point(s*.055,t*.027-.005,.044),point(s*.061,t*.018-.009,.057)],.0015,pad)
  for(let j=0;j<7;j++){
   const z=.006*j+.001,y=t*(.035-.006*j/7)-.003*j/7
   skin.welt([point(s*.057,y,z),point(s*.057,y-.0002,z+.003)],.00048,thread)
  }
 }
 for(let j=0;j<3;j++){
  const y=.015-.015*j
  skin.welt([point(s*.062,y,.006),point(s*.063,y-.004,.016),point(s*.061,y-.009,.034)],.0018,pad)
 }
 const tips:T.Vector3[]=[]
 // Each finger has a continuous surface. Vertices on either side of a
 // crease share the joint, so the fabric rolls instead of separating.
 for(let i=0;i<5;i++){
  const thumb=i===4,first=bones.length
  const [l1,l2,l3]=lengths[i],total=l1+l2+l3,r=sizes[i]
  const x=(thumb?.026:.041)*s,y=thumb?.009:.033-i*.0215,z=thumb?.06:-.006+(i===3?.005:0)
  const a=new T.Bone(),b=new T.Bone(),c=new T.Bone()
  a.position.set(x,y,z);b.position.z=-l1;c.position.z=-l2
  bones[0].add(a);a.add(b);b.add(c);bones.push(a,b,c)
  tips.push(point(0,0,-l3))
  const end=l1+l2
  const stations=[
   [-.014,.81],[-.003,1.04],[.004,1.17],[.011,1.13],
   [l1-.009,.96],[l1-.005,.93],[l1-.003,1],[l1,1.03],[l1+.003,.95],
   [l1+.006,.99],[end-.009,.89],[end-.006,.95],[end-.004,.85],
   [end-.002,.91],[end,.92],[end+.003,.84],[end+.006,.86],
   [total-.011,.81],[total-.006,.75],[total-.003,.6],[total-.001,.38],[total,.01]
  ]
  const n=14
  for(const [j,[d,w]] of stations.entries()){
   const second=d>l1+l2*.5,base=second?first+1:first
   const mix=smooth(k(.5+(d-(second?end:l1))/(r*1.68)))
   const open=thumb||i===0||i===3
   for(let f=0;f<=n;f++){
    const t=f*Math.PI*2/n,back=Math.cos(t)*s
    const exposed=open&&d>=end-.002
    const crease=j===5||j===10||j===12
    const col=exposed?back>.68&&d>total-.014&&j<20?pink:hide:
     crease?pad:back>.54&&d<l1-.004?web:back<-.4?pad:j===11?edge:leather
    const rad=r*w*(1+Math.max(back,0)*.14)
    skin.dot(x+Math.cos(t)*rad,y+Math.sin(t)*r*w,z-d,f/n*.4,d*6,col,[base,base+1,mix],crease?.71:.97)
   }
   if(j)skin.link(n,true)
  }
  if(!thumb){
   skin.form([
    [z-.015,x+s*.008,y,.005,.006],[z-.009,x+s*.012,y,.008,.01],
    [z+.001,x+s*.013,y,.009,.011],[z+.008,x+s*.012,y,.008,.01],
    [z+.014,x+s*.009,y,.006,.008]
   ],pad,[first])
   skin.welt([point(x+s*.021,y-.004,z-.002),point(x+s*.021,y+.005,z+.001)],.001,edge,first)
  }
 }
 const mesh=skin.finish(glove,bones)
 palm.add(mesh)
 return {palm,skin:mesh,knuckles:bones,tips,wristPin:wrist}
}

function sleeve(s:number){
 const skin=new Tailor(),bones=[new T.Bone(),new T.Bone(),new T.Bone()]
 bones[1].position.z=.335;bones[2].position.z=.649
 const n=32
 for(let j=0;j<=84;j++){
  const d=j/84*.676
  const elbow=smooth(k(.5+(d-.335)/.108)),wrist=smooth(k((d-.505)/.125))
  const joint:Binding=d<.46?[0,1,elbow]:[1,2,wrist]
  const t=k((d-.335)/.314)
  const base=.078-.021*k(d/.32)+.011*Math.sin(Math.PI*t*1.24)-.017*t
  for(let i=0;i<=n;i++){
   const a=2*Math.PI*i/n,around=Math.cos(a),u=Math.sin(a)
   const pleat=Math.cos(d*108+around*4+2*Math.sin(a*3+d*19))+.41*Math.sin(d*239+u*8)
   let r=base+pleat*(d>.225&&d<.399?.005:.0035)
   let c=i===7||i===23?pad:j%9?web:hem
   if(d>.54){
    r=.048+.003*pleat
    if(d>.568)r=.0418+Math.cos(22*a)*.001
    if(d>.6)r=.043
    if(d>.65)r=.041*(1-k((d-.65)/.026))
    c=d>.6?pad:d>.568?hem:web
   }
   const shade=d>.568?.92:Math.min(1.32,.88+pleat*.22)
   skin.dot(around*r,u*r*.88,d+.0045*Math.sin(a*2+d*9),i/n,d*2,c,joint,shade)
  }
  if(j)skin.link(n)
 }
 const m=skin.finish(cloth,bones)
 const cuff=new T.Group()
 // Cord welt, ribbing, hook-and-loop closure, keeper and watch.
 for(const [z,r,h,mat] of [[-.095,.053,.014,dark],[-.079,.049,.008,metal],[-.051,.045,.008,dark],[-.019,.045,.025,dark],[-.003,.044,.006,rubberBand]] as const){
  const cord=tube(cuff,mat,0,0,z,r,h,r,28)
  cord.scale.z=.89
 }
 for(let j=0;j<29;j++){
  const a=Math.PI*2*j/29
  shape(cuff,rubberBand,.043*Math.cos(a),.038*Math.sin(a),-.064,.002,.003,.022,.0008).rotation.z=a
 }
 if(s<0){
  const casework=new T.Group()
  casework.position.set(-.023,.031,-.033)
  casework.rotation.set(-Math.PI/2,0,.56,'ZXY')
  // Raised dial sits on the radial side of the forearm.
  for(const [z,r,d,mat] of [[0,.029,.012,dark],[.006,.026,.005,bronze],[.009,.022,.003,metal],[.011,.021,.001,dial]] as const){
   tube(casework,mat,0,0,z,r,d,r,28)
  }
  for(let j=0;j<12;j++){
   const a=j*Math.PI/6
   shape(casework,bronze,.018*Math.cos(a),.018*Math.sin(a),.012,j%3?.0028:.004,.0015,.001,0).rotation.z=a
  }
  shape(casework,threadMat,.005,.002,.013,.019,.001,.001,0).rotation.z=.38
  shape(casework,threadMat,-.002,.003,.013,.012,.002,.001,0).rotation.z=-.97
  casework.updateMatrix()
  for(const part of casework.children.slice()){part.applyMatrix4(casework.matrix);cuff.add(part)}
 }
 batch(cuff)
 bones[2].add(cuff)
 return {m,bones}
}
const rubberBand=new T.MeshStandardMaterial({color:0x303239,roughness:.88})
const dial=new T.MeshStandardMaterial({color:0x0a272a,roughness:.33,metalness:.32})
const threadMat=new T.MeshStandardMaterial({color:0xd1d79d,roughness:.48})
export function arm(side:number){
 return {side,...hand(side),...sleeve(side),wrist:point(),elbow:point(),shoulder:point(),reach:0,bend:0}
}
export type Arm=ReturnType<typeof arm>

const q=()=>new T.Quaternion()
// Bring a neutral finger (points down local -Z) onto the next phalanx.
function orient(b:T.Bone,prev:T.Quaternion,dir:T.Vector3){
 const goal=q().setFromUnitVectors(forward,dir.normalize())
 b.quaternion.copy(prev).invert().multiply(goal)
 prev.copy(goal)
}
export function grasp(arm:Arm,open:number,rifle:number,pull:number,bracing:number){
 const {side:s,knuckles:b}=arm
 // Preserve clearance around the front of the grip. The index finger
 // has a shallower hook, so the middle joint stays outside the guard.
 for(let j=0;j<4;j++){
  const i=1+j*3,trigger=j===0&&s>0
  const relaxed=1-k(open),wrap=trigger?.91:1
  const a=(.21+rifle*.055+j*.013)*relaxed+.04*(1-relaxed)
  const draw=trigger?.162*pull:0
  b[i].rotation.set((1.5-j)*(.12*open+.019)-bracing*.07,s*(a+draw),0,'YXZ')
  b[i+1].rotation.set(0,s*((1.38+j*.009)*relaxed*wrap+.16*open+draw*.8),0)
  b[i+2].rotation.set(0,s*((.27+.047*j)*relaxed*wrap+.26*open-draw*.5),0)
 }
 const thumb=q()
 for(const [i,base,support,free] of [
  [13,point(-s,.46,-.04),point(-s*.86,.75,.14),point(.32*s,.91,-.37)],
  [14,point(-s*.86,.28,-.42),point(-s*.33,1,-.17),point(.34*s,1,-.64)],
  [15,point(-s*.14,-.1,-1),point(-s*.15,1,-.17),point(.1*s,.89,-.78)]
 ] as const)orient(b[i],thumb,base.lerp(support,rifle).lerp(free,open))
}
// The two live bones use the same reference for twist, then pass part
// of the pronation into the lower sleeve. The arm mesh remains in view
// coordinates and the rest transforms are simple Z translations.
function basis(axis:T.Vector3,hint:T.Vector3){
 const z=axis.clone().normalize(),x=point().crossVectors(hint,z).normalize(),y=point().crossVectors(z,x)
 return q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
}
export function solveArm(arm:Arm,low:number,cycle:number,tuck:number){
 const {palm,side:s,bones,wrist,elbow,shoulder}=arm
 const scale=palm.scale.x
 wrist.copy(arm.wristPin).multiplyScalar(scale).applyQuaternion(palm.quaternion).add(palm.position)
 shoulder.set(.196*s,-.207-.059*low,.035)
 // With the stock shouldered the right elbow drops behind the camera.
 // A palm is tilted up relative to the wrist by the metacarpal arc.
 const forwardPalm=point(0,.016,-.085).normalize().applyQuaternion(palm.quaternion)
 const close=smooth(k((wrist.z+.46)/.32))
 shoulder.z+=.165*close
 shoulder.x-=s*.044*close
 const direct=wrist.clone().sub(shoulder),len=direct.length()
 direct.normalize()
 // Let the scapula move forward at full extension. The hand remains
 // locked to the grip. Keep the elbow away from the optical axis.
 const a=.335,b=.314
 shoulder.addScaledVector(direct,Math.max(len-(a+b-.018),0))
 if(len<.165)shoulder.addScaledVector(direct,len-.165)
 const reach=shoulder.distanceTo(wrist)
 const pole=point(s*(.65+tuck*.16),-1,.085+cycle*.22)
 pole.addScaledVector(direct,-pole.dot(direct)).normalize()
 const axial=(reach**2+a*a-b*b)/(2*reach)
 const outside=Math.sqrt(Math.max(.00015,a*a-axial*axial))
 // Bias the elbow pole towards the back of the hand when wrist
 // extension passes 55 degrees. Limit roll during the correction.
 const rest=point().addScaledVector(direct,reach-axial).addScaledVector(pole,-outside)
 const limit=smooth(k((rest.angleTo(forwardPalm)-.96)/.61))
 const alternative=direct.clone().multiplyScalar(forwardPalm.dot(direct)).sub(forwardPalm)
 const tilt=k(alternative.length()/.36)*limit
 const angle=Math.atan2(point().crossVectors(pole,alternative).dot(direct),pole.dot(alternative))
 pole.applyAxisAngle(direct,1.08*Math.sin(angle)*tilt)
 elbow.copy(shoulder).addScaledVector(direct,axial).addScaledVector(pole,outside)
 const upper=elbow.clone().sub(shoulder),lower=wrist.clone().sub(elbow)
 const twist=point().crossVectors(direct,pole).normalize().multiplyScalar(s)
 const hint=point().crossVectors(twist,lower).normalize().negate()
 const axis0=basis(upper,point().crossVectors(twist,upper).normalize().negate())
 const axis1=basis(lower,hint)
 const dorsal=point(s,0,0).applyQuaternion(palm.quaternion)
 const palmUp=dorsal.addScaledVector(lower,-dorsal.dot(lower)/lower.lengthSq())
 const amount=k(palmUp.length()*1.4)
 const spin=Math.atan2(point().crossVectors(hint,palmUp).dot(lower.clone().normalize()),hint.dot(palmUp))
 const turn=.78*Math.sin(spin)*amount
 const fore=axis1.clone().multiply(q().setFromAxisAngle(point(0,0,1),.28*turn))
 bones[0].position.copy(shoulder);bones[0].quaternion.copy(axis0)
 bones[0].scale.set(1,1,upper.length()/a)
 bones[1].position.copy(elbow);bones[1].quaternion.copy(fore)
 bones[1].scale.set(1,1,lower.length()/b)
 bones[2].position.copy(wrist);bones[2].quaternion.copy(axis1).multiply(q().setFromAxisAngle(point(0,0,1),turn))
 bones[2].scale.set(scale,scale,lower.length()/b)
 arm.reach=reach
 arm.bend=lower.angleTo(forwardPalm)
}
