// Repeat identical sightlines with both tactics. The threat is static,
// visible at tick 121, and does not return fire in this isolated test.
import {buildNav,brain,decide,line} from '../sim/nav.ts'
import {eye,control,player} from '../sim/controller.ts'
import {support,clear} from '../physics/world.ts'
import {room} from '../map/measurements.ts'
import {K} from '../sim/tuning.ts'
buildNav()
const n=Number(process.env.COUNT)||175
let seed=Number(process.env.SEED)||9742
function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const counts=[0,0],at=[0,0],falls=[0,0],hidden=[0,0,0],places=new Set()
let valid=0
for(let j=0;j<80000&&valid<n;j++){
 const s=j%2?1:-1
 const pair=[0,1].map(id=>Object.assign(player(id),{x:s*(5.5+Math.floor(random()*34)*.5),z:-10+Math.floor(random()*39)*.5}))
 const [base,q]=pair
 const r=Math.hypot(base.x-q.x,base.z-q.z)
 if(r<4.5||r>24||!pair.every(p=>clear(p.x,0,p.z,1.8,.35)&&Math.abs(support(p.x,p.z,1.16,.09))<.01)||!line(eye(base),eye(q)))continue
 valid++
 places.add(room(base.x,base.z))
 for(let k=0;k<2;k++){
  const p=Object.assign(player(0),{x:base.x,z:base.z,yaw:Math.atan2(q.x-base.x,base.z-q.z),hp:46,hurt:0})
  const b=brain()
  b.target=q.id;b.past=.99;b.reaction=.8
  if(k===0)b.retry=Infinity
  for(let tick=121;tick<=222;tick++){
   const u=decide(p,b,[p,q],tick,()=>.3)
   control(p,{...u,held:u.held&~K.fire})
   if(tick===121&&b.hide)hidden[b.hide.stance]++
   if(!line(eye(p),eye(q))){
    counts[k]++
    if(tick===222)at[k]++
   }
  }
  if(p.y<-.1||!clear(p.x,p.y,p.z,p.h-.01,.315))falls[k]++
 }
}
console.log({valid,rooms:places.size,choices:hidden,hiddenAt850ms:at,secondsHidden:counts.map(n=>+(n/120).toFixed(2)),invalid:falls})
