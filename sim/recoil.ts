import type {Player} from './controller.ts'
import {dt,guns} from './tuning.ts'

// Angles in radians and times in seconds. The pattern modulates only
// the incremental impulse. Never write the user's look angles here.
export const recoil=[
 {first:1.29,sustain:.92,yaw:[.17,-.19,.31,.08,-.35,-.28,.28,.31],noise:.092,
  aimed:.74,move:.088,aimCone:.003,bloom:.038,reset:.22,delay:.016,k:229,damping:23,returnX:10.5,
  bump:.061,back:.028,bank:.019,decay:24},
 {first:1.14,sustain:1,yaw:[.13],noise:.084,aimed:.86,move:.15,aimCone:0,
  bloom:0,reset:.5,delay:.051,k:157,damping:21,returnX:6.5,bump:.138,back:.047,bank:.046,decay:14},
 {first:1.23,sustain:.96,yaw:[-.21,.13,.24,-.13],noise:.11,aimed:.78,move:.11,aimCone:.006,
  bloom:.052,reset:.29,delay:.025,k:215,damping:22,returnX:8.6,bump:.18,back:.037,bank:.038,decay:19}
]
export function relax(p:Player){
 const r=recoil[p.slot]
 if(p.age>r.reset)p.shots=0
 if(p.age<r.delay)return
 p.kickV-=dt*(r.k*p.kick+r.damping*p.kickV)
 p.kick+=dt*p.kickV
 p.sway*=Math.exp(-dt*r.returnX)
}
export function cone(p:Player,ads:number){
 const i=p.slot,r=recoil[i]
 const moving=r.move*Math.min(9,Math.hypot(p.vx,p.vz))
 return guns[i].spread*(1-(1-r.aimCone)*ads)*(1+moving+Math.min(p.shots,12)*r.bloom)
}
export function react(p:Player){
 const r=recoil[p.slot],n=p.shots-1
 const magnitude=guns[p.slot].kick*(n?r.sustain:r.first)*(1-(1-r.aimed)*p.ads)
 p.kick+=magnitude*.59;p.kickV+=magnitude*9
 p.sway+=magnitude*(r.yaw[n%r.yaw.length]+r.noise*Math.sin(p.serial*2.21+p.life))
}
export function reaction(p:Player){
 const r=recoil[p.slot],power=Math.exp(-p.age*r.decay)
 return {power,roll:r.bank*power*Math.sin(p.serial*2.21),rise:r.bump*power,pull:r.back*power}
}
