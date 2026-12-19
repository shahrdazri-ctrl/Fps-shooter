import type {Scenery} from './world.ts'
import {generator} from './fabric.ts'
import {lamps} from '../map/lights.ts'
import {portals} from '../map/measurements.ts'
const light=0xffda8d,gold=0xd6a153,ivory=0xf3dfbc,walnut=0x603522,black=0x292725
export function decorate(world:Scenery){
 const {box,ball,rod}=world,rnd=generator(10411)
 const plant=(x:number,y:number,z:number,s=1)=>{
  rod(x,y+.158*s,z,.171*s,.321*s,0x9e502d,0,0,1.34)
  rod(x,y+.33*s,z,.238*s,.069*s,0xd47b4e);rod(x,y+.37*s,z,.21*s,.012,0x41291a)
  for(let j=0;j<9;j++){
   const t=j*2.4
   ball(x+Math.cos(t)*.144*s,y+(.48+rnd()*.18)*s,z+Math.sin(t)*.144*s,.155*s,(.36+rnd()*.33)*s,.052*s,[0x697441,0x738740,0x466638][j%3],'plain',-t,0,-.64)
  }
 }
 function shade(x:number,y:number,z:number,s=1){
  rod(x,y+.025*s,z,.154*s,.049*s,0x654d2b);rod(x,y+.26*s,z,.024*s,.48*s,gold)
  ball(x,y+.213*s,z,.105*s,.215*s,.105*s,0x5a4328)
  rod(x,y+.55*s,z,.253*s,.294*s,0xffdba1,0,0,.63,'lit')
  rod(x,y+.401*s,z,.259*s,.014*s,gold);rod(x,y+.703*s,z,.164*s,.014*s,gold)
 }
 function chandelier(x:number,y:number,z:number,n=6){
  rod(x,3.226,z,.375,.046,ivory);rod(x,3.192,z,.273,.049,gold);rod(x,3.148,z,.136,.054,walnut)
  rod(x,(y+3.141)/2,z,.017,3.141-y,gold)
  ball(x,y,z,.235,.238,.235,gold)
  for(let i=0;i<n;i++){
   const t=i*2*Math.PI/n,dx=Math.cos(t),dz=Math.sin(t),a=x+.389*dx,b=z+.389*dz
   box(x+.194*dx,y,z+.194*dz,.404,.032,.033,0xc79c55,'plain',-t)
   rod(a,y+.11,b,.017,.216,gold);rod(a,y+.213,b,.09,.057,gold,0,0,1.4)
   ball(a,y+.292,b,.135,.18,.135,0xffe7b5,'lit')
   ball(a,y-.068,b,.047,.172,.051,0xffe8b8)
  }
  ball(x,y-.144,z,.174,.137,.174,0xffdc89,'lit')
 }
 for(const [x,y,z] of lamps){
  if(x===-11.6||x===10.49||x===10.44||x===-10.5)chandelier(x,y-.079,z)
  else if(y>2){rod(x,(y+3.25)/2,z,.023,3.25-y);rod(x,y+.03,z,.24,.066,0x513d27);ball(x,y-.041,z,.298,.206,.298,0xffe2a4,'lit')}
 }
 // Framed landscape on the living room feature wall and nightstands.
 function picture(x:number,y:number,z:number,w:number,h:number,axis:'x'|'z',face=1){
  const a=axis==='x'
  for(const [k,sz,c,m] of [[0,1,walnut,'wood'],[.021,.94,gold,'plain'],[.032,.88,0xffffff,'art']] as const)
   box(x+(a?k*face:0),y,z+(!a?k*face:0),a?.04:w*sz,h*sz,a?w*sz:.04,c,m)
 }
 for(const p of portals)if(p.style==='glass'||p.style==='french'){
  const a=p.axis==='x',exterior=Math.abs(p.at)>9,e=p.at>0?-1:1
  const shift=exterior?e:-e,plane=p.at+shift*.24
  const col=p.id.startsWith('W')?0xa06522:0xa8994d
  if(a)box(plane,2.842,p.c,.077,.077,p.width+.75,gold)
  else box(p.c,2.842,plane,p.width+.75,.077,.077,gold)
  for(const sign of [-1,1])for(let j=0;j<7;j++){
   const q=p.c+sign*(p.width/2+.32-j*.078)
   const fold=(j%2)*.064
   box(a?plane+fold:q,1.455,a?q:plane+fold,a?.103:.088,2.728,a?.088:.103,j%2?col:col+0x211700,'cloth',a?0:.064,0,a?.038:0)
  }
 }
 // Carpet, sideboard, cabinet doors, books and loose papers.
 box(-10.84,.009,2.10,3.67,.013,2.76,0xffe2bc,'rug')
 box(-7.951,.842,-.10,.793,.058,2.601,0x4c2717,'wood')
 box(-8.23,.11,-.10,.103,.14,2.47,walnut)
 for(let j=0;j<4;j++){
  const z=-1.1+j*.653
  box(-8.27,.449,z,.03,.624,.561,0x54291a,'wood')
  box(-8.29,.449,z,.022,.524,.477,0x432014,'wood')
  ball(-8.337,.572,z+.174,.047,.047,.047,gold)
 }
 box(-8.019,1.091,.35,.031,.368,.592,0x587682,'iron')
 box(-8.04,1.117,.35,.009,.236,.486,0x899f96)
 for(let j=0;j<3;j++)box(-8.047,1.116-j*.041,.36,.01,.011,.341,0x576771)
 shade(-7.98,.878,-.94,.912)
 picture(-7.54,1.947,.087,.94,1.061,'x',-1)
 picture(-13.845,1.84,-2.642,1.5,1.05,'x')
 plant(-7.95,0,1.486,.831)
 for(let j=0;j<27;j++)box(-8.48-rnd()*2.12,.019+j*.00041,-1.24+rnd()*2.31,.216,.003,.291,[ivory,0xe1bf73,0xc6b094][j%3],'plain',rnd()*2)
 for(let j=0;j<15;j++)ball(-10.07+rnd()*.65,.016,.12+rnd()*.53,rnd()*.371,.006,rnd()*.673,0x6c291c,'plain',rnd())
 // Upholstery, tuft and bolster seams
 box(-13.731,.756,2.21,.297,.862,2.79,0xc6ab7b,'cloth')
 for(let j=0;j<3;j++){
  const z=1.36+j*.85
  box(-13.272,.826,z,.991,.144,.818,0xd5bf9b,'cloth')
  ball(-13.572,1.02,z,.374,.607,.849,0xb49974,'cloth',0,0,-.19)
  ball(-13.387,1.06,z,.03,.041,.041,0x3a442d)
 }
 for(const s of [-1,1])box(-13.232,.835,2.21+s*1.307,1.241,.417,.197,0xb3986f,'cloth')
 ball(-13.044,1.066,3.033,.286,.554,.576,0xb28149,'damask',0,.463,.377)
 shade(-13.4,.016,3.99,1.87)
 box(-13.12,.826,-1.493,1.15,.849,.214,0x954626,'cloth')
 for(const s of [-1,1])box(-13.12+s*.489,.683,-1,.215,.54,1.18,0x9b583a,'cloth')
 box(-12.94,.793,-3.08,1.14,.056,2.062,0x9a663c,'wood')
 for(const s of [-1,1])for(const j of [-1,1]){
  const z=-3.08+j*.486
  rod(-12.94+s*.346,.848,z,.165,.025,ivory)
  rod(-12.94+s*.346,.869,z,.119,.02,0xecc296)
  box(-12.94+s*.68,.46,z,.34,.07,.426,0x654328,'wood')
  box(-12.94+s*.824,.61,z,.063,1.047,.449,0x745337,'wood')
 }
 plant(-12.94,.848,-3.08,.523)
 // Galley cabinets and working surfaces
 for(const s of [-1,1]){
  const west=s<0,paint=west?0xece1bd:0x918c72
  for(let j=0;j<8;j++){
   const x=(6.266+j*.846)*s
   box(x,.48,-9.107,.796,.831,.051,paint,'wood')
   box(x,.48,-9.077,.665,.673,.033,west?0xffefce:0xb5a084,'wood')
   ball(x+.28,.724,-9.013,.086,.082,.072,gold)
   if(!west&&[3,4].includes(j))continue
   box(x,2.236,-9.63,.844,1.242,.53,paint,'wood')
   box(x,2.224,-9.342,.737,1.086,.043,west&&j%3?0x535c54:paint,'wood')
   if(west&&j%3){
    box(x,2.213,-9.318,.032,1.069,.027,ivory)
    for(const y of [2.031,2.424])box(x,y,-9.32,.722,.041,.026,ivory)
   }
   ball(x-.281,1.834,-9.298,.067,.067,.068,gold)
   box(x,1.583,-9.421,.661,.022,.031,0xffdf9f,'lit')
  }
  box(9.24*s,.962,-9.492,6.978,.083,.876,0xe5d7ae,'tile')
  box(7*s,1.027,-5.517,3.246,.082,.931,0xe1c9ab,'tile')
  for(let k=0;k<4;k++){
   box((5.839+.777*k)*s,.54,-5.949,.721,.813,.049,paint,'wood')
   box((5.839+.777*k)*s,.642,-5.979,.562,.442,.021,0xf0d3a4,'wood')
   ball((5.839+.777*k)*s,.883,-6.017,.072,.074,.061,gold)
  }
  box(13.142*s,1.533,-8.807,1.059,.025,.021,black)
  box(12.789*s,1.179,-8.727,.05,.432,.11,0xcabba1)
  for(let j=0;j<5;j++)box(s*(13.262+rnd()*.284),1.703+rnd()*.36,-8.811-j*.003,.151,.172,.016,j%2?ivory:0xc18238,'plain',0,0,.12*j)
  if(west){
   box(-11.41,1.251,-9.474,.483,.516,.427,0x474c44,'iron')
   box(-11.41,1.304,-9.228,.407,.288,.101,black);rod(-11.41,1.087,-9.146,.074,.157,ivory)
   box(-6.51,1.162,-5.507,.252,.163,.311,0x555747,'iron',.57)
   rod(-13.842,2.319,-7.73,.265,.068,0x473a23,0,-Math.PI/2);rod(-13.797,2.319,-7.73,.23,.014,ivory,0,-Math.PI/2)
   box(-13.776,2.391,-7.73,.02,.144,.014,black);box(-13.776,2.319,-7.673,.02,.016,.126,black)
  }else{
   box(9.23,1.015,-9.462,1.39,.033,.778,0x565a55,'iron')
   for(const a of [-1,1])for(const j of [-1,1])rod(9.23+.326*a,1.047,-9.453+j*.178,.156,.031,black)
   box(9.23,.453,-9.023,1.36,.775,.212,0x504e43,'iron');box(9.23,.423,-8.909,1.226,.456,.014,black)
   box(9.23,2.395,-9.511,.69,1.017,.542,0x77756d,'iron');box(9.23,1.873,-9.459,1.537,.215,.735,0x6a6963,'iron')
  }
  for(let k=0;k<4;k++)rod((6.1+k*.152)*s,1.153,-9.298,.057,.304,[0xaf4b2a,0x85713d,ivory][k%3])
  // Bathroom fixtures and tiled splashback
  box(3*s,1.31,-9.874,3.679,2.606,.067,0xacc6b7,'tile')
  box(4.821*s,1.558,-9.322,.054,.976,.891,0x657a75,'iron')
  ball(4.391*s,.881,-9.326,.795,.14,.838,ivory)
  ball(4.377*s,.938,-9.326,.58,.042,.611,0x677573)
  rod(4.67*s,1.008,-9.42,.028,.257,0x737573)
  box(1.729*s,.703,-9.715,.67,.533,.234,ivory)
  ball(1.729*s,.472,-9.43,.66,.122,.69,0xf9eacb)
 }
 box(0,.009,-7.02,8,.013,1.52,0xffffff,'runner')
 for(let j=0;j<25;j++){
  const x=-3.696+j*.307
  for(const s of [-1,1])box(x,.018,-7.02+s*.318,.062,.008,.786,0xd8ccb2,'cloth',s*-.62)
 }
 for(const s of [-1,1]){
  for(let j=0;j<7;j++)rod(s*.972,.51+.14*j,-8.132-j*.276,.024,.93,black)
  box(s*.972,1.415,-8.974,.061,.078,1.926,walnut,'wood',0,.463)
 }
 box(0,2.57,-9.848,1.35,.57,.044,0x373738)
 for(let j=0;j<4;j++)box(-.42+j*.175,2.445+j*.065,-9.802,.164,.06,.031,ivory)
 box(.36,2.58,-9.8,.064,.35,.024,ivory)
 plant(-4.67,0,-5.187,1.24)
 shade(-3.6,.953,-5.15)
 for(let j=0;j<24;j++)ball(2+rnd()*.78,1.257+rnd()*.83,-4.716,.012+rnd()*.086,.054,.025,0x4a2d22)
 // Surveillance room and damaged masonry
 box(10.49,.782,-.33,2.502,.056,1.09,0x66503a,'wood')
 for(const x of [9.895,10.77]){
  box(x,1.014,-.429,.095,.449,.067,black)
  box(x,1.321,-.429,.749,.487,.109,black)
  box(x,1.321,-.359,.662,.412,.035,0x416461,'iron')
  for(let i=0;i<7;i++)box(x-.22+rnd()*.118,1.44-i*.038,-.333,.18+rnd()*.23,.009,.015,0x99ceb7)
  box(x,.832,-.015,.58,.048,.229,black)
 }
 for(let j=0;j<7;j++){
  box(12.787,.24+j*.27,-1.832,1.405,.212,.06,0x262c2a,'iron')
  box(12.609,.234+j*.27,-1.788,.743,.087,.018,0x605b4f)
  for(let k=0;k<3;k++)box(13.149+k*.064,.283+j*.27,-1.79,.027,.033,.016,k%2?0xff8233:0x95cd7c,'lit')
  box(6.286,.129+j*.186,-2.462,.082,.169,1.927,0x63685f,'iron')
  box(6.35,.129+j*.186,-2.462,.079,.043,.46,0x928575)
 }
 box(13.83,1.77,2.629,.093,1.368,2.392,0xf4ede0)
 for(let j=0;j<12;j++){
  box(13.738-j*.001,1.457+rnd()*.739,1.654+rnd()*1.968,.021,.257,.187,j%3?0xf2cda1:0xa36247,'art',0,rnd()*.42)
 }
 for(let j=0;j<3;j++){
  const t=j*2.094
  box(12.367+Math.cos(t)*.178,.682,.036+Math.sin(t)*.178,.046,1.418,.044,0x393637,'iron',-t,0,.266)
 }
 box(12.368,1.428,.035,.538,.226,.198,0x252428)
 rod(12.066,1.432,.034,.126,.24,black,0,Math.PI/2)
 for(let j=0;j<25;j++)box(10.961+j*.065,.023,.256+Math.sin(j*.35)*.139,.082,.017,.026,black,'plain',Math.sin(j))
 for(const s of [-1,1]){
  for(let j=0;j<13;j++)box(8.027,.107+j*.187,2.803+s*(1.121-rnd()*.101),.354+rnd()*.042,.18,.174,0x79503e,'plaster',.07)
  box(13.76+s*.237,1.399,4.074,.065,2.838,.097,0xbc311e,'iron',0,.164)
 }
 for(let j=0;j<9;j++)box(13.76,.179+j*.292,3.876+j*.047,.495,.066,.076,0xc64425)
 box(12.631,.55,3.795,1.216,.963,.063,0x302823)
 box(12.631,1.213,4.081,2.217,.143,.868,0xe5c89a,'tile')
 picture(12.638,1.984,4.442,1.312,.879,'z',-1)
 // Bedrooms and both studies
 for(const s of [-1,1]){
  const east=s>0
  box(10.878*s,.012,7.567,2.549,.018,3.808,east?0xb3ac92:0x9f876d,'rug')
  box(13.664*s,.662,7.225,.167,1.36,2.189,0x725242,'wood')
  for(const j of [-1,1])ball(13.029*s,.734,7.218+j*.502,.913,.291,.921,0xffebca,'cloth',.091*j,0,.127*s)
  box(11.77*s,.687,7.242,1.794,.166,2.141,east?0xd9bb87:0x698284,east?'damask':'cloth')
  for(let j=0;j<6;j++)ball(s*(11.982+rnd()*.415),.752,6.437+j*.313,.643,.127+rnd()*.139,.417,0xdbcea7,'cloth',.371*j)
  for(const z of [5.737,8.785]){
   box(s*11.781,.345,z,.658,.688,.65,0x895333,'wood');shade(s*11.781,.69,z,.731)
  }
  box(s*13.28,1.343,5.553,.946,1.835,.056,0x2a2723)
  for(let i=0;i<4;i++)box(s*(12.921+i*.202),1.442,5.604,.151,.97,.11,[0x635444,0x994929,0x6d725d][i%3],'cloth')
  picture(12.15*s,1.921,9.85,.89,.948,'z',-1)
  // Thumbtacks and pinned notes beside the low opening
  box(5.84*s,1.644,9.862,1.292,.882,.057,0xa86c42,'wood')
  for(let j=0;j<6;j++)box((5.432+rnd()*.892)*s,1.45+rnd()*.387,9.812-j*.003,.164,.273,.009,j%3?ivory:0xf6ba45,'plain',0,0,rnd()*.48-.24)
  box(5.627*s,1.157,9.416,.634,.48,.162,black)
  box(5.627*s,1.157,9.328,.536,.392,.014,0x587374,'iron')
  for(let i=0;i<3;i++){
   box(s*(.61+i*.61),1.173,5.653,.578,.821,.151,0x4d514c)
   box(s*(.61+i*.61),1.183,5.744,.45,.064,.056,0xa19875)
  }
  shade(s*2.872,.785,8.202,.946)
  for(let j=0;j<8;j++)box((1.557+rnd()*.882)*s,.779+j*.003,8.077+rnd()*.347,.241,.007,.313,ivory,'plain',rnd())
  box(1.55*s,1.073,8.259,.664,.587,.471,0x473b35,'iron')
  box(1.55*s,1.082,7.994,.543,.447,.067,0x476563)
  for(let j=0;j<7;j++)box(1.48*s,1.216-j*.044,7.951,.214+rnd()*.17,.011,.021,0x76be91)
  plant(12.91*s,0,11.383,.879)
 }
 ball(-9.537,.536,9.626,.477,.717,.193,0xaa5e26)
 ball(-9.537,.643,9.53,.209,.214,.02,black);box(-9.536,1.168,9.629,.098,.987,.085,walnut)
 exterior(world)
}
function exterior({box,rod,ball}:Scenery){
 const rnd=generator(932)
 for(const s of [-1,1]){
  // Courtyard faces continue past the lethal plane.
  for(let k=0;k<5;k++){
   const y=-1.91-k*3.411
   box(5.251*s,y,0,.5,3.412,9.2,0xb7836d,'plaster')
   box(0,y,s*4.855,10,3.412,.5,0xc4866c,'plaster')
   box(4.896*s,y-1.292,0,.246,.17,9.179,0xdac6a2)
   for(let j=-1;j<=1;j++){
    box(4.98*s,y,j*2.975,.124,1.832,1.306,0x363639)
    box(j*3.238,y,s*4.549,1.321,1.807,.08,0x292f2d)
    box(j*3.238,y-.859,s*4.519,1.553,.154,.201,ivory)
   }
  }
  for(const t of [-1,1]){
   box(4.839*s,1.721,.92+t*1.86,.124,2.197,.881,0x4f7165,'wood')
   for(let j=0;j<12;j++)box(4.763*s,.756+j*.173,.92+t*1.86,.049,.077,.792,0x7b9887)
   box(4.711*s,1.982,.621+t*2.341,.206,.338,.205,0xf9d891,'lit')
   for(const k of [-1,1])box(4.711*s,1.982+k*.192,.621+t*2.341,.299,.059,.27,black)
  }
  for(let k=0;k<27;k++){
   const x=6.945*s+rnd()*.8
   ball(x,.314+rnd()*.6,12.191,.13,.23,.11,k%4?0x6e8b37:0xb76069)
  }
  box(7.348*s,.149,12.137,1.047,.349,.228,0x995336)
  for(let j=0;j<10;j++)box(4.78*s,.119+j*.069,10.925,.706,.027,.023,0x454c49)
  box(8.54*s,2.384,10.308,.306,.531,.185,light,'lit')
  rod(8.54*s,2.678,10.308,.218,.129,black,0,0,.36)
  for(let i=0;i<3;i++)rod(s*1.131,-6,10.652+i*.611,.041,11.819,0x62564a)
 }
 box(0,-17.5,0,22,.3,16,0x26282b)
 box(0,-13.5,16,130,.23,61,0x5a5450)
 for(let j=-4;j<=4;j++){
  const x=7.793*j,y=rnd()*4.8-.781,z=24.2+rnd()*2.69
  box(x,y-9,z,7.715,18,6,[0xc69e76,0xd9b68c,0xdda481,0xe0cea8][(j+8)%4],'plaster')
  for(const s of [-1,1])box(x,y+.632,z+1.487*s,7.84,.27,3.649,0x99432b,'roof',0,.499*s)
  for(let k=0;k<5;k++)for(let m=-1;m<=1;m++){
   box(x+m*2.18,y-1.957-k*3.27,z-3.043,1.148,1.813,.124,0x4e5a5d)
   box(x+m*2.18,y-2.857-k*3.27,z-3.165,1.37,.144,.323,ivory)
  }
  box(x-2.046,y+1.623,z,.764,2.304,.787,0xa17658)
 }
}
