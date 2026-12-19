import {CROSS,WEST_STAGE,stairs,steps} from '../map/measurements.ts'
import {support,clear,visible,clamp,type XYZ} from '../physics/world.ts'
import {eye,delta,type Player} from './controller.ts'
import {K,idle,type Input} from './tuning.ts'
type Node=XYZ&{key:number,posture:number,links:Node[]}
export const dist=(a:XYZ,b:XYZ)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
export const line=visible
const graph=new Map<number,Node>()
const code=(x:number,z:number)=>Math.round(x*2)*100+Math.round(z*2)
export function buildNav(){
 if(graph.size)return
 for(let x=-23;x<=23;x+=.5)for(let z=-12.5;z<=12;z+=.5){
  const y=support(x,z,1.12,.08),key=code(x,z)
  if(Math.abs(z)<3&&Math.abs(x)<3.76)continue
  // The timed shortcut has no safe stopping node on its upper flight.
  if(z<stairs.toe&&x>steps.west&&x<steps.east)continue
  if(y<-.51||!clear(x,y,z,.7,.347))continue
  const posture=clear(x,y,z,1.8,.347)?0:clear(x,y,z,1.24,.347)?1:2
  graph.set(key,{key,x,y,z,posture,links:[]})
 }
 for(const a of graph.values())for(const d of [1,-1,100,-100,101,-101,99,-99]){
  const b=graph.get(a.key+d)
  if(!b||b.y-a.y>1.33||a.y-b.y>1.33)continue
  if(b.y-a.y>.22&&Math.abs(d)!==100&&Math.abs(d)!==1)continue
  const x=(a.x+b.x)/2,z=(a.z+b.z)/2
  if(clear(x,Math.max(a.y,b.y)+.02,z,.7,.334))a.links.push(b)
 }
 for(const s of [-1,1]){
  const a=graph.get(code(CROSS+3.5*s,11.5)),b=graph.get(code(CROSS+1*s,11.5))
  if(a&&b){a.links.push(b);b.links.push(a)}
  const planter=graph.get(code(WEST_STAGE+s*3.75,11.5)),planks=graph.get(code(WEST_STAGE+s*1.25,11.5))
  if(planter&&planks){planter.links.push(planks);planks.links.push(planter)}
 }
}
export function nearest(p:XYZ){
 let best:Node|undefined,n=Infinity
 for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
  const a=graph.get(code(p.x,p.z)+j*100+i)
  if(!a||!a.links.length)continue
  const d=dist(a,p)
  if(d<n){n=d;best=a}
 }
 return best
}
export function path(start:XYZ,target:XYZ){
 const a=nearest(start),b=nearest(target),out:Node[]=[]
 if(!a||!b)return out
 const previous=new Map<Node,Node>(),queue=[a]
 previous.set(a,a)
 for(let j=0;j<queue.length;j++){
  const item=queue[j]
  if(item===b){for(let m=b;m!==a;m=previous.get(m)!)out.push(m);break}
  for(const n of item.links)if(!previous.has(n)){queue.push(n);previous.set(n,item)}
 }
 return out.reverse()
}
// Use the last observed position only. Check shoulder points too, so
// narrow trim in front of the centre ray is not treated as hard cover.
type Shelter={spot:Node,stance:number,route:Node[],threat:XYZ}
function screened(a:XYZ,n:XYZ,height:number){
 const dx=a.x-n.x,dz=a.z-n.z,k=.18/(Math.hypot(dx,dz)||1)
 for(const side of [0,1,-1])if(line(a,{x:n.x+side*dz*k,y:n.y+height,z:n.z-side*dx*k}))return false
 return !line(a,{x:n.x,y:n.y+height*.56,z:n.z})
}
export function cover(p:Player,threat:XYZ):Shelter|null{
 const start=nearest(p)
 if(!start||Math.abs(p.x)<5.5||p.z>9.8||p.y>.25||p.stance===2||dist(threat,p)<4.5)return null
 const prev=new Map<Node,Node>([[start,start]]),open=[start]
 let best=Infinity,choice:Shelter|null=null
 let end=0
 for(let layer=0;layer<5&&layer<best;layer++){
  const i=end;end=open.length
  for(let j=i;j<end;j++){
   const n=open[j]
   if(Math.abs(n.x)<5||n.z>9.8)continue
   const stance=screened(threat,n,1.75)?0:screened(threat,n,1.21)?1:screened(threat,n,.69)?2:-1
   if(stance!==-1){
    const cost=layer+stance*.9+Math.min(.5,Math.max(0,dist(p,threat)-dist(n,threat))*.3)
    if(cost<best){
     best=cost
     const route:Node[]=[]
     for(let m=n;m!==start;m=prev.get(m)!)route.push(m)
     choice={spot:n,stance,route:route.reverse(),threat}
    }
   }
   for(const next of n.links){
    if(prev.has(next)||next.posture!==0||Math.abs(n.y-next.y)>.2||dist(n,next)>.77)continue
    prev.set(next,n);open.push(next)
   }
  }
 }
 return choice
}
export function brain(){return {hide:null as Shelter|null,until:0,retry:0,observedEye:{x:0,y:0,z:0},phase:0,variant:-1,leap:0,bridge:0,engage:0,flank:0,target:-1,past:0,reaction:0,last:{x:0,y:0,z:0},route:[] as Node[],goal:0,plan:0,stuck:0,origin:{x:0,y:0,z:0},seen:false,aimY:0}}
export type Brain=ReturnType<typeof brain>
const beats=[[19.5,-7.5],[7.5,1.6],[8.5,9],[19.5,-3],[3.9,3.8],[2.8,-7],[18.6,11.5],[3.3,-9.12]]
const westBeats=[[-18.5,-7.5],[-7.5,1.6],[-13.5,7.5],[-19.5,5.4],[-3.9,3.8],[-2.8,-7],[-6.5,11.5],[-12.5,-11.21]]
// On the west crossing a player first climbs an end planter, jumps
// onto the raised deck, then takes off for the other balcony. Commit to
// one direction across both gaps. These are ordinary controller inputs.
function westCrossing(p:Player,b:Brain):Input{
 const dir=b.bridge,along=dir*(p.x-WEST_STAGE),speed=p.vx*dir
 const yaw=p.yaw+clamp(delta(p.yaw,dir*Math.PI/2),-.063,.063)
 const drift=11.294-p.z
 const steer=clamp(4.5*drift-.25*p.vz,-1,1)
 let go=1,turn=steer,held=K.run,press=0
 if(p.mantle){go=turn=held=0}
 else if(!p.ground){
  if(along>3.52)held=0
 }else if(p.stance&&!p.slide){
  press=p.stance===2?K.prone:K.low
  go=turn=held=0
 }else if(along< -2.2){
  if(p.y<.81){
   // Approach squarely. Keep enough distance from the AC casing.
   held=0
   go=clamp((-4.48-along)*4,-.8,.88)
   if(Math.abs(drift)>.08&&along< -4.59)go=Math.min(go,.2)
   if(along>=-4.66&&Math.abs(drift)<.066&&Math.abs(p.vz)<.65&&p.ads<.15){
    go=1;turn=0;press=K.jump
   }
  }else if(speed>3.21)press=K.jump
 }else if(along<2.13){
  if(along>.77&&speed>4.48)press=K.jump
 }else if(along>4.32&&p.y<.2){
  b.bridge=0;b.plan=0;b.route.length=0
  held=go=0
 }
 const vx=go*dir
 return {...idle,yaw,pitch:p.pitch*.91,held,press,x:vx*Math.cos(yaw)+turn*Math.sin(yaw),z:vx*Math.sin(yaw)-turn*Math.cos(yaw)}
}
export function decide(p:Player,b:Brain,all:Player[],tick:number,rnd:()=>number):Input{
 if(b.bridge)return westCrossing(p,b)
 const t=tick/120,o=eye(p)
 let press=0,held=0,dx=0,dz=0
 if((tick+p.id*7)%11===0){
  let nearest=25
  const prior=b.target,lastSeen=b.past
  b.seen=false
  for(const q of all)if(q.team!==p.team&&q.hp>0){
   const r=dist(p,q)
   // Retain a visible target at similar range. Scanning a group must not
   // reset reaction time on every closer candidate in player-array order.
   const cost=r-(prior===q.id?1.9:0)
   if(cost>nearest||r>25)continue
   const bearing=Math.atan2(q.x-p.x,p.z-q.z)
   const hear=q.age<.16&&r<13||q.sprint&&r<5
   if((r<2.8||Math.abs(delta(p.yaw,bearing))<1.32)&&line(o,eye(q))){
    b.target=q.id;b.observedEye=eye(q);b.last={x:q.x,y:q.y,z:q.z};b.aimY=q.y+q.h*.74
    b.seen=true;b.past=t;nearest=cost
   }else if(!b.seen&&hear&&t>b.past+.35){
    b.last={x:Math.round(q.x),y:0,z:Math.round(q.z)}
    b.target=-1;b.past=t-.38;b.plan=0
   }
  }
  if(b.seen){
   if(prior!==b.target||t>lastSeen+.35)b.reaction=t+.19+rnd()*.26
   if(t>lastSeen+.85)b.engage=t
   if(t>b.engage+4+(b.phase*.37)&&t>b.flank&&nearest>5){
    b.engage=t;b.flank=t+1.25+b.phase*.13;b.plan=0
   }
  }
 }
 // Independent burst and strafe timings prevent a fixed advantage for one team.
 if(b.variant<0){b.variant=Math.floor(rnd()*beats.length);b.phase=rnd()*Math.PI*2}
 const phase=t*3+b.phase
 if(p.rounds[p.slot]===0||(!b.seen&&p.rounds[p.slot]<9))press|=K.reload
 const memory=b.past>0&&t-b.past<1.65
 // Retreat along ordinary ground links only. A missed shot or a sound
 // through the wall gives no precise target for these sight tests.
 if(b.hide&&(t>b.until||b.seen&&dist(p,b.last)<3.5)){
  b.hide=null;b.plan=0
 }
 const rearming=!!(p.reload||p.wantReload||(press&K.reload&&p.reserve[p.slot]>0))
 if(!b.hide&&p.ground&&!p.mantle&&!p.slide&&t>=b.retry&&b.target>=0&&memory&&t-b.past<.43&&t>=b.reaction&&
   (rearming||p.hurt<.58&&p.hp<=55)){
  b.hide=cover(p,b.observedEye)
  b.retry=t+.28
  if(b.hide){
   b.route=b.hide.route
   b.until=t+(rearming?1.67:1.03)+.12*Math.sin(b.phase)
   b.retry=b.until+1.4
  }
 }
 if(b.hide){
  const h=b.hide
  while(b.route.length&&dist(b.route[0],p)<.27)b.route.shift()
  const v=b.route[0]||h.spot
  const yaw=p.yaw+clamp(delta(p.yaw,Math.atan2(h.threat.x-p.x,p.z-h.threat.z)),-.057,.057)
  const pitch=p.pitch*.95
  // Brake before the corner and avoid a slide on the crouch press.
  const moving=dist(p,h.spot)>.09
  const scale=moving?Math.min(4,1/Math.max(.01,dist(v,p))):0
  const vx=(v.x-p.x)*scale,vz=(v.z-p.z)*scale
  if(h.stance===2&&p.want!==2&&p.stance!==2&&dist(h.spot,p)<.6)press|=K.prone
  else if(h.stance===1&&!p.stance&&!p.want&&Math.hypot(p.vx,p.vz)<4)press|=K.low
  return {...idle,yaw,pitch,press,x:vx*Math.cos(yaw)+vz*Math.sin(yaw),z:vx*Math.sin(yaw)-vz*Math.cos(yaw)}
 }
 if(t>b.plan){
  const s=(p.team===0?1:-1)*(b.goal%2===0?1:-1)
  const [x,z]=(s<0?westBeats:beats)[(b.variant+Math.floor(b.goal/2))%beats.length]
  const goal=memory?b.last:{x,y:0,z}
  if(dist(p,goal)<1.2&&!memory)b.goal++
  b.route=path(p,goal);b.plan=t+.66+rnd()*.38
  b.stuck=dist(b.origin,p)<.23&&!b.seen?b.stuck+1:0
  b.origin={x:p.x,y:p.y,z:p.z}
  if(b.stuck>1||!b.route.length&&!memory){b.goal+=2;b.stuck=0;if(Math.abs(p.x)>5.5&&p.z<10)press|=K.jump}
 }
 while(b.route.length&&dist(b.route[0],p)<.32)b.route.shift()
 const next=b.route[0]
 if(next&&p.z>10.55&&Math.abs(p.x-WEST_STAGE)<6){
  const onStage=Math.abs(p.x-WEST_STAGE)<1.87
  const cross=b.route.find(v=>v.z>10&&Math.abs(v.x-WEST_STAGE)<1.87)
  if(cross||onStage){
   b.bridge=onStage?Math.sign(b.route[b.route.length-1].x-p.x)||1:Math.sign(WEST_STAGE-p.x)
   return westCrossing(p,b)
  }
 }
 if(b.leap&&p.ground)b.leap=0
 const gap=next&&p.z>10.7&&next.z>10.8&&Math.abs(next.x-p.x)>1.72&&Math.abs(p.x-CROSS)<4
 if(gap||b.leap){
  // Air control drops to walking speed during a magazine exchange.
  // Keep sprint available until supported on the far side.
  press&=~K.reload
  const dir=b.leap||Math.sign(next.x-p.x)
  const drift=11.49-p.z
  let steer=clamp(2.4*drift-.27*p.vz,-1,1)
  // Reversing direction on the middle platform needs a run-up to its edge.
  const edge=Math.abs(p.x-CROSS)<2?1.26: -3.2
  // A wounded fighter can reach this node crouched or still sighted.
  // Make room for a run-up before trying to clear the 1.94 m gap.
  const margin=edge-dir*(p.x-CROSS)
  if(p.ground&&!b.leap){
   if(p.stance&&!p.slide)press|=p.stance===2?K.prone:K.low
   if(p.stance||p.ads>.23||p.reload||p.wantReload||margin<.2&&p.vx*dir<2.96){
    const back=margin<.67?-dir*.8:0
    return {...idle,press,yaw:p.yaw,pitch:0,x:back*Math.cos(p.yaw),z:back*Math.sin(p.yaw)}
   }
  }
  const launch=margin<.69
  if(launch&&p.ground&&Math.abs(drift)<.31&&Math.abs(p.vz)<1.65&&p.vx*dir>2.96){
   press|=K.jump;b.leap=dir
  }
  // Align before committing. Use full air control across the missing floor.
  const along=Math.abs(drift)<.35||b.leap?1:0
  const yaw=p.yaw+clamp(delta(p.yaw,dir*1.571),-.057,.057)
  const len=Math.max(1,Math.hypot(along,steer))
  steer/=len
  const vx=dir*along/len
  return {...idle,press,held:b.leap?K.run:0,yaw,pitch:0,x:vx*Math.cos(yaw)+steer*Math.sin(yaw),z:vx*Math.sin(yaw)-steer*Math.cos(yaw)}
 }
 let yaw=p.yaw,pitch=p.pitch*.92
 if(b.seen&&memory&&(t>b.flank||dist(b.last,p)<5)){
  const q=b.last,d=Math.hypot(q.x-p.x,q.z-p.z)
  const heading=Math.atan2(q.x-p.x,p.z-q.z)
  const err=delta(yaw,heading)
  yaw+=clamp(err,-.056,.056)+Math.sin(phase)*.032
  pitch= Math.atan2(b.aimY-o.y,d)+Math.cos(phase*1.4)*.025
  if(t>b.reaction-.1)held|=K.aim
  if(Math.abs(err)<.18&&t>b.reaction&&Math.sin(phase*1.8)<.83&&!p.reload)held|=K.fire
  dx=Math.cos(yaw)*Math.sin(phase)*.77;dz=Math.sin(yaw)*Math.sin(phase)*.77
  // A crouch tap at landing speed would become a slide across the scaffold.
  if(p.hurt<.45&&!p.stance&&p.ground&&Math.hypot(p.vx,p.vz)<4)press|=K.low
 }else if(next){
  dx=next.x-p.x;dz=next.z-p.z
  const d=Math.hypot(dx,dz)||1;dx/=d;dz/=d
  yaw+=clamp(delta(yaw,Math.atan2(dx,-dz)),-.054,.054)
  if(p.want!==next.posture&&!p.slide&&p.ground){
   if(next.posture===2||p.want===2)press|=K.prone
   else if(!next.posture||!p.stance&&Math.hypot(p.vx,p.vz)<4)press|=K.low
  }
  // A rail is a mantle target. Do not burn the first jump on a
  // ballistic arc that stops against the rail just outside arm's reach.
  if(p.ground&&next.y>p.y+.305&&d<.615)press|=K.jump
  if(b.variant%3!==1||p.z>10)held|=K.run
  if(p.sprint&&p.ground&&p.cool===0&&Math.abs(p.z+7)<.32&&Math.abs(p.x)<4&&rnd()<.006)press|=K.slide
 }
 // Look ahead by braking distance when fighting near a ledge.
 if(p.ground&&Math.abs(p.x)<4.65&&Math.abs(p.z)<4.6){
  held&=~K.run
  // Planned nodes at |Z|=3 are supported by roof tiles. The
  // sidestep correction belongs to a duel and can otherwise repel
  // a bot from every path across the inside of the same slope.
  if(b.seen||!next){
   if(Math.abs(p.x)<3.74&&Math.abs(p.z)>2.74)dz=clamp((Math.sign(p.z)*3.68-p.z)*2.7,-1,1)
   else if(Math.abs(p.z)<3.27&&Math.abs(p.x)<3.98)dx=Math.sign(p.x)
  }
 }
 if(p.ground&&p.z>10&&Math.abs(p.x-CROSS)<5.5)held&=~K.run
 if(p.ground&&p.y<.9&&!(press&K.jump)&&(Math.abs(p.x)<5.5||p.z>10)){
  const x=p.x+p.vx*.076+dx*.23,z=p.z+p.vz*.076+dz*.23
  const toTiles=next&&Math.abs(next.z)>=3&&Math.abs(next.z)<=4&&Math.abs(next.x)<4.65&&Math.abs(p.z)>2.32
  if(support(x,z,p.y+.25,.06)<p.y-(toTiles?1.36:1.1)){
   dx=0;dz=0;held&=~K.run
   if(!b.seen)b.plan=0
  }
 }
 return {...idle,press,held,yaw,pitch,x:dx*Math.cos(yaw)+dz*Math.sin(yaw),z:dx*Math.sin(yaw)-dz*Math.cos(yaw)}
}
