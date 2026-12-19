import type {Player} from './controller.ts'
import {guns} from './tuning.ts'

// Seconds after the release command. Seat and ready live in guns so
// inventory, the animator and the bot all refer to one set of markers.
// Each row in shoulder is time, weight, XYZ offset and YXZ Euler angles
// (pitch, yaw, roll). The offset is relative to that weapon's hip pose.
export const handling=[
 {detach:.268,out:.532,present:.777,grip:1.504,close:1.738,extra:.26,rack:.054,reach:.092,port:.302,
  shoulder:[
   [0,0,0,0,0,0,0,0],
   [.156,.58,.042,-.014,.019,.123,.16,-.28],
   [.312,1,.057,.008,.051,.286,.31,-.66],
   [.451,1,.025,.076,.089,.405,.435,-.98],
   [.60,1,.013,.042,.062,.404,.46,-.93],
   [.871,1,.059,-.007,.051,.304,.337,-.812],
   [1.084,1,.071,-.009,.048,.292,.331,-.769],
   [1.165,1,.055,.011,.042,.336,.315,-.846],
   [1.288,.996,.064,-.004,.042,.282,.316,-.672],
   [1.457,.358,.011,-.034,.003,.043,.059,-.081],
   [1.56,.148,-.003,-.017,-.018,-.012,-.02,.03],
   [1.73,0,0,0,0,0,0,0]
  ]},
 {detach:.473,out:.812,present:1.20,grip:2.105,close:2.457,extra:.36,rack:.096,reach:.14,port:.389,
  shoulder:[
   [0,0,0,0,0,0,0,0],
   [.231,.49,-.051,-.056,-.025,.15,.223,-.31],
   [.486,1,-.074,.076,-.011,.43,.326,-.851],
   [.765,1,-.066,.043,.027,.36,.329,-.769],
   [1.225,1,-.062,.051,.04,.324,.34,-.692],
   [1.633,1,-.089,.056,.021,.34,.315,-.771],
   [1.698,.985,-.09,.081,.022,.386,.337,-.844],
   [1.88,.86,-.05,.018,.024,.299,.239,-.541],
   [2.194,.134,-.013,-.021,-.012,.013,.033,-.01],
   [2.4,0,0,0,0,0,0,0]
  ]},
 {detach:.177,out:.411,present:.541,grip:1.132,close:1.33,extra:.267,rack:.035,reach:.067,port:.331,
  shoulder:[
   [0,0,0,0,0,0,0,0],
   [.179,.77,-.046,.086,.016,.246,.19,-.48],
   [.337,1,-.049,.103,.014,.434,.246,-.664],
   [.541,1,-.079,.087,.013,.375,.27,-.612],
   [.787,1,-.069,.092,.024,.32,.193,-.532],
   [.867,1,-.077,.118,.021,.426,.24,-.654],
   [1.03,.657,-.036,.06,.004,.234,.072,-.223],
   [1.22,.083,.007,-.017,-.006,-.058,-.008,.016],
   [1.31,0,0,0,0,0,0,0]
  ]}
]
export const exchange=.38,abortTime=.125
export const cycle={release:.211,touch:.34,lift:.406,spent:.496,back:.543,forward:.701,drop:.763,grip:.907}
const saturate=(t:number)=>Math.max(0,Math.min(1,t))
function ease(t:number){
 t=saturate(t)
 return t*t*(3-2*t)
}
const ramp=(x:number,a:number,b:number)=>ease((x-a)/(b-a))
function pose(keys:number[][],at:number,weight:number){
 let j=1
 while(j<keys.length-1&&at>keys[j][0])j++
 const a=keys[j-1],b=keys[j]
 const s=ramp(at,a[0],b[0])
 return a.map((value,i)=>(value+(b[i]-value)*s)*weight)
}
const rest=[0,0,0,0,0,0,0,0]
export function action(p:Player){
 const i=p.slot,h=handling[i],g=guns[i],t=p.reload||p.aborted
 const strength=p.reload?1:ease(p.retractTime/abortTime)
 const end=g.reload+(p.empty?h.extra:0)
 const boltOnly=p.finishBolt
 // Extend the empty reload just before the gun returns to the shoulder.
 const phase=boltOnly?0:t-(p.empty?saturate((t-g.insert)/(end-g.insert))*h.extra:0)
 const [,roll,x,y,z,pitch,yaw,bank]=t?pose(h.shoulder,phase,strength):rest
 const hold=!boltOnly&&t>h.detach&&t<g.insert
 const reach=boltOnly?0:(hold?ramp(strength,0,.33):strength)*ramp(t,.012,h.detach)*ramp(t,h.grip,g.insert+.052)
 const away=boltOnly?0:ramp(strength,.33,1)*ramp(t,h.detach,h.out)*ramp(t,g.insert,h.present)
 const loose=ease((away-.25)/.75)
 const gripChange=4*reach*(1-reach)
 const load=p.empty&&t>0?strength:0
 const liftStart=boltOnly?g.reload:g.insert+.09
 const close=boltOnly?end-.107:h.close
 const manual=load*ramp(t,liftStart,close-.083)*ramp(t,end,close+.017)
 const lift=load*ramp(t,liftStart,close-.092)*ramp(t,end,close+.043)
 const moving=load*ramp(t,close-.18,close-.053)*ramp(t,close,close-.053)
 const bolt=i===1&&!t?1:0,c=cycle
 const hand=bolt*ramp(p.age,c.release,c.touch)*ramp(p.age,c.grip,c.drop)
 const stroke=bolt*ramp(p.age,c.lift,c.back)*ramp(p.age,c.forward,c.back)
 const up=bolt*ramp(p.age,c.touch,c.lift)*ramp(p.age,c.drop,c.forward)
 // A locked slide remains back until the slide release or bolt closes.
 const locked=+(p.rounds[i]===0||p.chamber[i])
 const lock=i===1?0:locked*ramp(p.age,0,.04)*(load?ramp(t,close,close-.071):1)
 const mech=Math.max(moving,stroke,lock)
 const draw=manual+hand
 const turn=Math.max(up,manual)
 const putAway=ease(saturate(Math.min(p.swap,exchange-p.swap)/(exchange*.5)))
 return {roll,x,y,z,pitch,yaw,bank,reach,away,loose,gripChange,mech,draw,turn,lift,putAway,swap:p.swap>exchange/2?-1:1}
}
