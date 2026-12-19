import {reflections,sources} from './presentation/reflection.ts'
import {Match,type State,type Event as SimEvent} from './sim/match.ts'
import {TickClock} from './sim/clock.ts'
import {PreviousStep} from './presentation/interpolate.ts'
import {rules,type Input} from './sim/tuning.ts'
import {Render} from './presentation/render.ts'
import {drawHUD} from './presentation/hud.ts'
import {audio,sound,soundStats,resetSound} from './presentation/sound.ts'
import {bind,el,input,game,locked,prefs,look,clearInput,held,commands} from './presentation/input.ts'
import {Remote} from './net/remote.ts'
import {cameras,comparisonFov,room} from './map/measurements.ts'
import {bounceWeight,directWeight,lightmap} from './presentation/lighting.ts'
import {aim} from './sim/controller.ts'
import {ray} from './physics/world.ts'
const render=new Render()
let local=new Match(),remote:Remote|undefined
let freeze=false,menuFrame=false
let active=false,then=performance.now(),life=-1,round=-1,selected=0
const clock=new TickClock(),previous=new PreviousStep()
let free=false,finished=false,restarting=false
const frames:number[]=[]
const sampled=new Map<number,Input>()
const visual:SimEvent[]=[]
let lastService=0,timer=0
function home(){
 remote?.close();remote=undefined;active=false;finished=false;free=false;restarting=false
 local=new Match();menuFrame=false;clearInput();menu()
}
function menu(){
 el('menu').hidden=locked
 el('online').hidden=active
 el('restart').hidden=!active||!!remote&&!remote.s?.over
 el('quit').hidden=!active
 el('play').hidden=finished
 el('play').innerHTML=(active?'RESUME':'PLAY')+' <span>»</span>'
 el('hint').textContent=finished?'Round complete   /   '+(remote?.s??local.state).scores.join('   –   '):active?'Esc to release the mouse':prefs.team+' per team   /   First to '+prefs.limit+'   /   Six minutes'
}
function start(online:boolean){
 if(!active){
  resetSound()
  life=-1;round=-1
  if(online){
   remote=new Remote(()=>{home();if(locked)document.exitPointerLock();el('note').textContent='Server unavailable. Play locally or join again.'})
  }else local=new Match({...rules,size:prefs.team,limit:prefs.limit})
 }
 active=true;el('note').textContent=''
 audio();void game.requestPointerLock()?.catch(()=>menu())
}
function syncLife(state:State,id:number){
 const p=state.players[id]
 if(p.life===life&&state.round===round)return
 if(round!==state.round)resetSound()
 life=p.life;round=state.round
 commands.reset(p.yaw,p.pitch,p.ads,p.slot)
 previous.clear();menuFrame=false
 finished=false;restarting=false;menu()
}
bind(captured=>{
 then=lastService=performance.now();clock.reset(then);previous.clear()
 visual.length=0
 window.clearInterval(timer)
 if(captured)timer=window.setInterval(()=>{
  const now=performance.now()
  if(!freeze&&active&&locked&&!free&&now-lastService>=16)service(now)
 },12)
 const id=remote?.id??0
 if(active&&id>=0)syncLife(current(),id)
 if(!captured&&remote?.s)remote.release(input(then).seq)
 render.resize();menuFrame=false;menu()
})
el('play').onclick=()=>start(false)
el('online').onclick=()=>start(true)
el('quit').onclick=home
el('restart').onclick=()=>{
 if(remote){restarting=true;remote.restart()}
 else local.restart()
 finished=false;if(!remote)round=-1;start(false)
}
function current():State{return remote?.s??local.state}
function select(i:number){
 const [,x,y,z,yaw,pitch]=cameras[i]
 free=true;selected=i;commands.reset(yaw,pitch,0,0)
 render.camera.position.set(x,y,z);render.camera.fov=comparisonFov(i)??prefs.fov
 render.camera.rotation.set(pitch,-yaw,0,'YXZ')
}
function debugKeys(e:KeyboardEvent){
 if(!locked)return
 if(e.code==='F2'){
  e.preventDefault();free=!free
  if(free)select(0)
  else {
   const p=current().players[remote?.id??0]
   if(p)commands.reset(p.yaw,p.pitch,p.ads,p.slot)
  }
  clock.reset(performance.now());previous.clear()
 }
 if(free&&e.code==='BracketRight')select((selected+1)%cameras.length)
 if(free&&e.code==='BracketLeft')select((selected+cameras.length-1)%cameras.length)
 if(e.code==='F3'){e.preventDefault();render.world.debug.visible=!render.world.debug.visible}
 if(free&&e.code.startsWith('Digit'))select(Number(e.code.slice(-1)))
}
if(import.meta.env.DEV)window.addEventListener('keydown',debugKeys)
// An overloaded GPU can leave requestAnimationFrame callbacks more than
// 125 ms apart while input, network and audio are still available. Both
// callbacks consume one monotonic bank. Only the display drains visuals.
function service(now:number){
 const id=remote?.id??0,state=current()
 if(id<0||state.over)return
 lastService=now
 syncLife(state,id)
 clock.advance(now,(cut,last)=>{
  if(state.over||remote&&remote.full)return
  const actor=state.players[id]
  const u=input(cut,actor.ads,actor.slot)
  if(remote)remote.predict(u)
  else{
   if(last)previous.capture(state)
   sampled.set(id,u)
   local.step(sampled)
   syncLife(state,id)
  }
 },!remote&&!document.hidden)
 remote?.flush()
 const source=(remote??local).events
 if(source.length){
  sound(source,state.players[id])
  for(const e of source)visual.push(e)
  source.length=0
  // Keep a bounded tail if presentation stops for an extended period.
  if(visual.length>2048)visual.splice(0,visual.length-2048)
 }
}
function run(now:number){
 if(freeze){requestAnimationFrame(run);return}
 const elapsed=Math.max(0,(now-then)/1000)
 then=now
 if(active&&locked&&frames.length<60000)frames.push(elapsed*1000)
 const seconds=Math.min(.125,elapsed)
 const id=remote?.id??0,state=current()
 if(id<0){requestAnimationFrame(run);return}
 if(!active&&render.width===innerWidth&&render.height===innerHeight&&render.last>0){requestAnimationFrame(run);return}
 syncLife(state,id)
 if(state.over&&!finished&&!restarting){
  finished=true;menuFrame=false;document.exitPointerLock();menu()
 }
 if(!state.over&&active&&locked&&!free)service(performance.now())
 // A static menu should not compete with acknowledgement of the next
 // round. Still drain network events and handle life changes above.
 if(!locked&&menuFrame&&render.last>0&&render.width===innerWidth&&render.height===innerHeight){
  if(remote)remote.events.length=0
  requestAnimationFrame(run);return
 }
 menuFrame=!locked
 const s=remote?.render(now)??(active&&locked&&!free?previous.present(state,clock.alpha):state)
 const actor=s.players[id]
 if(!free)commands.present(actor.ads,actor.slot)
 const p=locked&&!free&&actor.hp?{...actor,yaw:look.yaw,pitch:look.pitch}:actor
 const events=(remote??local).events.splice(0)
 if(locked&&events.length)sound(events,p)
 if(visual.length)events.unshift(...visual.splice(0))
 if(locked)render.effects(events,p)
 if(free&&locked){
  const c=render.camera,k=seconds*4,u=input(now,0,0)
  commands.present(0,0)
  c.rotation.set(look.pitch,-look.yaw,0,'YXZ');c.translateZ(-k*u.z);c.translateX(k*u.x)
  c.position.y+=k*(+held.has('Jump')-+held.has('Crouch'))
 }
 if(!active){p.yaw=1.998;p.pitch=-.038}
 render.draw(s,p,now/1000,seconds,free)
 drawHUD(s,p,seconds,events,active&&locked&&!free?(remote?'LIVE  /  '+s.tick:'LOCAL  /  TDM'):'')
 if(free&&locked){
  const c=render.camera,hit=ray(c.position,aim(look.yaw,look.pitch))
  const h=el<HTMLCanvasElement>('hud').getContext('2d')!
  h.fillStyle='white';h.fillText(selected+'  '+cameras[selected][0]+'   /   '+room(c.position.x,c.position.z)+'  '+(hit?.dist.toFixed(2)??'—')+' m',150,48)
 }
 requestAnimationFrame(run)
}
if(import.meta.env.DEV||import.meta.env.VITE_TEST==='1'){
 Object.assign(window,{parallax:{render,reflections,sources,audio,sound,soundStats,lightmap,cameras,drawHUD,freeze:(v:boolean)=>freeze=v,local:()=>local,remote:()=>remote,current,frames,prefs,look,select,active:()=>active,locked:()=>locked,dropped:()=>clock.dropped,lighting:(direct:number,bounce:number)=>{directWeight.value=direct;bounceWeight.value=bounce},exitCam:()=>{free=false}}})
}
lightmap.then(()=>{render.last=0})
menu();requestAnimationFrame(run)
