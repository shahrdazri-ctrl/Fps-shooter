import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Seat} from '../server/seat.ts'
import {broadcast} from '../server/wire.ts'
import {Match} from '../sim/match.ts'
import {player} from '../sim/controller.ts'
import {idle,K,rules} from '../sim/tuning.ts'
test('a delayed press cannot repeat or enter a new life or a new round',()=>{
 const p=player(0),s=new Seat(p)
 const command={...idle,seq:1,held:K.fire,press:K.jump,slot:2}
 const batch={round:4,life:0,cmds:[command,command]}
 s.receive(batch,4,p,10)
 assert.equal(s.queue.length,1);assert.equal(s.ack,0)
 assert.deepEqual(s.next(p,10),command)
 assert.equal(s.ack,1)
 s.receive(batch,4,p,20)
 assert.equal(s.queue.length,0)
 assert.deepEqual(s.next(p,26),{...command,press:0,slot:-1})
 assert.equal(s.next(p,111).held,0)
 s.receive({...batch,cmds:[{...command,seq:2}]},5,p,120)
 assert.equal(s.next(p,122).held,0)
 s.receive({...batch,cmds:[{...command,seq:3}]},4,p,125)
 p.life++
 assert.equal(s.next(p,126).held,0)
 s.receive({...batch,cmds:[{...command,seq:4}]},4,p,127)
 assert.equal(s.queue.length,0)
})
test('release immediately drains held fire and queued movement without moving the camera',()=>{
 const p=player(0),s=new Seat(p)
 p.yaw=.31;p.pitch=-.6
 const data={round:1,life:0}
 const cmds=Array.from({length:60},(_,i)=>({...idle,z:1,held:K.fire,seq:i+1}))
 s.receive({...data,cmds},1,p,0)
 assert.equal(s.queue.length,32)
 assert.equal(s.next(p,1).seq,29)
 s.receive({...data,release:61},1,p,2)
 assert.deepEqual(s.next(p,3),{...idle,yaw:p.yaw,pitch:p.pitch})
 assert.equal(s.ack,61)
 s.receive({...data,cmds},1,p,4)
 assert.equal(s.queue.length,0)
})
test('invalid axes and slot selections leave movement and ammunition unchanged',()=>{
 const p=player(0),s=new Seat(p)
 const cmds=[{seq:1,z:NaN},{seq:2,x:1.01},{seq:3,yaw:Infinity},{seq:4,slot:.1},{seq:5,slot:3},{seq:5.2}].map(a=>({...idle,...a}))
 s.receive({round:1,life:0,cmds},1,p,10)
 assert.equal(s.queue.length,0);assert.equal(s.received,0)
 assert.equal(p.rounds[0],35)
})
test('two seats share the exact authoritative state, with only their own acknowledgements and queued effects',()=>{
 const m=new Match({...rules,size:1})
 const [p]=m.state.players
 m.emit('step',p)
 const old=m.events.splice(0)
 m.emit('shot',p)
 const write=broadcast(m.state,m.events)
 const a=JSON.parse(write(0,12,old)),b=JSON.parse(write(1,20))
 assert.deepEqual(a.s,b.s);assert.deepEqual(a.s,JSON.parse(JSON.stringify(m.state)))
 assert.equal(a.ack,12);assert.equal(b.ack,20)
 assert.deepEqual(a.events.map((e:{id:number})=>e.id),[1,2])
 assert.deepEqual(b.events.map((e:{id:number})=>e.id),[2])
})

test('a slow tab caps snapshots in flight, absorbs events and resumes from its receipt count',()=>{
 const m=new Match({...rules,size:1}),p=m.state.players[0],s=new Seat(p)
 s.sent=4
 assert.equal(s.waiting,true)
 s.accept(5);s.accept(-1);s.accept(.3)
 assert.equal(s.waiting,true)
 for(let i=0;i<170;i++)m.emit('step',p)
 s.defer(m.events)
 assert.equal(s.backlog.length,128)
 assert.equal(s.backlog[0].id,43)
 s.accept(2);s.accept(1)
 assert.equal(s.accepted,2)
 assert.equal(s.waiting,false)
 const packet=JSON.parse(broadcast(m.state,[])(p.id,10,s.backlog,++s.sent))
 assert.equal(packet.frame,5)
 assert.equal(packet.events.at(-1).id,170)
})
