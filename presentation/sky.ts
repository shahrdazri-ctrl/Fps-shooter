import * as T from 'three'
import {directWeight} from './lighting.ts'
import {generator} from './fabric.ts'

export function daylightSky(){
 const r=generator(788520)
 const size=256
 const noise=new T.DataTexture(Uint8Array.from({length:size*size},()=>r()*256),size,size,T.RedFormat)
 noise.wrapS=noise.wrapT=T.RepeatWrapping
 noise.magFilter=noise.minFilter=T.LinearFilter
 noise.needsUpdate=true
 const m=new T.ShaderMaterial({
  uniforms:{directWeight,cloud:{value:noise}},
  depthWrite:false,
  vertexShader:`varying vec3 direction;
  void main(){
    vec3 ray=vec3(position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.);
    direction=ray*mat3(viewMatrix);
    gl_Position=vec4(position.xy,1.,1.);
  }`,
  fragmentShader:`varying vec3 direction;
  uniform sampler2D cloud;
  uniform float directWeight;
  void main(){
    vec3 d=normalize(direction);
    vec3 color=mix(vec3(.78,.855,.927),vec3(.13,.413,.892),smoothstep(-.105,.69,d.y));
    vec2 p=d.xz/(.09+max(d.y,0.))*.017;
    float mist=texture2D(cloud,p).r*.54+texture2D(cloud,p*2.1).r*.26
      +texture2D(cloud,p*4.34).r*.135+texture2D(cloud,p*8.61).r*.065;
    color=mix(color,vec3(1.,.961,.95),smoothstep(.48,.82,mist)*smoothstep(0.,.3,d.y)*.81);
    float sun=dot(d,normalize(vec3(-.79,.68,.47)));
    color+=vec3(1.,.908,.77)*(.29*pow(max(sun,0.),11.)+smoothstep(.997,1.,sun));
    gl_FragColor=vec4(color*directWeight,1.);
    #include <colorspace_fragment>
  }`
 })
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),m)
 sky.frustumCulled=false;sky.renderOrder=701
 return sky
}
