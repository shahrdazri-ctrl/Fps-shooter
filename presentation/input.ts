import {K,tune,type Input} from '../sim/tuning.ts'
import {clamp} from '../physics/world.ts'
export const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
export const game=el<HTMLCanvasElement>('game')
const defaults={sens:1,zoom:.72,fov:tune.fov,motion:.76,volume:.46,flash:.85,map:true,toggle:false,sprint:false,quality:'Balanced',team:6,limit:50}
export const prefs:typeof defaults={...defaults,...JSON.parse(localStorage.getItem('parallax.settings')||'{}')}
const bindings:Record<string,string>={Forward:'KeyW',Back:'KeyS',Left:'KeyA',Right:'KeyD',Sprint:'ShiftLeft',Jump:'Space',Crouch:'KeyC',Prone:'ControlLeft',Reload:'KeyR',Throw:'KeyG',Slide:'KeyX',Dive:'KeyV',Carbine:'Digit1',Rifle:'Digit2',Pistol:'Digit3',Score:'Tab',Fire:'Mouse0',Aim:'Mouse2',...JSON.parse(localStorage.getItem('parallax.keys')||'{}')}
const flags:Record<string,number>={Sprint:K.run,Jump:K.jump,Crouch:K.low,Prone:K.prone,Reload:K.reload,Throw:K.throw,Slide:K.slide,Dive:K.dive,Fire:K.fire,Aim:K.aim}
let rebind=''
export let locked=false
export const held=new Set<string>()
const buffer:{time:number,key:number}[]=[]
export const look={yaw:1.53,pitch:0,ads:0,slot:0}
let seq=0,slot=-1
function binding(key:string){
 const target=Object.keys(bindings).find(k=>bindings[k]===key)
 if(target)bindings[target]=bindings[rebind]
 bindings[rebind]=key;rebind=''
 localStorage.setItem('parallax.keys',JSON.stringify(bindings));list()
}
function list(){
 el('keys').replaceChildren()
 for(const [k,key] of Object.entries(bindings)){
  const line=document.createElement('label'),b=document.createElement('button')
  line.textContent=k;b.textContent=key;b.onclick=()=>{rebind=k;b.textContent='Press a key'}
  line.append(b);el('keys').append(line)
 }
}
function option(key:keyof typeof defaults,title:string,min=0,max=1,step=.01){
 const label=document.createElement('label'),span=document.createElement('span')
 const o=key==='quality'?document.createElement('select'):document.createElement('input')
 if(o instanceof HTMLSelectElement)for(const t of ['Low','Balanced','High • ray shadows'])o.add(new Option(t,t))
 else if(typeof defaults[key]==='boolean'){o.type='checkbox';o.checked=!!prefs[key]}
 else{o.type='range';o.min=String(min);o.max=String(max);o.step=String(step)}
 o.value=String(prefs[key])
 o.oninput=()=>{
  Object.assign(prefs,{[key]:o instanceof HTMLSelectElement?o.value:o.type==='checkbox'?o.checked:Number(o.value)})
  localStorage.setItem('parallax.settings',JSON.stringify(prefs))
  span.textContent=title+(typeof prefs[key]==='number'?'   '+prefs[key]:'')
 }
 o.dispatchEvent(new Event('input'));label.append(span,o);el('sliders').append(label)
}
export function clearInput(){held.clear();buffer.length=0;slot=-1}
function change(code:string,down:boolean,time:number){
 if(rebind&&down&&code!=='Escape'){binding(code);return}
 if(!locked)return
 const action=Object.keys(bindings).find(a=>bindings[a]===code)
 if(!action)return
 if((action==='Aim'&&prefs.toggle)||(action==='Sprint'&&prefs.sprint)){
  if(!down)return
  down=!held.has(action)
 }
 if(!down){held.delete(action);return}
 held.add(action)
 const idx=['Carbine','Rifle','Pistol'].indexOf(action)
 if(idx>=0)slot=idx
 if(flags[action])buffer.push({time,key:flags[action]})
}
export function input(cut:number):Input{
 let press=0,bits=0
 while(buffer[0]?.time<=cut)press|=buffer.shift()!.key
 for(const key of held)bits|=flags[key]||0
 const cmd={seq:++seq,held:bits,press,slot,yaw:look.yaw,pitch:look.pitch,x:+held.has('Right')-+held.has('Left'),z:+held.has('Forward')-+held.has('Back')}
 slot=-1;return cmd
}
export function bind(onLock:(l:boolean)=>void){
 option('sens','Sensitivity',.12,3);option('zoom','Aim sensitivity',.1,1.5);option('fov','Vertical FOV',52,94,1)
 option('motion','Camera motion');option('volume','Master volume');option('flash','Flash intensity');option('quality','Graphics')
 option('map','Minimap');option('toggle','Toggle aim');option('sprint','Toggle sprint')
 option('team','Next local match • team size',1,6,1);option('limit','Next local match • score',5,100,5)
 list()
 el('options').onclick=()=>{el('home').hidden=true;el('settings').hidden=false}
 el('back').onclick=()=>{rebind='';list();el('home').hidden=false;el('settings').hidden=true}
 document.onpointerlockchange=()=>{locked=document.pointerLockElement===game;clearInput();onLock(locked)}
 document.onpointerlockerror=()=>{el('note').textContent='Click Play again to capture the mouse.'}
 window.onblur=()=>{clearInput();if(locked)document.exitPointerLock()}
 document.onmousemove=e=>{
  if(!locked)return
  const k=.00215*prefs.sens*(1-look.ads*(1-prefs.zoom*(look.slot===1?.51:1)))
  look.yaw+=e.movementX*k;look.pitch=clamp(look.pitch-e.movementY*k,-1.49,1.49)
 }
 for(const down of [true,false]){
  document.addEventListener(down?'keydown':'keyup',event=>{
   const e=event as KeyboardEvent
   if(locked||rebind)e.preventDefault()
   if(!e.repeat)change(e.code,down,e.timeStamp)
  })
  document.addEventListener(down?'mousedown':'mouseup',event=>{const e=event as MouseEvent;change('Mouse'+e.button,down,e.timeStamp)})
 }
 document.oncontextmenu=e=>e.preventDefault()
 document.onwheel=e=>{if(locked)slot=(look.slot+(e.deltaY>0?1:2))%3}
}
