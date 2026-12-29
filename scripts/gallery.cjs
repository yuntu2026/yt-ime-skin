'use strict'
const fs=require('node:fs/promises'),path=require('node:path'),{presets,theme,portrait}=require('./art.cjs')
const skin=require('./skin.cjs')
async function gallery(image,out){
 if(!image||!out)throw Error('用法 node scripts/gallery.cjs 图片 新HTML路径 [列 行 序号]')
 const values=process.argv.slice(4).map(Number)
 const a=await portrait(process.cwd(),image,values.length?values:null)
 const cards=[]
 for(const style of require('./design.cjs').materials){
  const c={name:'试色',art:'原画',material:style},t=theme(c,a.palette||a.accent)
  const result=await skin(process.cwd(),c,t,a.image,{staticOnly:true})
  const src=b=>'data:image/png;base64,'+b.toString('base64')
  cards.push(`<button aria-pressed="false" data-style="${style}" style="--ink:${t.ink};--bg:${t.paper};--accent:${t.red};--tone:${t.gold}">
  <header><strong>${style}</strong><em>${t.motif}</em></header>
  <div class="sample" style="background-image:url('${src(result.stable['panel.png'])}')"><div>chun</div><span>1 春</span>　2 纯　3 唇　4 醇　5 淳</div>
  <aside><img width="149" alt="状态栏" src="${src(result.preview)}"><i></i></aside></button>`)
 }
 await fs.writeFile(out,`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>先看面板材质</title><style>
 *{box-sizing:border-box}body{background:#f6f4f0;margin:34px auto;max-width:1310px;padding:0 24px;font:16px/1.6 "Microsoft YaHei",sans-serif;color:#222936}h1{margin:5px 0}p{margin:6px 0 28px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,387px),1fr));gap:18px}button{color:var(--ink);background:var(--bg);border:1px solid #9993;border-radius:24px;padding:17px 16px;cursor:pointer;font:inherit;overflow:hidden}button[aria-pressed=true],button:hover{outline:3px solid var(--accent);outline-offset:1px}
 header,aside{display:flex;align-items:center;justify-content:space-between;margin:0 6px}strong{font-size:22px}em{font:14px "Microsoft YaHei",sans-serif}i{width:20px;height:20px;background:var(--tone);border-radius:50%;box-shadow:-25px 0 var(--accent),-50px 0 var(--ink)}
 .sample{margin:19px auto 3px;width:356px;height:104px;text-align:left;padding:36px 0 0 36px;font-size:15px;line-height:23px}.sample div{border-bottom:1px solid var(--tone);width:196px;margin-bottom:4px}span{font-weight:bold;color:var(--accent)}@media(max-width:445px){body{padding:0 12px}.sample{zoom:.78}}@media(max-width:335px){.sample{zoom:.66}}
 </style><h1>先看面板材质</h1><p id="msg" role="status">此页用原图试材质。可另外指定人物画风和装饰多少，最终选款以重绘稿为准。</p><main>${cards.join('')}</main><script>
 for(const b of document.querySelectorAll('button'))b.onclick=()=>{for(const a of document.querySelectorAll('button'))a.setAttribute('aria-pressed',a===b);document.getElementById('msg').textContent='已选「'+b.dataset.style+'」。把这个名字告诉助手，就能继续生成。'}
 </script></html>`,{flag:'wx'})
}
gallery(...process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1})
