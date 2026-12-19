// Run from a checkout after npm run build, with npm run serve in another terminal.
// This exercise uses the shipped menu, game canvas, HUD and physical inputs.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync,statSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {inflateSync} from 'node:zlib'

const url=new URL(process.env.URL||'http://127.0.0.1:5173')
const dir=process.argv[2]||'.cache/shipping'
mkdirSync(dir,{recursive:true})
const digest=data=>createHash('sha256').update(data).digest('hex')
const paths=new Set()
for(const file of readdirSync('dist',{recursive:true})){
 if(!statSync('dist/'+file).isFile())continue
 const uri=file==='index.html'?'/':'/'+file
 paths.add(uri)
 const res=await fetch(new URL(uri,url))
 assert.equal(res.status,200,uri)
 const received=Buffer.from(await res.arrayBuffer())
 assert.equal(digest(received),digest(readFileSync('dist/'+file)),file)
 if(file.endsWith('.bin')){
  assert.deepEqual(received,readFileSync('public/'+file))
  const pixels=inflateSync(received)
  assert.equal(pixels.byteLength,4*(file==='transport.bin'?2048*1890:1024*326+784*1344),file)
 }
 console.log(uri,received.length,digest(received))
}
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
 const errors=[],seen=new Set()
 const p=await b.newPage({viewport:{width:800,height:450}})
 p.on('console',m=>{if(m.type()==='error'||/failed|unavailable|using grid lighting|invalid (?:size|atlas)/i.test(m.text()))errors.push(m.text())})
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('requestfailed',r=>errors.push('request '+r.url()))
 p.on('response',r=>{
  const req=new URL(r.url())
  if(req.protocol==='data:')return
  if(req.origin!==url.origin||r.status()!==200)errors.push([r.url(),r.status()])
  seen.add(req.pathname)
 })
 await p.goto(url.href,{waitUntil:'networkidle'})
 await p.waitForSelector('#sliders select',{state:'attached'})
 assert.deepEqual(seen,paths)
 const initial=await p.evaluate(()=>{
  const gl=document.querySelector('#game').getContext('webgl2')
  const info=gl.getExtension('WEBGL_debug_renderer_info')
  return {hooks:'parallax' in window,quality:document.querySelector('#sliders select').value,
   adapter:gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER),gl:gl.getError()}
 })
 console.log(initial)
 assert.equal(initial.hooks,false)
 assert.equal(initial.gl,0)
 if(/swiftshader/i.test(initial.adapter))assert.equal(initial.quality,'Low')
 const locked=()=>p.waitForFunction(()=>document.pointerLockElement===document.querySelector('#game')&&document.querySelector('#menu').hidden)
 const pause=async()=>{
  await p.evaluate(()=>document.exitPointerLock())
  await p.waitForSelector('#menu:visible')
 }
 const click=async id=>{await p.click('#'+id);await locked()}
 const snap=async name=>p.screenshot({path:dir+'/'+name+'.png'})
 await snap('menu')
 await click('play')
 await p.keyboard.down('ShiftLeft');await p.keyboard.down('KeyW')
 await p.waitForTimeout(470);await p.keyboard.press('KeyX')
 await p.waitForTimeout(280)
 await p.keyboard.up('KeyW');await p.keyboard.up('ShiftLeft')
 await p.mouse.down({button:'right'});await p.waitForTimeout(375)
 await p.mouse.down();await p.waitForTimeout(355);await p.mouse.up()
 await snap('aimed')
 await p.mouse.up({button:'right'})
 await p.keyboard.press('KeyR');await p.waitForTimeout(450)
 await p.keyboard.press('Digit3');await p.waitForTimeout(650)
 await p.mouse.click(420,210)
 await snap('sidearm')
 await pause()
 await p.setViewportSize({width:896,height:504})
 await click('play')
 await p.keyboard.press('Digit1')
 await p.keyboard.down('Tab')
 await p.waitForFunction(()=>document.querySelector('#hud').width===896)
 await snap('score')
 await p.keyboard.up('Tab');await pause()
 for(let i=0;i<2;i++){
  await click('restart')
  await p.waitForTimeout(540)
  await p.mouse.click(455,253)
  await pause()
 }
 await p.click('#quit')
 await p.waitForSelector('#online:visible')
 await p.click('#options')
 const picker=p.locator('#sliders select')
 await picker.selectOption('Balanced')
 await p.click('#back')
 await p.reload({waitUntil:'networkidle'})
 assert.equal(await picker.inputValue(),'Balanced')
 assert.equal(await p.evaluate(()=>document.querySelector('#game').getContext('webgl2').getError()),0)
 assert.deepEqual(errors,[])
 console.log('Verified',seen.size,'production resources, no client hooks, capture, pause, resize, two restarts, leave, persisted graphics and no client errors')
}finally{await b.close()}
