import * as T from 'three'

// Woven thread and a coarser patch pattern. Stable UV coordinates are
// authored on the rest pose. Keep the albedo neutral for the low tier.
function fabrics(){
 const pixels=new Uint8Array(128*128*4)
 const masks=new Uint8Array(128*128*4)
 let seed=765
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const noise=Array.from({length:128*128},r)
 function at(x:number,y:number,n:number){
  x*=n/128;y*=n/128
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
  const sample=(x:number,y:number)=>noise[((x+n)%n)+128*((y+n)%n)]
  return ((1-u)*sample(i,j)+u*sample(i+1,j))*(1-v)+((1-u)*sample(i,j+1)+u*sample(i+1,j+1))*v
 }
 for(let v=0;v<128;v++)for(let u=0;u<128;u++){
  const fold=Math.sin((2*v+Math.sin(u*.19635)*2)*Math.PI/16)
  const thread=(v%12===0||u%12===0?18:0)+((u+v)%2)*12
  const a=Math.min(255,234+fold*12+(r()-.5)*62-thread)
  const splat=at(u,v,7)*.536+at(u,v,19)*.291+at(u,v,46)*.173
  const tone=splat<.33?46:splat<.456?88:splat<.57?143:splat<.686?192:245
  pixels.set([a,a,a,255],4*(128*v+u))
  masks.set([tone,125+54*fold+54*(r()-.5),r()*255,255],4*(128*v+u))
 }
 return [pixels,masks].map(data=>{
  const tex=new T.DataTexture(data,128,128)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
  tex.generateMipmaps=true;tex.needsUpdate=true
  return tex
 })
}
const [map,panels]=fabrics()
export function uniform(){
 const material=new T.MeshStandardMaterial({map,vertexColors:true,roughness:.76})
 material.onBeforeCompile=shader=>{
  shader.uniforms.panels={value:panels}
  shader.vertexShader='attribute vec3 fabric; varying vec3 finish;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n finish=fabric;')
  shader.fragmentShader='uniform sampler2D panels; varying vec3 finish;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    vec3 weave=texture2D(panels,vMapUv).rgb;
    vec3 bands=mix(vec3(.72,.65,.57),vec3(1.08,1.087,1.009),weave.r);
    diffuseColor.rgb*=mix(vec3(1.),bands*(.116+weave.r*1.63),finish.x);
    float visor=step(.9,finish.z);
    if(visor>.5){
      float strip=smoothstep(.11,.37,vMapUv.y)*(.25+smoothstep(.53,.71,vMapUv.y));
      diffuseColor.rgb*=.211+strip*.785;
    }`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=clamp(finish.y+.123*(weave.g-.5),.107,.982);`)
   .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
    metalnessFactor=finish.z*.57;`)
   .replace('#include <opaque_fragment>',`if(visor>.5){
     vec3 refl=reflect(-normalize(vViewPosition),normal);
     float horizon=smoothstep(-.17,.17,refl.y);
     float edge=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
     float key=smoothstep(.896,.998,dot(refl,normalize(vec3(.486,.796,.697))));
     outgoingLight+=vec3(.134,.186,.241)*(.094+horizon*.54+edge)+vec3(.897,.941,.988)*key;
    }
    #include <opaque_fragment>`)
 }
 return material
}
