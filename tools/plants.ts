// Sweep a full step on unbroken floor and measure motion while the sole
// is planted. Run npx tsx tools/plants.ts > .cache/plants.csv.
import {Actor} from '../presentation/actors.ts'
import {stepLength,player} from '../sim/controller.ts'
import {tune} from '../sim/tuning.ts'
const model=new Actor(0)
console.log('case,frame,side,x,y,z,drift_mm')
for(const [name,speed,yaw,heading,stance] of [
 ['walk',tune.walk,0,0,0],['sprint',tune.run,Math.PI/2,Math.PI/2,0],
 ['strafe',tune.aimWalk,0,Math.PI/2,0],['retreat',2.46,0,Math.PI,0],
 ['low',tune.crouch,Math.PI/2,Math.PI/2,1]
] as const){
 const p=Object.assign(player(0),{vx:speed*Math.sin(heading),vz:-speed*Math.cos(heading),bodyYaw:yaw,yaw,stance,h:tune.height[stance],eye:tune.eye[stance],rush:+(name==='sprint'),ads:+(name==='strafe')})
 const length=stepLength(stance,speed),n=Math.floor(.29*120*length/speed)
 for(const side of [0,1]){
  let xo=0,zo=0
  const bone=model.bones[side?9:6]
  for(let j=0;j<=n;j++){
   Object.assign(p,{x:-10+p.vx*j/120,z:-7.13+p.vz*j/120,stride:(1-side+j*speed/120/length)*Math.PI})
   model.update(p);model.root.updateMatrixWorld(true)
   const q=bone.position.clone().applyMatrix4(model.root.matrixWorld)
   if(!j){xo=q.x;zo=q.z}
   console.log([name,j,side,q.x,q.y,q.z,Math.hypot(q.x-xo,q.z-zo)*1000].join(','))
  }
 }
}
