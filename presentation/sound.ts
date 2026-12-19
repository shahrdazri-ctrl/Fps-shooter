import {type Event} from '../sim/match.ts'
import {eye,type Player} from '../sim/controller.ts'
import {dist,line} from '../sim/nav.ts'
import {prefs} from './input.ts'
import {room} from '../map/measurements.ts'
let ctx:AudioContext,noise:AudioBuffer,voices=0
export function audio(){
 if(!ctx){
  ctx=new AudioContext()
  noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
  const b=noise.getChannelData(0)
  for(let j=0;j<b.length;j++)b[j]=Math.random()*2-1
 }
 void ctx.resume()
}
export function sound(events:Event[],p:Player){
 if(!ctx||!prefs.volume)return
 const o=eye(p)
 for(const e of events){
  const d=dist(o,e),near=p.id===e.by&&e.type!=='blast',occ=!near&&!line(o,e),now=ctx.currentTime
  const gain=prefs.volume*(near?1:(occ?.35:.85)/(1+d*.175))
  const pan=near?0:((e.x-p.x)*Math.cos(p.yaw)+(e.z-p.z)*Math.sin(p.yaw))/Math.max(1,d)
  function layer(freq:number,amp:number,duration:number,tone=false,delay=0){
   if(voices>=54)return
   const src=tone?ctx.createOscillator():ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain(),stereo=ctx.createStereoPanner(),t=now+delay
   if(src instanceof OscillatorNode){src.frequency.setValueAtTime(freq,t);src.frequency.exponentialRampToValueAtTime(freq*.41,t+duration)}
   else {src.buffer=noise;src.playbackRate.value=.91+Math.random()*.15}
   filter.type='lowpass';filter.frequency.value=occ?520:freq
   stereo.pan.value=pan
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp*gain,t+.003);g.gain.exponentialRampToValueAtTime(.00001,t+duration)
   src.connect(filter).connect(g).connect(stereo).connect(ctx.destination)
   voices++;src.onended=()=>voices--
   src.start(t, tone?0:Math.random()*.16);src.stop(t+duration)
  }
  if(e.type==='shot'||e.type==='blast'){
   const heavy=e.type==='blast'||e.slot===1
   layer(4900,.96,.12);layer(heavy?112:161,.74,heavy?.39:.21,true)
   layer(heavy?382:891,.74,heavy?.75:.37,false,.013)
   layer(1121,.24,.294,false,.073)
   if(e.hit!==undefined&&near)layer(e.kill?1460:960,.16,.097,true,.043)
  }else if(e.type==='land'||e.type==='step'){
   const hard=/kitchen|Landing|balcony/.test(room(e.x,e.z))
   layer(hard?1835:850,e.type==='land'?.55:.28,.113);layer(hard?212:128,.181,.122,true)
  }else if(e.type==='dive'||e.type==='slide')layer(1500,.43,.49)
  else{layer(3195,.36,.086);layer(910,.114,.08,true,.054);layer(5543,.31,.085,false,.061)}
 }
}
