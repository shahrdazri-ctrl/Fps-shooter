import {between} from '../presentation/interpolate.ts'
import {control} from '../sim/controller.ts'
import {type State,type Event} from '../sim/match.ts'
import type {Input} from '../sim/tuning.ts'
export class Remote {
 socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/match')
 pending:Input[]=[]
 send:Input[]=[]
 id=-1
 s?:State
 events:Event[]=[]
 prior?:State
 received=0
 ack=0
 constructor(disconnect:()=>void){
  this.socket.onclose=disconnect
  this.socket.onmessage=({data})=>{
   const {s,id,ack,events}=JSON.parse(data) as {s:State,id:number,ack:number,events:Event[]}
   this.id=id;this.ack=ack
   const p=s.players[id]
   if(this.s?.round!==s.round||this.s.players[id].life!==p.life||p.hp<=0){this.pending=[];this.send=[]}
   else this.pending=this.pending.filter(u=>u.seq>ack)
   this.events.push(...events)
   this.prior=this.s;this.s=s;this.received=performance.now()
   if(p.hp>0&&!s.over)for(const u of this.pending)control(p,u)
  }
 }
 predict(u:Input){
  if(!this.s||this.s.over)return
  const p=this.s.players[this.id]
  if(!p.hp)return
  if(this.pending.length<48){this.pending.push(u);this.send.push(u);control(p,u)}
 }
 flush(){
  if(this.send.length&&this.s&&this.socket.readyState===1){
   this.socket.send(JSON.stringify({round:this.s.round,life:this.s.players[this.id].life,cmds:this.send}));this.send=[]
  }
 }
 render(now:number){
  const s=this.s!,prev=this.prior
  if(!prev||prev.round!==s.round)return s
  const a=Math.min(1,Math.max(0,(now-this.received)/35))
  return {...s,players:s.players.map((p,i)=>{
   const q=prev.players[i]
   if(i===this.id||!q||q.life!==p.life)return p
   return between(q,p,a)
  })}
 }
 close(){this.socket.onclose=null;this.socket.close()}
}
