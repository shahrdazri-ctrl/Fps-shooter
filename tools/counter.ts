// A different recording and landmark. V0 grid samples. The near end of the
// counter is visible while the housing grows. These are not decoded indices.
import {writeFileSync} from 'node:fs'
import {player,control} from '../sim/controller.ts'
import {K,idle,tune} from '../sim/tuning.ts'
const views=[
 // end u, lip v, floor v, pitch and roll from tools/eyeline.py tilt
 [314,177,216,-.98,.78],[291,171,212,-1.11,1.52],[287,169,211,-1.37,1.11],
 [280,168,211,-2.30,1.37],[271,168,213,-2.49,.98],[263,169,216,-2.18,1.17],
 [268,170,218,-2.49,.86],[280,172,220,-3.1,.52],[290,172,220,-3.71,.48],
 [297,174,221,-3.75,.41],[302,176,226,-4.12,.29],[304,181,230,-3.8,.16],
 [287,185,237,-3.50,.13]
]
const rad=Math.PI/180,f=187
const report=['grid,time_s,edge_u,top_v,foot_v,pitch_deg,roll_deg,assumed_height,estimated_m,start_grid,eye_m,error_m']
for(const start of [58,60,62]){
 const p=Object.assign(player(0),{x:-19.6,z:-3.35,vz:-tune.run*.93,slot:1,rush:1,sprint:true,eye:tune.sprintEye})
 const errs:number[]=[]
 for(let tick=0;tick<=80;tick++){
  const j=58+tick/4
  const sample=views[j-65]
  if(sample){
   const [x,a,b,pitch,roll]=sample
   const slope=(v:number)=>Math.tan(Math.atan(((v-180)*Math.cos(roll*rad)-(x-320)*Math.sin(roll*rad))/f)-pitch*rad)
   const est=.99*slope(b)/(slope(b)-slope(a))
   report.push([j,(j*1001/30000).toFixed(7),...sample,.99,est.toFixed(4),start,p.eye.toFixed(4),(p.eye-est).toFixed(4)].join(','))
   errs.push(Math.abs(p.eye-est))
  }
  const yaw=Math.min(1,Math.max(0,(j-60)/11))*Math.PI/2
  control(p,{...idle,yaw,z:1,held:j>70?K.aim:K.run,press:j===start?K.slide:0})
 }
 errs.sort((a,b)=>a-b)
 console.log('Slide onset',start,'median / worst',errs[6],errs[12])
}
if(process.argv[2])writeFileSync(process.argv[2],report.join('\n')+'\n')
