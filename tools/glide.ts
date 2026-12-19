// Controlled approaches to the west bedroom. Timings refer to visible changes,
// not knowledge of a player's button presses. Replay from repo root with tsx.
import {readFileSync,writeFileSync} from 'node:fs'
import {player,control} from '../sim/controller.ts'
import {K,idle,tune,dt} from '../sim/tuning.ts'
import {portals} from '../map/measurements.ts'
const gate=portals.find(p=>p.id==='salon arch')!
const bed=portals.find(p=>p.id==='Wsleep')!
const src=readFileSync('docs/reference/eyeline.csv','utf8').trim().split('\n').slice(1).map(r=>r.split(','))
const report=['source,index,time_s,speed_m_s,x_m,phase,ads,estimated_m,eye_m,error_m,status']
for(const trial of ['rush','slide','repeat']){
 const file=trial==='slide'?'V2':'V1',repeat=trial==='repeat'
 const slide=file==='V2'
 const first=repeat?5501:slide?1130:1151,enter=repeat?5507:slide?1136.5:1156,leave=repeat?NaN:slide?1167.5:1183
 const lag=+(process.env.LAG??1133.5)
 const speed=tune.run*(repeat?.93:1)
 const p=Object.assign(player(0),{x:gate.at-(enter-first)*speed/30,z:gate.c,vx:speed,sprint:true,rush:1,slot:repeat?1:0,eye:tune.eye[0],bodyYaw:Math.PI/2})
 let start=-1,end=-1
 let low=3
 const errs:number[]=[]
 for(let k=0;k<240;k++){
  const frame=first+k/4
  const yaw=Math.PI/2
  const u={...idle,yaw,z:1,press:slide&&frame===lag?K.slide:0,held:(!slide||frame<1142||frame>=1147)?K.run:K.aim}
  const x=p.x
  const row=src.find(r=>r[0]===file&&+r[1]===frame)
  if(row){
   if(repeat&&frame===5528)console.log('Bedroom depth at 5528',bed.at-x)
   const v=Number(row[10]),err=p.eye-v
   if(row[12]==='estimate')errs.push(Math.abs(err))
   report.push([file,frame,((frame-enter)/30).toFixed(4),p.vx.toFixed(3),x.toFixed(3),p.slide?'slide':p.sprint?'sprint':'stand',p.ads.toFixed(3),v,p.eye.toFixed(4),err.toFixed(4),row[12]].join(','))
  }
  low=Math.min(low,p.eye)
  control(p,u)
  if(x<=gate.at&&p.x>=gate.at)start=k+(gate.at-x)/(p.x-x)
  if(x<=bed.at&&p.x>=bed.at){end=k+(bed.at-x)/(p.x-x);break}
 }
 if(start<0||end<0)throw Error('Did not pass through the gallery')
 const t=(end-start)*dt
 errs.sort((a,b)=>a-b)
 console.log(trial,JSON.stringify({trials:errs.length,travel:t,target:(leave-enter)/30,framesOff:30*t-(leave-enter),lowest:low,median:(errs[(errs.length-1)>>1]+errs[errs.length>>1])/2,worst:errs.at(-1)}))
}
if(process.argv[2])writeFileSync(process.argv[2],report.join('\n')+'\n')
