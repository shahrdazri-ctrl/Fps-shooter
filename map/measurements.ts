// Metres. X east, -Z north. All tape lengths are hypotheses, never surveyed dimensions.
export const H=3.55
export const BODY=1, SHOT=2, THROW=4, ALL=7
export type Block={id:string,x:number,y:number,z:number,w:number,h:number,d:number,mat:string,color:number,mask:number,kind:string,slope:number}
export type Portal={id:string,axis:'x'|'z',at:number,c:number,width:number,top:number,sill:number,style:string}
export const blocks:Block[]=[],portals:Portal[]=[]
function box(id:string,x:number,y:number,z:number,w:number,h:number,d:number,mat:string,color:number,kind='wall',mask=ALL,slope=0){
 blocks.push({id,x,y,z,w,h,d,mat,color,mask,kind,slope})
}
type Hole=[id:string,c:number,width:number,top?:number,sill?:number,style?:string]
// A partition is split at actual jambs and sills. The opening is negative space in every layer.
function partition(name:string,axis:'x'|'z',at:number,l:number,r:number,color:number,holes:Hole[]=[],mat='plaster',thick=.2) {
 function slab(a:number,b:number,lo:number,hi:number) {
  if(b-a<.001||hi-lo<.001)return
  const X=axis==='x',m=(a+b)/2
  box(name+'-'+blocks.length,X?at:m,(lo+hi)/2,X?m:at,X?thick:b-a,hi-lo,X?b-a:thick,mat,color)
 }
 for(const [id,c,width,top=2.49,sill=0,style='door'] of holes.sort((a,b)=>a[1]-b[1])){
  const a=c-width/2,b=c+width/2
  slab(l,a,0,H);slab(a,b,0,sill);slab(a,b,top,H)
  portals.push({id,axis,at,c,width,top,sill,style})
  l=b
 }
 slab(l,r,0,H)
}
function deck(id:string,x:number,z:number,w:number,d:number,mat:string,color:number,y=0,slope=0){
 box(id,x,y-.115,z,w,.23,d,mat,color,'floor',ALL,slope)
}
function cover(id:string,x:number,z:number,w:number,h:number,d:number,color=0x68432d,mat='wood',y=0){
 box(id,x,y+h/2,z,w,h,d,mat,color,'cover')
}
function rail(id:string,x:number,z:number,len:number,alongZ=false){
 box(id,x,.5,z,alongZ?.08:len,1,alongZ?len:.08,'iron',0x302a29,'rail',BODY|THROW)
 for(let j=0;j<=len/.18;j++){
  const t=j*.18-len/2
  box(id+j,x+(alongZ?0:t),.49,z+(alongZ?t:0),.026,.96,.026,'iron',0x302a29,'bar',SHOT)
 }
 box(id+'top',x,1,z,alongZ?.065:len,.07,alongZ?len:.065,'iron',0x392e25,'bar',SHOT)
}
const cream=0xe9d9ba,pink=0xe3a68b,oak=0xb97947,green=0x919779
// The west flat has a return off the dining room. The two sets of
// south-facing French doors do not open into each other (V0 61–63, V1 38–41).
const honey=0xb18a44,blush=0xd6ae8c,blue=0x9caca1
export const salon=[-21.26,1.62,4.36,2.0785,-.00175] as const
deck('Wsalon',-14,0,18,9.2,'parquet',0xd59650)
deck('Wgallery',-15.25,7.3,15.5,5.4,'parquet',0xd59650)
deck('Wbed',-5.4,7.3,4.2,5.4,'parquet',oak)
deck('Wstudy',-1.65,7.3,3.3,5.4,'wood',0x734835)
deck('Wkitchen',-18.5,-7.3,9,5.4,'checks',cream)
deck('Wfoyer',-9.5,-7.3,9,5.4,'parquet',0xad7044)
box('Wceiling',-14,H+.11,0,18,.22,20,'plaster',0xf8ebd5,'ceiling')
box('Wstudy ceiling',-2.5,H+.11,7.3,5,.22,5.4,'plaster',0xe3ccaa,'ceiling')
partition('Wside','x',-23,-10,10,honey,[['Wpicture window',-.6,2.64,2.81,.76,'glass'],['Wshade',4.65,1.34,2.86,.76,'glass'],['Wshade2',7.35,1.34,2.86,.76,'glass']])
partition('Wkitchen arch','z',-4.6,-23,-14,honey,[['Wcook',-19.6,2.64,2.85,0,'arch']])
partition('Wservice','x',-14,-10,-4.6,0x8c9c7d,[['service',-7.2,3.56,2.95,0,'arch']])
partition('Wentry','z',-4.6,-14,-5,green,[['foyer',-12.35,2.35,2.82,0,'arch'],['Wthrow',-7.85,.59,1.49,1.03,'vent']])
partition('Wpass','x',-5,-10,-4.6,green,[['Wlane',-7.13,1.58,2.54]])
partition('dining return','z',2.41,-23,-16.4,honey,[['dining arch',-19.59,2.81,2.99,0,'arch']])
partition('dining','x',-16.4,-4.6,2.41,honey,[['foyer arch',-.68,2.68,2.99,0,'arch']])
partition('TV wall','x',-16.4,2.41,10,honey,[['salon arch',7.5,2.64,3.06,0,'arch']])
partition('Woffice','x',-10.65,-4.6,4.6,0xe2cea7,[['Woffice',1.52,1.57,2.45],['Woffice vent',-3.89,.59,1.49,1.03,'vent']])
partition('Wgallery','z',4.6,-16.4,-9.1,blush,[['gallery',-14.83,2.06,2.67]])
partition('Wbedroom','x',-9.1,4.6,10,blush,[['Wsleep',7.5,1.38,2.4]])
partition('Whall','z',4.6,-9.1,-5,blue,[['Whall',-7.99,1.42,2.39]])
partition('Wstudy','x',-3.3,4.6,10,0xcc9377,[['Wstudy door',8.86,1.34],['Wstudy vent',5.17,.57,1.51,1.04,'vent']],'damask',.32)
partition('Woutside','z',10,-23,0,cream,[['Wterrace',-19.62,2.44,2.68,0,'french'],['window one',-15.01,1.45,2.68,.81,'shutter'],['window two',-10.54,1.45,2.68,.81,'shutter'],['Wgarden',-5.85,2.55,2.68,0,'french']])
deck('Wterrace',-19.7,11.15,6.6,2.3,'tile',0xe6b899,-.045)
rail('Wterrace rail',-19.7,12.25,6.6)
rail('Wterrace return',-16.44,11.15,2.22,true)
rail('Wterrace end',-22.94,11.15,2.22,true)
deck('Wbalcony',-6.15,11.15,5.9,2.3,'tile',0xe6b395,-.045)
rail('Wbalustrade',-6.15,12.25,5.9)
rail('Wend',-9.04,11.15,2.22,true)
cover('WAC',-8.44,10.55,.91,.88,.72,0xa7b1ac,'iron',-.045)
cover('sofa',-22.26,6.34,1.19,.77,2.79,0xbba982,'cloth')
cover('chair',-21.95,3.324,1.16,.77,1.17,0xad8463,'cloth')
cover('piano',-21.97,9.52,1.755,1.376,.638,0x26201d)
cover('media',-16.84,4.09,.67,1.02,2.4,0x482318)
cover('screen',-16.93,4.56,.32,.49,.7,0x1e2423,'iron',1.045)
cover('books',-17.62,9.56,1.21,2.53,.6)
cover('clock',-16.91,8.99,.49,2.59,.52)
cover('dinner',-21.78,-1.53,1.05,.78,1.93,0x7d553c)
cover('porcelain',-17.478,-4.18,1.64,2.36,.63,0x532e18)
cover('armoire',-17.58,1.91,1.69,2.54,.72)
cover('console table',-11.11,-.69,.62,.84,1.46)
cover('coats',-11.68,5.09,2.67,2.57,.72,cream)
cover('gallery table',-9.68,9.16,.68,.81,.97)
cover('radiator',-12.75,9.68,1.61,.81,.29,cream,'iron')
cover('Wmattress',-4.95,6.55,2.78,.64,1.87,0xa49274,'cloth')
cover('Wcloset',-6.38,5.13,1.12,2.43,.76)
cover('Wnightstand',-3.94,7.81,.7,.72,.58)
cover('Wchest',-8.47,9.49,.83,1.12,.74)
cover('Woffice desk',-8.82,-1.74,2.5,.76,1.12)
cover('Woffice files',-5.81,-2.45,.83,1.38,2.08,0x67685e,'iron')
cover('Wworktop',-1.46,6.18,2.24,.77,.97)
cover('Wfiles',-.56,8.96,.73,1.68,1.72,0x544c44,'iron')
cover('Wentry shelf',-9.016,-9.68,1.31,2.45,.41,cream)
cover('Wentry bench',-6.76,-5.06,2.05,.53,.62)
cover('Wentry leaf',-5.17,-8.67,.086,2.49,1.44,cream)
// East flat and dark room
deck('Esalon',9.5,0,9,9.2,'parquet',0xa06c48)
deck('Ekitchen',9.5,-7.3,9,5.4,'tile',cream)
deck('Ebed',9.5,7.3,9,5.4,'parquet',oak)
deck('Estudy',2.5,7.3,5,5.4,'wood',0x734835)
box('Eceiling',9.5,H+.11,0,9,.22,20,'plaster',0xf8ebd5,'ceiling')
box('Estudy ceiling',2.5,H+.11,7.3,5,.22,5.4,'plaster',0xc4a987,'ceiling')
partition('Eouter','x',14,-4.6,4.6,green,[['Epicture window',.6,2.7,2.75,.66,'glass']],'damask')
partition('Ekitchen side','x',14,-10,-4.6,cream)
partition('Ebed end','x',14,4.6,10,green,[],'stripe')
partition('Ekitchen arch','z',-4.6,5,14,green,[['Ecook',9.42,2.64,2.65,0,'arch']])
partition('Epass','x',5,-10,-4.6,cream,[['Elane',-7.02,2.12,2.63,0,'arch']])
partition('Ebedroom','z',4.6,5,14,0xc7ba8c,[['Esleep',10.5,1.63],['Ehall',6.53,1.6],['Ethrow',8.45,.59,1.49,1.03,'vent']],'stripe')
partition('Estudy','x',5,4.6,10,0x967959,[['Estudy door',6.14,1.52],['Estudy vent',8.9,.57,1.51,1.04,'vent'],['east crawl',7.76,1.19,.84,0,'crawl']],'damask',.32)
partition('Eoffice outside','z',10,0,5,pink,[['Estudio exit',3.88,1.5]])
partition('Ebed outside','z',10,5,14,cream,[['Egarden',8.38,2.48,2.7,0,'french'],['Ebed light',12,1.42,2.55,1,'glass']])
deck('Ebalcony',8.6,11.15,10.8,2.3,'tile',0xe6c19c,-.045)
rail('Ebalustrade',8.6,12.25,10.8)
rail('Eend',13.94,11.15,2.22,true)
cover('EAC',4.78,10.55,.91,.88,.72,0xa7b1ac,'iron',-.045)
cover('Emattress',12.29,7.24,2.78,.64,2.12,0xcdad76,'cloth')
cover('Edesk',5.64,9.23,.78,.76,1.21,oak)
cover('Ecloset',13.25,5.14,1.22,2.43,.75)
cover('Efiles',1.23,5.26,1.82,1.68,.7,0x544c44,'iron')
cover('Eworktop',2.28,8.15,2.23,.77,.9)
for(const s of [-1,1]){
 const west=s<0,p=west?'W':'E',dx=west?-9:0
 partition(p+'court','x',5*s,-4.6,4.6,pink,[[p+'court doors',.92,2.63,2.68,0,'french'],[p+'light',-2.7,1.38,2.6,.9,'glass']])
 deck(p+'court balcony',4.12*s,.6,1.85,3.8,'tile',cream,-.045)
 deck(p+'court edge',4.26*s,0,1.49,9.18,'tile',0xb87551,-.11)
 rail(p+'court railing',3.23*s,.6,3.8,true)
 cover(p+'units',dx+9.24*s,-9.53,6.93,.92,.81,west?cream:0x939786)
 cover(p+'fridge',dx+13.15*s,-9.35,1.12,2.22,1.02,0xeee5c9,'iron')
 cover(p+'counter',dx+7*s,-5.52,3.12,.99,.83,west?0xe4d3aa:0x91816b)
 cover(p+'base',dx+13.48*s,-6.34,.79,.9,3,cream)
 if(west)continue
 partition(p+'bath','z',-8.45,3*s-1.95,3*s+1.95,cream,[[p+'wash',3.2*s,1.34,2.34]])
 partition(p+'bath side','x',1.05*s,-10,-8.45,cream)
 cover(p+'basin',4.44*s,-9.34,.81,.86,1.03,0xeeebe2,'tile')
 cover(p+'WC',1.7*s,-9.55,.61,.46,.62,cream,'tile')
}
partition('north','z',-10,-23,-14,cream)
partition('entry north','z',-10,-14,-5,0x5a7959,[['Wwash',-12.35,1.473,2.49]])
partition('north landing','z',-10,-5,14,cream)
deck('Wbath',-12.35,-11.38,3.3,2.76,'tile',0xacb1a6)
box('Wbath lid',-12.35,H+.11,-11.38,3.3,.22,2.76,'plaster',cream,'ceiling')
partition('Wbath left','x',-14,-12.76,-10,cream,[],'tile')
partition('Wbath right','x',-10.7,-12.76,-10,cream,[],'tile')
partition('Wbath end','z',-12.76,-14,-10.7,cream,[['Wbasin light',-12.35,1.24,2.7,1.21,'glass']],'tile')
cover('Wbasin',-12.35,-12.277,1.193,.88,.74,0xb99169)
cover('WWC',-13.463,-11.24,.724,.48,.665,cream,'tile')
cover('landing bench',-3.236,-9.38,2.969,1.07,.954,0x806046,'cloth')
partition('landing atrium','z',-4.6,-5,5,0x62988b)
partition('studio atrium','z',4.6,-5,5,pink)
partition('studios','x',0,4.6,10,0x554739,[['cross vent',7,.54,1.63,1.12,'vent']])
partition('breach','x',8.02,.93,4.6,0xaaa174,[['breach',2.8,2.19,2.46,0,'broken']],'damask',.33)
deck('landing',0,-7.3,10,5.4,'tile',0xe1c89d)
box('landing lid',0,H+.11,-7.3,10,.22,5.4,'plaster',cream,'ceiling')
for(let i=0;i<6;i++)cover('step'+i,0,-8.32-i*.26,1.92,.155*(i+1),.26,0xa18e77,'tile')
cover('blocked stair',0,-9.35,1.79,1.56,.71,0x624631,'wood',.78)
cover('console',-3.45,-5.05,2.2,.91,.64)
for(const s of [-1,1])deck('roof'+s,0,3.81*s,7.12,1.5,'roof',0xc75e36,-.134,s*.21)
deck('scaffold',0,11.24,2.52,1.72,'wood',0xa18163,-.1)
cover('comms',12.9,-2.5,1.67,2.17,1.29,0x41443c,'iron')
cover('watch',10.48,-.33,2.44,.76,1,0x775043)
cover('hearth',12.63,4.13,2.05,1.19,.65,0x937d66,'tile')
cover('drawers',5.85,-2.45,.83,1.38,2.08,0x67685e,'iron')
for(const v of portals.filter(v=>v.style==='glass'||v.style==='shutter')){
 const a=v.axis==='x'
 box(v.id,a?v.at:v.c,(v.top+v.sill)/2,a?v.c:v.at,a?.045:v.width,v.top-v.sill,a?v.width:.045,v.style==='glass'?'glass':'wood',v.style==='glass'?0xcae9ff:0x282327,v.style==='glass'?'window':'shutter')
}
// In the reverse run the bath aligns with the green entry and the checkered
// floor on its left. The stairwell itself is farther east, beyond the leaf.
// Open paired leaves. Models use these exact hinge and direction coordinates.
// Short rectangular body proxies preserve passage down the central clear lane.
export const casements=portals.filter(p=>p.style==='french').flatMap(p=>[-1,1].map(sign=>{
 const across=p.c+sign*p.width/2
 const reach=p.width*.486,angle=.315,run=-sign*Math.sin(angle)
 const x=p.axis==='x'?p.at:across,z=p.axis==='x'?across:p.at
 const dx=p.axis==='x'?Math.sign(p.at)*Math.cos(angle):run
 const dz=p.axis==='x'?run:-Math.cos(angle)
 for(let j=0;j<5;j++){
  const r=reach*(j+.5)/5
  box(p.id+' leaf '+sign+' '+j,x+r*dx,p.top/2,z+r*dz,.064+Math.abs(dx)*reach/5,p.top,.064+Math.abs(dz)*reach/5,'wood',cream,'leaf',BODY|THROW)
 }
 return {x,z,dx,dz,reach,top:p.top}
}))
export function room(x:number,z:number){
 const w=x<0,a=Math.abs(x)
 if(z>10)return x< -16?'Terrace':'South balcony'
 if(z>4.6)return x< -16.4?'Living room':x< -9.1?'Gallery':x< -3.3?'West bedroom':w?'Archives':a<5?'Dark room':'East bedroom'
 if(z< -10)return 'Bath'
 if(z< -4.6)return a<5?(z< -8.45&&x>1?'Bath':'Landing'):w?(x< -14?'West kitchen':'Entry'):'East kitchen'
 return a<5?'Atrium':w?(x< -16.4?(z<2.41?'Dining':'Living room'):x< -10.65?'West hall':'Office'):(a<8&&z>.93?'Hall':'Surveillance')
}
export const cameras:[string,number,number,number,number,number][]=[
 ['Salon',...salon],['West kitchen',-21,1.58,-6.52,1.44,0],['East kitchen',12,1.58,-7.2,-1.59,0],['Landing',-4.58,1.49,-7.57,1.66,-.06],['Atrium',-4.84,1.55,.32,1.59,-.16],['Surveillance',7.14,1.58,-3.6,2.24,-.14],['Breach',6.84,1.38,4.12,.63,-.08],['East bedroom',9.36,1.53,5.52,2.9,-.09],['Crawl',7.78,.58,8.38,-1.31,0],['Office',-6.23,1.43,3.44,-.51,-.2],['West bedroom',-8.67,1.62,7.46,1.88,-.04],['Balcony',-8,1.58,11.28,1.54,-.14],['Dark room',1.42,1.47,6,2.37,-.07],['Bathroom',3.27,1.48,-8.03,.53,-.25],
 ['Dining',-19.76,1.6,3.45,.078,-.03],['Reverse salon',-19.6,1.52,-5.34,3.19,-.05],
 ['Living to bed',-16.93,1.55,7.5,1.57,-.08],['Return from bed',-8.28,1.5,7.58,-1.57,-.07],
 ['West counter low',-19.61,.524,-6.72,1.5,.042],['East crawl return',3.82,.52,7.76,1.57,0],
 ['Gallery',-13.69,1.57,7.47,1.559,-.07],['Terrace',-20.2,1.58,11.53,1.76,-.03],
 ['Foyer',-19.38,1.58,-.61,1.57,-.09],['Entry',-12.59,1.55,-6.99,1.51,-.1],
 ['Archives',-2.75,1.6,9.57,.53,-.26],['Salon reverse',-17.54,1.61,7.23,-.95,-.102],
 ['West bath',-12.66,1.574,-9.61,.072,-.16],['Foyer to bath',-12.95,1.585,-4.91,.558,.002],
 ['Office reverse',-5.72,1.594,.7,-1.84,-.046],['Living to dining',-20.02,1.6,7.89,.046,-.079]]
