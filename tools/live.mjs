// Two independent browser processes, ordinary menu buttons and live draws.
// Start a VITE_TEST=1 server with TEAM_SIZE=6 SCORE_LIMIT=24 MATCH_SECONDS=30.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
const url=process.env.URL||'http://127.0.0.1:5208'
const dir=process.argv[2]||'.cache/live'
mkdirSync(dir,{recursive:true})
const errors=[],all=[],clients=[],start=Date.now()
try{
 async function open(i){
  const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
  all.push(browser)
  const p=await browser.newPage({viewport:{width:512,height:320}})
  const frames=new Map(),events=[],sent=[]
  clients[i]={p,frames,events,sent}
  p.on('websocket',ws=>{
   if(!ws.url().endsWith('/match'))return
   ws.on('framesent',({payload})=>sent.push(JSON.parse(String(payload))))
   ws.on('framereceived',({payload})=>{
    const {s,id,ack,events:newEvents}=JSON.parse(String(payload))
    const key=s.round+'/'+s.tick
    if(s.players.every(q=>q.bot||q.id<=1))frames.set(key,{s,id,ack})
    events.push(...newEvents)
   })
  })
  p.on('pageerror',e=>errors.push(String(e)))
  p.on('console',m=>{
   if(m.type()==='error')errors.push(m.text().slice(0,200))
   if(m.text().startsWith('stats'))console.log('ms',Date.now()-start,i,m.text(),frames.size)
  })
  await p.addInitScript(()=>localStorage.setItem('parallax.settings',JSON.stringify({quality:'Low',volume:.22})))
  await p.goto(url)
  await p.waitForFunction(()=>window.parallax?.render.last>0)
  await p.evaluate(()=>window.parallax.lightmap)
  if(process.env.STATS)await p.evaluate(()=>setInterval(()=>{
   const a=window.parallax,r=a.remote()
   if(!r?.s)return
   console.log('stats',a.locked(),r.id,r.s.round,r.s.tick,r.s.over,r.ack,r.s.players[r.id].hp,r.pending.length,a.frames.length,r.socket.readyState)
  },5000))
 }
 await Promise.all([open(0),open(1)])
 const each=f=>Promise.all(clients.map(({p},i)=>f(p,i)))
 await each(p=>p.click('#online'))
 await each(p=>p.waitForFunction(()=>window.parallax.locked()&&window.parallax.remote()?.s?.players.filter(q=>!q.bot).length===2))
 console.log('joined',await each(p=>p.evaluate(()=>window.parallax.remote().id)))
 await each(async(p,i)=>{
  await p.keyboard.down('KeyW')
  await p.mouse.down({button:'right'})
  await p.mouse.down()
  await p.mouse.move(i?203:291,138,{steps:2})
  await p.waitForFunction(()=>window.parallax.frames.length>=4)
  await p.mouse.up()
  await p.mouse.up({button:'right'})
  await p.keyboard.up('KeyW')
  await p.keyboard.press('KeyR')
  await p.evaluate(()=>document.exitPointerLock())
  await p.waitForFunction(()=>!window.parallax.locked())
  await p.click('#play')
  await p.waitForFunction(()=>window.parallax.locked())
  await p.keyboard.down(i?'KeyD':'KeyA')
  await p.keyboard.press('Digit3')
  await p.mouse.click(257,177)
  await p.keyboard.up(i?'KeyD':'KeyA')
  await p.screenshot({path:dir+'/client'+i+'.jpg'})
 })
 await each(p=>p.waitForFunction(()=>window.parallax.remote().s.over&&!window.parallax.locked(),null,{polling:180,timeout:140000}))
 const [a,b]=clients
 const hand=a.frames.values().next().value
 const keys=[...a.frames.keys()].filter(key=>b.frames.has(key)&&a.frames.get(key).s.players.filter(p=>p.bot).length===10&&b.frames.get(key).s.players.filter(p=>p.bot).length===10)
 for(const key of keys)assert.deepEqual(a.frames.get(key).s,b.frames.get(key).s)
 // A slow display may receive only a subset of the 30 Hz snapshots.
 // Check every shared tick and compare the entire feed to an independent
 // server-side record when MATCH_TRACE points to the server's log.
 const record=process.env.MATCH_TRACE
 const journal=new Set(record?readFileSync(record,'utf8').trim().split('\n'):[])
 for(const {frames} of clients){
  const states=[...frames.values()].map(f=>f.s)
  console.log('sampled frames',states.length,'span in ticks',states.at(-1).tick-states[0].tick,'recorded',journal.size)
  assert.ok(states.length>30&&states.at(-1).tick-states[0].tick>2400)
  if(record)for(const s of states)assert.ok(journal.has(JSON.stringify(s)), 'unverified state '+s.round+'/'+s.tick)
 }
 const end=a.frames.get(keys.at(-1)).s
 assert.equal(end.over,true);assert.ok(end.scores[0]+end.scores[1]>0);assert.ok(keys.length>1)
 assert.equal(end.players.length,12)
 console.log('elapsed ms',Date.now()-start,'common frames',keys.length,'end',end.tick,end.scores,'errors',errors)
 assert.deepEqual(errors,[])
 for(const {sent,events,frames} of clients){
  const id=frames.values().next().value.id
  const cmds=sent.flatMap(m=>m.cmds??[])
  const shotIds=events.filter(e=>e.type==='shot'&&e.by===id).map(e=>e.shotId)
  const releases=sent.filter(c=>c.release).length
  const movement=cmds.filter(c=>c.x||c.z).length
  const seen=new Set(events.map(e=>e.id))
  console.log({id,commands:cmds.length,releases,movement,shotIds,events:events.length,unique:seen.size})
  assert.equal(seen.size,events.length)
  assert.ok(cmds.length>0&&movement>0&&shotIds.length>0&&releases>0)
 }
 const lower=Math.max(...clients.map(c=>c.events.at(0).id))
 const windowOf=c=>c.events.filter(e=>e.id>=lower)
 assert.deepEqual(windowOf(a),windowOf(b))
 console.log('identical events',windowOf(a).length)
 console.log('live renders',await each(p=>p.evaluate(()=>({frames:window.parallax.frames.length,quality:window.parallax.prefs.quality,sound:window.parallax.soundStats()}))))
 console.log('ready',await each(p=>p.evaluate(()=>[window.parallax.current().round,window.parallax.current().over,document.querySelector('#restart').hidden])))
 await a.p.click('#restart')
 console.log('request',a.sent.filter(m=>m.restart),'seen',await each(p=>p.evaluate(()=>[window.parallax.current().round,window.parallax.current().over,window.parallax.locked()])))
 await each(p=>p.waitForFunction(round=>window.parallax.remote().s.round>round,hand.s.round,{polling:100,timeout:60000}))
 console.log('new round',await each(p=>p.evaluate(()=>window.parallax.current().round)))
}finally{await Promise.all(all.map(b=>b.close()))}
