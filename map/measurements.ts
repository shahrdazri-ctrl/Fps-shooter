// Metres. X east, -Z north. All tape lengths are hypotheses, never surveyed dimensions.
export const H=3.55
export const BODY=1, SHOT=2, THROW=4, CAMERA=8, INTERACT=16, VISIBLE=32, COSMETIC=64
export const DETAIL=SHOT|VISIBLE|COSMETIC
const GUARD=BODY|THROW|CAMERA|INTERACT
export const ALL=GUARD|DETAIL
export type Block={id:string,x:number,y:number,z:number,w:number,h:number,d:number,mat:string,color:number,mask:number,kind:string,slope:number,axis?:{x:number,z:number}}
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
 box(id,x,.5,z,alongZ?.08:len,1,alongZ?len:.08,'iron',0x302a29,'rail',GUARD)
 for(let j=0;j<=len/.18;j++){
  const t=j*.18-len/2
  box(id+j,x+(alongZ?0:t),.49,z+(alongZ?t:0),.026,.96,.026,'iron',0x302a29,'bar',DETAIL)
 }
 box(id+'top',x,1,z,alongZ?.065:len,.07,alongZ?len:.065,'iron',0x392e25,'bar',DETAIL)
}
const cream=0xe9d9ba,pink=0xe3a68b,oak=0xb97947,green=0x919779
// The west flat has a return off the dining room. The two sets of
// south-facing French doors do not open into each other (V0 61–63, V1 38–41).
const honey=0xb18a44,blush=0xd6ae8c,blue=0x9caca1
export const salon=[-21.26,1.62,4.36,2.0785,-.00175] as const
deck('Wsalon',-14,0,18,9.2,'parquet',0xeb9d41)
deck('Wgallery',-15.25,7.3,15.5,5.4,'parquet',0xf9ae33)
deck('Wbed',-5.4,7.3,4.2,5.4,'parquet',oak)
// V0 66–75. Keep the circulation edge fixed and grow toward the wall.
// Wbath left continues beyond the service partition on the same X plane.
export const worktop={tip:-7.56,length:2.306,depth:.76,center:-14.2,height:.99}
export const galleyShift=worktop.tip-worktop.length+9.055
deck('Wkitchen',-18.5,-7.3+galleyShift/2,9,5.4-galleyShift,'checks',cream)
deck('Wfoyer',-9.5,-7.3,9,5.4,'parquet',0xe8a15c)
// The passage in V4 1857–1862 has a much darker soffit than either end.
box('Wceiling',-19.7,H+.11,0,6.6,.22,20,'plaster',0xbfa97f,'ceiling')
box('Hall ceiling',-13.525,H+.11,0,5.75,.22,9.2,'plaster',0x493840,'ceiling')
box('Gallery ceiling',-13.525,H+.11,7.3,5.75,.22,5.4,'plaster',0xa29082,'ceiling')
box('Study ceiling',-7.825,H+.11,2.7,5.65,.22,14.6,'plaster',0xa09582,'ceiling')
box('Entry ceiling',-10.7,H+.11,-7.3,11.4,.22,5.4,'plaster',0x846749,'ceiling')
box('Wbed ceiling',-4.15,H+.11,7.3,1.7,.22,5.4,'plaster',0xe3ccaa,'ceiling')
box('Galley lid',-18.5,H+.11,-10+galleyShift/2,9,.22,-galleyShift,'plaster',0xc7b79b,'ceiling')
partition('Wside','x',-23,-10+galleyShift,10,honey,[['Wpicture window',-.6,2.64,2.81,.76,'glass'],['Wshade',4.65,1.34,2.86,.76,'glass'],['Wshade2',7.35,1.34,2.86,.76,'glass']])
partition('Wkitchen arch','z',-4.6,-23,-14,honey,[['Wcook',-19.54,3.56,3.13,0,'arch']])
partition('Wservice','x',-14,-10,-4.6,0xe3ddcf,[['service',-7.16,3.7,3.125,0,'arch']])
partition('Wentry','z',-4.6,-14,-5,green,[['foyer',-12.35,2.35,2.82,0,'arch'],['Wthrow',-7.85,.59,1.49,1.03,'vent']])
partition('Wpass','x',-5,-10,-4.6,0x80a453,[['Wlane',-7.13,1.58,2.54]])
partition('dining return','z',2.41,-23,-16.4,honey,[['dining arch',-19.59,2.81,2.99,0,'arch']])
partition('dining','x',-16.4,-4.6,2.41,honey,[['foyer arch',-.68,2.68,2.99,0,'arch']])
partition('TV wall','x',-16.4,2.41,10,0x94752e,[['salon arch',7.5,2.64,3.06,0,'arch']])
partition('Woffice','x',-10.65,-4.6,4.6,0xe2cea7,[['Woffice',1.52,1.57,2.45],['Woffice vent',-3.89,.59,1.49,1.03,'vent']])
partition('Wgallery','z',4.6,-16.4,-9.1,0xb98e6d,[['gallery',-14.57,2.58,2.67]])
partition('Wbedroom','x',-9.1,4.6,10,blush,[['Wsleep',7.5,1.38,2.4]])
partition('Whall','z',4.6,-9.1,-5,blue,[['Whall',-7.99,1.42,2.39]])
partition('Woutside','z',10,-23,-3.3,cream,[['Wterrace',-19.62,2.44,2.68,0,'french'],['window one',-13.314,1.739,2.68,.81,'shutter'],['Wgarden',-5.85,2.55,2.68,0,'french']])
deck('Wterrace',-19.7,11.15,6.6,2.3,'cotto',0xbc5f41,-.045)
rail('Wterrace rail',-19.7,12.25,6.6)
rail('Wterrace return',-16.44,11.15,2.22,true)
rail('Wterrace end',-22.94,11.15,2.22,true)
deck('Wbalcony',-1.15,11.15,15.9,2.3,'cotto',0xbc5f41,-.045)
rail('Wbalustrade',-1.15,12.25,15.9)
rail('Wend',-9.04,11.15,2.22,true)
cover('WAC',-8.44,10.55,.91,.88,.72,0xa7b1ac,'iron',-.045)
cover('sofa',-22.26,6.34,1.19,.588,2.79,0xd1b289,'cloth')
cover('sofa back',-22.726,6.34,.264,.589,2.79,0xc5aa80,'cloth',.588)
for(const s of [-1,1])cover('sofa arm '+s,-22.26,6.34+s*1.307,1.19,.333,.176,0xb2986c,'cloth',.588)
cover('chair',-21.95,3.324,1.16,.605,1.17,0xcbac7e,'cloth')
cover('chair back',-21.95,2.846,1.16,.632,.214,0xb79467,'cloth',.605)
for(const s of [-1,1])cover('chair arm '+s,-21.95+s*.489,3.324,.181,.281,1.17,0xc9a873,'cloth',.605)
cover('piano',-21.97,9.52,1.755,1.376,.638,0x26201d)
cover('media',-16.84,4.09,.67,1.02,2.4,0x451922)
cover('screen',-16.93,4.56,.32,.49,.7,0x1e2423,'iron',1.045)
cover('books',-17.62,9.56,1.21,2.53,.6)
cover('clock',-16.91,8.99,.49,2.59,.52)
export const supper={x:-21.78,z:-1.53,w:1.14,d:2.062,leg:.425,end:.89}
cover('dinner',supper.x,supper.z,supper.w,.141,supper.d,0x7d553c,'wood',.68)
for(const a of [-1,1])for(const b of [-1,1]){
 const id='dining '+a+' '+b
 cover(id+' post',supper.x+a*supper.leg,supper.z+b*supper.end,.091,.68,.091,0x663a29)
 cover(id+' seat',supper.x+a*.705,supper.z+b*.486,.387,.087,.439,0x865935,'wood',.404)
 cover(id+' back',supper.x+a*.866,supper.z+b*.486,.065,.62,.439,0x76442c,'wood',.491)
}
cover('porcelain',-17.149,-4.18,1.047,2.36,.63,0x532e18)
cover('armoire',-17.58,1.91,1.69,2.54,.72)
cover('console table',-11.11,-.69,.62,.84,1.46)
cover('coats',-11.68,5.09,2.67,2.57,.72,0xffedcd,'enamel')
cover('gallery table',-9.68,9.16,.68,.81,.97)
cover('radiator',-12.75,9.68,1.61,.81,.29,cream,'iron')
cover('Wmattress',-4.95,6.55,2.78,.64,1.87,0xa49274,'cloth')
cover('Wcloset',-6.38,5.13,1.12,2.43,.76)
cover('Wnightstand',-3.94,7.81,.7,.72,.58)
cover('Woffice desk',-8.82,-1.74,2.5,.76,1.12)
cover('Woffice files',-5.81,-2.45,.83,1.38,2.08,0x67685e,'iron')
cover('Wentry shelf',-9.395,-9.702,1.167,1.961,.375,cream,'enamel')
cover('Wentry bench',-6.76,-5.06,2.05,.53,.62)
cover('Wentry leaf',-5.17,-8.67,.086,2.49,1.44,cream)
// V1 188–200 s. The striped room shares the bedroom terrace.
// Its portal turns north under an enclosed service duct.
export const CROSS=10
// A second, higher crossing is visible from the bedroom in V2 2686–2910.
// Stand on the turquoise guards and jump along the wall to the planks.
// V2 2772 and 2877–80. Estimate relative to 1.095 m planter rail.
export const WEST_STAGE=-12.75,WEST_DECK=.805
export const westLips=[-16.4,-9.1]
for(const x of westLips)cover('Planter '+x,x,11.093,.64,.519,1.736,0x369c92,'iron',.531)
deck('West scaffold',WEST_STAGE,10.958,3.34,1.57,'wood',0x9d8467,WEST_DECK)
const rose=0xcdac94,paper=0xe0c7a2
deck('Esalon',14,0,18,9.2,'parquet',0xa06c48)
deck('Ekitchen',18.5,-7.3,9,5.4,'tile',cream)
deck('Efoyer',9.5,-7.3,9,5.4,'parquet',0x9d6d46)
deck('Ebed',.675,7.3,7.95,5.4,'parquet',oak)
deck('Ehall',13.825,7.3,18.35,5.4,'wood',0x845637)
box('Eceiling',10.7,H+.11,0,11.4,.22,20,'plaster',0x978573,'ceiling')
box('Ewatch ceiling',19.7,H+.11,2.7,6.6,.22,14.6,'plaster',0xcbac8d,'ceiling')
box('Ekitchen ceiling',19.7,H+.11,-7.3,6.6,.22,5.4,'plaster',0xe6d6bf,'ceiling')
box('Ebed ceiling',.85,H+.11,7.3,8.3,.22,5.4,'plaster',0xd7bfa0,'ceiling')
partition('Eouter','x',23,-4.6,10,green,[['Epicture window',-.66,2.38,2.84,.64,'glass'],['Eshade',3.91,1.59,2.83,.59,'glass'],['Eshade2',6.46,1.82,2.83,.59,'glass']],'damask')
partition('Ekitchen side','x',23,-10,-4.6,cream)
partition('Ekitchen arch','z',-4.6,14,23,green,[['Ecook',19.842,3.384,2.75,0,'arch']],'damask')
partition('Eservice','x',14,-10,-4.6,green,[['Eservice',-7.22,3.49,2.95,0,'arch']])
partition('Eentry','z',-4.6,5,14,0x937266,[['entry east',12.3,2.08,2.59]])
partition('Epass','x',5,-10,-4.6,cream,[['Elane',-7.02,2.12,2.63,0,'arch']])
partition('bed party wall','x',-3.3,4.6,10,paper,[['bed vent',5.14,.55,1.51,1.04,'vent']],'stripe',.32)
partition('bed atrium','z',4.6,-5,4.65,paper,[],'stripe')
partition('Ebedroom','x',4.65,4.6,10,paper,[['Esleep',8.8,1.41,2.44],['east crawl',6.22,1.34,1.19,0,'crawl']],'stripe')
partition('Ebed outside','z',10,-3.3,4.65,paper,[['Egarden',1.933,2.53,2.7,0,'french']],'stripe')
partition('Ehall outside','z',10,4.65,16.4,pink,[['hall blind',7.52,1.41,2.55,1,'shutter'],['hall blind 2',12.9,1.41,2.55,1,'shutter']])
partition('Esalon outside','z',10,16.4,23,green,[['watch balcony',19.67,2.48,2.7,0,'french']],'damask')
partition('darkroom north','z',-1.43,5,10.65,rose,[['Ethrow',8.45,.71,2.99,2.49,'vent']],'stripe')
partition('darkroom east','x',10.65,-1.43,4.6,rose,[['Estudy door',2.59,1.83,2.53]],'stripe')
partition('darkroom south','z',4.6,7.37,10.65,rose,[['Ehall',9.14,1.72,2.45]],'stripe')
partition('darkroom crawl','z',4.6,4.65,7.37,rose,[['dark crawl',6.6,1.34,1.19,0,'crawl']],'stripe')
partition('duct return','x',7.37,4.6,6.99,cream)
partition('duct back','z',6.99,4.65,7.37,cream)
box('duct inside corner',5.29,H/2,5.125,1.28,H,.85,'plaster',0x90877c)
box('duct drop',6.01,(H+1.19)/2,5.795,2.52,H-1.19,2.19,'plaster',0x817970,'ceiling')
partition('breach','x',16.4,-4.6,10,green,[['equipment',-2.52,1.58,2.53],['breach',2.8,2.19,2.46,0,'broken'],['hearth door',8.58,2.24,2.53]],'damask',.33)
partition('hall return','z',7.05,7.37,16.4,0xaf816b,[['Ehall return',9.14,2.13,2.59]])
deck('Ebalcony',18.1,11.15,9.8,2.3,'cotto',0xbc5f41,-.045)
rail('Ebalustrade',18.1,12.25,9.8)
rail('Eend',22.94,11.15,2.22,true)
cover('EAC',15.91,10.55,.91,.88,.72,0xa7b1ac,'iron',-.045)
cover('Emattress',-1.72,7.24,2.78,.64,2.12,0xcdad76,'cloth')
cover('Edesk',2.42,5.14,1.98,.76,.78,oak)
cover('Ecloset',-.17,5.14,1.22,2.43,.75)
cover('Efiles',5.414,3.526,.614,1.91,1.78,0x544c44,'iron')
cover('Eworktop',8.02,-.92,4.25,.91,.78)
cover('Eworktop return',10.11,.614,.826,.92,2.27)
cover('table in hall',12.55,9.54,2.17,.82,.629)
cover('Ecoat rack',9.78,-5.15,2.12,2.53,.794)
cover('Ebench',7.24,-9.52,2.15,.74,.61)
for(const s of [-1,1]){
 const west=s<0,p=west?'W':'E',dx=9*s
 partition(p+'court','x',5*s,-4.6,4.6,pink,[[p+'court doors',0,west?1.61:2.38,2.68,0,west?'door':'french'],...west?[]:[['Elight',-2.86,1.38,2.6,.9,'shutter'] as Hole]])
 deck(p+'court balcony',4.12*s,0,1.85,5,'cotto',0xbc5f41,-.045)
 rail(p+'court railing',3.23*s,0,5,true)
 for(const edge of [-1,1])rail(p+'court side '+edge,4.12*s,2.5*edge,1.78)
 // Tops and uppers use the same shape for bullets, throws, movement and lighting.
 const bank=west?galleyShift:0
 cover(p+'units',dx+9.24*s+(west?.11:0),-9.5+bank,west?7.15:6.93,1,.89,west?cream:0x939786)
 cover(p+'upper',dx+(west?9.242:9.24)*s,-9.637+bank,west?6.826:6.83,1.236,.516,west?0xf2e7d7:0xa69779,'wood',1.61)
 cover(p+'fridge',dx+13.15*s,-9.35+bank,1.12,2.22,1.02,0xeee5c9,'iron')
 // V0 sample 74 faces east. V1 frame 2399 sees the short side from the entry.
 if(west)cover('Wcounter',worktop.center,worktop.tip-worktop.length/2,worktop.depth,worktop.height,worktop.length,0xe4d3aa)
 else cover('Ecounter',16,-5.52,3.12,.99,.83,0x91816b)
 cover(p+'base',dx+13.48*s,-6.34,.79,.9,3,cream)
 if(west)continue
 partition(p+'bath','z',-8.45,3*s-1.95,3*s+1.95,cream,[[p+'wash',3.2*s,1.34,2.34]])
 partition(p+'bath side','x',1.05*s,-10,-8.45,cream)
 cover(p+'basin',4.44*s,-9.34,.81,.86,1.03,0xeeebe2,'tile')
 cover(p+'WC',1.7*s,-9.55,.61,.46,.62,cream,'tile')
}
partition('north','z',-10+galleyShift,-23,-14,cream)
partition('entry north','z',-10,-14,-5,0x89b875,[['Wwash',-12.35,1.473,2.49]])
partition('north landing west','z',-10,-5,-2.214,cream)
partition('north landing east','z',-10,.95,23,cream)
deck('Wbath',-12.35,-11.38,3.3,2.76,'tile',0xacb1a6)
box('Wbath lid',-12.35,H+.11,-11.38,3.3,.22,2.76,'plaster',cream,'ceiling')
partition('Wbath left','x',-14,-12.76,-10,cream,[],'tile')
partition('Wbath right','x',-10.7,-12.76,-10,cream,[],'tile')
partition('Wbath end','z',-12.76,-14,-10.7,cream,[['Wbasin light',-12.35,1.24,2.7,1.21,'glass']],'tile')
// V4 1833–59. Facing north, sink and WC are on the right. The left
// hand leaf is already open and the low shower tray recedes beyond it.
cover('Wbasin',-11.193,-10.857,.76,.884,1.364,0x44261e)
cover('WWC',-11.384,-12.183,.619,.416,.778,0xe9dad2,'porcelain')
cover('WWC cistern',-11.384,-12.482,.604,.855,.224,cream,'porcelain')
cover('Wwash shelf',-12.352,-12.475,.817,.893,.35,0x997352)
cover('Wwash leaf',-13.128,-10.784,.072,2.434,1.393,0xb49c78,'enamel')
cover('landing bench',-3.592,-9.38,2.268,1.07,.954,0x806046,'cloth')
partition('landing atrium','z',-4.6,-5,5,0x62988b)
deck('landing',0,-7.3,10,5.4,'tile',0xe1c89d)
// V5 6768–6857. Look north from the patterned runner. The open timber
// flight is left of the furniture, returning south to a timed roof exit.
export const stairs={
 x:-.632,width:3.164,toe:-8.19,run:.28,count:10,level:H+.22,back:-12.75,
 exit:-7.32,door:1.348,warning:-10.23,limit:3,edge:-4.682
}
export const steps=(()=>{
 const {x,width:w,toe,run,count,level,back,exit,door,edge}=stairs
 const west=x-w/2,east=x+w/2,h=level/2,turn=toe-run*count
 const l=x-w/4,r=x+w/4
 const side=0x906647,oak=0x804827,dark=0x352725
 const slab=(id:string,x0:number,x1:number,z0:number,z1:number,y0:number,y1:number,c:number,mat='plaster',kind='shell')=>
  box(id,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0,mat,c,kind)
 // Split the roof slab to keep real headroom over the first flight.
 slab('west landing lid',-5,west,-10,-4.6,H,level,0xc2a982,'plaster','ceiling')
 slab('east landing lid',east,5,-10,-4.6,H,level,0xc2a982,'plaster','ceiling')
 slab('court landing lid',west,east,toe,-4.6,H,level,0xbf986c,'plaster','ceiling')
 slab('stair side west',west-.16,west,back,toe,0,6.73,side)
 slab('stair side east',east,east+.12,back,-10,0,6.73,side)
 slab('upper east wall',east,east+.12,-10,exit,H,6.73,side)
 slab('upper west wall',west-.16,west,toe,exit,H,6.73,side)
 slab('east above seat',east,east+.12,-8.45,toe,0,H,side)
 slab('stair enclosure',west-.16,east+.12,back,exit,6.73,6.92,0x705345)
 slab('landing sill',west,east,back-.18,back,0,h+.49,side)
 for(const s of [-1,1]){
  const a=s===-1?west:x+.612,b=s===-1?x-.612:east
  slab('landing reveal '+s,a,b,back-.18,back,h+.49,h+2.731,side)
 }
 slab('landing crown',west,east,back-.18,back,h+2.731,6.728,side)
 box('stair window',x,h+1.6105,back-.066,1.224,2.241,.051,'glass',0xfffaff,'window')
 deck('turn tile',x,(back+turn)/2,w,turn-back,'tile',0xc1a789,h)
 slab('turn base',west,east,back,turn,0,h-.23,0x544132)
 cover('flower table',west+.273,back+.362,.462,.766,.538,0x583827,'wood',h)
 // The furniture blocks the base of the lower return, while the upper
 // treads remain visible over it. The collision shares their riser edges.
 for(let i=0;i<3;i++)cover('step seat '+i,r,-8.32-i*.26,w/2,.155*(i+1),.26,oak,'wood')
 cover('blocked stair',r,-9.35,w/2-.06,1.564,.71,0x745138,'cloth',.465)
 slab('behind chair',x,east,turn,-9.6,0,1.88,0x301e17,'wood')
 const rise=h/count
 for(let i=0;i<count;i++){
  const dz=(i+.5)*run,y=(i+1)*rise,up=toe-dz,down=turn+dz
  cover('step wood up '+i,l,up,w/2,y,run,oak,'wood')
  cover('step wood return '+i,r,down,w/2,rise+.065,run,oak,'wood',h+y-rise-.065)
  for(const [z,base,tag] of [[up,y,'low'],[down,h+y,'high']] as const){
   box('stair guard '+tag+i,x,base+.481,z,.071,1.072,run,'iron',dark,'rail',GUARD)
   for(const s of [-1,1])box('stair rod '+tag+i+s,x,base+.46,z+run*.25*s,.022,.998,.022,'iron',dark,'bar',DETAIL)
  }
 }
 // The transom over the lower entrance leaves the middle of the first
 // landing open to its draped light. Cap the inner edge of the top floor.
 box('upper guard',l,level+.512,toe,w/2,1.025,.081,'iron',dark,'rail',GUARD)
 for(let i=0;i<10;i++)box('upper rods '+i,west+.085+i*.156,level+.51,toe,.026,1.026,.026,'iron',dark,'bar',DETAIL)
 box('upper rail',l,level+1.012,toe,w/2,.076,.082,'wood',dark,'bar',DETAIL)
 slab('roof jamb left',west-.16,r-door/2,exit-.11,exit+.11,level,6.73,side)
 slab('roof jamb right',r+door/2,east+.12,exit-.11,exit+.11,level,6.73,side)
 slab('roof head',r-door/2,r+door/2,exit-.11,exit+.11,level+2.465,6.73,side)
 cover('open roof door',r+.684,exit+.695,.079,2.433,1.193,dark,'wood',level)
 // Outer cheek walls return to a parapet above the northern roof band.
 for(const s of [-1,1]){
  const a=s<0?-3.556:east+.12,b=s<0?west-.16:3.556
  slab('loft side '+s,a,b,exit-.13,exit+.11,level,6.73,0xb47861,'stucco')
  slab('loft roof '+s,s*3.501-.118,s*3.501+.118,exit-.07,-4.59,level,6.35,0xb47760,'stucco')
 }
 // V5 6824–6832. Slatted approach to the cap at the court edge.
 slab('stair sign pier',west-1.05,west,toe-.12,toe+.042,0,H,side)
 for(let i=0;i<2;i++)cover('step exit board '+i,-.1,edge-.68+i*.38,1.878,(i+1)*.163,.38,0x88583a,'wood',level)
 slab('step parapet',-3.511,3.511,edge-.11,edge+.11,level,level+.49,0xb7896e,'stucco')
 return {west,east,l,r,turn,rise}
})()
cover('console',-3.45,-5.05,2.2,.91,.64)
for(const s of [-1,1])deck('roof'+s,0,3.64*s,9.97,1.84,'roof',0xc75e36,-.134,s*.182)
deck('scaffold',CROSS,11.24,2.52,1.72,'wood',0xa18163,-.1)
// V4 6584–6590. The long side of each workstation runs along
// the bright wall. Preserve the usable ground under the table.
export const stations=[[-4.268,.429],[2.063,3.51]]
export const terminals=[-3.745,-3.057,-1.147,2.41,3.029]
cover('comms',22.199,1.243,1.011,1.547,1.558,0x393836,'iron')
for(const [i,[low,high]] of stations.entries()){
 cover('watch'+i,22.208,(low+high)/2,.914,.071,high-low,0x82725a,'wood',.771)
 for(const x of [21.82,22.577])for(const z of [low+.069,high-.069])
  cover('watch leg '+x+' '+z,x,z,.064,.771,.061,0x39342d,'iron')
}
for(const z of terminals)cover('terminal '+z,22.307,z,.448,.446,.516,0xafab98,'enamel',.842)
for(const z of [-2.305,-.292])cover('work files '+z,22.291,z,.703,.628,.537,0x524f46,'iron')
cover('whiteboard',21.773,7.568,1.998,1.565,.085,0xe9dfd5,'enamel',.614)
for(const x of [20.89,22.656])cover('board foot '+x,x,7.568,.047,.614,.052,0x665d55,'iron')
cover('stereo',-8.659,9.082,.552,.829,1.384,0x543834)
cover('office amp',-7.154,-4.132,1.76,.809,.585,0x43342f)
cover('hearth',16.875,5.73,.65,1.19,2.05,0x937d66,'tile')
cover('drawers',5.85,-2.87,.83,1.38,2.08,0x67685e,'iron')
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
 const reach=p.width*.486,angle=p.id==='Egarden'?-.21:p.id==='Ecourt doors'?.087:.315,run=-sign*Math.sin(angle)
 const x=p.axis==='x'?p.at:across,z=p.axis==='x'?across:p.at
 const dx=p.axis==='x'?Math.sign(p.at)*Math.cos(angle):run
 const dz=p.axis==='x'?run:-Math.cos(angle)
 for(let j=0;j<5;j++){
  const r=reach*(j+.5)/5
  box(p.id+' leaf '+sign+' '+j,x+r*dx,p.top/2,z+r*dz,.064+Math.abs(dx)*reach/5,p.top,.064+Math.abs(dz)*reach/5,'wood',cream,'leaf',GUARD)
 }
 return {x,z,dx,dz,reach,top:p.top}
}))
export function room(x:number,z:number){
 const w=x<0,a=Math.abs(x)
 if(z< -8.19&&x>steps.west&&x<steps.east)return 'Stairwell'
 if(z>10)return x< -16?'Terrace':x>13?'Watch balcony':x>7||x< -9.45?'Scaffold':'South balcony'
 if(z>4.6)return x< -16.4?'Living room':x< -9.1?'Gallery':x< -3.3?'West bedroom':x<4.65?'East bedroom':x<7.37&&z<6.99?'Duct':x<16.4?'East hall':'Surveillance'
 if(z< -10)return x< -14?'West kitchen':'Bath'
 if(z< -4.6)return a<5?(z< -8.45&&x>1?'Bath':'Landing'):w?(x< -14?'West kitchen':'Entry'):x>14?'East kitchen':'East entry'
 return a<5?'Atrium':w?(x< -16.4?(z<2.41?'Dining':'Living room'):x< -10.65?'West hall':'Office'):(x<10.65&&z> -1.43?'Dark room':x<16.4?'East hall':'Surveillance')
}
export const cameras:[string,number,number,number,number,number][]=[
 ['Salon',...salon],['West kitchen',-21,1.58,-6.52,1.44,0],['East kitchen',21,1.58,-7.2,-1.59,0],['Landing',-4.58,1.49,-7.57,1.66,-.06],['Atrium',-4.84,1.55,.32,1.59,-.16],['Surveillance',20.99,1.62,.76,3.704,.01],['Breach',13.84,1.38,3.12,1.33,-.08],['East bedroom',2.02,1.402,9.107,1.495,-.0585],['Crawl',3.285,.52,6.54,1.41,0],['Office',-6.23,1.43,3.44,-.51,-.2],['West bedroom',-8.67,1.62,7.46,1.88,-.04],['Balcony',-8,1.58,11.28,1.54,-.14],['Dark room',7.43,1.12,1.21,3.018,.034],['Bathroom',3.27,1.48,-8.03,.53,-.25],
 ['Dining',-19.76,1.6,3.45,.078,-.03],['Reverse salon',-19.6,1.52,-5.34,3.19,-.05],
 ['Living to bed',-16.93,1.55,7.5,1.57,-.08],['Return from bed',-8.28,1.5,7.58,-1.57,-.07],
 ['West counter low',-19.61,.524,-6.72,1.5,.042],['East crawl return',6.6,.52,3.08,3.14,0],
 ['Gallery',-13.69,1.57,7.47,1.559,-.07],['Terrace',-20.2,1.58,11.53,1.76,-.03],
 ['Foyer',-19.38,1.58,-.61,1.57,-.09],['Entry',-12.59,1.55,-6.99,1.51,-.1],
 ['East bed reverse',4.21,1.6,8.5,-1.17,-.26],['Salon reverse',-17.54,1.61,7.23,-.95,-.102],
 ['West bath',-12.66,1.574,-9.61,.072,-.16],['Foyer to bath',-12.95,1.585,-4.91,.558,.002],
 ['Office reverse',-5.72,1.594,.7,-1.84,-.046],['Living to dining',-20.02,1.6,7.89,.046,-.079],
 ['Watch reverse',20.43,1.55,8.78,-.63,-.13],['Roof',3.78,1.52,3.64,-1.24,-.17],
 ['Scaffold',5.64,1.55,11.4,1.57,-.19],['East court',8.32,1.54,.1,-1.599,-.04],
 ['Duct approach',2.508,1.475,7.404,1.432,-.0798],['In duct',4.65,.55,6.221,1.408,-.077],
 ['Duct turn',6.57,.557,6.243,.028,.102],['Darkroom low',6.59,.56,4.6,-.873,.095],
 ['Kitchen exit low',-18.477,1.123,-7.34,1.63738,-.06545],
 ['West worktop',-18.311,.879,-4.947,1.1098,-.01937],
 ['Reverse kitchen',-11.55,1.5,-6.831,-1.604,-.074],
 ['Dining approach',-18.44,1.435,-1.76,.01,-.045],
 ['Planter approach',-7.93,1.599,10.742,-1.617,-.033],
 ['West stage',-9.1,2.53,11.12,-1.661,-.224],
 ['Landing on planks',-12.825,2.425,10.78,-1.684,-.346],
 ['West exterior reverse',-17.55,1.57,11.14,1.616,-.124],
 ['Green entry',-12.477,1.47,-2.975,.006,-.148],
 ['Washroom sill',-12.45,1.45,-7.916,.012,-.161],
 ['Washroom reverse',-12.425,1.477,-12.054,3.065,-.069],
 ['Landing through coats',-6.536,1.55,-6.516,1.636,-.097],
 ['Kitchen from breach',16.716,1.561,2.967,.61167,-.18082],
 ['Watch from breach',16.92,1.52,2.047,1.379,-.30],
 ['Watch to balcony',17.925,1.567,3.001,2.5896,-.22118],
 ['Floral return',7.625,1.403,1.859,3.106,-.373],
 ['Garden grille',-5.489,1.569,10.653,1.58136,-.22959],
 ['Shutter crossing',-12.151,2.217,10.871,-1.49494,-.14823],
 ['Far ledge',3.44,1.573,3.325,-1.07849,-.05507],
 ['Near ledge',-2.734,1.456,3.315,-.58908,-.12899],
 ['Stair approach',-1.469,1.68,-7.875,.052,.081],
 ['First landing',-1.377,3.141,-10.21,.296,-.086],
 ['Return flight',.098,3.557,-11.783,3.149,.158],
 ['Upper exit',.102,5.22,-7.272,3.221,-.315],
 ['Timed jump',.514,5.688,-4.49,3.091,-.594],
 ['Stair reverse',-1.363,3.223,-11.278,3.063,-.331],
 ['Lower stair view',-2.699,1.493, -6.567,.546,.106],
 ['Stair match',-1.514,1.85,-8.361,-.164,.097]
]
// V4 setting inferred from oblique approaches. Photo mode only.
export function comparisonFov(i:number){
 const focal=i===65?245:i===54?232.49:i===55?192.6:i===56?263.27:i===57?185.42:i===50?407.12:i===51?342:i===52?316.58:i>=46&&i<=48||i===53?328.221:0
 return focal?2*Math.atan(180/focal)*180/Math.PI:undefined
}
