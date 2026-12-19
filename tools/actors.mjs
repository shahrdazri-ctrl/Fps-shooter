import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
const out=process.argv[2]||'.cache/actors'
mkdirSync(out,{recursive:true})
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
 const page=await b.newPage({viewport:{width:960,height:540}})
 page.on('pageerror',console.error)
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,200))})
 await page.goto(process.env.URL||'http://127.0.0.1:5173')
 await page.waitForFunction(()=>window.parallax)
 await page.evaluate(async()=>{window.parallax.freeze(true);await window.parallax.lightmap})
 for(const name of ['front','side','slope','air','prone','reload','down','close','hit','sprint','kick','bolt','aim','fall','low','carbine']){
  const result=await page.evaluate(name=>{
   const a=window.parallax,r=a.render,m=a.local()
   m.seed=9742;m.restart()
   const [p,q,f]=m.state.players
   if(name!=='carbine'){
    m.state.players.length=3
    Object.assign(p,{x:-11,z:-7.12,yaw:Math.PI/2,pitch:-.25})
    Object.assign(q,{x:-8.1,z:-7.88,yaw:-Math.PI*.48,bodyYaw:-Math.PI*.48})
    Object.assign(f,{x:-8.25,z:-6.77,yaw:.89,bodyYaw:1.43})
    if(name==='slope'){
     Object.assign(p,{x:-3,z:3.83})
     Object.assign(q,{x:-.36,z:3.52,y:-.195})
     Object.assign(f,{x:-.2,z:4.12,y:-.069})
    }
    if(name==='side'){q.bodyYaw=.1;q.yaw=.1;f.yaw=2.66;f.bodyYaw=2.66}
    if(name==='air'){q.vx=f.vz=6;q.y=.69;q.ground=false;f.stride=2.08}
    if(name==='prone'){q.rear=1.26;q.stance=2;q.h=.7;q.eye=.52;f.stance=1;f.h=1.24;f.eye=1.07}
    if(name==='close'||name==='aim'||name==='hit'||name==='kick'){
     Object.assign(p,{x:-9.6,pitch:-.13,z:-7.6})
     Object.assign(q,{ads:1,yaw:-1.67,bodyYaw:-1.67,z:-7.76})
     Object.assign(f,{slot:2})
    }
    if(name==='close'){Object.assign(p,{x:-9.11,pitch:-.183});q.ads=0}
    if(name==='sprint'){
     Object.assign(q,{vz:8,rush:1,stride:1.95,bodyYaw:3.01,yaw:3.01,eye:1.435})
     Object.assign(f,{vx:6.1,vz:4.3,rush:1,stride:4.71,slot:1})
    }
    if(name==='kick')Object.assign(q,{age:.009,kick:.05,serial:6})
    if(name==='bolt')Object.assign(q,{slot:1,age:.49})
    if(name==='hit')Object.assign(q,{hurt:.041,damageYaw:.137})
    if(name==='fall')Object.assign(q,{hp:0,dead:2,hurt:.297})
    if(name==='reload'){q.reload=.61;f.reload=1.03}
    if(name==='down'){q.dead=1.2;q.hp=0;q.hurt=1.1}
   }
   a.prefs.quality=name==='low'?'Low':'Balanced';r.resize()
   r.rig.prevYaw=p.yaw;r.rig.prevPitch=p.pitch;r.rig.lag.set(0,0,0)
   r.draw(m.state,p,0,1/60)
   const buf=document.createElement('canvas')
   buf.width=innerWidth;buf.height=innerHeight
   const c=buf.getContext('2d')
   c.drawImage(document.getElementById('game'),0,0,buf.width,buf.height)
   return [buf.toDataURL('image/jpeg',.94).split(',')[1],r.renderer.info.render]
  },name)
  console.log(name,result[1].calls,result[1].triangles)
  writeFileSync(out+'/'+name+'.jpg',Buffer.from(result[0],'base64'))
 }
}finally{await b.close()}
