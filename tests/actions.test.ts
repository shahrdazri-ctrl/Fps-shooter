import test from 'node:test'
import assert from 'node:assert/strict'
import {action,handling,cycle,abortTime} from '../sim/handling.ts'
import {control,player,type Cue} from '../sim/controller.ts'
import {dt,guns,idle,K} from '../sim/tuning.ts'
const make=(slot:number,n:number)=>{
 const p=Object.assign(player(0),{slot,x:-11,z:-7.13})
 p.rounds[slot]=n
 const cues:[Cue,number][]=[]
 let t=-1
 const tick=(press=0,to=-1)=>{
  t++
  control(p,{...idle,slot:to,press},e=>cues.push([e,t]))
 }
 return {p,cues,tick}
}
for(const [slot,g] of guns.entries()){
 const h=handling[slot]
 test(g.name+' transfers at one tick and shares animation markers for partial, empty and last reserve',()=>{
  for(const start of [0,2]){
   const {p,cues,tick}=make(slot,start)
   p.reserve[slot]=3
   tick(K.reload)
   const end=g.reload+(start?0:h.extra)
   const boundary=(s:number)=>Math.ceil((s-.0001)/dt)
   let t=0
   do{
    const q=action(p)
    assert.ok(Object.values(q).every(Number.isFinite))
    if(q.away>0)assert.equal(q.reach,1)
    assert.equal(p.rounds[slot],t>=boundary(g.insert)?start+3:start)
    assert.equal(p.reserve[slot]+p.rounds[slot],start+3)
    if(t===boundary(g.insert)){assert.equal(q.away,0);assert.equal(q.reach,1)}
    assert.equal(p.chamber[slot],!start&&t>=boundary(g.insert)&&t<boundary(h.close))
    tick();t++
   }while(p.reload&&t<420)
   assert.equal(t,boundary(end))
   const base=[['reload',0],['magOut',boundary(h.detach)],['present',boundary(h.present)],['seat',boundary(g.insert)]]
   if(!start)base.push(['bolt',boundary(h.close)])
   assert.deepEqual(cues,[...base,['grip',boundary(start?h.grip:end-.049)]])
  }
 })
 test(g.name+' aborts on either side of release, seating and closing without detaching a held magazine',()=>{
  for(const before of [true,false])for(const time of [h.detach,h.out,h.present,g.insert,h.close]){
   const n=time===h.close?0:2
   const {p,cues,tick}=make(slot,n)
   tick(K.reload)
   const steps=Math.ceil((time-.0001)/dt)-(before?1:0)
   for(let j=0;j<steps;j++)tick()
   const old=action(p),count=p.rounds[slot],reserved=p.reserve[slot]
   tick(0,(slot+1)%3)
   const now=action(p)
   for(const key of ['away','reach','pitch','bank','x','y','z'] as const)assert.equal(now[key],old[key])
   assert.equal(p.reload,0)
   for(let j=0;j<80;j++){
    const q=action(p)
    if(q.away>1e-6)assert.equal(q.reach,1)
    tick()
   }
   assert.equal(action(p).away,0);assert.equal(p.aborted,0)
   assert.equal(count,p.rounds[slot]);assert.equal(reserved,p.reserve[slot])
   assert.equal(count+reserved,n+g.res)
   assert.equal(cues.filter(([s])=>s==='seat').length,+!!(count>n))
  }
 })
 test(g.name+' queues one trigger edge while putting the original partial magazine back',()=>{
  const {p,tick,cues}=make(slot,3)
  tick(K.reload)
  while(p.reload<h.out)tick()
  tick(K.fire)
  assert.equal(p.rounds[slot],3);assert.ok(action(p).away>.98)
  for(let k=0;k<Math.ceil(1.5*abortTime/dt);k++)tick()
  assert.equal(p.rounds[slot],2)
  assert.equal(cues.filter(([s])=>s==='shot').length,1)
  assert.equal(p.reserve[slot],g.res)
 })
}
test('early reload waits for one ejection and return of bolt hand',()=>{
 const {p,cues,tick}=make(1,5)
 tick(K.fire);tick(K.reload)
 while(p.age<cycle.grip-dt)tick()
 assert.equal(p.reload,0);tick()
 assert.ok(p.reload>0)
 assert.deepEqual(cues.map(a=>a[0]),['shot','eject','bolt','reload'])
})
test('switching away mid-cycle and back resumes the action without a duplicate spent case',()=>{
 for(const steps of [5,36,73,94]){
  const {p,cues,tick}=make(1,5)
  tick(K.fire)
  for(let i=0;i<steps;i++)tick()
  tick(0,0)
  for(let i=0;i<49;i++)tick()
  tick(0,1)
  for(let i=0;i<49;i++)tick()
  assert.equal(p.slot,1)
  assert.ok(p.cycle>0)
  for(let i=0;i<150;i++)tick()
  assert.equal(cues.filter(([s])=>s==='eject').length,1)
  assert.equal(cues.filter(([s])=>s==='bolt').length,1)
  assert.equal(p.rounds[1],4)
 }
})
