// Project the opposing model with the window inspection camera. This pose is
// synthetic and is only compared with a lateral run in V5 at matching image height.
import {Actor} from '../presentation/actors.ts'
import {player} from '../sim/controller.ts'
import {Vector3,PerspectiveCamera} from 'three'
const a=new Actor(1)
const c=new PerspectiveCamera(88,16/9,.027,110)
c.position.set(18.114,1.62,2.21);c.rotation.set(-.16,-1.595,0,'YXZ')
c.updateMatrixWorld()
const screen=(p:Vector3)=>{const v=p.clone().project(c);return [320+320*v.x,180-180*v.y]}
const centre=(i:number)=>new Vector3().setFromMatrixPosition(a.bones[i].matrixWorld)
console.log('slot,ads,rush,stride,angle_deg,forward_cm,head_y,tip_y,heel_y,grip_cm,support_cm,vertices,triangles')
for(const slot of [0,1,2])for(let k=0;k<=16;k++)for(let j=0;j<16;j++){
 const rush=1-k/16,ads=k/16,stride=Math.PI*j/8
 const q=Object.assign(player(1),{x:20.715,z:1.561,vz:-7.8*rush,rush,ads,stride,eye:1.62-.185*rush,bodyYaw:0,yaw:-.317,slot})
 a.update(q);a.root.updateMatrixWorld(true)
 const grip=centre(2),muzzle=new Vector3(0,0,slot===2?.152:.56).applyMatrix4(a.bones[2].matrixWorld)
 const alt=muzzle.clone().sub(grip)
 const heel=Math.max(screen(centre(6))[1],screen(centre(9))[1])
 const g=a.skin.geometry
 console.log([slot,ads,rush,stride,Math.asin(alt.y/alt.length())*180/Math.PI,(centre(0).z-centre(1).z)*100,
  screen(centre(1))[1],screen(muzzle)[1],heel,100*centre(10).distanceTo(centre(12)),100*centre(13).distanceTo(centre(15)),g.attributes.position.count,g.index!.count/3].map(x=>+x.toFixed(4)).join(','))
}
