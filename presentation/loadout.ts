import {chamfered} from './sweep.ts'
import * as T from 'three'

type Add=(b:number,g:T.BufferGeometry,c:number,x:number,y:number,z:number,surface?:number)=>void

// Side pouches and plate carrier are rounded in cross section. Hard clips
// and soft panels share skin coordinates, but have different roughness.
export function carrier(add:Add,team:number,web:number,strap:number,accent:number){
 const soft=team?0x625243:0x394955,base=team?0x33302e:0x283136
 const black=0x191b20,edge=0x747376
 function pad(x:number,y:number,z:number,w:number,h:number,d:number,c:number,rz=0,ry=0){
  const k=Math.min(w*.189,h*.196)
  const g=chamfered([[-d*.5,0,w*.891,h*.925,k],[-d*.34,0,w,h,k],[d*.21,.002,w,h,k],[d*.5,.001,w*.861,h*.954,k*.92]])
  add(0,g.rotateZ(rz).rotateY(ry),c,x,y,z)
 }
 function tab(x:number,y:number,z:number,w:number,h:number,d:number,c:number,rz=0){
  add(0,new T.BoxGeometry(w,h,d).rotateZ(rz),c,x,y,z,1)
 }
 pad(0,.303,.151,.321,.264,.089,soft)
 pad(0,.331,.197,.194,.117,.019,strap)
 tab(0,.362,.211,.154,.019,.008,accent)
 for(let j=0;j<4;j++){
  const c=j%2?black:soft
  tab(-.031+.023*j,.328,.212,.012,.031,.009,c,.492)
 }
 for(const sign of [-1,1]){
  const x=sign*.138
  pad(x,.391,.151,.067,.241,.062,web,-sign*.251,.61*sign)
  tab(x,.405,.186,.063,.078,.025,strap,-sign*.251)
  tab(x,.409,.202,.053,.011,.008,edge,-sign*.251)
  tab(x,.382,.201,.057,.018,.011,base,-sign*.251)
  pad(sign*.193,.123,-.097,.122,.22,.093,strap,sign*.076,-sign*.914)
  tab(sign*.186,.117,-.158,.037,.146,.024,soft)
  pad(sign*.17,.28,-.144,.09,.219,.123,soft,sign*.035,-sign*.527)
  tab(sign*.122,.252,-.268,.022,.18,.014,strap)
  for(let j=0;j<2;j++){
   tab(sign*.079,.309-.025*j,.207,.051,.016,.01,web)
   tab(sign*.079,.305-.025*j,.213,.004,.014,.004,strap)
  }
 }
 for(const i of [-1,0,1]){
  const x=i*.099,z=.187-Math.abs(i)*.019
  pad(x,.166,z,.094,.171,.081,web,i*.04,i*.27)
  pad(x,.221,z+.041,.091,.071,.018,soft,i*.04,i*.101)
  tab(x,.173,z+.046,.018,.105,.011,strap)
  tab(x,.147,z+.056,.034,.028,.017,black)
  tab(x,.148,z+.067,.019,.009,.007,edge)
  for(const s of [-1,1])tab(x+s*.027,.15,z+.043,.003,.079,.003,0xaba38c)
 }
 pad(0,.264,-.212,.284,.335,.099,soft)
 pad(0,.264,-.268,.213,.188,.052,strap)
 tab(0,.384,-.267,.15,.024,.018,accent)
 for(let j=0;j<3;j++){
  tab(0,.207+j*.051,-.296,.225,.022,.009,web)
  for(let i=-2;i<=2;i++)tab(i*.045,.207+j*.051,-.301,.006,.022,.005,base)
 }
 for(const s of [-1,1]){
  tab(s*.122,.276,-.272,.024,.212,.022,black)
  tab(s*.123,.31,-.286,.041,.049,.016,edge)
  tab(s*.123,.31,-.3,.022,.024,.017,base)
 }
 tab(.161,.467,-.237,.009,.198,.009,black)
 pad(.158,.339,-.227,.078,.118,.084,base)
 tab(.158,.37,-.27,.047,.024,.012,edge)
 for(let j=0;j<3;j++)tab(.158,.345-j*.012,-.272,.044,.005,.009,black)
}

export function glove(add:Add,b:number,s:number,strap:number){
 const dark=0x232428,cloth=0x443e38
 const palm=chamfered([[-.064,.002,.064,.076,.019],[-.033,0,.092,.088,.021],[.023,0,.085,.104,.023],[.055,.006,.071,.088,.017]])
 add(b,palm,strap,s*.004,0,0)
 for(let j=0;j<4;j++){
  const z=.042-j*.023,length=.057-.006*Math.abs(j-1)
  const finger=chamfered([[-length/2,0,.024,.023,.006],[0,.002,.026,.024,.008],[length/2,0,.02,.024,.005]])
  add(b,finger.rotateY(s*Math.PI/2).rotateZ(s*.221),dark,s*.003,.044,z)
  add(b,new T.BoxGeometry(.022,.033,.021).rotateZ(-s*.255),cloth,-s*.027,.036,z)
  add(b,new T.BoxGeometry(.023,.006,.012),0x8c7961,s*.013,.058,z)
 }
 add(b,new T.SphereGeometry(1,6,4).scale(.021,.029,.05).rotateX(.62),dark,s*.033,.013,.021)
}
