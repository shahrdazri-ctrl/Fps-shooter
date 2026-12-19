import * as T from 'three'

// A set of folded leaves. Triangles share the rib so their silhouette
// spans several angles, including a low camera looking past the railing.
export function foliage(type:string){
 const points:number[]=[],indices:number[]=[]
 const count=type==='petal'?7:type==='ivy'?4:9
 for(let j=0;j<count;j++){
  const a=j*2.39996,dx=Math.cos(a),dz=Math.sin(a),i=points.length/3
  const h=type==='ivy'?.48-j*.261:type==='petal'?.198:Math.sin(1.714*j)*.501
  const width=type==='petal'?.161:.182
  const y=type==='ivy'?h-.35:-.358
  points.push(0,y,0,
    dx*.23+dz*width,h-.067,dz*.23-dx*width,
    dx*.271,h+.081,dz*.271,
    dx*.23-dz*width,h-.067,dz*.23+dx*width,
    dx*.533,h+.037,dz*.533)
  for(const [a,b,c] of [[0,2,1],[0,3,2],[1,2,4],[2,3,4]])indices.push(i+a,i+b,i+c)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(points.length/3*2),2))
 g.setIndex(indices);g.computeVertexNormals()
 return g
}
export function canopy(){
 const g=new T.SphereGeometry(.5,7,5)
 const p=g.attributes.position
 for(let j=0;j<p.count;j++){
  const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
  const scale=.971+.199*Math.cos(x*32.4+y*42.33+z*18.2)
  p.setXYZ(j,x*scale,y*scale,z*scale)
 }
 g.computeVertexNormals()
 return g
}
