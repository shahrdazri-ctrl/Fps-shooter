import test from 'node:test'
import assert from 'node:assert/strict'
import {control,player} from '../sim/controller.ts'
import {idle,K,rules} from '../sim/tuning.ts'
import {Match} from '../sim/match.ts'
const carbine=()=>Object.assign(player(0),{x:-9,z:-7})
test('trigger buffers an edge, last round, dry fire, empty reload seat and bolt',()=>{
 const p=carbine(),events:string[]=[]
 p.rounds[0]=1
 const step=(press=0)=>control(p,{...idle,press},e=>events.push(e))
 step(K.fire)
 for(let i=0;i<12;i++)step()
 step(K.fire);step(K.reload)
 for(let i=0;i<145;i++)step()
 assert.ok(p.reload&&p.rounds[0]===35)
 for(let i=0;i<109;i++)step()
 assert.equal(p.reload,0)
 assert.deepEqual(events,['shot','dry','reload','magOut','present','seat','bolt','grip'])
})
test('semi automatic waits for trigger release and cycling, rapid taps survive cooldown',()=>{
 const p=carbine();p.slot=2
 for(let i=0;i<150;i++)control(p,{...idle,held:K.fire,press:[0,9,144].includes(i)?K.fire:0})
 assert.equal(p.rounds[2],9)
 const bolt=carbine();bolt.slot=1
 for(let i=0;i<130;i++)control(bolt,{...idle,held:K.fire,press:[0,9,127].includes(i)?K.fire:0})
 assert.equal(bolt.rounds[1],3)
})
test('death interrupts reload, no stale transfer, two clean restarts, no duplicate event ids',()=>{
 const m=new Match({...rules,size:1})
 for(const p of m.state.players)p.bot=false
 const [p,q]=m.state.players
 p.rounds[0]=8
 m.step(new Map([[0,{...idle,press:K.reload}]]))
 assert.ok(p.reload)
 m.damage(p,q,100)
 for(let i=0;i<310;i++)m.step(new Map())
 assert.equal(p.life,2);assert.equal(p.hp,100);assert.ok(!p.reload)
 assert.ok(!m.events.some(e=>e.type==='seat'))
 assert.equal(m.events.length,new Set(m.events.map(e=>e.id)).size)
 for(let r=0;r<2;r++){
  m.state.scores[0]=m.state.limit
  m.step(new Map());assert.ok(m.state.over);m.restart()
  assert.equal(m.state.tick,0);assert.equal(m.state.over,false);assert.deepEqual(m.state.scores,[0,0])
 }
})
test('aimed ray sees above lip but physical muzzle is obstructed',()=>{
 const m=new Match({...rules,size:1}),[p,q]=m.state.players
 Object.assign(p,{x:-15.105,y:0,z:-8.12,stance:1,want:1,eye:1.07,h:1.24,bot:false,ads:1,yaw:Math.PI/2})
 Object.assign(q,{x:-13.415,y:0,z:-8.12,bot:false})
 m.step(new Map([[0,{...idle,held:K.aim,press:K.fire,yaw:Math.PI/2}]]))
 assert.equal(q.hp,100);assert.equal(m.events.find(e=>e.type==='shot')?.material,'wood')
})
test('chamber must close after an empty swap, a partial reload can be interrupted',()=>{
 const p=carbine()
 p.rounds[0]=0
 control(p,{...idle,press:K.reload})
 for(let j=0;j<143;j++)control(p,idle)
 assert.ok(p.chamber[0])
 control(p,{...idle,held:K.fire})
 assert.equal(p.rounds[0],35)
 control(p,{...idle,slot:2})
 for(let j=0;j<65;j++)control(p,idle)
 control(p,{...idle,slot:0})
 for(let j=0;j<47;j++)control(p,idle)
 assert.ok(p.chamber[0]&&p.reload)
 for(let j=0;j<36;j++)control(p,{...idle,held:K.fire})
 assert.equal(p.chamber[0],false);assert.equal(p.rounds[0],34)
 const q=carbine()
 q.rounds[0]=7
 control(q,{...idle,press:K.reload})
 for(let i=0;i<142;i++)control(q,idle)
 control(q,{...idle,press:K.fire})
 assert.equal(q.reload,0);assert.equal(q.rounds[0],34)
})
