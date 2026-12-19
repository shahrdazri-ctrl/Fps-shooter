import type {Scenery} from './world.ts'
import {generator} from './fabric.ts'
import {portals} from '../map/measurements.ts'

const pale=0xffedcf,ink=0x292425
export function streets({box,rod,ball}:Scenery){
 const r=generator(21029)
 // Upper-story louver pairs are solid, matching the blocked casements.
 function shutter(x:number,z:number,y:number,span:number,h:number,theta:number){
  function panel(u:number,v:number,offset:number,w:number,height:number,d:number,col:number,tilt=0){
   box(x+Math.cos(theta)*u+Math.sin(theta)*offset,y+v,z-Math.sin(theta)*u+Math.cos(theta)*offset,w,height,d,col,'wood',theta,tilt)
  }
  panel(0,0,0,span+.04,h+.04,.063,0x231f17)
  panel(0,-h/2-.033,.013,span+.292,.081,.212,pale)
  panel(0,h/2+.048,.002,span+.248,.094,.167,pale)
  for(const side of [-1,1]){
   panel(side*(span*.5+.052),0,.005,.089,h+.035,.146,pale)
   panel(side*(span*.5-.056),0,.06,.116,h,.066,0x705441)
   panel(0,side*(h/2-.053),.058,span,.106,.062,0x775d42)
  }
  panel(0,0,.063,.117,h,.069,0x664637)
  const count=Math.round((h-.212)/.093),step=(h-.212)/count
  for(let j=0;j<count;j++)panel(0,(j+.5-count/2)*step,.044,span-.202,step*.884,.046,j%4===3?0x63543c:0x5d4f35,-.481)
 }
 for(const v of portals){
  if(v.style!=='shutter')continue
  const side=v.axis==='x'
  shutter(side?v.at-Math.sign(v.at)*.185:v.c,side?v.c:10.185,(v.top+v.sill)/2,v.width,v.top-v.sill,side?-Math.sign(v.at)*Math.PI/2:0)
 }
 function lamp(x:number,z:number,y:number,theta:number){
  const dx=Math.sin(theta),dz=Math.cos(theta)
  box(x-dx*.132,y-.169,z-dz*.132,.098,.37,.045,ink,'iron',theta)
  box(x-dx*.069,y-.27,z-dz*.069,.047,.028,.162,ink,'iron',theta)
  rod(x,y-.218,z,.026,.131,ink)
  rod(x,y+.044,z,.104,.293,0xffe0ac,0,0,1.212,'lit')
  rod(x,y-.112,z,.065,.082,ink,0,0,2.02)
  rod(x,y+.225,z,.178,.103,0x423934,0,0,.29)
  ball(x,y+.291,z,.069,.095,.069,ink)
  for(let j=0;j<5;j++){
   const a=j*1.2566
   box(x+.12*Math.sin(a),y+.044,z+.12*Math.cos(a),.015,.304,.019,ink,'plain',a,.069)
  }
 }
 for(const s of [-1,1]){
  for(const t of [-1,1]){
   shutter(3.281*t,4.335*s,1.743,1.398,2.081,s<0?0:Math.PI)
   if(s>0||t>0)lamp(4.628*s,(s>0?1.697:1.525)*t,2.081,-s*Math.PI/2)
  }
  // V1 4668 and V6 8648. The southern run has uninterrupted plaster.
  // The niche, medallions and trailing vine sit on the opposite side.
  if(s<0){
   box(0,1.807,s*4.338,.773,.964,.07,0x673e2a)
   ball(0,2.289,s*4.338,.772,.756,.084,0x673e2a)
   box(0,1.324,s*4.249,.849,.099,.309,pale)
   rod(0,1.589,s*4.218,.155,.471,0x8c7b63,0,0,1.51)
   rod(0,1.831,s*4.218,.257,.087,pale)
   for(const t of [-1,1]){
    const x=t*1.573
    rod(x,1.811,s*4.298,.29,.125,pale,Math.PI/2)
    rod(x,1.811,s*4.225,.212,.056,0x68615b,Math.PI/2)
    for(let j=0;j<7;j++)ball(x+Math.sin(j*.898)*.228,1.811+Math.cos(j*.898)*.228,s*4.216,.105,.111,.113,0xbaa17a)
   }
  }
  // V6 8636. The western roof rises above the white cornice. Keep
  // the low eave pinned to the top of the existing outer wall.
  if(s<0){
   box(-6.89,5.286,0,5.658,.154,10.16,0xf4c4a5,'roof',0,0,-.634)
   box(-11.46,5.286,0,5.658,.154,10.16,0xc87a54,'roof',0,0,.634)
   rod(-9.176,7.012,0,.138,10.32,0xeebf96,Math.PI/2)
   for(const t of [-1,1]){
    box(-8.725,6.625,t*2.763,.61,2.211,.545,0xf6deb7,'stucco')
    box(-8.725,7.731,t*2.763,.716,.109,.663,0xdbb398)
   }
  }else box(6.89,4.087,0,4.543,.154,9.28,0xc07956,'roof',0,0,.198)
  const w=s<0?1.61:2.38
  box(4.751*s,2.914,0,.256,.141,w+.582,pale)
  box(4.78*s,2.787,0,.202,.11,w+.39,0xf7d3a2)
  for(const t of [-1,1])box(4.817*s,1.373,t*(w/2+.07),.106,2.746,.122,pale)
  box(4.724*s,3.54,0,.342,.171,9.25,pale)
  box(4.761*s,3.327,0,.234,.092,9.25,0xe7cbb2)
  for(let j=-14;j<=14;j++)box(4.718*s,3.405,j*.302,.123,.11,.13,pale)
  for(let j=-19;j<=19;j++){
   // Barrel tile ends at the eaves. Keep the playable roof on its analytic plane.
   rod(j*.253,-.309,2.762*s,.105,.193,0xab522d,Math.PI/2-s*.18,0,1,'roof')
  }
  if(s<0)for(let j=0;j<19;j++){
   const x=r()*1.792-2.573,sign=-1
   for(let k=0;k<2+4*r();k++){
    ball(x+.11*Math.sin(j*k),3.718-k*.118,sign*4.121,.256,.234,.209,[0x839743,0x879239,0x629454][(j+k)%3],'ivy',.7,0,k*.812)
   }
  }
  const ac=s<0?-8.44:15.91
  box(ac,.413,10.929,.846,.789,.044,0xc6c4ad,'enamel')
  rod(ac-.064,.388,10.961,.326,.033,0x312f29,Math.PI/2)
  for(let j=0;j<4;j++){
   const a=j*1.571
   ball(ac-.064+.139*Math.sin(a),.388+.139*Math.cos(a),10.983,.165,.266,.024,0x72716d,'plain',0,0,-a-.624)
  }
  for(let j=-8;j<=8;j++){
   const span=Math.sqrt(.332**2-(j*.039)**2)*2
   box(ac-.064,.388+j*.039,11.014,span,.014,.019,0xc6c4ad)
  }
  box(ac+.343,.681,10.956,.129,.059,.021,0xc33923)
  for(const t of [-1,1])box(ac+.315*t,.389,11.018,.012,.734,.015,ink)
 }
 for(const x of [-21.497,-8.121,-4.391,3.691,17.837,21.59])lamp(x,10.285,2.267,0)
 for(const v of portals.filter(v=>v.at===10&&v.style==='french')){
  box(v.c,v.top+.24,10.179,v.width+.697,.149,.251,pale)
  box(v.c,v.top+.131,10.174,v.width+.586,.08,.161,0xa57b59)
  for(const s of [-1,1])box(v.c+s*(v.width/2+.094),v.top/2,10.163,.137,v.top,.077,pale)
 }
 box(0,3.416,10.194,46,.138,.218,pale)
 box(0,3.672,10.178,46,.212,.45,0xffdab1)
 // The raked lattice is separate from the full-width rail on the far side.
 for(let j=0;j<10;j++){
  const x=-4.006+j*.35
  box(x,.92,10.215,.036,1.884,.037,ink,'iron')
  rod(x,1.955,10.215,.042,.22,0x473f39,0,0,0)
 }
 for(const y of [.298,.902,1.712])box(-2.433,y,10.238,3.54,.037,.047,0x4b4342,'iron')
 for(const [x,z,size] of [[-4.011,10.409,.86],[3.938,10.411,1],[21.748,11.673,1.34],[-22.425,11.814,1.23]]){
  rod(x,.181*size-.04,z,.155*size,.359*size,0x9e4a25,0,0,1.46)
  rod(x,.366*size-.04,z,.25*size,.082*size,0xe98955)
  rod(x,.411*size-.04,z,.217*size,.028*size,0x392115)
  for(let j=0;j<20;j++){
   const a=j*2.399,t=j%4===1
   ball(x+.168*size*Math.cos(a),(.472+r()*.091+(t?.154:0))*size,z+.159*size*Math.sin(a),
    (t?.145:.205)*size,(t?.093:.351)*size,.176*size,t?0xff2245:[0x307229,0x5b9112,0x97a531][j%3],t?'petal':'leaves',-a,0,-.816)
  }
 }
 for(const x of [-20.244,-18.433,-7.246,.382,4.62,18.103]){
  box(x,.824,12.367,1.277,.289,.293,0x35322b,'iron')
  box(x,.978,12.367,1.342,.042,.32,0x514339,'iron')
  for(let j=0;j<17;j++){
   const a=x+r()*1.16-.58,b=1.054+r()*.155
   ball(a,b,12.341,.322,.375,.292,[0x37562a,0x417542,0x829837][j%3],'leaves',0,0,r()-.5)
   if(j%2)ball(a,b+.16,12.283,.164,.133,.157,j%3?0xffc124:0xff6622,'petal',j*.324,.451,j%3-.817)
  }
 }
 for(let j=0;j<57;j++)box(-8.989+r()*15.5,-.042,10.231+r()*1.937,.045,.003,.076,[0x957238,0x94381d,0x716328][j%3],'plain',r()*6.28)
 city({box,rod,ball})
}

function city({box,ball}:Pick<Scenery,'box'|'rod'|'ball'>){
 const r=generator(204379)
 // A second and third roofline close up the ends of the street.
 const wall=[0xf6c57a,0xe76448,0xfbdda0,0xf29d5d,0xffe3b5,0xcb7156]
 function house(x:number,z:number,top:number,angle:number,index:number,near:boolean){
  const rot=(u:number,v:number)=>[x+Math.cos(angle)*u+Math.sin(angle)*v,z-Math.sin(angle)*u+Math.cos(angle)*v] as const
  const place=(u:number,y:number,v:number,w:number,h:number,d:number,color:number,mat='plain',pitch=0)=>{
   const [px,pz]=rot(u,v)
   box(px,y,pz,w,h,d,color,mat,angle,pitch)
  }
  const c=wall[index%6],roof=index%2?0xc45026:0xc26d3f
  place(0,top-10,0,7.812,20,6,c,'plaster')
  for(const s of [-1,1])place(0,top+.58,1.478*s,8.02,.261,3.538,roof,'roof',.431*s)
  place(0,top-.062,0,8,.292,6.231,pale)
  const chimney=r()*4-2
  place(chimney,top+1.244,.203,.657,2.01,.717,c)
  place(chimney,top+2.274,.203,.799,.152,.854,0xb37658)
  if(!near)return
  const colors=[0x2bb6bf,0x579071,0x2899ca,0x575039]
  for(let row=0;row<5;row++){
   const y=top-1.913-row*3.277
   place(0,y-1.309,-3.021,7.782,.131,.193,0xf8d596)
   for(let col=-1;col<=1;col++){
    const u=col*2.357
    place(u,y,-3.027,1.377,1.991,.12,pale)
    place(u,y,-3.103,1.123,1.797,.09,colors[(index+row%2)%4],'louver')
    place(u,y-.988,-3.17,1.53,.134,.46,pale)
    if(r()<.37){
     place(u,y-.751,-3.325,1.09,.251,.211,0x905644)
     place(u,y-.566,-3.324,1.16,.218,.208,0x739548)
    }
   }
  }
 }
 for(let j=-5;j<=5;j++){
  house(7.789*j,23.395+r()*.928,r()*4.771+.761,0,j+6,true)
  house(7.789*j+3.886,31,4.019+r()*6.487,0,j+20,false)
 }
 for(const sign of [-1,1]){
  for(let j=-1;j<4;j++)house(sign*34.834,8.58+j*7.793,r()*6+1.5,sign*Math.PI/2,j+5+(sign+1),j<2)
  for(let j=0;j<5;j++){
   const x=sign*(25.38+r()*4),y=-4.86+r()*5.31,z=10.487+r()*3.641
   box(x,y-6,z,.273,13,.273,0x5c4030)
   for(let k=0;k<9;k++)ball(x+r()*2.8-1.4,y+r()*3,z+r()*2.67,1.83+r(),2.43,2.25,[0x639827,0x789339,0x91b443][k%3],'canopy')
  }
 }
 box(0,-13.5,16,130,.23,61,0x97846f)
 for(const z of [11.889,18.771])box(0,-13.31,z,67,.184,2.947,0xc8bb97)
 // Continue the player's own elevation below the playable ledge.
 box(0,-7.121,9.861,46,13.702,.488,0xb96049,'plaster')
 for(let j=0;j<4;j++){
  box(0,-3.5-j*3.371,10.139,46,.179,.355,pale)
  for(let k=-8;k<=8;k++)box(k*2.652,-1.983-j*3.371,10.139,1.29,1.829,.192,0x5f654d,'louver')
 }
}
