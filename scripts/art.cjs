'use strict'
const sharp=require('./runtime.cjs')('sharp'),path=require('node:path')
const presets={
 '赛璐璐':['#442435','#A5233F','#CD9342','#FFF6E9',13],
 '奶油':['#553340','#993951','#E69D94','#FFF3EE',22],
 '国风':['#193D38','#14635A','#C69754','#F5F6ED',8],
 '像素':['#282249','#583782','#EF9464','#FAF0FF',1],
 '玻璃':['#203851','#275790','#77BAC9','#F0FBFF',17],
 '暗黑科技':['#EAFBFF','#64EDD8','#39B5CE','#102033',4],
 '极简':['#20272D','#394D6D','#9BA5AB','#FCFCFC',10],
 '自定义':['#41273A','#853354','#CE985D','#FFF8EB',12]
}
const rgb=h=>h.slice(1).match(/../g).map(n=>parseInt(n,16))
const hex=a=>'#'+a.map(n=>Math.max(0,Math.min(255,Math.round(n))).toString(16).padStart(2,'0')).join('')
const mix=(a,b,t)=>hex(rgb(a).map((v,i)=>v*(1-t)+rgb(b)[i]*t))
function lum(h){return rgb(h).map(v=>v/255).reduce((s,v,i)=>s+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0)}
const svg=(w,h,body)=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`)
const render=(w,h,body)=>sharp(svg(w,h,body),{density:w>600?72:216}).resize(w,h).ensureAlpha().png().toBuffer()
const square=(img,size)=>img.resize(size,size,{fit:'contain',background:'#0000'}).png().toBuffer()
async function portrait(dir,file,cell,trim=true){
 if(typeof file!=='string'||!file.trim())throw Error('缺少图片路径 image')
 const src=sharp(path.resolve(dir,file),{limitInputPixels:40000000}).autoOrient()
 const m=await src.metadata()
 if(!['jpeg','png','webp'].includes(m.format))throw Error('请使用 JPEG、PNG 或 WebP')
 if(cell!=null){
  if(!Array.isArray(cell)||cell.length!==3||!cell.every(Number.isInteger))throw Error('cell 应为列、行和从 0 开始的序号')
  const [cols,rows,i]=cell
  if(cols<1||rows<1||i<0||i>=cols*rows||m.width%cols||m.height%rows||m.orientation>4)throw Error('表情格越界、方向异常或尺寸不整除')
  const width=m.width/cols,height=m.height/rows
  src.extract({left:i%cols*width,top:Math.floor(i/cols)*height,width,height})
 }
 let {data,info}=await src.resize(800,800,{fit:'inside',withoutEnlargement:true}).toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const {width:w,height:h}=info
 let count=0,clear=0,x0=w,y0=h,x1=-1,y1=-1
 const hist=new Map()
 for(let k=0;k<w*h;k++){
  if(data[k*4+3]<40){clear++;continue}
  const x=k%w,y=Math.floor(k/w)
  x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)
  count++
  const a=[...data.subarray(4*k,4*k+3)]
  if(Math.max(...a)-Math.min(...a)>35&&Math.max(...a)>70){
   const key=hex(a.map(v=>Math.min(255,Math.floor(v/32)*32+16)))
   hist.set(key,(hist.get(key)||0)+1)
  }
 }
 if(!count)throw Error('图片没有可见主体')
 const accent=[...hist].sort((a,b)=>b[1]-a[1])[0]?.[0]
 let im=sharp(data,{raw:{width:w,height:h,channels:4}})
 const photo=clear<w*h*.01
 if(photo){
  im=im.resize(512,512,{fit:'cover',position:sharp.strategy.attention}).composite([{input:svg(512,512,'<circle cx="256" cy="256" r="249" fill="#fff"/>'),blend:'dest-in'}])
 }else if(trim) im=im.extract({left:x0,top:y0,width:x1-x0+1,height:y1-y0+1})
 return {palette:require('./design.cjs').palette(data),image:photo?await im.png().toBuffer():await square(im,512),accent,photo}
}
function theme(c,accent){
 const design=require('./design.cjs'),look=design.resolve(c)
 const style=c.art?(c.art==='原画'?'自定义':c.art):c.style==='原画'?'自定义':c.style||'自定义'
 if(typeof style!=='string'||!Object.hasOwn(presets,style))throw Error('风格可选 '+Object.keys(presets).join('、'))
 let [ink,red,gold,paper,r]=presets[style]
 if(c.colors!==undefined){
  if(!Array.isArray(c.colors)||c.colors.length!==4||!c.colors.every(x=>typeof x==='string'&&/^#[a-f0-9]{6}$/i.test(x)))throw Error('colors 需要四个 #RRGGBB 色值')
  ;[ink,red,gold,paper]=c.colors
 }else if(accent&&typeof accent==='object'){
  ;[ink,red,gold,paper]=design.colorize([ink,red,gold,paper],accent,look,mix,lum)
 }else if(accent&&style!=='极简'){
  gold=mix(gold,accent,.24)
  const next=mix(red,accent,.18)
  if((Math.max(lum(next),lum(paper))+.05)/(Math.min(lum(next),lum(paper))+.05)>4.6)red=next
 }
 for(const color of [ink,red])if((Math.max(lum(color),lum(paper))+.05)/(Math.min(lum(color),lum(paper))+.05)<4.5)throw Error('文字与背景对比度需达到 4.5')
 const dark=lum(paper)<.3,soft=mix(paper,gold,dark?.16:.15)
 const id=look.pixel?3:({奶油:1,宣纸:2,玻璃:4,暗黑科技:5,磨砂:6,珐琅:0}[look.material])
 r=[14,22,8,1,17,4,10][id]
 const motif=c.motif??(look.pixel?'像素星':look.art==='国风'?'竹叶':look.material==='奶油'?'爱心':id===5?'晶片':look.simple?'线条':'星芒')
 const shapes={
 '梅花':Array.from({length:5},(_,k)=>`<path d="M0 0C-10 -7 -5 -13 0 -9C5 -13 9 -7 0 0" transform="rotate(${k*72+13})"/>`).join('')+`<circle r="2.6" fill="${gold}"/>`,
 '爱心':'<path d="M0 9C-16 -1 -8 -14 0 -6C8 -14 16 -1 0 9"/>',
 '竹叶':'<path d="M-9 10Q-8 -3 9 -10Q7 1 -9 10M-6 8Q5 0 11 4Q6 9 -6 8M-10 3Q-14 -6 -5 -10Q-5 -3 -10 3"/>',
 '像素星':'<path d="M-3 -10H3V-5H6V-3H10V3H5V6H3V10H-3V6H-6V3H-10V-3H-5V-6H-3Z"/>',
 '气泡':`<circle r="9" fill="${gold}"/><circle cx="-3" cy="-3" r="2.7" fill="#fff"/><circle cx="8" cy="-8" r="2.5"/>`,
 '晶片':`<path d="M-4 -10H4L10 -4V4L4 10H-4L-10 4V-4ZM-4 -4V4H4V-4Z" fill-rule="evenodd"/>`,
 '线条':'<rect x="-6" y="-3" width="4" height="12" rx="2"/><rect x="2" y="-9" width="4" height="18" rx="2"/>',
 '星芒':'<path d="M0 -11Q1 -1 10 0Q1 1 0 11Q-1 1 -10 0Q-1 -1 0 -11"/>'
 }
 if(typeof motif!=='string'||!Object.hasOwn(shapes,motif))throw Error('未知装饰 '+motif)
 const mark=(x,y,size,a=0,color=red)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${size/10})" fill="${color}">${shapes[motif]}</g>`
 const shell=(w,y,h)=>require('./panel.cjs')({...look,ink,paper,red,gold,dark},w,y,h)
 return {...look,style,ink,red,gold,paper,soft,dark,id,mark,shell,motif}
}
async function windows(t,portrait,cards=[]){
 const {ink,gold,paper,red,mark,soft,id}=t
 const lines=id===2?'M0 530Q410 365 750 522T1440 511T1930 550':id===3||id===5?'M0 540H300V500H510V555H1240L1320 475H1920':'M0 490Q380 705 755 533T1390 575T1920 505'
 const body=`<defs><linearGradient id="wash"><stop stop-color="${paper}"/><stop offset=".65" stop-color="${paper}"/><stop offset="1" stop-color="${soft}"/></linearGradient></defs>
 <rect width="1920" height="640" fill="url(#wash)"/>
 <g opacity=".22" fill="none" stroke="${gold}" stroke-width="4"><path d="${lines}"/><path transform="translate(0,18)" d="${lines}"/>
 ${id===5||id===3?'<rect x="1260" y="44" width="556" height="556" rx="24"/>':'<circle cx="1510" cy="320" r="288"/><circle cx="1510" cy="320" r="272"/>'}</g>
 <g opacity=".22">${[[52,92,88],[164,148,29],[1150,99,24],[1220,440,41],[1790,176,55],[1795,506,33]].map(([x,y,s])=>mark(x,y,s,-16)).join('')}</g>`
 const overlay=await sharp(portrait).resize(504,504,{fit:'contain',background:'#0000'}).ensureAlpha().linear([1,1,1,.52],[0,0,0,0]).png().toBuffer()
 const layers=[{input:overlay,left:1260,top:72}]
 if(cards.length&&!t.simple)for(const [i,x,y,w] of (t.rich?[[1,1155,98,132],[5,1685,435,175],[7,1203,425,114],[1,70,460,100]]:[[1,1190,115,96]])){
  layers.push({input:await sharp(cards[i]).resize(w,w,{fit:'contain',background:'#0000'}).ensureAlpha().linear([1,1,1,.52],[0,0,0,0]).png().toBuffer(),left:x,top:y})
 }
 return sharp(svg(1920,640,body)).composite(layers).removeAlpha().png().toBuffer()
}
module.exports={portrait,theme,windows,render,svg,mix,presets}
