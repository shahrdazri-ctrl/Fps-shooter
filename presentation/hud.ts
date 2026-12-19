import {barrel} from '../sim/barrel.ts'
import {blocks,room,stairs} from '../map/measurements.ts'
import {guns} from '../sim/tuning.ts'
import {type Player} from '../sim/controller.ts'
import type {State,Event} from '../sim/match.ts'
import {prefs,el,held} from './input.ts'
const hud=el<HTMLCanvasElement>('hud'),c=hud.getContext('2d')!
const blue='#75e8e6',red='#ff704c',paper='#fff9eb',ink='#0c1419b8'
const rect=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
function text(t:string,x:number,y:number,size=13,color=paper,align:CanvasTextAlign='left',mono=false){
 c.fillStyle=color;c.textAlign=align;c.font='bold '+size+'px '+(mono?'monospace':'Arial');c.fillText(t,x,y)
}
function line(x:number,y:number,z:number,w:number,col=paper,size=1){
 c.beginPath();c.moveTo(x,y);c.lineTo(z,w);c.strokeStyle=col;c.lineWidth=size;c.stroke()
}
let confirm=0,kill=0
export function drawHUD(state:State,p:Player,dt:number,events:Event[],mode:string){
 if(hud.width!==innerWidth||hud.height!==innerHeight){hud.width=innerWidth;hud.height=innerHeight}
 const scale=Math.max(.56,Math.min(innerWidth/1152,innerHeight/680)),w=hud.width/scale,h=hud.height/scale,x=w/2,y=h/2
 c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,w,h)
 if(!mode)return
 c.shadowBlur=4;c.shadowColor='#040704c7';c.shadowOffsetY=1
 if(p.hp>0&&p.outside>0){
  const remaining=Math.max(0,stairs.limit-p.outside)
  rect(x-110,86,220,39,'#381918da')
  rect(x-110,122,220*remaining/stairs.limit,3,red)
  text('RETURN TO PLAY  '+remaining.toFixed(1)+'s',x,110,15,paper,'center',true)
 }
 const sec=Math.ceil(state.seconds)
 const scores=p.team?state.scores.slice().reverse():state.scores
 const vignette=c.createRadialGradient(x,y,.23*h,x,y,.61*w)
 vignette.addColorStop(0,'#080c0f00');vignette.addColorStop(1,p.hurt<1?'#cc2909ce':'#07060991')
 c.fillStyle=vignette;c.fillRect(0,0,w,h)
 rect(x-94,19,188,38,ink)
 for(const a of [-1,1]){
  const j=a===-1?0:1,col=j?red:blue
  text(String(scores[j]),x+a*67,45,21,col,'center')
  rect(x+(j?42:-94),57,52,2,col)
 }
 text(Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'),x,44,17,paper,'center',true)
 text(mode,w-25,34,11,paper,'right',true)
 if(prefs.map){
  const r=67
  c.save();c.translate(100,97);c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle=ink;c.fill();c.clip()
  c.rotate(-p.yaw);c.scale(6.4,6.4);c.translate(-p.x,-p.z)
  c.shadowBlur=0;c.shadowOffsetY=0
  for(const b of blocks)if(b.y<p.y+2.2&&b.y+b.h*.5>p.y-.91&&(b.kind==='wall'||b.kind==='floor'||b.kind==='cover')){
   rect(b.x-b.w*.5,b.z-b.d*.5,b.w,b.d,b.kind==='wall'?'#fff3d4bb':b.kind==='floor'?'#e0e7de26':'#e0e7de2e')
  }
  for(const q of state.players)if(q.hp>0&&q!==p&&q.id!==p.id&&(q.team===p.team||q.age<.55))rect(q.x-.32,q.z-.32,.64,.64,q.team===p.team?blue:red)
  c.restore()
  c.beginPath();c.moveTo(100,89);c.lineTo(106,104);c.lineTo(100,101);c.lineTo(94,104);c.closePath();c.fillStyle=paper;c.fill()
  text(room(p.x,p.z).toUpperCase(),100,183,13,paper,'center',true)
 }
 for(const e of events)if(e.by===p.id&&e.hit!==undefined){confirm=.19;if(e.kill)kill=1.15}
 confirm-=dt;kill-=dt
 if(p.hurt<1.1){
  c.save();c.translate(x,y);c.rotate(p.damageYaw-p.yaw);c.strokeStyle=red;c.lineWidth=4;c.beginPath();c.arc(0,0,98,-2,-1.14);c.stroke();c.restore()
 }
 if(p.hp&&p.ads<.97){
  const gap=(8+Math.hypot(p.vx,p.vz)*1.21+Math.exp(-p.age*11)*12)*(1-p.ads)
  for(const a of [-1,1]){line(x+a*gap,y,x+a*(gap+6),y);line(x,y+a*gap,x,y+a*(gap+6))}
 }
 if(p.hp&&(p.slot!==1||p.ads<.99))rect(x-1.5,y-1.5,3,3,p.ads>.8?'#ff4015':paper)
 if(p.hp&&!p.swap&&!p.reload&&barrel(p).hit){
  // A near obstruction is shown even with the full scope overlay.
  for(const s of [-1,1])line(x+7*s,y+19,x+3*s,y+15,'#ffb15b',2)
  line(x-4,y+15,x+4,y+15,'#ffb15b',2)
 }
 if(confirm>0)for(const a of [-1,1])for(const b of [-1,1])line(x+a*6,y+b*6,x+a*13,y+b*13,kill>0?red:paper,2)
 if(kill>0)text('+100   ELIMINATION',x+54,y-22,14,'#ffdb8e')
 if(!p.hp){
  rect(0,0,w,h,'#4a0a003b');text('RETURN IN  '+p.dead.toFixed(1),x,y+80,22,paper,'center')
 }
 text(p.team?'EMBER':'TIDE',38,h-78,12,blue,'left',true)
 text(String(Math.ceil(p.hp)),36,h-43,34)
 rect(113,h-58,139,9,ink);rect(113,h-58,139*p.hp/100,9,blue)
 for(let j=1;j<5;j++)rect(113+139*j/5,h-58,2,9,ink)
 text(p.stance===2?'LOW':p.stance?'CROUCH':p.sprint?'SPRINT':'READY',114,h-33,10,paper,'left',true)
 const g=guns[p.slot]
 text(g.name.toUpperCase(),w-37,h-87,13,paper,'right',true)
 text(String(p.rounds[p.slot]).padStart(2,'0'),w-100,h-39,46,p.rounds[p.slot]<6?red:paper,'right')
 text('/ '+p.reserve[p.slot],w-37,h-43,18,paper,'right',true)
 text('G   +  '+p.grenades,w-206,h-47,14,paper,'right')
 if(p.reload||!p.rounds[p.slot])text(p.reload?'RELOADING':'RELOAD',x,y+114,13,paper,'center',true)
 if(held.has('Score')||state.over){
  rect(x-255,76,510,Math.min(532,135+state.players.length*31),'#0c1316f2')
  text(state.over?scores[0]===scores[1]?'DRAW':scores[0]>scores[1]?'VICTORY':'DEFEAT':'TEAM DEATHMATCH',x,121,22,paper,'center')
  text('SQUAD',x-212,158,13);text('K     D',x+117,158,13,paper,'left',true)
  state.players.slice().sort((a,b)=>a.team-b.team||b.frags-a.frags).forEach((q,i)=>{
   const col=q.team===p.team?blue:red
   text((q.id===p.id?'YOU':q.bot?'UNIT':'GUEST')+'    '+(q.id+1),x-212,187+i*30,14,col)
   text(q.frags.toString().padStart(2)+'    '+q.deaths.toString().padStart(2),x+114,187+i*30,14,col,'left',true)
  })
 }
}
