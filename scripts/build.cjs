'use strict'
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto')
const {portrait,theme,windows,presets}=require('./art.cjs')
const makeSkin=require('./skin.cjs'),Zip=require('./runtime.cjs')('jszip')
const tpl=n=>fs.readFile(path.join(__dirname,'../templates',n),'utf8')
const sha=b=>crypto.createHash('sha256').update(b).digest('hex')
const b64=b=>b.toString('base64')
const fill=(s,data)=>s.replace(/@@(\w+)@@/g,(_,k)=>{if(typeof data[k]!=='string')throw Error('模板缺少 '+k);return data[k]})
async function main(config,out){
 if(!config||!out)throw Error('用法 node scripts/build.cjs 配置.json 新输出目录')
 const c=typeof config==='object'?config:JSON.parse((await fs.readFile(config,'utf8')).replace(/^\uFEFF/,''))
 const dir=typeof config==='object'?process.cwd():path.dirname(path.resolve(config))
 if(typeof c.name!=='string'||!/^[\p{L}\p{N}· _-]{1,28}$/u.test(c.name)||c.name.trim()!==c.name||!c.name)throw Error('名称应为 1 至 28 个中英文字符、数字、空格或间隔号')
 const example=c.short??["chun","春","纯","唇","醇","淳"]
 if(!Array.isArray(example)||example.length!==6||!example.every(s=>typeof s==='string'&&s.length>0&&s.length<=24))throw Error('short 需要拼音和五个候选词')
 if(c.headline!=null&&(typeof c.headline!=='string'||c.headline.length>22))throw Error('宣传标题限 22 字')
 if(c.variants!=null&&(!Array.isArray(c.variants)||c.variants.length>6||!c.variants.every(a=>Object.hasOwn(presets,a))||new Set(c.variants).size!==c.variants.length))throw Error('variants 需要不重复的风格名称，最多六套')
 try{await fs.access(out);throw Error('输出目录已存在，请更换目录')}catch(e){if(e.code!=='ENOENT')throw e}
 const {src:asset,t,subject,cards,draft}=await require('./design.cjs').assets(dir,c)
 const cover=c.cover?(await portrait(dir,c.cover,c.coverCell)).image:subject
 if(draft)console.warn('仅为排版试色，人物尚未重绘。请传入同画风的 --icons 或使用已重绘的 --art-ready 主体')
 const win=await windows(t,cover,cards)
 const skin=await makeSkin(dir,c,t,subject,{cards})
 const poster=c.xhs?await require('./post.cjs')({dir,c,t,subject,win,skin,example}):[]
 const name=c.name
 if(c.variants?.length&&(c.art||c.icons))throw Error('多画风请用 series.cjs 分别传入各自的重绘素材')
 const data={...t,style:[t.art,t.material,t.level,draft?'试色 · 人物未重绘':''].filter(Boolean).join(' · '),name,mode:skin.mode,panel:b64(skin.stable['panel.png']),cover:b64(skin.avatar),win:b64(win),ssf:b64(skin.dynamicSSF),preview:b64(skin.preview),example:JSON.stringify(example).replaceAll('<','\\u003c'),inkMode:t.dark?'浅':'深',dynamic:b64(skin.loop['panel.png']),staticSSF:b64(skin.staticSSF),pin:b64(skin.loop['pin.png']),words:b64(skin.loop['words.png'])}
 const html=fill(await tpl('preview.html'),data)
 const setup=fill(await tpl('setup.cmd'),{name,id:sha(skin.dynamicSSF).slice(0,16)}).replace(/\r?\n/g,'\r\n')
 const guide=`${name}  /  ${t.art} · ${t.material} · ${t.level}  /  ${skin.mode}
预览后告诉 Agent「安装这款」即可。离线自行安装时，解压后双击对应的 .ssf，或使用可信包中的安装助手.cmd。
搜狗拼音
  选择动态或静态。没安装搜狗时可选择 Y 交互安装、N 跳过或 S 打开官网 https://pinyin.sogou.com/ 。
  不想运行脚本时，直接双击对应 .ssf。切到搜狗中文，输入拼音检查。分窗跟随和同窗在同一份 SSF 里。
  跟随需在搜狗外观里启用「分窗口显示拼音和候选」，切回同窗可关闭。设置影响其他皮肤。
  ${c.animation?'角色按时间表循环播放。':'单张图片仅装饰循环，角色保持原状。'}未接入逐键事件。
  切换造型可在搜狗的「我的皮肤」里选择已装的一套。若有「更多风格」，可双击其中的 .ssf。
Windows 微软拼音
  助手会检查语言配置，缺失时询问后添加，不移除其他键盘。若缺少基本键入组件，请从语言选项下载。
  Win11 新版输入体验可编辑「设置 → 个性化 → 文本输入」里的自定义主题，
  选择已定位的 background.png 或包内 Win11-文本输入.png，文字选${data.inkMode}色，保存并应用。
  系统负责裁剪，其他输入面板也可能一起变化。Windows 10 仅预览主题图。
恢复
  先记住原主题。助手保留首次识别到的本地搜狗皮肤副本。使用选项 5 或在搜狗皮肤列表选回。
  Win11 选项 6 会显示首次记录和当前主题名、编号。选回原主题后可复查，仍需试打确认画面。\n  只记录选择，不备份已有自定义主题内容。如要保留旧自定义主题，勿直接覆盖。新增键盘可在语言选项中单独移除。
  安装助手不会卸载软件。背景和可用备份保存在用户本机的 %LOCALAPPDATA%\\YuntuIME 下。
${cards.length?'主像和装饰取自本套九格贴纸。':asset.photo?'本次为照片头像模式，采用圆形取景。':'本次保留透明轮廓。'}
配色  正文 ${t.ink}   首选 ${t.red}   装饰 ${t.gold}   底色 ${t.paper}`
 const files={
  [name+'·静态.ssf']:skin.staticSSF,[name+'·动态.ssf']:skin.dynamicSSF,
  'Win11-文本输入.png':win,'Win11-配色.json':JSON.stringify({text:t.ink,first:t.red,accent:t.gold,background:t.paper,textMode:data.inkMode+'色'},null,2),
  '安装助手.cmd':setup,'使用与恢复.txt':'\ufeff'+guide,'预览.html':html,'状态栏.png':skin.preview,
  '分窗预览.png':skin.loop['pin.png'],'同窗预览.png':skin.loop['panel.png']
 }
 if(c.animation)files['角色动作.png']=skin.avatar
 if(c.android===true)Object.assign(files,await require('./mobile.cjs')(t,cover,skin.poses,cards))
 for(const [n,b] of poster)files['小红书/'+n]=b
 for(const style of c.variants||[]){
  if(style===t.style)continue
  const opt={...c,art:undefined,material:undefined,style,colors:undefined,motif:undefined,name:name.slice(0,22)+'·'+style}
  const v=theme(opt,asset.palette||asset.accent)
  const variant=await makeSkin(dir,opt,v,subject)
  files['更多风格/'+opt.name+'.ssf']=variant.dynamicSSF
  files['更多风格/'+opt.name+'.png']=await windows(v,cover)
 }
 if(c.looks!==undefined){
  if(!Array.isArray(c.looks)||c.looks.length>6)throw Error('looks 最多六套')
  for(const [i,item] of c.looks.entries()){
   if(!item||typeof item!=='object'||typeof item.name!=='string'||!/^[\p{L}\p{N}·_-]{1,12}$/u.test(item.name))throw Error('造型名称需为 1 至 12 个文字或数字')
   const pic=await portrait(dir,item.image||c.image,item.cell)
   const opt={name:name.slice(0,14)+'·'+(i+1)+item.name,animation:item.animation}
   const variant=await makeSkin(dir,opt,t,pic.image,{staticOnly:!item.animation})
   const key='更多造型/'+opt.name
   files[key+'.ssf']=item.animation?variant.dynamicSSF:await makeSkin.pack(opt.name,t,variant.stable)
   files[key+'-背景.png']=await windows(t,pic.image)
   files[key+'-预览.png']=variant.stable['panel.png']
  }
 }
 files['校验.sha256']=Object.entries(files).map(([n,b])=>sha(b)+'  '+n).join('\n')
 const zip=new Zip()
 for(const [n,b] of Object.entries(files))zip.file(n,b,{date:new Date(Date.UTC(2025,0,1))})
 const body=await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE'})
 await Zip.loadAsync(body,{checkCRC32:true})
 await fs.mkdir(out)
 for(const [n,b] of Object.entries({...files,[name+'·成品.zip']:body})){
  const file=path.join(out,n)
  await fs.mkdir(path.dirname(file),{recursive:true})
  await fs.writeFile(file,b,{flag:'wx'})
 }
 console.log(JSON.stringify({out:path.resolve(out),art:t.art,material:t.material,level:t.level,draft,style:t.style,mode:skin.mode,poster:poster.length,photo:asset.photo}))
}
module.exports=main
if(require.main===module)main(...process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1})
