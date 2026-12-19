// Exercise the bound DOM handlers inside Chromium, with event delivery
// batched as if frames arrived at different rates. Needs the dev server.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
 const page=await b.newPage({viewport:{width:640,height:360}})
 page.on('pageerror',console.error)
 await page.goto(process.env.URL||'http://127.0.0.1:5173')
 await page.waitForFunction(()=>window.parallax)
 await page.click('#play')
 await page.waitForFunction(()=>window.parallax.locked())
 const data=await page.evaluate(async()=>{
  const a=window.parallax
  a.freeze(true)
  const {clearInput,input,look,locked,commands}=await import('/presentation/input.ts')
  const {player,control}=await import('/sim/controller.ts')
  const {TickClock}=await import('/sim/clock.ts')
  if(!locked)throw Error('Input surface not locked')
  const events=[
   [18,'keydown','KeyW'],[29,'keydown','ShiftLeft'],[68,'mousemove',51,-10],
   [111,'mousemove',-4,7],[188,'keyup','ShiftLeft'],[225,'mousedown',2],
   [229,'mousemove',40,-6],[267,'mousemove',-8,2],[279,'keyup','KeyW'],
   [302,'keydown','KeyA'],[329,'mousedown',0],[329.8,'mouseup',0],
   [352,'mousemove',-21,9],[386,'mousemove',11,3],[452,'mouseup',2],
   [521,'keyup','KeyA'],[523,'keydown','KeyD'],[591,'keydown','KeyC'],
   [659,'keyup','KeyC'],[686,'keyup','KeyD'],[704,'wheel',-5],
   [817,'mousemove',-15,3],[820,'mousemove',2,-1],[914,'keydown','KeyW'],
   [957,'keydown','KeyR'],[958,'keyup','KeyR'],[989,'keyup','KeyW']
  ]
  const traces={}
  for(const hz of [30,60,120,144,0]){
   const p=Object.assign(player(0),{x:-11,z:-7.13,yaw:Math.PI/2})
   Object.assign(look,{yaw:p.yaw,pitch:0,slot:0,ads:0})
   clearInput()
   const frames=hz?Array.from({length:hz},(_,i)=>(i+1)*1000/hz):[5,24,48,153,193,216,339,421,517,590,625,733,840,959,1000]
   const rows=[]
   let j=0,k=0
   const clock=new TickClock()
   clock.reset(0)
   for(const frame of frames){
    while(j<events.length&&events[j][0]<=frame){
     const [time,type,v,y]=events[j++]
     const C=type.startsWith('key')?KeyboardEvent:type==='wheel'?WheelEvent:MouseEvent
     const e=new C(type,{bubbles:true,...(type.startsWith('key')?{code:v}:type==='wheel'?{deltaY:v}:type==='mousemove'?{movementX:v,movementY:y}:{button:v})})
     Object.defineProperty(e,'timeStamp',{value:time})
     document.dispatchEvent(e)
    }
    clock.advance(frame,cut=>{
     const u=input(cut,p.ads,p.slot)
     k++
     control(p,u)
     rows.push([k,u.x,u.z,u.held,u.press,u.slot,u.yaw,u.pitch,p.x,p.z,p.vx,p.vz,p.stance,p.ads,p.rounds[0],p.slot])
    })
    commands.present(p.ads,p.slot)
   }
   traces[hz||'stalls']=rows
  }
  document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))
  document.dispatchEvent(new MouseEvent('mousedown',{button:0}))
  window.dispatchEvent(new Event('blur'))
  const u=input(Infinity)
  if(u.held||u.press||u.z||commands.live.size)throw Error('Input retained across blur')
  return traces
 })
 await page.waitForFunction(()=>!window.parallax.locked())
 const report=['schedule,tick,right,forward,held,pressed,select,yaw,pitch,x,z,vx,vz,stance,ads,mag,active']
 let diff=0
 for(const [id,rows] of Object.entries(data)){
  const different=rows.filter((row,i)=>JSON.stringify(row)!==JSON.stringify(data['120'][i])).length
  console.log(id,rows.length,different,'different ticks',rows.at(-1).slice(6,10),'ammo',rows.at(-1)[14])
  diff+=different
  for(const row of rows)report.push([id,...row].join(','))
 }
 if(process.argv[2])writeFileSync(process.argv[2],report.join('\n')+'\n')
 assert.equal(diff,0)
 assert.equal(data['120'].length,120)
 assert.equal(data['120'].at(-1)[14],34)
 assert.equal(data['120'].find(r=>r[1]===-1)[0],37)
 assert.equal(data['120'].find(r=>r[5]===2)[0],85)
}finally{await b.close()}
