import {idle,type Input} from '../sim/tuning.ts'
import type {Player} from '../sim/controller.ts'
import type {Event} from '../sim/match.ts'

const idleLook=(p:Player)=>({...idle,yaw:p.yaw,pitch:p.pitch})
// One bounded stream per seat. The server processes at most one command
// per tick, regardless of the frequency or size of incoming batches.
export class Seat{
 ack=0
 queue:Input[]=[]
 last:Input
 received=0
 life:number
 seen=-Infinity
 id:number
 backlog:Event[]=[]
 sent=0
 accepted=0
 finalRound=-1
 // TCP can drain into a browser much faster than a slow rendering tab
 // can apply incoming snapshots. Count parsed packets, not OS writes.
 accept(n:number){
  if(Number.isSafeInteger(n)&&n>this.accepted&&n<=this.sent)this.accepted=n
 }
 get waiting(){return this.sent-this.accepted>=4}
 defer(events:Event[]){
  this.backlog.push(...events)
  if(this.backlog.length>128)this.backlog.splice(0,this.backlog.length-128)
 }
 constructor(p:Player){
  this.id=p.id;this.last=idleLook(p);this.life=p.life
 }
 reset(p:Player){
  this.life=p.life;this.ack=this.received;this.last=idleLook(p)
  this.queue.length=0;this.seen=-Infinity
 }
 receive(data:{round:number,life:number,cmds?:Input[],release?:number},round:number,p:Player,now:number){
  if(!p.hp||data.round!==round||data.life!==p.life)return
  if(p.life!==this.life)this.reset(p)
  if(data.release!==undefined&&Number.isSafeInteger(data.release)&&data.release>this.received){
   this.received=data.release;this.reset(p);return
  }
  if(!Array.isArray(data.cmds))return
  for(const u of data.cmds){
   if(!u||![u.seq,u.x,u.z,u.yaw,u.pitch,u.held,u.press,u.slot].every(Number.isFinite)
    ||!Number.isSafeInteger(u.seq)||u.seq<=this.received||Math.abs(u.yaw)>1e7||Math.abs(u.x)>1||Math.abs(u.z)>1
    ||!Number.isInteger(u.slot)||u.slot< -1||u.slot>2)continue
   this.received=u.seq;this.seen=now
   if(this.queue.length>=32)this.queue.shift()
   this.queue.push({seq:u.seq,x:u.x,z:u.z,yaw:u.yaw,pitch:u.pitch,held:u.held&1023,press:u.press&1023,slot:u.slot})
  }
 }
 next(p:Player,now:number){
  if(p.life!==this.life||p.hp<=0)this.reset(p)
  const u=this.queue.shift()
  if(u){this.last=u;this.ack=u.seq}
  else if(now-this.seen>100)this.last=idleLook(p)
  else if(this.last.slot!==-1||this.last.press!==0)this.last={...this.last,slot:-1,press:0}
  return this.last
 }
}
