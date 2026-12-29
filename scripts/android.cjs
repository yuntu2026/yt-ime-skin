'use strict'
// Diagnostic only. Do not query the user's files, list unrelated apps or change the IME.
const {execFileSync}=require('node:child_process')
function probe(run){
 const rows=run('devices').split(/\r?\n/).map(line=>line.match(/^(\S+)\s+(device|unauthorized|offline|recovery|sideload|bootloader|no permissions)\s*$/)).filter(Boolean)
 if(!rows.length)return {status:'NO_DEVICE'}
 if(rows.length!==1)return {status:'MULTIPLE_DEVICES'}
 const [,serial,state]=rows[0]
 if(state!=='device')return {status:state.toUpperCase().replaceAll(' ','_')}
 const shell=(...args)=>run('-s',serial,'shell',...args).trim()
 const prop=k=>shell('getprop','ro.'+k)
 const current=shell('settings','get','secure','default_input_method').split('/')[0]
 const packages=list=>list.split(/\s+/).filter(i=>i.includes('/')).map(i=>i.split('/')[0])
 const all=packages(shell('ime','list','-a','-s')),enabled=packages(shell('ime','list','-s'))
 const target=p=>/^(?:com\.(?:sogou|baidu)\w*\.\w*(?:input|keyboard|ime)|com\.baidu\.input|com\.sohu\.inputmethod)/i.test(p)
 const inputs=[...new Set([...all,...enabled,current])].filter(p=>target(p)&&/^[\w.]+$/.test(p)).map(pkg=>{
  const version=shell('dumpsys','package',pkg).match(/\bversionName=([^\s]+)/)?.[1]||null
  return {pkg,version,enabled:enabled.includes(pkg),current:current===pkg}
 })
 return {status:'CONNECTED',model:prop('product.model'),android:prop('build.version.release'),size:shell('wm','size'),inputs}
}
module.exports=probe
if(require.main===module){
 try{
  const info=probe((...args)=>execFileSync(process.env.YT_ADB||'adb',args,{encoding:'utf8',timeout:12000,windowsHide:true,maxBuffer:4*1024*1024,stdio:['ignore','pipe','pipe']}))
  console.log(JSON.stringify(info,null,2))
  if(info.status!=='CONNECTED')process.exitCode=2
 }catch(e){console.error(e.code==='ENOENT'?'找不到 adb，请指定 YT_ADB 或安装 Android SDK Platform-Tools':'无法完成设备检查，请复查调试授权与连接');process.exitCode=1}
}
