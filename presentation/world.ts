import {Submission} from './submit.ts'
import {foliage,canopy} from "./foliage.ts"
import {members,frames,archRise} from '../map/frames.ts'
import * as T from 'three'
import {charts,WIDTH,HEIGHT,BOUNCE_HEIGHT,BOUNCE_WIDTH,bounceCharts} from '../map/atlas.ts'
import {blocks,H,portals,casements,type Block} from '../map/measurements.ts'
import {surface} from './fabric.ts'
import {incident,irradiance,shade,diffuseOnly} from './lighting.ts'
import {cell,visible} from '../map/visibility.ts'
import {decorate} from './interior.ts'
type Batch={bi:number[],coords:number[],pos:number[],norm:number[],uv:number[],color:number[],bounce:number[],index:number[]}
const brass=0xc49b59,ivory=0xf8e4c4
export class Scenery{
 batches=new Map<string,Batch>()
 scene=new T.Scene()
 stream=true
 private compact=false
 private view=new T.Frustum()
 private projection=new T.Matrix4()
 private batchesByMesh=new Map<T.Mesh,Submission>()
 private finishes:{mesh:T.Mesh,normal:T.MeshBasicMaterial,low:T.MeshBasicMaterial}[]=[]
 quality(low:boolean){
  this.compact=low
  for(const entry of this.finishes){
   const mesh=entry.mesh
   mesh.material=low?entry.low:entry.normal
   if(low&&!this.batchesByMesh.has(mesh)&&mesh.geometry.getIndex()!.count>=360){
    this.batchesByMesh.set(mesh,new Submission(mesh,entry.low.side===T.DoubleSide))
   }
   if(!low)this.batchesByMesh.get(mesh)?.restore()
  }
 }
 current?:Block
 decor=false
 debug=new T.Group()
 constructor(){
  for(const b of blocks){
   const {x,y,z,w,h,d,color,mat,kind}=b
   if(kind!=='rail'&&kind!=='leaf'){
    if(kind==='window')this.box(x,y,z,w,h,d,0xfff6da,'lit')
    else {this.current=b;this.box(x,y,z,w,h,d,color,mat,0,0,0,b.slope);this.current=undefined}
   }
   const edge=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(w,h,d)),new T.LineBasicMaterial({color:0x4cfaff}))
   edge.position.set(x,y,z);this.debug.add(edge)
   if(kind==='wall'){
    // Keep the existing direct and indirect chart for the outer face.
    // Finish render is offset enough to cover the interior trims.
    const court=Math.abs(x)===5&&b.id.includes('court'),street=z===10
    const sidewall=b.id.startsWith('bed atrium')||b.id.startsWith('landing atrium')
    if(court||street||sidewall){
     this.current=b
     if(sidewall)this.box(0,y,4.445*Math.sign(z),10.024,h,.103,0x8b5950,'stucco')
     else if(court)this.box(x-Math.sign(x)*.146,y,z,.029,h,d,x<0?0x967576:0xdd8978,'stucco')
     else this.box(x,y,z+.143,w,h,.028,0xe3886a,'stucco')
     this.current=undefined
    }
    const side=w===.2||w===.33||d!==.2&&w<d,span=side?d:w
    const plain=b.id.startsWith('Wbath')||b.id.startsWith('duct')||b.id.startsWith('darkroom')||b.id.startsWith('Ebed')||b.id.startsWith('bed ')
    if(y-h/2<.05&&h>.5&&!plain){
     for(const [e,t,col] of [[.093,.185,ivory],[.18,.042,0xb48c56],[.23,.034,ivory],[1.19,.059,ivory],[1.226,.019,0xa28659]]){
      if(h<e+.02)continue
      this.box(x,e,z,w+(side?.05:0),t,d+(!side?.05:0),col)
     }
     if(h>1&&Math.abs(x)>4.9&&Math.abs(z)<10.1){
      this.box(x,.64,z,w+(side?.015:0),1.06,d+(side?0:.015),0xe6d3ad,'enamel')
      const count=Math.floor(span/.76)
      for(let j=0;j<count;j++){
       const q=(j+.5-count/2)*.76
       for(const a of [-.29,.29])this.box(x+(side?0:q+a),.68,z+(side?q+a:0),side?w+.04:.032,.759,side?.032:d+.04,ivory)
       for(const a of [.31,1.05])this.box(x+(side?0:q),a,z+(side?q:0),side?w+.04:.61,.031,side?.61:d+.04,ivory)
      }
     }
    }
    if(y+h/2>=H-.01){
     for(const [level,breadth] of [[.069,.15],[.14,.088],[.193,.041]])this.box(x,H-level,z,w+(side?breadth:0),.084,d+(side?0:breadth),ivory)
    }
   }
  }
  for(const v of portals){
   const {at,c,width:w,sill,top,style}=v,a=v.axis==='x'
   const trim=(u:number,y:number,len:number,h:number,t:number,col:number,ang=0)=>this.box(a?at:u+c,y,a?u+c:at,a?t:len,h,a?len:t,col,'plain',0,a?-ang:0,a?0:ang)
   const vent=style==='vent'||style==='crawl'
   const color=vent?0x514439:ivory
   const thick=vent?.38:.298
   if(style==='broken')continue
   for(const s of [-1,1]){
    trim(s*(w/2+.048),(sill+top)/2,vent?.05:.111,top-sill,thick,color)
    trim(s*(w/2+.115),(sill+top)/2,.02,top-sill,thick-.036,0x92744b)
    if(style==='glass'||style==='shutter'){
     trim(s*w*.46,(top+sill)/2,w*.08,top-sill,.082,ivory)
     if(s<0)continue
     for(let k=0;k<3;k++)trim(0,sill+(top-sill)*(k+1)/4,w,.031,.084,ivory)
     trim(0,(top+sill)*.5,.047,top-sill,.086,ivory)
    }
   }
   trim(0,top+.06,w+.26,vent?.042:.13,thick,color)
   if(!vent)trim(0,top+.138,w+.36,.041,thick+.05,ivory)
   if(sill>0)trim(0,sill-.027,w+.17,.054,thick+.03,color)
   if(style==='arch'){
    for(const s of [-1,1])for(let k=0;k<12;k++){
     const theta=(k+.5)*Math.PI/24
     const u=w/2-archRise+archRise*Math.cos(theta),y=top-archRise+archRise*Math.sin(theta)
     trim(u*s,y,.064,.088,.296,ivory,Math.PI/2+theta*s)
    }
   }
  }
  for(const b of frames)if(b.id.includes(' spring '))this.box(b.x,b.y,b.z,b.w,b.h,b.d,ivory)
  for(const leaf of casements){
   const {x,z,dx,dz,reach}=leaf,yaw=Math.atan2(-dz,dx)
   for(const [i,[t,y,w,h,d]] of members(leaf).entries()){
    this.box(x+t*dx,y,z+t*dz,w,h,d,i===3?brass:ivory,'plain',yaw)
   }
   this.ball(x+dx*(reach-.032),1.184,z+dz*(reach-.032),.126,.082,.131,0x65442a)
  }
  this.decor=true;decorate(this)
  for(const [key,b] of this.batches){
   const name=key.split(':')[0]
   const g=new T.BufferGeometry()
   for(const [key,a,len] of [['position',b.pos,3],['normal',b.norm,3],['uv',b.uv,2],['color',b.color,3],['bounce',b.bounce,3],['atlasUv',b.coords,2],['returnUv',b.bi,2]] as const)g.setAttribute(key,new T.Float32BufferAttribute(a,len))
   g.setIndex(b.index)
   const mat=new T.MeshBasicMaterial({vertexColors:true,map:['plain','lit','leaves'].includes(name)?null:surface(name)})
   if(name==='leaves')mat.side=T.DoubleSide
   shade(mat,name)
   const obj=new T.Mesh(g,mat)
   const low=mat.clone()
   diffuseOnly(low,name)
   this.finishes.push({mesh:obj,normal:mat,low})
   obj.name=key;this.scene.add(obj)
  }
  this.batches.clear()
  this.debug.visible=false;this.scene.add(this.debug)
 }
 cull(camera:T.PerspectiveCamera,forward:T.Vector3){
  const slope=Math.tan(camera.fov*Math.PI/360)
  const front=Math.hypot(forward.x,forward.z)-slope*Math.abs(forward.y)
  const ext=front>.01?Math.atan2(slope*camera.aspect,front)+.13:Math.PI
  const {x,z}=camera.position
  const canSee=camera.position.y>3.34?null:visible(x,z,Math.atan2(forward.x,-forward.z),ext)
  for(const item of this.scene.children){
   if(!item.name.includes(':'))continue
   const room=item.name.split(':')[1]
   item.visible=room==='exterior'||!canSee||canSee.has(room==='street'?'bal':room)
  }
  if(this.compact){
   this.view.setFromProjectionMatrix(this.projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   for(const [mesh,submission] of this.batchesByMesh){
    if(!this.stream)submission.restore()
    else if(mesh.visible)submission.update(camera.position,this.view,canSee)
   }
  }
 }
 add(g:T.BufferGeometry,x:number,y:number,z:number,w:number,h:number,d:number,col:number,mat:string,ry=0,rx=0,rz=0,slope=0){
  const backdrop=z>14||Math.abs(x)>26||y< -1&&z>7
  const region=this.decor&&!backdrop&&cell(x,z,Math.max(w,d)*.55+.045)
  const key=mat+(backdrop?':street':region?':'+region:y< -1?':exterior':'')
  const faces=this.current&&charts.get(this.current)
  const b=this.batches.get(key)??{bi:[],coords:[],pos:[],norm:[],uv:[],color:[],bounce:[],index:[]}
  this.batches.set(key,b)
  const start=b.pos.length/3,base=new T.Color(col),p=new T.Vector3(),n=new T.Vector3(),a=new T.Color()
  const rot=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
  const uv=g.attributes.uv
  for(let i=0;i<g.attributes.position.count;i++){
   p.fromBufferAttribute(g.attributes.position,i).multiply(new T.Vector3(w,h,d)).applyQuaternion(rot)
   p.y+=p.z*slope;p.x+=x;p.y+=y;p.z+=z
   n.fromBufferAttribute(g.attributes.normal,i)
   n.set(n.x/w,n.y/h,n.z/d).normalize().applyQuaternion(rot)
   n.z-=n.y*slope;n.normalize()
   b.pos.push(p.x,p.y,p.z);b.norm.push(n.x,n.y,n.z)
   const unique=['art','still','folio','runner','rug','bathmat','travel','flowers','louver'].includes(mat)
   const repeat=mat==='parquet'?2.56:mat==='wood'?2.5:mat==='cloth'?.76:2.2
   if(unique)b.uv.push(uv.getX(i),uv.getY(i))
   else if(mat==='checks'||mat==='cotto'){
    // V0 65–77. Squares 0.301 m on a 45 degree bias, six per texture.
    const span=(mat==='cotto'?.434*4:.301*6)*Math.SQRT2
    b.uv.push((p.x+p.z)/span,(p.x-p.z)/span)
   }else if(mat==='roof'&&Math.abs(n.x)>.28&&n.y>.65)b.uv.push(p.z/repeat,p.x/(repeat*n.y))
   else if(Math.abs(n.y)>.65)b.uv.push(p.x/repeat,p.z/repeat)
   else b.uv.push((Math.abs(n.z)>.58?p.x:p.z)/repeat,p.y/repeat)
   const face=faces?.[n.x>.99?0:n.x<-.99?1:n.y>.99?2:n.y<-.99?3:n.z>.99?4:5]
   if(face?.x){
    const m=bounceCharts.get(face)!
    b.coords.push((face.x+uv.getX(i)*face.w)/WIDTH,(face.y+(1-uv.getY(i))*face.h)/HEIGHT)
    b.bi.push((m.x+uv.getX(i)*m.w)/BOUNCE_WIDTH,(m.y+(1-uv.getY(i))*m.h)/BOUNCE_HEIGHT)
   }else{b.coords.push(-1,-1);b.bi.push(-1,-1)}
   const direct=face?.x?base.clone():incident(p.x,p.y,p.z,n).multiply(base)
   // The high tiled ridge sits above the room probes and sees open sky.
   if(mat==='roof'&&p.y>3.42&&n.y>.65&&x<0&&Math.abs(z)<4.7)
    direct.copy(base).multiplyScalar(2.28)
   irradiance(p.x+n.x*.4,p.y+n.y*.36,p.z+n.z*.4,a).multiply(base).multiplyScalar(.85)
   if(backdrop||p.y<-.31&&Math.abs(p.x)<5.7&&Math.abs(p.z)<5.1)a.multiplyScalar(.09)
   if(mat==='lit'){direct.copy(base).multiplyScalar(1.85);a.setRGB(0,0,0)}
   const ao=mat==='leaves'?.6+.631*(p.y-y)/h+.197*Math.sin(i*4.95):p.y<.04&&p.y>-.3&&n.y<.4?.59:1
   b.color.push(direct.r*ao,direct.g*ao,direct.b*ao);b.bounce.push(a.r*ao,a.g*ao,a.b*ao)
  }
  for(const j of g.index!.array)b.index.push(start+j)
  g.dispose()
 }
 box=(x:number,y:number,z:number,w:number,h:number,d:number,color:number,mat='plain',ry=0,rx=0,rz=0,slope=0)=>{
  const seg=(v:number)=>v<1.4||y< -1||z>14||Math.abs(x)>26?1:Math.ceil(v/(this.decor?1.17:.86))
  this.add(new T.BoxGeometry(1,1,1,seg(w),seg(h),seg(d)),x,y,z,w,h,d,color,mat,ry,rx,rz,slope)
 }
 rod=(x:number,y:number,z:number,r:number,h:number,col=brass,rx=0,rz=0,ratio=1,mat='plain')=>this.add(new T.CylinderGeometry(ratio,1,1,10),x,y,z,r,h,r,col,mat,0,rx,rz)
 ball=(x:number,y:number,z:number,w:number,h:number,d:number,col:number,mat='plain',ry=0,rx=0,rz=0)=>{
  const leaf=['ivy','petal','leaves'].includes(mat)
  const g=leaf?foliage(mat):mat==='canopy'?canopy():new T.SphereGeometry(.5,7,5)
  this.add(g,x,y,z,w,h,d,col,leaf?'leaves':mat,ry,rx,rz)
 }
}
