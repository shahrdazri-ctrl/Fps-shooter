// Render discrete and stress probes through the game's actual Web Audio graph.
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const chrome=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
 const page=await chrome.newPage({viewport:{width:640,height:360}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(process.env.URL||'http://127.0.0.1:5173')
 await page.waitForFunction(()=>window.parallax)
 const {raw,rows,peak,state}=await page.evaluate(async()=>{
  const a=window.parallax
  a.freeze(true);await a.lightmap;a.prefs.volume=1
  const rate=48000,ctx=new OfflineAudioContext(2,rate*24,rate)
  a.audio(ctx)
  const p={...a.local().state.players[0],x:-11,y:0,z:-7.13,yaw:0}
  let serial=0
  const event=(opts={})=>({...p,id:++serial,by:0,tick:serial,type:'shot',slot:0,life:1,y:p.eye,...opts})
  const at=(t,opts)=>a.sound([event(opts)],p,t)
  const takes=[
   ['carbine',{}],['bolt',{slot:1}],['pistol',{slot:2}],['outdoor',{z:11,x:-6}],
   ['court',{z:1,x:-3.9}],['right',{x:-9,by:1}],['left',{x:-13,by:1}],
   ['blocked',{z:-11.13,by:1}],['clear',{x:-7,by:1}],
   ['wood',{type:'step'}],['tile',{type:'step',x:-18}],['textile',{type:'step',x:0}],
   ['roof',{type:'step',x:1,z:3.5}],['balcony',{type:'step',x:-8,z:11}],
   ['slide',{type:'slide'}],['eject',{type:'eject'}]
  ]
  takes.forEach(([,op],i)=>at(i+.057,op))
  const first=event({shotId:'8/0/1/33'}),second=event({shotId:'8/0/1/34',tick:first.tick+11})
  a.sound([first,second],p,16.057)
  a.sound([first,second],p,16.057)
  const spacing=a.soundStats?.()?.localSpacing
  takes.push(['repeat',{}])
  const dt=1/120
  for(let j=0;j<31;j++){
   const t=17.057+Math.ceil(j*120*60/700)*dt
   for(let i=1;i<=11;i++)at(t,{by:i,slot:i%3,x:-11+(i%5)*.31,material:'iron',to:{x:-8,y:1,z:-6}})
   at(t,{hit:1,kill:j%6===0})
  }
  takes.push(['stress1',{}],['stress2',{}],['stress3',{}])
  a.prefs.volume=0
  at(21.057,{slot:1});takes.push(['tail',{}],['muted',{}])
  const state={...a.soundStats?.(),spacing}
  const b=await ctx.startRendering(),l=b.getChannelData(0),r=b.getChannelData(1)
  const raw=new Int16Array(rate*2*22)
  let peak=0
  for(let i=0;i<raw.length/2;i++){
   peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]))
   raw[i*2]=Math.round(32767*Math.min(1,Math.max(-1,l[i])))
   raw[i*2+1]=Math.round(32767*Math.min(1,Math.max(-1,r[i])))
  }
  const rows=takes.map(([key],i)=>{
   const start=rate*i
   function level(x,from=0,to=1){
    let s=0
    const a=Math.round(rate*from),b=Math.round(rate*to)
    for(let k=start+a;k<start+b;k++)s+=x[k]*x[k]
    return +Math.max(-120,10*Math.log10(s/(b-a))).toFixed(2)
   }
   let max=0,first=-1
   for(let n=0;n<rate;n++){
    const v=Math.max(Math.abs(l[n+start]),Math.abs(r[n+start]))
    if(n>=.057*rate&&v>.008&&first<0)first=n
    max=Math.max(max,v)
   }
   const a=Math.max(first,0)/rate
   return [key,+(max.toFixed(5)),level(l),level(r),level(l,.21,.45),level(l,.46,.8),
    first<0||i>=18?'':+(1000*(first/rate-.057)).toFixed(2),level(l,a,a+.008),level(l,a+.03,a+.038),level(l,a+.065,a+.073)]
  })
  const bytes=new Uint8Array(raw.buffer),blocks=[]
  for(let i=0;i<bytes.length;i+=8192)blocks.push(String.fromCharCode(...bytes.subarray(i,i+8192)))
  return {raw:btoa(blocks.join('')),peak,rows,state}
 })
 const base=process.argv[2]||'.cache/mix'
 const csv='take,peak,left_db,right_db,early_tail_db,late_tail_db,onset_ms,attack_db,at_30ms_db,at_65ms_db\n'+rows.map(line=>line.join(',')).join('\n')+'\n'
 writeFileSync(base+'.csv',csv);writeFileSync(base+'.s16',Buffer.from(raw,'base64'))
 console.log(csv,JSON.stringify({peak,state,errors}))
 assert.deepEqual(errors,[])
 if(!process.env.BASELINE){
  assert.ok(peak<1);assert.ok(Math.abs(state.spacing-11/120)<1e-9)
  assert.ok(rows[5][3]>rows[5][2]+10&&rows[6][2]>rows[6][3]+10)
  assert.ok(rows[7][2]<rows[8][3]-4)
  assert.ok(rows[4][4]>rows[3][4]+4)
  assert.ok(new Set(rows.slice(9,14).map(s=>s[2])).size===5)
  assert.equal(rows.at(-1)[1],0)
  assert.ok(state.high<=64&&state.skipped>0&&state.duplicates===2&&state.localMiss===0)
 }
}finally{await chrome.close()}
