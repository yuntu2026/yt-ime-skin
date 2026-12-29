'use strict'
// Compose a 3:4 poster from a transparent illustration and a series export.
const fs=require('node:fs/promises'),path=require('node:path')
const runtime=require('./runtime.cjs'),sharp=runtime('sharp'),{chromium}=runtime('playwright-core')
const uri=b=>'data:image/png;base64,'+b.toString('base64')
async function poster(hero,folder,out,title='春日来信',color='#922e2c'){
 if(!/^#[a-f\d]{6}$/i.test(color)||!/^[\p{L}\p{N}· ]{1,5}$/u.test(title))throw Error('需要 1 至 5 字标题和 #RRGGBB 主题色')
 const names=(await fs.readdir(folder)).filter(x=>x.endsWith('.ssf')&&!x.endsWith('·动态.ssf'))
 if(names.length!==1)throw Error('请指定选款输出中的单个档位目录')
 const ssf=await runtime('jszip').loadAsync(await fs.readFile(path.join(folder,names[0])),{checkCRC32:true})
 const face=uri(await sharp(hero).resize(1000,1000,{fit:'inside'}).png().toBuffer())
 const board=uri(await fs.readFile(path.join(folder,'九键-设计模拟.png')))
 const panel=uri(await ssf.file('panel.png').async('nodebuffer'))
 const browser=await chromium.launch(process.env.YT_BROWSER?{executablePath:process.env.YT_BROWSER}:{channel:process.platform==='win32'?'msedge':'chrome'})
 try{
 const p=await browser.newPage({viewport:{width:720,height:960},deviceScaleFactor:2})
 await p.route('**/*',r=>r.abort())
 const font=process.env.YT_TITLE_FONT?'@font-face{font-family:Display;src:url(data:font/ttf;base64,'+(await fs.readFile(process.env.YT_TITLE_FONT)).toString('base64')+')}':''
 await p.setContent(`<!doctype html><meta charset="utf-8"><style>${font}
 body{--red:${color};margin:0;color:#3b2026;background:#fff4df;font-family:"Noto Sans SC","Microsoft YaHei",sans-serif;overflow:hidden}
 body:before{content:"";position:absolute;inset:0;background:radial-gradient(#ae643528 1px,transparent 1px) 0 0 / 13px 13px;mask-image:linear-gradient(145deg,black,transparent 62%)}
 .seal{position:absolute;right:-65px;top:-90px;width:407px;height:407px;background:var(--red);border-radius:50%;outline:1px solid #c9955d;outline-offset:7px}
 .seal:after{content:"";position:absolute;inset:11px;border-radius:50%;border:1px dashed #ffdc9c}
 .hero{position:absolute;top:8px;right:10px;width:334px;height:324px;object-fit:contain;filter:drop-shadow(0 9px 6px #4a0a142c)}
 .tag{position:absolute;top:35px;left:50px;color:var(--red);letter-spacing:4px;font-size:15px;font-weight:800}
 h1{margin:0;font-family:Display,"Microsoft YaHei",sans-serif;font-weight:${font?400:900};position:absolute;left:44px;top:74px;line-height:1.05;font-size:65px;letter-spacing:-2px}
 b{display:block;color:var(--red);font-size:${Math.min(108,Math.floor(321/title.length))}px;font-weight:inherit;margin-bottom:3px}
 .key{position:absolute;left:49px;top:278px;letter-spacing:3px;font-weight:650;font-size:20px}
 .star{position:absolute;left:297px;top:63px;color:#c68a3e;font-size:61px}
 .foot{position:absolute;top:574px;bottom:0;width:100%;background:linear-gradient(165deg,var(--red),#26161d)}
 .board{position:absolute;top:457px;left:58px;width:604px;border-radius:19px;box-shadow:0 16px 32px #30121b52,0 0 0 3px #f4cb8a}
 .pc{position:absolute;top:304px;left:111px;width:356px;height:104px;transform-origin:top left;transform:scale(1.4);background:url(${panel}) no-repeat;font:16px "Microsoft YaHei",sans-serif}
 .pin,.list{position:absolute;left:35px;top:37px}.list{top:62px;width:192px;border-top:1px solid #dfac75;padding-top:3px;display:flex;justify-content:space-between}
 strong{color:var(--red)}
 footer{position:absolute;bottom:28px;width:100%;text-align:center;font-size:16px;letter-spacing:3px;color:#ffe1bb;font-weight:500}
 </style><div class="seal"></div><div class="tag">YUNTU　 /　 皮肤工坊</div><h1><b>${title}</b>输入法皮肤</h1>${title.length<3?'<span class="star">✦</span>':''}
 <div class="key">电脑和手机，配成一套</div><img class="hero" src="${face}"><div class="foot"></div>
 <div class="pc"><div class="pin">wan’feng</div><div class="list"><strong>1 晚风</strong><span>2 万丰</span><span>3 晚枫</span></div></div>
 <img src="${board}" class="board"><footer>搜狗拼音候选框　 ×　 百度九键设计预览</footer>`)
 await p.evaluate(async()=>{await document.fonts.ready;await Promise.all(Array.from(document.images,i=>i.decode()))})
 await fs.writeFile(out,await p.screenshot({type:'png'}),{flag:'wx'})
 }finally{await browser.close()}
}
module.exports=poster
if(require.main===module)poster(...process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1})
