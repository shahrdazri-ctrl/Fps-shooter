// Hold back only presentation callbacks for one second, without blocking
// browser input, timers or Web Audio. Compare to ordinary Low rendering.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
 const p=await b.newPage({viewport:{width:640,height:360}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.addInitScript(()=>{
  localStorage.setItem('parallax.settings',JSON.stringify({team:1,quality:'Low',volume:.15}))
  const raf=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=cb=>raf(function tick(t){
   if(window.stopDraw)raf(tick)
   else cb(t)
  })
 })
 await p.goto(process.env.URL||'http://127.0.0.1:5173')
 await p.waitForFunction(()=>window.parallax)
 await p.evaluate(()=>window.parallax.lightmap)
 await p.click('#play')
 await p.waitForFunction(()=>window.parallax.locked()&&window.parallax.current().tick>0)
 const result=await p.evaluate(async()=>{
  const a=window.parallax,s=a.current(),actor=s.players[0],wait=ms=>new Promise(ok=>setTimeout(ok,ms))
  s.players[1].bot=false
  const read=()=>({time:performance.now(),tick:s.tick,drop:a.dropped(),rounds:actor.rounds[0],sound:a.soundStats().played,frames:a.frames.length})
  const diff=({time,tick,drop,rounds,sound,frames},p=read())=>{
   const ms=p.time-time,ticks=p.tick-tick
   return {ms,ticks,drop:p.drop-drop,shots:rounds-p.rounds,sound:p.sound-sound,frames:p.frames-frames,ratio:1000*ticks/(120*ms)}
  }
  const tap=()=>{
   for(const type of ['mousedown','mouseup'])document.dispatchEvent(new MouseEvent(type,{button:0,bubbles:true}))
  }
  window.stopDraw=true
  await wait(550)
  const first=read()
  for(let i=0;i<4;i++){tap();await wait(250)}
  const held=diff(first)
  window.stopDraw=false
  await wait(850)
  const second=read()
  await wait(4500)
  const regular=diff(second)
  document.exitPointerLock()
  for(let i=0;i<50&&a.locked();i++)await wait(20)
  const last=read()
  await wait(500)
  return {held,regular,unlocked:diff(last)}
 })
 console.log(JSON.stringify(result,null,2))
 assert.deepEqual(errors,[])
 if(!process.env.BASELINE){
  assert.equal(result.held.frames,0)
  assert.equal(result.held.shots,4)
  assert.equal(result.held.sound,4)
  assert.ok(result.held.ratio>.9&&result.held.ratio<1.1)
  assert.ok(result.regular.frames>0)
  assert.equal(result.unlocked.ticks,0)
 }
}finally{await b.close()}
