import {type Event} from '../sim/match.ts'
import {eye,type Player} from '../sim/controller.ts'
import {dt} from '../sim/tuning.ts'
import {dist,line} from '../sim/nav.ts'
import {prefs} from './input.ts'
import {footing,acoustic} from '../map/footing.ts'
import {generator} from './fabric.ts'
import {discharge,returnField} from './timbre.ts'
let ctx:BaseAudioContext,noise:AudioBuffer,compressor:DynamicsCompressorNode
const ends:number[]=[],heard=new Set<string>()
const buffers=new Map<string,AudioBuffer>()
let high=0,skipped=0,duplicates=0,played=0,localMiss=0,offset=-1,last=-1
let localTime=-1,localSpacing=0
export const soundStats=()=>({high,skipped,duplicates,played,localMiss,localSpacing,state:ctx?.state})
export function resetSound(){
 heard.clear();offset=-1;last=-1;localTime=-1;localSpacing=0
}
export function audio(offline?:OfflineAudioContext){
 if(!ctx||offline||ctx instanceof OfflineAudioContext){
  ctx=offline??new AudioContext({latencyHint:'interactive'})
  ends.length=0;buffers.clear();resetSound()
  high=skipped=duplicates=played=localMiss=0
  compressor=ctx.createDynamicsCompressor()
  compressor.threshold.value=-10;compressor.knee.value=9;compressor.ratio.value=6
  compressor.attack.value=.0018;compressor.release.value=.122
  // A fast soft ceiling after the compressor catches simultaneous arrivals.
  const attenuate=ctx.createGain(),ceiling=ctx.createWaveShaper()
  attenuate.gain.value=.245
  ceiling.curve=Float32Array.from({length:4097},(_,i)=>.954*Math.tanh((i/2048-1)*4.3))
  compressor.connect(attenuate).connect(ceiling).connect(ctx.destination)
  noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
  const b=noise.getChannelData(0),rnd=generator(722)
  for(let j=0;j<b.length;j++)b[j]=rnd()*2-1
 }
 if(ctx instanceof AudioContext)void ctx.resume()
}
const foot={
 // scuff cutoff, heel frequency, toe cutoff, level, toe delay
 wood:[1290,171,830,.34,.038],planks:[1840,136,633,.41,.049],
 tile:[3650,262,1840,.395,.025],textile:[524,121,701,.174,.055],
 balcony:[2040,211,1190,.312,.036],roof:[2710,320,1543,.375,.031]
}
function reserve(t:number,end:number,cap:number){
 for(let i=ends.length-1;i>=0;i--)if(ends[i]<=t)ends.splice(i,1)
 if(ends.length>=cap){skipped++;return false}
 ends.push(end);high=Math.max(high,ends.length)
 return true
}
function sample(key:string,build:()=>AudioBuffer){
 if(!buffers.has(key))buffers.set(key,build())
 return buffers.get(key)!
}
function unique(id:string){
 if(heard.has(id)){duplicates++;return false}
 if(heard.size>=512)heard.delete(heard.values().next().value!)
 heard.add(id)
 return true
}
export function sound(events:Event[],p:Player,at?:number){
 if(!ctx||!prefs.volume||!events.length)return
 const o=eye(p),tick=events[0].tick
 const t=ctx.currentTime
 // The first live cue goes straight to Web Audio. Once locked, keep
 // fractional inter-shot spacing across frames and rebase after a pause.
 if(last<0||tick<last||Math.abs(offset+tick*dt-t)>.038)offset=t-tick*dt
 last=tick
 for(const e of events){
  const d=dist(o,e),near=p.id===e.by&&e.type!=='blast'&&e.type!=='bounce'
  const occ=!near&&!line(o,e)
  const start=at===undefined?Math.max(t,offset+e.tick*dt):at+Math.max(0,(e.tick-tick)*dt)
  const now=start+(near?0:Math.min(.054,d/342))
  const gain=prefs.volume*(near?1:(occ?.269:.82)/(1+d*.17))
  const side=(e.x-p.x)*Math.cos(p.yaw)+(e.z-p.z)*Math.sin(p.yaw)
  const pan=near?(e.side??0)*.113:.89*side/Math.max(1,d)
  const behind=(e.z-p.z)*Math.cos(p.yaw)-(e.x-p.x)*Math.sin(p.yaw)>0
  const cut=near?17300:occ?735:behind?3330:Math.max(2800,13000-341*d)
  const rng=generator(e.id*401+e.by*1837+e.tick)
  const cap=near?e.type==='shot'?64:58:e.type==='shot'?47:36
  function route(src:AudioNode,freq:number,amp:number,stereo:number){
   const filter=ctx.createBiquadFilter(),g=ctx.createGain(),lr=ctx.createStereoPanner()
   filter.type='lowpass';filter.Q.value=-.5;filter.frequency.value=Math.min(ctx.sampleRate*.48,freq)
   lr.pan.value=Math.min(1,Math.max(-1,stereo))
   g.gain.value=amp
   src.connect(filter).connect(g).connect(lr).connect(compressor)
   return g
  }
  function layer(freq:number,amp:number,duration:number,tone=false,delay=0,position=pan,scale=gain){
   const n=now+delay
   if(!reserve(start,n+duration,cap))return
   const src=tone?ctx.createOscillator():ctx.createBufferSource()
   if(src instanceof OscillatorNode){src.frequency.setValueAtTime(freq,n);src.frequency.exponentialRampToValueAtTime(freq*.48,n+duration)}
   else {src.buffer=noise;src.playbackRate.value=.91+rng()*.15}
   const g=route(src,Math.min(cut,tone?freq*2:freq),0,position)
   g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(amp*scale,n+.0018)
   g.gain.exponentialRampToValueAtTime(.00001,n+duration)
   src.start(n,tone?0:rng()*.16);src.stop(n+duration)
  }
  function report(buffer:AudioBuffer,amp:number,spread:number,speed:number,dry:boolean){
   const len=dry?(near?.54:.227):near?.61:.32
   const end=now+Math.min(len,buffer.duration/speed)
   if(!reserve(start,end,near?cap:dry?49:30)){
    if(dry&&near)localMiss++
    return
   }
   if(dry){
    played++
    if(near){
     if(localTime>=0)localSpacing=now-localTime
     localTime=now
    }
   }
   const src=ctx.createBufferSource()
   src.buffer=buffer;src.playbackRate.value=speed
   const g=route(src,cut,amp*gain,pan*spread)
   g.gain.setValueAtTime(amp*gain,end-.031);g.gain.linearRampToValueAtTime(0,end)
   src.start(now);src.stop(end)
  }
  if(e.type==='shot'||e.type==='blast'){
   const slot=e.type==='blast'?3:e.slot
   if(!e.shotId||unique('dry'+e.shotId)){
    const variant=Math.floor(rng()*3),space=acoustic(e.x,e.z)
    const dry=sample(slot+'-'+variant,()=>discharge(ctx,slot,variant))
    const wet=sample(space,()=>returnField(ctx,space))
    const rate=.966+.068*rng()
    report(dry,[.86,1,.74,1.22][slot],1,rate,true)
    report(wet,[.58,.92,.48,1.32][slot],.61,rate,false)
   }
   // A predicted report may be reconciled with a later confirmed contact.
   if(e.hit!==undefined&&p.id===e.by&&(!e.shotId||unique('hit'+e.shotId))){
    layer(e.kill?1570:918,.155,.099,true,.031,0,prefs.volume)
    if(e.kill)layer(2150,.101,.162,true,.097,0,prefs.volume)
   }
   if(e.to&&e.material&&(!e.shotId||unique('contact'+e.shotId))){
    const pos=e.to,range=dist(o,pos)
    const right=((pos.x-p.x)*Math.cos(p.yaw)+(pos.z-p.z)*Math.sin(p.yaw))/Math.max(1,range)
    const hard=/iron|glass|tile|roof|checks/.test(e.material)
    const soft=e.material==='cloth'
    const impact=prefs.volume*(occ?.33:1)/(1+.28*range)
    const delay=.017+Math.min(.076,range/343)
    layer(soft?740:hard?5520:2200,.51,.122,false,delay,right,impact)
    if(hard)layer(e.material==='iron'?3240:2012,.15,.17,true,delay+.004,right,impact)
    else if(!soft)layer(1374,.23,.25,false,delay+.058,right,impact)
   }
  }else if(e.type==='land'||e.type==='step'){
   const mat=footing(e.x,e.z,e.footHeight)
   const force=(.42+.58*(e.weight??1))*(e.type==='land'?1.4:e.stance===1?.65:1)
   const pitch=1+.035*(e.side??0)+.055*(rng()-.5)
   if(e.stance===2&&e.type==='step'){layer(1110,.182*force,.195);layer(462,.17*force,.16,false,.072);continue}
   const [scuff,heel,toe,level,gap]=foot[mat],amp=level*force
   layer(scuff*pitch,amp,.142)
   layer(heel*pitch,amp*.41,.115,true,.006)
   layer(toe*pitch,amp*.61,.164,false,gap)
   if(mat==='roof'||mat==='planks')layer(mat==='roof'?1814:452,amp*.145,.135,true,.014)
   if(e.type==='land'){layer(124,.265*force,.231,true);layer(932,.38,.246,false,.063)}
   if(near){layer(3160,.049*force,.088,false,.079);layer(853,.117*force,.22,false,.046)}
  }else if(e.type==='slide'){
   layer(122,.17,.22,true);layer(1970,.33,.49);layer(819,.24,.37,false,.137);layer(1630,.17,.22,false,.319)
   if(near){
    const roll=ctx.createBufferSource()
    roll.buffer=noise;roll.playbackRate.value=.76
    if(reserve(start,now+.53,cap)){
     const g=route(roll,foot[footing(e.x,e.z,e.footHeight)][0],0,pan)
     g.gain.linearRampToValueAtTime(.216*gain,now+.063)
     g.gain.linearRampToValueAtTime(.16*gain,now+.21)
     g.gain.linearRampToValueAtTime(.072*gain,now+.41)
     g.gain.linearRampToValueAtTime(0,now+.53)
     roll.start(now);roll.stop(now+.53)
    }
   }
  }else if(e.type==='dive'){layer(617,.41,.38);layer(2511,.122,.192,false,.063)}
  else if(e.type==='reload'){layer(1313,.33,.165);layer(2815,.31,.16,false,.09)}
  else if(e.type==='magOut'){layer(3284,.235,.085);layer(784,.24,.16,false,.017)}
  else if(e.type==='present'){layer(516,.131,.193);layer(2456,.14,.108,false,.041)}
  else if(e.type==='grip'){layer(247,.108,.078,true);layer(1145,.091,.072)}
  else if(e.type==='eject'){layer(2306,.308,.108);layer(4387,.27,.144,false,.052);layer(3475,.052,.066,true,.065);layer(4750,.127,.104,false,.074)}
  else if(e.type==='seat'){layer(3164,.34,.092);layer(241,.27,.143,true)}
  else if(e.type==='bolt'){layer(3143,.46,.16);layer(3622,.37,.116,false,.122)}
  else if(e.type==='dry'){layer(3800,.26,.056);layer(959,.133,.041,true,.015)}
  else if(e.type==='swap'){layer(816,.23,.241);layer(2807,.15,.14,false,.167)}
  else if(e.type==='throw'){layer(3991,.144,.13);layer(846,.28,.23,false,.063)}
  else if(e.type==='bounce'){layer(2511,.2,.068);layer(461,.22,.056,true,.004)}
  else if(e.type==='down'){layer(173,.24,.253,true);layer(617,.36,.28,false,.066)}
 }
}
