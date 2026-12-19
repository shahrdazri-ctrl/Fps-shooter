import {carrier,glove} from './loadout.ts'
import {headgear} from './headgear.ts'
import {uniform} from './uniform.ts'
import {upper} from '../sim/posture.ts'
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {type Player} from '../sim/controller.ts'
import {carriage,gait,knee} from '../sim/gait.ts'
import {clamp,support} from '../physics/world.ts'

// In this local frame +Z is forwards. One skinned draw per character.
// The bones contain posed transforms from the local coordinates of each piece.
// Both teams share topology. Colors live in the mesh so equipment needs no extra draw.
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const right=v(1,0,0)
const [back,head,rifle,magazine,leg,arm]=[0,1,2,3,4,10]
const template:T.BufferGeometry[]=[]
const slide=16
const shadowMat=new T.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:'varying vec2 tc;void main(){tc=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 tc; void main(){float a=1.-smoothstep(.04,.51,distance(tc,vec2(.5)));gl_FragColor=vec4(.069,.041,.025,a*a*.52);}'})
const disk=new T.PlaneGeometry(1.45,1.22)
disk.rotateX(-Math.PI/2)
function kit(team:number,slot:number,far=false){
 const key=team*3+slot+(far?6:0)
 if(template[key])return template[key]
 const all:T.BufferGeometry[]=[]
 const suit=team?0x494038:0x354857,strap=team?0x392e2a:0x212833,web=team?0x90775a:0x527177
 const pants=team?0x958068:0x4b6577
 const black=0x26282b,dark=0x15181f,steel=0x50565b,accent=team?0xff7030:0x43eee7
 function add(bone:number,g:T.BufferGeometry,col:number,x:number,y:number,z:number,kind=-1){
  // X and Z radii are physical. Local Y on the two-link limbs runs
  // along the bone and is scaled to match the current joint distance.
  if(kind<0)kind=col===pants?2:col===suit?4:col===steel||bone===rifle||bone===slide?1:0
  g.translate(x,y,z)
  const n=g.attributes.position.count,c=new T.Color(col)
  const rgb=[],indices=[],weights=[],fabric=[]
  for(let i=0;i<n;i++){
   const pos=g.attributes.position,uv=g.attributes.uv
   const t=pos.getY(i)
   const fold=col===suit?.1*Math.sin(t*46+pos.getX(i)*29+pos.getZ(i)*19):0
   const a=.87+.18*Math.abs(Math.sin(i*12.31+bone))+.096*g.attributes.normal.getY(i)+fold
   uv.setXY(i,uv.getX(i)*(kind===3?1:kind===2?.89:1.3),uv.getY(i))
   fabric.push(kind===2?1:kind===4?.446:0,kind===1?.399:kind===3?.128:kind===2?.887:.779,kind===3?1:kind===1?.416:0)
   rgb.push(a*c.r,a*c.g,a*c.b)
   indices.push(bone,0,0,0);weights.push(1,0,0,0)
  }
  g.setAttribute('fabric',new T.Float32BufferAttribute(fabric,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  all.push(g)
 }
 function box(b:number,c:number,x:number,y:number,z:number,w:number,h:number,d:number,rz=0){
  if(far&&c!==accent&&Math.max(w,h,d)<.1)return
  add(b,new T.BoxGeometry(w,h,d).rotateZ(rz),c,x,y,z)
 }
 function oval(b:number,c:number,x:number,y:number,z:number,w:number,h:number,d:number,n=8){
  add(b,new T.SphereGeometry(1,far?6:n,far?4:6).scale(w,h,d),c,x,y,z)
 }
 function barrel(b:number,c:number,y:number,z:number,r:number,d:number,x=0){
  add(b,new T.CylinderGeometry(r,r,d,far?6:10).rotateX(Math.PI/2),c,x,y,z)
 }
 // Tapered, articulated sections with a little compression at the hems.
 function tube(b:number,c:number,y:number,r0:number,r1:number,h:number,z=1,n=9){
  if(far){
   add(b,new T.CylinderGeometry(r1,r0,h,7,2).scale(1,1,z),c,0,y,0)
   return
  }
  const g=new T.CylinderGeometry(r1,r0,h,n,6)
  const a=g.attributes.position
  for(let i=0;i<7*(n+1);i++){
   const row=Math.floor(i/(n+1)),t=i%(n+1)
   const k=[.94,1.06,.98,1.03,1.02,1.07,.94][row]
   if(row>0&&row<6)a.setY(i,a.getY(i)+.046*h*Math.sin(t*Math.PI*2/n+.87*row))
   a.setXYZ(i,a.getX(i)*k,a.getY(i),a.getZ(i)*k*z)
  }
  g.computeVertexNormals()
  add(b,g,c,0,y,0)
 }
 // Carrier, belt, soft armor, pack and webbing.
 tube(back,suit,.237,.195,.242,.529,.71,12)
 tube(back,strap,.318,.214,.243,.329,.766,12)
 tube(back,black,.049,.204,.19,.084,.804)
 oval(back,suit,0,-.015,0,.207,.117,.156)
 if(far){
 oval(back,strap,0,.29,-.144,.191,.231,.097)
 box(back,web,0,.271,-.218,.251,.264,.07)
 box(back,accent,0,.349,-.255,.195,.041,.01)
 for(let j=0;j<3;j++)box(back,strap,0,.184+.046*j,-.255,.216,.024,.017)
 oval(back,black,0,.476,-.105,.232,.098,.134,12)
 oval(back,suit,0,.49,-.111,.221,.11,.121,12)
 tube(back,strap,.495,.162,.149,.094,1.17,12)
 box(back,black,.142,.32,-.225,.071,.145,.084)
 box(back,black,.161,.477,-.237,.012,.179,.013)
 box(back,steel,.136,.346,-.27,.041,.047,.009)
 box(back,black,0,.303,.157,.31,.224,.049)
 box(back,accent,0,.363,.185,.188,.029,.015)
 for(let i=-1;i<=1;i++){
  box(back,web,i*.098,.177,.171,.087,.171,.069)
  box(back,strap,i*.098,.222,.206,.084,.052,.018)
 }
 for(const side of [-1,1]){
  box(back,steel,side*.121,.297,-.264,.041,.045,.016)
  box(back,black,side*.121,.297,-.276,.022,.023,.008)
  box(back,strap,side*.113,.159,.205,.016,.069,.015)
  box(back,web,side*.148,.384,.115,.055,.272,.052,side*-.16)
  oval(back,strap,side*.165,.5,0,.082,.048,.146)
  box(back,black,side*.204,.087,-.012,.073,.139,.097)
  box(back,black,side*.119,.279,-.253,.023,.274,.021)
 }
 }else{
  carrier(add,team,web,strap,accent)
  oval(back,strap,0,.466,-.097,.201,.078,.121,12)
  for(let i=0;i<3;i++)tube(back,i%2?strap:suit,.463+i*.032,.137-i*.006,.134-i*.007,.046,1.071,14)
 }
 tube(back,black,.525,.094,.085,.172,1)
 const lens=team?0xb8581f:0x356e86
 headgear(add,team,far,strap,web,accent)
 for(let i=0;i<2;i++){
  const l=leg+i*3,a=arm+i*3,s=i?1:-1
  tube(l,pants,.473,.124,.101,1.09,.96)
  oval(l+1,strap,0,.025,0,.098,.24,.101)
  box(l,web,-s*.107,.51,.004,.064,.298,.132)
  box(l,strap,-s*.138,.427,.004,.017,.089,.145)
  box(l,strap,-s*.088,.517,.004,.074,.35,.156)
  box(l,black,-s*.103,.43,.004,.059,.062,.154)
  tube(l+1,pants,.46,.086,.062,.99,.97)
  tube(l+1,strap,.32,.091,.091,.094,1)
  tube(l+1,black,.821,.079,.077,.328,1)
  oval(l+1,web,0,.045,.072,.085,.248,.052)
  oval(l+1,strap,0,.038,.101,.073,.19,.031)
  box(l+1,black,0,.038,.131,.082,.048,.008)
  oval(l+2,black,0,.02,.045,.092,.104,.169)
  box(l+2,dark,0,-.049,.051,.17,.055,.267)
  for(let j=0;j<3;j++)box(l+2,strap,0,.076,.072+j*.026,.119,.021,.012)
  tube(a,suit,.47,.108,.08,1.067)
  oval(a+1,strap,0,.032,0,.08,.24,.087)
  oval(a,strap,0,.116,0,.099,.281,.1)
  tube(a,black,.381,.108,.103,.245,1)
  tube(a,accent,.381,.11,.105,.192,1)
  box(a,accent,-s*.098,.12,.006,.018,.161,.075)
  box(a,black,-s*.108,.12,.006,.011,.056,.048)
  tube(a+1,suit,.48,.077,.042,.999)
  tube(a+1,black,.802,.061,.057,.163)
  oval(a+1,black,0,.041,-.041,.073,.239,.067)
  if(far)oval(a+2,strap,0,0,0,.056,.064,.077)
  else{
   glove(add,a+2,s,strap)
   tube(a+1,strap,.906,.061,.057,.124)
   box(a+1,steel,s*.053,.921,.003,.02,.096,.029)
   box(a,web,s*.102,.161,.008,.025,.171,.099)
   for(let j=0;j<3;j++)box(a,black,s*.121,.138+j*.046,.009,.013,.019,.075)
   for(const k of [-1,1]){
    box(l+1,black,k*.039,.055,.129,.021,.077,.008)
    box(l+2,web,k*.077,.054,.07,.016,.024,.116)
   }
   for(let j=0;j<6;j++)box(l+2,dark,0,-.077,-.059+j*.044,.169,.012,.026)
  }
 }
 const pistol=slot===2,scope=slot===1
 if(pistol){
  box(rifle,black,0,-.018,.058,.05,.039,.173)
  box(rifle,strap,0,-.077,-.007,.061,.117,.078)
  barrel(rifle,black,.017,.089,.013,.144)
  box(slide,steel,0,.016,.053,.046,.047,.195)
  box(slide,black,0,.048,-.028,.043,.017,.015)
  box(slide,accent,0,.048,.139,.006,.011,.011)
  for(let i=0;i<5;i++)box(slide,black,0,.014,-.033+.011*i,.05,.041,.005)
 }else{
  box(rifle,black,0,0,.09,.069,.09,.352)
  box(rifle,strap,0,-.015,-.157,.064,.072,.228)
  box(rifle,black,0,-.018,-.268,.077,.141,.056)
  barrel(rifle,black,.002,.308,.043,.213)
  barrel(rifle,steel,.001,.466,.018,.178)
  barrel(rifle,black,.001,.501,.026,.105)
  barrel(rifle,dark,.001,.551,.013,.009)
  box(rifle,black,0,.041,.237,.049,.029,.312)
  box(rifle,black,0,-.074,-.009,.044,.124,.067)
  for(let i=0;i<9;i++)box(rifle,steel,0,.057,.132+.031*i,.052,.01,.015)
  for(const s of [-1,1])for(let j=0;j<5;j++)box(rifle,strap,s*.041,0,.247+.033*j,.01,.041,.021)
  if(scope){
   box(rifle,web,0,-.043,.236,.061,.053,.339)
   barrel(rifle,black,.111,.048,.041,.347)
   for(const z of [-.056,.153]){
    barrel(rifle,strap,.111,z,.049,.024)
    box(rifle,black,0,.06,z,.056,.067,.027)
   }
   barrel(rifle,black,.111,.234,.063,.097)
   barrel(rifle,lens,.111,.281,.051,.003)
   barrel(rifle,black,.111,-.104,.052,.091)
   barrel(slide,steel,.009,0,.026,.124)
   box(slide,black,-.054,0,0,.109,.019,.018)
   oval(slide,black,-.105,0,0,.019,.019,.024)
  }else{
   box(rifle,black,0,.089,.039,.058,.065,.077)
   box(rifle,lens,0,.089,.079,.041,.044,.006)
   box(slide,steel,-.04,.009,.07,.015,.032,.075)
  }
 }
 box(magazine,strap,0,0,0,.053,.161,.071)
 box(magazine,black,0,-.078,0,.061,.023,.079)
 for(const s of [-1,1])box(magazine,black,s*.026,0,0,.006,.122,.028)
 const g=mergeGeometries(all)
 for(const source of all)source.dispose()
 template[key]=g
 return g
}
const frame=new T.Matrix4(),binormal=v(),fore=v(),axis=v(),joint=v(),foot=v(),hip=v()
function link(b:T.Bone,start:T.Vector3,end:T.Vector3){
 axis.subVectors(end,start)
 b.position.copy(start)
 b.scale.y=axis.length()
 // Orient pads along the shin even when a knee extends past vertical.
 axis.normalize()
 binormal.set(-1,0,0)
 if(Math.abs(axis.x)>.99)binormal.set(0,axis.x>0?-1:1,0)
 fore.crossVectors(binormal,axis).normalize()
 binormal.crossVectors(axis,fore)
 b.quaternion.setFromRotationMatrix(frame.makeBasis(binormal,axis,fore))
}
export class Actor{
 root=new T.Group()
 shadow=new T.Mesh(disk,shadowMat)
 bones=Array.from({length:17},()=>new T.Bone())
 coarse=false
 skin:T.SkinnedMesh
 team:number
 constructor(team:number){
  this.team=team
  this.skin=new T.SkinnedMesh(kit(team,0),uniform())
  this.skin.add(...this.bones)
  this.skin.bind(new T.Skeleton(this.bones))
  this.skin.frustumCulled=false
  this.root.add(this.skin)
 }
 update(p:Player,far=false){
  const {bones:b}=this,body=b[back],face=b[head],weapon=b[rifle],mag=b[magazine]
  const g=kit(this.team,p.slot,far)
  if(this.skin.geometry!==g)this.skin.geometry=g
  const m=carriage(p)
  const {low,cy,sy,step}=m,sup=p.ground
  this.root.position.set(p.x,p.y,p.z);this.root.rotation.y=Math.PI-p.bodyYaw
  this.shadow.visible=sup
  const north=support(p.x,p.z-.1,p.y+.15,.02),south=support(p.x,p.z+.1,p.y+.15,.02)
  const slope=clamp((north-south)*5,-.22,.22)
  this.shadow.position.set(p.x,p.y+.02,p.z)
  this.shadow.quaternion.setFromAxisAngle(right,Math.atan(slope))
  this.shadow.scale.z=1+low
  const pose=upper(p,m)
  for(const [bone,frame] of [[body,pose.body],[face,pose.face],[weapon,pose.weapon],[mag,pose.mag],[b[slide],pose.motor]] as const){
   bone.position.copy(frame.position);bone.quaternion.copy(frame.quaternion);bone.scale.copy(frame.scale)
  }
  for(let i=0;i<2;i++){
   const s=i?1:-1,l=leg+i*3,a=arm+i*3
   const boot=gait(p,m,i)
   hip.copy(body.position);hip.x+=s*.11
   foot.set(boot.x,boot.y,boot.z)
   // Low shoulders and folded knees keep both legs above the deck.
   const k=knee(m,boot)
   joint.set(k.x,k.y,k.z)
   link(b[l],hip,joint)
   link(b[l+1],joint,foot)
   b[l+2].position.copy(foot)
   b[l+2].rotation.set(Math.atan(slope)*-cy-.325*low+.66*boot.heel*m.dz,s*.147+.21*m.dx*step,Math.atan(slope)*sy-.23*boot.heel*m.dx)
   const {shoulder,elbow,hand}=pose.arms[i]
   link(b[a],shoulder,elbow);link(b[a+1],elbow,hand)
   b[a+2].position.copy(hand)
   b[a+2].quaternion.copy(weapon.quaternion)
  }
 }
}
