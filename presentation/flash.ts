import * as T from 'three'
import {generator} from './fabric.ts'

// The axial flame and the vents are viewed from very different angles.
// Use a warm emissive radial falloff for both with seeded, uneven lobes.
export function makeFlare(){
 const flare=new T.Group(),rng=generator(9257)
 const n=128,data=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4,dx=2*x/n-1,dy=2*y/n-1
  const t=Math.atan2(dy,dx)
  const r=Math.hypot(dx,dy)*(1.21+.11*Math.cos(8*t)+.13*Math.sin(5*t)+.19*rng())
  data[i]=255;data[i+1]=255-155*Math.min(1,r);data[i+2]=231*Math.exp(-3.4*r)
  data[i+3]=255*Math.max(0,1-r)**2.6
 }
 const map=new T.DataTexture(data,n,n)
 map.colorSpace=T.SRGBColorSpace;map.magFilter=T.LinearFilter;map.minFilter=T.LinearFilter;map.needsUpdate=true
 const m=new T.MeshBasicMaterial({map,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false})
 m.forceSinglePass=true
 const plane=new T.PlaneGeometry(1,1)
 for(let j=0;j<5;j++){
  const plume=new T.Mesh(plane,m)
  if(j===0)plume.scale.setScalar(.35)
  else{
   const a=j*1.571+.17*rng(),len=.14+rng()*.11
   plume.position.set(len*.26*Math.cos(a),len*.26*Math.sin(a),-.023)
   plume.rotation.set(0,.27,a,'ZXY')
   plume.scale.set(len,.089,.1)
  }
  flare.add(plume)
 }
 return {flare,glow:m}
}
