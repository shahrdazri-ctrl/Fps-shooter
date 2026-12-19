import * as T from 'three'
import {metal,silver,bronze,dark,rubber,cap,finish,mesh,shape,tube,screw,shell} from './model.ts'

const graphite=finish(0x373d43,.56,.47),nitride=finish(0x252a30,.42,.4)
const receiver=finish(0x686663,.64,.43),steel=finish(0x767779,.78,.39)
const black=new T.MeshStandardMaterial({color:0x08090a,roughness:.91})
const ink=new T.MeshBasicMaterial({color:0xc2bba3})
function panel(p:T.Group,name:string,x:number,y:number,z:number,w:number,h:number,angle:number){
 const canvas=document.createElement('canvas')
 canvas.width=384;canvas.height=96
 const c=canvas.getContext('2d')!
 c.fillStyle='#d0cab7';c.textAlign='left';c.font='bold 48px monospace'
 c.fillText(name,4,49,364)
 c.font='24px monospace';c.fillText('PARALLAX   |   046  9751',5,82,360)
 const map=new T.CanvasTexture(canvas)
 map.anisotropy=4;map.colorSpace=T.SRGBColorSpace
 const mat=new T.MeshBasicMaterial({map,transparent:true,opacity:.76,depthWrite:false})
 mesh(p,new T.PlaneGeometry(w,h),mat,x,y,z).rotation.y=angle
}
function frame(w:number,h:number,d:number,r:number){
 const shape=new T.Shape(),hole=new T.Path()
 function profile(p:T.Path,a:number,b:number,r:number){
  p.moveTo(-a,-b+r);p.quadraticCurveTo(-a,-b,-a+r,-b)
  p.lineTo(a-r,-b);p.quadraticCurveTo(a,-b,a,-b+r)
  p.lineTo(a,b-r);p.quadraticCurveTo(a,b,a-r,b)
  p.quadraticCurveTo(0,b+.003,-a+r,b)
  p.quadraticCurveTo(-a,b,-a,b-r);p.closePath()
 }
 profile(shape,w*.5,h*.5,r);profile(hole,w*.5-.0052,h*.5-.0056,r*.82)
 shape.holes.push(hole)
 const g=new T.ExtrudeGeometry(shape,{depth:d,curveSegments:4,bevelEnabled:true,bevelSize:.00084,bevelThickness:.0008,bevelSegments:2})
 return g
}
function reflex(p:T.Group,h:number){
 shape(p,nitride,0,.07,-.012,.062,.014,.105,.004)
 shape(p,graphite,0,.079,-.011,.067,.015,.079,.0038)
 // Slightly flared skirt and a fine highlight on the ocular edge.
 mesh(p,frame(.067,.05,.047,.007),graphite,0,h,-.032)
 mesh(p,frame(.063,.047,.003,.007),nitride,0,h,-.036)
 mesh(p,frame(.064,.049,.0023,.006),nitride,0,h,.0137)
 const glass=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec2 tex;varying vec3 dir;
    void main(){tex=uv;vec4 p=modelViewMatrix*vec4(position,1.0);dir=-p.xyz;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec2 tex; varying vec3 dir;
    void main(){
     vec2 uv=tex*2.-1.;
     float edge=smoothstep(.58,1.,length(uv));
     vec3 tint=mix(vec3(.019,.146,.168),vec3(.53,.39,.18),smoothstep(.0,1.,tex.y));
     float sky=1.-smoothstep(.02,.26,abs(uv.y-.57+.22*uv.x-normalize(dir).x));
     gl_FragColor=vec4(tint+.16*sky,.065+.08*sky+.15*edge);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`
 })
 mesh(p,new T.PlaneGeometry(.054,.038),glass,0,h,-.023).rotation.x=-.098
 // Windage dials, witness marks, brightness rocker and seals.
 for(const s of [-1,1]){
  cap(p,nitride,.033*s,.082,-.012,.009,.01,24)
  cap(p,metal,.038*s,.082,-.012,.007,.001,16)
  shape(p,black,s*.0389,.082,-.012,.0009,.002,.01,0).rotation.x=.45
  for(let j=0;j<4;j++)shape(p,ink,.0388*s,.088,-.014+j*.0017,.0005,.001,.0004,0)
  shape(p,black,s*.018,.071,.041,.018,.008,.009,.001)
  shape(p,silver,s*.018,.071,.046,.007,.001,.001,0)
 }
 shape(p,silver,.018,.071,.046,.001,.006,.001,0)
 shape(p,nitride,0,.074,.031,.028,.016,.022,.003)
 tube(p,metal,0,.074,.043,.006,.004,.006,20)
 tube(p,black,0,.074,.045,.0047,.002,.0047,16)
 shape(p,bronze,0,.074,.0463,.006,.001,.0005,0).rotation.z=.35
 shape(p,ink,0,.086,.016,.0014,.002,.001,0)
 // Folding front post visible just below the projected center.
 shape(p,nitride,0,.062,-.372,.033,.016,.021,.002)
 for(const s of [-1,1]){
  shape(p,metal,s*.013,.074,-.373,.0045,.028,.014,.001).rotation.z=-s*.17
  cap(p,steel,s*.017,.062,-.373,.0044,.004)
 }
 shape(p,dark,0,.074,-.372,.005,.019,.006,.001)
 shape(p,bronze,0,.082,-.372,.003,.004,.0064,.0006)
}
export function compact(root:T.Group,mag:T.Group,slide:T.Group,h:number){
 // Closed receiver courses with narrow relief along the lower seam.
 shell(root,receiver,[
  [-.212,.012,.056,.056,.006],[-.204,.011,.066,.072,.009],
  [-.181,.011,.066,.072,.009],[-.176,.012,.069,.074,.009],
  [.049,.012,.069,.074,.009],[.058,.012,.065,.068,.01],
  [.079,.012,.061,.061,.009],[.084,.012,.053,.056,.009]
 ])
 shell(root,nitride,[
  [-.179,-.028,.057,.021,.006],[-.166,-.035,.071,.039,.006],
  [-.073,-.035,.071,.039,.006],[-.065,-.024,.059,.02,.004],
  [.044,-.019,.054,.024,.005],[.057,-.012,.051,.019,.005]
 ])
 shell(root,graphite,[[-.157,-.048,.069,.03,.004],[-.153,-.049,.074,.036,.004],
  [-.069,-.049,.074,.036,.004],[-.065,-.048,.065,.029,.004]])
 shape(root,black,0,-.066,-.111,.053,.002,.073,0)
 for(const s of [-1,1]){
  const x=s*.034
  shape(root,nitride,x,.026,-.062,.002,.002,.237,0)
  shape(root,steel,x,.028,-.062,.0022,.001,.237,0)
  shape(root,graphite,x,-.009,-.136,.004,.021,.059,.002)
  for(let j=0;j<5;j++)shape(root,nitride,s*.036,-.009,-.152+j*.008,.001,.011,.003,.001).rotation.x=-.28
  shape(root,dark,x,-.023,-.081,.002,.0018,.141,0)
  screw(root,x,-.01,-.169,.004)
  screw(root,x,.003,-.083,.0049)
  screw(root,x,-.014,.033,.0056)
  screw(root,x,.035,.042,.0034)
  screw(root,s*.037,-.045,-.136,.0038)
  const pivot=cap(root,graphite,x,-.018,-.027,.01,.008,20)
  pivot.rotation.x=.47
  shape(root,graphite,.039*s,-.012,-.01,.007,.009,.04,.001).rotation.x=-.29
  for(let j=0;j<4;j++)shape(root,steel,s*.043,-.009+j*.0006,-.006+j*.003,.001,.005,.001,0).rotation.x=-.29
  for(let j=0;j<3;j++){
   const a=j*.71-.12
   cap(root,j===1?bronze:ink,s*.0348,.016*Math.cos(a)-.018,.016*Math.sin(a)-.027,.0012,.0014)
  }
 }
 panel(root,'K35   /   PDW',-.0347,.011,-.133,.064,.016,-Math.PI/2)
 panel(root,'7     5    3',0,.042,.066,.035,.008,0)
 // Sliding bolt, ejection well, guide slot, handle and spring boss.
 shape(root,black,.035,.012,-.107,.003,.024,.109,.002)
 shape(slide,steel,.037,.012,-.11,.003,.021,.103,.002)
 for(let j=0;j<3;j++)shape(slide,graphite,.0386,.012,-.084+j*.004,.001,.02,.0012,0)
 shape(root,nitride,.036,.012,-.013,.003,.012,.103,.002)
 cap(slide,steel,.046,.012,-.042,.0049,.024)
 shape(slide,graphite,.064,.012,-.042,.031,.013,.015,.004).rotation.y=-.12
 for(let j=0;j<4;j++)shape(slide,metal,.054+.005*j,.012,-.034,.002,.011,.002,0)
 // Two stampings run up into a polymer shoulder pad.
 for(const s of [-1,1]){
  shape(root,graphite,.027*s,.016,.16,.011,.019,.209,.002)
  shape(root,steel,.033*s,.019,.155,.001,.002,.165,0)
  cap(root,metal,.03*s,.014,.076,.009,.012)
  screw(root,.036*s,.014,.076,.004)
 }
 shell(root,nitride,[[.106,.018,.048,.026,.005],[.13,.023,.056,.035,.006],
  [.227,.023,.056,.035,.006],[.249,.016,.056,.039,.009]])
 shape(root,graphite,0,-.027,.256,.061,.133,.034,.009).rotation.x=.09
 shape(root,rubber,0,-.026,.275,.065,.137,.02,.009).rotation.x=.09
 for(let j=0;j<5;j++)shape(root,dark,0,-.071+j*.018,.28,.067,.005,.014,.001)
 // Heat shield and indexed accessory rail.
 shell(root,graphite,[[-.396,.012,.052,.061,.009],[-.386,.012,.064,.074,.012],
  [-.22,.012,.064,.074,.012],[-.21,.012,.058,.065,.009]])
 for(const s of [-1,1]){
  for(let k=0;k<6;k++){
   const z=-.372+.025*k
   shape(root,metal,s*.0323,.024,z,.003,.012,.019,.002)
   shape(root,black,s*.0332,.024,z,.002,.008,.016,.002)
   shape(root,nitride,s*.032,-.007,z,.003,.019,.014,.002).rotation.x=-.32
  }
  screw(root,s*.032,.002,-.225,.004)
 }
 shape(root,nitride,0,.048,-.159,.044,.01,.44,.003)
 for(let j=0;j<30;j++){
  const z=.055-j*.0145
  shell(root,j%7?graphite:metal,[[z-.005,.057,.045,.01,.003],[z+.005,.057,.045,.01,.003]])
 }
 // Stippled support handle and knurled locking ring.
 shape(root,dark,0,-.031,-.278,.047,.02,.068,.004)
 const fore=tube(root,graphite,0,-.085,-.275,.022,.104,.026,24)
 fore.rotation.x=-.11
 for(let j=0;j<13;j++){
  const band=tube(root,rubber,0,-.047-j*.007,-.279+j*.00077,.023+j*.00034,.004,.023+j*.00034,22)
  band.rotation.x=-.11
 }
 tube(root,steel,0,.017,-.403,.016,.054)
 tube(root,nitride,0,.017,-.429,.024,.021,.023,32)
 for(let j=0;j<4;j++)tube(root,graphite,0,.017,-.42-j*.004,.025,.002,.025,32)
 tube(root,graphite,0,.017,-.465,.02,.049,.019,32)
 tube(root,black,0,.017,-.490,.013,.002,.013,28)
 for(let j=0;j<3;j++)for(const s of [-1,1]){
  shape(root,black,s*.0195,.017,-.448-j*.012,.002,.012,.006,.001)
 }
 // Face ribs, recessed witness strip and feed lips. This entire
 // assembly uses the magazine's local frame for handling.
 shape(mag,nitride,0,-.065,0,.047,.174,.065,.006)
 shape(mag,rubber,0,-.158,0,.052,.018,.072,.004)
 shape(mag,steel,0,-.166,0,.049,.003,.061,.001)
 for(const s of [-1,1]){
  shape(mag,metal,.017*s,.021,0,.008,.018,.06,.002)
  for(const z of [-.022,-.007,.008,.022])shape(mag,graphite,s*.023,-.081,z,.004,.117,.006,.001)
  for(let j=0;j<5;j++)cap(mag,j===2?bronze:black,s*.024,-.062-.018*j,.015,.0024,.0014,8)
  shape(mag,bronze,0,-.147,.03*s,.046,.004,.005,.001)
 }
 tube(mag,bronze,0,.024,0,.008,.049)
 reflex(root,h)
}
