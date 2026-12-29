'use strict'
// Agent entry point. Never execute a script from an imported ZIP.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {spawnSync,execFileSync}=require('node:child_process')
const {createHash,randomBytes}=require('node:crypto')
const digest=b=>createHash('sha256').update(b).digest('hex')
function windows(dir,mode,approval){
 if(!['check','dynamic','static','microsoft','restore'].includes(mode))throw Error('未知操作')
 if(approval && approval!=='--approved-'+(mode==='microsoft'?'microsoft':'sogou'))throw Error('确认项与平台不符')
 if(process.platform!=='win32')return {status:'WINDOWS_REQUIRED'}
 const manifest=fs.readFileSync(path.join(dir,'校验.sha256'),'utf8').split(/\r?\n/)
 const lines=manifest.filter(s=>s.endsWith('·动态.ssf')&&!s.includes('/'))
 if(lines.length!==1)throw Error('缺少本次生成的成品目录')
 const title=lines[0].slice(66).replace(/·动态\.ssf$/,'')
 if(!/^[\p{L}\p{N}· _-]{1,28}$/u.test(title)||title.trim()!==title)throw Error('名称异常')
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'yt-ime-'))
 try{
  for(const file of [title+'·动态.ssf',title+'·静态.ssf','Win11-文本输入.png']){
   const bytes=fs.readFileSync(path.join(dir,file))
   if(!manifest.includes(digest(bytes)+'  '+file))throw Error('成品校验不匹配 '+file)
   fs.writeFileSync(path.join(tmp,file),bytes,{flag:'wx'})
  }
  const cmd=fs.readFileSync(path.join(__dirname,'../templates/setup.cmd'),'utf8')
   .replaceAll('@@id@@',lines[0].slice(0,16)).replaceAll('@@name@@',title).replace(/\r?\n/g,'\r\n')
  fs.writeFileSync(path.join(tmp,'agent.cmd'),cmd)
  const result=spawnSync(path.join(process.env.SystemRoot,'System32','cmd.exe'),['/d','/c','agent.cmd',mode],
   {cwd:tmp,encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','pipe'],timeout:approval?600000:90000,
    env:{...process.env,YT_AGENT:'1',YT_APPROVED:approval?.slice(11)||''}})
  if(result.error)throw result.error
  if(result.stderr)process.stderr.write(result.stderr)
  process.stdout.write(result.stdout)
  process.exitCode=result.status??1
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
}
function send(file,kind,run){
 if(!['baidu','sogou'].includes(kind))throw Error('指定 baidu 或 sogou')
 const bytes=fs.readFileSync(file)
 const ext=bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))?'png':
  /^GIF8[79]a/.test(bytes.subarray(0,6).toString())?'gif':null
 if(!ext||bytes.length>32*1024*1024)throw Error('只允许本次生成的单张 PNG 或 GIF')
 let target
 const info=require('./android.cjs')((...args)=>{
  if(args[0]==='-s')target=args[1]
  return run(...args)
 })
 if(info.status!=='CONNECTED')return {status:info.status}
 const ime=info.inputs.find(i=>i.current&&(kind==='baidu'?/^com\.baidu/:/^com\.(sohu|sogou)/).test(i.pkg))
 if(!ime)return {status:'CHECK_CURRENT_IME',inputs:info.inputs}
 const album='YT-IME-'+randomBytes(6).toString('hex'),dir='/sdcard/Pictures/'+album,dest=dir+'/keyboard.'+ext
 const adb=(...a)=>run('-s',target,...a)
 if(adb('shell','settings','get','secure','default_input_method').trim().split('/')[0]!==ime.pkg)throw Error('输入法已改变')
 adb('shell','mkdir',dir)
 adb('push',path.resolve(file),dest)
 if(adb('shell','sha256sum',dest).split(/\s/)[0]!==digest(bytes))throw Error('手机文件未通过校验')
 let scanRequested=false
 try{adb('shell','am','broadcast','-a','android.intent.action.MEDIA_SCANNER_SCAN_FILE','-d',new URL('file:'+dest).href);scanRequested=true}catch{}
 return {status:'TRANSFER_VERIFIED_APPLY_PENDING',album,scanRequested,ime}
}
module.exports={windows,send}
if(require.main===module)try{
 const [mode,file,arg]=process.argv.slice(2)
 if(!file)throw Error('需要成品目录或单张手机图片路径')
 const result=mode==='android-send'?send(file,arg,(...a)=>execFileSync(process.env.YT_ADB||'adb',a,
  {encoding:'utf8',timeout:30000,windowsHide:true,maxBuffer:4194304,stdio:['ignore','pipe','pipe']})):windows(file,mode,arg)
 if(result){console.log(JSON.stringify(result));process.exitCode=2}
}catch(e){console.error(e.cmd?'设备命令未完成，请复查连接、权限及当前键盘':e.message);process.exitCode=1}
