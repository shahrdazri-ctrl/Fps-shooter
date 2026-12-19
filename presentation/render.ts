import {daylightSky} from "./sky.ts"
import {Practicals} from "./practicals.ts"
import {ContactPass} from './contact.ts'
import {detailed} from './reflection.ts'
import {reaction} from '../sim/recoil.ts'
import * as T from 'three'
import {Actor} from './actors.ts'
import {Scenery} from './world.ts'
import {ViewRig} from './rig.ts'
import {game,prefs} from './input.ts'
import {textureCache} from './fabric.ts'
import {Effects} from './effects.ts'
import {irradiance,tracing,directWeight} from './lighting.ts'
import {guns,opticalPhase} from '../sim/tuning.ts'
import {eye,smooth,type Player} from '../sim/controller.ts'
import type {State,Event} from '../sim/match.ts'
import {line} from '../sim/nav.ts'
import {carriage} from '../sim/gait.ts'
import {VISIBLE} from '../map/measurements.ts'
import {clamp,ray} from '../physics/world.ts'
export class Render{
 renderer=new T.WebGLRenderer({canvas:game,antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false})
 scene=new T.Scene()
 camera=new T.PerspectiveCamera(70,1,.027,110)
 world=new Scenery()
 bulbs=new Practicals()
 contact=new ContactPass()
 rig=new ViewRig()
 actors:Actor[]=[]
 private view=new T.Frustum()
 private viewProj=new T.Matrix4()
 private envelope=new T.Sphere(new T.Vector3(),1.817)
 private probe=new T.Color()
 private sunward=new T.Vector3(-.79,.68,.47).normalize()
 private court=new T.Vector3(.96,.444,.81).normalize()
 private east=new T.Vector3(.936,.671,-.043).normalize()
 private illuminate(actor:Actor,p:Player){
  const mat=actor.skin.material
  if(!(mat instanceof T.MeshStandardMaterial||mat instanceof T.MeshLambertMaterial))return
  const {x,z}=p,y=p.y+p.eye*.728
  const c=irradiance(x,y,z,this.probe)
  const dir=Math.abs(x)<4.97&&Math.abs(z)<4.566?this.court:x>16.3&&x<23&&z>-4.59&&z<7.74?this.east:this.sunward
  // Only an open ray or exterior glazing can admit the principal light.
  // Sample the torso at three heights to avoid lighting the entire figure
  // on one visible head pixel.
  let open=0
  for(const delta of [-.21,0,.21]){
   const h=ray({x,y:y+delta*p.eye,z},dir,12,VISIBLE)
   if(!h||h.box.kind==='window')open+=1/3
  }
  mat.color.setRGB(.849+Math.min(.911,c.r*2.38)+open*.548,
   .862+Math.min(1,c.g*2.47)+open*.446,.884+Math.min(1.09,c.b*2.58)+open*.332)
 }
 scope=new T.WebGLRenderTarget(512,512)
 zoom=new T.PerspectiveCamera(25,1,.04,110)
 lens=new T.Scene()
 mid=new T.Vector2(.5,.5)
 plane=new T.OrthographicCamera(-1,1,1,-1,0,2)
 uniform={view:{value:this.scope.texture},center:{value:new T.Vector2(.5,.5)},radius:{value:new T.Vector2(.15,.36)},reticle:{value:new T.Vector2(.5,.5)},opacity:{value:0}}
 forward=new T.Vector3()
 sky=new T.Color(0xe1f1ff)
 ratio=1
 flash=0
 last=0
 width=0;height=0
 fx=new Effects()
 tint=new T.Color()
 fill=new T.HemisphereLight(0xfff3dd,0xbc866b,1.9)
 grenades:T.Mesh[]=[]
 constructor(){
  // Software GL spends several seconds on a full-HD frame here.
  // Only choose the first preset. Always honor a saved quality choice.
  if(!localStorage.getItem('parallax.settings')){
   const gl=this.renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
   const adapter=String(gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER))
   if(/swiftshader|llvmpipe|softpipe|software rasterizer/i.test(adapter))prefs.quality='Low'
  }
  this.scene.background=new T.Color(0xfbe9c9)
  this.scene.fog=new T.FogExp2(0xffe4c5,.022)
  this.scene.add(this.world.scene,this.fill,this.fx.root,this.bulbs,daylightSky())
  const sun=new T.DirectionalLight(0xffefde,1.6)
  sun.position.set(-3,7,4);this.scene.add(sun)
  this.renderer.autoClear=false;this.renderer.info.autoReset=false
  this.lens.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:this.uniform,depthTest:false,depthWrite:false,transparent:true,
   vertexShader:'varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`varying vec2 v;uniform sampler2D view;uniform vec2 center,radius,reticle;uniform float opacity;
   void main(){
   vec2 p=(v-center)/radius;
   float r=length(p);
   if(r>1.)discard;
   vec2 q=(v-reticle)/radius;
   float shadow=.56*smoothstep(.76,1.04,length(p+.38*(q-p)))+.37*smoothstep(.945,1.,r);
   vec3 c=texture2D(view,p*.5+.5).rgb*(1.-min(shadow,.98));
   // The fine central hairs grow into four short, heavier posts.
   float d=min(abs(q.x),abs(q.y)),t=max(abs(q.x),abs(q.y));
   float hair=.0023+.005*smoothstep(.51,.56,t)*(1.-smoothstep(.76,.78,t));
   float aa=max(.0007,fwidth(d)*.48);
   float ink=(1.-smoothstep(hair-aa,hair+aa,d))*smoothstep(.53,.96,opacity);
   c=mix(c,vec3(.002),ink*(1.-.41*step(.8,t)));
   if(length(q)<.007)c=vec3(.68,.036,.004);
   gl_FragColor=vec4(c,opacity);
   #include <colorspace_fragment>
   }`
  })))
  for(let i=0;i<12;i++){
   const actor=new Actor(i%2);this.actors.push(actor);this.scene.add(actor.root,actor.shadow)
   const ball=new T.Mesh(new T.IcosahedronGeometry(.067,1),new T.MeshStandardMaterial({color:0x53482c}))
   this.scene.add(ball);this.grenades.push(ball)
  }
  this.resize()
 }
 resize(){
  this.width=innerWidth;this.height=innerHeight
  const low=prefs.quality==='Low'
  detailed.value=+!low
  tracing.value=+prefs.quality.startsWith('High')
  for(const tex of textureCache.values()){
   const aniso=low?1:tracing.value?4:2
   if(tex.anisotropy!==aniso){tex.anisotropy=aniso;tex.needsUpdate=true}
  }
  this.scope.setSize(low?320:512,low?320:512)
  this.world.quality(low)
  this.setMaterials(low)
  const scale=Math.min(devicePixelRatio,Math.sqrt((low?291600:tracing.value?3800000:2073600)/(innerHeight*innerWidth)),low?.76:1.5)
  this.renderer.setPixelRatio(scale);this.renderer.setSize(innerWidth,innerHeight,false)
  for(const c of [this.camera,this.rig.camera]){c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix()}
 }
 simple=new Map<T.MeshStandardMaterial,T.MeshLambertMaterial>()
 materials=new Map<T.Mesh,T.MeshStandardMaterial>()
 private setMaterials(low:boolean){
  if(!this.materials.size){
   for(const group of [this.rig.scene,...this.actors.map(a=>a.root)]){
    group.traverse(item=>{
     if(item instanceof T.Mesh&&item.material instanceof T.MeshStandardMaterial)this.materials.set(item,item.material)
    })
   }
  }
  for(const [mesh,mat] of this.materials){
   if(!low){mesh.material=mat;continue}
   if(!this.simple.has(mat))this.simple.set(mat,new T.MeshLambertMaterial({color:mat.color,map:mat.map,vertexColors:mat.vertexColors,transparent:mat.transparent,opacity:mat.opacity,side:mat.side,depthWrite:mat.depthWrite,alphaTest:mat.alphaTest}))
   mesh.material=this.simple.get(mat)!
  }
 }
 effects(events:Event[],p:Player){
  for(const e of events){
   if(e.feedback!=='predicted')this.fx.queue.push(e)
   if(e.feedback!=='confirmed'&&e.type==='shot'&&e.by===p.id&&e.life===p.life&&e.slot===p.slot)this.flash=prefs.flash
  }
 }
 positionCamera(p:Player,freeCam=false){
  const c=this.camera
  const a=smooth(p.ads),bob=Math.min(1,Math.hypot(p.vx,p.vz)*.23)*Number(p.ground&&!p.slide)*(1-a)*prefs.motion
  if(!freeCam){
   const o=eye(p)
   // The footfall is the low point. Lateral displacement follows the
   // supporting leg. Both offsets vanish at full aim.
   const lateral=.013*Math.cos(p.stride)*bob
   const lift=-(.015*Math.cos(p.stride*2)+.002*Math.sin(p.stride*4))*bob
   c.position.set(o.x+lateral*Math.cos(p.yaw),p.hp?o.y+lift-p.land*prefs.motion*(1-a):p.y+.48,o.z+lateral*Math.sin(p.yaw))
   // A small rotation about the actual shot ray. Countersteering
   // and zero-spread alignment are unaffected even through the scope.
   const flinch=.041*Math.sin(p.damageYaw-p.yaw)*Math.exp(-p.hurt*13)
   const roll=p.hp?(p.lean*(1-.84*a)+flinch+reaction(p).roll*.59)*prefs.motion:-.6
   c.rotation.set(p.pitch+p.kick,-p.yaw-p.sway,roll,'YXZ')
   // Interpolate projection scale. A sight multiplies focal length at
   // every preferred FOV. Its physical rear housing lives on the rig.
   const zoomWeight=p.slot===0?smooth(Math.min(1,p.ads*1.12)):a
   const scale=p.slot===1?opticalPhase(p.ads)[3]:1+(guns[p.slot].zoom-1)*zoomWeight
   c.fov=2*Math.atan(Math.tan(prefs.fov*Math.PI/360)/scale)*180/Math.PI
  }
  c.updateProjectionMatrix()
  c.updateMatrixWorld()
 }
 draw(state:State,p:Player,time:number,seconds:number,freeCam=false){
  this.last=time
  const {scene,camera:c,rig,renderer:r}=this
  if(this.width!==innerWidth||this.height!==innerHeight)this.resize()
  this.positionCamera(p,freeCam)
  const origin=c.position,forward=c.getWorldDirection(this.forward)
  this.world.cull(c,forward)
  this.bulbs.step(c,directWeight.value)
  this.view.setFromProjectionMatrix(this.viewProj.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))
  for(const [i,actor] of this.actors.entries()){
   const q=state.players[i]
   actor.root.visible=actor.shadow.visible=!!q&&q.id!==p.id&&!freeCam
   if(actor.root.visible){
    this.envelope.center.set(q.x,q.y+q.h*.5,q.z)
    let show=this.view.intersectsSphere(this.envelope)
    if(show&&!line(origin,eye(q))){
     const m=carriage(q)
     const head={x:q.x-m.cy*m.headX+m.sy*m.headZ,y:q.y+m.headY+.128,z:q.z-m.sy*m.headX-m.cy*m.headZ}
     show=line(origin,head)||[-.27,0,.27].some(offset=>
       line(origin,{x:q.x+offset,y:q.y+q.h*.57,z:q.z+offset})||
       line(origin,{x:q.x-offset,y:q.y+.26,z:q.z+offset}))
     if(!show&&q.rear>.36)show=line(origin,{x:q.x-m.sy*q.rear,y:q.y+.182,z:q.z+m.cy*q.rear})
    }
    if(!show)actor.shadow.visible=actor.root.visible=false
    else {
     const meters=origin.distanceTo(this.envelope.center)
     const scope=p.slot===1&&p.ads>.24
     const height=this.renderer.domElement.height
     const screenHeight=height*q.h*c.projectionMatrix.elements[5]/(2*Math.max(meters,.01))
     const threshold=detailed.value?72:156
     if(scope||screenHeight>threshold+12)actor.coarse=false
     else if(screenHeight<threshold)actor.coarse=true
     actor.update(q,actor.coarse)
     this.illuminate(actor,q)
    }
   }
   const b=state.bombs[i];this.grenades[i].visible=!!b
   if(b)this.grenades[i].position.copy(b)
  }
  this.fx.root.visible=!freeCam
  if(!freeCam&&p.hp>0){
   rig.update(p,seconds,time,prefs.motion,this.flash,c)
   // Transfer the muzzle's projection from the narrow viewmodel camera
   // to the corresponding point on the main camera's screen ray.
   this.fx.local.copy(rig.muzzle)
   const k=rig.camera.projectionMatrix.elements[5]/c.projectionMatrix.elements[5]
   this.fx.local.x*=k;this.fx.local.y*=k
   this.fx.local.applyMatrix4(c.matrixWorld)
  }
  this.fx.update(seconds,p,state.players,prefs.flash)
  irradiance(c.position.x,c.position.y,c.position.z,this.tint)
  const daylight=Math.min(1,this.tint.b*1.9)
  this.rig.fill.color.set(0xffdfa3).lerp(this.sky,daylight)
  this.rig.fill.intensity=1.04+daylight*2.13
  this.fill.intensity=1.65+daylight*.59
  r.info.reset()
  if(tracing.value)this.contact.update(r,this.world.scene,c,[state.round,p.id,p.life,p.slot,!!p.hp,freeCam].join('/'))
  else if(this.contact.age)this.contact.reset()
  const sky=scene.background as T.Color
  sky.set(0xe0ebf6).multiplyScalar(directWeight.value)
  if(scene.fog)scene.fog.color.set(0xdde1ea).multiplyScalar(directWeight.value)
  r.clear();r.render(scene,c)
  if(!freeCam&&p.hp>0){
   r.clearDepth();r.render(rig.scene,rig.camera)
   if(p.slot===1&&p.ads>.24){
    this.zoom.position.copy(c.position);this.zoom.quaternion.copy(c.quaternion)
    const u=this.uniform,v=rig.lens,radius=rig.lensRadius
    u.radius.value.set(radius/c.aspect,radius);u.center.value.set(.5+v.x/2,.5+v.y/2)
    u.opacity.value=smooth(clamp((p.ads-.24)/.285,0,1))
    // Shift the projection within the moving aperture. At acquisition
    // the center ray and reticle sit on the eye ray before the ring settles.
    u.reticle.value.copy(u.center.value).lerp(this.mid,smooth(clamp((p.ads-.33)/.31,0,1)))
    this.zoom.fov=2*Math.atan(2*radius*Math.tan(prefs.fov*Math.PI/360)/opticalPhase(p.ads)[4])*180/Math.PI
    this.zoom.updateProjectionMatrix()
    const mat=this.zoom.projectionMatrix
    mat.elements[8]=(u.center.value.x-u.reticle.value.x)/u.radius.value.x
    mat.elements[9]=(u.center.value.y-u.reticle.value.y)/u.radius.value.y
    this.zoom.projectionMatrixInverse.copy(mat).invert()
    r.setRenderTarget(this.scope);r.clear();r.render(scene,this.zoom);r.setRenderTarget(null)
    r.render(this.lens,this.plane)
   }
  }
  this.flash=freeCam?0:this.flash*Math.exp(-Math.max(.001,seconds)*78)
 }
}
