import assert from 'node:assert/strict'
import test from 'node:test'
import {inflateSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {WIDTH,HEIGHT,PADDING,charts,BOUNCE_WIDTH,BOUNCE_HEIGHT,bounceCharts,PROBE_W,PROBE_H,OCT} from '../map/atlas.ts'

const read=(name:string)=>inflateSync(readFileSync('public/'+name+'.bin'))
const direct=read('transport'),bounce=read('radiance')
test('the shipping light fields match the current geometry atlas dimensions',()=>{
 assert.equal(direct.length,4*WIDTH*HEIGHT)
 assert.equal(bounce.length,4*(BOUNCE_WIDTH*BOUNCE_HEIGHT+PROBE_W*PROBE_H))
 assert.equal(JSON.parse(readFileSync('map/irradiance.json','utf8')).length,49*28*3*3)
})
function verify(data:Buffer,width:number,height:number,pad:number,rects:{x:number,y:number,w:number,h:number}[]){
 const occupancy=new Uint8Array(width*height)
 for(const rect of rects){
  const {x,y,w,h}=rect
  assert.ok(x>=pad&&y>=pad&&x+w+pad<=width&&y+h+pad<=height)
  for(let i=y-pad;i<y+h+pad;i++){
   for(let j=x-pad;j<x+w+pad;j++){
    const k=i*width+j
    if(occupancy[k]++)assert.fail('Overlapping padded charts')
    if(i>=y&&i<y+h&&j>=x&&j<x+w)continue
    const r=width*Math.min(y+h-1,Math.max(y,i))+Math.min(x+w-1,Math.max(x,j))
    if(data.readUInt32LE(4*k)!==data.readUInt32LE(4*r))assert.fail('A border did not replicate the nearest texel')
   }
  }
 }
}
test('no chart or its bilinear filter footprint crosses a neighboring room',()=>{
 const faces=[...charts.values()].flat().filter(f=>f.x)
 assert.equal(faces.length,bounceCharts.size)
 verify(direct,WIDTH,HEIGHT,PADDING,faces)
 verify(bounce,BOUNCE_WIDTH,BOUNCE_HEIGHT,1,[...bounceCharts.values()])
})
test('local reflections retain directional depth and invalidate probes behind geometry',()=>{
 const start=4*BOUNCE_WIDTH*BOUNCE_HEIGHT
 let closed=0,open=0,range=0
 for(let i=0;i<49*28*3;i++){
  const offset=start+4*(i%49*OCT+Math.floor(i/49)*OCT*PROBE_W)
  let lo=255,hi=0
  for(let y=1;y<OCT-1;y++)for(let x=1;x<OCT-1;x++){
   const depth=bounce[offset+4*(x+y*PROBE_W)+3]
   lo=Math.min(lo,depth);hi=Math.max(hi,depth)
  }
  if(hi===0)closed++
  else open++
  if(hi-lo>32)range++
 }
 assert.ok(closed>10&&open>2000&&range>1000)
})
