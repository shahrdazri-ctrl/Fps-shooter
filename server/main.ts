import {createServer} from 'node:http'
import {createReadStream,statSync} from 'node:fs'
import {resolve,extname,sep} from 'node:path'
import {WebSocketServer,WebSocket} from 'ws'
import {Match} from '../sim/match.ts'
import {dt,idle,rules,type Input} from '../sim/tuning.ts'
const prod=process.argv.includes('--prod')
const vite=prod?null:await(await import('vite')).createServer({server:{middlewareMode:true,hmr:false},appType:'spa'})
const root=resolve('dist')
const types:Record<string,string>={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json'}
const server=createServer((req,res)=>{
 if(vite)return vite.middlewares(req,res)
 try{
 const path=new URL(req.url||'/','http://localhost').pathname
 const f=resolve(root,'.'+(path==='/'?'/index.html':path))
 if(!f.startsWith(root+sep)||!statSync(f).isFile())throw Error()
 res.setHeader('Content-Type',types[extname(f)]||'application/octet-stream')
 createReadStream(f).pipe(res)
 }catch{res.writeHead(404);res.end()}
})
const ws=new WebSocketServer({server,path:'/match',maxPayload:16000})
function numberSetting(name:string,low:number,high:number,fallback:number){
 const n=Number(process.env[name])
 return Number.isInteger(n)&&n>=low&&n<=high?n:fallback
}
const match=new Match({...rules,size:numberSetting('TEAM_SIZE',1,6,rules.size),limit:numberSetting('SCORE_LIMIT',1,100,rules.limit),seconds:numberSetting('MATCH_SECONDS',10,3600,rules.seconds)})
type Client={id:number,ack:number,queue:Input[],last:Input,received:number,life:number,seen:number}
const clients=new Map<WebSocket,Client>()
ws.on('connection',socket=>{
 const candidate=match.state.players.find(p=>![...clients.values()].some(c=>c.id===p.id))
 if(!candidate){socket.close(1013,'Full');return}
 if(!clients.size)match.restart()
 const p=match.state.players[candidate.id]
 p.bot=false
 // Joining takes over the current life of this seat. Leaving and rejoining
 // cannot refresh a magazine, health or the respawn timer.
 const c:Client={id:p.id,ack:0,queue:[],last:{...idle,yaw:p.yaw,pitch:p.pitch},received:0,life:p.life,seen:performance.now()}
 clients.set(socket,c)
 socket.send(JSON.stringify({id:p.id,s:match.state,events:[],ack:0}))
 socket.on('message',buf=>{
  try{
   const msg=JSON.parse(String(buf))
   if(msg.restart&&match.state.over){
    match.restart()
    for(const v of clients.values()){v.queue=[];v.last={...idle,yaw:match.state.players[v.id].yaw};v.life=1}
   }
   if(!Array.isArray(msg.cmds)||msg.round!==match.state.round||msg.life!==match.state.players[c.id].life)return
   for(const u of msg.cmds){
    if(![u.seq,u.x,u.z,u.yaw,u.pitch,u.held,u.press,u.slot].every(Number.isFinite)||!Number.isSafeInteger(u.seq)||u.seq<=c.received||Math.abs(u.yaw)>1e7||Math.abs(u.x)>1||Math.abs(u.z)>1)continue
    c.received=u.seq;c.seen=performance.now()
    if(c.queue.length>=32)c.queue.shift()
    c.queue.push({seq:u.seq,x:u.x,z:u.z,yaw:u.yaw,pitch:u.pitch,held:u.held&1023,press:u.press&1023,slot:Math.trunc(u.slot)})
   }
  }catch{return}
 })
 socket.on('error',()=>socket.close())
 socket.on('close',()=>{match.state.players[c.id].bot=true;clients.delete(socket)})
})
let then=performance.now(),bank=0,lastBroadcast=0
setInterval(()=>{
 const now=performance.now()
 bank=Math.min(.12,bank+(now-then)/1000);then=now
 if(!clients.size){bank=0;return}
 while(bank>=dt){
  bank-=dt
  const inputs=new Map<number,Input>()
  for(const c of clients.values()){
   const p=match.state.players[c.id]
   if(p.life!==c.life||p.hp<=0){c.queue=[];c.last={...idle,yaw:p.yaw,pitch:p.pitch};c.life=p.life}
   const u=c.queue.shift()
   if(u){c.last=u;c.ack=u.seq}
   else c.last={...c.last,slot:-1,press:0,held:now-c.seen>200?0:c.last.held,x:now-c.seen>200?0:c.last.x,z:now-c.seen>200?0:c.last.z}
   inputs.set(c.id,c.last)
  }
  match.step(inputs)
 }
 if(now-lastBroadcast>=1000/30){
  lastBroadcast=now
  for(const [sock,c] of clients)if(sock.readyState===WebSocket.OPEN&&sock.bufferedAmount<250000)sock.send(JSON.stringify({id:c.id,s:match.state,events:match.events,ack:c.ack},(_k,v)=>typeof v==='number'&&!Number.isInteger(v)?Math.round(v*100000)/100000:v))
  match.events=[]
 }
},4)
server.listen(Number(process.env.PORT||5173),process.env.HOST||'127.0.0.1',()=>console.log('Parallax running on port '+(process.env.PORT||5173)))
