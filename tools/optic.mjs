// The clock is the V0 viewing grid. Ring center and apparent diameter are
// manually picked on 640x360 frames. For the right-side background use the
// large shutter openings on the distant residential row. Inside the glass
// the top planter pot gives a shorter second track. Blanks mark occlusion.
// Reticle estimated at the intersection of visible posts.
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const marks=[
 [463,263,84],[441,252,86],[414,236,93],[388,227,102],
 [374,216,115],[368,210,133],[363,201,157],[354,190,190],
 [340,182,252],[333,180,314],[328,180,350],[324,180,367],[324,180,370]
]
const rows=['source,viewer_index,viewer_s,tick,u,v,diameter,sim_u,sim_v,sim_d,center_error_px,diam_error_px,ads,world_f_px,lens_f_px,glass_radius,reticle_u,reticle_v,opacity,outside_opening_h,inside_planter_h,ref_reticle_u,ref_reticle_v']
const chrome=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
 const page=await chrome.newPage({viewport:{width:640,height:360}})
 page.on('pageerror',console.error)
 await page.goto(process.env.URL||'http://127.0.0.1:5173')
 await page.waitForFunction(()=>window.parallax)
 const results=await page.evaluate(async marks=>{
  const api=window.parallax
  api.freeze(true);await api.lightmap
  api.prefs.quality='Balanced';api.render.resize()
  const m=api.local(),r=api.render,rig=r.rig
  m.restart()
  const p=m.state.players[0],yaw=Math.PI/2
  for(const q of m.state.players){q.bot=false;if(q!==p){q.hp=0;q.dead=10000}}
  Object.assign(p,{x:-11,z:-7.13,vx:3.55,slot:1,yaw,bodyYaw:yaw})
  rig.lag.set(0,0,0);rig.prevYaw=yaw;rig.prevPitch=0
  const out=[]
  for(let k=0;k<=48;k++){
   m.step(new Map([[0,{seq:k+1,held:k?2:0,press:0,x:0,z:1,yaw,pitch:0,slot:-1}]]))
   r.positionCamera(p);rig.update(p,1/120,k/120,1,0,r.camera)
   if(k%4)continue
   const w=rig.items[1]
   const edge=d=>rig.lens.clone().set(d,w.h,.119).applyMatrix4(w.root.matrixWorld).project(rig.camera).x
   const [x,y,width]=marks[k/4]
   const u=320*(1+rig.lens.x),v=180*(1-rig.lens.y),a=320*(edge(.0675)-edge(-.0675))
   const frame=1314+k/4
   const d=['V0',frame,frame*1001/30000,k,x,y,width,u,v,a,Math.hypot(u-x,v-y),Math.abs(a-width),p.ads,180/Math.tan(r.camera.fov*Math.PI/360)]
   if(p.ads>.24){
    r.draw({...m.state,players:[p]},p,k/120,.001)
    const rad=r.uniform.radius.value.y*360,rx=r.uniform.reticle?.value.x,ry=r.uniform.reticle?.value.y
    d.push(rad/Math.tan(r.zoom.fov*Math.PI/360),rad,rx==null?u:rx*640,ry==null?v:(1-ry)*360,r.uniform.opacity.value)
   }else d.push('','','','',0)
   const j=k/4
   const windowH=[8,9,12,16,24,34,41,43,43,43]
   const planterH=[22,28,35,41,43,43]
   const cross=[[317,186],[319,185],[321,183],[319,181],[319,180]]
   d.push(windowH[j-3]??'',planterH[j-7]??'',...(cross[j-8]??['','']))
   out.push(d)
  }
  return out
 },marks)
 for(const d of results){assert.ok(d.slice(1).every(x=>x===''||Number.isFinite(x)));rows.push(d.map(f=>typeof f==='number'?+f.toFixed(4):f).join(','))}
 writeFileSync(process.argv[2]||'.cache/optic.csv',rows.join('\n')+'\n')
 for(const i of [10,11])console.log('metric',i,results.map(d=>d[i]).sort((a,b)=>a-b)[6])
}finally{await chrome.close()}
