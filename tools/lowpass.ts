// Yaw-corrected depth from the edges of one door, then a controlled approach
// using the actual controller. The source may be turning or letting go of input.
import {writeFileSync} from 'node:fs'
import {control,player} from '../sim/controller.ts'
import {idle,tune,dt} from '../sim/tuning.ts'
import {portals} from '../map/measurements.ts'
const door=portals.find(v=>v.id==='dark crawl')!
const f=180/Math.tan(Math.PI*tune.fov/360)
const readings:[string,number,number[][]][]=[
 ['pistol',5870,[[8,284,400],[8,277,398],[8,268,396],[8,262,391],[7,261,388],[5,258,393],[3,260,397],[0,260,405],[-2,259,408],[-3,255,409],[-4,251,414],[-5,246,421],[-6,242,428],[-8,238,435],[-10,234,445],[-13,232,459],[-15,231,479],[-19,231,501],[-23,229,543],[-27,228,580],[-30,225,640]]],
 ['automatic',7477,[[13,215,353],[13,209,354],[13,201,355],[13,191,356],[13,182,357],[13,171,358],[13,159,358],[13,144,359],[13,129,360],[13,111,361],[13,97,362],[13,88,363]]]
]
const report=['source,index,weapon,yaw_deg,left_px,right_px,depth_m,speed_m_s,simulated_depth_m,residual_m']
const current=tune.crawl
for(const [weapon,start,pairs] of readings){
 const depths=pairs.map(([a,l,r])=>{
  const tangent=(u:number)=>Math.tan(a*Math.PI/180+Math.atan((u-320)/f))
  return door.width/(tangent(r)-tangent(l))
 })
 const mean=(depths.length-1)/2
 const slope=depths.reduce((s,d,i)=>s+(mean-i)*d,0)/depths.reduce((s,_,i)=>s+(mean-i)**2,0)
 console.log(weapon,'estimated normal speed',slope*30)
 for(const speed of new Set([1.21,current])){
  tune.crawl=speed
  const p=Object.assign(player(0),{x:door.c,z:door.at+depths[0],vz:-speed,slot:weapon==='pistol'?2:0,stance:2,want:2,h:tune.height[2],eye:tune.eye[2]})
  const errors:number[]=[]
  for(let j=0;j<depths.length;j++){
   const [yaw,l,r]=pairs[j],d=depths[j]
   const sim=p.z-door.at
   report.push(['V1',start+j,weapon,yaw,l,r,d.toFixed(4),speed,sim.toFixed(4),(sim-d).toFixed(4)].join(','))
   errors.push(Math.abs(sim-d))
   const angle=yaw*Math.PI/180
   for(let tick=0;tick<Math.round(1/30/dt);tick++)control(p,{...idle,x:-Math.sin(angle),z:Math.cos(angle),yaw:angle})
  }
  errors.sort((a,b)=>a-b)
  console.log({speed,median:(errors[(errors.length-1)>>1]+errors[errors.length>>1])/2,worst:errors.at(-1)})
 }
}
if(process.argv[2])writeFileSync(process.argv[2],report.join('\n')+'\n')
