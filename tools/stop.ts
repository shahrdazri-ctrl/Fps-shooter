// V1 balcony with a stationary shooting interval. The movement input is
// inferred, never known. Compare distance over the same LK window as ground.py.
import {readFileSync,writeFileSync} from 'node:fs'
import {player,control} from '../sim/controller.ts'
import {K,idle,dt} from '../sim/tuning.ts'
const data=readFileSync('docs/reference/ground.csv','utf8').trim().split('\n').slice(1).map(line=>{
 const [scene,start,end,,f,,,,,,,,,, ,speed,quality]=line.split(',')
 return {scene,start:+start,end:+end,f:+f,speed:+speed,valid:quality==='retained'}
})
const report=['scene,setup,start,end,focal_px,estimated_m_s,simulated_m_s,error_m_s,travel_m,release_frame']
function median(a:number[]){a=a.slice().sort((a,b)=>a-b);return (a[a.length>>1]+a[(a.length-1)>>1])/2}
const setup=process.env.NAME??'current'
const release=+(process.env.STOP??1411)
for(const scene of ['terrace','landing']){
 const balcony=scene==='terrace'
 const begin=balcony?1401:229,end=balcony?1429:248
 // Flat, clear paths at least two metres from the first obstacle.
 // Express the visible continuation in the player's local reference frame.
 const p=Object.assign(player(0),{x:balcony?1.56:-11,z:balcony?11.266:-7.13,y:balcony?-.045:0,ads:1})
 const move=balcony?-.45:.784,yaw=balcony?-Math.PI/2-move:Math.PI/2-move
 const path:number[]=[]
 let travelled=0,stopped=Infinity
 for(let k=-60;k<=4*(end-begin);k++){
  const frame=begin+k/4,held=!balcony||frame<release
  if(k>=0)path[k]=travelled
  const x=p.x,z=p.z
  control(p,{...idle,yaw,x:held?Math.sin(move):0,z:held?Math.cos(move):0,held:K.aim})
  if(k>=0)travelled+=Math.hypot(p.x-x,p.z-z)
  if(!held&&!p.vx&&!p.vz&&stopped===Infinity)stopped=frame+.25
 }
 for(const f of [270,300,330]){
  const rows=data.filter(q=>q.scene===scene&&q.f===f&&q.valid&&q.start>=begin&&q.end<=end)
  let abs=0,max=0
  for(const q of rows){
   const a=4*(q.start-begin),b=4*(q.end-begin)
   const sim=(path[b]-path[a])/((b-a)*dt),err=sim-q.speed
   abs+=Math.abs(err);max=Math.max(max,Math.abs(err))
   report.push([scene,setup,q.start,q.end,f,q.speed,sim.toFixed(4),err.toFixed(4),path[b].toFixed(4),balcony?release:''].join(','))
  }
  const sustained=rows.filter(q=>!balcony||q.start<=1410)
  console.log(scene,f,rows.length,'median speed',median(sustained.map(q=>q.speed)).toFixed(3),'MAE / worst',(abs/rows.length).toFixed(3),max.toFixed(3),'stop',stopped,'travel',travelled.toFixed(3))
 }
}
if(process.argv[2])writeFileSync(process.argv[2],report.join('\n')+'\n')
