'use strict'
const {parseArgs}=require('node:util'),build=require('./build.cjs')
const {presets}=require('./art.cjs')
async function create(){
 const {values:o,positionals:args}=parseArgs({allowPositionals:true,options:{
  style:{type:'string'},art:{type:'string'},material:{type:'string'},level:{type:'string'},icons:{type:'string'},'art-ready':{type:'boolean'},name:{type:'string'},out:{type:'string'},sheet:{type:'string'},
  xhs:{type:'boolean'},pages:{type:'string'},headline:{type:'string'},variants:{type:'string'},
  motif:{type:'string'},android:{type:'boolean'},help:{type:'boolean'}
 }})
 if(o.help||args.length!==1||!o.out){
  console.log('node scripts/create.cjs 图片 --out 新目录 [--art 画风 --material 材质 --level 档位 --icons 重绘九宫格.png] [--name 名称] [--sheet 六格PNG] [--xhs | --pages 1,3] [--variants 奶油,国风]')
  console.log('--android 另附安卓输入法自定义键盘底图与验收单')
  console.log(Object.keys(presets).join(' / '))
  if(!o.help)process.exitCode=1
  return
 }
 const c={art:o.art,material:o.material,level:o.level,icons:o.icons,artReady:o['art-ready'],name:o.name||'我的输入主题',image:args[0],style:o.style,motif:o.motif,headline:o.headline,xhs:o.pages?o.pages.split(',').map(Number):o.xhs,variants:o.variants?.split(',')}
 if(o.sheet)c.animation={sheet:o.sheet}
 if(o.android)c.android=true
 await build(c,o.out)
}
create().catch(e=>{console.error(e.message);process.exitCode=1})
