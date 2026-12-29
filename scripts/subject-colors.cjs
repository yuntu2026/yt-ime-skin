'use strict'
// The isolated portrait supplies the base. Look for supporting colours in the
// three dedicated prop cells. Never let a room or a cursor choose the accent.
const sharp=require('./runtime.cjs')('sharp')
const dist=(a,b)=>Math.min(Math.abs(a-b),24-Math.abs(a-b))
const hex=rgb=>'#'+rgb.map(x=>Math.round(x).toString(16).padStart(2,'0')).join('')
async function sample(buf){
 const data=await sharp(buf).resize(128,128,{fit:'inside'}).toColourspace('srgb').ensureAlpha().raw().toBuffer()
 const hues=Array.from({length:24},(_,h)=>({h,n:0,rgb:[0,0,0]}))
 const grey=[0,0,0]
 let total=0,neutral=0
 for(let i=0;i<data.length;i+=4){
  if(data[i+3]<190)continue
  total++
  const r=data[i],g=data[i+1],b=data[i+2],v=Math.max(r,g,b),d=v-Math.min(r,g,b)
  if(v>45&&v<190&&d<38){neutral++;grey[0]+=r;grey[1]+=g;grey[2]+=b}
  if(v<45||d<37||d/v<.32)continue
  const hue=((v===r?(g-b)/d:v===g?(b-r)/d+2:(r-g)/d+4)+6)%6
  const bin=hues[Math.round(hue*4)%24]
  bin.n++;bin.rgb[0]+=r;bin.rgb[1]+=g;bin.rgb[2]+=b
 }
 const colors=hues.filter(o=>o.n>total*.003).map(({h,n,rgb})=>{
  const c=rgb.map(x=>x/n),hi=Math.max(...c),lo=Math.min(...c)
  return {h,ratio:n/total,chroma:hi-lo,value:hi,code:hex(c)}
 })
 return {colors,neutral:neutral/total,grey:neutral?hex(grey.map(x=>x/neutral)):null}
}
module.exports=async function choose(cards,source){
 if(!cards.length)return source
 const [face,...items]=await Promise.all([0,1,5,7].map(i=>sample(cards[i])))
 const props=items.flatMap(item=>item.colors)
 const strong=face.colors.filter(c=>c.ratio>.012)
 // Prefer a sufficiently frequent, saturated hue that remains distinctive
 // when darkened for text. Bright warm colours work better for the trim.
 function score(c){
  const light=c.value>205&&c.h>=1&&c.h<=4
  const warm=c.h>=1&&c.h<=3
  const echo=props.some(p=>dist(c.h,p.h)<=1&&p.ratio>.04)
  const cool=c.h>=4&&c.h<=17
  return Math.pow(c.ratio,.53)*c.chroma*(light?.38:warm?.70:1)*(c.value<100?1.25:1)*(cool&&echo?1.85:1)
 }
 const best=strong.sort((a,b)=>score(b)-score(a))[0]
 const neutral=face.neutral>.55
 const rank=c=>c.chroma*Math.sqrt(c.ratio)*Math.min(1,c.value/220)
 const options=[...props,...face.colors].filter(c=>(neutral||!best||dist(c.h,best.h)>=2)&&c.value>125)
 const trim=options.sort((a,b)=>rank(b)-rank(a))[0]
 const anchor=neutral?face.grey:best?.code||face.grey
 if(!anchor)return source
 return {primary:anchor,secondary:trim?.code||source?.secondary||null}
}
