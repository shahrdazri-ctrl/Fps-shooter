// All impulses are synthesized. No sampled source audio. At most twelve
// dry reports and four room returns are cached per AudioContext.
import {generator} from './fabric.ts'
export const reports=[
 // pressure, pitch fall, body, crack, decay, slide release, slide return
 [204,74,640,1,.083,.024,.061],
 [148,66,369,1.19,.134,.013,.085],
 [287,102,875,.77,.051,.012,.037],
 [91,37,286,1.1,.238,.067,.126]
]
const tau=Math.PI*2
export function discharge(ctx:BaseAudioContext,slot:number,index:number){
 const [a,b,horn,edge,length,back,close]=reports[slot]
 const hz=ctx.sampleRate,buffer=ctx.createBuffer(1,Math.ceil((length*4+.075)*hz),hz)
 const s=buffer.getChannelData(0),rng=generator(506+slot*707+index*1409)
 let body=0,bass=0,previous=0
 const dt=1/hz,drift=1+(index-1)*.019
 const band=1-Math.exp(-horn*tau*dt),floor=1-Math.exp(-a*tau*dt)
 for(let j=0;j<s.length;j++){
  const t=j*dt*drift,x=2*rng()-1
  const crack=(x-.32*previous)*Math.exp(-t/(slot===2?.004:.009))
  previous=x
  body+=band*(x-body);bass+=floor*(body-bass)
  const shock=Math.sin(tau*(b*t+(a-b)*.015*(1-Math.exp(-t/.015))))
  const exhaust=(body-bass)*5.2*Math.exp(-t/(.39*length))
  const rumble=(.41*shock+6.6*bass)*Math.exp(-t/(.79*length))
  const action=(time:number,pitch:number)=>time>0?Math.exp(-time/.006)*(x+Math.sin(tau*time*pitch)*.42):0
  const metal=action(t-back,2340)+.68*action(t-close,1450)
  const air=.35*(x-body)*Math.exp(-t/(.49*length))
  const r=1.29*edge*crack+exhaust+.61*rumble+.56*metal+air
  // Bounded early reflections of the dry transient within the weapon body.
  const short=s[j-Math.round(.0014*hz)]||0,long=s[j-Math.round(.0037*hz)]||0
  s[j]=Math.tanh(1.12*r+.31*short-.22*long)*Math.min(1,t*5300,(s.length-j)/336)
 }
 return buffer
}
export const decay={
 open:[.055,.076,1422,.23],
 room:[.016,.122,2800,.46],
 hard:[.011,.164,3400,.55],
 court:[.034,.214,2472,.56]
}
export function returnField(ctx:BaseAudioContext,where:keyof typeof decay){
 const [delay,tail,cutoff,power]=decay[where],rate=ctx.sampleRate
 const out=ctx.createBuffer(2,Math.ceil((delay+4.9*tail)*rate),rate)
 for(let side=0;side<2;side++){
  const s=out.getChannelData(side),rnd=generator(5731+side*2147)
  const a=1-Math.exp(-tau*cutoff/rate),b=1-Math.exp(-tau*281/rate)
  let l=0,m=0
  for(let j=Math.floor((delay+.0015*side)*rate);j<s.length;j++){
   const t=j/rate-delay
   const v=2*rnd()-1
   l+=(v-l)*a;m+=(l-m)*b
   // Two prominent early arrivals over a diffuse decay. Each ear
   // has its own sequence and delay to keep the reflection broad.
   const path=Math.max(0,t-.019-.004*side)
   const first=t<.012?1.4:0,second=path>0?1.15*Math.exp(-path/.017):0
   s[j]=power*(l+2.7*m)*(.75+first+second)*Math.exp(-t/tail)
  }
 }
 return out
}
