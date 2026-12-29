'use strict'
// Build static and animated comparisons from matching artwork, without a phone or installed IME.
const path=require('node:path'),fs=require('node:fs/promises')
const {assets,levels}=require('./design.cjs'),{svg,windows,mix}=require('./art.cjs')
const skin=require('./skin.cjs'),keyboard=require('./keyboard.cjs')
const sharp=require('./runtime.cjs')('sharp')
async function desktop(t,s){
 const images=[]
 const add=(input,left,top)=>images.push({input,left,top})
 const text=(str,x,y,size,color=t.ink,bold=false)=>'<text font-family="Microsoft YaHei UI,Microsoft YaHei,sans-serif" x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+(bold?700:400)+'" fill="'+color+'">'+str+'</text>'
 const row=(x,y)=>['1  晚风','2  万丰','3  晚枫'].map((word,i)=>text(word,x+i*64,y,16,i?t.ink:t.red,i===0)).join('')
 add(s.stable['panel.png'],20,0)
 add(s.preview,417,28)
 // Respect the SSF horizontal split margins. Text expands just the center.
 const p=s.stable['pin.png']
 for(const [left,width,x,target] of [[0,29,20,29],[29,14,49,50],[43,83,99,83]]){
  add(await sharp(p).extract({left,top:0,width,height:83}).resize(target,83,{fit:'fill'}).png().toBuffer(),x,125)
 }
 add(s.stable['words.png'],190,159)
 const labels=text('wan’feng',55,55,16)+row(55,83)+'<path d="M55 62H253" stroke="'+t.gold+'"/>'+text('hua',51,185,15)+['1 花','2 画','3 华'].map((v,i)=>text(v,206+i*43,188,15,i?t.ink:t.red,!i)).join('')
 add(svg(622,234,labels),0,0)
 for(const [i,suffix] of ['','_hover','_down'].entries()){
  add(s.stable[['cn','zh','m'][i]+suffix+'.png'],446+i*47,159)
 }
 const bg=mix('#ffffff',t.red,.084)
 return sharp({create:{width:622,height:234,channels:4,background:bg}}).composite(images).png().toBuffer()
}
async function previewLoop(t,s){
 const frames=[],{duration}=s.cycles['panel.png']
 for(let i=0;i<duration.length;i++){
  const stable={...s.stable}
  for(const [file,cycle] of Object.entries(s.cycles))stable[file]=cycle.frames[i]
  frames.push(await desktop(t,{preview:s.preview,stable}))
 }
 return require('./apng.cjs')(frames,duration)
}
async function build(config,out){
 const base=path.dirname(path.resolve(config))
 const data=JSON.parse((await fs.readFile(config,'utf8')).replace(/^\uFEFF/,''))
 if(typeof data.name!=='string'||!/^[\p{L}\p{N}· _-]{1,14}$/u.test(data.name)||!Array.isArray(data.variants)||!data.variants.length)throw Error('指定简短名称和至少一套重绘素材')
 const records=[],sets=new Map(),seen=new Set()
 for(const v of data.variants){
  if(!v.art||!v.icons)throw Error('每种画风需要提供对应九格贴纸')
  const look=require('./design.cjs').resolve(v)
  const id=look.art+'·'+look.material
  if(seen.has(id))throw Error('请去掉重复搭配 '+id)
  seen.add(id)
  const hash=require('node:crypto').createHash('sha256').update(await fs.readFile(path.resolve(base,v.icons))).digest('hex')
  if(sets.has(hash)&&sets.get(hash)!==look.art)throw Error('不同画风不能共用同一张贴纸表')
  sets.set(hash,look.art)
 }
 await fs.mkdir(out)
 for(const v of data.variants){
  let shared
  for(const level of levels){
   const c={...v,level,image:path.resolve(base,data.image),icons:path.resolve(base,v.icons)}
   if(!shared)shared=await assets(base,c)
   const t=require('./art.cjs').theme(c,shared.selected||shared.src.accent)
   const a={...shared,t},{cards,subject}=a
   const tag=[t.art,t.material,t.level].join('·'),name=data.name+'·'+tag
   const dir=path.join(out,tag)
   await keyboard(c,dir,a)
   const motion=v.motion!==false
   const s=await skin(base,{...c,name},t,subject,{staticOnly:!motion,capture:motion,cards})
   const put=(file,b)=>fs.writeFile(path.join(dir,file),b,{flag:'wx'})
   await put(name+'.ssf',await skin.pack(name,t,s.stable))
   await put('电脑-设计模拟.png',await desktop(t,s))
   if(motion){
    await put(name+'·动态.ssf',s.dynamicSSF)
    await put('电脑-动态预览.png',await previewLoop(t,s))
   }
   await put('微软拼音背景.png',await windows(t,subject,cards))
   const mobile=await require('./mobile.cjs')(t,subject,null,cards)
   await put('手机底图.png',mobile['安卓/标准屏.png'])
   await put('手机宽屏.png',mobile['安卓/宽屏.png'])
   records.push({name,mode:motion?s.mode:null,art:t.art,material:t.material,level,tag,palette:[t.ink,t.red,t.gold,t.paper]})
  }
 }
 const page=await fs.readFile(path.join(__dirname,'../templates/series.html'),'utf8')
 await fs.writeFile(path.join(out,'选款.html'),page.replaceAll('@@TITLE@@',data.name).replace('@@DATA@@',JSON.stringify(records)),{flag:'wx'})
}
module.exports={desktop,build,previewLoop}
if(require.main===module)build(...process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1})
