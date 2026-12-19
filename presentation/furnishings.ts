// Canvas motifs for the small oil paintings, printed sheets and cut pile.
type Brush=CanvasRenderingContext2D
type Random=()=>number
function oval(c:Brush,x:number,y:number,w:number,h:number,paint:string|CanvasGradient,turn=0){
 c.fillStyle=paint;c.beginPath();c.ellipse(x,y,w,h,turn,0,Math.PI*2);c.fill()
}
export function nocturne(c:Brush,r:Random){
 const background=c.createRadialGradient(175,214,25,173,219,343)
 background.addColorStop(0,'#423523');background.addColorStop(.561,'#201d25');background.addColorStop(1,'#0b101a')
 c.fillStyle=background;c.fillRect(0,0,512,512)
 c.fillStyle='#341c16';c.fillRect(0,384,512,128)
 oval(c,265,402,198,21,'#120f16',.05)
 const glint=(x:number,y:number,rx:number,ry:number,color:string)=>{
  c.save();c.translate(x,y);c.scale(rx,ry)
  const g=c.createRadialGradient(-.5,-.49,.07,-.44,-.53,1.46)
  g.addColorStop(0,'#fff3af');g.addColorStop(.078,color);g.addColorStop(.37,'#543820');g.addColorStop(.95,'#130e16')
  oval(c,0,0,1,1,g);c.restore()
 }
 glint(161,321,63,81,'#926834')
 c.fillStyle='#222128';c.fillRect(143,132,41,135)
 c.fillStyle='#87714a';c.fillRect(143,145,4,96)
 oval(c,164,134,27,8,'#bc9055');oval(c,167,133,21,5,'#2e1e1c')
 oval(c,160,224,23,26,'#ab7640');oval(c,160,224,19,20,'#8a5a22')
 glint(317,373,88,32,'#c08d4e')
 for(const [x,y,w] of [[257,349,42],[342,346,39],[305,311,29],[345,301,19],[386,394,22],[424,406,13]])glint(x,y,w,w*.91,'#e08c21')
 for(let j=0;j<8;j++)oval(c,277+114*r(),317-40*r(),5,21,'#465030',r()*2-1)
 for(let j=0;j<7600;j++){
  const x=r()*512,y=r()*512
  c.fillStyle=j%3?'#150d2319':'#ffd88611'
  c.fillRect(x,y,1+r()*8,r()*3)
 }
}
export function folio(c:Brush,r:Random){
 c.fillStyle='#eee1bc';c.fillRect(0,0,512,512)
 c.fillStyle='#86745a';c.fillRect(48,42,84,24);c.fillRect(45,97,414,2)
 for(let j=0;j<23;j++){
  const line=250+r()*168
  for(let x=47;x<line;x+=37)c.fillRect(x,129+14*j,22+12*r(),1+r()*3)
 }
 oval(c,395,418,40,26,'#9d342233')
}
export function kilim(c:Brush,r:Random,runner:boolean){
 const blue='#293539',tan='#e2bd73',cream='#ffe7a1',red='#903624',rust='#ad5031'
 const base=runner?blue:'#93402b'
 function lozenge(x:number,y:number,w:number,h:number,color:string){
  c.fillStyle=color;c.beginPath();c.moveTo(x-w,y);c.lineTo(x,y-h);c.lineTo(x+w,y);c.lineTo(x,y+h);c.fill()
 }
 function star(x:number,y:number,size:number,color:string,secondary:string){
  c.save();c.translate(x,y);c.scale(size,size)
  for(let i=0;i<8;i++){
   c.rotate(Math.PI*.25)
   lozenge(0,6,3.7,i%2?8:6,color);lozenge(0,7,1.4,3,secondary)
  }
  oval(c,0,0,4.5,4.5,secondary);oval(c,0,0,2.8,2.8,tan)
  c.restore()
 }
 c.fillStyle=base;c.fillRect(0,0,512,512)
 for(const [inset,stroke,color] of [[2,3,tan],[7,2,blue],[12,5,cream],[16,3,red],[33,30,blue],[49,3,cream],[55,5,rust],[59,2,tan]] as const){
  c.lineWidth=stroke;c.strokeStyle=color;c.strokeRect(inset,inset,512-inset*2,512-inset*2)
 }
 for(let side=0;side<4;side++){
  for(let i=0;i<16;i++){
   const x=32+i*28
   star(x,32,i%2?.72:.974,i%2?rust:tan,red)
   lozenge(x+14,32,3.6,5.8,cream)
   for(let k=0;k<4;k++)lozenge(x+7*k,55,3,3,blue)
  }
  c.translate(512,0);c.rotate(Math.PI/2)
 }
 for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++){
  const x=256+i*29,y=256+j*29
  if((i+j)%2)star(x,y,.47,cream,rust)
  else{
   lozenge(x,y,16,16,runner?red:blue)
   star(x,y,1.065,tan,rust)
  }
 }
 lozenge(256,256,151,169,cream);lozenge(256,256,145,163,blue);lozenge(256,256,138,155,tan)
 lozenge(256,256,131,147,runner?red:blue)
 star(256,256,6.664,rust,tan);star(256,256,3.742,blue,cream)
 for(let i=0;i<16;i++){
  const f=i/8*Math.PI,h=105/(Math.abs(Math.cos(f))+Math.abs(Math.sin(f)))
  star(256+h*Math.cos(f),256+h*Math.sin(f)*1.13,1.184,tan,red)
 }
 for(let j=0;j<512;j++){
  c.fillStyle=j%2?'#31160717':'#ffe5a81a';c.fillRect(j,0,1,512)
  c.fillStyle=r()>.33?'#3116070b':'#fff2d023';c.fillRect(0,j,512,1)
 }
}
