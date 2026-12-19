// Run a VITE_TEST=1 build in a local two-seat room, with one-way delay
// on the shooter's inbound snapshots. Time to enqueue a cue excludes
// the audio hardware, paint and scanout. The other client is unmodified.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const url=process.env.URL||'http://127.0.0.1:5206'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
const errors=[]
try{
 const pages=await Promise.all([0,1].map(async()=>{
  const p=await browser.newPage({viewport:{width:480,height:270}})
  p.on('pageerror',e=>errors.push(String(e)))
  await p.goto(url)
  await p.waitForFunction(()=>window.parallax)
  await p.evaluate(()=>{window.parallax.freeze(true)})
  return p
 }))
 await Promise.all(pages.map(p=>p.evaluate(()=>document.querySelector('#online').click())))
 await Promise.all(pages.map(p=>p.waitForFunction(()=>window.parallax.remote()?.s?.players.every(p=>!p.bot))))
 const stats=await pages[0].evaluate(async ({delay,lump})=>{
  const r=window.parallax.remote(),a=window.parallax
  const receive=r.socket.onmessage
  r.socket.onmessage=e=>setTimeout(()=>receive.call(r.socket,e),delay)
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
  await wait(delay+90)
  // Match the entire stream by shot ID. A stalled frame can deliver
  // several predicted and confirmed cues together, or in adjacent batches.
  const rows=[],p=r.s.players[r.id],firstSerial=p.serial
  const keyToRow=new Map()
  const startAmmo=p.rounds[0]
  const drain=()=>{
   for(const e of r.events.splice(0)){
    if(e.type!=='shot'||e.by!==r.id)continue
    const row=keyToRow.get(e.shotId)
    if(!row)throw Error('Unexpected shot '+JSON.stringify({e,rows,firstSerial,ack:r.ack}))
    const elapsed=performance.now()-row.start
    if(row.first<0)row.first=elapsed
    if(e.feedback==='predicted')row.predicted++
    if(e.to){row.confirmed=elapsed;row.impacts++}
    a.render.flash=0
    a.render.effects([e],r.s.players[r.id])
    if(a.render.flash>0)row.flashes++
   }
  }
  let seq=0
  for(let j=0;j<10;j++){
   const key=[r.s.round,r.id,p.life,firstSerial+j+1].join('/')
   const row={key,start:performance.now(),first:-1,confirmed:-1,flashes:0,impacts:0,predicted:0}
   keyToRow.set(key,row);rows.push(row)
   const command={seq:++seq,x:0,z:0,yaw:0,pitch:.07,held:0,press:1,slot:-1}
   r.predict(command)
   r.flush()
   let idle=0
   while(performance.now()-row.start<delay+180){
    const ticks=Math.floor((performance.now()-row.start)*.12)
    if(lump)while(idle<ticks){
     idle++
     r.predict({...command,seq:++seq,press:0})
    }
    if(lump)r.flush()
    if(!lump||j%2===1)drain()
    await wait(2)
   }
  }
  const deadline=performance.now()+2000
  while(performance.now()<deadline&&(rows.some(row=>row.impacts===0)||r.ack<seq)){drain();await wait(3)}
  drain()
  return {id:r.id,rows,startAmmo,seq,ammo:r.s.players[r.id].rounds[0],ack:r.ack,delay}
 },{delay:Number(process.env.DELAY||80),lump:!!process.env.LUMP})
 const peer=await pages[1].evaluate(id=>{
  const r=window.parallax.remote()
  return {ammo:r.s.players[id].rounds[0],keys:r.events.filter(e=>e.type==='shot'&&e.by===id).map(e=>e.shotId)}
 },stats.id)
 for(const row of stats.rows)console.log(row.key,...[row.first,row.confirmed].map(t=>+t.toFixed(3)),row.flashes,row.impacts,row.predicted)
 const summary=k=>{
  const t=stats.rows.map(r=>r[k]).sort((a,b)=>a-b)
  return [t[0],(t[4]+t[5])/2,t.at(-1)].map(t=>+t.toFixed(3))
 }
 console.log({delay:stats.delay,first:summary('first'),confirmed:summary('confirmed'),peer:peer.ammo,ack:stats.ack,errors})
 assert.deepEqual(errors,[])
 assert.deepEqual(stats.rows.map(e=>e.key),peer.keys)
 assert.ok(stats.rows.every(s=>s.flashes===1&&s.impacts===1&&s.first>=0&&s.confirmed>=stats.delay-2))
 assert.equal(stats.ammo,stats.startAmmo-10)
 assert.equal(peer.ammo,stats.ammo)
 assert.equal(stats.ack,stats.seq)
 if(!process.env.BASELINE)assert.ok(stats.rows.every(s=>s.predicted===1&&s.first<=s.confirmed))
}finally{await browser.close()}
