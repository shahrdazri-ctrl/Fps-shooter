import * as T from 'three'
import {WIDTH,HEIGHT} from '../map/atlas.ts'
import gi from '../map/irradiance.json'
import {lamps} from '../map/lights.ts'
import {blocks,BODY} from '../map/measurements.ts'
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
 const outside=(Math.abs(x)<5&&Math.abs(z)<4.6)||z>10||x>=23||x<=-23
 const brightness=outside?(y<0?Math.max(.09,1+y/12):1):.37
 const facing=.73+.21*n.y+.14*n.x+.18*n.z
 const col=new T.Color(.61,.69,.81).multiplyScalar(brightness*facing)
 if(!outside){
 for(const l of lights){
  const a=l.x-x,b=l.y-y,c=l.z-z,r=a*a+b*b+c*c
  if(r>22)continue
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
function voxelize(){
 const data=new Uint8Array(384*36*224)
 for(const b of blocks){
  if(!(b.mask&BODY)||b.kind==='rail'||b.kind==='window')continue
  for(let z=Math.floor((b.z-b.d/2+14)*8);z<(b.z+b.d/2+14)*8;z++)for(let x=Math.floor((b.x-b.w/2+24)*8);x<(b.x+b.w/2+24)*8;x++)for(let y=Math.max(0,Math.floor((b.y-b.h/2+.5)*8));y<(b.y+b.h/2+.5)*8;y++)data[(z*36+y)*384+x]=255
 }
 const map=new T.Data3DTexture(data,384,36,224)
 map.format=T.RedFormat;map.needsUpdate=true;return map
}
const field={value:voxelize()}
const atlas={value:new T.DataTexture(new Uint8Array([140,80,230,0]),1,1)}
atlas.value.needsUpdate=true
const atlasReady={value:0}
export const lightmap=fetch('/transport.bin').then(async res=>{
 if(!res.ok||!res.body)throw Error('Missing light bake')
 const bytes=new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())
 if(bytes.length!==WIDTH*HEIGHT*4)throw Error('Lightmap mismatch. Run npm run bake.')
 const map=new T.DataTexture(bytes,WIDTH,HEIGHT)
 map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true
 atlas.value.dispose();atlas.value=map;atlasReady.value=1
}).catch(e=>console.warn('Using probe lighting',e))
export const flashPos={value:new T.Vector3()}
export const flashPower={value:0}
export function shade(m:T.MeshBasicMaterial,name:string){
 m.onBeforeCompile=s=>{
  const gloss=['tile','checks','parquet','iron'].includes(name)?.66:['wood','roof'].includes(name)?.23:0
  Object.assign(s.uniforms,{directWeight,bounceWeight,tracing,field,atlas,atlasReady,flashPos,flashPower,sheen:{value:gloss}})
  s.vertexShader='attribute vec2 atlasUv; varying vec2 lu; attribute vec3 bounce; varying vec3 ind; varying vec3 pos; varying vec3 wn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n lu=atlasUv; ind=bounce; pos=position; wn=normal;')
  s.fragmentShader=`varying vec3 ind; varying vec3 pos; varying vec3 wn;
  varying vec2 lu;
  uniform highp sampler3D field;
  uniform highp sampler2D atlas;
  uniform float atlasReady,sheen,flashPower;
  uniform vec3 flashPos;
  uniform float directWeight,bounceWeight,tracing;
  float visibility(){
   vec3 rd=normalize(vec3(-.76,.73,.42));
   vec3 p=(pos+normalize(wn)*.21+vec3(24.,.5,14.))*8.;
   vec3 cell=floor(p), inv=abs(1./rd);
   vec3 t=(sign(rd)*(cell-p)+sign(rd)*.5+.5)*inv;
   for(int i=0;i<20;i++){
    vec3 a=step(t.xyz,t.yzx)*step(t.xyz,t.zxy);
    t+=inv*a; cell+=sign(rd)*a;
    if(any(lessThan(cell,vec3(0.)))||any(greaterThanEqual(cell,vec3(384.,36.,224.))))break;
    if(texelFetch(field,ivec3(cell),0).r>.4)return .7+.013*float(i);
   }return 1.;
  }
  `+s.fragmentShader.replace('#include <color_fragment>',`float shade=1.;
  if(tracing>.5 && length(pos-cameraPosition)<7. && wn.y>-.2)shade=visibility();
  vec3 d=vColor.rgb;
  vec3 gi=ind;
  vec3 highlights=vec3(0.);
  if(lu.x>0.){
    vec4 t=texture2D(atlas,lu);
    float occ=t.b;
    float sky=t.g*t.g*1.62;
    float lamp=t.r*t.r*3.95;
    vec3 skyC=vec3(.72,.828,1.);
    vec3 warm=vec3(1.,.695,.391);
    vec3 sun=vec3(1.,.83,.63);
    vec3 light=warm*lamp+skyC*(.106+sky*1.37)+sun*t.a*2.38;
    light*=.39+.61*occ;
    d*=mix(vec3(.59,.53,.47),light,atlasReady);
    gi*=.62*occ+.22;
    if(sheen>.01 && wn.y>.8){
     vec3 reflected=reflect(normalize(pos-cameraPosition),wn);
     float spec=pow(max(0.,dot(reflected,normalize(vec3(-.79,.68,.47)))),22.);
     float fresnel=pow(1.-clamp(abs(dot(reflected,wn)),.0,1.),3.);
     highlights=sheen*(spec*sun*sky*.39+skyC*sky*.31*fresnel+lamp*warm*.042*fresnel);
    }
  }
  if(flashPower>0.){
    vec3 v=flashPos-pos;
    d+=flashPower*vec3(1.,.39,.10)*max(.0,dot(wn,normalize(v)))/(.55+dot(v,v));
  }
  diffuseColor.rgb=diffuseColor.rgb*(d*directWeight*shade+gi*bounceWeight)+highlights*directWeight;`)
 }
}
