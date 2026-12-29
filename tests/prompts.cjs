'use strict'
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process')
if(process.platform!=='win32')throw Error('Windows only')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'yt-consent-'))
let cmd=fs.readFileSync(path.resolve(process.argv[2],'安装助手.cmd'),'utf8').replace(/\r/g,'')
cmd=cmd.replace(/\n:probeSG[\s\S]*?\n:win11/,'\n:probeSG\nexit /b 1\n:probeMS\nexit /b 1\n:win11')
 .replace(/\nif not exist .*?winget.exe.*?\n[\s\S]*?\n:skipSG/,'\necho TEST_SG_APPROVED\ngoto done\n:site\necho TEST_SITE\ngoto done\n:skipSG')
 .replace(/\n:apply[\s\S]*?\n:next/,'\n:apply\nexit /b 8\n:next')
 .replace(/\nif not errorlevel 1 goto skipMS[\s\S]*?\n:skipMS/,'\nif not errorlevel 1 goto skipMS\n:addMS\necho TEST_MS_APPROVED\ngoto done\n:skipMS')
 .replace(/\n:msfail[\s\S]*?\n:failure/,'\n:msfail\nexit /b 7\n:failure')
assert(cmd.includes('SOGOU_CONSENT_REQUIRED')&&cmd.includes('MS_CONSENT_REQUIRED'))
assert(!/Start-Process|winget\.exe|Set-WinUserLanguageList|start ""/i.test(cmd))
fs.writeFileSync(path.join(dir,'probe.cmd'),cmd.replace(/\n/g,'\r\n'))
fs.writeFileSync(path.join(dir,cmd.match(/set "dynamic=(.+\.ssf)"/)[1]),'')
for(const [mode,key,token,code] of [['dynamic','N','SOGOU_SKIPPED',3],['dynamic','Y','TEST_SG_APPROVED',0],['dynamic','S','TEST_SITE',0],['microsoft','N','MS_SKIPPED',3],['microsoft','Y','TEST_MS_APPROVED',0]]){
 const r=spawnSync(process.env.ComSpec,['/d','/c','probe.cmd',mode],{cwd:dir,input:key+'\r\n',encoding:'utf8',timeout:6000})
 assert.equal(r.status,code,r.stdout+r.stderr);assert(r.stdout.includes(token));console.log('PASS simulation',token)
}

for(const [mode,approved,token,code] of [
 ['dynamic','','SOGOU_CONSENT_REQUIRED',3],['microsoft','','MS_CONSENT_REQUIRED',3],
 ['dynamic','microsoft','SOGOU_CONSENT_REQUIRED',3],['microsoft','sogou','MS_CONSENT_REQUIRED',3],
 ['dynamic','sogou','TEST_SG_APPROVED',0],['microsoft','microsoft','TEST_MS_APPROVED',0]]){
 const r=spawnSync(process.env.ComSpec,['/d','/c','probe.cmd',mode],{cwd:dir,env:{...process.env,YT_AGENT:'1',YT_APPROVED:approved},stdio:['ignore','pipe','pipe'],encoding:'utf8',timeout:6000})
 assert.equal(r.status,code,r.stdout+r.stderr);assert(r.stdout.includes(token),r.stdout)
 console.log('PASS agent',mode,token)
}
