'use strict'
const sharp=require('./runtime.cjs')('sharp'),Zip=require('./runtime.cjs')('jszip'),apng=require('./apng.cjs')
const {render,portrait,mix}=require('./art.cjs')
const bgr=s=>'0x'+s.slice(1).match(/../g).reverse().join('')
async function overlay(base,image,left,top,size){
 const input=await sharp(image).resize(size,size,{fit:'contain',background:'#0000'}).png().toBuffer()
 return sharp(base).composite([{input,left,top}]).ensureAlpha().png().toBuffer()
}
async function poses(dir,c,subject){
 if(!c.animation)return {mode:'装饰循环',pictures:[subject],timeline:[[0,1000]]}
 const {sheet,grid=[3,2],timeline=[[0,1300],[1,160],[0,860],[2,175],[3,230],[4,185],[3,230],[4,185],[2,145],[5,850]]}=c.animation
 if(!Array.isArray(grid)||grid.length!==2||!grid.every(v=>Number.isInteger(v)&&v>=1)||grid[0]*grid[1]>36)throw Error('动作表格应为 1 至 36 格')
 if(!Array.isArray(timeline)||timeline.length<2||timeline.length>72||!timeline.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isInteger)&&p[0]>=0&&p[0]<grid[0]*grid[1]&&p[1]>=50&&p[1]<=5000)||new Set(timeline.map(x=>x[0])).size<2) throw Error('动作时间表需要至少两种姿势，每帧 50 至 5000 毫秒')
 const pictures=[]
 for(const i of new Set(timeline.map(p=>p[0])))pictures[i]=(await portrait(dir,sheet,[...grid,i],false)).image
 return {mode:'角色循环',pictures,timeline}
}
async function bar(t,img,cards=[]){
 const {red,gold,paper,shell,ink,soft}=t,files={}
 const design=require('./key-theme.cjs')(t,false)
 const base=await render(182,68,shell(182,16,50)+`<path d="M102 30v21m36 -21v21" stroke="${gold}" opacity=".65"/>`)
 files['silk.png']=await overlay(base,t.simple?img:cards[4]||img,3,2,60)
 if(t.rich&&cards.length)files['silk.png']=await overlay(files['silk.png'],cards[7],50,41,19)
 for(const suffix of ['','_hover','_down']){
  const color=suffix?paper:red
  const paths={cn:'M8 12H28V23H8ZM18 7V29',en:'M25 10H12V26H25M13 18H23',zh:'M10 21l3 3M23 21a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',us:'M11 23l-1 3M24 23h.2',m:'M9 12H27M9 18H27M9 24H27'}
  if(t.pixel)Object.assign(paths,{m:'M8 11H28M8 18H28M8 25H28',zh:'M10 19v4H7M22 21h3v3h-3Z',us:'M12 21v4H9M24 22h1'})
  for(const [key,d] of Object.entries(paths)){
   files[key+suffix+'.png']=await render(36,36,(suffix?`<rect x="3" y="3" width="30" height="30" rx="${Math.round(design.r/2)}" fill="${suffix==='_hover'?red:ink}"/>`:'')+
   `<path d="${d}" fill="none" stroke="${color}" stroke-width="${['us','zh'].includes(key)?3:design.weight*.25}" stroke-linecap="${design.end}" stroke-linejoin="${design.join}"/>`)
  }
 }
 const preview=await sharp(files['silk.png']).composite(['cn','zh','m'].map((k,i)=>({input:files[k+'.png'],left:68+i*36,top:24}))).png().toBuffer()
 return {files,preview}
}
function config(name,t){
 const {ink,red,gold}=t
 const same=k=>`[Scheme_${k}1]
pic=panel.png
layout_horizontal=0,46,111
layout_vertical=0,87,12
pinyin_marge=37,4,34,118
zhongwen_marge=5,18,34,118
separator=${bgr(gold)},34,118
transparent_color_enable=0
layered=1
custom_cnt=0`
 const split=k=>`[Scheme_${k}2]
pinyin_pic=pin.png
pinyin_layout_horizontal=0,29,83
pinyin_layout_vertical=0,48,22
pinyin_marge=44,18,31,85
zhongwen_pic=words.png
zhongwen_layout_horizontal=0,19,53
zhongwen_layout_vertical=0,18,16
zhongwen_marge=12,13,17,58
transparent_color_enable=0
layered=1
custom_cnt=0`
 const ini=`[General]
skin_name=${name}
skin_version=0.2
skin_author=YT
skin_info=Windows

[Display]
font_size=16
font_ch=Microsoft YaHei UI
font_en=Segoe UI
pinyin_color=${bgr(ink)}
zhongwen_first_color=${bgr(red)}
zhongwen_color=${bgr(ink)}
comphint_color=${bgr(ink)}
use_gdip=1
aero=0
glow=0
LargeFontSupport=1

${[same('H'),same('V'),split('H'),split('V')].join('\n\n')}

[StatusBar]
pic=silk.png
cn_en_display=1
cn_en_pos=68,24
biaodian_display=1
biaodian_pos=104,24
menu_display=1
menu_pos=140,24
${['','_hover','_down'].map(s=>'cn_en'+s+'=cn'+s+'.png,en'+s+'.png,en'+s+'.png\nmenu'+s+'=m'+s+'.png\nbiaodian'+s+'=zh'+s+'.png,us'+s+'.png').join('\n')}
quan_ban_display=0
quan_shuang_display=0
fan_jian_display=0
softkeyboard_display=0
sogousearch_display=0
passport_display=0
`
 return Buffer.from('\ufeff'+ini.replaceAll('\n','\r\n'),'utf16le')
}
async function pack(name,t,files){
 const zip=new Zip(),ini=config(name,t)
 for(const filename of ini.toString('utf16le').match(/[a-z0-9_]+\.png/gi))if(!files[filename])throw Error('未打包 '+filename)
 for(const [k,v] of Object.entries({'skin.ini':ini,...files}))zip.file(k,v,{date:new Date(Date.UTC(2025,0,1))})
 const data=await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE'})
 await Zip.loadAsync(data,{checkCRC32:true})
 return data
}
async function skin(dir,c,t,subject,{staticOnly=false,cards=[],capture=false}={}){
 const {mark,shell,gold,red,id}=t
 const {mode,pictures,timeline}=await poses(dir,c,subject)
 const {preview,files}=await bar(t,subject,cards)
 async function scene(kind,image,phase){
  const motion=phase==null?0:Math.sin(phase)
  const split=kind==='pin',words=kind==='words'
  const [w,h,y,inner]=words?[194,48,0,46]:split?[126,83,30,50]:[356,104,24,77]
  const art=shell(w,y,inner)
  let base=await render(w,h,art)
  if(words){
   if(cards.length&&!t.simple)return overlay(base,cards[t.rich?5:1],149,4+Math.round(3*motion),37)
   return render(w,h,art+mark(170,23+3*motion,9,0,red))
  }
  const badges=cards.length&&!t.simple
  if(!badges){
   base=await render(w,h,art+mark(17,split?55:63,7+motion,0,red))
  }else{
   base=await overlay(base,cards[split?7:1],6,(split?44:51)+Math.round(4*motion),split?21:24)
  }
  if(t.rich&&!split){
   if(cards.length)base=await overlay(base,cards[7],244,66,23)
   const sparkle=await render(w,h,mark(253,41+motion*3,6,0,gold)+mark(260,32,3,0,red)+mark(21,82,3,0,gold))
   base=await sharp(base).composite([{input:sparkle}]).png().toBuffer()
  }
  const size=split?68:t.simple?74:t.rich?90:84
  base=await overlay(base,split&&cards.length&&!c.animation?cards[2]:image,split?51:Math.round(304-size/2),split?2:97-size,size)
  if(t.rich&&!split&&cards.length)base=await overlay(base,cards[5],320,68,29)
  return base
 }
 const stable={...files},loop={...files},cycles={}
 for(const kind of ['panel','pin','words']){
  const file=kind+'.png'
  stable[file]=await scene(kind,subject,null)
  if(staticOnly)continue
  const frames=[],duration=[]
  if(!c.animation){
   for(let i=0;i<24;i++){
    frames.push(await scene(kind,subject,Math.PI*i/12));duration.push(110)
   }
  }else{
   let step=0
   for(const [i,ms] of timeline){
    frames.push(await scene(kind,pictures[i],kind==='words'?Math.PI/2+2*Math.PI*step/timeline.length:null))
    step++
    duration.push(ms)
   }
  }
  if(!frames.some(frame=>!frame.equals(frames[0])))throw Error(file+' 没有可见变化，请检查动作表与装饰')
  if(capture)cycles[file]={frames,duration}
  loop[file]=apng(frames,duration)
 }
 if(staticOnly)return {preview,stable}
 const avatar=c.animation?apng(await Promise.all(timeline.map(async ([i])=>sharp(pictures[i]).resize(256,256).ensureAlpha().png().toBuffer())),timeline.map(p=>p[1])):subject
 return {mode,preview,loop,stable,avatar,cycles,poses:c.animation?{pictures,timeline}:null,staticSSF:await pack(c.name+'·静态',t,stable),dynamicSSF:await pack(c.name+'·动态',t,loop)}
}
module.exports=skin
module.exports.pack=pack
