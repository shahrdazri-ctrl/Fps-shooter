// Realtime spectator replay benchmark, independent of foreground input. Match runs at 120Hz.
import {chromium} from 'playwright'
import {writeFileSync,mkdirSync} from 'node:fs'
const out=process.argv[2]||'../work/profile'
mkdirSync(out,{recursive:true})
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--enable-precise-memory-info']})
const page=await b.newPage({viewport:{width:1920,height:1080}})
page.on('pageerror',console.error)
page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,500))})
await page.exposeFunction('checkpoint',obj=>{
 writeFileSync(out+'/'+obj.name+'.json',JSON.stringify(obj,null,2))
 console.log(obj.name,obj.seconds,obj.frames,obj.median,obj.p95,obj.p99,obj.calls,obj.triangles,obj.heapMB,obj.fights)
})
try{
 await page.goto(process.env.URL||'http://127.0.0.1:5173')
 await page.waitForFunction(()=>window.parallax)
 await page.evaluate(async ({seconds,only})=>{
  const a=window.parallax
  a.freeze(true);await a.lightmap
  const r=a.render,m=a.local(),renderer=r.renderer,gl=renderer.getContext()
  const ext=gl.getExtension('WEBGL_debug_renderer_info')
  const hardware=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
  const animate=()=>new Promise(resolve=>requestAnimationFrame(resolve))
  const inputs=new Map()
  for(const [quality,span] of [['Balanced',seconds],['Low',only?seconds:Math.min(90,seconds)],['High • ray shadows',only?seconds:Math.min(90,seconds)]]){
   if(only&&!only.includes(quality.split(' ')[0]))continue
   a.prefs.quality=quality;r.resize()
   m.seed=9742;m.restart();m.state.players[0].bot=true
   const raw=[],heap=[],regions={},start=performance.now()
   let now=start,begin=start+5000,previous=start,next=begin+30000,ticks=0,calls=0,tris=0,fights=0,rounds=0,kills=0
   const report=async()=>{
    const sorted=raw.slice().sort((x,y)=>x-y)
    const p=n=>+(sorted[Math.floor(n*sorted.length)]||0).toFixed(2)
    await window.checkpoint({name:quality.split(' ')[0],seconds:+((now-begin)/1000).toFixed(1),hardware,version:navigator.userAgent,width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,frames:raw.length,median:p(.5),p95:p(.95),p99:p(.99),over50:sorted.filter(x=>x>50).length,calls:Math.round(calls/raw.length),triangles:Math.round(tris/raw.length),heapMB:heap,rounds,fights,kills,regions,ticks})
   }
   while(now-begin<span*1000){
    await animate()
    now=performance.now()
    const dt=(now-previous)/1000
    previous=now
    const end=Math.floor((now-start)*.12)
    while(ticks<end){
     m.step(inputs);ticks++
     if(m.state.over){m.restart();rounds++}
    }
    const s=m.state
    const cam=s.players[0]
    const events=m.events.splice(0)
    const room=cam.z>10?'balcony':cam.z>4.6?'south':cam.z< -4.6?'north':Math.abs(cam.x)<5?'court':cam.x<0?'salon':'surveillance'
    regions[room]=(regions[room]||0)+1
    r.effects(events,cam);r.draw(s,cam,now/1000,Math.min(.12,dt))
    a.drawHUD(s,cam,dt,events,'LOCAL  /  TDM')
    if(now>begin){
     raw.push(dt*1000);calls+=renderer.info.render.calls;tris+=renderer.info.render.triangles
     fights+=events.filter(e=>e.type==='shot').length
     kills+=events.filter(e=>e.type==='down').length
     if(now>=next||!heap.length){
      heap.push(Math.round(performance.memory.usedJSHeapSize/1048576))
      if(now>=next){next+=30000;await report()}
     }
    }
   }
   await report()
  }
 },{seconds:Number(process.env.DURATION)||600,only:process.env.ONLY})
}finally{await b.close()}
