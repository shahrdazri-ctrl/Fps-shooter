// Reproduce three V6 roof crossings with ordinary player commands.
// Inputs depend on the same nearby landmarks in each mirror direction.
import {pathToFileURL} from 'node:url'
import {writeFileSync} from 'node:fs'
import {control,player} from '../sim/controller.ts'
import {K,idle,dt} from '../sim/tuning.ts'
import {clear,support} from '../physics/world.ts'
const headings=['side,band,tick,seconds,x,y,z,yaw,eye,h,ground,tuck,vx,vz,input_x,input_z,jump']
const baseline=[.54,-1.10,.396,.41,.68]
export function crossCourt(side=1,edge=1,climb=false,keys=false,knobs=baseline,route?:string[],log=false){
 const [first,second,near,far,turn]=knobs
 const p=Object.assign(player(0),{x:5*side,y:0,z:0,yaw:-side*Math.PI/2,vx:-6.1*side,vz:4.18*edge,sprint:true,rush:1,age:2})
 let phase=0,wait=0
 const ticks=[],via:string[]=[]
 let lost=false
 for(let j=0;j<800;j++){
  const x=p.x*side,z=p.z*edge
  if(x<=-5)return {time:+(j*dt).toFixed(4),ticks,via,lost}
  if(p.y<-.65)break
  let jump=false
  let vx=0,vz=0
  if(phase===0){
   vx=Math.max(near,Math.min(.84,(x-3.99)*1.2));vz=1
   if(z>=(climb?1.913:first)){jump=true;phase=1}
  }else if(phase===1){
   vx=near;vz=1
   if(z>=2.53||!p.mantle&&p.ground&&j-wait>83&&z<2.45)phase=2
  }
  if(phase===2){
   vx=1;vz=Math.max(-.6,Math.min(1,(3.86-z)*1.86-p.vz*edge*.162))
   if(x<turn&&p.ground)phase=3
  }
  if(phase===3){
   if(climb){
    vx=Math.max(-.9,Math.min(1,(x+4.028)*1.9+p.vx*side*.22))
    vz=x>-3.63?Math.min(1,Math.max(-.34,(3.35-z)*1.3)):-1
    if(z<=3.06&&x< -3.66){jump=true;phase=4}
   }else{
    vx=1;vz=-far
    if(x<=second&&p.ground){jump=true;phase=4}
   }
  }else if(phase===4){
   vx=Math.max(-.75,Math.min(1,(x+4.18)*2+p.vx*side*.207))
   vz=-1
   if(z<.72)phase=5
  }
  if(phase===5){vx=1;vz=-1.85*z-p.vz*edge*.16}
  const desired=Math.atan2(-side*vx,-edge*vz)
  const diff=Math.atan2(Math.sin(desired-p.yaw),Math.cos(desired-p.yaw))
  const yaw=keys?p.yaw+Math.max(-.088,Math.min(.088,diff)):Math.atan2(-side*Math.max(2,5+x),p.z*.93)
  const right=-side*vx*Math.cos(yaw)+edge*vz*Math.sin(yaw)
  const forward=-side*vx*Math.sin(yaw)-edge*vz*Math.cos(yaw)
  const length=Math.max(1,Math.hypot(right,forward))
  const axis=keys?0:right/length,move=keys?1:forward/length
  const was=p.ground
  control(p,{...idle,yaw,x:axis,z:move,held:K.run,press:jump?K.jump:0})
  if(!clear(p.x,p.y,p.z,p.h-.001,.319)||!clear(p.x,p.y,p.z,p.eye+.072,.072))lost=true
  if(!climb&&route)route.push([side,edge,j+1,(j+1)*dt,p.x,p.y,p.z,p.yaw,p.eye,p.h,+p.ground,p.tuck||0,p.vx,p.vz,axis,move,+jump].map(n=>+n.toFixed(6)).join(','))
  if(jump){wait=j;via.push(p.mantle?'climb':'jump')}
  if(jump||was!==p.ground)ticks.push(j)
  if(log&&(jump||!(j%12)||was!==p.ground))console.log(j,phase,...[p.x,p.y,p.z,p.vx,p.vz,p.eye,support(p.x,p.z,p.y+.05)].map(v=>+v.toFixed(2)),p.mantle?'climb':p.ground?'floor':'air')
  if(j-wait>365)break
 }
 return {time:Infinity,ticks,via,lost,end:[p.x,p.y,p.z]}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const keys=!!process.env.KEYS
 const knobs=process.env.CONFIG?.split(',').map(Number)??baseline.slice()
 const route=headings.slice()
 if(process.env.SWEEP){
  const hits=[];let total=0
  for(const first of [.32,.54,.70,.94])for(const second of [-1.8,-1.4,-1.1,-.8,-.5,-.2,.2])for(const near of [.12,.25,.396])for(const far of [.41,.6,.78,1.1])for(const turn of [-1.37,-.82,-.35,.21,.68,1.38]){
   if(second>turn)continue
   knobs.splice(0,5,first,second,near,far,turn)
   total++;const r=crossCourt(1,1,false,keys,knobs)
   if(!r.lost&&r.time<5&&r.via.join()==='jump,jump')hits.push({c:knobs.slice(),...r})
  }
  hits.sort((a,b)=>a.time-b.time)
  console.log('trials',total,'count',hits.length,'fast',hits.slice(0,3),'median',hits[Math.floor(hits.length/2)])
 }else for(const c of [true,false])for(const side of [1,-1])for(const edge of [1,-1]){
  if(process.env.CLIMB&&(!c||side<0||edge<0))continue
  console.log({c,side,edge,...crossCourt(side,edge,c,keys,knobs,route,!!process.env.TRACE&&side===1&&edge===1)})
 }
 if(process.argv[2])writeFileSync(process.argv[2],route.join('\n')+'\n')
}
