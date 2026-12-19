import * as T from 'three'
import {metal,rubber,bulb,shell,finish,tube,mesh,shape,cap,screw} from './model.ts'
const enamel=finish(0x49f2aa,.23,.28,'seaGlass'),edge=finish(0x1c916d,.38,.46)
const brass=finish(0xffbe58,.38,.29),stone=finish(0xffdfb2,.21,.24)
const steel=finish(0x778285,.63,.32),carbon=finish(0x212327,.28,.4)
const glass=new T.ShaderMaterial({
 vertexShader:`
 varying vec3 n,eye;
 void main(){
 vec4 pos=modelViewMatrix*vec4(position,1.);
 eye=-pos.xyz;
 n=normalMatrix*normal;
 gl_Position=projectionMatrix*pos;
 }`,
 fragmentShader:`
 varying vec3 n,eye;
 void main(){
 vec3 r=reflect(-normalize(eye),normalize(n));
 float sky=smoothstep(-.25,.62,r.y);
 vec3 c=mix(vec3(.072,.024,.007),vec3(.86,.51,.24),sky*sky);
 float glint=smoothstep(.58,.99,dot(r,normalize(vec3(.53,.65,1.))));
 c+=vec3(.62,.56,.51)*glint;
 c+=vec3(.15,.11,.12)*smoothstep(.22,.228,r.x)*smoothstep(-.49,-.39,-r.x);
 c+=.48*vec3(.52,.56,.6)*pow(1.-max(0.,dot(normalize(eye),normalize(n))),1.65);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`
})
function ocular(root:T.Group,h:number){
 function lathe(m:T.Material,profile:number[][]){
  const g=new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z)),96)
  mesh(root,g,m,0,h,0).rotation.x=Math.PI/2
 }
 // Forward bell, two retention clips and the knurled focus ring.
 tube(root,enamel,0,h,-.046,.037,.237,.037,48)
 tube(root,edge,0,h,-.173,.037,.085,.059,64)
 tube(root,enamel,0,h,-.212,.059,.053,.059,64)
 for(const z of [-.233,-.191,.036,.083])tube(root,brass,0,h,z,z<0?.06:z<.06?.056:.066,.0045,z<0?.06:z<.06?.056:.066,64)
 for(const z of [-.126,.005]){
  shape(root,metal,0,.074,z,.065,.018,.039)
  shape(root,brass,0,.087,z,.047,.029,.03)
  tube(root,brass,0,h,z,.044,.027,.044,40)
  for(const side of [-1,1]){
   shape(root,carbon,side*.043,h-.004,z,.013,.014,.027,.003)
   screw(root,side*.049,h-.004,z,.0045)
  }
 }
 for(let i=0;i<2;i++){
  for(const [o,r,w] of [[.041,.023,.025],[.055,.026,.008],[.061,.024,.004],[.067,.026,.009]]){
   tube(root,o===.061?brass:edge,i?o:0,h+(i?0:o),-.067,r,w,r,32).rotation.set(0,0,i?Math.PI/2:0)
  }
  for(let k=0;k<32;k++){
   const a=k*Math.PI/16,c=Math.cos(a)*.026,s=Math.sin(a)*.026
   shape(root,k%4?carbon:stone,i?.066:c,h+(i?c:.066),-.067+s,i?.009:.0014,i?.0014:.009,.0016,0).rotation.x=i?a:0
  }
 }
 lathe(enamel,[[.036,.008],[.04,.013],[.055,.033],[.063,.054],[.064,.094],[.067,.101],[.0675,.114],[.065,.119],[.059,.119]])
 lathe(edge,[[.064,.052],[.065,.054],[.065,.057],[.064,.058]])
 lathe(steel,[[.064,.087],[.065,.089],[.065,.095],[.063,.097]])
 lathe(stone,[[.059,.115],[.061,.119],[.059,.1197],[.054,.119],[.051,.116],[.051,.111]])
 lathe(brass,[[.054,.112],[.052,.114],[.05,.112],[.049,.105]])
 for(let j=0;j<96;j++){
  const a=j*Math.PI/48,c=Math.cos(a),s=Math.sin(a)
  shape(root,j%8?edge:brass,.066*c,h+.066*s,.105,.0035,.002,.015,0).rotation.z=a
  if(j%4===0)shape(root,j%12?edge:carbon,.0638*c,h+.0638*s,.1191,.004,.0024,.0006,0).rotation.z=a
 }
 lathe(glass,Array.from({length:25},(_,i)=>[.053*(1-i/24),.104+.009*(1-(1-i/24)**2)]))
}
export function morrow(root:T.Group,slide:T.Group,h:number){
 // Receiver, magazine well, bedding block and coloured chassis.
 shell(root,enamel,[[-.403,.003,.053,.056,.009],[-.393,.007,.068,.061,.011],
  [-.299,-.001,.072,.078,.012],[-.188,-.008,.074,.087,.013],[-.168,-.021,.076,.096,.009],
  [-.052,-.018,.076,.096,.01],[-.028,-.008,.07,.074,.01],[.042,-.008,.061,.078,.012],[.093,-.019,.058,.046,.012]])
 shape(root,edge,0,-.058,-.111,.081,.031,.106,.006)
 shape(root,metal,0,-.074,-.111,.078,.009,.099,.004)
 shell(root,carbon,[[.035,-.002,.055,.058,.009],[.132,-.004,.046,.042,.012],[.238,-.009,.045,.051,.01]])
 shell(root,enamel,[[.109,.014,.055,.033,.009],[.148,.018,.061,.043,.011],[.229,.015,.063,.042,.01],[.265,-.006,.067,.097,.015],[.282,-.025,.068,.147,.013]])
 shape(root,rubber,0,-.029,.289,.069,.15,.025,.011)
 tube(root,steel,0,.017,-.486,.0155,.227)
 for(let j=0;j<10;j++){
  const a=j*Math.PI*.2
  tube(root,carbon,Math.cos(a)*.0145,.017+Math.sin(a)*.0145,-.482,.0025,.149,.0025,6)
 }
 for(const [z,r,len] of [[-.412,.021,.021],[-.561,.021,.019],[-.599,.023,.059],[-.634,.025,.012]])
  tube(root,z===-.561?brass:carbon,0,.017,z,r,len,r,32)
 for(let k=0;k<4;k++)tube(root,steel,0,.017,-.586-k*.01,.0236,.002,.0236,32)
 tube(root,carbon,0,.019,-.073,.032,.337,.032,32)
 tube(root,edge,0,.019,-.22,.035,.044,.035,32)
 shape(root,metal,0,.051,-.097,.038,.012,.356,.003)
 for(let j=0;j<22;j++)shape(root,steel,0,.059,.069-j*.016,.044,.009,.011,.002)
 for(const s of [-1,1]){
  shape(root,edge,s*.036,-.014,-.104,.007,.043,.134)
  shape(root,brass,s*.041,-.019,-.09,.004,.006,.118,0)
  for(const z of [-.157,-.056,-.187,-.278])screw(root,s*.04,-.005,z,.005)
  for(let k=0;k<8;k++){
   const z=-.209-k*.022
   shape(root,edge,.036*s,.009,z,.005,.026,.014,.002).rotation.x=-.35
   shape(root,carbon,.038*s,.01,z,.002,.017,.009).rotation.x=-.35
   shape(root,metal,.036*s,-.018+k*.001,z,.003,.012,.01,.001)
  }
  for(let k=0;k<3;k++)cap(root,brass,.033*s,.01,.152+k*.026,.004,.002)
  shape(root,brass,.033*s,.005,-.011,.013,.033,.073,.004)
  shape(root,metal,.04*s,.005,-.019,.003,.023,.048,.002)
  screw(root,s*.04,.007,.014,.004)
 }
 tube(slide,steel,0,.016,-.025,.033,.197,.033,32)
 tube(slide,brass,0,.016,.067,.034,.013,.034,32)
 tube(slide,carbon,0,.016,.08,.032,.018,.029,32)
 tube(slide,steel,0,.016,.09,.019,.006,.022,24)
 cap(slide,brass,.062,.007,-.021,.009,.081)
 bulb(slide,carbon,.105,.003,-.021,.017,.016,.016)
 cap(slide,brass,.118,.003,-.021,.009,.006)
 ocular(root,h)
}
