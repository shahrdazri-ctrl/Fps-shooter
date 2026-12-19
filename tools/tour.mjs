// Complete one uninterrupted life using the opening spawn and normal controller.
// Other players stand still so their draw order and decisions cannot mask failures.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
function route(node){
 const ui=node?null:window.parallax
 const m=node||ui.local(),s=m.state,p=s.players[0],life=p.life
 for(const q of s.players)q.bot=false
 const frames={},shots=[],points=[],trace=['tick,x,y,z,yaw,forward,right,held,press,eye,stance,ads,reload,rounds']
 const fire=1,aim=2,run=4,low=16,reload=64,slide=256
 function step(yaw,z=0,held=0,press=0,x=0){
  const u={seq:s.tick+1,x,z,yaw,pitch:0,held,press,slot:-1}
  m.step(new Map([[0,u]]))
  const events=m.events.splice(0)
  if(ui&&events.length)ui.render.effects(events,p)
  if(p.life!==life||p.y<-.12||!p.hp)throw Error('Lost the route at '+s.tick)
  for(const e of events)if(e.type==='shot'&&e.by===p.id)shots.push([s.tick,p.ads,p.rounds[0]])
  trace.push([s.tick,p.x,p.y,p.z,p.yaw,z,x,held,press,p.eye,p.stance,p.ads,p.reload,p.rounds[0]].map(x=>+x.toFixed(6)).join(','))
 }
 function snap(name){
  points.push([name,s.tick,+p.x.toFixed(3),+p.z.toFixed(3),p.stance,p.rounds[0]])
  if(!ui)return
  const r=ui.render
  r.rig.prevYaw=p.yaw;r.rig.prevPitch=p.pitch;r.rig.lag.set(0,0,0)
  r.draw(s,p,s.tick/120,1/60)
  ui.drawHUD(s,p,1/60,[],'LOCAL  /  TDM')
  const c=document.createElement('canvas')
  c.width=innerWidth;c.height=innerHeight
  const g=c.getContext('2d')
  g.drawImage(document.querySelector('#game'),0,0,c.width,c.height)
  g.drawImage(document.querySelector('#hud'),0,0)
  frames[name]=c.toDataURL('image/jpeg',.93).split(',')[1]
 }
 // Run, brake and correct with small walk inputs. Never set position or velocity.
 function walk(x,z,name){
  let yaw=p.yaw
  for(let j=0;j<400;j++){
   const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
   const speed=Math.hypot(p.vx,p.vz)
   if(d<.064&&speed<.04){if(name)snap(name);return}
   if(d>.04)yaw=Math.atan2(dx,-dz)
   if(d<.045||speed*speed/72+.014>d)step(yaw)
   else step(yaw,Math.min(1,d*7),d>.6?run:0)
  }
  throw Error('Blocked at '+[p.x,p.z]+' en route to '+[x,z])
 }
 function turn(yaw,n=27){
  const start=p.yaw,d=yaw-start
  const diff=Math.atan2(Math.sin(d),Math.cos(d))
  for(let j=1;j<=n;j++)step(start+j*diff/n)
 }
 snap('opening')
 walk(-19.56,2.79)
 walk(-19.56,-2.34,'dining')
 walk(-19.56,-7.16)
 turn(Math.PI/2)
 snap('line')
 for(let j=0;j<70;j++){
  step(Math.PI/2,1,run,j===36?slide:0)
  if(j===60)snap('slide')
 }
 for(let j=0;j<82;j++)step(Math.PI/2,0,aim)
 if(!p.ads)throw Error('Aim failed')
 for(let j=0;j<47;j++)step(Math.PI/2,0,aim|fire,j?0:fire)
 snap('burst')
 for(let j=0;j<81;j++)step(Math.PI/2,0,0,j?0:reload)
 if(!p.reload)throw Error('Reload failed')
 snap('reload')
 const old=p.rounds[0]
 for(let j=0;j<36;j++)step(Math.PI/2,0,0,j?0:fire)
 if(p.reload||p.rounds[0]!==old-1)throw Error('Interrupt failed')
 snap('cancel')
 // Back behind the counter, lower the eye below the stone and complete a reload.
 walk(-15.28,-7.16)
 walk(-15.28,-8.58)
 turn(Math.PI/2)
 for(let j=0;j<36;j++)step(Math.PI/2,0,j===0?low:0,j===0?low:0)
 snap('crouched')
 for(let j=0;j<60;j++)step(Math.PI/2,0,0,j?0:32)
 if(p.eye+p.y>=.99)throw Error('No low cover')
 snap('cover')
 for(let j=0;j<237;j++)step(Math.PI/2-Math.PI*Math.min(1,j/156),0,0,j===165?32:j?0:reload)
 if(p.rounds[0]!==35||p.reload)throw Error('Fresh magazine failed')
 snap('return')
 walk(-15.28,-7.16)
 walk(-19.54,-7.16)
 walk(-19.54,3.05,'salon')
 walk(-19.52,7.52)
 walk(-15.37,7.5,'gallery')
 walk(-8,7.5,'bedroom')
 walk(-7.35,8.34)
 walk(-5.85,8.72)
 walk(-5.85,11.38)
 turn(Math.PI/2)
 snap('balcony')
 walk(3.66,11.38,'staging')
 for(let j=0;j<219;j++)step(Math.PI/2,1,run,j===60||j===143?8:0)
 snap('landing')
 return {trace,points,shots,frames,end:[p.x,p.y,p.z,p.ground]}
}
async function run(){
 if(process.env.NODE_ONLY){
  const {Match}=await import('../sim/match.ts')
  return route(new Match())
 }
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
 const errors=[]
 try{
  const p=await browser.newPage({viewport:{width:640,height:360}})
  p.on('pageerror',e=>errors.push(String(e)))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.goto(process.env.URL||'http://127.0.0.1:5173')
  await p.waitForFunction(()=>window.parallax)
  await p.evaluate(async()=>{
   const a=window.parallax
   a.freeze(true);await a.lightmap
   a.prefs.quality='Balanced'
  })
  await p.click('#play')
  await p.waitForFunction(()=>window.parallax.locked())
  const result=await p.evaluate(route,null)
  assert.deepEqual(errors,[])
  return result
 }finally{await browser.close()}
}
const {trace,points,shots,frames,end}=await run()
console.log({points,shots,end})
assert.equal(shots.length,6)
assert.ok(shots.slice(0,5).every(([,ads])=>ads===1))
assert.ok(end[0]>13.45&&end[1]>-.06&&end[3])
assert.equal(points.find(q=>q[0]==='crouched')[4],1)
assert.equal(points.find(q=>q[0]==='cover')[4],2)
const dir=process.argv[2]||'.cache/tour'
mkdirSync(dir,{recursive:true})
writeFileSync(dir+'/tour.csv',trace.join('\n')+'\n')
for(const [name,file] of Object.entries(frames))writeFileSync(dir+'/'+name+'.jpg',Buffer.from(file,'base64'))
