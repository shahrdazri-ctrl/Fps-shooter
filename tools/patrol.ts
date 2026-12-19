import {Match} from '../sim/match.ts'
import {eye} from '../sim/controller.ts'
import {dist,line} from '../sim/nav.ts'
import {room} from '../map/measurements.ts'
import {dt,rules} from '../sim/tuning.ts'
const rounds=Number(process.env.COUNT)||6,first=Number(process.env.SEED)||9742
const graph:Record<string,number>={},areas:Record<string,number>={},block:Record<string,number>={}
const tally={rounds,first,ticks:0,shots:0,blocked:0,hits:0,reloads:0,open:0,eliminations:0,falls:0,firstTeam:0,secondTeam:0,live:0,free:0,stuck:0,worst:0,crawling:0,crouching:0,cover:0,screened:0,loading:0,exposed:0}
for(let j=0;j<rounds;j++){
 const m=new Match({...rules,limit:50})
 m.seed=first+j;m.restart()
 const s=m.state
 s.players[0].bot=true
 const subjects=s.players.map(p=>({x:p.x,y:p.y,z:p.z,life:p.life,since:0}))
 const u=new Map()
 while(!s.over){
  m.step(u)
  for(const e of m.events){
   if(e.type==='shot'){
    tally.shots++
    if(e.hit!==undefined)tally.hits++
    if(e.blocked){
     tally.blocked++
     const k=[room(e.x,e.z),Math.round(e.x),Math.round(e.z)].join('/')
     block[k]=(block[k]||0)+1
    }
   }
   if(e.type==='down'){tally.eliminations++;if(e.y<0)tally.falls++}
   if(e.type==='reload'){
    tally.reloads++
    const p=s.players[e.by]
    if(s.players.some(q=>q.team!==p.team&&q.hp>0&&line(eye(q),eye(p))))tally.open++
   }
  }
  m.events=[]
  if(s.tick%12)continue
  for(const p of s.players){
   const last=subjects[p.id],b=m.brains[p.id]
   if(p.hp){
    tally.live++
    const place=room(p.x,p.z)
    areas[place]=(areas[place]||0)+1
    if(p.stance===2&&!p.slide)tally.crawling++
    if(p.stance===1)tally.crouching++
    if(b.hide){
     tally.cover++
     if(!line(eye(p),b.hide.threat))tally.screened++
    }
    if(p.reload){
     tally.loading++
     if(s.players.some(q=>q.team!==p.team&&q.hp>0&&line(eye(q),eye(p))))tally.exposed++
    }
    if(!b.seen&&!p.reload&&!p.mantle&&!p.slide&&p.ground&&p.age>.2){
     tally.free++
     if(p.life===last.life&&dist(last,p)<.36){
      const length=(s.tick-last.since)*dt
      if(length>=1.5){
       tally.stuck++;tally.worst=Math.max(tally.worst,length)
       const k=[place,Math.round(p.x*2)*.5,Math.round(p.z*2)*.5].join('/')
       graph[k]=(graph[k]||0)+1
       if(process.env.VERBOSE&&length===1.5)console.log(j,s.tick,p.id,k,[p.x,p.z,p.y,p.stance,p.want,p.vx,p.vz,b.bridge,b.leap],b.route.slice(0,3).map(n=>[n.x,n.z,n.y,n.posture]))
      }
      continue
     }
    }
   }
   Object.assign(last,{x:p.x,y:p.y,z:p.z,life:p.life,since:s.tick})
  }
 }
 tally.ticks+=s.tick;tally.firstTeam+=s.scores[0];tally.secondTeam+=s.scores[1]
}
const top=(m:typeof graph)=>Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,16)
console.log(JSON.stringify(tally))
console.log('idle',JSON.stringify(top(graph)))
console.log('blocked',JSON.stringify(top(block)))
console.log('areas',JSON.stringify(areas))
