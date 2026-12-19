import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const chrome=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
 const page=await chrome.newPage({viewport:{width:640,height:360}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(process.env.URL||'http://127.0.0.1:5173')
 await page.waitForFunction(()=>window.parallax)
 await page.evaluate(()=>{const a=window.parallax;a.freeze(true);a.prefs.quality='Low';a.prefs.team=1})
 let before=0
 for(const action of ['play','play','restart','restart']){
  await page.click('#'+action)
  await page.waitForFunction(()=>window.parallax.locked()&&window.parallax.soundStats().state==='running')
  const info=await page.evaluate(async()=>{
   const a=window.parallax,m=a.local(),p=m.state.players[0]
   m.state.players[1].bot=false
   for(let k=0;k<30;k++)m.step(new Map([[0,{seq:k,held:k===20?1:0,press:k===20?1:0,x:0,z:0,yaw:p.yaw,pitch:0,slot:-1}]]))
   const shots=m.events.splice(0).filter(e=>e.type==='shot')
   a.sound(shots,p)
   const sampled={...a.soundStats(),round:m.state.round,life:p.life,tick:m.state.tick,ammo:p.rounds[p.slot],shots:shots.map(e=>e.shotId)}
   document.exitPointerLock()
   return sampled
  })
  console.log(action,info)
  assert.equal(info.played,++before);assert.equal(info.duplicates,0)
  assert.equal(info.round,Math.max(1,before-1))
  await page.waitForFunction(()=>!window.parallax.locked())
  if(before===2)await page.setViewportSize({width:830,height:480})
 }
 assert.deepEqual(errors,[])
}finally{await chrome.close()}
