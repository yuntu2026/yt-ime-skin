'use strict'
// Decode the full-size frame format we emit. Verify pixels, timing, and the SSF links.
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path')
const {pathToFileURL,fileURLToPath}=require('node:url'),{crc32}=require('node:zlib')
const runtime=require('../scripts/runtime.cjs'),sharp=runtime('sharp'),{chromium}=runtime('playwright-core')
function unpack(png){
 const frames=[],delay=[]
 let count=0
 for(let pos=8;pos<png.length;){
  const n=png.readUInt32BE(pos),type=png.toString('ascii',pos+4,pos+8)
  const raw=png.subarray(pos+8,pos+8+n)
  assert.equal(png.readUInt32BE(pos+8+n),crc32(png.subarray(pos+4,pos+8+n)))
  if(type==='acTL')count=raw.readUInt32BE(0)
  if(type==='fcTL'){
   frames.push([png.subarray(0,33)])
   delay.push(raw.readUInt16BE(20)*1000/raw.readUInt16BE(22))
  }
  if(type==='IDAT')frames.at(-1).push(png.subarray(pos,pos+12+n))
  if(type==='fdAT'){
   const chunk=Buffer.alloc(n+8)
   chunk.writeUInt32BE(n-4);chunk.write('IDAT',4);raw.copy(chunk,8,4)
   chunk.writeUInt32BE(crc32(chunk.subarray(4,-4)),n+4)
   frames.at(-1).push(chunk)
  }
  pos+=n+12
 }
 assert.equal(count,frames.length)
 assert(count>1&&delay.every(d=>d>0))
 return {frames:frames.map(parts=>Buffer.concat([...parts,png.subarray(-12)])),delay}
}
async function check(buf,gif){
 const {frames,delay}=unpack(buf),pixels=[]
 for(const frame of frames)pixels.push(await sharp(frame).ensureAlpha().raw().toBuffer())
 assert(pixels.some(p=>!p.equals(pixels[0])))
 if(gif){
  const {width,height}=await sharp(frames[0]).metadata()
  if(gif.endsWith('.png')){
   const bordered=[]
   const mask=Buffer.from(`<svg width="${width}" height="${height}"><rect width="100%" height="100%" rx="16" fill="white"/></svg>`)
   for(const frame of frames)bordered.push(await sharp(frame).composite([{input:mask,blend:'dest-in'}]).png({compressionLevel:9}).toBuffer())
   const animation=require('../scripts/apng.cjs')(bordered,delay)
   assert.deepEqual(await check(animation),delay)
   await fs.writeFile(gif,animation,{flag:'wx'})
   return delay
  }
  await sharp(Buffer.concat(pixels),{raw:{width,height:height*frames.length,pageHeight:height,channels:4}})
    .gif({delay,loop:0,dither:0,effort:7}).toFile(gif)
  assert((await sharp(gif,{animated:true}).metadata()).pages>1)
 }
 return delay
}
async function run(dir,gif){
 const browser=await chromium.launch(process.env.YT_BROWSER?{executablePath:process.env.YT_BROWSER}:{channel:'msedge'})
 try{
 const p=await browser.newPage({reducedMotion:'reduce'})
 await p.goto(pathToFileURL(path.resolve(dir,'选款.html')).href)
 const link=p.locator('#ssf'),pc=p.locator('#pc')
 assert.match(await link.innerText(),/静态/)
 for(const level of ['简约','普通','华丽']){
  await p.locator('#levels').getByText(level).click()
  for(const state of ['静态','动态']){
   await p.locator('#motion').getByText(state).click()
   await p.evaluate(()=>Promise.all(Array.from(document.images,i=>i.decode())))
   const fname=fileURLToPath(await link.evaluate(a=>a.href))
   assert(fname.includes(level)&&fname.endsWith('·动态.ssf')===(state==='动态'))
   const zip=await runtime('jszip').loadAsync(await fs.readFile(fname),{checkCRC32:true})
   const preview=await fs.readFile(fileURLToPath(await pc.evaluate(i=>i.src)))
   const delay=state==='动态'?await check(preview,level==='普通'?gif:null):null
   for(const f of ['panel.png','pin.png','words.png']){
    const buf=await zip.file(f).async('nodebuffer')
    if(delay)assert.deepEqual(await check(buf),delay)
    else assert(!buf.includes(Buffer.from('acTL')))
   }
   console.log(level,state,delay?.length||1,'frames OK')
  }
 }
 }finally{await browser.close()}
}
run(...process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1})
