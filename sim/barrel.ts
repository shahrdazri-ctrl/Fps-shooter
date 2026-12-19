import {aim,eye,smooth,type Player} from './controller.ts'
import {guns} from './tuning.ts'
import {SHOT} from '../map/measurements.ts'
import {ray} from '../physics/world.ts'

// Place the bore in world space, independent of the shorter perspective
// rig, sway animation, camera roll, frame rate and the spread sample.
// An obstructed weapon recoils into the shoulder but cannot shoot past cover.
export function barrel(p:Player){
 const o=eye(p),g=guns[p.slot],free=1-smooth(p.ads)
 const yaw=p.yaw+p.sway,pitch=p.pitch+p.kick
 const f=aim(yaw,pitch),down=Math.sin(pitch),side=g.offset*free
 const reach=g.reach+g.extend*free,drop=g.drop+.081*free
 const x=f.x*reach+Math.cos(yaw)*side+Math.sin(yaw)*down*drop
 const y=f.y*reach-Math.cos(pitch)*drop
 const z=f.z*reach+Math.sin(yaw)*side-Math.cos(yaw)*down*drop
 const length=Math.hypot(x,y,z)
 const direction={x:x/length,y:y/length,z:z/length}
 const hit=ray(o,direction,length,SHOT,.016)
 const fraction=hit?Math.max(0,hit.dist-.014)/length:1
 const tip={x:o.x+x*fraction,y:o.y+y*fraction,z:o.z+z*fraction}
 return {tip,hit,direction,length,fraction}
}
