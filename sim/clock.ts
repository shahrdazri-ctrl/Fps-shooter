import {dt} from './tuning.ts'

// requestAnimationFrame time and event.timeStamp share a time origin.
// Throw away the oldest part of an excessive stall, keeping the latest 125 ms.
export class TickClock{
 private last=0
 private bank=0
 dropped=0
 get alpha(){return this.bank/dt}
 reset(now:number){this.last=now;this.bank=0}
 advance(now:number,step:(cut:number,last:boolean)=>void){
  const elapsed=Math.max(0,now-this.last)/1000
  this.last=Math.max(now,this.last)
  const seconds=Math.min(.125,elapsed)
  this.dropped+=elapsed-seconds
  this.bank+=seconds
  while(this.bank>=dt-1e-10){
   this.bank=Math.max(0,this.bank-dt)
   step(this.last-this.bank*1000,this.bank<dt-1e-10)
  }
 }
}
