// Two separate browser contexts. Freeze rendering between snapshots, drive the
// normal predicted command path, and compare server ticks at both clients.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
const URL=process.env.URL||'http://127.0.0.1:5184'
const sleep=t=>new Promise(resolve=>setTimeout(resolve,t))
const page=async()=>{
 const p=await browser.newPage({viewport:{width:480,height:270}})
 p.on('pageerror',console.error)
 await p.goto(URL)
 await p.waitForFunction(()=>window.parallax)
 await p.evaluate(()=>{
  window.parallax.freeze(true)
  window.start=async()=>{
   document.getElementById('online').click()
   const r=window.parallax.remote()
   window.receipts=[];window.facts=[];window.seq=0
   r.socket.addEventListener('message',e=>{
    const {s,events,ack}=JSON.parse(e.data)
    window.receipts.push({round:s.round,tick:s.tick,ack,over:s.over,scores:s.scores,p:s.players.map(p=>[p.id,p.hp,p.life,p.x,p.z,p.rounds[0],p.reload,p.bot,p.deaths])})
    window.facts.push(...events)
   })
  }
 })
 return p
}
const get=p=>p.evaluate(()=>window.receipts.at(-1))
async function commands(p,params,n){
 for(let i=0;i<n;i+=6){
 await p.evaluate(({params,i,n})=>{
  const r=window.parallax.remote()
  const [self,opponent]=[r.s.players[r.id],r.s.players[1-r.id]]
  const yaw=Math.atan2(opponent.x-self.x,self.z-opponent.z)
  for(let j=i;j<Math.min(i+6,n);j++){
   const u={seq:++window.seq,x:0,z:0,yaw,pitch:-.019,held:0,press:0,slot:-1,...params}
   if(j)u.press=0
   r.predict(u)
  }
  r.flush()
 },{params,i,n})
 await sleep(50)
 }
}
async function wait(page,check,timeout=4800){
 const start=Date.now()
 do{
  const data=await get(page)
  if(data&&check(data))return data
  await sleep(45)
 }while(Date.now()-start<timeout)
 throw Error('timeout '+check+' '+JSON.stringify(await get(page)))
}
try{
 const pages=await Promise.all([page(),page()])
 const [a,b]=pages
 await Promise.all(pages.map(p=>p.evaluate(()=>window.start())))
 await Promise.all(pages.map(p=>wait(p,s=>s.p.every(q=>!q[7]))))
 const ids=await Promise.all(pages.map(p=>p.evaluate(()=>window.parallax.remote().id)))
 const [l,r]=[pages[ids.indexOf(0)],pages[ids.indexOf(1)]]
 const initial=await get(l)
 console.log('joined',ids,initial)
 await commands(l,{z:1},26)
 let m=await wait(r,s=>s.p[0][3]>initial.p[0][3]+.32)
 console.log('movement seen on peer',m.p[0][3])
 await commands(l,{held:2},27)
 await commands(l,{held:3,press:1},47)
 m=await wait(r,s=>s.p[1][1]===0)
 console.log('lethal burst',m)
 await commands(l,{press:64},2)
 const loading=await wait(r,s=>s.p[0][6]>.15)
 console.log('reload seen on peer',loading.p[0][6])
 const spawn=await wait(l,s=>s.p[1][2]>m.p[1][2]&&s.p[0][5]===35)
 console.log('respawn and seat',spawn)
 // Use a ten-second clock. A fresh life now starts out of sight.
 assert.notDeepEqual(spawn.p[1].slice(3,5),m.p[1].slice(3,5))
 const end=await wait(r,s=>s.over,13000)
 assert.deepEqual(end.scores,[1,0])
 await wait(l,s=>s.over&&s.round===end.round&&s.scores.join()==='1,0')
 console.log('time limit',end)
 const one=await a.evaluate(()=>window.receipts),two=await b.evaluate(()=>window.receipts)
 const matched=one.filter(s=>two.some(q=>q.tick===s.tick&&q.round===s.round&&JSON.stringify([s.p,s.scores])===JSON.stringify([q.p,q.scores])))
 assert.ok(matched.length>=12)
 const shots=await Promise.all(pages.map(p=>p.evaluate(()=>window.facts.filter(e=>e.type==='shot').map(e=>e.id))))
 assert.deepEqual(shots[0],shots[1])
 console.log('identical ticks',matched.length,'confirmed shot ids',shots[0])
 await l.evaluate(()=>window.parallax.remote().socket.send(JSON.stringify({restart:true})))
 await Promise.all(pages.map(p=>wait(p,s=>s.round===end.round+1&&!s.over&&s.scores.join()==='0,0')))
 await r.evaluate(()=>document.getElementById('quit').click())
 await wait(l,s=>s.p[1][7])
 await r.evaluate(()=>window.start())
 const again=await wait(l,s=>!s.p[1][7])
 await wait(r,s=>!s.p[1][7])
 await commands(r,{z:1},32)
 console.log('bot fill and reconnect',await wait(l,s=>s.p[1][3]<again.p[1][3]-.24))
}finally{await browser.close()}
