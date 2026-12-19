import * as T from 'three'
import {lamps} from '../map/lights.ts'

// Optical veiling around the brightest sources. Transparent depth-tested
// sprites stay out of the history and the weapon pass.
export class Practicals extends T.Group{
 readonly bulbs:T.Sprite[]=[]
 constructor(){
  super()
  const n=96,texels=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const r=Math.hypot(x+.5-n/2,y+.5-n/2)/(n/2)
   const i=(y*n+x)*4
   texels[i]=texels[i+1]=texels[i+2]=255
   texels[i+3]=Math.round(255*Math.max(0,1-r)**2.52)
  }
  const map=new T.DataTexture(texels,n,n)
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearFilter;map.needsUpdate=true
  for(const [x,y,z,,power] of lamps){
   if(y<2||power<.5)continue
   const mat=new T.SpriteMaterial({map,color:0xffefd5,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false})
   const glow=new T.Sprite(mat)
   glow.position.set(x,y+.02,z)
   const breadth=.61+power*.712
   glow.scale.set(breadth,breadth,1)
   glow.userData.energy=.156+power*.181
   this.bulbs.push(glow);this.add(glow)
  }
 }
 step(cam:T.Camera,weight:number){
  this.visible=weight>0
  for(const bulb of this.bulbs){
   const d=cam.position.distanceToSquared(bulb.position)
   bulb.visible=d<86&&d>.35
   if(bulb.visible)bulb.material.opacity=weight*bulb.userData.energy*(1-T.MathUtils.smoothstep(d,15,86))
  }
 }
}
