import * as T from 'three'
export function generator(seed:number){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
export const textureCache=new Map<string,T.CanvasTexture>()
export function surface(name:string){
 if(textureCache.has(name))return textureCache.get(name)!
 const canvas=document.createElement('canvas'),n=512
 canvas.width=canvas.height=n
 const c=canvas.getContext('2d')!,r=generator(120)
 function rect(x:number,y:number,w:number,h:number,fill:string){c.fillStyle=fill;c.fillRect(x,y,w,h)}
 const gray=(v:number)=>'rgb('+[v,v*.991,v*.963].join(',')+')'
 rect(0,0,n,n,gray(241))
 if(name==='wood'||name==='parquet'){
  const parquet=name==='parquet'
  function plank(x:number,y:number,w:number,h:number){
   c.save();c.translate(x,y)
   if(w<h){c.translate(w,0);c.rotate(Math.PI/2);[w,h]=[h,w]}
   rect(0,0,w,h,'#402e24')
   rect(.6,.7,w-1.2,h-1.5,gray(186+r()*64))
   rect(.9,1,w-2,.88,'#ffffff68')
   for(let i=0;i<h*1.45;i++){
    const x=r()*w,y=1+r()*(h-2)
    rect(x,y,r()*(w-x),r()*1.2,r()>.35?'#51170019':'#fff5d82c')
   }
   c.restore()
  }
  for(let i=-18;i<22;i++)for(let j=-18;j<22;j++){
   if(parquet){const a=i*128+j*32,b=i*128-j*32;plank(a,b,128,32);plank(a+128,b,32,128)}
   else if(i>=0&&i<8&&j>-2&&j<3)plank(j*256+i%2*128,i*64,256,64)
  }
 }else if(['tile','checks'].includes(name)){
  for(let i=0;i<6;i++)for(let j=0;j<6;j++){
   const x=i*n/6,y=j*n/6
   rect(x,y,86,86,'#72665a')
   rect(x+.9,y+.9,84,84,gray(name==='checks'&&(i+j)%2?40+r()*14:207+r()*43))
   rect(x+1,y+1,83,1,'#ffffff77')
   if(name==='tile'){c.save();c.translate(x,y);c.rotate(.7854);rect(-5,-5,10,10,'#65483a');c.restore()}
  }
 }else if(name==='stripe'||name==='damask'){
  for(let i=0;i<8;i++){
   if(name==='stripe'){rect(i*64,0,32,n,'#9e732e3a');rect(i*64+1,0,2,n,'#fffaddb0')}
   for(let j=-1;j<=8;j++){
    c.save();c.translate(i*64+16,j*64+(i%2)*32)
    c.strokeStyle='#4c342a42';c.lineWidth=1.65
    c.beginPath();c.moveTo(0,-31);c.bezierCurveTo(34,-11,17,5,0,30);c.bezierCurveTo(-17,5,-34,-11,0,-31);c.stroke()
    for(let k=0;k<6;k++){
     c.rotate(1.047);c.fillStyle=name==='stripe'?'#a64d4da1':'#fffbe743';c.beginPath();c.ellipse(0,6,3.6,6,.3,0,6.29);c.fill()
    }
    c.restore()
   }
  }
 }else if(name==='roof'){
  for(let i=0;i<16;i++)for(let j=0;j<8;j++){
   const g=c.createLinearGradient(i*32,0,i*32+32,0)
   g.addColorStop(0,'#6e5547');g.addColorStop(.38,'#fff1dc');g.addColorStop(1,'#725647')
   c.fillStyle=g;c.fillRect(i*32,j*64,32,64);rect(i*32,j*64,32,3,'#351900a2')
  }
 }else if(name==='rug'||name==='runner'){
  rect(0,0,512,512,name==='rug'?'#972f20':'#233233')
  for(let i=0;i<9;i++){
   c.lineWidth=3;c.strokeStyle=i%2?'#cca262':'#231f15';c.strokeRect(5+i*5,5+i*5,502-i*10,502-i*10)
  }
  for(let x=60;x<460;x+=28)for(let y=60;y<460;y+=28){
   c.save();c.translate(x,y);c.rotate(.7854)
   rect(-9,-9,18,18,'#ffdf9a99');rect(-7,-7,14,14,'#422b21');rect(-3,-3,6,6,'#e8b76a');c.restore()
  }
 }else if(name==='cloth'||name==='iron'){
  for(let i=0;i<512;i+=3){rect(0,i,512,1,'#33333316');rect(i,0,1,512,'#69696918')}
 }else if(name==='seaGlass'){
  rect(0,0,n,n,'#c0f5e4')
  for(let i=0;i<1800;i++){
   const x=r()*512,y=r()*512,a=r()*6.28,o=1+r()**4*24
   c.save();c.translate(x,y);c.rotate(a)
   c.fillStyle=['#20364db5','#7aadb580','#f0f2ef95','#1489307a','#f1e9d3b9'][i%5]
   c.beginPath();c.moveTo(-o*.5,0);c.lineTo(o,o*.52);c.lineTo(o*.38,-o*.29);c.lineTo(o*.21,-o*.19);c.lineTo(0,-o*.51);c.fill()
   c.restore()
  }
  for(let j=0;j<500;j++)rect(r()*512,r()*512,2+r()**4*32,.7,'#d9e9e5ba')
 }else if(name==='anodized'){
  rect(0,0,n,n,'#dadada')
  for(let j=0;j<4200;j++){
   const x=r()*512,y=r()*512,z=2+r()**4*145
   rect(x,y,z,.2+r()*.8,j%2?'#11162215':'#fffbe81f')
   if(x+z>512)rect(x-512,y,z,.8,'#11162210')
  }
  for(let i=0;i<800;i++){
   c.save();c.translate(512*r(),512*r());c.rotate(.68*(r()-.5))
   const len=1+42*r()**6
   rect(0,0,len,.54,'#262a333d');rect(0,.66,len,.6,'#fff8ebab')
   c.restore()
  }
 }else if(name==='art'){
  const g=c.createLinearGradient(0,0,0,512)
  g.addColorStop(0,'#465668');g.addColorStop(.47,'#f5c181');g.addColorStop(1,'#233532')
  c.fillStyle=g;c.fillRect(0,0,n,n)
  for(let j=0;j<4;j++)for(let i=0;i<512;i++){
   const h=Math.sin(i*.022+j*3)*42+r()*30
   rect(i,228+h+j*52,1,340,['#856258','#553b30','#282924','#161c1e'][j])
  }
 }
 const data=c.getImageData(0,0,n,n)
 for(let i=0;i<data.data.length;i+=4){
  const a=(r()-.47)*(name==='cloth'?49:24)
  for(let k=0;k<3;k++)data.data[i+k]+=a
 }
 c.putImageData(data,0,0)
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
 textureCache.set(name,tex)
 return tex
}
