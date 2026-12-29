'use strict'
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os')
const assert=require('node:assert/strict')
const {resolve,assets,materials,levels}=require('../scripts/design.cjs')
const {render,theme}=require('../scripts/art.cjs')
const {build}=require('../scripts/series.cjs')
const sharp=require('../scripts/runtime.cjs')('sharp')
;(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'yt-design-'))
 try{
  const input=path.join(dir,'in.png'),grid=path.join(dir,'grid.png')
  await fs.writeFile(input,await render(100,100,'<circle cx="50" cy="50" r="46" fill="#238658"/>'))
  const c={art:'像素',image:input}
  assert.equal(resolve(c).material,'珐琅')
  await assert.rejects(assets(dir,c),/先按参考图重绘/)
  await assert.rejects(assets(dir,{...c,level:'华丽',artReady:true}),/九张/)
  assert.throws(()=>resolve({material:'未知'}))
  const art=Array.from({length:9},(_,i)=>'<circle fill="#af3026" cx="'+(i%3*200+100)+'" cy="'+(Math.floor(i/3)*200+100)+'" r="'+(52+i*4)+'"/>').join('')
  await fs.writeFile(grid,await render(600,600,art))
  const a=await assets(dir,{...c,icons:grid,level:'华丽'})
  assert.equal(a.cards.length,9)
  assert.deepEqual(a.subject,a.cards[0])
  assert(!a.subject.equals(a.src.image))
  assert.deepEqual(a.src.palette.primary,'#238658')
  // Alternate the gutters. One global vertical cut would leak a neighbouring colour.
  const skew=path.join(dir,'shifted.png')
  const tiles=Array.from({length:9},(_,i)=>{
   const y=Math.floor(i/3),x=i%3,shift=(y-1)*13
   const left=[4,204+shift,404+shift][x],right=[196+shift,396+shift,596][x]
   return '<rect rx="24" x="'+left+'" y="'+(6+200*y)+'" width="'+(right-left)+'" height="'+(155+i)+'" fill="'+['#514f56','#e99a32','#9a1934'][x]+'"/>'
  }).join('')
  await fs.writeFile(skew,await render(600,600,tiles))
  const photo=path.join(dir,'wall.png')
  await fs.writeFile(photo,await render(200,200,'<rect width="200" height="200" fill="#21aa53"/>'))
  const b=await assets(dir,{...c,icons:skew,image:photo})
  assert.equal(b.selected.primary,'#514f56')
  assert.equal(b.selected.secondary,'#e99a32')
  assert.equal((await sharp(b.cards[1]).metadata()).width,192)
  assert.equal((await sharp(b.cards[7]).metadata()).width,192)
  const h=new Set()
  for(const material of materials)for(const level of levels){
   const t=theme({...c,material,level},a.src.palette)
   assert(t.pixel);assert.equal(t.level,level)
   h.add(t.shell(356,24,77))
   await sharp(await render(356,104,t.shell(356,24,77))).metadata()
  }
  assert(h.size>=9)
  const cfg=path.join(dir,'config.json')
  await fs.writeFile(cfg,JSON.stringify({name:'test',image:input,variants:['像素','赛璐璐'].map(art=>({art,icons:grid}))}))
  await assert.rejects(build(cfg,path.join(dir,'out')),/不能共用/)
  console.log('PASS original colours, redrawn hero, 9 unique cards, wrong-art safeguards, material and level combinations')
 }finally{await fs.rm(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1})