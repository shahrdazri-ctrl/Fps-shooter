// L-shaped crawl, both directions. Local coordinates are fixed by the two
// wall planes, crawl speed by the earlier V1 approach. No source texture.
import {writeFileSync} from 'node:fs'
import {control,player} from '../sim/controller.ts'
import {idle,tune as t,dt} from '../sim/tuning.ts'
import {portals} from '../map/measurements.ts'
const bed=portals.find(p=>p.id==='east crawl')!,study=portals.find(p=>p.id==='dark crawl')!
const out=['direction,tick,seconds,x,y,z,yaw,pitch,stance,speed,forward,strafe']
for(const back of [0,1]){
 const p=player(0)
 Object.assign(p,{stance:2,want:2,eye:t.eye[2],h:t.height[2]},
  back?{x:study.c,z:study.at,yaw:Math.PI,bodyYaw:Math.PI,vz:t.crawl}:{x:bed.at,z:bed.c,yaw:Math.PI/2,bodyYaw:Math.PI/2,vx:t.crawl})
 const centre=back?bed.c-study.at:study.c-bed.at
 const start=p.yaw,sign=back?1:-1
 const offset=()=>back?bed.at-p.x:study.at-p.z
 let last=offset()
 for(let k=0;k<300;k++){
  const time=k*dt
  const dist=t.crawl*time
  const a=Math.max(0,Math.min(1,(dist-centre+.24)/.31))
  const yaw=start+sign*Math.PI*.5*Math.max(0,Math.min(1,(dist-centre+1.17)/.944))
  const move=start+sign*Math.PI*.5*a
  const x=Math.sin(move-yaw),z=Math.cos(move-yaw)
  out.push([back,k,...[time,p.x,p.eye,p.z,yaw,0,p.stance,Math.hypot(p.vx,p.vz),z,x].map(v=>v.toFixed(5))].join(','))
  control(p,{...idle,x,z,yaw})
  const now=offset()
  if(now>=0&&last<0)console.log(back?'reverse':'forward','crossing seconds',(k-last/(now-last))*dt,'centre error',back?p.z-bed.c:p.x-study.c)
  if(now>.42)break
  last=now
 }
}
if(process.argv[2])writeFileSync(process.argv[2],out.join('\n')+'\n')
