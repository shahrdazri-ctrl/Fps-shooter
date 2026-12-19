// First run npx tsx tools/atrium.ts .cache/roof.csv
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir=process.argv[2]||'.cache/atrium'
mkdirSync(dir,{recursive:true})
const path=readFileSync(process.argv[3]||'.cache/roof.csv','utf8').trim().split('\n').slice(1).map(s=>s.split(',').map(Number))
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
const errors=[]
try{
 const p=await b.newPage({viewport:{width:640,height:360}})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.goto(process.env.URL||'http://127.0.0.1:5173')
 await p.waitForFunction(()=>window.parallax)
 await p.evaluate(async quality=>{
  const a=window.parallax
  a.freeze(true);await a.lightmap;a.prefs.quality=quality;a.render.resize()
 },process.env.QUALITY||'Balanced')
 const ticks=process.env.TICKS?.split(',').map(Number)??[10,46,80,115,176,225]
 for(const side of [1,-1])for(const tick of ticks){
  const point=path.find(r=>r[0]===side&&r[1]===1&&r[2]===tick)
  const frame=await p.evaluate(({point,free})=>{
   const [side,band,tick,time,x,y,z,yaw,eye,h,ground,tuck,vx,vz]=point
   const a=window.parallax,r=a.render,state=a.current()
   const pitch=-.118
   const me={...state.players[0],x,y,z,eye,h,tuck,vx,vz,ground:!!ground,yaw,bodyYaw:yaw,pitch,slot:0,rush:ground?.85:0,hp:100,stance:0,ads:0}
   r.camera.position.set(x,y+eye,z)
   r.camera.rotation.set(pitch,-yaw,0,'YXZ');r.camera.fov=a.prefs.fov
   r.rig.prevYaw=yaw;r.rig.prevPitch=pitch;r.rig.lag.set(0,0,0)
   r.draw({...state,players:[me]},me,time,1/120,free)
   const gl=r.renderer.getContext()
   if(gl.getError())throw Error('Render error '+[band,side,tick].join('/'))
   return document.querySelector('#game').toDataURL('image/png').split(',')[1]
  },{point,free:!!process.env.FREE})
  writeFileSync(dir+'/'+(side>0?'west':'east')+'-'+tick+'.png',Buffer.from(frame,'base64'))
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
