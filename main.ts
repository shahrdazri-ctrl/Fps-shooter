import {Match,type State} from './sim/match.ts'
import {dt,idle,rules} from './sim/tuning.ts'
import {Render} from './presentation/render.ts'
import {drawHUD} from './presentation/hud.ts'
import {audio,sound} from './presentation/sound.ts'
import {bind,el,input,game,locked,prefs,look,clearInput,held} from './presentation/input.ts'
import {Remote} from './net/remote.ts'
import {cameras,room} from './map/measurements.ts'
import {bounceWeight,directWeight,lightmap} from './presentation/lighting.ts'
import {aim} from './sim/controller.ts'
import {ray} from './physics/world.ts'
const render=new Render()
let local=new Match(),remote:Remote|undefined
let freeze=false
let active=false,bank=0,then=performance.now(),dropped=0,life=-1,round=-1
let free=false,finished=false,restarting=false
const frames:number[]=[]
function home(){
 remote?.close();remote=undefined;active=false;finished=false;free=false;restarting=false
 local=new Match();clearInput();menu()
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
  life=-1;round=-1
  if(online){
   remote=new Remote(()=>{home();if(locked)document.exitPointerLock();el('note').textContent='Server unavailable. Play locally or join again.'})
  }else local=new Match({...rules,size:prefs.team,limit:prefs.limit})
 }
 active=true;el('note').textContent=''
 audio();void game.requestPointerLock()?.catch(()=>menu())
}
bind(()=>{then=performance.now();bank=0;render.resize();menu()})
el('play').onclick=()=>start(false)
el('online').onclick=()=>start(true)
el('quit').onclick=home
el('restart').onclick=()=>{
 if(remote){restarting=true;remote.socket.send('{"restart":true}')}
 else local.restart()
 finished=false;if(!remote)round=-1;start(false)
}
function current():State{return remote?.s??local.state}
function select(i:number){
 const [,x,y,z,yaw,pitch]=cameras[i]
 free=true;look.yaw=yaw;look.pitch=pitch
 render.camera.position.set(x,y,z);render.camera.fov=prefs.fov
 render.camera.rotation.set(pitch,-yaw,0,'YXZ')
}
function debugKeys(e:KeyboardEvent){
 if(!locked)return
 if(e.code==='F2'){e.preventDefault();free=!free;if(free)select(0)}
 if(e.code==='F3'){e.preventDefault();render.world.debug.visible=!render.world.debug.visible}
 if(free&&e.code.startsWith('Digit'))select(Number(e.code.slice(-1)))
}
if(import.meta.env.DEV)window.addEventListener('keydown',debugKeys)
function run(now:number){
 if(freeze){requestAnimationFrame(run);return}
 const elapsed=Math.max(0,(now-then)/1000)
 then=now
 if(active&&locked&&frames.length<60000)frames.push(elapsed*1000)
 const seconds=Math.min(.125,elapsed)
 if(active&&locked)dropped+=elapsed-seconds
 const id=remote?.id??0,state=current()
 if(id<0){requestAnimationFrame(run);return}
 if(!active&&render.width===innerWidth&&render.height===innerHeight&&render.last>0){requestAnimationFrame(run);return}
 if(state.players[id].life!==life||round!==state.round){
  const p=state.players[id];life=p.life;round=state.round;look.yaw=p.yaw;look.pitch=p.pitch
  clearInput();finished=false;restarting=false;menu()
 }
 if(state.over&&!finished&&!restarting){
  finished=true;document.exitPointerLock();menu()
 }
 if(!state.over&&active&&locked&&!free){
  bank+=seconds
  while(bank>=dt){
   const u=input(now-bank*1000+dt*1000)
   if(remote)remote.predict(u)
   else local.step(new Map([[id,u]]))
   bank-=dt
  }
  remote?.flush()
 }else if(remote?.s&&!locked){
  remote.predict({...idle,seq:input(now).seq,yaw:look.yaw,pitch:look.pitch})
  remote.flush()
 }
 const s=remote?.render(now)??state,actor=s.players[id]
 const p=locked&&!free&&actor.hp?{...actor,yaw:look.yaw,pitch:look.pitch}:actor
 look.ads=p.ads;look.slot=p.slot
 const events=(remote??local).events.splice(0)
 if(locked){sound(events,p);render.effects(events,p)}
 if(free&&locked){
  const c=render.camera,k=seconds*4,u=input(now)
  c.rotation.set(look.pitch,-look.yaw,0,'YXZ');c.translateZ(-k*u.z);c.translateX(k*u.x)
  c.position.y+=k*(+held.has('Jump')-+held.has('Crouch'))
 }
 if(!active){p.yaw=1.998;p.pitch=-.038}
 render.draw(s,p,now/1000,seconds,free)
 drawHUD(s,p,seconds,events,active&&locked&&!free?(remote?'LIVE  /  '+s.tick:'LOCAL  /  TDM'):'')
 if(free&&locked){
  const c=render.camera,hit=ray(c.position,aim(look.yaw,look.pitch))
  const h=el<HTMLCanvasElement>('hud').getContext('2d')!
  h.fillStyle='white';h.fillText(room(c.position.x,c.position.z)+'  '+(hit?.dist.toFixed(2)??'—')+' m',150,48)
 }
 requestAnimationFrame(run)
}
if(import.meta.env.DEV||import.meta.env.VITE_TEST==='1'){
 Object.assign(window,{parallax:{render,audio,sound,lightmap,cameras,drawHUD,freeze:(v:boolean)=>freeze=v,local:()=>local,remote:()=>remote,current,frames,prefs,look,select,active:()=>active,locked:()=>locked,dropped:()=>dropped,lighting:(direct:number,bounce:number)=>{directWeight.value=direct;bounceWeight.value=bounce},exitCam:()=>{free=false}}})
}
lightmap.then(()=>{render.last=0})
menu();requestAnimationFrame(run)
