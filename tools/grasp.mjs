// node tools/grasp.mjs
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
const chrome=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']})
try{
 const page=await chrome.newPage()
 await page.route('**/grasp.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Rig sweep</title>'}))
 await page.goto((process.env.URL||'http://127.0.0.1:5173')+'/grasp.html')
 const results=await page.evaluate(async ()=>{
  const {ViewRig}=await import('/presentation/rig.ts')
  const {player}=await import('/sim/controller.ts')
  const {guns}=await import('/sim/tuning.ts')
  const {handling,action}=await import('/sim/handling.ts')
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
   Object.assign(p,{slot,stride:k*Math.PI/60,vz:move==='sprint'?-6.25:0,rush:+(move==='sprint'),reload:move==='load'?k/120*(guns[slot].reload+handling[slot].extra):0,empty:true,ads:move==='aim'?k/120:0,age:move==='bolt'?k/120:8,slide:move==='roll'?k*.0045:0})
   rig.lag.set(0,0,0);rig.update(p,1/120,k/120,.76,0)
   rig.scene.updateMatrixWorld(true)
   for(const arm of rig.arms){
    const {elbow,wrist,side,bones}=arm
    const effector=bones[1].localToWorld(wrist.clone().set(0,0,.314))
    const joint=bones[0].localToWorld(wrist.clone().set(0,0,.335))
    const tip=arm.tips.map((v,i)=>arm.knuckles[i*3+3].localToWorld(v.clone()))
    const err=Math.max(effector.distanceTo(wrist),joint.distanceTo(elbow),bones[2].getWorldPosition(joint).distanceTo(wrist))
    const w=rig.items[slot]
    const local=w.root.worldToLocal(arm.palm.position.clone())
    const magPin=w.mag.worldToLocal(arm.palm.position.clone())
    const gap=side<0&&action(p).reach===1?magPin.distanceTo(local.clone().set(-.003,slot===2?-.146:-.081,0)):null
    const trigger=side>0&&!action(p).draw?local.distanceTo(w.grip):null
    const muzzle=projected(rig.muzzle.clone()),frontGrip=projected(w.root.localToWorld(local.set(0,-.137,-.275)))
    const pin=projected(w.mag.getWorldPosition(local))
    const shoulder=arm.shoulder.toArray(),fore=arm.bones[2].quaternion.toArray()
    out.push({slot,move,k,side,err,gap,trigger,shoulder,fore,pin,muzzle,frontGrip,reach:arm.reach,angle:arm.bend,thumb:projected(tip[4]),fingers:tip.slice(0,4).map(projected),wrist:projected(wrist.clone())})
   }
  }
  return out
 })
 assert.ok(results.every(row=>row.err<.000001&&Number.isFinite(row.angle)&&row.fingers.flat().every(Number.isFinite)))
 for(const key of ['trigger','gap']){
  const errors=results.map(r=>r[key]).filter(n=>n!==null)
  assert.ok(errors.length>50&&Math.max(...errors)<1e-6)
  console.log(key,errors.length,'largest gap (m)',Math.max(...errors))
 }
 const carry=results.filter(row=>row.slot===1&&row.move==='sprint'&&row.side===-1)
 for(const [index,frame,u,v] of [[30,40,486,115],[60,48,447,56]]){
  const row=carry[index]
  row.frame=frame;row.delta=Math.hypot(row.thumb[0]-u,row.thumb[1]-v)
  assert.ok(row.delta<=19.2)
  console.log(frame,row.thumb,row.wrist,row.delta.toFixed(2))
 }
 let turn=0
 for(const [i,row] of results.entries()){
  const last=results[i-2]
  if(row.k===0||!last)continue
  const cos=row.fore.reduce((sum,g,k)=>sum+g*last.fore[k],0)
  turn=Math.max(turn,2*Math.acos(Math.min(1,Math.abs(cos)))*180/Math.PI)
 }
 const wrist=Math.max(...results.map(row=>row.angle*180/Math.PI))
 console.log('Maximum bend, adjacent cuff rotation (degrees)',wrist,turn)
 assert.ok(wrist<80&&turn<20)
 const fit=results.find(row=>row.slot===0&&row.move==='load'&&row.side===-1&&row.k===68)
 console.log('V1 7194 muzzle and handle',fit.muzzle,fit.frontGrip)
 assert.ok(Math.hypot(fit.muzzle[0]-340,fit.muzzle[1]-169)<19.2)
 assert.ok(Math.hypot(fit.frontGrip[0]-329,fit.frontGrip[1]-246)<19.2)
 mkdirSync('.cache',{recursive:true})
 console.log('Samples',results.length,'worst end gap (m)',Math.max(...results.map(row=>row.err)))
 writeFileSync(process.argv[2]||'.cache/grasp.json',JSON.stringify(results))
}finally{await chrome.close()}
