import {salon} from '../map/measurements.ts'
import {clear,support,type XYZ} from '../physics/world.ts'
import {eye,delta,type Player} from './controller.ts'
import {dist,nearest,line} from './nav.ts'
import type {State} from './match.ts'
const starts=[
 [[salon[0],salon[2]],[-19.45,-3.4],[-20.92,-8.25],[-15.85,-8.37],[-7.48,8.95],[-18.35,.93],[-7.3,3.25],[-20.17,-6.43],[-13.78,7.19],[-6.16,11.1],[-19.41,7.15],[-6.57,-7.13],[-4.2,2.2]],
 [[20.865,-.02],[19.32,-3.4],[20.92,-8.25],[17.85,-8.37],[18.45,8.95],[8.53,3.52],[8.62,6.15],[21.1,-6.43],[13.12,7.72],[20.76,11.1],[19.75,5.37],[6.57,-7.13],[12.2,2.2]]
]
export const spawns=starts.flat().map(([x,z])=>({x,y:support(x,z,.15),z}))

export type Recent={point:XYZ,time:number,player?:number}
// Geometry does not change over a round. Cache the footprint and exits,
// but sample opponents and recent firefights each time a life begins.
let checked:{v:XYZ,links:number}[]|undefined
export function candidates(){
 return checked??=spawns.flatMap(v=>{
  const node=nearest(v)
  if(!node||v.y<-.3||dist(node,v)>.75||!clear(v.x,v.y,v.z,1.8,.35))return []
  for(const [dx,dz] of [[.22,0],[-.22,0],[0,.22],[0,-.22]]){
   if(support(v.x+dx,v.z+dz,v.y+.13,.045)<v.y-.18)return []
  }
  return [{v,links:node.links.length}]
 })
}
export function exposure(v:XYZ,q:Player){
 const a=eye(q)
 if(!line(a,{...v,y:v.y+1.62})&&!line(a,{...v,y:v.y+1.03}))return 0
 const bearing=Math.abs(delta(q.yaw,Math.atan2(v.x-q.x,q.z-v.z)))
 return bearing<1.1?(q.age<.3?4:3):1
}
export function selectSpawn(p:Player,s:State,recent:Recent[],random:()=>number,duel:boolean){
 const preferred=starts[p.team][p.id>>1],first=!p.life
 let winner:XYZ|undefined,best=-Infinity,safest=Infinity
 for(const {v,links} of candidates()){
  let weight=random()*3+(v.x*(p.team?1:-1)>0?4:0)+.22*links,risk=0
  // A duel starts at both ends of the same lane. After the first life
  // the ordinary cover rules apply, even in a two-person game.
  const opening=first&&duel&&v.x===(p.team?1:-1)*6.57&&v.z===-7.13
  if(first&&v.x===preferred?.[0]&&v.z===preferred[1])weight+=75
  let nearestEnemy=50,neighbors=0
  for(const q of s.players)if(q.hp>0&&q!==p){
   const d=dist(v,q)
   if(d<1.3){risk=Infinity;break}
   if(p.team===q.team){
    if(d<2.1)weight-=3
    else if(d<7)neighbors++
   }else{
    risk+=exposure(v,q)
    nearestEnemy=Math.min(nearestEnemy,d)
    if(q.age<.32||q.hurt<.66)weight-=1.6*Math.max(0,8-d)
   }
  }
  if(opening&&Number.isFinite(risk))risk=-1
  if(!Number.isFinite(risk)||risk>safest)continue
  weight-=Math.max(0,10-nearestEnemy)*1.86
  weight+=neighbors===1?1.75:neighbors===2?.93:neighbors>2?-1.3:0
  for(const b of s.bombs){
   if((b.by===p.id||s.players[b.by].team!==p.team)&&dist(v,b)<6&&line(b,{...v,y:v.y+1}))risk+=5
  }
  let near=0,recentDeath=0,repetition=0
  for(const r of recent){
   const age=s.tick-r.time
   if(age>840)continue
   const d=dist(r.point,v)
   if(d>4)continue
   const falloff=Math.min(1,(4-d)*.5)*(1-age/920)
   if(r.player===undefined)recentDeath=Math.max(recentDeath,21*falloff)
   else {
    near=Math.max(near,(r.player===p.id?10:5)*falloff)
    if(d<1.35&&age<360)repetition+=13*(1-age/360)
   }
  }
  weight-=near+recentDeath+repetition
  if(risk<safest||risk===safest&&weight>best){safest=risk;best=weight;winner=v}
 }
 if(!winner)throw Error('No supported free spawn')
 return winner
}
