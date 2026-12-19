import {test} from 'node:test'
import assert from 'node:assert/strict'
import {TickClock} from '../sim/clock.ts'
import {Commands} from '../sim/commands.ts'
import {K} from '../sim/tuning.ts'
import {player} from '../sim/controller.ts'
import {PreviousStep,between} from '../presentation/interpolate.ts'
import {Match} from '../sim/match.ts'

test('cutoffs include exact edges, short clicks survive, releases and swaps wait their turn',()=>{
 const a=new Commands()
 a.key(6,'Forward',true)
 a.key(8,'Fire',true)
 a.key(8.1,'Fire',false)
 a.key(14,'Forward',false)
 a.key(15,'Rifle',true)
 a.key(15.5,'Rifle',false)
 a.wheel(18,-1)
 a.key(19,'Aim',true)
 assert.equal(a.read(5,0,0).z,0)
 const b=a.read(8.1,0,0)
 assert.equal(b.z,1);assert.equal(b.press,K.fire);assert.equal(b.held,0);assert.equal(b.slot,-1)
 const c=a.read(14,0,0)
 assert.equal(c.z,0);assert.equal(c.press,0);assert.equal(c.slot,-1)
 assert.equal(a.read(16,0,0).slot,1)
 const d=a.read(18,0,1)
 assert.equal(d.held,0);assert.equal(d.slot,0)
 assert.equal(a.read(19,0,1).press,K.aim)
})
test('preview is immediate and idempotent, ADS is evaluated on consumption and pitch clamps per event',()=>{
 const a=new Commands()
 a.reset(1,0,0,0)
 a.mouse(6,10,1100,1,.7);a.mouse(10,10,-50,1,.7)
 assert.equal(a.view.yaw,1+.0215+.0215)
 assert.equal(a.view.pitch,-1.49+.1075)
 const before=a.read(4,0,0)
 assert.equal(before.yaw,1)
 const first=a.read(8.33,0,0)
 assert.equal(first.pitch,-1.49);assert.equal(first.yaw,1+.0215)
 const preview={...a.present(1,1)}
 for(let i=0;i<20;i++)assert.deepEqual(a.present(1,1),preview)
 const second=a.read(16.667,1,1)
 assert.equal(second.yaw,preview.yaw)
 assert.equal(second.pitch,preview.pitch)
 assert.ok(Math.abs(second.yaw-1-.0215-.0215*.7*.51)<1e-10)
 assert.deepEqual(a.present(1,1),preview)
})
test('toggles, reset, stale timestamps and high rate mouse input',()=>{
 const a=new Commands()
 a.key(0,'Sprint',true,true);a.key(10,'Sprint',false,true)
 assert.equal(a.read(14,0,0).held,K.run)
 a.key(16,'Sprint',true,true)
 assert.equal(a.read(17,0,0).held,0)
 a.key(18,'Fire',true);a.key(17.9,'Fire',false)
 assert.equal(a.read(18,0,0).held,0)
 for(let j=0;j<400;j++)a.mouse(20+j*.125,1,0,1,1)
 a.read(31,0,0)
 assert.ok(Math.abs(a.present(0,0).yaw-400*.00215)<1e-9)
 a.key(71,'Left',true);a.wheel(72,1);a.key(73,'Reload',true)
 a.reset(2,-.1,0,0)
 assert.deepEqual(a.read(78,0,0),{seq:5,held:0,press:0,slot:-1,x:0,z:0,yaw:2,pitch:-.1})
})
test('a tab stall advances at most 15 ticks, discards old time and never integrates backwards',()=>{
 const clock=new TickClock(),ticks:number[]=[]
 let last=0
 clock.reset(240)
 clock.advance(244,()=>assert.fail())
 clock.advance(1244,(time,final)=>{ticks.push(time);if(final)last++})
 assert.equal(ticks.length,15);assert.equal(last,1)
 assert.ok(Math.abs(ticks[14]-1240)<1e-7)
 assert.ok(Math.abs(clock.alpha-.48)<1e-8)
 assert.equal(clock.dropped,.875)
 clock.advance(1233,()=>assert.fail())
 clock.reset(7000)
 assert.equal(clock.alpha,0)
 clock.advance(7008,()=>assert.fail())
})
test('render history respects life and angle wrap, keeps current actions and leaves the simulation untouched',()=>{
 const prior={...player(0),yaw:Math.PI-.03}
 const now={...player(0),x:.2,yaw:-Math.PI+.03,ads:1}
 const pose=between(prior,now,.5)
 assert.equal(pose.x,.1)
 assert.ok(Math.abs(pose.yaw-Math.PI)<1e-6)
 assert.equal(pose.ads,1)
 assert.equal(between(prior,{...now,life:1},.5).x,.2)
 assert.equal(between(prior,{...now,hp:0},.5).x,.2)
 const m=new Match(),history=new PreviousStep()
 history.capture(m.state)
 const p=m.state.players[0],x=p.x
 p.x+=.08;m.state.tick++
 assert.ok(Math.abs(history.present(m.state,.25).players[0].x-x-.02)<1e-10)
 assert.equal(p.x,x+.08)
 m.restart()
 assert.equal(history.present(m.state,0),m.state)
})
test('mixed frame and timer callbacks commit each cutoff once, including stale vsync stamps',()=>{
 function replay(times:number[]){
  const a=new Commands(),clock=new TickClock(),rows:number[][]=[]
  for(let i=0;i<5;i++){
   a.key(71+i*164,'Fire',true);a.key(72+i*164,'Fire',false)
   a.mouse(73+i*164,4,-2,1,.72)
  }
  a.key(245,'Forward',true);a.key(765,'Forward',false)
  clock.reset(0)
  for(const ms of times)clock.advance(ms,cut=>{
   const u=a.read(cut,0,0)
   rows.push([Math.round(cut*1e6),u.seq,u.press,u.held,u.z,u.yaw,u.pitch])
  })
  assert.equal(clock.dropped,0)
  assert.equal(rows.length,120)
  assert.equal(rows.filter(r=>r[2]&K.fire).length,5)
  return rows
 }
 const regular=Array.from({length:100},(_,i)=>(i+1)*10)
 const irregular=Array.from({length:10},(_,i)=>[24,28,48,43,72,96,96,100].map(t=>100*i+t)).flat()
 assert.deepEqual(replay(irregular),replay(regular))
})
test('foreground offline catch-up covers a slow render but remains bounded and drops pre-unlock time',()=>{
 const clock=new TickClock(),cuts:number[]=[]
 const step=(cut:number)=>{cuts.push(cut)}
 clock.reset(100)
 clock.advance(469,step,true)
 assert.equal(cuts.length,44);assert.equal(clock.dropped,0)
 clock.advance(1569,step,true)
 assert.equal(cuts.length,104)
 assert.ok(Math.abs(clock.dropped-.6)<1e-6)
 assert.ok(cuts[44]>1069&&cuts[103]<=1569)
 clock.reset(5000)
 clock.advance(5008,step,true)
 assert.equal(cuts.length,104)
})
