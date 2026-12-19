import * as T from 'three'
import {blocks,BODY} from '../map/measurements.ts'
import {sources} from './reflection.ts'

// Half-resolution world-space contact shadows. All history belongs to the
// static world. Hands, FX and skinned actors never write to these buffers.
const dimensions=[384,36,224] as const
function voxelize(){
 const [nx,ny,nz]=dimensions
 const data=new Uint8Array(nx*ny*nz)
 const index=(v:number,n:number)=>Math.max(0,Math.min(n,Math.floor(v*8)))
 for(const b of blocks){
  if(!(b.mask&BODY)||['rail','window','leaf'].includes(b.kind))continue
  for(let z=index(b.z-b.d/2+14,nz);z<Math.min((b.z+b.d/2+14)*8,nz);z++){
   const slope=b.slope*((z+.5)/8-14-b.z)
   for(let y=index(b.y-b.h/2+.5+slope,ny);y<Math.min((b.y+b.h/2+.5+slope)*8,ny);y++){
    const j=(z*ny+y)*nx
    data.fill(255,j+index(b.x-b.w/2+24,nx),j+Math.min(nx,Math.ceil((b.x+b.w/2+24)*8)))
   }
  }
 }
 const map=new T.Data3DTexture(data,nx,ny,nz)
 map.format=T.RedFormat;map.needsUpdate=true;return map
}
const volume=voxelize()
export const contactUniforms={
 contactMap:{value:null as T.Texture|null},shadowVP:{value:new T.Matrix4()},shadowEye:{value:new T.Vector3()}
}
const depthOf=/* glsl */`
 float historyDepth(vec4 h){return 16.*(h.g+h.b/255.);}
`
export const contactShader=depthOf+/* glsl */`
 uniform highp sampler2D contactMap;
 uniform mat4 shadowVP;
 uniform vec3 shadowEye;
 float visibility(vec3 p){
   vec4 h=shadowVP*vec4(p,1.);
   vec4 sampleV=texture2D(contactMap,.5+.5*h.xy/h.w);
   float distanceToEye=length(p-shadowEye);
   float match=1.-smoothstep(.029,.108+distanceToEye*.014,abs(historyDepth(sampleV)-distanceToEye));
   return mix(1.,sampleV.r,match);
 }
`
const fragment=depthOf+/* glsl */`
 varying vec2 address;
 uniform highp sampler2D normals,distances,previous,practical;
 uniform highp sampler3D field;
 uniform mat4 fromClip,prevVP,viewWorld;
 uniform vec3 eye,prevEye;
 uniform float indexSeed,keep;
 // Amanatides and Woo traversal. A sample is taken after entering each
 // crossed cell, irrespective of the length traversed inside it.
 float traceShadow(vec3 p,vec3 d,float range){
   vec3 o=(p+vec3(24.,.5,14.))*8.;
   vec3 cell=floor(o),stepDir=sign(d),dt=1./max(abs(d),vec3(.00001));
   vec3 t=(stepDir*(cell-o)+stepDir*.5+.5)*dt;
   for(int i=0;i<26;i++){
    float dist=min(t.x,min(t.y,t.z))*.125;
    if(dist>range)break;
    vec3 axis=step(t.xyz,t.yzx)*step(t.xyz,t.zxy);
    t+=dt*axis;cell+=stepDir*axis;
    if(any(lessThan(cell,vec3(0.)))||any(greaterThanEqual(cell,vec3(384.,36.,224.))))break;
    if(texelFetch(field,ivec3(cell),0).r>.4)return .56+.44*smoothstep(.0,range,dist);
   }
   return 1.;
 }
 void main(){
  float depth=texture2D(distances,address).r;
  vec4 q=fromClip*vec4(address*2.-1.,depth*2.-1.,1.);
  vec3 p=q.xyz/q.w;
  float far=length(p-eye);
  if(far>=9.||depth>=1.){gl_FragColor=vec4(1.,1.,0.,0.);return;}
  vec3 n=normalize(mat3(viewWorld)*(texture2D(normals,address).xyz*2.-1.));
  vec3 vl=texture2D(practical,(p.xz+vec2(24.,14.))/vec2(49.,28.)).xyz-p;
  float len=length(vl);
  bool sky=p.z>9.8||(abs(p.z)<4.6&&abs(p.x)<5.)||len>4.3;
  bool court=abs(p.x)<4.97&&abs(p.z)<4.566;
  vec3 ray=sky?normalize(court?vec3(.96,.444,.81):vec3(-.79,.68,.47)):vl/max(len,.0001);
  float xi=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float a=6.2831853*fract(xi+.61803399*indexSeed);
  float radius=.14*sqrt(fract(xi*.7548777+indexSeed*.56984));
  vec3 u=normalize(cross(ray,abs(ray.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.)));
  ray=normalize(ray+radius*(u*cos(a)+cross(ray,u)*sin(a)));
  float current=1.;
  if(dot(n,ray)>.02){
   current=traceShadow(p+n*.169,ray,sky?2.08:clamp(len-.16,.035,2.08));
   current=mix(current,1.,smoothstep(6.5,9.,far));
  }
  vec4 oldClip=prevVP*vec4(p,1.);
  vec2 prevUv=.5+.5*oldClip.xy/max(.001,oldClip.w);
  float count=1.;
  if(keep>.5&&oldClip.w>.0&&all(greaterThan(prevUv,vec2(.001)))&&all(lessThan(prevUv,vec2(.999)))){
   vec4 old=texture2D(previous,prevUv);
   float expected=length(p-prevEye);
   if(abs(historyDepth(old)-expected)<.032+.005*expected){
    count=min(12.,1.+round(old.a*12.));
    current=mix(old.r,current,1./count);
   }
  }
  float z=far*(255./16.);
  gl_FragColor=vec4(current,floor(z)/255.,fract(z),count/12.);
 }`
function history(){
 return new T.WebGLRenderTarget(1,1,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false})
}
export class ContactPass{
 get field(){return volume.image.data}
 normalMaterial=new T.MeshNormalMaterial()
 gbuffer=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1)})
 past=history()
 next=history()
 scene=new T.Scene()
 camera=new T.OrthographicCamera(-1,1,1,-1,0,2)
 prevQ=new T.Quaternion()
 lastKey=''
 age=0
 resets=0
 private u={
  normals:{value:this.gbuffer.texture},distances:{value:this.gbuffer.depthTexture},previous:{value:this.past.texture},
  field:{value:volume},practical:sources.practical,
  fromClip:{value:new T.Matrix4()},prevVP:{value:new T.Matrix4()},viewWorld:{value:new T.Matrix4()},
  eye:{value:new T.Vector3()},prevEye:{value:new T.Vector3()},indexSeed:{value:0},keep:{value:0}
 }
 constructor(){
  const m=new T.ShaderMaterial({uniforms:this.u,fragmentShader:fragment,depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 address; void main(){address=uv;gl_Position=vec4(position.xy,0.,1.);}'})
  this.scene.add(new T.Mesh(new T.PlaneGeometry(2,2),m))
 }
 reset(){this.age=0}
 update(r:T.WebGLRenderer,world:T.Scene,c:T.PerspectiveCamera,key:string){
  const u=this.u,now=contactUniforms
  const width=Math.ceil(r.domElement.width*.5),height=Math.ceil(r.domElement.height*.5)
  if(width!==this.past.width||height!==this.past.height){
   for(const target of [this.gbuffer,this.next,this.past])target.setSize(width,height)
   this.reset()
  }
  if(this.lastKey!==key||this.prevQ.angleTo(c.quaternion)>.265||u.prevEye.value.distanceToSquared(c.position)>.82)this.reset()
  if(!this.age)this.resets++
  now.shadowVP.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
  now.shadowEye.value.copy(c.position)
  u.fromClip.value.copy(now.shadowVP.value).invert()
  u.viewWorld.value.copy(c.matrixWorld)
  u.eye.value.copy(c.position)
  u.keep.value=+(this.age>0)
  u.indexSeed.value=this.age%1024
  u.previous.value=this.past.texture
  world.overrideMaterial=this.normalMaterial
  r.setRenderTarget(this.gbuffer);r.clear();r.render(world,c)
  world.overrideMaterial=null
  r.setRenderTarget(this.next);r.clear();r.render(this.scene,this.camera)
  r.setRenderTarget(null)
  const temp=this.next;this.next=this.past;this.past=temp
  now.contactMap.value=this.past.texture
  u.prevVP.value.copy(now.shadowVP.value)
  u.prevEye.value.copy(c.position);this.prevQ.copy(c.quaternion)
  this.lastKey=key;this.age++
 }
}
