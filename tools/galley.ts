// Keep the fitted tip, vertical sample and floor solution unchanged.
// Solve for the inner horizontal coordinate on the west worktop face.
import {readFileSync} from 'node:fs'
import {blocks} from '../map/measurements.ts'
const unit=blocks.find(q=>q.id==='Wcounter')!
const source=readFileSync('docs/reference/return.csv','utf8').trim().split('\n').slice(1)
console.log('source,sample,measured_px,prior_px,model_px,abs_prior_px,abs_error_px')
const rad=Math.PI/180,f=187
for(const row of source){
 const [source,id,...values]=row.split(',')
 const [u,v,x,y,a,p,r,d]=values.map(Number)
 const c=Math.cos(r*rad),s=Math.sin(r*rad),cp=Math.cos(p*rad),sp=Math.sin(p*rad)
 const h=(a-90)*rad
 const z=d*Math.tan(h+Math.atan(((x-320)*c+(y-180)*s)/(f*cp+((y-180)*c-(x-320)*s)*sp)))
 function predict(depth:number){
  const t=Math.tan(Math.atan((z-depth)/d)-h)
  return 320+(t*(f*cp+(v-180)*c*sp)-(v-180)*s)/(c+t*s*sp)
 }
 const before=predict(1.58),after=predict(unit.d)
 console.log([source,id,u,...[before,after,Math.abs(u-before),Math.abs(u-after)].map(v=>v.toFixed(3))].join(','))
}
