import type {Scenery} from './world.ts'
import {runners} from '../map/footing.ts'
const shell=0xffe9cc,cream=0xf7e6ca,gold=0xc18a3f,iron=0xbfbfbb,dark=0x312925,walnut=0x633325
export function entrance({box,rod,ball}:Scenery){
 // The dark runner reaches to the jamb. Both leaves open towards the wall.
 box(...runners[7])
 const x=-5.225
 for(const y of [.377,1.267,2.117]){
  const h=y===1.267?.936:.574
  for(const z of [-8.989,-8.348]){
   for(const [p,c,s] of [[0,0x907853,0],[.012,0xf3e5cb,.036],[.018,0xb8a989,.101],[.023,cream,.133]])
    box(x-p,y,z,.028,h-s,.534-s,c,'enamel')
  }
 }
 box(x-.062,1.041,-9.268,.029,.289,.089,gold,'iron')
 rod(x-.097,1.102,-9.268,.026,.089,iron,0,Math.PI/2)
 ball(x-.146,1.102,-9.268,.09,.105,.093,gold,'iron')
 for(const y of [.24,1.37,2.2])rod(x+.031,y,-7.943,.019,.19,walnut)
 // Two wool overcoats, rail, switch plate, shoe trunk and leather straps.
 box(-5.161,2.156,-5.565,.094,.124,.983,0x36231e,'wood')
 for(let k=0;k<2;k++){
  const z=-5.727+k*.385,c=k?0x372936:0x27242f
  ball(-5.268,2.133,z,.113,.177,.136,c,'cloth')
  rod(-5.251,2.204,z,.022,.121,gold)
  ball(-5.289,1.706,z,.315,1.072,.395,c,'cloth')
  rod(-5.292,1.434,z,.207,.69,c,0,0,.829,'cloth')
  for(const sign of [-1,1]){
   ball(-5.291,1.725,z+sign*.166,.217,.815,.15,c,'cloth',0,-sign*.148)
   box(-5.445,1.875,z+sign*.048,.025,.402,.11,k?0x493441:0x403742,'cloth',0,sign*.24)
  }
  for(let i=0;i<3;i++)ball(-5.47,1.762-i*.108,z,.017,.037,.036,0x846a47)
 }
 for(const [x,z] of [[-5.153,-6.051],[-10.812,-5.087],[-5.151,-8.014]]){
  box(x,1.406,z,.037,.153,.103,0x77451e,'iron')
  box(x-.018,1.412,z,.034,.082,.047,0x342723)
 }
 box(-6.743,.58,-5.095,1.999,.11,.591,0x754738,'cloth')
 for(const j of [-1,1]){
  box(-6.746+j*.542,.263,-5.388,.064,.453,.033,0xbf8552)
  box(-6.746+j*.542,.364,-5.416,.102,.061,.031,gold,'iron')
 }
 // Round-headed niche with a bread bowl, glassware and books.
 const sx=-9.395
 box(sx,1.499,-9.5,.995,1.232,.043,0x826044)
 rod(sx,1.959,-9.547,.517,.117,0xb48d68,Math.PI/2)
 for(const side of [-1,1]){
  box(sx+.528*side,1.374,-9.386,.102,1.187,.322,shell)
  box(sx+side*.283,.448,-9.49,.545,.809,.064,shell)
  box(sx+side*.283,.434,-9.451,.442,.68,.037,cream,'enamel')
  ball(sx+.052*side,.531,-9.401,.051,.063,.059,gold,'iron')
 }
 for(let j=0;j<20;j++){
  const a=Math.PI*(j+.5)/20
  box(sx+Math.cos(a)*.528,1.955+.528*Math.sin(a),-9.391,.098,.103,.351,shell,'enamel',0,0,a)
 }
 for(const y of [.866,1.345,1.787])box(sx,y,-9.401,1.048,.048,.373,shell)
 for(let k=0;k<6;k++){
  const h=.239+(.069*k)%.16,c=[0xb78641,0x862923,0x566251,0xd5be93,0x63322a,0x6c3f59][k]
  box(sx-.079+k*.079,.888+h/2,-9.374,.068,h,.246,c,'plain',0,0,k===5?-.143:0)
  box(sx-.079+k*.079,.861+h,-9.247,.062,.019,.01,gold)
 }
 rod(sx-.119,1.956,-9.414,.139,.251,0x774331,0,0,1.417)
 rod(sx-.118,2.072,-9.416,.215,.041,0x3d2519)
 for(const [x,y,h,c] of [[sx-.314,.897,.155,0x8e6031],[sx-.317,1.376,.121,cream],[sx-.145,1.374,.21,0x356f69]]){
  rod(x,y+h*.5,-9.407,.066,h,c);rod(x,y+h*1.042,-9.407,.031,.093,c)
 }
 for(const [k,scale,col,m] of [[0,1,walnut,'wood'],[.021,.947,gold,'plain'],[.03,.896,0xffffff,'flowers']] as const)
  box(-10.789,1.747,-9.824+k,.703*scale,.863*scale,.048,col,m)
 // Small washroom. V4 61.94–62.82 s and the view back towards the gallery.
 box(...runners[8])
 box(-11.194,.907,-10.854,.813,.062,1.392,0xfff7ea,'travertine')
 for(const j of [0,1,2]){
  const h=.208+j*.248
  box(-11.574,h,-10.86,.048,.225,1.277,0x41241d,'wood')
  for(const s of [-1,1])box(-11.619,h+.012,-10.862+s*.369,.041,.023,.202,iron,'iron')
 }
 ball(-11.233,.94,-10.904,.56,.032,.739,0xfffcf5)
 ball(-11.233,.955,-10.904,.481,.026,.621,0xb09e8a,'porcelain')
 rod(-10.949,1.05,-10.884,.032,.228,iron)
 rod(-11.037,1.151,-10.884,.021,.187,iron,0,Math.PI/2,1,'iron')
 for(const [x,c,h,w] of [[-10.861,dark,1.062,1.134],[-10.892,0x90a7a7,.992,1.077]])box(x,1.816,-10.855,.041,h,w,c,'iron')
 for(const k of [0,1,2])rod(-10.974,.996,-10.388-k*.098,.045,.128,[shell,0xb6934b,0x80969a][k])
 for(const sign of [-1,1])box(-12.35+sign*1.176,1.768,-10.145,.882,3.536,.039,0xb59c73,'plaster')
 box(-11.452,1.389,-10.183,.087,.152,.045,walnut)
 ball(-11.378,.452,-12.163,.68,.105,.771,shell)
 ball(-11.378,.509,-12.128,.482,.022,.596,0xd8c7b8)
 box(-11.379,.862,-12.481,.645,.051,.263,shell)
 rod(-11.36,.896,-12.451,.037,.017,iron)
 // Shelves under a frosted double-hung sash, valance, wall sconce.
 box(-12.352,.485,-12.284,.791,.784,.034,0x5a3b24)
 for(const y of [.111,.451,.885])box(-12.352,y,-12.279,.831,.051,.188,0xbb9a6a)
 for(let k=0;k<4;k++)box(-12.38,.501+k*.043,-12.316,.491,.049,.222,k===2?0xb9afa0:shell,'cloth')
 box(-12.352,2.048,-12.585,1.273,.081,.16,shell)
 for(let j=-5;j<=5;j++){
  const x=-12.35+j*.118,y=1.238+(j%3)*.013
  box(x,y,-12.513+.026*(j%2),.122,.594,.034,j%2?0xb89159:0xe3c98c,'damask')
 }
 box(-11.354,2.095,-12.609,.106,.267,.107,0x4b3323)
 rod(-11.354,2.1,-12.49,.021,.179,gold,Math.PI/2)
 rod(-11.354,2.211,-12.411,.107,.182,0xffdeac,0,0,.673,'lit')
 // Folded door, brass lever, shower rail, spray, drain and towel.
 box(-13.087,1.029,-11.394,.027,.217,.057,gold,'iron')
 rod(-13.031,1.106,-11.386,.026,.098,gold,0,Math.PI/2)
 rod(-12.978,1.106,-11.294,.016,.174,iron,Math.PI/2)
 box(-13.47,.021,-12.023,.786,.043,1.144,shell,'porcelain')
 box(-13.092,.055,-12.017,.03,.074,1.14,0xefe5de)
 rod(-13.414,.046,-12.09,.097,.012,dark)
 for(let j=0;j<5;j++)box(-13.475+j*.032,.053,-12.093,.018,.005,.132,iron)
 rod(-13.855,1.463,-12.179,.016,1.264,iron)
 rod(-13.697,2.097,-12.179,.017,.331,iron,0,Math.PI/2)
 rod(-13.544,2.04,-12.173,.133,.057,0x7a7465,0,0,.561,'iron')
 box(-13.825,1.16,-12.461,.078,.204,.105,0xba8543)
 rod(-13.808,1.293,-12.46,.021,.062,dark)
 rod(-13.419,2.38,-11.543,.019,.924,iron,0,Math.PI/2)
 for(let j=0;j<5;j++)box(-13.819+j*.065,1.335,-11.552+(j%2)*.04,.079,2.067,.072,0xeedac8,'cloth')
}
export function galley({box,rod,ball}:Scenery,bank:number){
 const z=-9.063+bank
 for(let j=0;j<8;j++){
  const x=-15.266-.846*j
  if(j===5)continue
  box(x,.48,z,.83,.85,.045,0x96775b)
  const drawers=j===1||j===4
  for(let k=0;k<(drawers?3:1);k++){
   const y=drawers?.207+.279*k:.485,h=drawers?.268:.833
   box(x,y,z+.026,.824,h,.043,cream,'enamel')
   box(x,y,z+.05,.721,h-.079,.021,0xdac5a3)
   box(x,y,z+.058,.685,h-.108,.018,shell,'enamel')
   for(const s of drawers?[-1,1]:[j%2?1:-1]){
    const ax=x+s*(drawers?.249:.305),ay=y+(drawers?.01:.317)
    rod(ax,ay,z+.083,.016,.038,0x946937,Math.PI/2)
    ball(ax,ay,z+.114,.05,.05,.041,gold,'iron')
   }
  }
  const a=z-.276
  box(x,2.208,a,.836,1.169,.072,cream,'enamel')
  if(j!==3){
   box(x,2.218,a+.044,.716,.983,.018,0x292535,'iron')
   for(const y of [2.012,2.418])box(x,y,a+.056,.71,.01,.01,0x616361,'iron')
  }else box(x,2.223,a+.043,.705,.991,.021,shell)
  ball(x+(j%2?.34:-.34),1.738,a+.069,.06,.06,.049,gold,'iron')
  box(x,1.596,a-.111,.732,.023,.071,0xffe7cb,'lit')
 }
 box(-18.246,2.837,z-.276,6.929,.092,.197,shell)
 box(-18.246,1.631,z-.244,6.911,.079,.124,cream)
 for(const x of [-18.09,-15.913,-20.932]){
  box(x,1.28,z-.757,.153,.093,.038,shell)
  for(const s of [-1,1])rod(x+.036*s,1.284,z-.731,.026,.012,0x968167,Math.PI/2)
 }
 // Electric kettle with inset handle and a drying rack beside the sink.
 const k=-18.144
 rod(k,1.036,z-.433,.147,.05,dark)
 rod(k,1.175,z-.433,.138,.271,0xc89a32,0,0,.776,'enamel')
 rod(k,1.301,z-.433,.098,.019,blackTrim)
 box(k-.133,1.234,z-.428,.079,.104,.07,0x473c2e,'plain',0,0,.655)
 for(const y of [1.102,1.263])box(k+.149,y,z-.433,.111,.023,.035,blackTrim)
 box(k+.201,1.18,z-.433,.025,.169,.032,blackTrim)
 for(const s of [-1,1])box(-16.027,1.052,z-.347+s*.153,.654,.014,.019,iron,'iron')
 for(let j=0;j<5;j++){
  const x=-16.277+j*.123
  for(const s of [-1,1])rod(x,1.112,z-.347+s*.152,.009,.139,iron)
  if(j<3)rod(x,1.134,z-.347,.129,.029,cream,0,1.295)
 }
 rod(-15.215,1.111,z-.519,.084,.203,0x694125)
 for(let j=0;j<4;j++)rod(-15.274+.032*j,1.273,z-.517,.013,.264,dark,.076,-.134*j)
 for(const [k,scale,c,m] of [[0,1,walnut,'wood'],[.017,.98,gold,'plain'],[.029,.95,0xffffff,'travel']] as const)
  box(-16.176,2.07,-4.728-k,2.323*scale,1.13*scale,.044,c,m)
 for(const h of [.899,1.722]){
  rod(-21.749,h,z+.328,.024,.492,iron,0,0,1,'iron')
  for(const d of [-1,1])rod(-21.749,h+.218*d,z+.284,.025,.097,dark,Math.PI/2)
 }
}
const blackTrim=0x232226
