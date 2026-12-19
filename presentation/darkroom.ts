import type {Scenery} from './world.ts'

// The light surface is on the inside of the bend. The patterned wallpaper
// terminates at the jamb, including the underside of the two lintels.
export function darkroom({box}:Scenery){
 const frame=0x302e37,edge=0x66626a,steel=0x413c46
 box(5.911,.003,6.219,2.708,.006,1.329,0x272534,'iron')
 box(6.6,.003,5.041,1.328,.006,1.024,0x272534,'iron')
 box(5.954,1.185,6.216,2.797,.009,1.336,0x817d87)
 box(6.6,1.185,5.034,1.338,.009,1.09,0x49333b)
 box(5.288,.59,5.557,1.281,1.179,.014,0xcfcac5,'plaster')
 box(5.937,.59,5.124,.013,1.179,.844,0x424047,'plaster')
 box(6.006,.59,6.883,2.52,1.18,.012,0x695f61,'plaster')
 box(7.262,.59,5.787,.013,1.18,2.165,0x897e75,'plaster')
 for(const s of [-1,1]){
  box(4.65,.595,6.22+s*.668,.272,1.19,.022,frame,'iron')
  box(6.6+s*.668,.595,4.6,.022,1.19,.274,frame,'iron')
  box(4.65,.595,6.22+s*.704,.261,1.19,.046,frame,'iron')
  box(6.6+s*.704,.595,4.6,.046,1.19,.261,frame,'iron')
  for(const y of [.046,1.153]){
   box(5.995,y,6.86,2.51,.03,.023,frame,'iron')
   box(7.239,y,5.777,.023,.03,2.18,frame,'iron')
  }
 }
 box(4.65,1.194,6.22,.285,.035,1.442,frame,'iron')
 box(6.6,1.194,4.6,1.442,.035,.285,frame,'iron')
 box(4.65,1.177,6.22,.26,.009,1.344,edge,'iron')
 box(6.6,1.177,4.6,1.344,.009,.26,edge,'iron')
 for(const x of [4.91,5.74]){
  for(const y of [.14,.952]){
   box(x,y,5.567,.029,.029,.012,edge,'iron')
   box(x,y,5.574,.019,.008,.004,frame,'iron',0,0,.56)
  }
 }
 for(const z of [4.81,5.79,6.715]){
  box(7.25,.598,z,.011,1.103,.014,steel)
  for(const y of [.11,1.07])box(7.245,y,z,.014,.021,.021,edge)
 }
 // Cabinet fronts. A row of dark compartments under the two print wires.
 const blue=0x335f81
 box(7.776,.463,-.518,3.776,.876,.025,0x241f27)
 for(let k=0;k<5;k++){
  const x=6.268+k*.751
  box(x,.493,-.499,.687,.634,.023,0x191922)
  box(x,.285,-.478,.584,.257,.03,[blue,0x68625c,0x3e403f,0x595454,0x424851][k])
  box(x,.36,-.457,.49,.028,.016,0x242938)
  box(x,.288,-.453,.172,.053,.015,0x968670)
  box(x-.357,.461,-.477,.037,.889,.071,steel,'iron')
 }
 for(const y of [.134,.83])box(7.771,y,-.472,3.776,.057,.062,steel,'iron')
 box(8.906,2.68,-1.175,1.54,.444,.273,0xc9b897,'enamel')
 box(8.9,2.543,-1.033,1.43,.113,.023,frame)
 for(let j=0;j<3;j++)box(8.906,2.512+j*.031,-1.01,1.4,.012,.057,0x7b736a)
 box(10.513,1.79,.526,.043,.741,1.087,0x995b27,'wood')
 for(let j=0;j<4;j++){
  const z=.195+.197*j,y=1.82+.076*Math.sin(7*j)
  box(10.485-j*.002,y,z,.018,.213,.15,0xd3c398,'plain',j*.16-.2)
  box(10.474-j*.002,y,z,.012,.111,.114,[blue,0x493c29,0x433835,0x462e1d][j])
 }
}
