// node tools/grasp.mjs
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const chrome=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']})
try{
 const page=await chrome.newPage()
 await page.route('**/grasp.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Rig sweep</title>'}))
 await page.goto((process.env.URL||'http://127.0.0.1:5173')+'/grasp.html')
 const results=await page.evaluate(async ()=>{
  const {ViewRig}=await import('/presentation/rig.ts')
  const {player}=await import('/sim/controller.ts')
  const {guns}=await import('/sim/tuning.ts')
  const rig=new ViewRig(),p=player(0),out=[]
  rig.camera.aspect=16/9
  rig.camera.updateProjectionMatrix()
  function projected(v){
   v.project(rig.camera)
   return [Math.round(320+v.x*320),Math.round(180-v.y*180)]
  }
  Object.assign(p,{x:-11,z:-7.13,yaw:0,bodyYaw:0,pitch:0})
  rig.prevYaw=0;rig.prevPitch=0

  for(const slot of [1,0,2])for(const move of ['sprint','load','aim','bolt','roll'])for(let k=0;k<=120;k++){
   Object.assign(p,{slot,stride:k*Math.PI/60,vz:move==='sprint'?-6.25:0,rush:+(move==='sprint'),reload:move==='load'?k/120*(guns[slot].reload+.26):0,empty:true,ads:move==='aim'?k/120:0,age:move==='bolt'?k/120:8,slide:move==='roll'?k*.005:0})
   rig.lag.set(0,0,0);rig.update(p,1/120,k/120,.76,0)
   rig.scene.updateMatrixWorld(true)
   for(const arm of rig.arms){
    const {elbow,wrist,side,bones}=arm
    const effector=bones[1].localToWorld(wrist.clone().set(0,0,.314))
    const joint=bones[0].localToWorld(wrist.clone().set(0,0,.335))
    const tip=arm.tips.map((v,i)=>arm.knuckles[i*3+3].localToWorld(v.clone()))
    const err=Math.max(effector.distanceTo(wrist),joint.distanceTo(elbow),bones[2].getWorldPosition(joint).distanceTo(wrist))
    out.push({slot,move,k,side,err,reach:arm.reach,angle:arm.bend,thumb:projected(tip[4]),fingers:tip.slice(0,4).map(projected),wrist:projected(wrist.clone())})
   }
  }
  return out
 })
 assert.ok(results.every(row=>row.err<.000001&&Number.isFinite(row.angle)&&row.fingers.flat().every(Number.isFinite)))
 const carry=results.filter(row=>row.slot===1&&row.move==='sprint'&&row.side===-1)
 for(const [index,frame,u,v] of [[30,40,486,115],[60,48,447,56]]){
  const row=carry[index]
  row.frame=frame;row.delta=Math.hypot(row.thumb[0]-u,row.thumb[1]-v)
  assert.ok(row.delta<=19.2)
  console.log(frame,row.thumb,row.wrist,row.delta.toFixed(2))
 }
 console.log('Samples',results.length,'worst end gap (m)',Math.max(...results.map(row=>row.err)))
 writeFileSync(process.argv[2]||'.cache/grasp.json',JSON.stringify(results))
}finally{await chrome.close()}
