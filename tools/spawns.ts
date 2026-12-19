// Keep player, orientation, fight and repeat draws independent of the selection code.
import {spawns} from '../sim/spawn.ts'
import {Match} from '../sim/match.ts'
import {eye,delta} from '../sim/controller.ts'
import {clear,support} from '../physics/world.ts'
import {nearest,line,dist} from '../sim/nav.ts'

const m=new Match(),s=m.state
let seed=Number(process.env.SEED)||883
const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const points=spawns.filter(p=>p.y>-.3&&clear(p.x,p.y,p.z,1.8,.35)&&nearest(p))
console.log('trial,team,x,z,visible,facing,shooting,nearest,ally,hazard,repeated,clear,links')
for(let i=0;i<(Number(process.env.COUNT)||2400);i++){
 const p=s.players[i%12],others=s.players.filter(q=>q!==p),pool=points.slice()
 const one=()=>pool.splice(Math.floor(rnd()*pool.length),1)[0]
 for(const q of others){
  const point=one()
  const yaw=Math.atan2(-point.x,point.z)+(rnd()-.5)*2.8
  Object.assign(q,point,{hp:100,age:rnd()<.41?rnd()*.27:10,hurt:rnd()<.17?.2:10,yaw,bodyYaw:yaw})
 }
 s.tick+=30
 m.recent=m.recent.slice(-18)
 const hazard=one()
 m.recent.push({point:hazard,time:s.tick-12})
 const last=m.recent.at(-2)?.point
 m.spawn(p)
 const enemy=others.filter(q=>q.team!==p.team)
 const seen=enemy.filter(q=>line(eye(q),eye(p))||line(eye(q),{...eye(p),y:p.y+1.03}))
 const facing=seen.filter(q=>Math.abs(delta(q.yaw,Math.atan2(p.x-q.x,q.z-p.z)))<1.1)
 const min=(same:boolean)=>Math.min(...others.filter(q=>(q.team===p.team)===same).map(q=>dist(p,q)))
 const valid=+(clear(p.x,p.y,p.z,p.h,.35)&&Math.abs(support(p.x,p.z,.15)-p.y)<1e-6)
 console.log([i,p.team,p.x,p.z,seen.length,facing.length,facing.filter(q=>q.age<.3).length,+min(false).toFixed(3),+min(true).toFixed(3),+(dist(p,hazard)<2),+(!!last&&dist(p,last)<1.3),valid,nearest(p)?.links.length].join(','))
}
