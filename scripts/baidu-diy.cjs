'use strict'
// Re-skin an existing user-created local DIY export. Keep the original and never change actions.
const fs=require('node:fs/promises'),runtime=require('./runtime.cjs'),Zip=runtime('jszip'),sharp=runtime('sharp')
const {theme,mix}=require('./art.cjs')
// Keep the whole animated subject within the center band that survives an unfolded crop.
async function foldedBackdrop(z,t,extra,dressed,subject,cards=[]){
 const art=require('./key-theme.cjs')(t,extra)
 if(!z.file('res/clip_output.gif')&&z.file('res/clip_output.png')&&subject){
  const base=require('./art.cjs').svg(840,706,art.scene())
  const avatar=await sharp(subject).resize(320,320,{fit:'contain',background:'#0000'}).ensureAlpha().linear([1,1,1,t.simple?.09:0],[0,0,0,0]).png().toBuffer()
  const layers=[{input:avatar,left:278,top:200}]
  if(extra&&cards.length)for(const [i,x,y,w] of [[1,130,31,46],[7,212,55,29],[5,273,20,60]]){
   layers.push({input:await sharp(cards[i]).resize(w,Math.round(w*1.18),{fit:'contain',background:'#0000'}).png().toBuffer(),left:x,top:y})
  }
  z.file('res/clip_output.png',await sharp(base).composite(layers).png().toBuffer())
  return
 }
 const src=z.file('res/clip_output.gif')
 if(!src)return
 const raw=await src.async('nodebuffer'),meta=await sharp(raw,{animated:true,limitInputPixels:52000000}).metadata()
 if(!meta.pages||meta.pages>72||!meta.pageHeight)return
 const width=840,height=706
 const inner=460,ih=Math.round(inner*meta.pageHeight/meta.width)
 if(ih>480||ih<145)return
 const {paper,red,gold,mark}=t
 const gradient='<defs><linearGradient id="p" x2=".18" y2="1"><stop stop-color="'+paper+'"/><stop offset=".3" stop-color="'+mix(paper,gold,.18)+'"/><stop offset="1" stop-color="'+mix(paper,red,.46)+'"/></linearGradient></defs>'
 const branches=Array.from({length:18},(_,i)=>mark((i*177)%842,(i*73)%706,8+(i%5)*5,i*34,i%2?gold:red)).join('')
 const bg=await sharp(require('./art.cjs').svg(width,height,dressed?art.scene():gradient+'<rect width="100%" height="100%" fill="url(#p)"/><g opacity="'+(extra?.34:.14)+'">'+branches+'</g>')).removeAlpha().raw().toBuffer()
 const frames=[]
 for(let n=0;n<meta.pages;n++){
  const frame=Buffer.from(bg)
  const data=await sharp(raw,{page:n}).resize(inner,ih).flatten({background:paper}).toColourspace('srgb').removeAlpha().raw().toBuffer()
  for(let y=0;y<ih;y++)for(let x=0;x<inner;x++){
   const fade=Math.min(1,x/90,(inner-x)/48,y/56,(ih-y)/54)*(dressed?.08:.7)
   const j=3*((Math.floor((height-ih)/2)+y)*width+306+x)
   for(let k=0;k<3;k++)frame[j+k]=Math.round(data[3*(y*inner+x)+k]*fade+frame[j+k]*(1-fade))
  }
  frames.push(frame)
 }
 const gif=await sharp(Buffer.concat(frames),{raw:{width,height:height*meta.pages,pageHeight:height,channels:3}}).gif({loop:0,delay:meta.delay,dither:0}).toBuffer()
 const check=await sharp(gif,{animated:true}).metadata()
 if(check.pages===meta.pages)z.file('res/clip_output.gif',gif)
}
async function rekey(input,output,c={}){
 if(c.mock===true)throw Error('模拟仅输出预览图')
 if(!input||!output||!input.endsWith('.bda')||!output.endsWith('.bda'))throw Error('请指定自制输入法皮肤 .bda 和全新的 .bda 副本路径')
 if((await fs.stat(input)).size>48*1024*1024)throw Error('输入包过大')
 const z=await Zip.loadAsync(await fs.readFile(input))
 const names=Object.keys(z.files)
 if(names.length>650||names.some(n=>z.files[n].unsafeOriginalName && n!==z.files[n].unsafeOriginalName)||names.reduce((a,n)=>a+(z.files[n]._data?.uncompressedSize||0),0)>96*1024*1024)throw Error('异常压缩包')
 const conf=JSON.parse(await z.file('diy/config.json')?.async('text')||'{}')
 if(conf.diy_type!=='commondiy'||conf.commondiy?.background?.group_id!=='user'||!z.file('port/appearanceConfig'))throw Error('仅接受本人使用自选背景制作的百度 DIY 包')
 return paint(z,names,conf,output,c)
}
async function paint(z,names,conf,output,c,prepared){
 const designAssets=prepared||(c.image?await require('./design.cjs').assets(process.cwd(),c):null)
 const subject=designAssets?.subject
 const t=designAssets?.t||theme(c),{red,gold,ink,paper,mark}=t
 const level=c.level||'简约'
 if(!['简约','普通','华丽'].includes(level))throw Error('装饰程度选简约、普通或华丽')
 const extra=level==='华丽',dressed=level!=='简约'
 const design=require('./key-theme.cjs')(t,extra)
 const berry=mix(red,ink,.37),line=mix(red,gold,.43)
 const glyph=p=>'<g fill="none" stroke="'+berry+'" stroke-width="'+design.weight+'" stroke-linejoin="'+design.join+'" stroke-linecap="'+design.end+'">'+p+'</g>'
 const path=d=>'<path d="'+d+'"/>'
 const star=(x,y,r)=>'<path fill="'+gold+'" transform="translate('+x+' '+y+') scale('+r/12+')" d="M0 -13 Q2 -2 12 0 Q2 2 0 13 Q-2 2 -12 0 Q-2 -2 0 -13"/>'
 // Normalized, scalable icon silhouettes. All action codes remain those of the keyboard.
 const emblem=mark(50,50,39,0,berry)
 const cutout=emblem
 const back=glyph(path('M9 50L34 13H82Q94 13 94 28V72Q94 87 82 87H34Z M47 34L72 66 M72 34L47 66'))
 const enter=glyph(path('M86 14V48Q86 61 73 61H13M38 32L11 61L38 88'))+star(61,25,12)
 const up=glyph(path('M10 52L50 9L90 52H69V86H31V52Z'))
 const mic=glyph('<rect x="32" y="7" width="36" height="59" rx="18"/>'+path('M16 47Q16 79 50 79Q84 79 84 47M50 79V92H32H68'))
 const space=glyph(path('M5 13V44Q5 70 14 70H43M57 70H86Q95 70 95 44V13'))+'<g transform="translate(50 53) scale(.23 1)">'+star(0,0,34)+'</g>'
 const chevron=glyph(path('M10 22L50 81L90 22'))+star(50,23,12)
 const hide=glyph('<rect x="7" y="8" width="86" height="82" rx="20"/>'+path('M29 43L50 66L71 43'))+star(50,28,10)
 const icons={fore2_2:back,fore2_34:back,fore_voice_3:back,fore2_5:enter,fore_voice_7:enter,fore2_10:up,fore3_2:up,fore3_3:up+star(85,19,13),fore2_12:hide,fore3_4:hide,
 fore2_20:space,space_2:space,sym_num_9:space,fore2_32:mic,fore_voice_9:mic,space_voice_1:mic,numspace_voice_1:mic,fore2_19:chevron,fore2_36:chevron,fore2_37:chevron,sym_num_1:chevron,sym_num_7:chevron,
 fore2_30:'<g transform="rotate(180 50 50)">'+chevron+'</g>',sym_num_6:'<g transform="rotate(180 50 50)">'+chevron+'</g>',sym_num_8:'<g transform="rotate(180 50 50)">'+chevron+'</g>',
 fore2_4:'<g transform="rotate(-90 50 50)">'+chevron+'</g>',fore2_16:'<g transform="rotate(90 50 50)">'+chevron+'</g>',fore3_1:cutout,fore3_5:cutout,fore2_25:cutout,fore2_7:cutout,fore2_22:cutout}
 function special(key){
  const match=/^(26|9)gnbg_(\d+)$/.exec(key)
  if(!match)return
  const nine=match[1]==='9',slot=+match[2]
  const kind=(nine?{1:'del',2:'enter',3:'num',4:'lang',5:'sym',6:'clear',13:'space'}:{1:'comma',2:'space',3:'period',4:'shift',5:'del',6:'num',7:'lang',8:'sym',9:'enter'})[slot]
  if(!kind||nine&&kind==='enter')return
  const narrow=kind==='comma'||kind==='period'
  const W=kind==='space'?(nine?240:310):narrow?94:nine?166:142,H=140
  const middle=W/2
  const accent=['enter','num','sym','space'].includes(kind)
  const base=mix(paper,accent?red:gold,kind==='space'?.08:accent?.18:.13)
  const f=kind==='space'?red:berry
  const petal=kind==='shift'||kind==='del'
  const border=(d)=>petal?
   'M'+middle+' '+d+' Q'+(W-15)+' '+d+' '+(W-d)+' 70 Q'+(W-15)+' '+(H-d)+' '+middle+' '+(H-d)+' Q15 '+(H-d)+' '+d+' 70 Q15 '+d+' '+middle+' '+d+'Z':
   'M'+(16+d)+' '+d+'H'+(W-16-d)+'Q'+(W-16-d)+' '+(16+d)+' '+(W-d)+' '+(16+d)+'V'+(H-16-d)+'Q'+(W-16-d)+' '+(H-16-d)+' '+(W-16-d)+' '+(H-d)+'H'+(16+d)+'Q'+(16+d)+' '+(H-16-d)+' '+d+' '+(H-16-d)+'V'+(16+d)+'Q'+(16+d)+' '+(16+d)+' '+(16+d)+' '+d+'Z'
  let s='<defs><linearGradient id="blush" x2="0" y2="1"><stop stop-color="'+paper+'"/><stop offset="1" stop-color="'+base+'"/></linearGradient></defs>'+
  '<path d="'+border(4)+'" stroke="'+line+'" stroke-width="3" fill="url(#blush)"/><path d="'+border(10)+'" fill="none" stroke="'+gold+'" stroke-width="1.6"/>'
  if(kind==='space'){
   s+='<path d="M19 111Q48 124 92 110M'+(W-19)+' 111q-29 13 -73 -1" stroke="'+gold+'" stroke-width="2" fill="none"/>'
   s+='<g transform="translate(15,29) scale(.68)">'+emblem+'</g>'
   s+='<path d="M'+(W-22)+' 29q-8 33 -47 56m28 -29l-18 -6" fill="none" stroke="'+berry+'" stroke-width="3"/>'+mark(W-43,63,20,-14,f)+mark(W-68,85,11,10,gold)+star(W-73,45,7)+star(79,51,6)
   if(nine)s=s.replace('scale(.68)','scale(.53)').replace('translate(15,29)','translate(15,41)')
  }else if(petal){
   s+=mark(middle,19,10,0,red)+star(middle,120,7)
  }else if(!narrow){
   s+='<path d="M32 20H'+(middle-11)+'M'+(middle+11)+' 20H'+(W-32)+'" stroke="'+line+'" stroke-width="2"/>'+star(middle,20,7)
  }
  return [W,H,s]
 }
 const cap=(w,h,active,key)=>design.cap(w,h,active,false,key.startsWith('hint'))
 const angular=[3,5].includes(t.id),rise=t.id===4?78:49
 function burst(i){
  const t=(angular?Math.floor(i/4)*4:i)/40
  let s=''
  for(let j=0;j<(extra?14:8);j++){
   const a=j*2.4-.6,dist=(1-(1-t)**3)*(76+(j%4)*19)
   const x=150+Math.cos(a)*dist,y=152+Math.sin(a)*dist-rise*t+49*t*t
   s+=j%3?mark(x,y,(10+j%5*3)*(1-.55*t),j*60+t*160,j%2?red:gold):star(x,y,14*(1-t))
  }
  return '<g opacity="'+Math.min(1,(1-t)*1.6)+'">'+s+'</g>'
 }
 const cards=[]
 if(c.fold!==false)await foldedBackdrop(z,t,extra,dressed,subject,designAssets?.cards)
 if(dressed){
  if(!c.mock&&t.dark)throw Error('深色字版本请用浅底画风')
  if(!c.mock)for(const side of ['port','land']){
   const k=side+'/appearanceConfig'
   const v=await z.file(k)?.async('nodebuffer')
   if(!v||v.length>2000000)throw Error('版式不兼容')
   z.file(k,require('./baidu-style.cjs')(v,extra,t))
  }
 }
 if(dressed||c.mock){
  if(c.icons){
   cards.push(...designAssets.cards)
  }else if(c.image)for(const index of c.cells||[null]){
   const im=await require('./art.cjs').portrait(process.cwd(),c.image,index)
   cards.push(im.image)
  }
 }
 const svgPng=(w,h,body,box='0 0 '+w+' '+h)=>sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="'+box+'" preserveAspectRatio="none">'+body+'</svg>'),{density:216}).resize(w,h).png().toBuffer()
 async function sticker(i,size){
  if(!cards.length)return svgPng(size,size,emblem,'0 0 100 100')
  if(!c.icons&&([1,5,7].includes(i)||cards.length===1&&![0,4,8].includes(i))){
   const fill=[1,2,3,5,6,8].includes(i)?gold:red
   const accent=mark(49,51,i%2?32:37,t.id===3?0:12,fill)
   return svgPng(size,size,accent+(i%2?mark(82,19,12,0,fill):''),'0 0 100 100')
  }
  const im=await sharp(cards[i%cards.length]).resize(size-6,size-6,{fit:'contain',background:'#0000'}).ensureAlpha().png().toBuffer()
  if(t.pixel)return sharp(im).extend({top:3,bottom:3,left:3,right:3,background:'#0000'}).png().toBuffer()
  const white=await sharp(im).linear([0,0,0,1],[255,255,242,0]).png().toBuffer()
  const rings=Array.from({length:12},(_,j)=>({input:white,left:Math.round(3+3*Math.cos(j*Math.PI/6)),top:Math.round(3+3*Math.sin(j*Math.PI/6))}))
  return sharp({create:{width:size,height:size,channels:4,background:'#0000'}}).composite([...rings,{input:im,left:3,top:3}]).png().toBuffer()
 }
 const decor=(w,h,active)=>design.cap(w,h,active,true)
 if(dressed||c.mock)for(const i of [1,2])z.file('res/yt_dark_'+i+'.png',await svgPng(92,140,decor(92,140,i===2)))
 async function ornament(key){
  if(t.pixel&&key==='fore2_12')return svgPng(55,55,glyph(path('M9 28H25V44H41V60H59V44H75V28H91')),'0 0 100 100')
  if(c.mock&&key==='fore2_12')return svgPng(58,58,hide,'0 0 100 100')
  if(c.mock&&key==='space_voice_1')return svgPng(40,41,mic,'0 0 100 100')
  if(/^fore3_[15]$/.test(key))return sticker(0,104)
  if(/^fore2_(2|34)$/.test(key))return svgPng(49,36,back,'0 0 100 100')
  if(/^fore2_5$/.test(key))return svgPng(48,33,enter,'0 0 100 100')
  if(/^fore2_10$|^fore3_[23]$/.test(key))return svgPng(39,37,icons[key],'0 0 100 100')
  if(key==='space_2'||key==='sym_num_9')return svgPng(57,15,space,'0 0 100 100')
  const ab=/^(26|9)(gn)?bg_(\d+)$/.exec(key)
  if(!ab)return
  const nine=ab[1]==='9',n=+ab[3],fn=!!ab[2]
  if(!dressed)return
  if(c.icons&&extra&&fn&&!nine&&n===6){
   const deco=await sticker(7,31)
   return sharp({create:{width:118,height:112,channels:4,background:'#0000'}}).composite([{input:deco,left:3,top:81}]).png().toBuffer()
  }
  const plan=require('./key-art.cjs').position(key,extra)
  if(plan)return sticker(plan[0],plan[1])
  if(fn&&n===(nine?13:2)){
   const w=nine?208:274,h=119,L=nine?70:93,R=nine?56:80
   const plate=await svgPng(w,h,'<g stroke="'+gold+'" stroke-width="2" fill="none"><path d="M7 109q24 -12 64 -5M'+(w-6)+' 100q-43 -14 -64 9"/></g>'+star(w-R-2,22,8)+star(15,22,5))
   return sharp(plate).composite([{input:await sticker(4,L),left:0,top:h-L-9},{input:await sticker(5,R),left:w-R,top:h-R-13}]).png().toBuffer()
  }
  if(fn){
   if(!nine&&[1,3].includes(n))return svgPng(78,112,star(n===1?15:62,94,8)+star(n===1?23:54,82,4))
   if(nine&&n===6||!nine&&n===6)return svgPng(118,112,star(19,23,8)+star(98,91,6)+mark(21,91,11,-20,gold))
   return
  }
  const edge=nine||[1,7,10,12,18,21,26].includes(n)
  if(!edge&&!extra)return
  const w=nine?205:85,h=120
  const flip=n%2===0
  if(t.pixel){
   const x=flip?w-17:16
   const pins=mark(x,101,8,0,n%2?red:gold)+mark(x+(flip?-12:12),110,4,0,n%2?gold:red)
   const trail=nine?'<path d="M9 115h47v-4h32v4h108" stroke="'+mix(paper,red,.29)+'" fill="none" stroke-width="3"/>':''
   return svgPng(w,h,trail+(edge?pins:mark(x,107,4,0,gold)))
  }
  const sprig='<path d="M5 116Q17 108 16 91 M9 112 Q23 113 37 106" fill="none" stroke="'+berry+'" stroke-opacity=".8" stroke-width="2.3"/>'+mark(16,104,11,-9,red)+mark(30,109,5,24,gold)+star(10,91,4)
  const wave='<path d="M3 102Q39 122 79 103 T165 108Q191 110 201 82V113Q201 120 185 120H17Q3 120 3 108Z" fill="'+mix(paper,red,.23)+'"/><path d="M6 97Q38 118 77 101 T167 103Q193 102 197 75" stroke="'+gold+'" fill="none" stroke-width="2"/>'
  let shape=nine?(t.id===3||t.id===5?'<path d="M7 112h63v-7h49v7h80" stroke="'+gold+'" stroke-width="4" fill="none"/>':t.id===6?'':wave):''
  if(edge)shape+=n%3===1&&extra?star(13,93,9)+mark(28,107,9,12,red):sprig
  else shape+='<path d="M4 108q14 9 34 7" fill="none" stroke="'+gold+'" stroke-width="2"/>'+star(9,99,5)
  return svgPng(w,h,flip?'<g transform="translate('+w+' 0) scale(-1 1)">'+shape+'</g>':shape)
 }
 const changes=[]
 for(const n of names){
  const m=/^res\/res_(\w+)\.png$/.exec(n),fx=/^res\/huohuabengluo_(\d+)\.png$/.exec(n)
  if(!m&&!fx)continue
  const key=m?.[1]
  let {width:w,height:h}=await sharp(await z.file(n).async('nodebuffer'),{limitInputPixels:4000000}).metadata()
  if((dressed||c.mock)&&key){const part=await ornament(key);if(part){z.file(n,part);changes.push(n);continue}}
  const slot=dressed||c.mock?null:special(key)
  if(!slot&&(w<5||h<5))continue
  let art,view='0 0 '+w+' '+h
  if(slot){[w,h,art]=slot;view='0 0 '+w+' '+h}
  else if(fx&&conf.commondiy.animation?.group_id==='160'&&w===300&&h===300)art=burst(Number(fx[1]))
  else if(Object.hasOwn(icons,key)){view='0 0 100 100';art=icons[key]}
  else if(/^(btn(_fh)?|bt|hint)_\d+$/.test(key))art=cap(w,h,key.endsWith('_2'),key)
  if(!art)continue
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="'+view+'" preserveAspectRatio="none">'+art+'</svg>'
  const png=await sharp(Buffer.from(svg),{density:216}).resize(w,h).png().toBuffer()
  z.file(n,png);changes.push(n)
 }
 if(!changes.length)throw Error('没有识别到可替换资源')
 const frames=changes.filter(n=>n.startsWith('res/huohuabengluo_'))
 if(frames.length===41){
  const configs=['port/animationConfig','land/animationConfig']
  const buffers=await Promise.all(configs.map(k=>z.file(k)?.async('nodebuffer')))
  if(buffers.every(b=>b&&frames.every(n=>b.includes(n.slice(4,-4))))){
   for(const n of frames){
    const dest=n.replace('huohuabengluo','yt_blossom_fx')
    if(z.file(dest))throw Error('特效文件名重复')
    z.file(dest,await z.file(n).async('nodebuffer'));z.remove(n)
   }
   for(const [i,b] of buffers.entries()){
    const copy=Buffer.from(b.toString('latin1').replaceAll('huohuabengluo_','yt_blossom_fx_'),'latin1')
    if(copy.length!==b.length)throw Error('动画资源索引长度异常')
    z.file(configs[i],copy)
   }
  }
 }
 if(c.mock)return {z,t}
 const body=await z.generateAsync({type:'nodebuffer',compression:'DEFLATE'})
 await Zip.loadAsync(body,{checkCRC32:true})
 await fs.writeFile(output,body,{flag:'wx'})
 return {theme:t,style:t.style,level,background:z.file('res/clip_output.gif')?'USER_BASE_GIF':'PNG_OR_BASE',changed:changes.length,fx:changes.filter(n=>n.includes('huohua')).length}
}
// Layout-only preview with no client files, serialised packages or user metadata.
rekey.mock=async (c,prepared)=>{
 const z=new Zip(),slot=await sharp({create:{width:92,height:140,channels:4,background:'#0000'}}).png().toBuffer()
 const keys=['fore2_2','fore2_5','fore2_10','fore2_12','fore3_1','space_voice_1','space_2','btn_1','btn_2']
 for(const n of [9,26])for(const fn of [true,false])for(let i=1;i<=(fn?13:n);i++)keys.push(n+(fn?'gn':'')+'bg_'+i)
 for(const k of keys)z.file('res/res_'+k+'.png',slot)
 z.file('res/clip_output.png',slot)
 return paint(z,Object.keys(z.files),{},null,{...c,mock:true},prepared)
}
module.exports=rekey
if(require.main===module)rekey(process.argv[2],process.argv[3],{style:process.argv[4],motif:process.argv[5]||undefined,level:process.argv[6],image:process.argv[7]}).then(console.log).catch(e=>{console.error(e.message);process.exitCode=1})
