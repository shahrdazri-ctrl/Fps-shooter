import * as T from 'three'

type Section=[y:number,w:number,d:number,z:number,frontRise?:number,notch?:number]
function contour(rows:Section[],n:number,aperture=Math.PI,fold=0){
 const xyz:number[]=[],tex:number[]=[],ids:number[]=[]
 for(const [j,[y,w,d,z,front=0,notch=0]] of rows.entries()){
  for(let i=0;i<=n;i++){
   const t=(2*i/n-1)*aperture,a=Math.cos(t),b=Math.sin(t)
   const f=1+fold*Math.cos(t*6+j*.805)
   xyz.push(w*b*f,y+front*a+notch*Math.max(0,1-Math.abs(t)*2.41),z+a*d*f)
   tex.push(i/n,j/(rows.length-1))
   if(i===n||j===rows.length-1)continue
   const p=(n+1)*j+i,q=p+n+1
   ids.push(p,p+1,q,q,p+1,q+1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
 g.setIndex(ids);g.computeVertexNormals()
 return g
}

type Add=(b:number,g:T.BufferGeometry,c:number,x:number,y:number,z:number,surface?:number)=>void

// Close profile, roll of fabric at the neck, brow, jaw, and recessed bridge.
// Mask and visor curve independently about the same moving face center.
export function headgear(add:Add,team:number,far:boolean,strap:number,web:number,accent:number){
 const head=1,dark=0x141619,rubber=0x222127,mask=team?0xb39c76:0x49677c
 const lens=team?0xae531e:0x387998,alloy=0x717271
 function form(c:number,rows:Section[],span=Math.PI,fold=0,kind=0){
  add(head,contour(rows,far?9:16,span,fold),c,0,0,0,kind)
 }
 function tab(c:number,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0,roll=0,tilt=0){
  add(head,new T.BoxGeometry(w,h,d).rotateX(tilt).rotateZ(roll).rotateY(yaw),c,x,y,z,1)
 }
 function line(c:number,r:number,from:number[],to:number[]){
  const a=new T.Vector3(...from),b=new T.Vector3(...to),axis=b.clone().sub(a)
  const mid=a.lerp(b,.5)
  const g=new T.CylinderGeometry(r,r,axis.length(),6)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()))
  add(head,g,c,mid.x,mid.y,mid.z,1)
 }
 form(rubber,[[-.157,.079,.074,-.027],[-.115,.091,.109,-.008],[-.072,.103,.115,.001],[.002,.108,.126,.003],[.074,.098,.114,-.007],[.118,.07,.082,-.007],[.131,.008,.009,-.007]],Math.PI,.03)
 form(mask,[[-.132,.042,.051,.055],[-.115,.067,.085,.036],[-.08,.084,.104,.031],[-.041,.103,.109,.028,0,.014],[-.024,.108,.106,.025,0,.017]],1.906,.008,1)
 form(strap,[[-.097,.085,.104,-.032,.004],[-.068,.122,.138,-.024,.023],[-.031,.129,.146,-.018,.059],[.028,.126,.146,-.014,.006],[.083,.126,.146,-.012],[.129,.097,.116,-.015],[.153,.051,.074,-.009],[.164,.001,.001,-.012]],Math.PI,.035)
 const shell=team?0x453932:0x283d48
 form(shell,[[.014,.128,.144,-.014,.016],[.036,.133,.153,-.009,.014],[.074,.127,.144,-.011,.008],[.112,.11,.13,-.012],[.146,.07,.085,-.014],[.161,.02,.037,-.021],[.162,.001,.001,-.018]],Math.PI,0,1)
 form(dark,[[.016,.13,.152,-.011,.019],[.029,.136,.157,-.01,.016],[.038,.135,.154,-.011,.016]],Math.PI,0,1)
 form(web,[[.044,.134,.155,-.01,.012],[.066,.131,.15,-.01,.009]],Math.PI,.003,1)
 // Rubber channel and a continuous, curved smoked lens.
 form(dark,[[-.041,.108,.137,.011,.001,.016],[-.032,.115,.144,.011,0,.014],[.026,.119,.145,.011],[.036,.113,.139,.011]],1.511,0,1)
 form(lens,[[-.032,.112,.146,.011,.001,.017],[-.014,.117,.149,.011,0,.004],[.015,.118,.15,.011],[.029,.114,.147,.011]],1.276,0,3)
 if(far)return
 form(team?0xe8aa58:0x5aadb9,[[.021,.118,.15,.012],[.024,.117,.15,.012]],1.22,0,3)
 // Reinforced center of the respirator. The vent slots are backed by a
 // second, darker surface and the cheek filters project forward.
 form(rubber,[[-.11,.05,.08,.058],[-.086,.077,.103,.047],[-.052,.064,.103,.049,0,.016],[-.027,.042,.108,.043,0,.016]],.946,0,1)
 for(let j=0;j<4;j++)tab(dark,0,-.093+j*.012,.151+j*.001,.035+j*.005,.006,.006)
 tab(dark,0,.084,.132,.062,.064,.019,0,0,.248)
 tab(alloy,0,.08,.145,.04,.043,.009,0,0,.248)
 tab(rubber,0,.078,.15,.026,.028,.008,0,0,.248)
 tab(accent,0,.077,.156,.014,.003,.004)
 for(const s of [-1,1]){
  tab(rubber,s*.107,-.006,.059,.015,.051,.055,s*.658)
  tab(web,s*.114,-.006,.065,.018,.026,.027,s*.597)
  line(dark,.009,[s*.108,-.016,.026],[s*.072,-.09,.096])
  for(const [x,y,z,r,h,c] of [[.064,-.078,.113,.032,.034,rubber],[.076,-.079,.128,.026,.013,dark]]){
   add(head,new T.CylinderGeometry(r,r,h,10).rotateX(Math.PI/2).rotateY(.64*s),c,x*s,y,z,1)
  }
  for(let j=-1;j<=1;j++)tab(mask,s*.081,-.079+j*.009,.134,.035,.004,.003,s*.64)
  for(const [x,r,d,c] of [[.114,.046,.043,rubber],[.138,.041,.023,shell],[.152,.026,.008,web]]){
   add(head,new T.CylinderGeometry(r,r,d,10).scale(1.44,1,1.107).rotateZ(Math.PI/2),c,s*x,-.021,-.025,1)
  }
  line(alloy,.004,[s*.119,.076,-.039],[s*.157,-.032,-.051])
  line(alloy,.004,[s*.123,.055,-.034],[s*.155,-.021,-.004])
  tab(0x282930,.131*s,.057,-.05,.02,.038,.076,-s*.326)
  for(let j=0;j<4;j++)tab(web,s*.14,.059,-.061+.011*j,.008,.018,.005,-s*.37)
 }
 line(dark,.004,[-.151,-.036,-.011],[-.099,-.108,.111])
 line(alloy,.003,[-.099,-.108,.111],[-.038,-.091,.158])
 tab(dark,-.03,-.091,.158,.037,.018,.021,-.416)
 tab(0x222327,0,.041,-.16,.113,.063,.019)
 tab(accent,0,.045,-.171,.075,.012,.009)
}
