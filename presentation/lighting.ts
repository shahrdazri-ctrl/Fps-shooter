import * as T from 'three'
import gi from '../map/irradiance.json'
import {lamps} from '../map/lights.ts'
import {blocks,BODY} from '../map/measurements.ts'
import {clamp} from '../physics/world.ts'
export const directWeight={value:1},bounceWeight={value:1},tracing={value:0}
const lights=lamps.map(([x,y,z,c,p])=>({x,y,z,c:new T.Color(c),p}))
// Trilinear interpolation of offline first-bounce samples.
export function irradiance(x:number,y:number,z:number,result:T.Color){
 const u=clamp(x+15,0,29.999),v=clamp(z+11,0,23.999),w=clamp((y-.4)/1.21,0,1.999)
 const i=u|0,j=v|0,k=w|0
 result.setRGB(0,0,0)
 for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let c=0;c<2;c++){
  const weight=(a?u-i:1-u+i)*(b?v-j:1-v+j)*(c?w-k:1-w+k)/255
  const idx=((k+c)*775+(j+b)*31+i+a)*3
  result.r+=weight*gi[idx];result.g+=weight*gi[idx+1];result.b+=weight*gi[idx+2]
 }
 return result
}
export function incident(x:number,y:number,z:number,n:T.Vector3){
 const outside=(Math.abs(x)<5&&Math.abs(z)<4.6)||z>10||Math.abs(x)>=14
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
 const beam=Math.max(0,1-Math.abs(z-.6-(14-Math.abs(x))*.28)/2.35)*Math.max(0,(Math.abs(x)-8)/6)
 const balcony=Math.max(0,1-Math.abs(Math.abs(x)-8.4+(10-z)*.51)/1.82)*Math.max(0,(z-5)/5)
 const sun=(beam+balcony)*(1+n.y)*1.65
 col.r+=sun;col.g+=sun*.91;col.b+=sun*.72
 }
 return col
}
function voxelize(){
 const data=new Uint8Array(240*36*208)
 for(const b of blocks){
  if(!(b.mask&BODY)||b.kind==='rail'||b.kind==='window')continue
  for(let z=Math.floor((b.z-b.d/2+12)*8);z<(b.z+b.d/2+12)*8;z++)for(let x=Math.floor((b.x-b.w/2+15)*8);x<(b.x+b.w/2+15)*8;x++)for(let y=Math.max(0,Math.floor((b.y-b.h/2+.5)*8));y<(b.y+b.h/2+.5)*8;y++)data[(z*36+y)*240+x]=255
 }
 const map=new T.Data3DTexture(data,240,36,208)
 map.format=T.RedFormat;map.needsUpdate=true;return map
}
const field={value:voxelize()}
export function shade(m:T.MeshBasicMaterial){
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{directWeight,bounceWeight,tracing,field})
  s.vertexShader='attribute vec3 bounce; varying vec3 ind; varying vec3 pos; varying vec3 wn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n ind=bounce; pos=position; wn=normal;')
  s.fragmentShader=`varying vec3 ind; varying vec3 pos; varying vec3 wn;
  uniform highp sampler3D field;
  uniform float directWeight,bounceWeight,tracing;
  float visibility(){
   vec3 rd=normalize(vec3(-.76,.73,.42));
   vec3 p=(pos+normalize(wn)*.21+vec3(15.,.5,12.))*8.;
   vec3 cell=floor(p), inv=abs(1./rd);
   vec3 t=(sign(rd)*(cell-p)+sign(rd)*.5+.5)*inv;
   for(int i=0;i<20;i++){
    vec3 a=step(t.xyz,t.yzx)*step(t.xyz,t.zxy);
    t+=inv*a; cell+=sign(rd)*a;
    if(any(lessThan(cell,vec3(0.)))||any(greaterThanEqual(cell,vec3(240.,36.,208.))))break;
    if(texelFetch(field,ivec3(cell),0).r>.4)return .7+.013*float(i);
   }return 1.;
  }
  `+s.fragmentShader.replace('#include <color_fragment>',`float shade=1.;
  if(tracing>.5 && length(pos-cameraPosition)<7. && wn.y>-.2)shade=visibility();
  diffuseColor.rgb*=vColor.rgb*directWeight*shade+ind*bounceWeight;`)
 }
}
