'use strict'
const fs=require('node:fs/promises'),path=require('node:path')
const {parseArgs}=require('node:util')
const render=require('./baidu-preview.cjs'),rekey=require('./baidu-diy.cjs')
async function preview(c,out,prepared){
 const {z,t}=await rekey.mock(c,prepared)
 await fs.mkdir(out)
 for(const nine of [true,false])await render(z,path.join(out,(nine?'九键':'全键')+'-设计模拟.png'),c.level==='华丽',nine,t,c.level==='简约')
 for(const [key,file] of [['res_btn_2','按下态'],['yt_dark_2','功能键按下态']]){
  await fs.writeFile(path.join(out,file+'.png'),await z.file('res/'+key+'.png').async('nodebuffer'),{flag:'wx'})
 }
 console.log(t.art,t.material,c.level,'仅供看设计，应用手机底图不会安装这些键帽')
}
module.exports=preview
if(require.main===module){
 const {values:o,positionals:[image,out]}=parseArgs({allowPositionals:true,options:{style:{type:'string'},art:{type:'string'},material:{type:'string'},level:{type:'string'},motif:{type:'string'},icons:{type:'string'}}})
 if(!image||!out)throw Error('需要主体图片和新输出目录')
 preview({image,level:'普通',...o},out).catch(e=>{console.error(e.message);process.exitCode=1})
}