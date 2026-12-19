// Fixed input trial. V1 passes the two planes with sprint already established.
// Hold the physical camera constant. Compare apparent widths as an additional in-sample check.
import {writeFileSync} from 'node:fs'
import {control,player} from '../sim/controller.ts'
import {K,idle,tune,dt} from '../sim/tuning.ts'
import {portals} from '../map/measurements.ts'
const at=(id:string)=>portals.find(p=>p.id===id)!
const from=at('salon arch'),to=at('Wsleep')
const measured=[[1159,43],[1166,57],[1169,66],[1172,85],[1175,122],[1176,139],[1177,160],[1178,205],[1179,252],[1180,310],[1181,440]]
const f=180/Math.tan(Math.PI*tune.fov/360)
const original=tune.run
const report=['index,speed_m_s,observed_px,distance_m,estimated_px,residual_px']
for(const speed of new Set([6.25,original])){
 tune.run=speed
 const p=Object.assign(player(0),{x:from.at-2.25,z:from.c})
 const u={...idle,held:K.run,z:1,yaw:Math.PI/2}
 let begin=-1,end=-1
 const xs:number[]=[]
 for(let j=0;j<300;j++){
  const x=p.x
  control(p,u)
  xs.push(x)
  if(x<=from.at&&p.x>=from.at)begin=j+(from.at-x)/(p.x-x)
  if(x<=to.at&&p.x>=to.at){end=j+(to.at-x)/(p.x-x);break}
 }
 const secs=(end-begin)*dt
 console.log({speed,secs,errorPercent:100*(secs/(27/30)-1)})
 const errs=[]
 for(const [j,w] of measured){
  const t=begin+(j-1156)/30/dt,k=Math.floor(t)
  const x=xs[k]+(xs[k+1]-xs[k])*(t-k)
  const width=to.width*f/(to.at-x)
  errs.push(Math.abs(width-w))
  report.push([j,speed,w,(to.at-x).toFixed(3),width.toFixed(1),(width-w).toFixed(1)].join(','))
 }
 console.log({median:errs.sort((a,b)=>a-b)[5],worst:errs[10]})
}
if(process.argv[2])writeFileSync(process.argv[2],report.join('\n')+'\n')
