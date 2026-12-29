'use strict'
const {svg,mix}=require('./art.cjs')
const sharp=require('./runtime.cjs')('sharp')

// The app supplies all labels, legends and keys. Never bake a screenshot into the background.
async function background(t,image,w,h,cards=[]){
 const {red,paper,gold,mark,soft,id}=t
 const x=Math.round(w*.62),y=Math.round(h*.53),r=Math.round(h*.385)
 const angular=id===3||id===5
 const frame=[r,r+15].map(d=>angular
  ?`<rect x="${x-d}" y="${y-d}" width="${2*d}" height="${2*d}" rx="15"/>`
  :`<circle cx="${x}" cy="${y}" r="${d}"/>`).join('')
 const line=angular?`M0 ${h*.8}H${w*.32}l70 -70H${w*.83}l65 65H${w}`:
  `M-10 ${h*.69} Q${w*.18} ${h*.98} ${w*.41} ${h*.75} T${w+50} ${h*.84}`
 const pattern=[[.085,.28,.067],[.14,.33,.021],[.25,.67,.033],[.32,.39,.015],[.88,.63,.051],[.91,.55,.02],[.84,.22,.025]]
 const bg=svg(w,h,`<defs><linearGradient id="bg" x2=".85" y2="1"><stop stop-color="${soft}"/><stop offset=".47" stop-color="${paper}"/><stop offset="1" stop-color="${mix(paper,gold,.26)}"/></linearGradient></defs>
 <rect width="100%" height="100%" fill="url(#bg)"/>
 <g fill="none" opacity=".32" stroke="${gold}" stroke-width="3">${frame}<path d="${line}"/><path transform="translate(0 14)" d="${line}"/></g>
 <g opacity=".21">${pattern.map(([a,b,s],i)=>mark(w*a,h*b,h*s,i*17-12,i%3===1?gold:red)).join('')}</g>`)
 const size=2*r-8
 const avatar=await sharp(image).resize(size,size,{fit:'contain',background:'#0000'}).ensureAlpha().linear([1,1,1,.61],[0,0,0,0]).png().toBuffer()
 const layers=[{input:avatar,left:x-size/2,top:y-size/2}]
 if(cards.length&&!t.simple)for(const [i,l,k,f] of (t.rich?[[1,.08,.15,.18],[5,.74,.62,.2],[7,.22,.63,.15],[1,.36,.28,.09]]:[[1,.2,.28,.17]])){
  const dim=Math.round(h*f)
  const input=await sharp(cards[i]).resize(dim,dim,{fit:'contain',background:'#0000'}).ensureAlpha().linear([1,1,1,.52],[0,0,0,0]).png().toBuffer()
  layers.push({input,left:Math.round(l*w),top:Math.round(k*h)})
 }
 return sharp(bg).composite(layers).removeAlpha().png().toBuffer()
}
async function animated(t,{pictures,timeline}){
 const width=720,height=600,frames=new Map()
 for(const [i] of timeline){
  if(!frames.has(i))frames.set(i,await sharp(await background(t,pictures[i],width,height)).removeAlpha().raw().toBuffer())
 }
 const pixels=Buffer.concat(timeline.map(([i])=>frames.get(i)))
 return sharp(pixels,{raw:{width,height:height*timeline.length,pageHeight:height,channels:3}})
  .gif({loop:0,delay:timeline.map(([,ms])=>Math.round(ms/10)*10),dither:0,effort:5}).toBuffer()
}
module.exports=async(t,image,poses,cards=[])=>({
 ...(poses?{'安卓/键盘动画.gif':await animated(t,poses)}:{}),
 '安卓/标准屏.png':await background(t,image,1440,1080,cards),
 '安卓/宽屏.png':await background(t,image,1920,900,cards),
 '安卓/使用与验收.txt':'\ufeff'+`手机直接保存 Agent 发的那张图即可，无需解压或安装工具。\n百度输入法 → 皮肤 → 自定义 → 背景 → 图片 +GIF → 选刚保存的图 → 完成并使用。入口名称因版本而异，无需投稿。\n这是两张键盘底图。按键和候选栏由手机输入法绘制。尺寸为裁剪起点，折叠屏可分别试用。
${poses?'另附循环 GIF。仅在选图入口支持 GIF 时使用，应用后复查是否仍有动作。GIF 不随按键逐次触发。':''}
先记下原皮肤。先试标准屏，展开后如果上下裁切过多再试宽屏。客户端只有一个背景槽时选两边都不切脸的一张。
搜狗输入法 → 商城 → 皮肤 → 皮肤制造机 → 自定义皮肤。仅选择本次背景，检查裁剪和预览，再保存应用。
百度或厂商定制版请在皮肤页查找自定义背景或照片入口。入口缺失时保留底图。若应用要求上传，请先确认是否愿意上传。
推荐用${t.dark?'浅':'深'}色键帽文字（${t.ink}）。看不清按键时调高按键底色不透明度，或降低背景强度。
在空白便签里试九键、全键、短词和长句，检查选词、删除、符号切换及收起重开。折叠屏再展开复测，注意分离键盘和中缝。
恢复时在输入法的皮肤列表选回原皮肤。手机不运行 Windows 安装助手，也不导入 SSF。`
})
