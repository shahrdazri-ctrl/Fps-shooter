import * as T from 'three'
import {bronze,metal,dark,rubber,silver,shell,finish,tube,shape,screw} from './model.ts'

const satin=finish(0x636d76,.52,.31),blued=finish(0x373c46,.49,.45),poly=finish(0x383a36,.06,.86,'cloth')
const tritium=new T.MeshBasicMaterial({color:0xaeffe3})
const bead=new T.MeshBasicMaterial({color:0xff6932})

export function lark(root:T.Group,slide:T.Group,h:number){
 shell(root,poly,[[-.149,-.011,.044,.023,.005],[-.11,-.011,.054,.037,.004],[-.046,-.019,.055,.051,.004],
  [.003,-.023,.052,.059,.006],[.041,-.018,.052,.055,.006],[.067,-.011,.043,.023,.006]])
 for(let i=0;i<4;i++)shape(root,dark,0,-.022,-.141+i*.014,.052,.011,.01,.003)
 for(const s of [-1,1]){
  shape(root,blued,s*.026,-.01,-.014,.009,.012,.052,.004)
  shape(root,metal,s*.03,-.011,.001,.006,.009,.023,.003)
  for(let k=0;k<5;k++)shape(root,silver,s*.034,-.011,.009-.004*k,.001,.006,.001)
  screw(root,s*.027,-.022,.019,.004)
  screw(root,s*.027,-.017,-.062,.004)
  shape(root,rubber,s*.021,-.101,.036,.006,.089,.041,.003).rotation.x=-.274
 }
 shell(slide,blued,[[-.16,.019,.045,.041,.008],[-.153,.019,.057,.047,.008],
   [-.075,.021,.059,.051,.009],[-.064,.021,.06,.052,.007],[.047,.021,.06,.052,.007],
   [.056,.02,.056,.048,.008],[.061,.02,.05,.044,.008]])
 tube(root,satin,0,.017,-.146,.015,.038,.015,28)
 tube(root,dark,0,.017,-.165,.01,.001,.01,28)
 shape(slide,satin,0,.046,-.073,.031,.005,.055,.002)
 shape(slide,satin,.028,.028,-.076,.008,.027,.049,.003)
 shape(slide,dark,0,.024,.061,.038,.034,.005,.003)
 shape(slide,satin,0,.022,.064,.032,.027,.003,.001)
 for(let i=0;i<6;i++)shape(slide,blued,0,.012+i*.004,.0657,.031,.0017,.001,0)
 tube(slide,dark,0,.023,.066,.005,.001,.005,12)
 tube(slide,silver,0,.023,.0667,.0026,.0007,.0026,12)
 for(let j=0;j<15;j++){
  const z=j<9?.042-j*.0053:-.109-(j-9)*.006
  for(const s of [-1,1])shape(slide,dark,.0302*s,.018,z,.0027,.037,.003,.001).rotation.x=-.285
 }
 shape(slide,metal,0,.047,.034,.046,.008,.025,.002)
 shape(slide,dark,0,.049,.042,.047,.008,.021,.002)
 for(const s of [-1,1]){
  shape(slide,dark,s*.016,h,.041,.014,.014,.024,.002)
  tube(slide,tritium,s*.015,h,.053,.0026,.001,.0026,16)
  for(let i=0;i<3;i++)shape(slide,metal,s*.016,h-.006+i*.003,.0532,.012,.0006,.0004,0)
 }
 shape(slide,dark,0,h-.002,-.133,.008,.017,.019,.002)
 tube(slide,bead,0,h,-.123,.003,.001,.003,20)
 shape(slide,bronze,0,h+.006,-.133,.004,.001,.014,0)
}
