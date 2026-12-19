import * as T from 'three'
import {lamps} from '../map/lights.ts'
import {BOUNCE_WIDTH,BOUNCE_HEIGHT,PROBE_W,PROBE_H,WIDTH,HEIGHT} from '../map/atlas.ts'
function preview(){
 const tex=new T.DataTexture(new Uint8Array([140,80,230,0]),1,1)
 tex.needsUpdate=true
 return {value:tex}
}
function assign(target:ReturnType<typeof preview>,bytes:Uint8Array,w:number,h:number){
 if(bytes.length!==w*h*4)throw Error('Lightmap mismatch. Run npm run bake.')
 const map=new T.DataTexture(bytes,w,h)
 map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true
 target.value.dispose();target.value=map
}
async function inflate(url:string){
 const res=await fetch(url)
 if(!res.ok||!res.body)throw Error('Missing '+url)
 return new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())
}
const atlas=preview(),diffuseReturn=preview(),reflectionField=preview()
const atlasReady={value:0},returnReady={value:0}
export const reflections={value:1},detailed={value:1}
export const lightmap=Promise.all([
 inflate('/transport.bin').then(bytes=>{
  assign(atlas,bytes,WIDTH,HEIGHT)
  atlasReady.value=1
 }),
 inflate('/radiance.bin').then(bytes=>{
  const end=BOUNCE_WIDTH*BOUNCE_HEIGHT*4
  assign(diffuseReturn,bytes.subarray(0,end),BOUNCE_WIDTH,BOUNCE_HEIGHT)
  assign(reflectionField,bytes.subarray(end),PROBE_W,PROBE_H)
  returnReady.value=1
 })
]).catch(e=>console.warn('Using grid lighting',e))
// The strongest local practical in horizontal plan. Its shadowing and
// irradiance have already been integrated into the separate direct map.
const data=new Float32Array(98*56*4)
for(let z=0;z<56;z++)for(let x=0;x<98;x++){
 let score=0
 for(const [a,b,c,,p] of lamps){
  const s=p/(1.32+(.5*x-23.75-a)**2+(.5*z-13.75-c)**2)
  if(s>score){
   score=s
   data.set([a,b,c,p],4*(z*98+x))
  }
 }
}
const practical=new T.DataTexture(data,98,56,T.RGBAFormat,T.FloatType)
practical.needsUpdate=true
export const sources={atlas,atlasReady,diffuseReturn,reflectionField,returnReady,reflections,detailed,practical:{value:practical}}
export const brdf=/* glsl */`
 uniform highp sampler2D atlas,diffuseReturn,reflectionField,practical,details;
 uniform float atlasReady,returnReady,reflections,detailed,rough,metal,emitter;
 vec2 octahedron(vec3 d){
   d/=max(.0001,abs(d.x)+abs(d.y)+abs(d.z));
   vec2 uv=d.xz;
   if(d.y<0.)uv=(1.-abs(uv.yx))*(step(0.,uv)*2.-1.);
   return uv*7.+8.;
 }
 // Reject probes behind surfaces using their baked directional hit depth.
 // Use four vertices of the containing tetrahedron for continuous weights.
 vec4 gatherProbe(vec3 index,vec3 p,vec2 address,float weight){
   vec2 o=vec2(index.x,index.z+28.*index.y)*16.;
   vec3 offset=p-(vec3(-23.97,.4,-13.96)+index*vec3(1.,1.21,1.));
   vec2 size=vec2(${PROBE_W}.,${PROBE_H}.);
   float depth=texture2D(reflectionField,(o+octahedron(offset))/size).a*5.;
   weight*=smoothstep(-.23,.034,depth-length(offset))*step(.008,depth);
   vec4 radiance=texture2D(reflectionField,(o+address)/size);
   return weight*vec4(4.*radiance.rgb*radiance.rgb,1.);
 }
 vec3 localReflection(vec3 p,vec3 r,vec3 fallback){
   vec3 g=clamp((p-vec3(-23.97,.4,-13.96))/vec3(1.,1.21,1.),vec3(0.),vec3(47.999,1.999,26.999));
   vec3 c=floor(g),f=fract(g);
   // Pairwise comparisons with a stable tie break.
   vec3 win=step(f.yzx,f);
   vec3 first=win*(1.-win.zxy),last=(1.-win)*win.zxy;
   float u=max(f.x,max(f.y,f.z)),w=min(f.x,min(f.y,f.z)),v=f.x+f.y+f.z-u-w;
   vec2 a=octahedron(r);
   vec4 total=gatherProbe(c,p,a,1.-u)+gatherProbe(c+first,p,a,u-v)+
              gatherProbe(c+1.-last,p,a,v-w)+gatherProbe(c+1.,p,a,w);
   return (total.rgb+fallback*.025)/(.025+total.a);
 }
 // Isotropic GGX NDF, correlated Smith masking and Schlick Fresnel.
 vec3 specularBRDF(vec3 n,vec3 v,vec3 l,vec3 f0,float perceptual){
   float nv=max(.012,dot(n,v)),nl=max(.0,dot(n,l));
   vec3 h=normalize(l+v);
   float hx=max(.0,dot(n,h)),lv=max(.0,dot(l,h));
   float a=max(.032,perceptual*perceptual),a2=a*a;
   float d=hx*hx*(a2-1.)+1.;
   float dist=a2/(3.14159265*d*d);
   float visibility=.5/max(.0001,nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2));
   vec3 fresnel=mix(f0,vec3(1.),pow(1.-lv,5.));
   return nl*fresnel*(dist*visibility);
 }
`
