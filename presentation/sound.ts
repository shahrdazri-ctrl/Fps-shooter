import {type Event} from '../sim/match.ts'
import {eye,type Player} from '../sim/controller.ts'
import {dist,line} from '../sim/nav.ts'
import {prefs} from './input.ts'
import {room} from '../map/measurements.ts'
let ctx:BaseAudioContext,noise:AudioBuffer,limiter:DynamicsCompressorNode
const ends:number[]=[]
export function audio(offline?:OfflineAudioContext){
 if(!ctx||offline){
  ctx=offline??new AudioContext()
  ends.length=0
  limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-8;limiter.ratio.value=15;limiter.connect(ctx.destination)
  noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
  const b=noise.getChannelData(0)
  for(let j=0;j<b.length;j++)b[j]=Math.random()*2-1
 }
 if(ctx instanceof AudioContext)void ctx.resume()
}
export function sound(events:Event[],p:Player,at?:number){
 if(!ctx||!prefs.volume)return
 const o=eye(p)
 for(const e of events){
  const d=dist(o,e),near=p.id===e.by&&e.type!=='blast',occ=!near&&!line(o,e),now=at??ctx.currentTime
  for(let i=ends.length-1;i>=0;i--)if(ends[i]<now)ends.splice(i,1)
  const gain=prefs.volume*(near?1:(occ?.35:.85)/(1+d*.175))
  const pan=near?(e.side??0)*.113:((e.x-p.x)*Math.cos(p.yaw)+(e.z-p.z)*Math.sin(p.yaw))/Math.max(1,d)
  function layer(freq:number,amp:number,duration:number,tone=false,delay=0){
   if(ends.length>=(near?64:48))return
   const src=tone?ctx.createOscillator():ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain(),stereo=ctx.createStereoPanner(),t=now+delay
   if(src instanceof OscillatorNode){src.frequency.setValueAtTime(freq,t);src.frequency.exponentialRampToValueAtTime(freq*.41,t+duration)}
   else {src.buffer=noise;src.playbackRate.value=.91+Math.random()*.15}
   filter.type='lowpass';filter.frequency.value=occ?520:freq
   stereo.pan.value=pan
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp*gain,t+.003);g.gain.exponentialRampToValueAtTime(.00001,t+duration)
   src.connect(filter).connect(g).connect(stereo).connect(limiter)
   ends.push(t+duration)
   src.start(t, tone?0:Math.random()*.16);src.stop(t+duration)
  }
  if(e.type==='shot'||e.type==='blast'){
   const heavy=e.type==='blast'||e.slot===1
   layer(4900,.96,.12);layer(heavy?112:161,.74,heavy?.39:.21,true)
   layer(heavy?382:891,.74,heavy?.75:.37,false,.013)
   const space=room(e.x,e.z)
   layer(1121,space==='South balcony'?.111:.24,space==='Atrium'?.53:.294,false,.073)
   layer(3412,.12,.057,false,.043)
   if(space==='Atrium')layer(819,.13,.27,false,.119)
   if(e.hit!==undefined&&near)layer(e.kill?1460:960,.16,.097,true,.043)
  }else if(e.type==='land'||e.type==='step'){
   const space=room(e.x,e.z)
   const hard=/kitchen|Landing|balcony|Terrace|Bath/.test(space)
   const rug=space==='Landing'&&Math.abs(e.z+7)<.75||space==='Living room'&&Math.abs(e.x+19.79)<1.59&&Math.abs(e.z-7.63)<1.85
   const force=(.42+.58*(e.weight??1))*(e.type==='land'?1.5:e.stance===1?.65:1)
   const pitch=1+.04*(e.side??0)
   if(e.stance===2&&e.type==='step'){layer(1110,.182*force,.195);layer(462,.17*force,.16,false,.072);continue}
   if(space==='Atrium')layer(2373,.16*force,.134)
   if(rug){layer(445,.23*force,.147);layer(744,.135*force,.169,false,.028);continue}
   layer((hard?2130:1090)*pitch,.33*force,.14)
   layer((hard?226:179)*pitch,.173*force,.113,true,.006)
   layer((hard?1123:741)*pitch,.174*force,.135,false,.038)
   if(near)layer(3160,.036*force,.088,false,.079)
  }else if(e.type==='dive'||e.type==='slide')layer(1500,.43,.49)
  else if(e.type==='reload'){layer(1313,.33,.165);layer(2815,.31,.16,false,.09)}
  else if(e.type==='magOut'){layer(3284,.235,.085);layer(784,.24,.16,false,.017)}
  else if(e.type==='present'){layer(516,.131,.193);layer(2456,.14,.108,false,.041)}
  else if(e.type==='grip'){layer(247,.108,.078,true);layer(1145,.091,.072)}
  else if(e.type==='eject'){layer(2306,.308,.108);layer(4387,.27,.144,false,.052)}
  else if(e.type==='seat'){layer(3164,.34,.092);layer(241,.27,.143,true)}
  else if(e.type==='bolt'){layer(3143,.46,.16);layer(3622,.37,.116,false,.122)}
  else{layer(3195,.36,.086);layer(910,.114,.08,true,.054);layer(5543,.31,.085,false,.061)}
 }
}
