'use strict'
const sharp=require('./runtime.cjs')('sharp')
const path=require('node:path')
const artNames=['原画','像素','赛璐璐','国风','自定义']
const materials=['磨砂','玻璃','珐琅','奶油','宣纸','暗黑科技']
const levels=['简约','普通','华丽']
function resolve(c){
 const old=c.style||'原画'
 if(!c.art&&!['原画','像素','国风','自定义','赛璐璐','玻璃','奶油','暗黑科技','极简'].includes(old))throw Error('未知画风')
 const art=c.art||(artNames.includes(old)?old:'原画')
 const level=c.level==='标准'?'普通':c.level||'普通'
 const material=c.material||(materials.includes(old)?old:({像素:'珐琅',国风:'宣纸',赛璐璐:'玻璃',自定义:'珐琅'}[art]||'磨砂'))
 if(!artNames.includes(art)||!levels.includes(level)||!materials.includes(material))throw Error('请检查画风、材质和档位')
 return {art,material,level,pixel:art==='像素',rich:level==='华丽',simple:level==='简约'}
}
// Vote for a family of related colours, not the single most common opaque pixel.
function palette(data){
 const bins=Array.from({length:24},()=>[0,0,0,0])
 for(let i=0;i<data.length;i+=4){
  if(data[i+3]<170)continue
  const r=data[i],g=data[i+1],b=data[i+2],v=Math.max(r,g,b),lo=Math.min(r,g,b),d=v-lo
  if(d<19||v<49)continue
  const hue=((v===r?(g-b)/d:v===g?(b-r)/d+2:(r-g)/d+4)+6)%6
  const w=(.28+d/118)*(hue<.72&&d/v<.48?.31:1)
  const a=bins[Math.round(hue*4)%24]
  a[0]+=w;a[1]+=w*r;a[2]+=w*g;a[3]+=w*b
 }
 const ranked=bins.map((a,i)=>({i,a,score:a[0]+.6*(bins[(i+23)%24][0]+bins[(i+1)%24][0])})).filter(o=>o.a[0]>0).sort((a,b)=>b.score-a.score)
 const peak=ranked[0]
 const main=peak&&ranked.filter(o=>Math.min(Math.abs(o.i-peak.i),24-Math.abs(o.i-peak.i))<=2&&o.score>=peak.score*.09).sort((a,b)=>{
  const strength=o=>(Math.max(...o.a.slice(1))-Math.min(...o.a.slice(1)))/o.a[0]*Math.pow(o.score,.15)
  return strength(b)-strength(a)
 })[0]
 if(!main)return null
 const second=ranked.find(o=>Math.min(Math.abs(o.i-main.i),24-Math.abs(o.i-main.i))>=4&&o.score>main.score*.024)
 const rgb=({a})=>'#'+a.slice(1).map(v=>Math.round(v/a[0]).toString(16).padStart(2,'0')).join('')
 return {primary:rgb(main),secondary:second?rgb(second):null}
}
function colorize(base,p,look,mix,lum){
 if(!p)return base
 const {primary:a,secondary:b}=p
 const gold=b||mix(a,'#ffffff',.39)
 const dark=look.material==='暗黑科技'
 const paper=dark?mix('#0a0d1a',a,.16):mix(look.material==='宣纸'?'#fffaed':look.material==='奶油'?'#fff9ed':'#ffffff',a,look.material==='玻璃'?.06:.035)
 const ink=dark?'#f6fbff':mix('#0c112a',a,.25)
 let key=dark?mix(a,'#ffffff',.53):mix(a,ink,.22)
 for(let n=0;n<14&&(Math.max(lum(key),lum(paper))+.05)/(Math.min(lum(key),lum(paper))+.05)<5.1;n++)key=mix(key,ink,.15)
 return [ink,key,gold,paper]
}
// Find transparent gutters near the expected thirds before cropping the nine icons.
async function atlas(file,boxes){
 const {data,info:{width:w,height:h}}=await sharp(file,{limitInputPixels:36000000}).toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true})
 if(Math.min(w,h)<450)throw Error('贴纸图每格至少 150 像素')
 const row=new Uint32Array(h)
 for(let i=0;i<w*h;i++)if(data[i*4+3]>115){row[Math.floor(i/w)]++}
 function splits(hist){
  const n=hist.length
  return [0,...[1,2].map(i=>{
   const mid=Math.round(n*i/3),r=Math.floor(n*.05)
   let k=mid
   for(let j=mid-r;j<=mid+r;j++)if(hist[j]+Math.abs(j-mid)*.01<hist[k]+Math.abs(k-mid)*.01)k=j
   return k
  }),n]
 }
 const ys=splits(row),icons=[]
 // A shifted second row must not force the cut through the first row.
 const columns=ys.slice(0,3).map((top,r)=>{
  const hist=new Uint32Array(w)
  for(let y=top;y<ys[r+1];y++)for(let x=0;x<w;x++)if(data[4*(y*w+x)+3]>65)hist[x]++
  return splits(hist)
 })
 for(let i=0;i<9;i++){
  const x=i%3,y=Math.floor(i/3),xs=columns[y]
  const [left,top,width,height]=boxes?.[i]||[xs[x],ys[y],xs[x+1]-xs[x],ys[y+1]-ys[y]]
  const cut=await sharp(data,{raw:{width:w,height:h,channels:4}}).extract({left,top,width,height}).png().toBuffer()
  const {data:buf,info}=await sharp(cut).trim({background:'#00000000',threshold:45}).png().toBuffer({resolveWithObject:true})
  const alpha=await sharp(buf).extractChannel('alpha').raw().toBuffer()
  if(!alpha.some(a=>a<31)||!alpha.some(a=>a>=200)||Math.min(info.width,info.height)<42)throw Error('检查九宫格第 '+(i+1)+' 格的透明区域与主体')
  icons.push(buf)
 }
 if(new Set(icons.map(i=>i.toString('base64'))).size!==9)throw Error('九宫格中出现完全重复的图案')
 return icons
}
async function assets(dir,c){
 const {portrait,theme}=require('./art.cjs')
 const src=await portrait(dir,c.image,c.cell||c.cells?.[0])
 const cards=c.icons?await atlas(path.resolve(dir,c.icons),c.boxes):[]
 const selected=await require('./subject-colors.cjs')(cards,src.palette)
 const t=theme(c,selected||src.accent)
 const subject=cards[0]||src.image
 const draft=!cards.length&&t.art!=='原画'&&!c.artReady
 if(c.art&&draft)throw Error('此画风需要先按参考图重绘。请提供 --icons 九格贴纸，或为已核对画风的主体加 --art-ready。原样保留请选原画')
 if(c.art&&t.rich&&cards.length!==9)throw Error('华丽版需要同画风的九张独立贴纸')
 return {src,t,subject,cards,draft,selected}
}
module.exports={artNames,materials,levels,resolve,palette,colorize,atlas,assets}
