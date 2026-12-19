// Paused 120 Hz replays. Points mark the apparent center and width of
// the rear sight. V1 7098–7107 is held out from the fit.
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const takes=[
 ['still',6828,[[433,184,56]]],
 ['raise',7028,[[441,202,58],[405,203,47],[356,195,44],[337,180,49],[326,176,56],[318,178,70],[317,178,105],[308,178,101]]],
 ['fire',7034,[[318,178,105],[308,178,101],[310,183,72],[310,178,93],[305,180,101],[308,179,90],[313,178,97],[315,177,91],[319,174,89],[319,174,90],[325,173,80],[318,173,94],[318,171,105]]],
 ['release',7047,[[327,168,86],[390,217,72],[402,217,69],[407,214,68],[409,208,62],[436,201,65],[449,201,71]]],
 ['slide',7098,[[354,242,43],[343,199,39],[330,192,42],[324,187,39],[319,183,41],[323,183,60],[326,184,70],[321,182,73],[318,183,106],[316,180,110]]]
]
const rows=['source,frame,pts_s,action,local_tick,ref_u,ref_v,ref_w,sim_u,sim_v,sim_w,center_error_px,width_error_px,aim,world_f_px,rig_range_m']
const chrome=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
 const page=await chrome.newPage({viewport:{width:640,height:360}})
 page.on('pageerror',console.error)
 await page.goto(process.env.URL||'http://127.0.0.1:5173')
 await page.waitForFunction(()=>window.parallax)
 const results=await page.evaluate(async takes=>{
  const api=window.parallax
  api.freeze(true);await api.lightmap
  const m=api.local(),r=api.render,rig=r.rig
  return takes.map(([action,frame,marks])=>{
   m.seed=9742;m.restart()
   const p=m.state.players[0],yaw=Math.PI/2
   for(const q of m.state.players){q.bot=false;if(q!==p){q.hp=0;q.dead=10000}}
   const slide=action==='slide',release=action==='release',fire=action==='fire'
   Object.assign(p,{x:-11,z:-7.13,yaw,bodyYaw:yaw,ads:+(release||fire),vx:slide?8.1:0,rush:+slide,sprint:slide,eye:slide?1.435:1.62})
   rig.lag.set(0,0,0);rig.prevYaw=yaw;rig.prevPitch=0
   const out=[]
   for(let k=slide?-8:fire?-4:0;k<marks.length*4-3;k++){
    // V1 7096 is the first frame lowering from high carry. The
    // first unobscured lens is 7098, after six inferred ticks of aim.
    const held=fire?3:slide?(k<=-6?0:2):action==='raise'&&k>0?2:release&&k===0?2:0
    m.step(new Map([[0,{seq:k+12,held,press:k===-8?256:0,x:0,z:slide?1:0,yaw,pitch:0,slot:-1}]]))
    r.positionCamera(p);rig.update(p,1/120,(k+8)/120,1,0,r.camera)
    if(k<0||k%4)continue
    const w=rig.items[0]
    const edge=d=>rig.lens.clone().set(d,w.h,.016).applyMatrix4(w.root.matrixWorld).project(rig.camera).x
    const [x,y,width]=marks[k/4]
    const u=320*(1+rig.lens.x),v=180*(1-rig.lens.y),a=320*(edge(.034)-edge(-.034))
    out.push(['V1',frame+k/4,(frame+k/4)/30,action,k,x/640,y/360,width/640,u/640,v/360,a/640,
     Math.hypot(u-x,v-y),Math.abs(a-width),p.ads,180/Math.tan(r.camera.fov*Math.PI/360),-w.root.position.z])
   }
   return out
  })
 },takes)
 for(const data of results){
  const med=k=>data.map(d=>d[k]).sort((a,b)=>a-b)[Math.floor(data.length/2)]
  console.log(data[0][3],data.map(d=>[Math.round(d[8]*640),Math.round(d[9]*360),Math.round(d[10]*640)].join('/')).join(' '),
    'middle',med(11).toFixed(2),med(12).toFixed(2))
  for(const d of data){assert.ok(d.slice(4).every(Number.isFinite));rows.push(d.map(f=>typeof f==='number'?+f.toFixed(6):f).join(','))}
 }
 writeFileSync(process.argv[2]||'.cache/compact.csv',rows.join('\n')+'\n')
}finally{await chrome.close()}
