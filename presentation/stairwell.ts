import {stairs,steps} from '../map/measurements.ts'
import type {Scenery} from './world.ts'
// V5 6768. Window and small vase above a dark two-flight stair.
export function stairwell({box,rod,ball}:Scenery){
 const {x,width:w,toe,run,count,level,back,exit,door,edge}=stairs
 const {west,east,l,r,turn,rise}=steps,h=level*.5
 const brass=0xc29557,dark=0x241c1b,oak=0x55301a,ivory=0xf4e1bf
 const angle=Math.atan2(rise,run),depth=run*count
 // Side panels and rails parallel to each set of noses.
 for(const s of [-1,1]){
  const X=s<0?west:east,Y=(s<0?.5:1.5)*h,Z=(toe+turn)*.5
  const length=Math.hypot(depth,h)
  box(x,Y+1.028,Z,.077,.081,length+.036,oak,'wood',0,-s*angle)
  box(x,Y+.904,Z,.04,.038,length,dark,'iron',0,-s*angle)
  box(X-s*.028,Y+.462,Z,.057,1.19,depth,0xcbb895,'enamel',0,0,0,s*rise/run)
  for(const y of [1.012,1.076])box(X-s*.052,Y+y,Z,.119,.064,length,ivory,'wood',0,-s*angle)
  for(let j=0;j<count;j++){
   const z=Z+s*((j+.5)*run-depth*.5),y=(j+1)*rise+(s<0?0:h)
   box(s<0?l:r,y-.009,z-s*(run*.5-.004),w*.5,.035,.034,0x522b17,'wood')
   box(X-s*.058,y+.416,z,.026,.834,.024,ivory)
  }
  for(const z of [toe,turn]){
   const y=z===turn?h:s===1?level:0
   rod(x,y+.569,z,.063,1.123,dark)
   rod(x,y+1.115,z,.082,.044,brass)
   ball(x,y+1.22,z,.147,.18,.147,oak,'wood')
  }
  const q=x+s*.632
  box(q,h+1.616,back+.021,.106,2.388,.126,ivory)
  for(let i=0;i<5;i++){
   const mid=x+s*(.518+i*.096),z=back+.117+Math.sin(i*2.607)*.038
   box(mid,h+2.159,z,.146,1.426,.094,i%2?0xdfbd8c:0xb99368,'cloth',0,0,s*.212)
   box(mid-s*.045,h+.757,z,.153,1.529,.093,i%2?0xebb98d:0xe3c192,'cloth',0,0,-s*.109)
  }
  box(x+s*.627,h+1.525,back+.202,.443,.074,.064,0x936e46,'wood')
 }
 for(const y of [.465,2.781])box(x,h+y,back+.042,1.424,.082,.186,ivory)
 box(x,h+1.614,back+.018,.043,2.234,.074,0x5d4b3c)
 box(x,h+1.511,back+.03,1.259,.047,.062,dark)
 rod(x,h+2.942,back+.169,.031,2.211,brass,0,Math.PI/2)
 const table=west+.273
 box(table,h+.76,back+.362,.545,.064,.614,oak,'wood')
 rod(table,h+.967,back+.362,.075,.338,0x52838a,0,0,1.41,'porcelain')
 for(let j=0;j<9;j++){
  const a=2.44*j
  ball(table+Math.cos(a)*.111,h+1.198+j*.017,back+.36+Math.sin(a)*.115,.138,.265,.077,j%2?0x38562f:0x556c35,'plain',-a,0,-.732)
 }
 // Double sconces. The light positions coincide with the emitter centres.
 for(const [sx,sy,sz,s] of [[west,3.34,-10.661,1],[east,3.684,-11.846,-1],[east,5.198,-8.911,-1]]){
  rod(sx+.042*s,sy-.146,sz,.137,.074,oak,0,Math.PI*.5)
  box(sx+.143*s,sy-.171,sz,.28,.042,.054,brass)
  box(sx+.227*s,sy-.171,sz,.042,.046,.334,brass)
  for(const off of [-.157,.157]){
   rod(sx+.227*s,sy-.084,sz+off,.024,.184,brass)
   rod(sx+.227*s,sy+.016,sz+off,.098,.183,0xffdb9b,0,0,.71,'lit')
  }
 }
 const sign=west-.54
 box(sign,1.887,-8.113,.703,.422,.059,0x322c25)
 for(let i=0;i<4;i++)box(sign-.196+i*.097,1.819+.049*i,-8.076,.095,.038,.027,ivory)
 box(sign+.196,1.904,-8.076,.034,.27,.027,ivory)
 // Tipped seat and worn cushions under the right flight.
 box(r,1.948,-9.041,1.496,.275,.229,0x9e7652,'cloth')
 for(const s of [-1,1]){
  ball(r+s*.329,1.287,-9.036,.625,1.055,.217,0x9a7041,'cloth')
  box(r+s*.726,1.197,-9.021,.104,1.475,.17,oak,'wood')
 }
 // Recessed outer leaf and dark architrave in the upper doorway.
 for(const s of [-1,1]){
  box(r+s*(door*.5+.046),level+1.261,exit,.093,2.538,.261,dark,'wood')
  for(let j=0;j<3;j++)box(r+.684-s*.041,level+.466+j*.742,exit+.696,.041,.573,.971,0x483322,'wood')
 }
 box(r,level+2.485,exit,door+.227,.111,.266,dark,'wood')
 ball(r+.571,level+1.123,exit+1.124,.107,.107,.107,brass,'iron')
 box(0,level+.013,-6.08,6.736,.025,2.814,0xb48770,'tile')
 for(let i=0;i<2;i++)for(let j=0;j<4;j++){
  const z=edge-.68+i*.38+(j-1.5)*.095
  box(-.1,level+(i+1)*.163,z,1.891,.017,.088,j%2?0xd19865:0xbb8157,'wood')
 }
 box(0,level+.48,edge,7.071,.058,.249,0xe2c0a2,'stucco')
 rod(1.19,level+.624,edge,.137,.234,0x98421d,0,0,1.258)
 rod(1.19,level+.736,edge,.189,.056,0xbd7041)
 rod(1.19,level+.768,edge,.153,.012,0x3f271e)
 // Sloped roof farther south over the walled-off bedroom ceiling.
 box(0,4.062,6.421,10.231,.185,3.818,0xc66742,'roof',0,-.231)
 for(const s of [-1,1])box(4.72*s,5.107,-5.934,2.908,.137,2.687,0xbf6844,'roof',0,0,s*.629)
}
