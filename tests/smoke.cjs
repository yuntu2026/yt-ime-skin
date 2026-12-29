'use strict'
const path=require('node:path'),fs=require('node:fs/promises'),os=require('node:os')
const assert=require('node:assert/strict'),crypto=require('node:crypto')
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'))
const requireFrom=require('node:module').createRequire(path.join(root,'package.json'))
const runtime=requireFrom('./scripts/runtime.cjs'),sharp=runtime('sharp'),Zip=runtime('jszip'),{chromium}=runtime('playwright-core')
const build=requireFrom('./scripts/build.cjs')
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
;(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'yt-ime-test-'))
 const icon=Buffer.from('<svg width="340" height="330" xmlns="http://www.w3.org/2000/svg"><path d="M160 22L275 87V245L160 310L45 245V87Z" fill="#598446"/><circle cx="145" cy="125" r="63" fill="#FFE8A3"/></svg>')
 const portrait=path.join(temp,'图.png'),photo=path.join(temp,'照片.jpg'),webp=path.join(temp,'图.webp')
 await sharp(icon).png().toFile(portrait);await sharp(icon).flatten({background:'#eaf3f6'}).jpeg().toFile(photo);await sharp(icon).webp().toFile(webp)
 const source={image:portrait,name:'风铃',short:["chun","<em>","春","纯","醇","淳"]}
 const attr=new Set()
 for(const [idx,style] of Object.keys(requireFrom('./scripts/art.cjs').presets).entries()){
  const out=path.join(temp,style)
  await build({...source,style,image:[portrait,photo,webp][idx%3],xhs:idx===5?[1,4]:false},out)
  const files=await fs.readdir(out)
  assert.equal(files.includes('小红书'),idx===5)
  if(idx===5){
   const images=await fs.readdir(path.join(out,'小红书'))
   assert.equal(images.length,2)
   for(const f of images){const m=await sharp(path.join(out,'小红书',f)).metadata();assert.deepEqual([m.width,m.height],[1440,1920])}
  }
  const body=await Zip.loadAsync(await fs.readFile(path.join(out,'风铃·成品.zip')),{checkCRC32:true})
  for(const line of (await body.file('校验.sha256').async('string')).split('\n')){
   const [sum,file]=line.split('  ');assert.equal(hash(await body.file(file).async('nodebuffer')),sum)
  }
  for(const typ of ['动态','静态']){
   const pack=await Zip.loadAsync(await body.file('风铃·'+typ+'.ssf').async('nodebuffer'),{checkCRC32:true})
   const ini=(await pack.file('skin.ini').async('nodebuffer')).toString('utf16le')
   assert(ini.startsWith('\ufeff[General]'))
   for(const s of ['H1','V1','H2','V2'])assert(ini.includes('[Scheme_'+s+']'))
   assert(ini.includes('[StatusBar]'))
   for(const n of ini.match(/[a-z0-9_]+\.png/gi))assert(pack.file(n))
   for(const n of ['panel','pin','words']){
    const img=await pack.file(n+'.png').async('nodebuffer')
    assert.equal(img.includes(Buffer.from('acTL')),typ==='动态')
    if(n==='panel'&&typ==='静态')attr.add(hash(img))
   }
  }
 }
 assert.equal(attr.size,8)
 const out=path.join(temp,'赛璐璐')
 await assert.rejects(build(source,out))
 for(const bad of [{name:'a&exit'},{cell:[1,1,1]},{style:'zzz'},{animation:{sheet:photo,grid:[1,1]}},{colors:['#ffffff','#eeeeee','#ffffff','#ffffff']},{image:'missing.jpg'}])await assert.rejects(build({...source,...bad},path.join(temp,'无效')))
 const browser=await chromium.launch(process.env.YT_BROWSER?{executablePath:process.env.YT_BROWSER}:{channel:'msedge'})
 try{
  const p=await browser.newPage()
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  for(const pageDir of [out,process.argv[3]].filter(Boolean)){
   await p.goto(require('node:url').pathToFileURL(path.resolve(pageDir,'预览.html')).href)
   await p.evaluate(()=>Promise.all(Array.from(document.images,i=>i.decode())))
   for(const width of [1280,390]){
    await p.setViewportSize({width,height:900})
    for(let j=0;j<3;j++){
     await p.locator('nav button').nth(j).click()
     assert.equal(await p.locator('#words span').count(),j===2?9:5)
     const b=await p.locator('#ime').boundingBox(),word=await p.locator('#words').boundingBox()
     assert(b.x+b.width-word.x-word.width>=59)
     assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
    await p.locator('#edit').fill('<em>交付验证')
    assert.equal(await p.locator('em').count(),0)
    for(let j=0;j<2;j++)await p.locator('#toggle').click()
    await p.locator('nav button').first().click()
    if(pageDir===process.argv[3])await p.screenshot({path:path.join(path.dirname(pageDir),'页面'+width+'.png'),fullPage:true})
   }
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
 console.log('PASS',temp)
})().catch(e=>{console.error(e);process.exitCode=1})
