// Metres. X east, -Z north. All tape lengths are hypotheses, never surveyed dimensions.
export const H=3.25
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
for(const s of [-1,1]){
 const west=s<0,p=west?'W':'E',wall=west?0xb38b49:green,wallpaper=west?'plaster':'damask'
 deck(p+'salon',9.5*s,0,9,9.2,'parquet',west?0xd3955b:0xa06c48)
 deck(p+'kitchen',9.5*s,-7.3,9,5.4,west?'checks':'tile',cream)
 deck(p+'bed',9.5*s,7.3,9,5.4,'parquet',oak)
 deck(p+'study',2.5*s,7.3,5,5.4,'wood',0x734835)
 box(p+'ceiling',9.5*s,H+.11,0,9.1,.22,20,'plaster',0xf8ebd5,'ceiling')
 box(p+'study ceiling',2.5*s,H+.11,7.3,5,.22,5.4,'plaster',0xc4a987,'ceiling')
 partition(p+'outer','x',14*s,-4.6,4.6,wall,[[p+'picture window',.6,2.7,2.75,.66,'glass']],wallpaper)
 partition(p+'kitchen side','x',14*s,-10,-4.6,cream)
 partition(p+'bed end','x',14*s,4.6,10,wall,[],west?'damask':'stripe')
 partition(p+'court','x',5*s,-4.6,4.6,pink,[[p+'court doors',.92,2.63,2.68,0,'french'],[p+'light',-2.7,1.38,2.6,.9,'glass']])
 partition(p+'kitchen arch','z',-4.6,9.5*s-4.5,9.5*s+4.5,wall,[[p+'cook',west?-10.36:9.42,2.64,2.65,0,'arch']])
 partition(p+'pass','x',5*s,-10,-4.6,cream,[[p+'lane',west?-7.25:-7.02,2.12,2.63,0,'arch']])
 partition(p+'bedroom','z',4.6,9.5*s-4.5,9.5*s+4.5,west?0xc9a875:0xc7ba8c,[west?[p+'sleep',-10.34,2.30,2.32,0,'french']:[p+'sleep',10.5,1.63],[p+'hall',6.53*s,1.6],[p+'throw',8.45*s,.59,1.49,1.03,'vent']],west?'damask':'stripe')
 const study:Hole[]=[[p+'study door',6.14,1.52],[p+'study vent',8.9,.57,1.51,1.04,'vent']]
 if(!west)study.push(['east crawl',7.76,1.19,.84,0,'crawl'])
 partition(p+'study','x',5*s,4.6,10,0x967959,study,'damask',.32)
 partition(p+'office outside','z',10,2.5*s-2.5,2.5*s+2.5,pink,[[p+'studio exit',3.88*s,1.5]])
 partition(p+'bed outside','z',10,9.5*s-4.5,9.5*s+4.5,cream,[[p+'garden',8.38*s,2.48,2.7,0,'french'],[p+'bed light',12*s,1.42,2.55,1,'glass']])
 // Windows transmit light, but intact glass here is bulletproof.
 for(const v of portals.filter(v=>v.id.startsWith(p)&&v.style==='glass')){
  const a=v.axis==='x'
  box(v.id,a?v.at:v.c,(v.top+v.sill)/2,a?v.c:v.at,a?.045:v.width,v.top-v.sill,a?v.width:.045,'glass',0xcae9ff,'window')
 }
 deck(p+'court balcony',4.12*s,.6,1.85,3.8,'tile',cream,-.045)
 deck(p+'court edge',4.26*s,0,1.49,9.18,'tile',0xb87551,-.11)
 rail(p+'court railing',3.23*s,.6,3.8,true)
 deck(p+'balcony',8.6*s,11.15,10.8,2.3,'tile',0xe6c19c,-.045)
 rail(p+'balustrade',8.6*s,12.25,10.8)
 rail(p+'end',13.94*s,11.15,2.22,true)
 cover(p+'AC',4.78*s,10.55,.91,.88,.72,0xa7b1ac,'iron',-.045)
 // Fitted kitchen and a projecting return
 cover(p+'units',9.24*s,-9.53,6.93,.92,.81,west?cream:0x939786)
 cover(p+'fridge',13.15*s,-9.35,1.12,2.22,1.02,0xeee5c9,'iron')
 cover(p+'counter',7*s,-5.52,3.12,.99,.83,west?0xe4d3aa:0x91816b)
 cover(p+'base',13.48*s,-6.34,.79,.9,3,cream)
 // Bathroom nooks off the landing
 partition(p+'bath','z',-8.45,3*s-1.95,3*s+1.95,cream,[[p+'wash',3.2*s,1.34,2.34]])
 partition(p+'bath side','x',1.05*s,-10,-8.45,cream)
 cover(p+'basin',4.44*s,-9.34,.81,.86,1.03,0xeeebe2,'tile')
 cover(p+'WC',1.7*s,-9.55,.61,.46,.62,cream,'tile')
 cover(p+'mattress',12.29*s,7.24,2.78,.64,2.12,west?0xa49274:0xcdad76,'cloth')
 cover(p+'desk',5.64*s,9.23,.78,.76,1.21,oak)
 cover(p+'closet',13.25*s,5.14,1.22,2.43,.75)
 cover(p+'files',1.23*s,5.26,1.82,1.68,.7,0x544c44,'iron')
 cover(p+'worktop',2.28*s,8.15,2.23,.77,.9)
}
partition('north','z',-10,-14,14,cream)
partition('landing atrium','z',-4.6,-5,5,0x62988b)
partition('studio atrium','z',4.6,-5,5,pink)
partition('studios','x',0,4.6,10,0x554739,[['cross vent',7,.54,1.63,1.12,'vent']])
// The opening turn in V0 passes a second, perpendicular arch before the kitchen.
partition('dining','x',-7.41,-1.77,4.6,0xbf994b,[['salon arch',2.82,2.13,2.59,0,'arch']])
partition('dining return','z',-1.77,-14,-7.41,0xbf994b,[['dining arch',-10.65,2.64,2.6,0,'arch']])
partition('breach','x',8.02,.93,4.6,0xaaa174,[['breach',2.8,2.19,2.46,0,'broken']],'damask',.33)
deck('landing',0,-7.3,10,5.4,'tile',0xe1c89d)
box('landing lid',0,H+.11,-7.3,10,.22,5.4,'plaster',cream,'ceiling')
for(let i=0;i<6;i++)cover('step'+i,0,-8.32-i*.26,1.92,.155*(i+1),.26,0xa18e77,'tile')
cover('blocked stair',0,-9.35,1.79,1.56,.71,0x624631,'wood',.78)
cover('console',-3.45,-5.05,2.2,.91,.64)
for(const s of [-1,1])deck('roof'+s,0,3.81*s,7.12,1.5,'roof',0xc75e36,-.134,s*.21)
deck('scaffold',0,11.24,2.52,1.72,'wood',0xa18163,-.1)
cover('sofa',-13.23,2.21,1.19,.77,2.79,0xbba982,'cloth')
cover('chair',-13.12,-1,1.16,.77,1.17,0xad6643,'cloth')
cover('media',-7.91,-.1,.67,.83,2.46,0x422318)
cover('screen',-7.87,.35,.27,.49,.71,0x1e2423,'iron',.83)
cover('dinner',-12.94,-3.08,1.05,.78,1.93,0x7d553c)
cover('comms',12.9,-2.5,1.67,2.17,1.29,0x41443c,'iron')
cover('watch',10.48,-.33,2.44,.76,1,0x775043)
cover('hearth',12.63,4.13,2.05,1.19,.65,0x937d66,'tile')
cover('drawers',5.85,-2.45,.83,1.38,2.08,0x67685e,'iron')
export function room(x:number,z:number){
 const w=x<0,a=Math.abs(x)
 if(z>10)return 'South balcony'
 if(z>4.6)return a<5?w?'Office':'Dark room':w?'West bedroom':'East bedroom'
 if(z< -4.6)return a<5?(z< -8.45&&a>1?'Bath':'Landing'):w?'West kitchen':'East kitchen'
 return a<5?'Atrium':w?(z< -1.77?'Dining':x> -7.41?'West hall':'Living room'):(a<8&&z>.93?'Hall':'Surveillance')
}
export const cameras:[string,number,number,number,number,number][]=[
 ['Salon',-12.97,1.62,-.02,1.998,-.038],['West kitchen',-12,1.58,-6.52,1.44,0],['East kitchen',12,1.58,-7.2,-1.59,0],['Landing',-4.58,1.49,-7.57,1.66,-.06],['Atrium',-4.84,1.55,.32,1.59,-.16],['Surveillance',7.14,1.58,-3.6,2.24,-.14],['Breach',6.84,1.38,4.12,.63,-.08],['East bedroom',9.36,1.53,5.52,2.9,-.09],['Crawl',7.78,.58,8.38,-1.31,0],['Office',-4.23,1.43,5.44,2.51,-.2],['West bedroom',-6.4,1.48,6.41,-2.02,-.04],['Balcony',-8,1.58,11.28,1.54,-.14],['Dark room',1.42,1.47,6,2.37,-.07],['Bathroom',3.27,1.48,-8.03,.53,-.25],
 ['Dining',-10.73,1.6,-1.15,.078,-.03],['Reverse salon',-10.36,1.52,-5.34,3.19,-.05],
 ['Living to bed',-9.77,1.51,2.09,3.25,-.08],['Return from bed',-10.57,1.5,5.25,-.15,-.07],
 ['West counter low',-10.61,.524,-6.72,1.5,.042],['East crawl return',3.82,.52,7.76,1.57,0]]
