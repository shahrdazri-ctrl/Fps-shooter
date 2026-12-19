import {Match} from '../sim/match.ts'
import {room} from '../map/measurements.ts'
import {clear} from '../physics/world.ts'
import {dt} from '../sim/tuning.ts'
const match=new Match()
match.state.players[0].bot=true
const count=new Map(),rooms=new Set(),times:number[]=[]
let deaths=0,rounds=0,invalid=0,falls=0
for(let j=0;j<Math.round(600/dt);j++){
 const t=performance.now()
 match.step(new Map())
 times.push(performance.now()-t)
 for(const e of match.events){
 count.set(e.type,(count.get(e.type)??0)+1)
 if(e.type==='down'&&e.y<0)falls++
 }
 match.events=[]
 for(const p of match.state.players){
  rooms.add(room(p.x,p.z))
  if(p.hp&&p.ground&&!clear(p.x,p.y,p.z,p.h-.01,.315))invalid++
 }
 if(match.state.over||j===71999){
  console.log(j,match.state.scores,match.state.players.map(p=>p.deaths))
  deaths+=match.state.players.reduce((sum,p)=>sum+p.deaths,0)
  if(match.state.over){rounds++;match.restart()}
 }
}
times.sort((a,b)=>a-b)
console.log({count,rooms,rounds,deaths,falls,invalid,median:times[36000],p95:times[68400],p99:times[71280]})
