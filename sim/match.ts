import {upper,toWorld} from './posture.ts'
import {carriage,gait,knee} from './gait.ts'
import {contact,shotDirection,shotKey} from './ballistics.ts'
import {barrel} from './barrel.ts'
import {player,control,eye,aim,type Player,type Cue} from './controller.ts'
import {dt,guns,idle,rules,type Input} from './tuning.ts'
import {ray,clear,support,type XYZ} from '../physics/world.ts'
import {THROW,salon} from '../map/measurements.ts'
import {brain,buildNav,decide,dist,line,nearest,type Brain} from './nav.ts'
export type Event=XYZ&{id:number,tick:number,type:Cue,by:number,slot:number,life:number,shotId?:string,direction?:XYZ,normal?:XYZ,blocked?:boolean,to?:XYZ,muzzle?:XYZ,hit?:number,kill?:boolean,head?:boolean,material?:string,stance?:number,side?:number,weight?:number}
type Bomb=XYZ&{v:XYZ,by:number,time:number}
export type State={round:number,tick:number,players:Player[],scores:number[],seconds:number,limit:number,over:boolean,bombs:Bomb[]}
const starts=[
 [[salon[0],salon[2]],[-19.45,-3.4],[-20.92,-8.25],[-15.85,-8.37],[-7.48,8.95],[-18.35,.93],[-7.3,3.25],[-20.17,-6.43],[-13.78,7.19],[-6.16,11.1],[-19.41,7.15],[-6.57,-7.13],[-4.2,2.2]],
 [[20.865,-.02],[19.32,-3.4],[20.92,-8.25],[17.85,-8.37],[18.45,8.95],[8.53,3.52],[8.62,6.15],[21.1,-6.43],[13.12,7.72],[20.76,11.1],[19.75,5.37],[6.57,-7.13],[12.2,2.2]]
]
const spawns=starts.flat().map(([x,z])=>({x,y:support(x,z,.15),z}))
function sphere(o:XYZ,d:XYZ,c:XYZ,r:number){
 const x=c.x-o.x,y=c.y-o.y,z=c.z-o.z,t=x*d.x+y*d.y+z*d.z
 const det=t*t-x*x-y*y-z*z+r*r
 return det<0||t<0?Infinity:Math.max(.01,t-Math.sqrt(det))
}
export function zones(p:Player){
 const out:([XYZ,number,number])[]=[]
 const m=carriage(p),{sy:sx,cy:cz}=m
 const part=(f:number,l:number,k:number,r:number,m=1)=>out.push([{x:p.x+sx*f+cz*l,y:p.y+k,z:p.z-cz*f+sx*l},r,m])
 part(m.headZ,-m.headX,m.headY,.164,1.65)
 if(p.stance===2&&!p.slide&&p.eye<.74){
  for(let i=0;i<=5;i++)part(-p.rear*i/5,0,i<3?.33:.238,i<3?.232:.189,i<3?1:.72)
 }else{
  const pose=upper(p,m)
  const [a,b]=pose.arms
  const chest=a.shoulder.clone().lerp(b.shoulder,.5).lerp(pose.body.position,.168)
  part(chest.z,-chest.x,chest.y,.219)
  part(m.hipZ,-m.sway,m.h+.084,.209)
  for(let i=0;i<2;i++){
   const boot=gait(p,m,i),k=knee(m,boot)
   const l=-m.sway-boot.s*.11
   const {shoulder,elbow,hand}=pose.arms[i]
   // Trim exposed limb targets against the room. A hand tucked through
   // the near edge of a solid must not become a target on its other side.
   for(const [point,r] of [[shoulder,.104],[shoulder.clone().lerp(elbow,.5),.093],[elbow,.081],[elbow.clone().lerp(hand,.5),.076],[hand,.063]] as const){
    const w=toWorld(p,m,point)
    if(w.y<p.y+.014||!clear(w.x,w.y-r,w.z,r*2,r))continue
    const direction={x:w.x-p.x,y:0,z:w.z-p.z},distance=Math.hypot(direction.x,direction.z)
    if(distance>.315){
     direction.x/=distance;direction.z/=distance
     if(ray({x:p.x,y:w.y,z:p.z},direction,distance))continue
    }
    out.push([w,r,.79])
   }
   part((m.hipZ+k.z)/2,(l-k.x)/2,(m.h+k.y)/2,.121,.78)
   part(k.z,-k.x,k.y,.111,.78)
   part((k.z+boot.z)/2,-(k.x+boot.x)/2,(k.y+boot.y)/2,.107,.78)
   part(boot.z,-boot.x,boot.y,.095,.78)
  }
 }
 return out
}
export const offset=(a:XYZ,d:XYZ,s:number)=>({x:a.x+s*d.x,y:a.y+s*d.y,z:a.z+s*d.z})
export class Match {
 state:State={round:0,tick:0,players:[],scores:[0,0],seconds:0,limit:0,over:false,bombs:[]}
 events:Event[]=[]
 brains:Brain[]=[]
 serial=0
 seed=9742
 recent:{point:XYZ,time:number}[]=[]
 constructor(public config={...rules}){
  buildNav();this.restart()
 }
 rnd=()=>((this.seed=Math.imul(1664525,this.seed)+1013904223>>>0)/4294967296)
 restart(){
  const old=this.state.players
  this.state={round:this.state.round+1,tick:0,players:[],scores:[0,0],seconds:this.config.seconds,limit:this.config.limit,over:false,bombs:[]}
  this.recent=[];this.events=[]
  for(let i=0;i<this.config.size*2;i++){
   const p=player(i);p.bot=old[i]?.bot??i!==0;this.spawn(p);this.state.players.push(p)
  }
 }
 spawn(p:Player){
  const s=this.state
  const preferred=starts[p.team][p.id>>1]
  let best=-Infinity,winner:XYZ|undefined
  for(const v of spawns){
   if(v.y<-.3||!clear(v.x,v.y,v.z,1.8,.35)||!nearest(v))continue
   let weight=this.rnd()*3+(v.x*(p.team?1:-1)>0?4:0)
   // The duel variant uses mirrored starts facing across the north lane.
   if(this.config.size===1&&v.x===(p.team?1:-1)*6.57&&v.z===-7.13)weight+=110
   if(!p.life&&v.x===preferred?.[0]&&v.z===preferred[1])weight+=75
   for(const q of s.players)if(q.hp>0&&q!==p){
    const d=dist(q,v)
    if(d<1.3)weight-=200
    if(q.team!==p.team){
     weight-=Math.max(0,9-d)*1.5
     if(line(eye(q),{...v,y:v.y+1.5}))weight-=20
    }else if(d>2&&d<6)weight+=.6
   }
   for(const r of this.recent)if(dist(v,r.point)<2&&s.tick-r.time<750)weight-=6
   if(weight>best){best=weight;winner=v}
  }
  if(!winner)throw Error('No supported spawn')
  const yaw=winner.x<0?(winner.x===salon[0]?salon[3]:1.53):-1.53
  Object.assign(p,player(p.id),winner,{life:p.life+1,bot:p.bot,frags:p.frags,deaths:p.deaths,yaw,pitch:winner.x===salon[0]?salon[4]:0,bodyYaw:yaw,hp:this.config.hp})
  this.brains[p.id]=brain()
  this.recent.push({point:winner,time:s.tick});this.recent=this.recent.slice(-26)
 }
 damage(p:Player,by:Player,n:number){
  if(p.hp<=0)return false
  p.hurt=0;p.hp=Math.max(0,p.hp-n)
  p.damageYaw=Math.atan2(by.x-p.x,p.z-by.z)
  if(p.hp>0)return false
  p.dead=this.config.respawn;p.deaths++;p.reload=p.aborted=p.retractTime=p.swap=p.fireQueue=0
  this.emit('down',p)
  this.recent.push({point:{x:p.x,y:p.y,z:p.z},time:this.state.tick})
  if(p!==by){by.frags++;this.state.scores[by.team]++}
  return true
 }
 emit=(type:Cue,p:Player)=>{
  const o=eye(p)
  const e:Event={...o,type,id:++this.serial,by:p.id,tick:this.state.tick,slot:p.slot,life:p.life}
  if(type==='eject')e.shotId=shotKey(this.state.round,p,p.boltSerial)
  if(type==='step'||type==='land'){
   e.stance=p.stance
   e.side=Math.floor(p.stride/Math.PI)%2?1:-1
   e.weight=type==='land'?Math.min(1,p.land*9.5):Math.min(1,Math.hypot(p.vx,p.vz)/8)
  }
  this.events.push(e)
  if(type==='shot')this.shoot(e,p)
  if(type==='throw'){
   const v=aim(p.yaw,p.pitch+.115)
   this.state.bombs.push({...o,by:p.id,time:1.82,v:{x:v.x*14+p.vx,y:v.y*14,z:v.z*14+p.vz}})
  }
 }
 shoot(e:Event,p:Player){
  e.shotId=shotKey(this.state.round,p)
  const o=eye(p),dir=e.direction=shotDirection(e.shotId,p)
  const wall=ray(o,dir,44)
  let length=wall?.dist??44,victim:Player|undefined,mul=1
  for(const q of this.state.players)if(q.hp>0&&q.team!==p.team){
   for(const [c,r,scale] of zones(q)){
    const t=sphere(o,dir,c,r)
    if(t<length){length=t;victim=q;mul=scale}
   }
  }
  const {hit:block,tip:muzzle,direction:d,length:n}=barrel(p)
  e.muzzle=muzzle
  if(block&&block.dist<length){
   e.to=offset(o,d,block.dist+.014);Object.assign(e,contact(block),{blocked:true});return
  }
  if(length<n)e.muzzle=offset(o,d,Math.max(0,length-.055))
  e.to=offset(o,dir,length);if(wall&&!victim)Object.assign(e,contact(wall))
  // The short segment from eye to barrel is not sufficient at the far lip of a counter.
  if(length>n){
   const range=dist(muzzle,e.to)
   const path={x:(e.to.x-muzzle.x)/range,y:(e.to.y-muzzle.y)/range,z:(e.to.z-muzzle.z)/range}
   const lip=ray(muzzle,path,range-.001)
   if(lip){e.to=offset(muzzle,path,lip.dist);Object.assign(e,contact(lip),{blocked:true});return}
  }
  if(victim){
   e.hit=victim.id;e.head=mul>1;e.material='cloth'
   e.kill=this.damage(victim,p,guns[p.slot].damage*mul)
  }
 }
 step(inputs:Map<number,Input>){
  const s=this.state
  if(s.over)return
  s.tick++;s.seconds=Math.max(0,this.config.seconds-s.tick*dt)
  for(const p of s.players){
   if(p.hp<=0){p.hurt+=dt;if((p.dead-=dt)<=0)this.spawn(p);continue}
   const cmd=p.bot?decide(p,this.brains[p.id],s.players,s.tick,this.rnd):inputs.get(p.id)??{...idle,yaw:p.yaw,pitch:p.pitch}
   control(p,cmd,this.emit)
   if(p.y< -3.4||p.x< -25||p.x>25||p.z>14)this.damage(p,p,999)
  }
  for(let i=s.bombs.length-1;i>=0;i--){
   const b=s.bombs[i],v=b.v,by=s.players[b.by]
   v.y-=dt*14
   const speed=Math.hypot(v.x,v.y,v.z)||.001
   const dir={x:v.x/speed,y:v.y/speed,z:v.z/speed},hit=ray(b,dir,speed*dt,THROW,.057)
   Object.assign(b,offset(b,dir,hit?Math.max(0,hit.dist-.001):speed*dt))
   if(hit){
    const vn=(v.x*hit.nx+v.y*hit.ny+v.z*hit.nz)*1.6
    v.x=(v.x-vn*hit.nx)*.78;v.z=(v.z-vn*hit.nz)*.78;v.y=(v.y-vn*hit.ny)*.78
    if(speed>2)this.events.push({x:b.x,y:b.y,z:b.z,id:++this.serial,tick:s.tick,type:'bounce',by:b.by,life:by.life,slot:0})
   }
   if((b.time-=dt)<=0){
    s.bombs.splice(i,1)
    const event:Event={x:b.x,y:b.y,z:b.z,type:'blast',id:++this.serial,tick:s.tick,slot:0,by:b.by,life:by.life}
    this.events.push(event)
    for(const q of s.players)if(q.hp>0&&(q===by||q.team!==by.team)&&dist(q,b)<5.5&&line(b,eye(q))){
     event.kill=this.damage(q,by,210-dist(q,b)*36)||event.kill;event.hit=q.id
    }
   }
  }
  if(s.seconds<=0||Math.max(...s.scores)>=s.limit)s.over=true
  if(this.events.length>512)this.events.splice(0,256)
 }
}
