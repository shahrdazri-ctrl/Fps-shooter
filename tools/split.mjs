// Profile the same poses with synchronized readback. Do not compare
// the absolute times to presented frames or to a physical GPU timer.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {writeFileSync,mkdirSync} from 'node:fs'
const dir=process.argv[2]||'.cache/split'
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
 const page=await b.newPage({viewport:{width:1920,height:1080}})
 const failures=[]
 page.on('pageerror',e=>failures.push(String(e)))
 page.on('console',m=>{if(m.type()==='error')failures.push(m.text().slice(0,600))})
 await page.goto(process.env.URL||'http://127.0.0.1:5173')
 await page.waitForFunction(()=>window.parallax)
 const result=await page.evaluate(async({passes,quality,count})=>{
  const a=window.parallax;a.freeze(true);await a.lightmap
  const r=a.render,renderer=r.renderer,gl=renderer.getContext(),pixel=new Uint8Array(4),world=r.world.scene
  a.prefs.quality=quality;r.resize()
  const m=a.local(),inputs=new Map(),samples=[]
  m.seed=9742;m.restart();m.state.players[0].bot=true
  for(const tick of [20,375,568,925,1713,2501]){
   while(m.state.tick<tick){m.step(inputs);m.events.length=0}
   samples.push(structuredClone(m.state))
  }
  const simple=world.children.find(c=>c.isMesh&&c.material.isMeshBasicMaterial).material.clone()
  simple.map=null;simple.vertexColors=true
  const details={},stats=[],names=new Map()
  let marker=false,rendered=0
  for(const mesh of world.children)if(mesh.isMesh){
   names.set(mesh,mesh.name)
   mesh.onBeforeRender=()=>{
    if(!marker)return
    const k=names.get(mesh),d=details[k]??={tris:0,seen:0}
    const g=mesh.geometry
    d.tris+=Math.min(g.drawRange.count,g.index?.count??g.attributes.position.count)/3
    d.seen++
   }
  }
  const draw=(s,pass,index,record)=>{
   const p=s.players.find(q=>q.hp)
   world.visible=pass!=='actors'&&pass!=='rig'
   r.scene.overrideMaterial=pass==='flat'?simple:null
   const isolated=pass==='world'||pass==='flat'
   const state=isolated||pass==='rig'?{...s,players:[{...p,id:0}],bombs:[]}:s
   const actor=state.players.length===1?state.players[0]:p
   r.rig.scene.visible=pass==='full'||pass==='rig'
   marker=pass==='full'&&record
   const start=performance.now()
   r.draw(state,actor,s.tick/120,1/60)
   const submit=performance.now()-start
   gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
   const elapsed=performance.now()-start
   const {calls,triangles}=renderer.info.render
   if(record){
    if(marker)rendered++
    stats.push({pass,index,elapsed,submit,calls,triangles,actors:r.actors.filter(q=>q.root.visible).length,x:actor.x,z:actor.z})
   }
   marker=false
  }
  for(const pass of passes)draw(samples[0],pass,0,false)
  for(let rep=0;rep<count;rep++)for(let j=0;j<samples.length;j++){
   for(let k=0;k<passes.length;k++)draw(samples[j],passes[(k+j+rep)%passes.length],j,true)
  }
  return {width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,err:gl.getError(),rendered,details,stats}
 },{passes:(process.env.PASSES||'full,world,flat,rig,actors').split(','),quality:process.env.QUALITY||'Low',count:Number(process.env.COUNT||2)})
 writeFileSync(dir+'/split.json',JSON.stringify(result,null,2))
 assert.deepEqual(failures,[])
 assert.equal(result.err,0)
 console.log(result.width,result.height,result.err)
 for(const pass of new Set(result.stats.map(s=>s.pass))){
  const rows=result.stats.filter(s=>s.pass===pass)
  const percentile=(key,q)=>rows.map(r=>r[key]).sort((a,b)=>a-b)[Math.floor(rows.length*q)]
  const avg=key=>rows.reduce((n,r)=>n+r[key],0)/rows.length
  console.log(pass,rows.length,...[percentile('elapsed',.5),percentile('elapsed',.95),percentile('submit',.5),avg('calls'),avg('triangles')].map(n=>+n.toFixed(2)))
 }
 const tris=Object.entries(result.details).map(([key,v])=>[key,Math.round(v.tris/Math.max(1,result.rendered))])
 console.log('mean world triangles',tris.reduce((s,t)=>s+t[1],0),tris.sort((a,b)=>b[1]-a[1]).slice(0,12))
}finally{await b.close()}
