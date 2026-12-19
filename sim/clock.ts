import {dt} from './tuning.ts'

// requestAnimationFrame time and event.timeStamp share a time origin.
// Preserve the last 125 ms by default. A visible, locked local game can
// recover up to half a second. Never run this recovery on a tab resume.
export class TickClock{
 private last=0
 private bank=0
 dropped=0
 get alpha(){return this.bank/dt}
 reset(now:number){this.last=now;this.bank=0}
 advance(now:number,step:(cut:number,last:boolean)=>void,foregroundLocal=false){
  const elapsed=Math.max(0,now-this.last)/1000
  this.last=Math.max(now,this.last)
  const seconds=Math.min(foregroundLocal?.5:.125,elapsed)
  this.dropped+=elapsed-seconds
  this.bank+=seconds
  while(this.bank>=dt-1e-10){
   this.bank=Math.max(0,this.bank-dt)
   step(this.last-this.bank*1000,this.bank<dt-1e-10)
  }
 }
}
