'use strict'
const {svg,mix,portrait}=require('./art.cjs'),sharp=require('./runtime.cjs')('sharp')
const src=b=>'data:image/'+(b[0]===60?'svg+xml':'png')+';base64,'+b.toString('base64')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
module.exports=async function poster({dir,c,t,subject,win,skin,example}){
 const {ink,red,gold,paper,soft,mark,style}=t
 const {chromium}=require('./runtime.cjs')('playwright-core')
 const browser=await chromium.launch(process.env.YT_BROWSER?{executablePath:process.env.YT_BROWSER}:{channel:process.platform==='win32'?'msedge':'chrome'})
 try{
 const p=await browser.newPage({viewport:{width:720,height:960},deviceScaleFactor:2})
 await p.route('**/*',r=>r.abort())
 const shots=[],bg=src(svg(720,960,`<g opacity=".15">${[[20,335,69],[683,699,77],[610,289,16],[114,677,28],[93,372,12],[671,427,26]].map(([x,y,r])=>mark(x,y,r,-12)).join('')}</g>`))
 const badge=src(svg(44,44,mark(22,22,19,0)))
 const frames=[]
 if(c.animation){
  const ids=[...new Set(c.animation.timeline?.map(a=>a[0])??[0,1,2,3,4,5])]
  for(const i of [ids[0],ids[1],ids[3]??ids.at(-1)])frames.push((await portrait(dir,c.animation.sheet,[...(c.animation.grid??[3,2]),i],false)).image)
 }else frames.push(subject)
 const title=esc(c.headline||'把喜欢的角色放进输入法')
 const pen=esc(c.name)
 const panel=src(skin.stable['panel.png'])
 function candidate(py,list){
  return `<div class="ime"><div>${esc(py)}<b></b></div><article>${list.map((e,i)=>`<span>${i+1} ${esc(e)}</span>`).join('')}</article></div>`
 }
 const small=candidate(example[0].slice(0,15),example.slice(1,6).some(a=>a.length>4)?['春天','春','纯','唇','醇']:example.slice(1,6))
 const big=candidate("jin'tian'ye'hen'kai'xin",['今天也很开心','今天','今年','今','进'])
 const trio=frames.map((b,i)=>`<div class="tile"><img src="${src(b)}"><p>0${i+1}</p></div>`).join('')
 const cards=[
 [title,t.art+' · '+t.material+' · '+t.level+'　搜狗拼音与 Windows 11 文本输入',`<div class="orb"></div><img class="cover" src="${src(subject)}"><div class="strip">${small}</div>`],
 ['一套配色，两种输入体验','搜狗的候选窗和状态栏，搭配同色系的微软拼音背景',`<div class="slab"><label>搜狗拼音　/　同窗预览</label>${small}<img class="bar" src="${src(skin.preview)}"></div><div class="slab"><label>Windows 11　/　文本输入背景</label><img class="wide" src="${src(win)}"></div>`],
 ['打长句，角色也有位置','文字区域随内容变宽，右侧插画保持原来的比例',`<div class="slab"><label>01　短词</label>${small}</div><div class="slab"><label>02　长句</label>${big}</div><p class="note">横排同窗模拟效果 · 候选词由输入法生成</p>`],
 [c.animation?'藏在输入框里的小动作':'给输入框加一点动感','搜狗拼音 · '+skin.mode+'播放',`<div class="row">${trio}</div><div class="slab"><label>分窗示意　/　拼音越长，角色越靠右</label><div class="pins">${['h',"jin'tian"].map(s=>`<div class="pin">${s}</div>`).join('')}</div></div><p class="note">动画按时间播放，按键不会让它从头开始。</p>`],
 ['换上新皮肤的三个步骤','保留原来的主题名称，方便随时切换回来',`<div class="steps">${[['搜狗拼音','解压成品包，运行「安装助手」。选动态版或静态版，未安装搜狗时可选择跳过。'],['开启打字跟随','在搜狗「外观」中开启「分窗口显示拼音和候选」。'],['Windows 11 微软拼音','在「个性化 → 文本输入」里编辑自定义主题，选择配套背景并保存。Windows 10 仅预览背景。']].map(([h,b],i)=>`<div><strong>0${i+1}</strong><section><h2>${h}</h2><p>${b}</p></section></div>`).join('')}</div>`]
 ]
 const pages=c.xhs===true?[1,2,3,4,5]:c.xhs
 if(!Array.isArray(pages)||!pages.length||!pages.every(i=>Number.isInteger(i)&&i>=1&&i<=5))throw Error('xhs 请填 true 或页码数组 [1,2,3,4,5]')
 for(const idx of new Set(pages)){
  const [h,sub,body]=cards[idx-1]
  await p.setContent(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0}body{width:720px;height:960px;overflow:hidden;position:relative;padding:49px 50px;color:${ink};font:500 21px/1.53 "Noto Sans SC","Microsoft YaHei",sans-serif;background:url('${bg}') center/cover,linear-gradient(140deg,${paper} 24%,${soft})}
  header,footer,.row,.pins{display:flex;align-items:center;justify-content:space-between}header{border-bottom:1.6px solid ${gold};padding-bottom:15px;font:700 16px Arial;letter-spacing:2px;color:${red}}header img{width:31px;vertical-align:middle;margin-right:11px}
  h1{font-size:55px;font-weight:900;line-height:1.22;letter-spacing:-2px;margin:35px 0 12px;white-space:nowrap}p{font-size:21px}main{height:614px;margin-top:20px;position:relative;display:flex;flex-direction:column;justify-content:center;gap:26px}
  .orb{position:absolute;width:450px;height:450px;border-radius:50%;background:${mix(gold,paper,.63)};border:2px solid ${gold};box-shadow:0 0 0 11px ${paper},0 0 0 13px ${gold};top:18px;left:85px}
  .cover{width:470px;height:470px;object-fit:contain;position:absolute;left:75px;top:4px;filter:drop-shadow(0 12px 0 ${ink}18)}.strip{position:absolute;bottom:19px;left:0;width:100%}
  .ime{border:solid transparent;border-width:87px 111px 12px 46px;border-image:url('${panel}') 87 111 12 46 fill stretch;height:104px;width:max-content;margin:auto;zoom:1.24;white-space:nowrap;font:16px/21px "Microsoft YaHei",sans-serif}
  .ime>div{margin:-52px 7px 0 -12px}.ime b{border-left:1px solid ${red};margin-left:3px}article{display:flex;gap:10px;margin:4px 7px 0 -12px;padding-top:5px;border-top:1px solid ${gold}}article span:first-child{font-weight:700;color:${red}}
  .slab,.steps>div{background:${paper}de;border:1.5px solid ${gold}99;border-radius:28px;padding:24px 27px}label,.note{font-size:18px;font-weight:650;color:${red}}label{display:block;margin-bottom:16px}.note{text-align:center}
  .bar{width:195px;display:block;margin:8px auto 0}.wide{width:100%;display:block;border-radius:14px}.row{justify-content:center;gap:10px}.tile{padding:10px;border:1px solid ${gold};border-radius:120px 120px 25px 25px;text-align:center;background:${paper}}.tile img{width:176px}.tile:only-child img{width:230px}.tile p{color:${red};font:700 17px Arial;margin:4px 0}
  .pin{border:solid transparent;border-width:48px 83px 22px 29px;border-image:url('${src(skin.stable['pin.png'])}') 48 83 22 29 fill stretch;height:83px;white-space:nowrap;line-height:15px;font-size:16px;padding:0 0 0 3px;min-width:158px;zoom:1.35}
  .steps{display:grid;gap:18px}.steps>div{display:flex;gap:24px;padding:31px}.steps strong{font:700 36px Georgia;color:${red}}h2{font-size:27px;margin-bottom:5px}.steps p{font-size:20px}
  footer{position:absolute;bottom:36px;left:50px;right:50px;border-top:1.6px solid ${gold};padding-top:16px;font-size:18px}footer span{max-width:380px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}footer i{display:inline-block;border:1px solid ${ink}22;width:24px;height:24px;border-radius:50%;margin-left:7px}
  </style><header><div><img src="${badge}"> WINDOWS　/　IME</div><div>0${idx}　—　05</div></header><h1>${h}</h1><p>${sub}</p><main>${body}</main><footer><span>${pen}</span><div>${[ink,red,gold,paper].map(x=>`<i style="background:${x}"></i>`).join('')}</div></footer></html>`)
  await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(img=>img.decode()))
   const title=document.querySelector('h1')
   for(let size=54;title.scrollWidth>title.clientWidth&&size>=26;size--)title.style.fontSize=size+'px'
   for(const box of document.querySelectorAll('.ime'))for(let z=1.22;box.getBoundingClientRect().width>box.parentElement.clientWidth-52&&z>.74;z-=.03)box.style.zoom=z
   for(const el of document.querySelectorAll('main>* , .ime, h1,.pin')){const b=el.getBoundingClientRect();if(b.left<0||b.right>720||b.top<0||b.bottom>886||el.matches('h1')&&el.scrollWidth>el.clientWidth)throw Error('宣传页内容超出画面，请缩短标题或词组')}
  })
  shots.push(['0'+idx+'-'+['封面','双平台','候选框','动效','安装'][idx-1]+'.png',await p.screenshot()])
 }
 return shots
 }finally{await browser.close()}
}
