import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
const dir=process.argv[2]||'../work/views'
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
const page=await b.newPage({viewport:{width:Number(process.env.WIDTH)||960,height:Number(process.env.HEIGHT)||540}})
page.on('pageerror',console.error)
page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,500))})
await page.goto(process.env.URL||'http://127.0.0.1:5173')
await page.waitForFunction(()=>window.parallax)
const cameras=await page.evaluate(async()=>{
 const a=window.parallax
 a.freeze(true);await a.lightmap
 return a.cameras
})
async function take(key,cam,slot=-1,ads=0,mode='combined',hud=false,pose={}){
 if(process.env.ONLY&&!process.env.ONLY.split(",").includes(key))return
 const result=await page.evaluate(({cam,slot,ads,mode,hud,pose})=>{
 const a=window.parallax,r=a.render,[,x,y,z,yaw,pitch]=a.cameras[cam]
 a.select(cam)
 // Independent stills, including when the previous pose fired.
 r.flash=0;r.fx.queue.length=0
 for(const fx of r.fx.active)fx.mesh.visible=false
 r.fx.update(3,a.current().players[0],a.current().players,0)
 const state=a.current()
 const p={...state.players[0],x,y:y-1.62,z,yaw,pitch,slot:Math.max(0,slot),ads,...pose}
 a.lighting(+(mode!=='indirect'),+(mode!=='direct'))
 a.prefs.quality=mode==='rays'?'High • ray shadows':'Balanced';r.resize()
 const s=hud?state:{...state,players:[p]}
 r.rig.prevYaw=yaw;r.rig.prevPitch=pitch;r.rig.lag.set(0,0,0)
 if(pose.testFire){
  const m=a.local(),o={x:p.x,y:p.y+p.eye,z:p.z}
  const e={...o,id:1,tick:0,life:p.life,slot,by:0,type:'shot'}
  const save=m.state.players;m.state.players=[p]
  m.shoot(e,p);m.state.players=save
  r.effects([e],p)
 }
 r.draw(s,p,1,.0167,slot<0)
 const canvas=document.createElement('canvas')
 canvas.width=innerWidth;canvas.height=innerHeight
 const c=canvas.getContext('2d')
 c.drawImage(document.getElementById('game'),0,0)
 if(hud){a.drawHUD(s,p,.0167,[],'LOCAL  /  TDM');c.drawImage(document.getElementById('hud'),0,0)}
 return [canvas.toDataURL('image/jpeg',.93).split(',')[1],r.renderer.info.render,r.rig.lens.toArray()]
 },{cam,slot,ads,mode,hud,pose})
 writeFileSync(dir+'/'+key+'.jpg',Buffer.from(result[0],'base64'))
 console.log(key, result[1].calls,result[1].triangles,result[2].map(t=>t.toFixed(3)))
}
for(const [name,slot,pose] of [
 ['sprint',1,{rush:1,vz:-6.25,stride:Math.PI}],
 ['rush',0,{rush:1,vz:-6.25,stride:Math.PI}],
 ['latch',0,{reload:.268}],['out',0,{reload:.55}],['rack',0,{reload:1.66,empty:true}],['rack2',1,{reload:2.39,empty:true}],
 ['holster',0,{swap:.19}],['draw',1,{swap:.118}],['pistol-load',2,{reload:.785}],['pistol-rack',2,{reload:1.266,empty:true}],
 ['extract',0,{reload:.45}],['present',0,{reload:.77}],['seat',0,{reload:1.12}],
 ['flash',0,{serial:4,age:.009,kick:.014,testFire:true}],
 ['flash-aim',0,{serial:7,age:.009,kick:.014,testFire:true,ads:1}],
 ['cycle',1,{age:.53}],['kick',0,{age:.017,kick:.015}],
 ['dive',0,{dive:true}],['ADS-1',0,{ads:1}],['ADS-3',2,{ads:1}]
])await take(name,0,slot,0,'combined',false,pose)
if(!process.env.POSES){
await take('carbine',0,0,0,'combined',true)
await take('scope-hip',0,1)
for(let i=0;i<cameras.length;i++)await take(String(i).padStart(2,'0'),i)
for(const mode of ['direct','indirect','rays'])await take(mode,0,-1,0,mode)
for(let i=0;i<=10;i++)await take('raise'+String(i).padStart(2,'0'),4,1,i/10)
await take('sight',4,0,1)
await take('pistol',4,2)
}
await b.close()
