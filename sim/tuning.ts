export const dt=1/120
export const tune={
 height:[1.8,1.24,.70],eye:[1.62,1.07,.52],radius:.32,step:.21,
 sprintEye:1.435,slideEye:.874,slideHeight:1.05,slideRise:.344,slideExit:1.15,
 eyeSlide:32,eyeStand:23,eyeDive:19,
 stepSprint:2.18,stepWalk:1.27,stepCrouch:.91,stepCrawl:.69,
 leanRate:15,leanSide:.0038,leanSlide:.035,leanDive:.084,
 aimWalk:2.91,aimAccel:21,aimBrake:8.75,lowAimScale:.68,
 strafeScale:.982,backScale:.915,runSide:.969,runBack:.931,
 walk:3.55,run:8.1,airRun:6.25,crouch:2.83,crawl:2.21,accel:29,brake:36,
 gravity:18,jump:5.55,jumpBuffer:.12,jumpRefresh:.96,jumpPenalty:.095,airAccel:5.8,
 slide:.54,drag:1.38,slideSpeed:8.46,dive:4.45,diveSpeed:7.2,diveAccel:1.35,lowHold:.213,lowCooldown:.88,
 railTuck:.548,railReach:3.46,railAir:16.5,railPace:7.32,
 mantleTime:.45,ledgeReach:.72,ledgeMin:.39,ledgeMax:1.13,
 legRadius:.277,legReach:1.26,kneeReach:.78,turnRate:10,crawlTurn:4.9,diveTurn:10.8,unfold:6.6,fov:88
}
export const guns=[
 {name:'Kestrel 35',type:'CARBINE',reach:.729,extend:.164,drop:.105,offset:.115,zoom:1.354,mag:35,res:140,rpm:700,ads:.196,damage:27,reload:1.73,insert:1.12,kick:.017,spread:.041,auto:true},
 {name:'Morrow 5',type:'BOLT ACTION',reach:.883,extend:.275,drop:.119,offset:.168,zoom:4.56,mag:5,res:30,rpm:57,ads:.37,damage:112,reload:2.4,insert:1.63,kick:.081,spread:.075,auto:false},
 {name:'Lark 12',type:'PISTOL',reach:.468,extend:.131,drop:.058,offset:.151,zoom:1.15,mag:12,res:60,rpm:405,ads:.147,damage:39,reload:1.31,insert:.82,kick:.033,spread:.032,auto:false}
]
export const rules={size:6,limit:50,seconds:360,hp:100,respawn:2.3,regenDelay:3.2,regen:35}
export const K={fire:1,aim:2,run:4,jump:8,low:16,prone:32,reload:64,throw:128,slide:256,dive:512}
export type Input=Readonly<{seq:number,x:number,z:number,yaw:number,pitch:number,held:number,press:number,slot:number}>
export const idle:Input={seq:0,x:0,z:0,yaw:0,pitch:0,held:0,press:0,slot:-1}

// V0 1314–1325. Normalized ring X,Y and diameter / height, followed
// by the world projection scale and the independently rendered lens scale.
// Marks are ~4 ticks apart. Fit the final sample to exact axial alignment.
export const scopeCurve=[
 [.724,.730,.246,1,1],[.691,.697,.253,1,1],[.647,.653,.267,1.01,1],
 [.606,.623,.289,1.04,1.06],[.585,.592,.324,1.13,1.22],[.575,.575,.372,1.39,1.54],
 [.567,.554,.439,1.87,2.09],[.553,.524,.542,2.64,2.85],[.532,.505,.709,3.48,3.65],
 [.52,.5,.876,4.16,4.48],[.512,.5,.979,4.48,4.93],[.5,.5,1.025,4.56,5.06]
]
export function opticalPhase(ads:number){
 const n=scopeCurve.length-1,t=ads*n,j=Math.min(n-1,Math.floor(t)),w=t-j
 const a=scopeCurve[j],b=scopeCurve[j+1]
 return a.map((k,i)=>{
  // Hermite interpolation with monotone slopes, at rest at both ends.
  const d=b[i]-k,start=k-scopeCurve[Math.max(0,j-1)][i],end=scopeCurve[Math.min(n,j+2)][i]-b[i]
  const u=start*d>0?2*start*d/(start+d):0,v=end*d>0?2*end*d/(end+d):0
  return k+w*(u+w*(3*d-2*u-v+w*(u+v-2*d)))
 })
}

// Local YXZ high carries, indexed by weapon. The bolt rifle exposes its left side.
export const highCarry=[
 {x:.282,y:-.226,z:-.396,pitch:1.173,yaw:.65,roll:-.19},
 {x:.320,y:-.268,z:-.455,pitch:1.429,yaw:.72,roll:-.08},
 {x:.113,y:-.199,z:-.38,pitch:.46,yaw:.56,roll:-.16}
]
