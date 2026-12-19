import {Match} from '../sim/match.ts'
import {broadcast} from '../server/wire.ts'
import {deflateRawSync} from 'node:zlib'
import assert from 'node:assert/strict'
const m=new Match(),ids=m.state.players.map(p=>p.id)
for(const p of m.state.players)p.bot=true
const ms:number[][]=[[],[]],bytes=[0,0,0],frames=360
for(let n=0;n<frames+60;n++){
 for(let j=0;j<4;j++)m.step(new Map())
 const s=m.state,events=m.events
 const legacy=()=>ids.map(id=>JSON.stringify({id,s,events,ack:n},(_k,v)=>typeof v==='number'&&!Number.isInteger(v)?Math.round(v*100000)/100000:v))
 const exact=()=>{
  const encode=broadcast(s,events)
  return ids.map(id=>encode(id,n))
 }
 for(const i of n%2?[0,1]:[1,0]){
  const start=performance.now()
  const chunks=i===0?legacy():exact()
  const msFrame=performance.now()-start
  if(n<60)continue
  ms[i].push(msFrame)
  const frame=chunks[0]
  bytes[i]+=Buffer.byteLength(frame)
  if(i===1){
   bytes[2]+=deflateRawSync(frame,{level:2}).length
   const decoded=JSON.parse(chunks[11])
   assert.deepEqual(decoded,JSON.parse(JSON.stringify({frame:0,id:11,ack:n,s,events})))
  }
 }
 m.events=[]
}
for(const [i,samples] of ms.entries()){
 samples.sort((a,b)=>a-b)
 console.log(i?'shared':'per client',samples.length,'frames ×',ids.length,'players, serialize ms p50 p95 p99',...[.5,.95,.99].map(q=>+samples[Math.floor(frames*q)].toFixed(4)))
}
console.log('mean bytes per update, first seat, legacy / shared / raw deflate 2 estimate',bytes.map(total=>Math.round(total/frames)))
