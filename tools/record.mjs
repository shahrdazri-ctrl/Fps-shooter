// Render a reproducible match at fixed simulation instants, even on software WebGL.
// Requires dev or an instrumented build. Outputs own frames only to an explicit directory.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const out=process.argv[2]
assert.ok(out, 'Supply a new scratch directory')
mkdirSync(out,{recursive:true})
const seed=Number(process.env.SEED)||9750,fps=24,width=Number(process.env.WIDTH)||960
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
 const page=await browser.newPage({viewport:{width,height:width*9/16}})
 page.on('pageerror',console.error)
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,450))})
 await page.goto(process.env.URL||'http://127.0.0.1:5173')
 await page.waitForFunction(()=>window.parallax)
 const info=await page.evaluate(async({seed,fps})=>{
  const a=window.parallax,r=a.render,m=a.local()
  a.freeze(true);await a.lightmap
  a.prefs.quality='Balanced';r.resize()
  m.config.limit=5;m.seed=seed;m.restart()
  const p=m.state.players[0]
  p.bot=true
  r.rig.prevYaw=p.yaw
  r.rig.prevPitch=p.pitch
  const ctx=new OfflineAudioContext(2,48000*42,48000)
  a.audio(ctx)
  const blank=new Map(),buffer=document.createElement('canvas')
  buffer.width=innerWidth;buffer.height=innerHeight
  const c=buffer.getContext('2d')
  let done=0,frame=0
  window.take=async()=>{
   for(let k=0;k<120/fps&&!m.state.over;k++)m.step(blank)
   const s=m.state,p=s.players[0],events=m.events.splice(0)
   const time=frame++/fps
   a.sound(events,p,events.length?(events[0].tick-1)/120:time)
   r.effects(events,p)
   r.draw(s,p,time,1/fps)
   a.drawHUD(s,p,1/fps,events,'LOCAL  /  TDM')
   c.drawImage(document.getElementById('game'),0,0,innerWidth,innerHeight)
   c.drawImage(document.getElementById('hud'),0,0)
   if(s.over)done++
   return {jpeg:buffer.toDataURL('image/jpeg',.95).split(',')[1],ticks:s.tick,health:p.hp,life:p.life,scores:s.scores,frags:p.frags,deaths:p.deaths,shots:p.serial,done:done>fps*1.6}
  }
  window.finish=async()=>{
   const result=await ctx.startRendering()
   const l=result.getChannelData(0),r=result.getChannelData(1)
   const pcm=new Int16Array(Math.floor(frame/fps*48000)*2)
   const encode=x=>Math.min(32767,Math.max(-32768,Math.round(x*32767)))
   for(let i=0;i<pcm.length/2;i++){pcm[i*2]=encode(l[i]);pcm[i*2+1]=encode(r[i])}
   const b=new Uint8Array(pcm.buffer),blocks=[]
   for(let i=0;i<b.length;i+=8192)blocks.push(String.fromCharCode(...b.subarray(i,i+8192)))
   return btoa(blocks.join(''))
  }
  return {seed,fps,width:innerWidth,height:innerHeight}
 },{seed,fps})
 console.log(info)
 let end=false
 for(let i=0;i<fps*40;i++){
  const {jpeg,...data}=await page.evaluate(()=>window.take())
  writeFileSync(out+'/frame'+String(i).padStart(4,'0')+'.jpg',Buffer.from(jpeg,'base64'))
  if(i%fps===0||data.done)console.log(i,JSON.stringify(data))
  if(data.done){end=true;break}
 }
 assert.ok(end,'Round exceeded duration bound')
 writeFileSync(out+'/sound.s16',Buffer.from(await page.evaluate(()=>window.finish()),'base64'))
}finally{await browser.close()}
execFileSync('ffmpeg',['-v','error','-y','-framerate',String(fps),'-i',out+'/frame%04d.jpg','-f','s16le','-ar','48000','-ac','2','-i',out+'/sound.s16','-c:v','libvpx-vp9','-crf','31','-b:v','0','-pix_fmt','yuv420p','-row-mt','1','-speed','3','-c:a','libopus','-b:a','96k','-shortest',out+'/round.webm'])
