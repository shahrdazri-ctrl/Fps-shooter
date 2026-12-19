import type {Scenery} from './world.ts'
import {lamps} from '../map/lights.ts'
export function decorate({box,ball,rod}:Scenery){
 for(const [x,y,z] of lamps){
  if(y>2){rod(x,(y+3.25)/2,z,.023,3.25-y);rod(x,y+.03,z,.24,.066);ball(x,y-.041,z,.28,.19,.28,0xffe2a4,'lit')}
 }
 box(-10.54,.009,.32,3,.013,4.64,0xf5deb4,'rug')
 box(0,.007,-7.02,8,.013,1.52,0xffffff,'runner')
}
