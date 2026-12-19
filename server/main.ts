import {createServer} from 'node:http'
import {createReadStream,createWriteStream,statSync} from 'node:fs'
import {resolve,extname,sep} from 'node:path'
import {WebSocketServer,WebSocket} from 'ws'
import {Match} from '../sim/match.ts'
import {Seat} from './seat.ts'
import {broadcast} from './wire.ts'
import {brain} from '../sim/nav.ts'
import {dt,rules,type Input} from '../sim/tuning.ts'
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
const ws=new WebSocketServer({server,path:'/match',maxPayload:16000,
 perMessageDeflate:{serverNoContextTakeover:true,threshold:1024,zlibDeflateOptions:{level:2}}})
function numberSetting(name:string,low:number,high:number,fallback:number){
 const n=Number(process.env[name])
 return Number.isInteger(n)&&n>=low&&n<=high?n:fallback
}
const match=new Match({...rules,size:numberSetting('TEAM_SIZE',1,6,rules.size),limit:numberSetting('SCORE_LIMIT',1,100,rules.limit),seconds:numberSetting('MATCH_SECONDS',10,3600,rules.seconds)})
const trace=process.env.MATCH_TRACE?createWriteStream(process.env.MATCH_TRACE):null
const clients=new Map<WebSocket,Seat>()
ws.on('connection',socket=>{
 const candidate=match.state.players.find(p=>![...clients.values()].some(c=>c.id===p.id))
 if(!candidate){socket.close(1013,'Full');return}
 if(!clients.size)match.restart()
 const p=match.state.players[candidate.id]
 p.bot=false
 // Joining takes over the current life of this seat. Leaving and rejoining
 // cannot refresh a magazine, health or the respawn timer.
 const c=new Seat(p)
 clients.set(socket,c)
 trace?.write(JSON.stringify(match.state)+"\n")
 socket.send(broadcast(match.state,[])(p.id,0,[],++c.sent))
 socket.on('message',buf=>{
  try{
   const msg=JSON.parse(String(buf)),s=match.state
   if(msg?.seen!==undefined){c.accept(msg.seen);return}
   if(msg?.restart===true&&s.over&&msg.round===s.round){
    match.restart()
    for(const v of clients.values()){
     v.reset(match.state.players[v.id]);v.backlog.length=0
    }
    return
   }
   if(msg&&!s.over)c.receive(msg,s.round,s.players[c.id],performance.now())
  }catch{return}
 })
 socket.on('error',()=>socket.close())
 socket.on('close',()=>{
  match.state.players[c.id].bot=true
  match.brains[c.id]=brain()
  clients.delete(socket)
 })
})
const inputs=new Map<number,Input>()
let then=performance.now(),bank=0,lastBroadcast=0
setInterval(()=>{
 const now=performance.now()
 bank=Math.min(.12,bank+(now-then)/1000);then=now
 if(!clients.size){bank=0;return}
 while(bank>=dt){
  bank-=dt
  inputs.clear()
  for(const c of clients.values())inputs.set(c.id,c.next(match.state.players[c.id],now))
  match.step(inputs)
 }
 if(now-lastBroadcast>=1000/30){
  lastBroadcast=now
  const {round,over}=match.state
  let encode:ReturnType<typeof broadcast>|undefined
  for(const [sock,c] of clients){
   if(sock.readyState!==WebSocket.OPEN||c.finalRound===round)continue
   if(!over&&(sock.bufferedAmount>=250000||c.waiting)){
    c.defer(match.events)
    continue
   }
   if(!encode){
    trace?.write(JSON.stringify(match.state)+"\n")
    encode=broadcast(match.state,match.events)
   }
   sock.send(encode(c.id,c.ack,c.backlog,++c.sent))
   c.backlog.length=0
   if(over)c.finalRound=round
  }
  match.events.length=0
 }
},4)
server.listen(Number(process.env.PORT||5173),process.env.HOST||'127.0.0.1',()=>console.log('Parallax running on port '+(process.env.PORT||5173)))
