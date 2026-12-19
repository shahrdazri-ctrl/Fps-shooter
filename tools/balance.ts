// Reproducible short-round comparison across different first lives and spawn points.
import {Match} from '../sim/match.ts'
import {rules} from '../sim/tuning.ts'
import {room} from '../map/measurements.ts'

const count=Number(process.env.COUNT)||48, score=Number(process.env.LIMIT)||10
const start=Number(process.env.SEED)||9742
const wins=[0,0],frags=[0,0],first=[0,0],rapid=[0,0],places:Record<string,number>={}
const times:number[]=[],initial:number[]=[],delays:number[]=[]
for(let j=0;j<count;j++){
 const m=new Match({...rules,limit:score})
 const seed=start+j
 m.seed=seed;m.restart()
 const s=m.state,p=s.players[0]
 p.bot=true
 const attacks:number[]=[],downs:number[]=[],born=s.players.map(()=>0),life=s.players.map(q=>q.life)
 const regions=new Set<string>()
 let kill=0
 const u=new Map()
 for(let i=0;!s.over;i++){
  m.step(u)
  for(const q of s.players)if(q.life!==life[q.id]){life[q.id]=q.life;born[q.id]=s.tick}
  for(const e of m.events){
   if(e.by===0&&e.type==='shot')attacks.push(i)
   if(e.type==='down'){
    if(e.by===0)downs.push(i)
    const elapsed=(s.tick-born[e.by])/120
    if(elapsed<2)rapid[e.by%2]++
    if(!kill){initial.push(s.tick/120);first[1-e.by%2]++;kill++}
    const key=room(e.x,e.z)
    places[key]=(places[key]||0)+1
   }
  }
  regions.add(room(p.x,p.z))
  m.events=[]
 }
 if(downs.length)delays.push(downs[0]/120)
 times.push(s.tick/120)
 wins[+(s.scores[1]>s.scores[0])]++;frags[0]+=s.scores[0];frags[1]+=s.scores[1]
 if(process.env.VERBOSE)console.log(JSON.stringify({seed,tick:s.tick,scores:s.scores,frags:p.frags,deaths:p.deaths,attacks:attacks.length,first:attacks[0],last:attacks.at(-1),downs,regions:[...regions]}))
}
const median=(a:number[])=>a.sort((a,b)=>a-b)[a.length>>1]
console.log(JSON.stringify({count,start,score,wins,frags,first,rapid,places,median:median(times),firstDeath:median(initial),firstPOVDeath:median(delays)}))
