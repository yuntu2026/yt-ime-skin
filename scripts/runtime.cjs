'use strict'
// Cache dependencies outside the Skill so a subsequent update sees only release files.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {createRequire}=require('node:module'),{spawnSync}=require('node:child_process')
const {createHash}=require('node:crypto')
const root=path.resolve(__dirname,'..')
const read=f=>fs.readFileSync(path.join(root,f))
const id=createHash('sha256').update(read('package-lock.json')).digest('hex').slice(0,16)
const dir=path.join(os.homedir(),'.cache','yt-ime-skin',id+'-'+process.platform+'-'+process.arch)
const installed=createRequire(path.join(dir,'package.json'))
const versions=JSON.parse(read('package.json')).dependencies
function check(load){
 try{
  for(const k of Object.keys(versions)){
   const v=k==='sharp'?load(k).versions.sharp:load(k+'/package.json').version
   if(versions[k]!==v)return false
  }
  return true
 }catch{return false}
}
function setup(forceLocal){
 if(!require('node:zlib').crc32)throw Error('请使用 Node.js 22.15 以上')
 if(fs.existsSync(path.join(dir,'node_modules'))&&check(installed))return installed
 if(!forceLocal&&check(require))return require
 if(!forceLocal)throw Error('请先在 Skill 目录运行 node scripts/runtime.cjs')
 fs.mkdirSync(dir,{recursive:true})
 for(const name of ['package.json','package-lock.json'])fs.writeFileSync(path.join(dir,name),read(name))
 const args=['ci','--ignore-scripts','--no-audit','--no-fund']
 const win=process.platform==='win32'
 const exe=process.env.YT_NPM_CLI?process.execPath:win?process.env.ComSpec:'npm'
 const cmd=process.env.YT_NPM_CLI?[process.env.YT_NPM_CLI,...args]:win?['/d','/c','npm.cmd',...args]:args
 const task=spawnSync(exe,cmd,{cwd:dir,stdio:'inherit',timeout:180000})
 if(task.status!==0||!check(installed))throw Error('依赖安装未完成。请检查 Node、npm 和网络；可用 YT_NPM_CLI 指定可信 npm-cli.js 的绝对路径。')
 return installed
}
if(require.main===module){
 try{setup(true);console.log('READY',dir)}
 catch(e){console.error(e.message);process.exitCode=1}
}else module.exports=setup(false)
