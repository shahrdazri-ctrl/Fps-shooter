// First run npx tsx tools/elbow.ts docs/reference/elbow.csv.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
const dir=process.argv[2]||'.cache/crawl'
mkdirSync(dir,{recursive:true})
const path=readFileSync('docs/reference/elbow.csv','utf8').trim().split('\n').slice(1).map(s=>s.split(',').map(Number))
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
 const p=await b.newPage({viewport:{width:640,height:360}})
 p.on('pageerror',console.error)
 await p.goto(process.env.URL||'http://127.0.0.1:5173')
 await p.waitForFunction(()=>window.parallax)
 await p.evaluate(async()=>{
  const a=window.parallax
  a.freeze(true);await a.lightmap
  a.prefs.quality='Balanced';a.render.resize()
 })
 const shots=process.env.TICKS?.split(',').map(Number)??[4,44,80,100,120,136,164,188,204]
 for(const back of process.env.REVERSE?[0,1]:[0])for(const tick of shots){
  const point=path.find(r=>r[0]===back&&r[1]===tick)
  const result=await p.evaluate(({point,free})=>{
   const [back,tick,time,x,eye,z,yaw]=point
   const a=window.parallax,r=a.render
   const state=a.current()
   const turn=back?0:.905*Math.min(1,Math.max(0,(tick-98)/98))**1.61
   const pitch=back?0:.046
   const me={...state.players[0],x,y:0,z,eye,h:.7,stance:2,want:2,yaw:yaw+turn,pitch,slot:0,ads:0,hp:100}
   r.camera.position.set(x,eye,z)
   r.camera.rotation.set(pitch,-me.yaw,0,'YXZ');r.camera.fov=a.prefs.fov
   r.rig.prevYaw=me.yaw;r.rig.prevPitch=pitch;r.rig.lag.set(0,0,0)
   r.draw({...state,players:[me]},me,time,1/120,free)
   return document.querySelector('#game').toDataURL('image/png').split(',')[1]
  },{point,free:!!process.env.FREE})
  writeFileSync(dir+'/'+back+'-'+tick+'.png',Buffer.from(result,'base64'))
 }
}finally{await b.close()}
