import {Prediction,type Snapshot} from './prediction.ts'
export class Remote extends Prediction{
 socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/match')
 constructor(disconnect:()=>void){
  super()
  this.socket.onclose=disconnect
  this.socket.onmessage=({data})=>{
   const packet=JSON.parse(data) as Snapshot&{frame:number}
   this.receive(packet,performance.now())
   if(packet.frame&&this.socket.readyState===1)this.socket.send(JSON.stringify({seen:packet.frame}))
  }
 }
 flush(){
  if(this.send.length&&this.s&&this.socket.readyState===1){
   this.socket.send(JSON.stringify({round:this.s.round,life:this.s.players[this.id].life,cmds:this.send}))
   this.send.length=0
  }
 }
 release(seq:number){
  if(!this.s||this.s.over||this.socket.readyState!==1)return
  this.pending.length=this.send.length=0
  this.socket.send(JSON.stringify({round:this.s.round,life:this.s.players[this.id].life,release:seq}))
 }
 restart(){
  if(this.s?.over&&this.socket.readyState===1)this.socket.send(JSON.stringify({restart:true,round:this.s.round}))
 }
 close(){this.socket.onclose=null;this.socket.onmessage=null;this.socket.close()}
}
