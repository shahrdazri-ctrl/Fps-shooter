import {K,type Input} from './tuning.ts'

// All stamps are milliseconds on performance.timeOrigin. A queued mouse
// sample uses the ADS weight at the start of the tick it belongs to.
export type View={yaw:number,pitch:number,ads:number,slot:number}
type Trigger={time:number,key:string,down:boolean}
type Delta={time:number,dx:number,dy:number,sens:number,zoom:number}
type Wheel={time:number,step:number}
type Change=Trigger|Delta|Wheel
const flags:Record<string,number>={Sprint:K.run,Jump:K.jump,Crouch:K.low,Prone:K.prone,Reload:K.reload,Throw:K.throw,Slide:K.slide,Dive:K.dive,Fire:K.fire,Aim:K.aim}
const weapons=['Carbine','Rifle','Pistol']
function turn(target:{yaw:number,pitch:number},e:Delta,ads:number,slot:number){
 const gain=.00215*e.sens*(1-ads*(1-e.zoom*(slot===1?.51:1)))
 target.yaw+=e.dx*gain
 target.pitch=Math.max(-1.49,Math.min(1.49,target.pitch-e.dy*gain))
}
export class Commands {
 // HUD and free camera read live state. Physics reads only committed state.
 readonly live=new Set<string>()
 private readonly applied=new Set<string>()
 private events:Change[]=[]
 private first=0
 private seq=0
 private direction={yaw:0,pitch:0}
 readonly view:View={yaw:0,pitch:0,ads:0,slot:0}
 private lastTime=-Infinity
 reset(yaw=this.view.yaw,pitch=this.view.pitch,ads=this.view.ads,slot=this.view.slot){
  this.events.length=this.first=0
  this.live.clear();this.applied.clear()
  Object.assign(this.direction,{yaw,pitch})
  Object.assign(this.view,{yaw,pitch,ads,slot})
  this.lastTime=-Infinity
 }
 private append(e:Change){
  // Respect dispatch order if the OS gives two events equal times or a
  // late timestamp. No event can move back into an already committed tick.
  e.time=this.lastTime=Math.max(this.lastTime,e.time)
  this.events.push(e)
 }
 key(time:number,key:string,down:boolean,toggle=false){
  if(toggle){
   if(!down)return
   down=!this.live.has(key)
  }
  if(down===this.live.has(key))return
  if(down)this.live.add(key)
  else this.live.delete(key)
  this.append({time,key,down})
 }
 mouse(time:number,dx:number,dy:number,sens:number,zoom:number){
  if(!dx&&!dy)return
  const e={time,dx,dy,sens,zoom}
  this.append(e)
  turn(this.view,e,this.view.ads,this.view.slot)
 }
 wheel(time:number,direction:number){
  if(direction)this.append({time,step:Math.sign(direction)})
 }
 read(cut:number,ads:number,current:number):Input{
  let press=0,bits=0,slot=-1
  while(this.first<this.events.length&&this.events[this.first].time<=cut+1e-6){
   const e=this.events[this.first++]
   if('dx' in e)turn(this.direction,e,ads,current)
   else if('step' in e)slot=((slot<0?current:slot)+e.step+weapons.length)%weapons.length
   else if(e.down){
    this.applied.add(e.key)
    press|=flags[e.key]||0
    const index=weapons.indexOf(e.key)
    if(index>=0)slot=index
   }else this.applied.delete(e.key)
  }
  if(this.first===this.events.length)this.events.length=this.first=0
  else if(this.first>=64){this.events.splice(0,this.first);this.first=0}
  const keys=this.applied
  for(const key of keys)bits|=flags[key]||0
  return {seq:++this.seq,held:bits,press,slot,...this.direction,x:+keys.has('Right')-+keys.has('Left'),z:+keys.has('Forward')-+keys.has('Back')}
 }
 // Rebuild from the committed angle. Only the unconsumed suffix is
 // previewed. Calling this twice without an event cannot change the view.
 present(ads:number,slot:number){
  Object.assign(this.view,this.direction,{ads,slot})
  for(let j=this.first;j<this.events.length;j++){
   const e=this.events[j]
   if('dx' in e)turn(this.view,e,ads,slot)
  }
  return this.view
 }
}
