import {between} from '../presentation/interpolate.ts'
import {control,eye} from '../sim/controller.ts'
import {shotKey} from '../sim/ballistics.ts'
import type {State,Event} from '../sim/match.ts'
import {dt,type Input} from '../sim/tuning.ts'

export type Snapshot={s:State,id:number,ack:number,events:Event[]}

// This object only owns the state received on one socket. A new connection
// can take another seat, or join a server with a different round counter.
export class Prediction{
 pending:Input[]=[]
 send:Input[]=[]
 id=-1
 s?:State
 events:Event[]=[]
 prior?:State
 received=0
 ack=0
 private lastEvent=0
 private readonly cues=new Map<string,number>()
 receive({id,s,ack,events}:Snapshot,now:number){
  const prev=this.s
  if(prev&&(id!==this.id||s.round<prev.round||s.round===prev.round&&s.tick<prev.tick||ack<this.ack))return
  const p=s.players[id]
  this.id=id;this.ack=ack
  if(prev?.round!==s.round){
   this.events.length=0
   this.cues.clear()
  }
  if(prev?.round!==s.round||prev.players[id].life!==p.life||!p.hp||s.over){
   this.pending.length=this.send.length=0
  }else{
   let i=0
   while(i<this.pending.length&&this.pending[i].seq<=ack)i++
   if(i)this.pending.splice(0,i)
  }
  for(const e of events){
   if(e.id<=this.lastEvent)continue
   this.lastEvent=e.id
   // A local cue cannot create a tracer, hit or hit sound. Always keep
   // those from the server, including late confirmations on a killing tick.
   if(e.by===id&&e.type==='shot'&&e.shotId&&this.cues.delete(e.shotId))e.feedback='confirmed'
   this.events.push(e)
  }
  for(const [key,seq] of this.cues)if(ack-seq>120||p.life!==prev?.players[id].life)this.cues.delete(key)
  this.prior=prev;this.s=s;this.received=now
  // The replacement state is authoritative. Replay only outstanding
  // inputs. Leave the event callback disconnected during reconciliation.
  for(const u of this.pending)control(p,u)
 }
 get full(){return this.pending.length>=48}
 predict(u:Input){
  const s=this.s
  if(!s||s.over||this.full||u.seq<=(this.pending.at(-1)?.seq??this.ack))return
  const p=s.players[this.id]
  if(!p.hp)return
  this.pending.push(u);this.send.push(u)
  control(p,u,(type,q)=>{
   if(type!=='shot')return
   const key=shotKey(s.round,q)
   if(this.cues.has(key))return
   this.cues.set(key,u.seq)
   this.events.push({...eye(q),id:-u.seq,by:q.id,slot:q.slot,life:q.life,tick:s.tick+this.pending.length,
    type,shotId:key,feedback:'predicted'})
  })
 }
 render(now:number){
  const s=this.s!,prev=this.prior
  if(!prev||prev.round!==s.round||s.over)return s
  const interval=Math.min(80,Math.max(16,(s.tick-prev.tick)*dt*1000))
  const a=Math.min(1,Math.max(0,(now-this.received)/interval))
  return {...s,players:s.players.map((p,i)=>i===this.id?p:between(prev.players[i],p,a))}
 }
}
