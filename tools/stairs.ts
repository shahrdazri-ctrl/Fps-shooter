// Reproducible two-flight drive. Yaw follows the turn on the half landing.
// The takeoff sweep uses one unmodified grounded state at the upper door.
import {steps,stairs} from '../map/measurements.ts'
import {K,idle,type Input} from '../sim/tuning.ts'
import {control,eye,player,type Player} from '../sim/controller.ts'
import {clear} from '../physics/world.ts'
import {pathToFileURL} from 'node:url'

export function climb(tick:number):Input{
 const yaw=tick<79?0:tick<105?Math.PI/2:Math.PI
 return {...idle,seq:tick+1,z:1,held:K.run,yaw}
}
export function climbStart(){
 return Object.assign(player(0),{x:steps.l,z:-6.48,pitch:0})
}
export const exitTick=216
export function apex(){
 const p=climbStart()
 for(let tick=0;tick<exitTick;tick++)control(p,climb(tick))
 return p
}
export function attempt(initial:Player,delay:number,veer:number,save?:(tick:number,p:Player)=>void){
 const p=structuredClone(initial)
 let jump=0,contact=0,peak=0,resumed=0,uncovered=0,maxEye=0,worst=0
 for(let i=0;i<delay+185;i++){
  const old=eye(p)
  if(i===delay)jump=p.z
  control(p,{...climb(i+exitTick),yaw:Math.PI-(i>=delay?veer:0),press:i===delay?K.jump:0})
  peak=Math.max(peak,p.outside)
  if(i===delay)contact=p.vy
  if(!clear(p.x,p.y,p.z,p.h,.315))uncovered++
  const e=eye(p)
  maxEye=Math.max(maxEye,e.y)
  worst=Math.max(worst,Math.abs(e.y-old.y))
  save?.(i+exitTick,p)
  if(!p.outside&&!resumed)resumed=i
  if(p.y< -2||p.outside>=stairs.limit||p.ground&&p.z> -4.35&&!p.outside)break
 }
 const land=p.ground&&p.z> -4.35&&!p.outside
 const band=land?p.z>2.54?'south':p.z< -2.54?'north':'balcony':p.outside>=stairs.limit?'timeout':'miss'
 return {delay,veer,jump,contact,band,x:p.x,y:p.y,z:p.z,peak,resumed,uncovered,maxEye,worst}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const p=apex()
 let header=false
 for(let d=0;d<46;d++)for(let j=-9;j<=9;j++){
  const sample=attempt(p,d,j*.122)
  if(!header){header=true;console.log(Object.keys(sample).join(','))}
  console.log(Object.values(sample).map(v=>typeof v==='number'?+v.toFixed(5):v).join(','))
 }
}
