import type {Scenery} from './world.ts'
import {terminals} from '../map/measurements.ts'
import {generator} from './fabric.ts'

const ink=0x282629,steel=0x878277,bone=0xe9d7b6,red=0xce3924
export function watchRoom({box,ball,rod}:Scenery){
 const rnd=generator(148724)
 // The camera sees the backs of these monitors when coming from the kitchen.
 for(const [i,z] of terminals.entries()){
  const screen=i===2||i===4
  box(22.064,1.071,z,.046,.383,.471,0xbdb29c)
  box(22.035,1.075,z,.016,.32,.392,ink)
  box(22.024,1.075,z,.009,.297,.369,screen?0x85a7a3:0x352d32,'enamel')
  box(22.021,.859,z,.059,.013,.016,0x5dce98,'lit')
  if(screen){
   box(22.014,1.16,z,.007,.082,.111,0x3e4957)
   for(let k=0;k<6;k++)box(22.012,1.132-.026*k,z+.074,.007,.008,.114+rnd()*.108,0xc1e9dc)
  }
  for(let j=0;j<7;j++)box(22.354,1.134+j*.014,z,.195,.008,.522,0x424140)
  box(21.924,.862,z,.185,.029,.442,0x5f5e55,'iron')
  for(let j=0;j<4;j++)box(21.859+j*.042,.883,z,.028,.016,.392,bone)
 }
 for(const z of [-2.305,-.292])for(let j=0;j<2;j++){
  box(21.925,.161+j*.307,z,.032,.272,.493,0x353236,'iron')
  box(21.902,.189+j*.307,z,.043,.023,.121,steel)
 }
 // Metal equipment rack, patch panels, reel deck and two locked cabinets.
 for(const z of [.727,1.244,1.758]){
  for(const t of [-1,1])box(21.681,.806,z+t*.238,.036,1.477,.025,0x514c47,'iron')
  if(z===.727){
   box(21.652,1.19,z,.098,.521,.426,0x555451,'iron')
   box(21.595,1.252,z-.068,.016,.155,.168,0x549435,'lit')
   for(let j=0;j<6;j++){
    const y=.136+j*.137
    box(21.649,y,z,.103,.124,.456,0x303034,'iron')
    box(21.589,y,z-.051,.033,.029,.255,steel)
    for(let k=0;k<3;k++)box(21.584,y+.022,z+.11+k*.031,.038,.018,.015,k%2?0xe95723:0x67b468,'lit')
   }
   rod(21.524,.767,.446,.022,1.073,ink)
   for(const y of [.238,1.298])rod(21.624,y,.446,.023,.23,ink,0,1.571)
  }else for(let j=0;j<4;j++){
   const y=.226+j*.362
   box(21.679,y,z,.054,.344,.427,0x474849,'iron')
   box(21.648,y+.086,z,.022,.058,.157,0xab9d87)
   box(21.628,y+.006,z,.057,.028,.182,ink)
  }
 }
 for(const z of [2.587,-3.314]){
  rod(21.434,.269,z,.025,.446,steel)
  rod(21.434,.137,z,.046,.244,ink)
  ball(21.434,.456,z,.47,.131,.514,0x403c39,'cloth')
  box(21.203,.608,z,.029,.369,.077,steel)
  box(21.185,.762,z,.076,.234,.415,0x3b3939,'cloth',0,0,.142)
  for(let i=0;i<5;i++){
   const t=i*1.25664
   box(21.434+Math.cos(t)*.149,.091,z+Math.sin(t)*.149,.281,.029,.034,steel,'iron',-t,0,-.19)
   ball(21.434+Math.cos(t)*.279,.049,z+Math.sin(t)*.279,.083,.096,.075,ink)
  }
 }
 // Above the left bank, a floor plan and contact prints.
 box(22.832,1.91,-3.352,.059,1.058,1.282,0x523f35)
 box(22.795,1.91,-3.352,.021,.993,1.212,0xc2ad87,'folio')
 for(let j=0;j<5;j++)box(22.79-.004*j,1.713+(j%2)*.37,-2.666+.143*j,.014,.226,.323,0xa79889,'art',0,rnd()*.28-.14)
 for(let j=0;j<11;j++)box(22.267,.853+j*.009,-2.429+rnd()*.241,.335,.008,.242,bone,'folio',rnd()*.7)
 // Wheeled evidence board turned towards the breach. Clip the notes to its near side.
 for(const x of [20.89,22.656]){
  box(x,.107,7.572,.068,.063,.584,steel,'iron')
  for(const z of [7.34,7.79])rod(x,.054,z,.054,.064,ink,0,1.571)
  box(x,.398,7.568,.061,.606,.068,steel,'iron')
 }
 for(const y of [.631,2.166])box(21.773,y,7.56,2.055,.041,.128,steel,'iron')
 for(const x of [20.784,22.758])box(x,1.395,7.556,.036,1.581,.106,steel,'iron')
 for(let i=0;i<16;i++){
  const x=20.986+(i%5)*.331+rnd()*.152,y=1.953-Math.floor(i/5)*.352+rnd()*.095
  const a=(rnd()-.5)*.551,z=7.517-i*.002
  if(i%4===1){
   box(x,y,z,.152,.147,.012,i===1?0xe1a03a:0xdca493,'plain',0,0,a)
  }else{
   box(x,y,z,.211,.264,.012,bone,'folio',0,0,a)
   if(i%3)box(x,y+.018,z-.008,.172,.187,.009,0x9a8c84,i%2?'art':'still',0,0,a)
  }
  ball(x,y+.065,z-.019,.029,.029,.021,i%3?red:0x365172)
 }
 // Two cameras, fine legs, pan arms and wound cables.
 for(const z of [3.971,6.68]){
  for(let j=0;j<3;j++){
   const t=j*2.094
   for(let k=0;k<2;k++){
    const y=.346+.637*k,r=.304-y*.225
    box(22.178+Math.cos(t)*r,y,z+Math.sin(t)*r,k?.03:.021,.722,.026,steel,'iron',-t,0,.218)
    if(!k)box(22.178+Math.cos(t)*.301,.04,z+Math.sin(t)*.301,.054,.071,.05,ink)
   }
  }
  rod(22.178,1.294,z,.062,.103,ink)
  box(22.178,1.427,z,.172,.134,.21,0x27292f,'iron')
  rod(22.317,1.442,z,.061,.167,ink,0,1.571)
  rod(22.392,1.442,z,.076,.054,0x43454b,0,1.571,1.173,'iron')
  box(22.088,1.335,z-.137,.226,.023,.023,ink,'plain',-1.07)
  for(let j=0;j<18;j++){
   const a=j*Math.PI/9
   box(21.978+Math.cos(a)*.389,.013,z+Math.sin(a)*.334,.139,.012,.013,0x5a4940,'plain',-a-1.57)
  }
 }
 for(let i=0;i<42;i++){
  const t=i*.181
  box(21.534+Math.sin(t)*.251,.019,-2.64+.116*i,.017,.013,.129,ink,'plain',.363*Math.cos(t))
 }
 // Ragged cut. Depth comes from alternating layers of lath, plaster and exposed brick.
 for(const s of [-1,1])for(const side of [-1,1]){
  for(let j=0;j<12;j++){
   const y=.109+j*.199,r=rnd()
   box(16.4+side*.167,y,2.8+s*(1.213+.069*r),.035,.187,.321+r*.185,j%3?0x8c513e:0x734c38,'plaster',0,.025-r*.093)
   box(16.4+side*.187,y,2.8+s*(1.398+.156*r),.026,.227,.34,0xbca37b,'plaster',0,.316-r*.646)
   box(16.4+side*.207,y,2.8+s*(1.591+.165*r),.015,.247,.393,0x909673,'damask',0,r*.578-.25)
  }
  for(let k=0;k<7;k++)box(16.4+side*.188,2.568+rnd()*.086,2.8+s*(k+.5)*.172,.05,.252,.206,0xc3ab8a,'plaster',0,.16-rnd()*.383)
 }
 for(let i=0;i<41;i++){
  const x=16.4+(rnd()-.5)*1.949,z=2.8+(i%2?1:-1)*(.716+rnd()*.629)
  box(x,.016,z,.045+rnd()*.124,.023+rnd()*.029,.092,i%3?0xbba189:0x995340,'plaster',rnd()*3)
 }
 // Cast stone surround, hearth tiles and fire irons.
 for(const z of [4.932,6.528]){
  for(const y of [.119,1.055])box(17.231,y,z,.221,.181,.331,0xcab083,'travertine')
  box(17.249,.582,z,.15,.806,.203,bone,'travertine')
  for(let j=-1;j<=1;j++)box(17.337,.589,z+j*.056,.031,.752,.026,0xb9a182)
 }
 box(17.219,1.109,5.73,.164,.152,1.549,0xc9b185,'travertine')
 box(17.451,.041,5.73,.567,.079,2.262,0x67615b,'tile')
 for(let i=-2;i<=2;i++)rod(17.329,.232,5.73+i*.184,.014,.326,ink)
 box(17.347,.363,5.73,.031,.029,1.087,0x625241)
 for(let j=0;j<3;j++)box(17.224,1.329+.036*j,6.363,.217,.033,.316,j%2?ink:0x86513b,'wood',j*.19)
}

export function personalEffects({box,ball,rod}:Scenery){
 const rnd=generator(1995)
 // Framed jersey and hi-fi. V4 5175–5183, relative position estimated.
 box(-8.945,1.845,9.112,.058,1.344,1.141,ink)
 box(-8.91,1.845,9.112,.022,1.267,1.072,0xebeada)
 box(-8.882,1.791,9.112,.021,.851,.503,0x8f1724,'cloth')
 for(const s of [-1,1]){
  box(-8.881,2.071,9.112+s*.311,.021,.273,.33,0x441523,'cloth',0,s*.499)
  box(-8.866,2.203,9.112+s*.268,.02,.019,.329,0xefbd50,'cloth',0,s*.499)
  box(-8.866,1.698,9.112+s*.237,.017,.642,.021,0xc4913e)
  box(-8.865,2.137,9.112+s*.056,.011,.138,.042,ink,'cloth',0,-s*.891)
 }
 for(const y of [1.894,1.932])box(-8.858,y,9.112,.014,.013,.269,bone)
 box(-8.859,2.008,9.268,.013,.073,.052,0xd3aa68)
 for(const z of [8.61,9.55]){
  box(-8.643,1.039,z,.314,.411,.268,ink)
  for(const y of [.977,1.152]){
   rod(-8.481,y,z,y<1?.094:.051,.019,0x6c6963,0,1.571)
   rod(-8.468,y,z,y<1?.065:.036,.032,0x353333,0,1.571,.667,'iron')
  }
 }
 for(let j=0;j<3;j++){
  box(-8.649,.89+j*.107,9.083,.358,.086,.542,0x242328,'iron')
  box(-8.466,.906+j*.107,9.04,.019,.026,.363,steel)
  rod(-8.447,.89+j*.107,9.293,.027,.043,bone,0,1.571)
 }
 // Guitar tucked at the foot of the cabinet.
 const x=-8.675,z=8.146
 ball(x,.271,z,.213,.478,.509,0x995624,'wood')
 ball(x,.495,z+.05,.193,.329,.362,0xb46523,'wood')
 rod(x+.091,.426,z+.037,.062,.045,ink,0,1.571)
 box(x+.059,.818,z+.112,.071,.721,.071,0x593021,'wood',0,.164)
 box(x+.059,1.188,z+.181,.071,.19,.106,0xa45521,'wood',0,.23)
 for(let k=-1;k<=1;k++)box(x+.109,.685,z+.089+k*.014,.005,.833,.005,bone,'plain',0,.164)
 // Open amplifier and rows of LPs facing the study desk.
 box(-7.149,.424,-3.82,1.69,.639,.042,ink)
 for(let i=0;i<32;i++){
  const h=.311+rnd()*.163
  box(-7.942+.049*i,.16+h/2,-3.772,.043,h,.111,[0x72352a,0xc99851,0x544436,0x333444,bone][i%5])
 }
 box(-7.09,.914,-4.103,.659,.163,.448,ink,'iron')
 rod(-7.127,1.011,-4.068,.189,.031,0x9a8981)
 rod(-7.127,1.028,-4.068,.167,.013,ink)
 rod(-7.127,1.036,-4.068,.037,.008,red)
 for(const a of [-7.802,-6.536]){
  box(a,1.142,-4.142,.414,.681,.351,0x452619,'wood')
  for(const y of [1.047,1.318]){
   rod(a,y,-3.959,y<1.2?.155:.081,.028,ink,1.571)
   rod(a,y,-3.945,y<1.2?.121:.062,.018,steel,1.571,0,.773)
   ball(a,y,-3.931,.082,.085,.054,ink)
  }
 }
 // Labelled drawers are a visual marker at low height. The switch
 // plate stays tight to the wall and out of the crawl portal.
 box(9.997,1.057,4.484,.118,.182,.031,0x7f573e)
 box(9.997,1.062,4.462,.039,.07,.028,0xebd3aa)
 for(const z of [2.941,3.498,4.055])for(let j=0;j<5;j++){
  const y=.161+j*.394
  box(5.737,y,z,.029,.234,.513,0x403c39,'iron')
  box(5.756,y+.015,z,.015,.067,.153,0xb9a887,'folio')
  box(5.777,y-.039,z,.055,.021,.173,steel)
 }
 // Enlarger, column and shade above development trays.
 box(8.992,1.029,-.886,.537,.089,.51,ink)
 rod(9.193,1.482,-1.159,.032,.947,steel)
 box(9.168,1.838,-.991,.124,.113,.396,0x424749,'iron')
 box(9.1,1.723,-.79,.363,.302,.28,0x483f33,'iron')
 rod(9.104,1.513,-.789,.106,.196,ink)
 rod(9.102,1.406,-.789,.081,.039,0xdc6822,0,0,1,'lit')
 for(let i=0;i<3;i++){
  box(6.946+i*.639,1.107,-.87,.549,.012,.368,0x786b56,'enamel')
  box(6.946+i*.639,1.118,-.87,.296,.007,.219,bone,'art',i*.157)
 }
 // Small computer desk. Its leads hang on the rear side against the wall.
 for(const [x,z] of [[2.791,5.121],[-8.615,-1.81]]){
  box(x,1.076,z+.264,.449,.352,.029,0x2a3336,'enamel')
  box(x,1.092,z+.282,.394,.297,.008,0x668587,'enamel')
  box(x,.779,z+.323,.537,.034,.139,0xceba91)
  for(let j=0;j<4;j++)box(x,.802,z+.276+j*.029,.465,.014,.021,0xded0bd)
  for(let j=0;j<5;j++)box(x-.065+rnd()*.044,1.191-j*.025,z+.292,.138+rnd()*.168,.008,.011,0xb2ccae)
 }
 for(const [x,z] of [[-5.385,6.56],[-1.18,7.244]]){
  for(let k=0;k<7;k++){
   const off=(k-3)*.243
   ball(x+.34,.735,z+off,.837,.098+rnd()*.081,.348,x< -4?0x958e7e:0xcab088,'cloth',rnd()*.327)
  }
  box(x-.55,.769,z,.21,.051,1.871,x< -4?0x6e6d69:0xf5d69b,'cloth')
  for(let j=0;j<8;j++){
   const u=x+.21+(rnd()-.5)*.362,v=z+.498+rnd()*.261
   ball(u,.821+j*.011,v,.347,.091,.165,j%2?0x46444a:0x525458,'cloth',rnd()*.827)
  }
 }
}
