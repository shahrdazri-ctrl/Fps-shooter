import * as T from 'three'
// Closed chamfered cross sections, arbitrary sweep along Z. The profile
// can vary around the ejection port, front block and the stock.
export type Course=[number,number,number,number,number]
export function chamfered(sections:Course[]){
 const points:number[]=[],indices:number[]=[],uv:number[]=[]
 for(const [z,y,w,h,d] of sections){
  const x=w/2,l=y-h/2,t=y+h/2,k=points.length/3
  for(const [u,v] of [[-x,l+d],[-x+d,l],[x-d,l],[x,l+d],[x,t-d],[x-d,t],[-x+d,t],[-x,t-d]]){
   points.push(u,v,z);uv.push(z*6.2,v*6.2)
  }
  if(k)for(let i=0;i<8;i++){
   const a=k-8+i,b=k-8+(i+1)%8
   indices.push(a,b,b+8,a,b+8,a+8)
  }
 }
 const e=points.length/3-8
 for(let i=1;i<7;i++)indices.push(0,i+1,i,e,e+i,e+i+1)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices)
 g.computeVertexNormals()
 return g
}
