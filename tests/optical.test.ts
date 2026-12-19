import {test} from 'node:test'
import assert from 'node:assert/strict'
import {K,idle,guns,opticalPhase} from '../sim/tuning.ts'
import {control,player} from '../sim/controller.ts'
test('scope approaches the eye continuously without crossing axis or reversing zoom',()=>{
 let last=opticalPhase(0)
 for(let j=1;j<=2000;j++){
  const s=opticalPhase(j/2000)
  s.forEach((x,i)=>{
   assert.ok((x-last[i])*(i<2?-1:1)>=-1e-9)
   assert.ok(Math.abs(x-last[i])<.009)
  })
  last=s
 }
 assert.deepEqual(last.slice(0,2),[.5,.5])
 assert.ok(Math.abs(last[3]-guns[1].zoom)<1e-12)
 assert.ok(last[4]>last[3])
})
test('short taps on the rifle reverse along the optical path with no pose restart',()=>{
 const p=player(0)
 p.slot=1
 const f=()=>control(p,{...idle,held:K.aim})
 for(let j=0;j<30;j++)f()
 const a=opticalPhase(p.ads)
 control(p,idle)
 const b=opticalPhase(p.ads)
 f()
 const c=opticalPhase(p.ads)
 for(let i=2;i<=4;i++){
  assert.ok(c[i]>b[i]&&c[i]<a[i])
  assert.ok(a[i]-b[i]<.32)
 }
})
