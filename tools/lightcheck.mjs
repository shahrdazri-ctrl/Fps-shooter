// Isolated pass tests on the same viewport, scene and simulated instant.
// Pixel readbacks synchronize the driver. Not a measure of uninstrumented FPS.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir=process.argv[2]||'.cache/lightcheck'
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
const errors=[]
try{
 const page=await b.newPage({viewport:{width:640,height:360}})
 page.on('pageerror',m=>errors.push(m.message))
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,1600))}})
 await page.goto(process.env.URL||'http://127.0.0.1:5173')
 await page.waitForFunction(()=>window.parallax,{},{timeout:90000})
 await page.exposeFunction('file',(key,data)=>writeFileSync(dir+'/'+key+'.png',Buffer.from(data,'base64')))
 const log=await page.evaluate(async(count)=>{
  const a=window.parallax
  a.freeze(true);await a.lightmap
  if(!a.sources.atlasReady.value||!a.sources.returnReady.value)throw Error('Bake did not load')
  const r=a.render,m=a.local(),s=m.state,player={...s.players[0]},sample={...s,players:[player]}
  const c=r.contact,g=r.renderer,gl=g.getContext()
  const ext=gl.getExtension('WEBGL_debug_renderer_info')
  const width=gl.drawingBufferWidth,height=gl.drawingBufferHeight
  const hardware=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
  const draw=()=>{
   r.draw(sample,player,1,1/60,true)
  }
  const sync=new Uint8Array(4)
  function once(){
   const t=performance.now()
   draw();gl.readPixels(320,160,1,1,gl.RGBA,gl.UNSIGNED_BYTE,sync)
   return performance.now()-t
  }
  function quality(high){
   a.prefs.quality=high?'High • ray shadows':'Balanced';r.resize()
  }
  async function capture(key){
   draw()
   const pixels=new Uint8Array(width*height*4)
   gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
   await window.file(key,g.domElement.toDataURL().split(',')[1])
   return pixels
  }
  function delta(a,b){
   let changed=0,sum=0,max=0,over5=0
   for(let j=0;j<a.length;j+=4){
    const q=Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))
    if(q>0)changed++
    if(q>=5)over5++
    sum+=q;max=Math.max(q,max)
   }
   return {changed,over5,mean:+(sum/width/height).toFixed(4),max}
  }
  const summary={width,height,hardware}
  a.select(38);quality(false)
  a.reflections.value=0
  const matte=await capture('probe-off')
  a.reflections.value=1
  const polished=await capture('probe-on')
  summary.reflection=delta(matte,polished)
  a.select(0);quality(false)
  const off=await capture('trace-off')
  quality(true)
  const first=await capture('first')
  // Alternate after warmup to reduce the contribution from thermal drift.
  const cost={balanced:[],high:[]}
  const totals={}
  for(const high of [false,true,true,false]){
   quality(high);for(let j=0;j<2;j++)once()
   const key=high?'high':'balanced'
   for(let j=0;j<count;j++)cost[key].push(+once().toFixed(3))
   totals[key]={draws:g.info.render.calls,triangles:g.info.render.triangles}
  }
  for(const name of ['balanced','high']){
   const t=cost[name].slice().sort((a,b)=>a-b)
   const median=.5*(t[count-1]+t[count])
   summary[name]={...totals[name],median,p95:t[Math.ceil(.95*t.length)-1],raw:cost[name]}
  }
  quality(true)
  for(let j=0;j<12;j++)draw()
  const on=await capture('trace-on')
  summary.ray=delta(off,on)
  summary.early=delta(first,on)
  summary.stationary=delta(on,await capture('stationary'))
  function counts(){
   const buf=new Uint8Array(c.past.width*c.past.height*4)
   g.readRenderTargetPixels(c.past,0,0,c.past.width,c.past.height,buf)
   let valid=0,merged=0,shadow=0
   for(let i=0;i<buf.length;i+=4){
    if(buf[i]<255)shadow++
    if(buf[i+3]>0)valid++
    if(buf[i+3]>25)merged++
   }
   return {age:c.age,valid,merged,shadow}
  }
  summary.settled=counts()
  const save=async(name,w,h,rgb)=>{
   const canvas=document.createElement('canvas')
   canvas.width=w;canvas.height=h
   const ctx=canvas.getContext('2d'),pix=ctx.createImageData(w,h)
   for(let y=0;y<h;y++)for(let x=0;x<w;x++)pix.data.set([...rgb(x,y),255],(y*w+x)*4)
   ctx.putImageData(pix,0,0)
   await window.file(name,canvas.toDataURL().split(',')[1])
  }
  const pixels=new Uint8Array(c.past.width*c.past.height*4)
  g.readRenderTargetPixels(c.past,0,0,c.past.width,c.past.height,pixels)
  await save('occlusion',c.past.width,c.past.height,(x,y)=>{
   const i=((c.past.height-1-y)*c.past.width+x)*4
   const darkness=Math.round((255-pixels[i])*2.26)
   return [darkness,darkness,darkness]
  })
  // Exact 12.5 cm occupancy layers, stored as a single RGB overlay.
  await save('field',384,224,(x,z)=>[9,16,25].map(k=>c.field[(z*36+k)*384+x]))

  r.camera.position.x+=.235;draw();summary.strafe=counts()
  r.camera.rotation.y+=.54;draw();summary.flick=counts()
  draw();player.life++;draw();summary.revive=counts()
  draw();player.slot=1;draw();summary.swap=counts()
  draw();sample.round++;draw();summary.restart=counts()
  summary.resets=c.resets
  summary.gpuError=gl.getError()
  return summary
 },Number(process.env.COUNT)||9)
 console.log(log)
 writeFileSync(dir+'/light.json',JSON.stringify(log,null,2)+'\n')
 assert.equal(errors.length,0,errors[0])
 assert.equal(log.gpuError,0)
 assert.ok(log.reflection.over5>100&&log.ray.over5>100)
 assert.ok(log.settled.merged>1000&&log.strafe.merged>500)
 assert.ok(log.strafe.merged<log.strafe.valid)
 for(const key of ['revive','swap','flick','restart'])assert.equal(log[key].merged,0)
}finally{await b.close()}
