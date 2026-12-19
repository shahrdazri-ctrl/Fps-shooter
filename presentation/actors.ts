import {action} from '../sim/handling.ts'
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {smooth,plant,delta,type Player} from '../sim/controller.ts'
import {carriage,gait,knee} from '../sim/gait.ts'
import {reaction} from '../sim/recoil.ts'
import {clamp,support} from '../physics/world.ts'

// In this local frame +Z is forwards. One skinned draw per character.
// The bones contain posed transforms from the local coordinates of each piece.
// Both teams share topology. Colors live in the mesh so equipment needs no extra draw.
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const up=v(0,1,0),right=v(1,0,0)
const [back,head,rifle,magazine,leg,arm]=[0,1,2,3,4,10]
const template:T.BufferGeometry[]=[]
const slide=16
// Micro-weave in linear space. UVs live on posed pieces, so seams and
// coarse bands follow the bones without world-space swimming.
function weave(){
 const pixels=new Uint8Array(128*128*4)
 let seed=765
 for(let v=0;v<128;v++)for(let u=0;u<128;u++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const fold=Math.sin((2*v+Math.sin(u*.19635)*2)*Math.PI/16)
  const thread=(v%12===0||u%12===0?18:0)+((u+v)%2)*12
  const a=Math.min(255,237+fold*11+(seed/4294967296-.5)*56-thread)
  pixels.set([a,a,a,255],4*(128*v+u))
 }
 const tex=new T.DataTexture(pixels,128,128)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}
const cloth=new T.MeshStandardMaterial({map:weave(),vertexColors:true,roughness:.76})
const shadowMat=new T.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:'varying vec2 tc;void main(){tc=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 tc; void main(){float a=1.-smoothstep(.04,.51,distance(tc,vec2(.5)));gl_FragColor=vec4(.069,.041,.025,a*a*.52);}'})
const disk=new T.PlaneGeometry(1.45,1.22)
disk.rotateX(-Math.PI/2)
function kit(team:number,slot:number){
 const key=team*3+slot
 if(template[key])return template[key]
 const all:T.BufferGeometry[]=[]
 const suit=team?0x776954:0x465966,strap=team?0x463930:0x27303b,web=team?0x998564:0x5a6d6c
 const black=0x26282b,dark=0x15181f,steel=0x50565b,accent=team?0xff7030:0x43eee7
 function add(bone:number,g:T.BufferGeometry,col:number,x:number,y:number,z:number){
  g.translate(x,y,z)
  const n=g.attributes.position.count,c=new T.Color(col)
  const rgb=[],indices=[],weights=[]
  for(let i=0;i<n;i++){
   const pos=g.attributes.position,uv=g.attributes.uv
   const t=pos.getY(i)
   const fold=col===suit?.1*Math.sin(t*46+pos.getX(i)*29+pos.getZ(i)*19):0
   const a=.87+.18*Math.abs(Math.sin(i*12.31+bone))+.096*g.attributes.normal.getY(i)+fold
   uv.setXY(i,uv.getX(i)*1.3,uv.getY(i))
   rgb.push(a*c.r,a*c.g,a*c.b)
   indices.push(bone,0,0,0);weights.push(1,0,0,0)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  all.push(g)
 }
 function box(b:number,c:number,x:number,y:number,z:number,w:number,h:number,d:number,rz=0){
  add(b,new T.BoxGeometry(w,h,d).rotateZ(rz),c,x,y,z)
 }
 function oval(b:number,c:number,x:number,y:number,z:number,w:number,h:number,d:number,n=8){
  add(b,new T.SphereGeometry(1,n,6).scale(w,h,d),c,x,y,z)
 }
 function barrel(b:number,c:number,y:number,z:number,r:number,d:number,x=0){
  add(b,new T.CylinderGeometry(r,r,d,10).rotateX(Math.PI/2),c,x,y,z)
 }
 // Tapered, articulated sections with a little compression at the hems.
 function tube(b:number,c:number,y:number,r0:number,r1:number,h:number,z=1,n=9){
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
 tube(back,black,.523,.104,.096,.135,1)
 const mask=team?0xc6ad83:0x4a6474
 const lens=team?0xb8581f:0x356e86
 oval(head,black,0,0,.007,.123,.167,.136,14)
 oval(head,mask,0,-.032,.04,.12,.132,.124,14)
 oval(head,strap,0,.079,-.014,.145,.113,.161,14)
 tube(head,web,.068,.146,.137,.046,1.13,14)
 tube(head,black,.048,.15,.145,.021,1.15,14)
 box(head,strap,0,.05,.122,.213,.018,.101)
 box(head,black,0,.094,.144,.064,.085,.024)
 box(head,web,0,.095,.16,.041,.059,.013)
 box(head,black,0,.083,.17,.033,.019,.013)
 oval(head,dark,0,.002,.123,.132,.059,.062,14)
 oval(head,lens,0,.009,.13,.127,.05,.064,18)
 oval(head,mask,0,-.074,.129,.083,.071,.056)
 oval(head,mask,0,-.043,.154,.037,.039,.037)
 for(const s of [-1,1]){
  box(head,team?0xedc07c:0x86bdcb,s*.048,.027,.184,.063,.005,.005)
  oval(head,black,s*.125,-.012,-.014,.041,.081,.066)
  oval(head,web,s*.146,-.012,-.018,.026,.064,.054)
  box(head,strap,s*.16,.027,-.044,.013,.113,.017,.139*s)
  box(head,steel,s*.165,.044,.017,.013,.076,.016,.171*s)
  box(head,strap,s*.097,-.07,.061,.02,.123,.022,-s*.268)
  barrel(head,strap,-.087,.156,.039,.04,s*.059)
  barrel(head,black,-.087,.177,.03,.008,s*.059)
  for(let i=-1;i<=1;i++)box(head,web,s*.059,-.087+i*.012,.182,.044,.004,.005)
 }
 for(let i=0;i<2;i++){
  const l=leg+i*3,a=arm+i*3,s=i?1:-1
  tube(l,suit,.473,.124,.101,1.09,.96)
  oval(l+1,strap,0,.025,0,.098,.24,.101)
  box(l,web,-s*.107,.51,.004,.064,.298,.132)
  box(l,strap,-s*.138,.427,.004,.017,.089,.145)
  box(l,strap,-s*.088,.517,.004,.074,.35,.156)
  box(l,black,-s*.103,.43,.004,.059,.062,.154)
  tube(l+1,suit,.46,.086,.062,.99,.97)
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
  oval(a+2,strap,0,0,0,.056,.064,.087)
  for(let j=0;j<4;j++)box(a+2,black,s*.029,.023,.042-j*.024,.051,.054,.021)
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
const frame=new T.Matrix4(),binormal=v(),fore=v(),target=v(),bend=v(),axis=v(),perp=v(),joint=v(),a0=v(),a1=v(),foot=v(),hip=v()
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
// Symmetric two-link inverse kinematics. Preserve elbow and knee bend with a pole.
function solve(bones:T.Bone[],index:number,from:T.Vector3,to:T.Vector3,pole:T.Vector3,len:number){
 axis.subVectors(to,from)
 const d=axis.length();axis.normalize()
 perp.copy(pole).addScaledVector(axis,-pole.dot(axis)).normalize()
 joint.lerpVectors(from,to,.5).addScaledVector(perp,Math.sqrt(Math.max(.0004,len*len-d*d*.25)))
 link(bones[index],from,joint)
 link(bones[index+1],joint,to)
 bones[index+2].position.copy(to)
}
export class Actor{
 root=new T.Group()
 shadow=new T.Mesh(disk,shadowMat)
 bones=Array.from({length:17},()=>new T.Bone())
 skin:T.SkinnedMesh
 team:number
 constructor(team:number){
  this.team=team
  this.skin=new T.SkinnedMesh(kit(team,0),cloth)
  this.skin.add(...this.bones)
  this.skin.bind(new T.Skeleton(this.bones))
  this.skin.frustumCulled=false
  this.root.add(this.skin)
 }
 update(p:Player){
  const {bones:b}=this,body=b[back],face=b[head],weapon=b[rifle],mag=b[magazine]
  const g=kit(this.team,p.slot)
  if(this.skin.geometry!==g)this.skin.geometry=g
  const m=carriage(p)
  const {down,low,cy,sy,step,unfold,rise,h,sway,side,front,flinch}=m
  const twist=delta(p.yaw,p.bodyYaw)
  const roll=p.rollOver*low*Math.PI,sup=p.ground
  this.root.position.set(p.x,p.y,p.z);this.root.rotation.y=Math.PI-p.bodyYaw
  this.shadow.visible=sup
  const north=support(p.x,p.z-.1,p.y+.15,.02),south=support(p.x,p.z+.1,p.y+.15,.02)
  const slope=clamp((north-south)*5,-.22,.22)
  this.shadow.position.set(p.x,p.y+.02,p.z)
  this.shadow.quaternion.setFromAxisAngle(right,Math.atan(slope))
  this.shadow.scale.z=1+low
  body.position.set(sway,h,m.hipZ)
  const turn=twist*(.68-.62*low)+step*(.092*Math.sin(p.stride)-m.dx*.16)
  const lean=step*m.dz*(.081+.084*p.rush)
  body.rotation.set(low*(.94+.37*unfold)+(1-low)*(.085+lean-.13*p.pitch+.49*rise)-front*.201,
   turn,-.158*side-.127*step*m.dx+Math.sin(p.stride)*.039*step,'YXZ')
  body.rotateY(roll)
  face.position.set(m.headX,m.headY,m.headZ)
  face.rotation.set(-p.pitch*.69+down*1.2-.118*front,twist+side*.088,down*.65+Math.sin(roll)*.43-.17*side,'YXZ')
  const {roll:drop,reach,away,draw,putAway,mech,turn:lever}=action(p)
  const {pull,rise:climb,roll:bank}=reaction(p)
  const pistol=p.slot===2,scope=p.slot===1
  const aim=smooth(p.ads),carry=p.rush*(1-aim)*(1-drop)
  const free=(1-low)*(1-drop)*(1-putAway)*(1-flinch)
  const swing=step*Math.cos(p.stride)*free*(1-aim)
  // Pivot the stock at the shoulder. The long eye line drops into the
  // comb on aim. Recoil, bolt and magazine share first-person markers.
  weapon.rotation.set(-p.pitch-p.kick-climb-.36*drop-.79*carry+.82*putAway+.069*(1-aim)+.102*flinch,
   twist-p.sway-.42*carry+.042*swing,-.55*drop+.26*Math.sin(roll)-rise*.74+bank-.19*carry,'YXZ')
  const butt=pistol?.422-.075*aim:.316-.115*aim
  weapon.position.set(-.132+.065*aim-.022*swing,-.242+.103*aim+low*.105+.042*drop-.43*rise-.19*putAway-.05*carry,.041)
  weapon.position.applyAxisAngle(up,twist)
  weapon.position.add(target.set(0,0,butt-pull).applyQuaternion(weapon.quaternion))
  weapon.position.x+=m.headX
  weapon.position.y+=m.headY+.032*swing
  weapon.position.z+=m.headZ-.045
  weapon.scale.z=pistol?1:scope?1.29:1
  const motor=b[slide]
  motor.quaternion.copy(weapon.quaternion)
  motor.position.set(0,scope?.038:0,scope?.043-.097*mech:-(pistol?.036:.055)*Math.max(mech,p.age<.09?Math.sin(Math.PI*p.age/.09):0))
  motor.position.applyQuaternion(weapon.quaternion).add(weapon.position)
  if(scope)motor.rotateZ(-.65*lever)
  mag.scale.setScalar(pistol?.78:scope?.86:1)
  mag.quaternion.copy(weapon.quaternion)
  mag.position.set(.104*away,-.127-.235*away,(pistol?0:.136)*weapon.scale.z).applyQuaternion(weapon.quaternion).add(weapon.position)
  if(down){
   weapon.position.y+=(.135-weapon.position.y)*down
   motor.position.y+=(.144-motor.position.y)*down
   mag.position.y+=(.095-mag.position.y)*down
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
   a0.set(s*.224,.415,0).applyQuaternion(body.quaternion).add(body.position)
   a1.set(s*.036,i?-.048:-.085,i?(pistol?.052:.334*weapon.scale.z):0).applyQuaternion(weapon.quaternion).add(weapon.position)
   if(i)a1.lerp(target.copy(mag.position).addScaledVector(right,.052),reach)
   if(i===Number(pistol)&&draw>0){
    target.set(scope?-.105*Math.cos(lever*.65):-.078,.038+(scope?.105*Math.sin(lever*.65):0),.043-mech*.097).applyQuaternion(weapon.quaternion).add(weapon.position)
    a1.lerp(target,draw)
   }
   if(i&&p.mantle){
    const contact=plant(p.mantle),x=contact.x-p.x,z=contact.z-p.z
    a1.lerp(target.set(-cy*x-sy*z,contact.y-p.y,sy*x-cy*z),contact.weight)
   }
   solve(b,a,a0,a1,bend.set(s*.75,-.96,-.15),.325)
   b[a+2].quaternion.copy(weapon.quaternion)
  }
 }
}
