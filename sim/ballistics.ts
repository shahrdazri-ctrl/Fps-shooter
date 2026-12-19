import {aim,type Player} from './controller.ts'
import type {Hit} from '../physics/world.ts'
export function shotKey(round:number,p:Player,serial=p.serial){
 return [round,p.id,p.life,serial].join('/')
}
// Two samples from one shot's own stream. Bot count, particle emission
// and spawn selection cannot perturb the authoritative cone.
export function shotDirection(key:string,p:Player){
 let seed=1779033703
 for(let i=0;i<key.length;i++)seed=Math.imul(seed^key.charCodeAt(i),3432918353)
 const sample=()=>{
  seed=(seed+0x6D2B79F5)|0
  let x=Math.imul(seed^seed>>>15,seed|1)
  x^=x+Math.imul(x^x>>>7,x|61)
  return ((x^x>>>14)>>>0)/4294967296
 }
 const f=Math.sqrt(sample())*p.spread,a=sample()*2*Math.PI
 return aim(p.yaw+p.sway+Math.cos(a)*f,p.pitch+p.kick+Math.sin(a)*f)
}
export function contact({nx,ny,nz,box}:Hit){
 const d=Math.hypot(nx,ny,nz)||1
 return {material:box.mat,normal:{x:nx/d,y:ny/d,z:nz/d}}
}
