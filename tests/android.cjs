'use strict'
const assert=require('node:assert/strict')
const probe=require('../scripts/android.cjs')
const sharp=require('../scripts/runtime.cjs')('sharp')
const {theme,presets}=require('../scripts/art.cjs')
const mobile=require('../scripts/mobile.cjs')
async function test(){
 for(const [devices,status] of [['','NO_DEVICE'],['a\tunauthorized','UNAUTHORIZED'],['a\toffline','OFFLINE'],['a\tdevice\nb\tdevice','MULTIPLE_DEVICES']]){
  assert.equal(probe(cmd=>{assert.equal(cmd,'devices');return devices}).status,status)
 }
 const info=probe((...args)=>{
  if(args[0]==='devices')return 'List of devices attached\nSERIAL\tdevice\n'
  assert.deepEqual(args.slice(0,3),['-s','SERIAL','shell'])
  const cmd=args.slice(3).join(' ')
  if(cmd.startsWith('dumpsys package ')){assert.doesNotMatch(cmd,/unrelated/);return ' versionName=1.2.3'}
  return {'settings get secure default_input_method':'com.baidu.input_oppo/.ImeService',
   'ime list -a -s':'com.baidu.input_oppo/.ImeService\ncom.baidu.input_hihonor/com.baidu.input_honor.ImeService\ncom.sohu.inputmethod.sogou/.Service\nunrelated/.Service',
   'ime list -s':'com.baidu.input_oppo/.ImeService','wm size':'Physical size: 1080x2400',
   'getprop ro.product.model':'Sample','getprop ro.build.version.release':'17'}[cmd]
 })
 assert.equal(info.inputs.length,3)
 assert.deepEqual(info.inputs.map(x=>[x.enabled,x.current]),[[true,true],[false,false],[false,false]])
 assert.doesNotMatch(JSON.stringify(info),/SERIAL|unrelated/)
 const image=await sharp({create:{width:64,height:64,channels:4,background:'#423339'}}).png().toBuffer()
 for(const style of Object.keys(presets)){
  const result=await mobile(theme({style}),image)
  for(const [file,w,h] of [['标准屏',1440,1080],['宽屏',1920,900]]){
   const m=await sharp(result['安卓/'+file+'.png']).metadata()
   assert.deepEqual([m.width,m.height,m.format,m.hasAlpha],[w,h,'png',false])
  }
 }
 const im2=await sharp({create:{width:64,height:64,channels:4,background:'#abcdee'}}).png().toBuffer()
 const gif=(await mobile(theme({}),image,{pictures:[image,im2],timeline:[[0,220],[1,170]]}))['安卓/键盘动画.gif']
 const gm=await sharp(gif,{animated:true}).metadata()
 assert.deepEqual([gm.pages,gm.delay,gm.loop],[2,[220,170],0])
 assert.throws(()=>require('../scripts/baidu-style.cjs')(Buffer.from([0x0a,10,1])))
 console.log('PASS Android connection states, IME variants, 8 styles x 2 backgrounds, GIF timing, invalid input')
}
test().catch(e=>{console.error(e);process.exitCode=1})
