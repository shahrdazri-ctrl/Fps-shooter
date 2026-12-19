import {frames} from '../map/frames.ts'
import {mkdirSync,writeFileSync} from 'node:fs'
import {blocks,portals,cameras,comparisonFov} from '../map/measurements.ts'
const path=process.argv[2]||'docs/reference'
mkdirSync(path,{recursive:true})
function csv(name:string,columns:string,rows:(string|number)[][]){
 const data=rows.map(r=>r.map(x=>typeof x==='number'?+x.toFixed(6):x).join(','))
 writeFileSync(path+'/'+name+'.csv',[columns,...data,''].join('\n'))
}
csv('solids','id,kind,x_m,y_m,z_m,width_m,height_m,depth_m,dy_dz,material,color,mask,axis_x,axis_z',
 [...blocks,...frames].map(b=>[b.id,b.kind,b.x,b.y,b.z,b.w,b.h,b.d,b.slope,b.mat,b.color.toString(16).padStart(6,'0'),b.mask,b.axis?.x??1,b.axis?.z??0]))
csv('openings','id,style,plane,plane_m,center_m,width_m,sill_m,top_m',
 portals.map(p=>[p.id,p.style,p.axis,p.at,p.c,p.width,p.sill,p.top]))
csv('cameras','index,name,x_m,eye_y_m,z_m,yaw_rad,pitch_rad,vfov_override_deg',
 cameras.map((c,i)=>[i,...c,comparisonFov(i)??'default']))

// Plan in world coordinates. The geometry is shared with physics, including real holes.
const layer:string[]=[]
for(const kind of ['floor','cover','wall','rail','window']){
 for(const b of blocks){
  if(b.kind!==kind||b.kind==='wall'&&b.y-b.h*.5>.85)continue
  if(b.y-b.h*.5>2.9||b.id.startsWith('step wood return'))continue
  const fill=kind==='floor'?(b.mat==='roof'?'#db9276':b.id.includes('kitchen')?'#f3e2bd':b.id.includes('balcony')?'#b5dbd5':'#ece9db'):kind==='cover'?'#b8a68d':kind==='window'?'#318ba1':'#223643'
  layer.push(`<rect x="${(b.x-b.w/2).toFixed(4)}" y="${(b.z-b.d/2).toFixed(4)}" width="${b.w}" height="${b.d}" fill="${fill}"><title>${b.id}</title></rect>`)
 }
}
for(const p of portals){
 if(['vent','crawl'].includes(p.style)){
  layer.push(`<path transform="translate(${p.axis==='x'?p.at:p.c},${p.axis==='x'?p.c:p.at}) rotate(${p.axis==='x'?90:0})" d="M${-p.width/2} 0h${p.width}" stroke="${p.style==='vent'?'#d88b41':'#037967'}" stroke-width=".22"><title>${p.id}</title></path>`)
 }
}
for(const [x,y,label] of [
 [-18,-7.05,'WEST KITCHEN'],[18.7,-7.05,'EAST KITCHEN'],[0,-6.24,'LANDING'],[-.632,-11.86,'STAIRS'],[-12.38,-11.467,'BATH'],[3,-9.05,'BATH'],[-19.66,-1.17,'DINING'],[-19.71,6.22,'LIVING'],[-13.19,1.79,'HALL'],[-9.52,-7.04,'ENTRY'],[-19.74,11.4,'TERRACE'],[-12.75,7.5,'GALLERY'],[-7.83,1.81,'OFFICE'],[13.55,2.4,'HALL'],[19.79,1.65,'SURVEILLANCE'],[-6.5,7.87,'WEST BEDROOM'],[.89,7.14,'EAST BEDROOM'],[10.49,-7.04,'ENTRY'],[7.65,.99,'DARK ROOM'],[0,0,'ATRIUM · DROP'],[0,-3.64,'NORTH ROOF'],[0,3.94,'SOUTH ROOF'],[-6,11.45,'SOUTH BALCONY'],[18,11.45,'WATCH BALCONY'],[10,11.39,'STAGE']
] as const)layer.push(`<text x="${x}" y="${y}" fill="${label==='ATRIUM · DROP'?'#f9efdd':'#112a37'}">${label}</text>`)
writeFileSync(path+'/floor.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -14 48 28.1" width="1920" height="1124" role="img" aria-label="Apartment floor plan in metres with north up, central drop, two roof crossings and southern scaffold">
<rect x="-24" y="-14" width="48" height="28.1" fill="#435c66"/>
<g font-family="sans-serif" font-size=".32" font-weight="bold" text-anchor="middle">${layer.join('\n')}</g>
<g fill="#fff" font-family="sans-serif" font-size=".38"><text x="-23" y="-13.25">N ↑    /    COURTYARD     •     PLAN AT FLOOR LEVEL</text>
<text x="-23" y="13.5">BLUE   glazing         RUST   high openings         GREEN   crawl         DASHES   jumps</text>
<text x="10" y="13.6">0</text><text x="12.6" y="13.6">2 m</text></g>
<path d="M10.4 13.24v.3h2v-.3" stroke="#fff" stroke-width=".06" fill="none"/>
<path d="M-1.4 -8v-3.25H.16v6.6M.16 -4.6v7.51" stroke="#ffce65" stroke-width=".094" stroke-dasharray=".22 .13" fill="none"/>
<path d="M6.6 11.3h2.3m2.2 0h2.3M-16.4 11.3h2m3.3 0h2" stroke="#ffce65" stroke-width=".14" stroke-dasharray=".22 .13"/>
</svg>\n`)
