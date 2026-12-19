import {type Player,delta} from '../sim/controller.ts'
import type {State} from '../sim/match.ts'
import {clamp} from '../physics/world.ts'

type Pose=Pick<Player,'life'|'hp'|'x'|'y'|'z'|'eye'|'tuck'|'bodyYaw'|'yaw'|'pitch'|'stride'|'lean'|'land'|'rear'|'rollOver'>
export function between(q:Pose|undefined,p:Player,t:number){
 // Never sweep a pose across respawn, death or a discontinuity in a network snapshot.
 if(!q||q.life!==p.life||!!q.hp!==!!p.hp||(p.x-q.x)**2+(p.y-q.y)**2+(p.z-q.z)**2>4)return p
 const blend=(from:number,to:number)=>from+(to-from)*t
 const angle=(from:number,to:number)=>from+delta(from,to)*t
 return {...p,x:blend(q.x,p.x),y:blend(q.y,p.y),z:blend(q.z,p.z),
  eye:blend(q.eye,p.eye),tuck:blend(q.tuck,p.tuck),rear:blend(q.rear,p.rear),rollOver:blend(q.rollOver,p.rollOver),stride:blend(q.stride,p.stride),land:blend(q.land,p.land),lean:blend(q.lean,p.lean),
  yaw:angle(q.yaw,p.yaw),pitch:blend(q.pitch,p.pitch),bodyYaw:angle(q.bodyYaw,p.bodyYaw)}
}
export class PreviousStep{
 private previous:Pose[]=[]
 private round=-1
 private tick=-1
 clear(){this.previous.length=0;this.round=-1}
 capture(s:State){
  this.round=s.round;this.tick=s.tick
  for(const p of s.players){
   const {life,hp,x,y,z,eye,tuck,bodyYaw,yaw,pitch,stride,lean,land,rear,rollOver}=p
   this.previous[p.id]={life,hp,x,y,z,eye,tuck,bodyYaw,yaw,pitch,stride,lean,land,rear,rollOver}
  }
 }
 present(s:State,alpha:number){
  if(this.round!==s.round||s.tick!==this.tick+1)return s
  const t=clamp(alpha,0,1)
  return {...s,players:s.players.map(p=>between(this.previous[p.id],p,t))}
 }
}
