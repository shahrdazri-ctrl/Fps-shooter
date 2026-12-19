import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../sim/match.ts'
import {eye} from '../sim/controller.ts'
import {candidates,exposure} from '../sim/spawn.ts'
import {rules} from '../sim/tuning.ts'
import {dist,line} from '../sim/nav.ts'
import {clear,support} from '../physics/world.ts'

test('repeated deaths pick a supported, unoccupied point at the lowest available exposure',()=>{
 const m=new Match(),s=m.state
 const points=candidates()
 assert.ok(points.length>18)
 assert.ok(new Set(points.map(({v})=>v.x+'_'+v.z)).size===points.length)
 for(let i=0;i<96;i++){
  const p=s.players[i%s.players.length]
  const others=s.players.filter(q=>q!==p)
  const free=points.slice()
  for(const q of others){
   const {v}=free.splice(Math.floor(m.rnd()*free.length),1)[0]
   Object.assign(q,v,{hp:100,age:m.rnd(),yaw:m.rnd()*6.28})
  }
  const cost=(v:typeof points[number]['v'])=>others.reduce((n,q)=>dist(v,q)<1.3?Infinity:n+(q.team!==p.team?exposure(v,q):0),0)
  const least=Math.min(...points.map(({v})=>cost(v)))
  const life=p.life
  m.damage(p,others[0],1000)
  s.tick+=13
  m.spawn(p)
  assert.equal(p.life,life+1)
  assert.ok(clear(p.x,p.y,p.z,p.h,.35))
  assert.ok(Math.abs(support(p.x,p.z,.15)-p.y)<1e-5)
  assert.ok(Number.isFinite(least))
  assert.equal(cost(p),least)
 }
})
test('duel respawn breaks the sightline to a waiting opponent',()=>{
 const m=new Match({...rules,size:1}),[p,q]=m.state.players
 assert.ok(line(eye(q),eye(p)))
 m.damage(p,q,1000)
 m.spawn(p)
 assert.equal(exposure(p,q),0)
})
test('a live grenade displaces an otherwise winning spawn',()=>{
 const m=new Match(),[p,q]=m.state.players
 const pick=(bomb=false)=>{
  m.seed=181
  m.recent=[]
  if(bomb)m.state.bombs=[{x:p.x,y:p.y+.07,z:p.z,v:{x:0,y:0,z:0},by:q.id,time:.35}]
  m.spawn(p)
  return {x:p.x,y:p.y,z:p.z}
 }
 const v=pick()
 assert.deepEqual(pick(),v)
 const w=pick(true)
 assert.ok(dist(v,w)>=6||!line(m.state.bombs[0],eye(p)))
})
