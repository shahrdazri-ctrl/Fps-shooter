import * as T from 'three'
import {brdf,sources} from './reflection.ts'
import {finish,relief} from './fabric.ts'
export {lightmap} from './reflection.ts'
import gi from '../map/irradiance.json'
import {lamps} from '../map/lights.ts'
import {contactShader,contactUniforms} from './contact.ts'
import {clamp} from '../physics/world.ts'
export const directWeight={value:1},bounceWeight={value:1},tracing={value:0}
const lights=lamps.map(([x,y,z,c,p])=>({x,y,z,c:new T.Color(c),p}))
// Trilinear interpolation of offline first-bounce samples.
export function irradiance(x:number,y:number,z:number,result:T.Color){
 const u=clamp(x+24,0,47.999),v=clamp(z+14,0,26.999),w=clamp((y-.4)/1.21,0,1.999)
 const i=u|0,j=v|0,k=w|0
 result.setRGB(0,0,0)
 for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let c=0;c<2;c++){
  const weight=(a?u-i:1-u+i)*(b?v-j:1-v+j)*(c?w-k:1-w+k)/255
  const idx=((k+c)*1372+(j+b)*49+i+a)*3
  result.r+=weight*gi[idx];result.g+=weight*gi[idx+1];result.b+=weight*gi[idx+2]
 }
 return result
}
export function incident(x:number,y:number,z:number,n:T.Vector3){
 if(z>14||Math.abs(x)>25||z>10&&y< -1){
  const depth=Math.max(.13,Math.min(1,1+y/15))
  const f=Math.max(0,-.695*n.x+.613*n.y+.376*n.z)
  return new T.Color(.895+1.93*f,.818+1.552*f,.772+1.126*f).multiplyScalar(depth*(.901+n.y*.124+n.z*.131+n.x*.078))
 }
 if(y<-.31&&Math.abs(x)<5.7&&Math.abs(z)<5.1){
  return new T.Color(.62,.71,.87).multiplyScalar(.026+.501*Math.exp(.364*y))
 }
 const outside=(Math.abs(x)<5&&Math.abs(z)<4.6)||z>10||x>=23||x<=-23
 // Closed circulation spaces receive less side fill than the window bays.
 const passage=x> -16.56&&x< -10.56&&z<4.57&&z> -4.8
 const brightness=outside?(y<0?Math.max(.09,1+y/12):1):passage?.115:.37
 const facing=.73+.21*n.y+.14*n.x+.18*n.z
 const col=new T.Color(.61,.69,.81).multiplyScalar(brightness*facing)
 if(!outside){
 for(const l of lights){
  const a=l.x-x,b=l.y-y,c=l.z-z,r=a*a+b*b+c*c
  if(r>22)continue
  // Limit low-cost detail illumination through partitions.
  if(passage&&(l.x<=-16.4||l.x> -10.65||Math.abs(l.z)>=4.6))continue
  const factor=(.18+.82*Math.max(0,(a*n.x+b*n.y+c*n.z)/Math.sqrt(.02+r)))*l.p*3.95*(1-r/23)/(.94+r)
  col.r+=l.c.r*factor;col.g+=l.c.g*factor;col.b+=l.c.b*factor
 }
 // Daylight projected from two opposing banks of high windows.
 const side=x<0?x+23:23-x
 const beam=Math.max(0,1-Math.abs(z-(x<0?-.6:z>5?6.46:z>1.9?3.65:-.6)-side*.28)/2.35)*Math.max(0,1-side/6)
 const door=x< -15?-19.62:x< -3?-5.85:x<9?1.647:19.67
 const balcony=Math.max(0,1-Math.abs(x-door+(10-z)*.51)/1.82)*Math.max(0,(z-5)/5)
 const sun=(beam+balcony)*(1+n.y)*1.65
 col.r+=sun;col.g+=sun*.91;col.b+=sun*.72
 }
 return col
}
export const flashPos={value:new T.Vector3()}
export const flashPower={value:0}
export function shade(m:T.MeshBasicMaterial,name:string){
 m.onBeforeCompile=s=>{
  const metal=name==='brass'?.78:name==='iron'?.548:name==='mirror'?.923:0
  Object.assign(s.uniforms,{directWeight,bounceWeight,tracing,...contactUniforms,...sources,flashPos,flashPower,
   details:{value:relief(name)},rough:{value:finish(name)},metal:{value:metal},emitter:{value:+(name==='lit')}})
  s.vertexShader='attribute vec2 atlasUv; attribute vec2 returnUv; varying vec4 lu; attribute vec3 bounce; varying vec3 ind; varying vec3 pos; varying vec3 wn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n lu=vec4(atlasUv,returnUv); ind=bounce; pos=position; wn=normal;')
  s.fragmentShader=brdf+contactShader+`varying vec3 ind; varying vec3 pos; varying vec3 wn;
  varying vec4 lu;
  uniform float flashPower;
  uniform vec3 flashPos;
  uniform float directWeight,bounceWeight,tracing;
  `+s.fragmentShader.replace('#include <color_fragment>',`float shade=1.;
  vec3 n=normalize(wn);
  float distanceSq=dot(pos-cameraPosition,pos-cameraPosition);
  if(tracing>.5 && distanceSq<81.)shade=visibility(pos);
  vec3 d=vColor.rgb;
  vec3 gi=ind;
  vec3 highlights=vec3(0.);
  float r=rough;
  #ifdef USE_MAP
   if(detailed>.5&&distanceSq<361.){
    vec3 data=texture2D(details,vMapUv).rgb;
    vec2 slope=2.*data.xy-1.;
    vec3 t=abs(wn.y)>.65||abs(wn.z)>.58?vec3(1.,0.,0.):vec3(0.,0.,1.);
    vec3 s=abs(wn.y)>.65?vec3(0.,0.,1.):vec3(0.,1.,0.);
    vec3 delta=t*slope.x+s*slope.y;
    if(abs(wn.y)>.65&&rough<.29&&rough>.28)delta=vec3(.707*(slope.x+slope.y),0.,.707*(slope.x-slope.y));
    n=normalize(n+delta-n*dot(delta,n));
    r=data.z;
   }
  #endif
  bool watch=pos.x>16.3&&pos.x<23.&&pos.z> -4.59&&pos.z<7.74;
  bool court=abs(pos.x)<4.97&&abs(pos.z)<4.566;
  vec3 sunD=normalize(court?vec3(.96,.444,.81):watch?vec3(.936,.671,-.043):vec3(-.79,.68,.47));
  vec3 skyC=vec3(.72,.828,1.);
  vec3 warm=vec3(1.,.701,.436);
  vec3 sun=vec3(1.,.83,.63);
  vec3 albedo=diffuseColor.rgb;
  float occ=1.,solar=0.,lamp=0.;
  if(lu.x>0.){
    vec4 t=texture2D(atlas,lu.xy);
    occ=t.b;
    float sky=t.g*t.g*1.62;
    lamp=t.r*t.r*3.95;
    solar=t.a*(court?1.42:watch?2.39:1.);
    vec3 light=warm*lamp+skyC*(.068+sky*1.37)+sun*solar*2.38;
    light*=.335+.665*occ;
    d*=mix(vec3(.59,.53,.47),light,atlasReady);
    vec4 q=texture2D(diffuseReturn,lu.zw);
    gi=mix(gi,2.*q.rgb*q.rgb*vColor.rgb,smoothstep(.12,.66,q.a)*returnReady);
    gi*=.78*occ+.218;
  }
  if(emitter<.5){
   vec3 v=normalize(cameraPosition-pos);
   vec3 f0=mix(vec3(.04),clamp(albedo*vColor.rgb,vec3(.076),vec3(.96)),metal);
   float nv=clamp(dot(n,v),.0,1.);
   if(solar>.0&&r<.85)highlights+=solar*sun*2.38*specularBRDF(n,v,sunD,f0,max(r,.22));
   if(lamp>.005&&r<.68){
    vec4 nearestLight=texture2D(practical,(pos.xz+vec2(24.,14.))/vec2(49.,28.));
    vec3 lightDir=normalize(nearestLight.xyz-pos);
    highlights+=warm*lamp*specularBRDF(n,v,lightDir,f0,max(r,.27));
    d*=max(.6,1.+dot(lightDir,n-wn)*.86);
   }
   if(detailed>.5&&reflections>.5&&r<.686&&returnReady>.5&&distanceSq<169.){
    vec3 farTint=vec3(.148,.136,.118);
    vec3 incoming=localReflection(pos+.14*wn,reflect(-v,n),farTint);
    vec3 rim=mix(f0,max(vec3(1.-r),f0),pow(1.-nv,5.));
    float attenuation=1.-smoothstep(.31,.686,r);
    attenuation*=1.-smoothstep(64.,169.,distanceSq);
    highlights+=incoming*rim*attenuation*occ;
   }
   albedo*=mix(.96,.22,metal);
  }
  if(flashPower>0.){
    vec3 v=flashPos-pos;
    d+=flashPower*vec3(1.,.39,.10)*max(.0,dot(n,normalize(v)))/(.55+dot(v,v));
  }
  vec3 hdr=albedo*(d*directWeight*shade+gi*bounceWeight)+min(highlights,vec3(3.))*directWeight;
  // Preserve near-black separation. A continuous shoulder above diffuse white
  // keeps the highest sunlit channel from clipping on the sRGB display.
  vec3 above=max(hdr-.68,vec3(0.));
  diffuseColor.rgb=min(hdr,vec3(.68))+above/(1.+above*3.125);`)
 }
}

// A separate linked program for Low. Both traced diffuse terms, the
// close flash and fog survive. No surface-normal, probe, practical-light
// or history textures are bound. Keep the same chart UVs for all presets.
export function diffuseOnly(m:T.MeshBasicMaterial,name:string){
 const metal=name==='brass'?.78:name==='iron'?.548:name==='mirror'?.923:0
 m.onBeforeCompile=s=>{
  const {atlas,diffuseReturn,atlasReady,returnReady}=sources
  Object.assign(s.uniforms,{atlas,diffuseReturn,atlasReady,returnReady,directWeight,bounceWeight,flashPower,flashPos,
   factor:{value:name==='lit'?1: .96-.47*metal}})
  s.vertexShader=`attribute vec2 atlasUv,returnUv;
   attribute vec3 bounce;
   varying vec4 lowUv;
   varying vec3 ambient,spark;
   varying vec3 worldPos;
   uniform float flashPower;
   uniform vec3 flashPos;
  `+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    lowUv=vec4(atlasUv,returnUv);
    ambient=bounce;
    spark=vec3(0.);
    worldPos=position;
    if(flashPower>0.){
     vec3 v=flashPos-position;
     spark=flashPower*vec3(1.,.39,.10)*max(0.,dot(normal,normalize(v)))/(.55+dot(v,v));
    }`)
  s.fragmentShader=`varying vec4 lowUv;
   varying vec3 ambient,spark;
   varying vec3 worldPos;
   uniform sampler2D atlas,diffuseReturn;
   uniform float atlasReady,returnReady,directWeight,bounceWeight,factor;
  `+s.fragmentShader.replace('#include <color_fragment>',`
   vec3 lit=vColor.rgb;
   vec3 indirect=ambient;
   if(lowUv.x>0.){
    vec4 l=texture2D(atlas,lowUv.xy);
    vec4 q=texture2D(diffuseReturn,lowUv.zw);
    bool court=abs(worldPos.x)<4.97&&abs(worldPos.z)<4.566;
    bool watch=worldPos.x>16.3&&worldPos.x<23.&&worldPos.z> -4.59&&worldPos.z<7.74;
    vec3 light=vec3(1.,.701,.436)*(3.95*l.r*l.r)+vec3(.72,.828,1.)*(.068+2.2194*l.g*l.g)
       +vec3(1.,.83,.63)*l.a*(court?3.3796:watch?5.6882:2.38);
    lit*=mix(vec3(.59,.53,.47),light*(.335+.665*l.b),atlasReady);
    indirect=mix(ambient,2.*q.rgb*q.rgb*vColor.rgb,smoothstep(.12,.66,q.a)*returnReady)*(.78*l.b+.218);
   }
   vec3 hdr=factor*diffuseColor.rgb*((lit+spark)*directWeight+indirect*bounceWeight);
   vec3 above=max(hdr-.68,vec3(0.));
   diffuseColor.rgb=min(hdr,vec3(.68))+above/(1.+above*3.125);`)
 }
}
