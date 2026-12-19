// Millwork and open casements. The panels of an open leaf are empty.
// Use the same members when building the scene and the ray query.
import {ALL,casements,portals,DETAIL,type Block} from './measurements.ts'
export function members({reach,top}:typeof casements[number]){
 const rails:[number,number,number,number,number][]=[
  [0,top/2,.089,top,.081],[reach,top/2,.089,top,.081],
  [reach*.5,top*.5,.037,top,.05],[reach-.032,1.145,.063,.256,.159]
 ]
 for(let i=0;i<=5;i++)rails.push([reach*.5,.072+i*(top-.133)/5,reach,i===0||i===5?.12:.046,.064])
 return rails
}
export const archRise=.39
export const frames:Block[]=[]
for(const leaf of casements){
 const {x,z,dx,dz}=leaf
 for(const [i,[t,y,w,h,d]] of members(leaf).entries()){
  const handle=i===3
  frames.push({id:'casement '+frames.length,x:x+t*dx,y,z:z+t*dz,w,h,d,kind:'member',mask:DETAIL,
   mat:handle?'iron':'wood',color:handle?0xbe8e51:0xe9d9ba,slope:0,axis:{x:dx,z:dz}})
 }
}
for(const p of portals){
 const {style,width:w,sill,top,at,c}=p,a=p.axis==='x'
 if(style==='broken')continue
 const vent=style==='vent'||style==='crawl',depth=vent?.38:.298
 const member=(part:string,u:number,y:number,length:number,h:number,d:number)=>{
  frames.push({id:p.id+' '+part,x:a?at:c+u,y,z:a?c+u:at,w:a?d:length,h,d:a?length:d,
   kind:'trim',mask:ALL,mat:vent?'iron':'wood',color:vent?0x514439:0xe9d9ba,slope:0})
 }
 for(const s of [-1,1])member('jamb '+s,s*(w/2+.048),(sill+top)/2,vent?.05:.111,top-sill,depth)
 member('head',0,top+.06,w+.26,vent?.042:.13,depth)
 if(style==='arch'){
  // Stepped backing behind the molded arc, shared with the collision query.
  const h=archRise/9
  for(const sign of [-1,1])for(let k=0;k<9;k++){
   const depth=archRise-Math.sqrt(archRise**2-((k+.5)*h)**2)
   member('spring '+sign+' '+k,sign*(w-depth)*.5,top-archRise+(k+.5)*h,depth,h,.208)
  }
 }
 if(sill>0)member('sill',0,sill-.027,w+.17,.054,depth+.03)
}
