'use strict'
const runtime=require('./runtime.cjs'),sharp=runtime('sharp'),Zip=runtime('jszip')
const {position}=require('./key-art.cjs'),fs=require('node:fs/promises')
// Stretch only the center strips of a rounded cap, preserving corner radii.
async function capImage(input,w,h){
 const {width,height}=await sharp(input).metadata()
 const d=Math.min(26,Math.floor(Math.min(w,h,width,height)/3))
 const clips=[]
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){
  const x=[0,d,width-d][i],y=[0,d,height-d][j]
  const tile=await sharp(input).extract({left:x,top:y,width:i===1?width-2*d:d,height:j===1?height-2*d:d}).resize(i===1?w-2*d:d,j===1?h-2*d:d,{fit:'fill'}).png().toBuffer()
  clips.push({input:tile,left:[0,d,w-d][i],top:[0,d,h-d][j]})
 }
 return sharp({create:{width:w,height:h,channels:4,background:'#0000'}}).composite(clips).png().toBuffer()
}
async function preview(file,output,rich,nine,t,simple=false){
 const z=typeof file==='string'?await Zip.loadAsync(await fs.readFile(file)):file
 const fg=t?.ink||'#273448',accent=t?.red||fg
 const res=async n=>z.file('res/'+n+'.png')?.async('nodebuffer')
 const parts=[],caps=new Map()
 const W=1060,H=752
 const source=z.file('res/clip_output.gif')||z.file('res/clip_output.png')
 if(!source)throw Error('没有找到本版的键盘背景')
 const bg=await sharp(await source.async('nodebuffer')).resize(W,H,{fit:'fill'}).png().toBuffer()
 const svg=(w,h,s)=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'">'+s+'</svg>')
 const add=(input,x,y)=>parts.push({input,left:Math.round(x),top:Math.round(y)})
 const text=(label,x,y,size,color,w=150)=>add(svg(w,92,'<text x="'+w/2+'" y="'+(46+size*.35)+'" font-family="Microsoft YaHei, sans-serif" font-size="'+size+'" text-anchor="middle" fill="'+color+'">'+label.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</text>'),x-w/2,y-46)
 async function sprite(key,x,y,w,h){
  const b=await res(key);if(!b)return
  const m=await sharp(b).metadata()
  if(m.width<2)return
  const cache=key+'-'+w+'-'+h
  if(w&&!caps.has(cache))caps.set(cache,await capImage(b,w,h))
  let input=w?caps.get(cache):b
  if(['res_fore2_2','res_fore2_10','res_fore2_5','res_space_voice_1','res_space_2'].includes(key))input=await sharp(input).ensureAlpha().linear([0,0,0,1],[255,244,221,0]).png().toBuffer()
  add(input,x-(w||m.width)/2,y-(h||m.height)/2)
 }
 await sprite('res_fore3_1',86,65)
 await sprite('res_fore2_12',978,69)
 const panel=t?.pixel?svg(365,60,'<g stroke="'+accent+'" stroke-width="5" fill="none"><path d="M6 11h56v39H6zM15 22h6m6 0h6m6 0h6m6 0h4M21 37h26M143 9h26v6h6v23h-6v6h-26v-6h-6V15h6ZM174 40h6v6h6v6h6M297 7h18v28h-18zM286 26v12h6v6h28v-6h6V26M306 46v10"/></g>'):svg(365,60,'<g stroke="'+accent+'" stroke-width="5" fill="none" stroke-linecap="round"><rect x="6" y="9" width="56" height="42" rx="6"/><path d="M18 21h4m8 0h4m8 0h4m-26 16h26"/><circle cx="159" cy="27" r="20"/><path d="M175 42l10 10M285 29a21 21 0 0 0 42 0M306 50v7"/><rect x="296" y="3" width="20" height="36" rx="10"/></g>')
 add(panel,545,38)
 async function key(slot,x,y,w,h,value,sub,dark=false){
  const ink=dark?'#fff4dd':fg
  const p=simple?null:position(slot,rich),s=slot.slice(4),abc=/^26bg/.test(s),num=/^9bg/.test(s)
  await sprite(dark?'yt_dark_1':'res_btn_1',x,y,w,h)
  await sprite(slot,x+w*(p?.[2]||0),y+h*(p?.[3]||0))
  const tx=x+(p?.[4]||0)*w,ty=y+(p?.[5]??(abc?.06:num?.03:0))*h
  if(value.startsWith('@'))await sprite(value.slice(1),tx,ty)
  else if(value==='space'){
   await sprite('res_space_voice_1',x,y-12);await sprite('res_space_2',x,y+28)
  }else text(value,tx,ty,abc?(p?48:54):num?(p?44:48):value==='中/英'?36:p?39:46,ink,w+8)
  if(sub)text(sub,x+(p?(nine?p[4]*.78:.251):0)*w,y+(p&&!nine?-.306:-.337)*h,25,ink,55)
 }
 const fn=(i,x,y,w,h,v)=>key('res_'+(nine?9:26)+'gnbg_'+i,x,y,w,h,v,'',true)
 if(!nine){
  let n=0
  for(const [r,row] of ['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'].entries()){
   for(let k=0;k<row.length;k++){
    const x=[62,115,218][r]+104*k
    await key('res_26bg_'+(++n),x,218+156*r,91,131,row[k],'1234567890~@#$%&*()!?;:.,/'[n-1])
   }
  }
  await fn(4,81,530,130,131,'@res_fore2_10');await fn(5,978,530,130,131,'@res_fore2_2')
  for(const [i,x,w,v] of [[6,86,139,'123'],[7,230,135,'中/英'],[1,347,85,'，'],[2,530,283,'space'],[3,720,85,'。'],[8,837,126,'符'],[9,975,138,'@res_fore2_5']])await fn(i,x,688,w,131,v)
 }else{
  for(const [i,l] of ['分词','ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ'].entries())await key('res_9bg_'+(i+1),292+i%3*239,216+Math.floor(i/3)*153,226,140,l,''+(i+1))
  await sprite('res_btn_1',86,370,151,445)
  for(const [i,v] of ['，','。','?','!'].entries())text(v,86,213+109*i,45,fg)
  await fn(1,968,216,147,140,'@res_fore2_2');await fn(6,968,369,147,140,'清空');await fn(2,968,594,147,290,'@res_fore2_5')
  for(const [i,x,w,v] of [[3,86,151,'123'],[4,292,226,'中/英'],[13,531,226,'space'],[5,770,226,'符号']])await fn(i,x,681,w,140,v)
 }
 await fs.writeFile(output,await sharp(bg).composite(parts).png().toBuffer(),{flag:'wx'})
}
module.exports=preview
if(require.main===module)preview(process.argv[2],process.argv[3],process.argv[4]==='华丽',process.argv[5]==='9').catch(e=>{console.error(e.message);process.exitCode=1})
