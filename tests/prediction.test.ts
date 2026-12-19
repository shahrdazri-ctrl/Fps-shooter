import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Prediction} from '../net/prediction.ts'
import {Match} from '../sim/match.ts'
import {dt,idle,K,rules} from '../sim/tuning.ts'

function pair(){
 const m=new Match({...rules,size:1})
 for(const p of m.state.players)p.bot=false
 const r=new Prediction()
 const sync=(ack=0)=>r.receive({s:structuredClone(m.state),ack,events:structuredClone(m.events),id:0},m.state.tick*dt*1000)
 sync()
 return {m,r,sync}
}

test('preview flash has no impact, a replay cannot fire feedback twice and an acknowledgement adds the contact exactly once',()=>{
 const {m,r,sync}=pair()
 const u={...idle,seq:1,press:K.fire}
 r.predict(u)
 const [first]=r.events.splice(0)
 assert.equal(first.feedback,'predicted');assert.equal(first.to,undefined);assert.equal(first.hit,undefined)
 assert.equal(r.s!.players[0].rounds[0],34)
 assert.equal(m.state.players[0].rounds[0],35)
 sync()
 assert.equal(r.s!.players[0].rounds[0],34)
 assert.equal(r.events.length,0)
 m.step(new Map([[0,u]]))
 sync(1);sync(1)
 assert.equal(r.events.length,1)
 const e=r.events[0]
 assert.equal(e.feedback,'confirmed')
 assert.equal(e.shotId,first.shotId);assert.ok(e.to)
 assert.equal(r.pending.length,0)
 assert.equal(r.s!.players[0].rounds[0],34)
})

test('delayed partial acknowledgements reproduce the deterministic controller with a moving trigger and a swap',()=>{
 const {m,r,sync}=pair()
 const stream=Array.from({length:150},(_,i)=>({...idle,seq:i+1,x:i<70?.7:-.8,z:i<84?1:0,yaw:i*.003,
  held:i<43?K.fire|K.aim:0,press:i===53?K.reload:0,slot:i===88?2:-1}))
 let sent=0
 for(let tick=0;tick<stream.length;tick++){
  while(sent<Math.min(stream.length,tick+19))r.predict(stream[sent++])
  r.predict(stream[sent-1])
  const before=structuredClone(r.s!.players[0])
  m.step(new Map([[0,stream[tick]]]))
  if(tick%6===5){
   sync(tick+1)
   assert.deepEqual(r.s!.players[0],before)
   assert.equal(r.pending.length,sent-tick-1)
  }
 }
 assert.deepEqual(r.s!.players[0],m.state.players[0])
 assert.equal(r.s!.players[0].slot,2)
 const shots=r.events.filter(e=>e.feedback==='predicted')
 assert.ok(shots.length>=4)
 assert.deepEqual(shots.map(e=>e.shotId),r.events.filter(e=>e.feedback==='confirmed').map(e=>e.shotId))
})

test('old frames cannot undo a correction or leak movement through death or restart',()=>{
 const {m,r,sync}=pair(),[p,q]=m.state.players
 const old=structuredClone(m.state)
 for(let seq=1;seq<=70;seq++)r.predict({...idle,z:1,seq})
 assert.equal(r.pending.length,48)
 m.step(new Map());m.damage(p,q,500);sync(4)
 assert.equal(r.pending.length+r.send.length,0)
 r.receive({id:0,s:old,events:[],ack:0},0)
 assert.equal(r.s!.players[0].hp,0)
 m.spawn(p);sync(4)
 assert.equal(r.s!.players[0].life,2);assert.equal(r.s!.players[0].vz,0)
 r.predict({...idle,z:1,seq:71})
 m.restart();sync(4)
 assert.equal(r.pending.length+r.send.length,0)
 assert.equal(r.s!.players[0].life,1);assert.equal(r.events.length,0)
})

test('other players interpolate over the two tick stamps and skip discontinuities',()=>{
 const {m,r,sync}=pair()
 const [p,q]=m.state.players
 const x=q.x
 m.state.tick+=6;q.x+=1;sync()
 r.predict({...idle,seq:1,z:1})
 const view=r.render(75)
 assert.ok(Math.abs(view.players[1].x-x-.5)<1e-7)
 assert.notEqual(view.players[0].z,p.z)
 assert.equal(view.players[0],r.s!.players[0])
 m.state.tick++;q.x+=.3;m.damage(q,p,1000);sync()
 assert.equal(r.render(58.4).players[1].x,q.x)
})
