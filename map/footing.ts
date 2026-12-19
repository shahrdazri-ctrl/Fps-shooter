import {blocks,room,galleyShift,stairs,steps} from './measurements.ts'
// First-person sound, boot contacts and the visible textiles use the same bounds.
export const runners:[number,number,number,number,number,number,number,string][]=[
 [-19.948,.009,7.547,3.34,.013,3.724,0xffedbd,'rug'],
 [-12.553,.012,-.614,2.134,.018,3.886,0xc7d4ad,'rug'],
 [0,.009,-7.02,8,.013,1.52,0xffffff,'runner'],
 [-6.817,.011,7.473,2.802,.018,3.081,0xb89977,'rug'],
 [.713,.012,7.567,2.549,.018,3.808,0xb3ac92,'rug'],
 [8.283,.012,.17,3.21,.017,.982,0x34343d,'rug'],
 [-19.372,.012,-8.545+galleyShift,1.836,.02,.757,0x343135,'cloth'],
 [-6.151,.017,-7.121,1.895,.023,2.168,0x302c27,'cloth'],
 [-12.351,.009,-11.053,.777,.014,1.676,0xffefdb,'bathmat']
]
const floors=blocks.filter(b=>b.kind==='floor')
export function footing(x:number,z:number,y=0){
 if(y>=stairs.level&&Math.abs(x+.1)<.939&&z<stairs.edge-.11&&z>stairs.edge-.87)return 'planks'
 if(y>=stairs.level-.22&&z>stairs.toe&&x>=-3.6&&x<=3.6&&z< -4.6)return 'roof'
 if(x>steps.west&&x<steps.east&&z<=stairs.toe)return z>steps.turn?'wood':'tile'
 if(runners.some(([cx,,cz,w,,d])=>Math.abs(x-cx)<w*.5&&Math.abs(z-cz)<d*.5))return 'textile'
 const deck=floors.find(b=>Math.abs(b.x-x)<=b.w*.5&&Math.abs(b.z-z)<=b.d*.5)
 if(deck?.slope)return 'roof'
 if(deck?.id.match(/balcony|terrace/i))return 'balcony'
 if(deck?.mat==='checks'||deck?.mat==='tile')return 'tile'
 if(deck?.id.match(/scaffold/))return 'planks'
 return 'wood'
}
export function acoustic(x:number,z:number){
 const space=room(x,z)
 return space==='Atrium'?'court':z>10?'open':space.includes('kitchen')||space==='Bath'||space==='Landing'?'hard':'room'
}
