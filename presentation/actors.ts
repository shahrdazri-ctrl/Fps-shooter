import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {smooth,plant,delta,type Player} from '../sim/controller.ts'
import {rules,guns,tune} from '../sim/tuning.ts'
import {clamp,support} from '../physics/world.ts'

// In this local frame +Z is forwards. One skinned draw per character.
// The bones contain posed transforms from the local coordinates of each piece.
// Both teams share topology. Colors live in the mesh so equipment needs no extra draw.
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const up=v(0,1,0),right=v(1,0,0)
const [back,head,rifle,magazine,leg,arm]=[0,1,2,3,4,10]
const template:T.BufferGeometry[]=[]
const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.82})
const shadowMat=new T.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:'varying vec2 tc;void main(){tc=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 tc; void main(){float a=1.-smoothstep(.04,.51,distance(tc,vec2(.5)));gl_FragColor=vec4(.069,.041,.025,a*a*.52);}'})
const disk=new T.PlaneGeometry(1.45,1.22)
disk.rotateX(-Math.PI/2)
function kit(team:number){
 if(template[team])return template[team]
 const all:T.BufferGeometry[]=[]
 const suit=team?0x986352:0x496474,strap=team?0x54443b:0x384348,web=0x5a5948
 const black=0x26282b,dark=0x15181f,steel=0x50565b,accent=team?0xff7841:0x4aeeeb
 function add(bone:number,g:T.BufferGeometry,col:number,x:number,y:number,z:number){
  g.translate(x,y,z)
  const n=g.attributes.position.count,c=new T.Color(col)
  const rgb=[],indices=[],weights=[]
  for(let i=0;i<n;i++){
   const a=.85+.15*Math.abs(Math.sin(i*12.31+bone))+.065*g.attributes.normal.getY(i)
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
 // Tapered, articulated sections with a little compression at the hems.
 function tube(b:number,c:number,y:number,r0:number,r1:number,h:number,z=1,n=9){
  const g=new T.CylinderGeometry(r1,r0,h,n,4)
  const a=g.attributes.position
  for(let i=0;i<5*(n+1);i++){
   const k=[.94,1.04,1,1.025,.94][Math.floor(i/(n+1))]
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
 box(back,accent,0,.349,-.255,.195,.028,.01)
 box(back,black,0,.303,.157,.31,.224,.049)
 box(back,accent,0,.363,.185,.188,.029,.015)
 for(let i=-1;i<=1;i++){
  box(back,web,i*.098,.177,.171,.087,.171,.069)
  box(back,strap,i*.098,.222,.206,.084,.052,.018)
 }
 for(const side of [-1,1]){
  box(back,web,side*.148,.384,.115,.055,.272,.052,side*-.16)
  oval(back,strap,side*.165,.5,0,.082,.048,.146)
  box(back,black,side*.204,.087,-.012,.073,.139,.097)
  box(back,black,side*.119,.279,-.253,.023,.274,.021)
 }
 tube(back,black,.523,.104,.096,.135,1)
 oval(head,black,0,0,.019,.118,.152,.128,12)
 oval(head,strap,0,.079,0,.147,.112,.159,12)
 tube(head,web,.074,.147,.139,.061,1.13,12)
 box(head,black,0,.046,.113,.23,.028,.139)
 box(head,dark,0,.001,.117,.221,.077,.068)
 for(const s of [-1,1]){
  oval(head,steel,s*.053,.007,.147,.05,.034,.022)
  box(head,0x99b3b8,s*.053,.019,.168,.062,.007,.007)
  oval(head,strap,s*.118,-.008,0,.028,.065,.055)
  box(head,web,s*.097,-.07,.06,.02,.123,.022,-s*.268)
 }
 oval(head,strap,0,-.083,.112,.075,.057,.043)
 for(let i=0;i<2;i++){
  const l=leg+i*3,a=arm+i*3,s=i?1:-1
  tube(l,suit,.5,.119,.096,1,.96)
  box(l,strap,s*.088,.517,.004,.074,.35,.156)
  box(l,black,s*.103,.43,.004,.059,.062,.154)
  tube(l+1,suit,.46,.086,.062,.99,.97)
  tube(l+1,strap,.32,.091,.091,.094,1)
  tube(l+1,black,.821,.079,.077,.328,1)
  oval(l+1,web,0,.045,.069,.084,.247,.052)
  oval(l+2,black,0,.02,.045,.092,.104,.169)
  box(l+2,dark,0,-.049,.051,.17,.055,.267)
  for(let j=0;j<3;j++)box(l+2,strap,0,.076,.072+j*.026,.119,.021,.012)
  tube(a,suit,.47,.099,.075,1.01)
  oval(a,strap,0,.116,0,.099,.281,.1)
  tube(a,accent,.35,.099,.095,.18,1)
  tube(a+1,suit,.48,.077,.042,.999)
  tube(a+1,black,.802,.061,.057,.163)
  oval(a+1,black,0,.041,-.041,.073,.239,.067)
  oval(a+2,strap,0,0,0,.056,.064,.087)
  for(let j=0;j<4;j++)box(a+2,black,s*.029,.023,.042-j*.024,.051,.054,.021)
 }
 box(rifle,black,0,0,.106,.08,.108,.418)
 box(rifle,strap,0,-.015,-.157,.072,.092,.236)
 box(rifle,black,0,-.018,-.268,.077,.141,.056)
 box(rifle,steel,0,.011,.39,.069,.088,.235)
 box(rifle,dark,0,.014,.566,.036,.037,.239)
 box(rifle,black,0,.089,.039,.052,.062,.086)
 box(rifle,black,0,-.074,-.009,.044,.124,.067)
 for(let i=0;i<6;i++)box(rifle,dark,0,.058,.206+.04*i,.072,.02,.012)
 box(magazine,steel,0,0,0,.06,.184,.076)
 box(magazine,black,0,-.091,0,.065,.023,.079)
 const g=mergeGeometries(all)
 for(const source of all)source.dispose()
 template[team]=g
 return g
}
const target=v(),bend=v(),axis=v(),perp=v(),joint=v(),a0=v(),a1=v(),foot=v(),hip=v()
function link(b:T.Bone,start:T.Vector3,end:T.Vector3){
 axis.subVectors(end,start)
 b.position.copy(start)
 b.scale.y=axis.length()
 b.quaternion.setFromUnitVectors(up,axis.normalize())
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
 bones=Array.from({length:16},()=>new T.Bone())
 skin:T.SkinnedMesh
 constructor(team:number){
  this.skin=new T.SkinnedMesh(kit(team),cloth)
  this.skin.add(...this.bones)
  this.skin.bind(new T.Skeleton(this.bones))
  this.skin.frustumCulled=false
  this.root.add(this.skin)
 }
 update(p:Player){
  const {bones:b}=this,body=b[back],face=b[head],weapon=b[rifle],mag=b[magazine]
  const down=p.hp===0?smooth(clamp((rules.respawn-p.dead)*2.7,0,1)):0
  const low=Math.max(smooth(clamp((1.05-p.eye)/.52,0,1)),down)
  const pace=clamp(Math.hypot(p.vx,p.vz)/3.54,0,1)
  const cy=Math.cos(p.bodyYaw),sy=Math.sin(p.bodyYaw),sup=p.ground
  const step=Math.min(1,pace)*(1-low)*Number(sup)
  const h=(.936-Math.min(.333,(1.62-p.eye)*.62))*(1-low)+.307*low+.015*step*Math.abs(Math.sin(p.stride))-.135*down
  const twist=delta(p.yaw,p.bodyYaw)
  const slide=Number(!!p.slide),rear=down?1.16:slide?.42:p.rear
  const unfold=clamp(rear/tune.legReach,0,1)
  const roll=p.rollOver*low*Math.PI
  const rise=p.mantle?Math.sin(p.mantle.frac*Math.PI):0
  this.root.position.set(p.x,p.y,p.z);this.root.rotation.y=Math.PI-p.bodyYaw
  this.shadow.visible=sup
  const north=support(p.x,p.z-.1,p.y+.15,.02),south=support(p.x,p.z+.1,p.y+.15,.02)
  const slope=clamp((north-south)*5,-.22,.22)
  this.shadow.position.set(p.x,p.y+.02,p.z)
  this.shadow.quaternion.setFromAxisAngle(right,Math.atan(slope))
  this.shadow.scale.z=1+low
  body.position.set(0,h-.129*rise,-low*unfold*.51-.12*slide)
  body.rotation.set(low*(.94+.37*unfold)+(1-low)*(.085+.16*p.rush-.13*p.pitch+.49*rise),twist*(.68-.62*low),p.hurt<.15?.105:Math.sin(p.stride)*.039*step,'YXZ')
  body.rotateY(roll)
  face.position.set(0,p.eye*(1-down)+.182*down,.054+.03*low)
  face.rotation.set(-p.pitch*.69+down*1.2,twist,down*.65+Math.sin(roll)*.43,'YXZ')
  const re=p.reload/(guns[p.slot].reload+(p.empty?.26:0))
  const drop=Math.sin(re*Math.PI)
  const kick=Math.exp(-p.age*24),pistol=p.slot===2
  weapon.position.set(-.121,p.eye-.232+low*.13-p.rush*.096+drop*.029-.39*rise,.313-.054*kick)
  weapon.position.applyAxisAngle(up,twist)
  weapon.position.y+=Math.sin(p.pitch)*.288
  weapon.rotation.set(-p.pitch-kick*.13-.36*drop-.148*p.rush,twist-.69*p.rush,-.55*drop+.26*Math.sin(roll)-rise*.74,'YXZ')
  weapon.scale.z=pistol?.46:p.slot===1?1.19:1
  mag.quaternion.copy(weapon.quaternion)
  const reach=smooth(clamp(p.reload/.25,0,1))*smooth(clamp((guns[p.slot].insert+.38-p.reload)/.38,0,1))
  const away=smooth(clamp((p.reload-.24)/.26,0,1))*smooth(clamp((guns[p.slot].insert-p.reload)/.31,0,1))
  mag.position.set(.108*away,-.127-.235*away,.136*weapon.scale.z).applyQuaternion(weapon.quaternion).add(weapon.position)
  if(down){weapon.position.y=.105;mag.position.y=.095}
  for(let i=0;i<2;i++){
   const s=i?1:-1,l=leg+i*3,a=arm+i*3
   const phase=p.stride+i*Math.PI
   const lead=Math.sin(phase)*step
   const vx=-cy*p.vx-sy*p.vz,vz=sy*p.vx-cy*p.vz
   const k=lead*(.24+p.rush*.145)/Math.max(.01,Math.hypot(vx,vz))
   hip.copy(body.position);hip.x=s*.11
   const toe=clamp(rear-.048,0,1.22)
   foot.set(s*(.148+.016*low)+vx*k,0,vz*k-low*toe+.235*slide+.12*s*rise)
   const y=support(p.x-cy*foot.x+sy*foot.z,p.z-sy*foot.x-cy*foot.z,p.y+.22,.075)
   const lift=sup?Math.max(0,Math.cos(phase))*.14*step:low?.13:.16+.071*s
   foot.y=.082+(sup?clamp(y-p.y,-.335,.22):0)+lift+rise*(.154+.075*s)+low*(1-unfold)*.127
   // Low shoulders and folded knees keep both legs above the deck.
   solve(b,l,hip,foot,bend.set(s*(.146+.31*low),low*(1-.72*unfold),1-low),.458-low*(.025+.122*(1-unfold)))
   b[l+2].rotation.set(Math.atan(slope)*-cy-.325*low,s*.147,0)
   a0.set(s*.224,.415,0).applyQuaternion(body.quaternion).add(body.position)
   a1.set(s*.036,i?-.048:-.085,i?.374*weapon.scale.z:0).applyQuaternion(weapon.quaternion).add(weapon.position)
   if(i)a1.lerp(target.copy(mag.position).addScaledVector(right,.052),reach)
   if(i&&p.mantle){
    const contact=plant(p.mantle),x=contact.x-p.x,z=contact.z-p.z
    a1.lerp(target.set(-cy*x-sy*z,contact.y-p.y,sy*x-cy*z),contact.weight)
   }
   solve(b,a,a0,a1,bend.set(s*.75,-.96,-.15),.325)
   b[a+2].quaternion.copy(weapon.quaternion)
  }
 }
}
