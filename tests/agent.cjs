'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {send}=require('../scripts/install.cjs')
const {theme,presets,render}=require('../scripts/art.cjs')
const rekey=require('../scripts/baidu-diy.cjs')
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'yt-ime-test-'))
async function test(){
 const src=path.join(dir,'test.png')
 fs.writeFileSync(src,await render(120,120,'<circle cx="60" cy="60" r="50" fill="#457abb"/>'))
 let pushed,scan=false,hash=true
 function run(...a){
  if(a[0]==='devices')return 'demo\tdevice\n'
  assert.deepEqual(a.slice(0,2),['-s','demo'])
  if(a[2]==='push'){
   assert.equal(a[3],src)
   assert.match(a[4],/^\/sdcard\/Pictures\/YT-IME-[a-f0-9]{12}\/keyboard\.png$/)
   pushed=a[4];return ''
  }
  const cmd=a.slice(3).join(' ')
  if(cmd==='settings get secure default_input_method'||cmd.startsWith('ime list '))return 'com.baidu.input_oppo/.Service'
  if(cmd.startsWith('dumpsys package'))return 'versionName=1.2'
  if(/^(getprop ro\.|wm size|mkdir \/sdcard\/Pictures\/YT-IME-)/.test(cmd))return ''
  if(cmd==='sha256sum '+pushed)return hash?require('node:crypto').createHash('sha256').update(fs.readFileSync(src)).digest('hex'):'bad'
  if(cmd.startsWith('am broadcast ')&&new URL(cmd.split(' ').at(-1)).pathname===pushed){scan=true;return ''}
  throw Error(cmd)
 }
 assert.equal(send(src,'baidu',()=>'' ).status,'NO_DEVICE')
 assert.equal(send(src,'sogou',run).status,'CHECK_CURRENT_IME')
 assert.equal(pushed,undefined)
 assert.equal(send(src,'baidu',run).status,'TRANSFER_VERIFIED_APPLY_PENDING')
 assert(scan);hash=false;scan=false
 assert.throws(()=>send(src,'baidu',run),/校验/);assert(!scan)
 assert.throws(()=>send(__filename,'baidu',run),/PNG/)
 console.log('PASS simulated Android device guard, current IME, single file, hash and pending state')
 const caps=new Set(),down=new Set(),icons=new Set()
 for(const style of Object.keys(presets)){
  const {z}=await rekey.mock({image:src,level:'普通',style})
  const bytes=k=>z.file('res/'+k+'.png').async('base64')
  caps.add(await bytes('res_btn_1'));down.add(await bytes('res_btn_2'));icons.add(await bytes('res_fore2_2'))
  assert.notEqual(await bytes('yt_dark_1'),await bytes('yt_dark_2'))
  assert.notEqual(await bytes('res_btn_1'),await bytes('res_btn_2'))
  assert(!z.file('diy/config.json'))
 }
 for(const group of [caps,down,icons])assert.equal(group.size,8)
 console.log('PASS 8 styles: distinct caps, pressed states, icons. No DIY data in design mock.')
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>fs.rmSync(dir,{recursive:true,force:true}))
