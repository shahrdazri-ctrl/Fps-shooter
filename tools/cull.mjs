// Compare the same diffuse shader with original vs culled index buffers.
// Record max channel errors and the fraction of visible changed pixels.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir=process.argv[2]||'.cache/cull'
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
const failures=[]
try{
 const p=await b.newPage({viewport:{width:843,height:474}})
 p.on('pageerror',err=>failures.push(String(err)))
 p.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,600));failures.push(m.text().slice(0,250))}})
 await p.goto(process.env.URL||'http://127.0.0.1:5173')
 await p.waitForFunction(()=>window.parallax)
 const length=await p.evaluate(async()=>{
  const a=window.parallax
  a.freeze(true);await a.lightmap
  a.prefs.quality='Low'
  a.render.resize()
  return a.cameras.length
 })
 const rows=['view,pixels,triangles_before,triangles_after,changed,over_8,over_64,max_channel,mean_error']
 for(let i=0;i<length;i++){
  if(process.env.ONLY&&!process.env.ONLY.split(',').includes(String(i)))continue
  const {row,images}=await p.evaluate(({i,capture})=>{
   const a=window.parallax,r=a.render,s=a.current()
   a.select(i)
   const gl=r.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
   const draw=state=>{
    r.world.stream=state
    r.draw(s,s.players[0],1,.016,true)
    const array=new Uint8Array(w*h*4)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,array)
    if(gl.getError())throw Error('GL failure while comparing '+i)
    return {array,tris:r.renderer.info.render.triangles,snap:capture?r.renderer.domElement.toDataURL('image/png').split(',')[1]:''}
   }
   const before=draw(false),after=draw(true)
   let changed=0,small=0,big=0,sum=0,max=0
   for(let j=0;j<before.array.length;j+=4){
    let largest=0
    for(let k=0;k<3;k++){
     const diff=Math.abs(before.array[j+k]-after.array[j+k])
     sum+=diff;largest=Math.max(largest,diff)
    }
    max=Math.max(max,largest)
    changed+=Number(largest>0);small+=Number(largest>8);big+=Number(largest>64)
   }
   return {row:[i,w*h,before.tris,after.tris,changed,small,big,max,+(sum/(3*w*h)).toFixed(5)],images:[before.snap,after.snap]}
  },{i,capture:!!process.env.SAVE})
  assert.ok(row[5]<=3,'View '+i+' lost more than three pixels with a channel difference over eight')
  assert.ok(row[8]<.002,'Mean error at view '+i)
  rows.push(row.join(','))
  if(process.env.SAVE&&(row[5]>8||[0,1,4,8,11,25,31,61].includes(i)))for(const [j,img] of images.entries())writeFileSync(dir+'/'+i+'-'+j+'.png',Buffer.from(img,'base64'))
  writeFileSync(dir+'/cull.csv',rows.join('\n')+'\n')
  if(row[5]>8)console.log(row.join(','))
 }
 console.log('compared',rows.length-1,'views')
 assert.deepEqual(failures,[])
}finally{await b.close()}
