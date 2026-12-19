import {folio,kilim,nocturne} from './furnishings.ts'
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
  const thin=name==='stripe'
  for(let i=0;i<8;i++){
   const a=i*64
   rect(a,0,15,n,thin?'#70b8ad77':'#64503739')
   rect(a,0,2,n,'#47341f38');rect(a+13,0,2,n,'#fff3dd98')
   for(let j=-1;j<=5;j++){
    const b=j*128+(i%2)*64
    c.save();c.translate(a+39,b)
    c.strokeStyle='#68713abb';c.lineWidth=1.6
    c.beginPath();c.moveTo(-8,23);c.quadraticCurveTo(8,7,-2,-6);c.stroke()
    for(const side of [-1,1]){
     c.fillStyle='#557947bd'
     c.beginPath();c.ellipse(side*7,side*4+9,3.2,8,side*.91,0,6.29);c.fill()
    }
    for(let k=0;k<6;k++){
     c.rotate(1.047)
     c.fillStyle=thin?'#d74b709f':'#ff635a93';c.beginPath();c.ellipse(0,6,4,5,.3,0,6.29);c.fill()
     c.fillStyle='#fff1c298';c.beginPath();c.ellipse(0,7,1.3,1,.3,0,6.29);c.fill()
    }
    c.restore()
   }
  }
 }else if(name==='canopy'){
  rect(0,0,n,n,'#818666')
  for(let j=0;j<9500;j++){
   const x=r()*512,y=r()*512
   c.save();c.translate(x,y);c.rotate((r()-.5)*2.3)
   c.fillStyle=gray(101+r()*154);c.beginPath();c.ellipse(0,0,r()*5+2,r()*10+3,0,0,6.29);c.fill();c.restore()
  }
 }else if(name==='stucco'){
  rect(0,0,n,n,'#fff8f0')
  for(let j=0;j<650;j++){
   const x=r()*n,y=r()*n,s=r()**5*9+1
   for(let i=0;i<5;i++){
    rect(x+r()*s,y+r()*s,s*.4,r()*s*.4,'#4e302218')
   }
  }
  for(let j=0;j<18;j++){
   let x=r()*n,y=r()*n
   c.strokeStyle='#66483c30';c.lineWidth=.5
   c.beginPath();c.moveTo(x,y)
   for(let k=0;k<8;k++){x+=r()*6-2;y+=r()*6-1;c.lineTo(x,y)}
   c.stroke()
  }
 }else if(name==='cotto'){
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
   const x=i*128,y=j*128
   rect(x,y,128,128,'#e2d9c6')
   rect(x+1,y+1,126,126,'#70412a')
   rect(x+2,y+2,124,124,gray(207+r()*46))
   rect(x+2,y+2,124,1.8,'#fff7e9')
   for(let k=0;k<48;k++)rect(x+2+r()*119,y+2+r()*119,r()*5,r()*2,'#a8663543')
  }
 }else if(name==='louver'){
  rect(0,0,n,n,'#4c5153')
  for(let i=0;i<2;i++){
   const x=i*256
   rect(x+6,7,244,498,'#dee6dd')
   for(let j=0;j<24;j++){
    rect(x+19,19+20*j,218,19,'#494a32')
    rect(x+19,19+20*j,218,15,'#ece6d1')
    rect(x+19,19+20*j,218,4,'#fffef9')
   }
  }
 }else if(name==='roof'){
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
   const g=c.createLinearGradient(i*64,0,i*64+64,0)
   g.addColorStop(0,'#553d35');g.addColorStop(.31,gray(211+r()*44));g.addColorStop(.58,'#dccdc0');g.addColorStop(.86,'#806152');g.addColorStop(1,'#543827')
   c.fillStyle=g;c.fillRect(i*64,j*64,64,64);rect(i*64,j*64,64,4,'#351900a2');rect(i*64+10,j*64+4,28,2,'#ffd9b64e')
  }
 }else if(name==='rug'||name==='runner'){
  kilim(c,r,name==='runner')
 }else if(name==='still'){
  nocturne(c,r)
 }else if(name==='folio'){
  folio(c,r)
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
 }else if(name==='travertine'||name==='enamel'||name==='porcelain'){
  const stone=name==='travertine'
  rect(0,0,n,n,stone?'#efe6da':'#fffcf6')
  if(stone){
   for(let i=0;i<46;i++){
    const phase=r()*7
    for(let j=0;j<512;j++){
     const y=(13*i+4*Math.cos(phase+j*Math.PI/128)+11*Math.sin(j*Math.PI/256)+512+r()*2)%512
     rect(j,y,1,.3+Math.sin(phase)*.3,'#68351923')
    }
   }
   for(let i=0;i<19500;i++)rect(r()*512,r()*512,.8+r(),.8+r(),i%3?'#51281414':'#fee9c85f')
  }
 }else if(name==='travel'){
  // Block printed hills in ochre, parchment and midnight blue.
  rect(0,0,n,n,'#ce993f')
  for(let j=0;j<512;j++){
   const edge=94+.159*j+53*Math.sin(.008*j)
   rect(j,edge,1,n,'#f3db9b');rect(j,461-.41*j+26*Math.sin(.015*j),1,n,'#935629')
   rect(j,311+Math.abs(j-273)*.546-34*Math.cos(.013*j),1,n,'#20202f')
  }
  c.beginPath();c.arc(345,122,61,0,Math.PI*2);c.fillStyle='#fff2bd';c.fill()
  for(let j=0;j<1200;j++)rect(512*r(),512*r(),r()*13,1,'#48321519')
 }else if(name==='flowers'){
  rect(0,0,n,n,'#ead1a5');rect(7,6,498,390,'#644738')
  for(let j=0;j<170;j++){
   c.save();c.translate(239+390*(r()-.5),211+(r()-.5)*316);c.rotate(6*r())
   c.beginPath();c.ellipse(0,0,8+r()*22,43,0,0,Math.PI*2)
   c.fillStyle=['#79312b','#963b23','#b25b40','#777632','#d48b43','#4f4a1e'][j%6];c.fill();c.restore()
  }
  for(const y of [431,441,458,470])rect(82+r()*68,y,200+r()*105,6,'#945b2b')
 }else if(name==='subway'){
  for(let i=0;i<12;i++)for(let j=-1;j<=6;j++){
   const x=(j+.5*(i%2))*512/6,y=i*512/12
   rect(x,y,86,43,'#b29777')
   rect(x+.74,y+.62,84.24,41.32,gray(238+15*r()))
   rect(x+.94,y+.97,83.2,1,'#ffffeebe')
  }
 }else if(name==='bathmat'){
  rect(0,0,n,n,'#ad8036')
  for(let j=0;j<5;j++)rect(j*14,j*7,512-j*28,512-j*14,['#846340','#c59145','#f3dbac','#a06c36','#e9ce98'][j])
  for(let j=0;j<10000;j++)rect(512*r(),r()*512,.94,5.56,'#573d2b22')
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
  const a=(r()-.47)*(name==='cloth'?49:['enamel','porcelain'].includes(name)?9:24)
  for(let k=0;k<3;k++)data.data[i+k]+=a
 }
 c.putImageData(data,0,0)
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
 textureCache.set(name,tex)
 return tex
}

// Two-channel tangent slope, independent roughness and a spare channel. A
// separate linear texture avoids gamma decoding the physical parameters.
const reliefMaps=new Map<string,T.DataTexture>()
const roughness:Record<string,number>={
 plain:.73,lit:1,wood:.52,parquet:.433,roof:.79,cloth:.94,tile:.35,
 cotto:.251,checks:.282,travertine:.336,porcelain:.242,iron:.312,anodized:.35,
 enamel:.329,subway:.411,rug:.965,runner:.948,plaster:.834,mirror:.134,
 brass:.232,velvet:.89,glass:.16,wallpaper:.734
}
export const finish=(key:string)=>roughness[key]??.758
export function relief(name:string){
 let tex=reliefMaps.get(name)
 if(tex)return tex
 const source=textureCache.get(name)
 const image=source?.image as HTMLCanvasElement|undefined
 const size=image?.width??1
 const rgb=image?.getContext('2d')?.getImageData(0,0,size,size).data
 const slope=name==='checks'||name==='cotto'||name==='tile'||name==='subway'?.51:name==='parquet'?.368:name==='wood'?.292:name==='roof'?.77:name==='cloth'?.98:.164
 const q=size*size,data=new Uint8Array(q*4),rnd=generator(125604)
 const base=finish(name),paper=base>.7,grain=name==='parquet'||name==='wood'
 const height=(x:number,y:number)=>{
  if(!rgb)return 0
  const i=(((y+size)%size)*size+(x+size)%size)*4
  const h=(rgb[i]+rgb[i+1]+rgb[i+2])/765
  // Both colors of polished tile have the same height. Depress the joint.
  if(name==='checks'){
   const a=(x*6+3)%512,b=(y*6+3)%512
   return (.5+h*.012)*(Math.min(a,b,512-a,512-b)<5?.6:1)
  }
  return h
 }
 for(let y=0;y<size;y++){
  const streak=.035*Math.sin(y*.127)+.026*Math.sin(y*.391)
  for(let x=0;x<size;x++){
   const i=(y*size+x)*4
   data[i]=Math.round(127.5+122*slope*(height(x-1,y)-height(x+1,y)))
   data[i+1]=Math.round(127.5+122*slope*(height(x,y+1)-height(x,y-1)))
   const wav=grain?streak:.036*Math.sin(x*.035+y*.063)+.026*Math.cos(y*.105-x*.074)
   data[i+2]=Math.round(Math.max(.11,Math.min(1,base+wav+(rnd()-.5)*(paper?.18:.115)))*255)
   data[i+3]=255
  }
 }
 tex=new T.DataTexture(data,size,size)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.flipY=true
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
 tex.needsUpdate=true;reliefMaps.set(name,tex)
 return tex
}
