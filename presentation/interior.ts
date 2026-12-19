import {entrance,galley} from './entrance.ts'
import {runners} from '../map/footing.ts'
import type {Scenery} from './world.ts'
import {generator} from './fabric.ts'
import {lamps} from '../map/lights.ts'
import {CROSS,H,supper,galleyShift,worktop,portals,WEST_STAGE,WEST_DECK,westLips} from '../map/measurements.ts'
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
  rod(x,y+.55*s,z,.253*s,.294*s,x===-17.047?0xe4ceb4:0xffdba1,0,0,.63,x===-17.047?'cloth':'lit')
  rod(x,y+.401*s,z,.259*s,.014*s,gold);rod(x,y+.703*s,z,.164*s,.014*s,gold)
 }
 function chandelier(x:number,y:number,z:number,n=6){
  rod(x,H-.022,z,.648,.038,ivory)
  rod(x,H-.046,z,.591,.013,0xa38a65)
  rod(x,H-.067,z,.552,.043,ivory,0,0,1.047)
  rod(x,H-.098,z,.382,.056,0xdac9a9,0,0,1.308)
  rod(x,H-.13,z,.281,.042,gold);rod(x,H-.157,z,.119,.053,walnut)
  rod(x,(y+H-.109)/2,z,.017,H-.109-y,gold)
  rod(x,y+.159,z,.061,.249,0xe9ad4a,0,0,.63,'brass')
  ball(x,y,z,.235,.238,.235,gold,'brass')
  for(let i=0;i<n;i++){
   const t=i*2*Math.PI/n,dx=Math.cos(t),dz=Math.sin(t),a=x+.389*dx,b=z+.389*dz
   for(const [r,h,angle] of [[.175,-.037,-.32],[.316,-.024,.499]])
    box(x+r*dx,y+h,z+r*dz,.192,.028,.032,0xc79c55,'brass',-t,0,angle)
   rod(a,y+.027,b,.064,.028,0x975c2c,0,0,.538,'brass')
   rod(a,y+.11,b,.017,.216,gold);rod(a,y+.213,b,.09,.057,gold,0,0,1.4)
   rod(a,y+.266,b,.074,.097,0xffead9,0,0,1.056,'lit')
   ball(a,y+.313,b,.118,.138,.118,0xfff6df,'lit')
   rod(a,y-.028,b,.011,.109,0x925a38)
   ball(a,y-.114,b,.052,.105,.058,0xfff1dc,'porcelain')
  }
  ball(x,y-.144,z,.174,.137,.174,0xffdc89,'lit')
 }
 for(const [x,y,z] of lamps){
  if(x===-20.31||x===19.77||x===.44||x===-19.91)chandelier(x,y-.079,z)
  else if(y>2){rod(x,(y+H)/2,z,.023,H-y);rod(x,y+.03,z,.24,.066,0x513d27);ball(x,y-.041,z,.298,.206,.298,0xffe2a4,'lit')}
 }
 // Gilded fillet around two oil paintings. Use a lighter landscape in the gallery.
 function picture(x:number,y:number,z:number,w:number,h:number,axis:'x'|'z',face=1){
  const a=axis==='x'
  for(const [k,sz,c,m] of [[0,1,walnut,'wood'],[.021,.94,gold,'plain'],[.032,.88,0xffffff,x===-16.545||z===2.554?'still':'art']] as const)
   box(x+(a?k*face:0),y,z+(!a?k*face:0),a?.04:w*sz,h*sz,a?w*sz:.04,c,m)
 }
 for(const p of portals)if((p.style==='glass'||p.style==='shutter')&&!p.id.includes('light')){
  const a=p.axis==='x',exterior=Math.abs(p.at)>9,e=p.at>0?-1:1
  const shift=exterior?e:-e,plane=p.at+shift*.24
  const col=p.style==='shutter'?0xc78d31:p.id.startsWith('W')?0xb8a289:0xa8994d
  if(a)box(plane,2.842,p.c,.077,.077,p.width+.75,gold)
  else box(p.c,2.842,plane,p.width+.75,.077,.077,gold)
  for(const sign of [-1,1])for(let j=0;j<7;j++){
   const fold=Math.sin(j*2.43)*.048
   const gather=p.id.startsWith('W')||p.style==='shutter'
   const q=p.c+sign*(p.width/2+.34-j*.081)
   const angle=gather?(.057+.033*j)*sign:0
   for(const [y,h,inset,bend] of [[2.068,1.61,.21,-1],[.691,1.33,.171,1]]){
    const off=q-Math.sin(angle)*inset*3.71
    box(a?plane+fold:off,y,a?off:plane+fold,a?.094:.14,h,a?.14:.094,j%2?col:col+0x1d160d,'cloth',0,a?angle*bend:0,a?0:-angle*bend)
   }
   if(gather){
    const center=q+Math.sin(angle)*.017
    box(a?plane+fold:center,1.306,a?center:plane+fold,a?.129:.113,.078,a?.113:.129,0x94662c,'brass')
   }
  }
 }
 // Carpet, sideboard, cabinet doors, books and loose papers.
 box(...runners[0])
 box(-16.875,1.037,4.09,.793,.058,2.494,0x34131a,'wood')
 box(-17.162,.11,4.09,.103,.14,2.41,walnut)
 for(let j=0;j<4;j++){
  const z=3.202+j*.592
  box(-17.187,.539,z,.03,.82,.529,0x411620,'wood')
  box(-17.202,.539,z,.022,.726,.441,0x300d14,'wood')
  ball(-17.241,.648,z+.174,.047,.047,.047,gold)
 }
 box(-17.112,1.301,4.56,.064,.414,.636,0x273238,'iron')
 box(-17.145,1.313,4.515,.021,.331,.501,0x14161c)
 box(-17.158,1.314,4.515,.011,.289,.465,0x73b2b9,'enamel')
 box(-17.166,1.431,4.515,.006,.011,.412,0xc0e2dd)
 for(let j=0;j<2;j++)rod(-17.169,1.396-j*.096,4.811,.037,.044,0xc1a284,0,1.571,.8,'iron')
 for(let j=0;j<8;j++)box(-17.147,1.222-j*.012,4.811,.012,.005,.084,0x0e1111)
 shade(-17.047,1.066,3.30,.935)
 rod(-17.039,1.077,3.741,.071,.022,0xa29b88)
 rod(-17.039,1.128,3.741,.028,.099,ivory)
 rod(-17.039,1.202,3.741,.037,.069,0xddcab3,0,0,1.95,'porcelain')
 rod(-17.039,1.238,3.741,.078,.018,gold)
 picture(-16.545,2.182,4.239,.794,.991,'x',-1)
 picture(-21.821,1.92,2.554,1.05,1.214,'z')
 const loose=generator(9811)
 for(let j=0;j<22;j++){
  const x=-17.502-loose()*1.944,z=3.306+loose()*1.726,t=loose()*2.12
  box(x,.007+j*.00053,z,.216,.002,.291,[ivory,0xf9ca5b,0xc6b094,0xffe8bf][j%4],'folio',t)
 }
 for(let j=0;j<56;j++){
  const p=loose(),x=-19.633+1.355*p,z=4.513-p*.15+.528*(loose()-.5)
  const w=j<17?.089+loose()*.245:.014+loose()**3*.087
  ball(x,.004+j*.000018,z,w*1.188,.003,w*.556,j%3?0x972719:0x6c1011,'plain',loose()*.713)
 }
 for(let j=0;j<54;j++)rnd()
 // Clock and library beside the bright exterior doors
 rod(-17.175,2.17,8.99,.202,.036,gold,0,Math.PI/2)
 rod(-17.2,2.17,8.99,.174,.021,ivory,0,Math.PI/2)
 box(-17.216,2.214,8.99,.023,.113,.015,black)
 box(-17.216,2.17,9.031,.023,.014,.097,black)
 box(-17.18,1.218,8.99,.053,1.24,.33,0x342318)
 rod(-17.211,1.335,8.99,.013,.922,gold)
 rod(-17.221,.87,8.99,.116,.027,gold,0,Math.PI/2)
 for(let k=0;k<5;k++){
  const y=.12+k*.477
  box(-17.62,y+.217,9.248,1.1,.409,.042,0x2b1c15)
  for(let i=0;i<9;i++){
   const h=.17+rnd()*.183
   box(-18.06+i*.109,y+h*.5+.021,9.167,.103,h,.18,[0x823622,0x355252,0x987148,0x653d28,0x8d8463][(i+k)%5],'cloth')
  }
 }
 plant(-17.812,0,8.902,.77)
 // Living-room upholstery and lamp
 box(-21.644,.062,6.34,.047,.104,2.766,0x4e3522,'wood')
 box(-21.653,.407,6.34,.038,.043,2.766,0x8a6847,'cloth')
 for(let j=0;j<3;j++){
  const z=5.49+j*.85
  box(-22.243,.59,z,1.186,.163,.836,0xe4cba9,'cloth')
  rod(-21.647,.653,z,.014,.826,0x977b55,1.571)
  box(-22.54,.893,z,.261,.661,.849,0xe0c29b,'cloth',0,0,.144)
  ball(-22.405,.91,z,.199,.596,.85,0xe2c6a3,'cloth',0,0,.144)
  for(const k of [-1,1])ball(-22.313,.951,z+k*.154,.029,.041,.041,0x947356)
 }
 for(const s of [-1,1]){
  const z=6.34+s*1.307
  rod(-22.26,.914,z,.113,1.246,0xd2b282,0,1.571,1,'cloth')
  rod(-21.633,.914,z,.098,.025,0xe3c498,0,1.571)
  rod(-21.628,.914,z,.079,.021,0xb89970,0,1.571)
 }
 box(-22.103,.883,7.279,.226,.528,.526,0xbb763e,'damask',-.08,.118,.426)
 ball(-22.023,.887,7.294,.223,.484,.481,0xb28149,'damask',-.08,.118,.426)
 shade(-22.4,.016,8.05,1.57)
 for(const s of [-1,1]){
  rod(-21.95+s*.489,.869,3.324,.117,1.206,0xdebe95,1.571,0,1,'cloth')
  rod(-21.95+s*.489,.869,3.937,.089,.026,0xb39166,1.571)
 }
 box(-21.918,.929,3.008,.826,.622,.209,0xead2ae,'cloth',0,-.13)
 box(-21.954,.609,3.456,.812,.149,.897,0xf4d6b0,'cloth')
 rod(-21.954,.663,3.907,.012,.812,0xaa8662,0,1.571)
 box(-21.971,.77,9.078,1.734,.173,.344,0x2e211d,'wood')
 for(let k=0;k<25;k++){
  const x=-22.691+.061*k
  box(x,.859,9.058,.058,.043,.247,ivory)
  if(![2,6].includes(k%7))box(x+.031,.909,9.093,.037,.075,.12,black)
 }
 box(-21.977,1.394,9.481,1.857,.057,.761,0x261e18,'wood')
 picture(-21.927,2.214,9.817,.911,.885,'z',-1)
 // Dining room, foyer and built-in storage
 const {x:table,z:center,w:width,d:length}=supper
 box(table,.817,center,width+.06,.044,length+.049,0x945c36,'wood')
 box(table,.786,center,width+.035,.018,length+.024,0xc08d5f,'wood')
 box(table,.842,center,.286,.005,length+.037,0xa95441,'damask')
 for(const s of [-1,1])for(const j of [-1,1]){
  const z=center+j*.486,x=table+s*.346
  rod(x,.849,z,.165,.019,ivory,0,0,1.1,'porcelain')
  rod(x,.861,z,.124,.014,0xbb915a)
  rod(x,.87,z,.117,.009,ivory)
  rod(x-.143*s,.927,z+.091,.042,.157,0x97a08f,0,0,1.18,'iron')
  box(x,.848,z-.206,.212,.016,.02,0xb9b8ac,'iron')
  box(x+s*.084,.848,z+.204,.106,.021,.027,0x442a1c)
  for(const a of [-1,1])for(const b of [-1,1])
   box(table+s*.705+a*.145,.207,z+b*.168,.046,.414,.045,walnut,'wood')
  box(table+s*.823,.803,z,.037,.462,.343,0xb5874e,'damask')
  box(table+s*.866,1.122,z,.084,.064,.483,walnut,'wood')
 }
 plant(table,.848,center,.523)
 box(-17.149,1.684,-3.852,.986,1.173,.06,0x322419)
 for(let k=0;k<3;k++){
  const y=1.123+k*.379
  box(-17.149,y,-3.773,.976,.041,.151,walnut)
  for(let j=0;j<4;j++)rod(-17.489+j*.225,y+.123,-3.782,.091,.194,ivory,0,0,.78)
 }
 box(-17.149,2.194,-3.813,.937,.037,.034,0xffc47c,'lit')
 for(const sign of [-1,1]){
  box(-17.58+sign*.394,1.294,1.536,.748,2.287,.054,0x925f3e,'wood')
  box(-17.58+sign*.394,1.294,1.504,.663,2.208,.036,0x764123,'wood')
  ball(-17.58+sign*.082,1.082,1.469,.069,.069,.069,gold)
  box(-11.43,.497,-.69+sign*.328,.053,.452,.603,0x96623e,'wood')
  ball(-11.489,.504,-.69+sign*.328,.053,.065,.065,gold)
 }
 picture(-10.817,1.833,-.69,1.049,1.308,'x',-1)
 plant(-11.138,.848,-1.1,.581)
 box(...runners[1])
 box(-10.789,1.88,-1.656,.074,.339,.096,0x45281d,'wood')
 rod(-10.884,1.898,-1.656,.022,.206,gold,0,1.571)
 rod(-11.006,1.982,-1.656,.109,.153,0xffc678,0,0,.746,'lit')
 box(-10.808,1.373,-2.132,.047,.143,.084,0x462c22,'iron')
 box(-10.842,1.391,-2.132,.031,.063,.041,0x35201f)
 for(const x of [-15.826,-13.33]){
  box(x,1.18,4.472,.065,2.36,.075,0x9a7156,'wood')
  box(x,.194,4.453,.116,.382,.105,0x765644,'wood')
 }
 // Long gallery. The two window recesses are closed behind the curtains.
 picture(-12.75,1.996,9.836,1.746,1.124,'z',-1)
 for(let i=0;i<16;i++)box(-13.47+.096*i,.442,9.525,.042,.747,.11,0xd4d4c8,'iron')
 for(const y of [.135,.748])rod(-12.75,y,9.511,.031,1.702,0xdac9a2,0,1.571)
 for(const x of [-13.332,-12.167])rod(x,.071,9.51,.034,.142,0x635038)
 rod(-11.89,.701,9.511,.041,.133,0x936b32)
 box(-11.875,.791,9.511,.117,.036,.063,0x874337)
 box(-11.68,1.41,5.455,2.468,2.083,.063,0x30241c)
 box(-11.68,2.19,5.497,2.407,.031,.059,0xa69c91)
 for(let k=0;k<9;k++){
  const x=-12.671+k*.221,y=1.484+rnd()*.134
  rod(x,2.131,5.532,.014,.15,black)
  ball(x,1.982,5.535,.262,.243,.219,0x655a45)
  const col=[0x535259,0x343958,0x6c3f2c,0x344353,0x8b6c4a][k%5]
  rod(x,y-.103,5.59,.147,.913,col,0,0,.732,'cloth')
  for(const sign of [-1,1])ball(x+sign*.064,y+.066,5.68,.127,.791,.151,col,'cloth',.102,.132,sign*.115)
  box(x,y+.269,5.74,.102,.167,.036,0x29282a,'cloth',0,0,.354)
 }
 for(const sign of [-1,1]){
  box(-11.68+sign*1.15,1.267,5.519,.339,2.401,.094,ivory,'enamel')
  for(let j=0;j<6;j++)box(-11.68+sign*1.15,1.777+j*.091,5.581,.302,.057,.065,0xd6c69d)
 }
 // Entrance mat, shoe bench, framed door and dish shelf
 for(let k=0;k<6;k++)ball(-7.413+.23*k,.091,-5.646,.176,.175,.387,k%2?0x453426:0x3e4141,'cloth',k*.132)
 entrance(world)
 shade(-9.661,.817,9.16,.988)
 // Galley cabinets and working surfaces
 for(const s of [-1,1]){
  const west=s<0,dx=9*s,bank=west?galleyShift:0,paint=west?0xf6e9cc:0x918c72
  for(let j=0;j<8;j++){
   const x=dx+(6.266+j*.846)*s
   if(west)continue
   box(x,.48,-9.107+bank,.796,.831,.051,paint,'wood')
   box(x,.48,-9.063+bank,.665,.673,.033,0xb5a084,'wood')
   ball(x+.28,.724,-9.013+bank,.086,.082,.072,gold)
   if([3,4].includes(j))continue
   box(x,2.224,-9.342+bank,.737,1.086,.043,paint,'wood')
   ball(x-.281,1.834,-9.298+bank,.067,.067,.068,gold)
   box(x,1.583,-9.421+bank,.661,.022,.031,0xffdf9f,'lit')
  }
  box(dx+9.24*s+(west?.108:0),.962,-9.492+bank,west?7.194:6.978,.083,.876,0xfff1d8,west?'travertine':'tile')
  if(!west)box(16,1.004,-5.517,3.246,.058,.931,0xe1c9ab,'tile')
  if(!west)for(let k=0;k<4;k++){
   box(dx+(5.839+.777*k)*s,.54,-5.949,.721,.813,.049,paint,'wood')
   box(dx+(5.839+.777*k)*s,.642,-5.979,.562,.442,.021,0xf0d3a4,'wood')
   ball(dx+(5.839+.777*k)*s,.883,-6.017,.072,.074,.061,gold)
  }
  box(dx+13.142*s,1.533,-8.807+bank,1.059,.025,.021,black)
  box(dx+12.789*s,1.179,-8.727+bank,.05,.432,.11,0xcabba1)
  for(let j=0;j<5;j++)box(dx+s*(13.262+rnd()*.284),1.703+rnd()*.36,-8.811+bank-j*.003,.151,.172,.016,j%2?ivory:0xc18238,'plain',0,0,.12*j)
  if(west){
   box(-20.41,1.251,-9.474+bank,.483,.516,.427,0x474c44,'iron')
   box(-20.41,1.304,-9.228+bank,.407,.288,.101,black);rod(-20.41,1.087,-9.146+bank,.074,.157,ivory)
   // Cream return faces the cooker. Its panelled wood back is visible from the bathroom.
   const top=worktop,mid=top.tip-top.length/2,cx=top.center
   box(cx,top.height-.024,mid,top.depth+.044,.057,top.length+.038,0xf6dfb7,'travertine')
   box(cx,.924,mid,top.depth+.04,.029,top.length+.041,0x947355)
   box(cx,.498,top.tip+.009,.733,.863,.027,0x714927,'wood')
   box(cx,.479,top.tip+.025,.598,.694,.021,0x825639,'wood')
   for(const face of [-1,1]){
    const c=face===-1?0xf8e5c7:0x8d582e
    const w=top.length/3
    for(let j=0;j<3;j++){
     const z=top.tip-(j+.5)*w
     box(cx+face*.382,.487,z,.021,.86,w-.014,c)
     box(cx+face*.396,.428,z,.022,.662,w-.091,face===-1?0xffefcf:0x976140)
     box(cx+face*.408,.431,z,.009,.55,w-.189,face===-1?0xf6dfc0:0x865437)
     box(cx+face*.396,.851,z,.026,.113,w-.041,c)
     for(const k of [-1,1]){
      ball(cx+face*.424,.851,z+k*.262,.058,.055,.054,gold)
      ball(cx+face*.437,.851,z+k*.262,.033,.031,.037,0x946035)
     }
    }
   }
   // Range, continuous extraction hood, tile splash and cloth mat.
   const stove=-19.496
   box(stove,.489,-9.048+bank,.832,.937,.145,0xece8db,'iron')
   box(stove,.435,-8.966+bank,.736,.557,.024,0x292628,'iron')
   box(stove,.441,-8.95+bank,.634,.365,.011,0x474040,'iron')
   box(stove,.706,-8.933+bank,.729,.042,.065,0xb89d87,'iron')
   box(stove,.831,-8.956+bank,.823,.119,.036,0x4b4c4e)
   for(const k of [-2,-1,0,1,2])rod(stove+k*.152,.827,-8.911+bank,.046,.059,ivory,Math.PI/2)
   box(stove,1.002,-9.459+bank,.88,.049,.908,0x393531,'iron')
   for(const dx of [-.223,.223])for(const dz of [-.223,.223]){
    rod(stove+dx,1.047,-9.46+bank+dz,.141,.024,0x908b7f)
    rod(stove+dx,1.058,-9.46+bank+dz,.103,.021,black)
   }
   box(stove,1.716,-9.437+bank,.879,.21,.708,0x807970,'iron')
   box(stove,1.611,-9.225+bank,.641,.02,.058,0xffefda,'lit')
   box(stove,2.241,-9.304+bank,.631,.902,.137,0x484849,'iron')
   box(-18.43,1.347,-9.86+bank,6.97,.69,.051,0xfbeedd,'subway')
   // Inset basin. Keep tap clear of the clock and service opening.
   box(-16.991,1.013,-9.477+bank,1.148,.022,.648,0xb2a798,'iron')
   box(-16.991,1.025,-9.477+bank,1.023,.016,.529,0x464244,'iron')
   rod(-16.965,1.212,-9.797+bank,.026,.43,0xbcada0)
   rod(-16.965,1.404,-9.666+bank,.024,.27,0xbcada0,Math.PI/2)
   rod(-16.965,1.365,-9.533+bank,.027,.108,0xbcada0)
   box(...runners[6])
   galley(world,bank)
   // Clock over the return, facing the lens in V0 at 2.469 s.
   rod(-14.219,2.163,-9.664,.275,.119,black,0,Math.PI/2)
   rod(-14.287,2.163,-9.664,.228,.027,0xe1cda9,0,Math.PI/2)
   box(-14.311,2.218,-9.664,.022,.137,.021,black)
   box(-14.311,2.163,-9.594,.022,.019,.171,black)
   for(let j=0;j<12;j++){
    const t=Math.PI*j/6
    box(-14.311,2.163+Math.cos(t)*.191,-9.664+Math.sin(t)*.191,.012,.025,.012,black, 'plain',0,t)
   }
   rod(-22.842,2.319,-7.73,.265,.068,0x473a23,0,-Math.PI/2);rod(-22.797,2.319,-7.73,.23,.014,ivory,0,-Math.PI/2)
   box(-22.776,2.391,-7.73,.02,.144,.014,black);box(-22.776,2.319,-7.673,.02,.016,.126,black)
  }else{
   box(18.23,1.015,-9.462,1.39,.033,.778,0x565a55,'iron')
   for(const a of [-1,1])for(const j of [-1,1])rod(18.23+.326*a,1.047,-9.453+j*.178,.156,.031,black)
   box(18.23,.453,-9.023,1.36,.775,.212,0x504e43,'iron');box(18.23,.423,-8.909,1.226,.456,.014,black)
   box(18.23,2.395,-9.511,.69,1.017,.542,0x77756d,'iron');box(18.23,1.873,-9.459,1.537,.215,.735,0x6a6963,'iron')
  }
  if(!west)for(let k=0;k<4;k++)rod(dx+(6.1+k*.152)*s,1.138,-9.584+bank,.044,.263,[0xaf4b2a,0x85713d,ivory][k%3])
  // Bathroom fixtures and tiled splashback
  if(west)continue
  box(3*s,1.31,-9.874,3.679,2.606,.067,0xacc6b7,'tile')
  box(4.821*s,1.558,-9.322,.054,.976,.891,0x657a75,'iron')
  ball(4.391*s,.881,-9.326,.795,.14,.838,ivory)
  ball(4.377*s,.938,-9.326,.58,.042,.611,0x677573)
  rod(4.67*s,1.008,-9.42,.028,.257,0x737573)
  box(1.729*s,.703,-9.715,.67,.533,.234,ivory)
  ball(1.729*s,.472,-9.43,.66,.122,.69,0xf9eacb)
 }
 box(-3.234,.979,-9.751,2.919,.827,.247,0x706048,'cloth')
 for(const dx of [-.94,0,.94])ball(-3.234+dx,1.097,-9.294,.941,.198,.784,0x9c815e,'cloth')
 box(...runners[2])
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
 box(19.49,.782,-.33,2.502,.056,1.09,0x66503a,'wood')
 for(const x of [18.895,19.77]){
  box(x,1.014,-.429,.095,.449,.067,black)
  box(x,1.321,-.429,.749,.487,.109,black)
  box(x,1.321,-.359,.662,.412,.035,0x416461,'iron')
  for(let i=0;i<7;i++)box(x-.22+rnd()*.118,1.44-i*.038,-.333,.18+rnd()*.23,.009,.015,0x99ceb7)
  box(x,.832,-.015,.58,.048,.229,black)
 }
 for(let j=0;j<7;j++){
  box(21.787,.24+j*.27,-1.832,1.405,.212,.06,0x262c2a,'iron')
  box(21.609,.234+j*.27,-1.788,.743,.087,.018,0x605b4f)
  for(let k=0;k<3;k++)box(22.149+k*.064,.283+j*.27,-1.79,.027,.033,.016,k%2?0xff8233:0x95cd7c,'lit')
  box(6.286,.129+j*.186,-2.872,.082,.169,1.927,0x63685f,'iron')
  box(6.35,.129+j*.186,-2.872,.079,.043,.46,0x928575)
 }
 box(22.83,1.77,8.469,.093,1.368,2.392,0xf4ede0)
 for(let j=0;j<12;j++){
  box(22.738-j*.001,1.457+rnd()*.739,7.464+rnd()*1.968,.021,.257,.187,j%3?0xf2cda1:0xa36247,'art',0,rnd()*.42)
 }
 for(const z of [3.55,6.42]){
  for(let j=0;j<3;j++){
   const t=j*2.094
   box(22.09+Math.cos(t)*.178,.682,z+Math.sin(t)*.178,.046,1.418,.044,0x393637,'iron',-t,0,.266)
  }
  box(22.09,1.428,z,.538,.226,.198,0x252428)
  rod(21.804,1.432,z,.126,.24,black,0,Math.PI/2)
 }
 for(let j=0;j<25;j++)box(19.961+j*.065,.023,.256+Math.sin(j*.35)*.139,.082,.017,.026,black,'plain',Math.sin(j))
 for(const s of [-1,1]){
  for(let j=0;j<13;j++)box(16.417,.107+j*.187,2.803+s*(1.121-rnd()*.101),.354+rnd()*.042,.18,.174,0x79503e,'plaster',.07)
  box(16.847,1.399,.579+s*.237,.065,2.838,.097,0xbc311e,'iron',0,0,.164)
  box(17.23,.52,5.73+s*.883,.099,1.06,.238,ivory,'tile')
 }
 for(let j=0;j<9;j++)box(17.051-j*.047,.179+j*.292,.579,.076,.066,.495,0xc64425)
 box(17.202,.55,5.73,.063,.963,1.376,0x302823)
 box(16.918,1.213,5.73,.868,.143,2.217,0xe5c89a,'tile')
 picture(16.638,1.984,5.73,1.312,.879,'x')
 shade(12.374,.82,9.476)
 box(9.776,1.429,-4.738,2.036,1.714,.069,0x2c2322)
 for(let i=0;i<9;i++)box(8.937+i*.193,1.383,-4.662,.151,.97,.116,[0x635444,0x994929,0x6d725d][i%3],'cloth')
 // Bedrooms and both studies
 box(...runners[3])
 box(-3.561,.721,6.55,.175,1.44,1.978,0x765037,'wood')
 for(const sign of [-1,1])ball(-4.041,.747,6.548+sign*.441,.797,.336,.752,0xffeaaf,'cloth',sign*.09,0,-.165)
 box(-5.391,.681,6.55,1.817,.159,1.894,0x888475,'damask')
 shade(-3.94,.721,7.81,.841)
 picture(-3.526,2.054,6.537,1.424,.957,'x',-1)
 picture(-3.526,2.032,7.878,.664,1.17,'x',-1)
 box(-6.38,1.321,5.531,1.036,1.837,.058,black)
 for(let j=0;j<5;j++)box(-6.81+j*.192,1.395,5.573,.181,1.312,.101,[0x827751,0x764033,0x444048][j%3],'cloth')
 box(-6.184,.719,5.501,.73,.039,.124,ivory)
 plant(-8.46,1.12,9.51,.65)
 // Office and eastern bedroom
 for(const [x,z] of [[1.878,5.12],[-9.528,-1.81]]){
  shade(x,.778,z,.928)
  box(x+.913,1.078,z,.613,.593,.445,0x493b2e,'iron')
  box(x+.913,1.084,z+.234,.518,.429,.045,0x596568)
  for(let k=0;k<9;k++)box(x+.221+rnd()*.241,.78+.004*k,z+.112+rnd()*.23,.232,.008,.294,ivory,'plain',rnd())
 }
 box(...runners[4])
 box(-3.024,.662,7.225,.167,1.36,2.189,0x725242,'wood')
 for(const j of [-1,1])ball(-2.59,.734,7.218+j*.502,.913,.291,.921,0xffebca,'cloth',.091*j,0,-.127)
 box(-1.206,.687,7.242,1.794,.166,2.141,0xd9bb87,'damask')
 for(let j=0;j<6;j++)ball(-1.932+rnd()*.415,.752,6.437+j*.313,.643,.127+rnd()*.139,.417,0xdbcea7,'cloth',.371*j)
 for(const z of [5.787,8.785]){
  box(-2.775,.345,z,.658,.688,.65,0x895333,'wood')
  shade(-2.775,.69,z,.731)
 }
 box(-.169,1.343,5.553,.946,1.835,.056,0x2a2723)
 for(let i=0;i<4;i++)box(-.521+i*.202,1.442,5.604,.151,.97,.11,[0x635444,0x994929,0x6d725d][i%3],'cloth')
 picture(-3.086,2.173,7.218,1.31,1.067,'x')
 box(2.41,1.644,4.742,1.592,.882,.057,0xa86c42,'wood')
 for(let j=0;j<9;j++)box(1.824+rnd()*1.173,1.45+rnd()*.387,4.792+j*.003,.164,.273,.009,j%3?ivory:0xf6ba45,'plain',0,0,rnd()*.48-.24)
 // Photographic workspace and suspended contact prints.
 box(7.974,.947,-.924,4.412,.078,.821,0x77716b,'iron')
 box(10.11,.948,.623,.871,.073,2.31,0x77716b,'iron')
 box(...runners[5])
 for(let j=0;j<2;j++){
  const z=-.168-j*.257,y=2.293-j*.365
  box(7.92,y,z,5.428,.013,.014,0x332120)
  for(let k=0;k<10;k++){
   const x=5.68+k*.501+rnd()*.123
   if(rnd()<.17)continue
   box(x,y-.134,z,.37,.254,.01,ivory)
   box(x,y-.121,z+.011,.346,.217,.012,0x453c37,'art')
   box(x,y-.012,z+.017,.032,.097,.013,0xa9774b)
  }
  for(let k=0;k<6;k++)rod(6.024+3.15*j+rnd()*.614,1.118,-1.197+rnd()*.334,.069,.31,k%2?0x584436:0xa3a288)
 }
 for(let i=0;i<3;i++)box(6.946+i*.639,1.046,-.87,.613,.114,.434,0x394047,'iron')
 for(let j=0;j<5;j++){
  box(5.467,.321+j*.393,3.528,.664,.053,1.81,0x655f59,'iron')
  for(let k=0;k<3;k++)box(5.533,.168+j*.394,2.941+k*.557,.452,.239,.535,[0x554e3c,0x38393c,0x3e5050][(j+k)%3])
 }
 for(const z of [2.681,3.55,4.35])box(5.782,.962,z,.051,1.94,.06,0x757672,'iron')
 // Folded grille and blanked upper register. No extra shortcut.
 box(6.601,2.441,4.484,1.159,.48,.025,0x382d29)
 for(let j=0;j<5;j++)box(6.601,2.236+j*.094,4.447,1.107,.018,.057,0x786558,'iron',0,-.55)
 box(4.523,.511,5.169,.04,1.017,.813,0x656060,'iron',-.16)
 for(let k=0;k<10;k++)box(4.487,.101+k*.088,5.169,.04,.033,.747,0x413f39,'iron',-.16)
 plant(21.891,0,11.293,1.11)
 plant(-8.621,0,11.851,.879)
 plant(-18.195,0,11.824,1.04)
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
   box(3.281*t,1.743,4.481*s,1.398,2.081,.106,0x4f7165,'wood')
   for(let j=0;j<12;j++)box(3.281*t,.798+j*.173,4.403*s,1.324,.084,.047,0x7b9887)
   box(4.711*s,1.982,t*1.697,.206,.338,.205,0xf9d891,'lit')
   for(const k of [-1,1])box(4.711*s,1.982+k*.192,t*1.697,.299,.059,.27,black)
  }
  for(let k=0;k<27;k++){
   const x=(s>0?18.051:-7.765)+rnd()*.8
   ball(x,.314+rnd()*.6,12.191,.13,.23,.11,k%4?0x6e8b37:0xb76069)
  }
  box(s>0?18.452:-7.348,.149,12.137,1.047,.349,.228,0x995336)
  for(let j=0;j<10;j++)box(s<0?-8.44:15.91,.119+j*.069,10.925,.706,.027,.023,0x454c49)
  box(s>0?21.54:-8.54,2.384,10.308,.306,.531,.185,light,'lit')
  rod(s>0?21.54:-8.54,2.678,10.308,.218,.129,black,0,0,.36)
  for(let i=0;i<3;i++)rod(CROSS+s*1.131,-6,10.652+i*.611,.041,11.819,0x62564a)
 }
 // The west jump changes level twice. Two enamel troughs on
 // wrought iron railings line up with the yellow ends of the scaffold.
 for(const x of westLips){
  for(const s of [-1,1]){
   box(x+s*.324,.998,11.093,.044,.056,1.792,0x236862,'iron')
   box(x+s*.324,.611,11.093,.031,.039,1.778,0x2d7878,'iron')
   box(x,1.035,11.093+s*.868,.65,.034,.033,0x357b74,'iron')
   for(const side of [-1,1]){
    box(x+s*.326,.585,11.093+side*.697,.027,.945,.039,0x262624,'iron')
    ball(x+s*.326,.87,11.093+side*.697,.031,.041,.041,0xc0a47c)
   }
  }
  for(let k=0;k<4;k++)box(x+(k-1.5)*.146,1.056,11.093,.142,.012,1.685,0x997358,'wood')
 }
 for(const s of [-1,1]){
  for(const t of [-1,1]){
   const x=WEST_STAGE+s*1.52,z=10.958+t*.639
   rod(x,WEST_DECK-6.155,z,.038,12.26,0x5e6e81)
   for(let k=0;k<4;k++){
    box(x,WEST_DECK-.555-2.417*k,10.958,.096,.103,1.534,0x3d5465,'iron')
    box(WEST_STAGE,WEST_DECK-.55-2.417*k,z,3.285,.097,.101,0x3a4b57,'iron')
   }
  }
  box(WEST_STAGE+s*1.434,WEST_DECK+.011,10.958,.286,.027,1.571,0xf5bd2f,'iron')
  if(s<0)for(let k=0;k<6;k++){
   box(WEST_STAGE,WEST_DECK+.01,10.31+.26*k,2.552,.025,.247,k%2?0x71615a:0x907968,'wood')
   for(const x of [-1.138,1.138])ball(WEST_STAGE+x,WEST_DECK+.023,10.31+.26*k,.023,.014,.023,0x3e3b3e)
  }
 }
 for(let j=0;j<10;j++)box(-4.064+j*.371,.926,10.202,.054,1.873,.055,0xb4865a,'wood')
 for(const y of [.271,.926,1.794])box(-2.391,y,10.262,3.719,.081,.066,0xb4865a,'wood')
 // Pink outer render conceals the apartment wallpaper on the shaft side.
 for(const s of [-1,1]){
  box(0,1.833,4.445*s,10.024,3.452,.103,0xd09284,'plaster')
  box(0,3.522,4.294*s,10.154,.137,.359,0xffdfb2)
  box(0,3.224,4.325*s,10.082,.104,.147,0xe3cfa1)
  for(let j=-16;j<=16;j++)box(j*.293,3.334,4.316*s,.139,.158,.207,ivory)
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
