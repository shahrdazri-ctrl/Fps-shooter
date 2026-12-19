import {portals,galleyShift} from './measurements.ts'
// Conservative 2-D portal traversal. Keep structural geometry in the parent
// scene. Only detail batches fully inside one cell are allowed to disappear.
type Cell={id:string,x0:number,x1:number,z0:number,z1:number}
export const cells:Cell[]=[]
type Gate={a:string,b:string,x0:number,x1:number,z0:number,z1:number}
const gates:Gate[]=[]
for(const [id,x0,x1,z0,z1] of [
 ['bath',-14,-10.7,-12.76,-10],['wn',-23,-5,-10+galleyShift,-4.6],['dining',-23,-16.4,-4.6,2.41],['salon',-23,-16.4,2.41,10],
 ['foyer',-16.4,-10.65,-4.6,4.6],['office',-10.65,-5,-4.6,4.6],
 ['gallery',-16.4,-9.1,4.6,10],['ws',-9.1,-3.3,4.6,10],['striped',-3.3,4.65,4.6,10],
 ['mn',-5,5,-10,-4.6],['mc',-5,5,-4.6,4.6],['duct',4.65,5,4.6,10],
 ['en',5,23,-10,-4.6],['ec',5,16.4,-4.6,10],['es',16.4,23,-4.6,10],
 ['bal',-23,23,10,12.4]
] as const)cells.push({id,x0,x1,z0,z1})
export function cell(x:number,z:number,border=0){
 return cells.find(c=>x>c.x0+border&&x<c.x1-border&&z>c.z0+border&&z<c.z1-border)?.id
}
for(const v of portals){
 if(v.style==='glass'||v.style==='shutter')continue
 const along=v.axis==='x'
 const x=along?v.at:v.c,z=along?v.c:v.at
 const dx=along?.03:0,dz=along?0:.03
 const a=cell(x-dx,z-dz),b=cell(x+dx,z+dz)
 if(!a||!b||a===b)continue
 const span=v.width*.5+.16
 gates.push({a,b,x0:x-(along?0:span),x1:x+(along?0:span),z0:z-(along?span:0),z1:z+(along?span:0)})
}
gates.push({a:'duct',b:'ec',x0:5,x1:5,z0:4.6,z1:10})
const tau=Math.PI*2
function relative(a:number,base:number){return a-Math.round((a-base)/tau)*tau}
export function visible(x:number,z:number,heading:number,halfFov:number){
 const result=new Set<string>()
 const root=cell(x,z,.21)
 if(!root)return null
 const seen=new Set<string>()
 function visit(id:string,lo:number,hi:number){
  result.add(id);seen.add(id)
  for(const g of gates){
   const next=g.a===id?g.b:g.b===id?g.a:null
   if(next===null||seen.has(next))continue
   const mid=Math.atan2(g.x0+g.x1-2*x,2*z-g.z0-g.z1)
   const a=relative(Math.atan2(g.x0-x,z-g.z0),mid),b=relative(Math.atan2(g.x1-x,z-g.z1),mid)
   const offset=relative(mid,(lo+hi)*.5)-mid
   for(let i=-1;i<=1;i++){
    const start=Math.max(lo,Math.min(a,b)+offset+i*tau-.02)
    const end=Math.min(hi,Math.max(a,b)+offset+i*tau+.02)
    if(start<=end)visit(next,start,end)
   }
  }
  seen.delete(id)
 }
 visit(root,heading-halfFov,heading+halfFov)
 return result
}
