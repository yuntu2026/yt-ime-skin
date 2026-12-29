'use strict'
const path=require('node:path'),fs=require('node:fs/promises')
const {parseArgs}=require('node:util')
const rekey=require('./baidu-diy.cjs')
async function main(){
 const {values:o,positionals:[base,image,out]}=parseArgs({allowPositionals:true,options:{style:{type:'string'},art:{type:'string'},material:{type:'string'},motif:{type:'string'},sheet:{type:'boolean'},level:{type:'string'},icons:{type:'string'},boxes:{type:'string'},preview:{type:'boolean'}}})
 if(!base||!image||!out)throw Error('用法 node scripts/baidu-set.cjs 本人自制.bda 角色.png 新目录 [--sheet] [--art 赛璐璐 --material 玻璃] [--level 普通] [--icons 九张贴纸.png] [--boxes 分格.json] [--preview]')
 const levels=['简约','普通','华丽']
 if(o.level==='标准')o.level='普通'
 if(o.level&&!levels.includes(o.level))throw Error('可选简约、普通、华丽')
 const c={image,art:o.art,material:o.material,style:o.style,motif:o.motif,cells:o.sheet?[[3,2,0],[3,2,1],[3,2,3]]:undefined}
 if(o.icons)c.icons=o.icons
 if(o.boxes){
  c.boxes=JSON.parse((await fs.readFile(o.boxes,'utf8')).replace(/^\uFEFF/,''))
  if(!c.icons||!Array.isArray(c.boxes)||c.boxes.length!==9||!c.boxes.every(row=>Array.isArray(row)&&row.length===4&&row.every(Number.isInteger)&&row[0]>=0&&row[1]>=0&&row[2]>0&&row[3]>0))throw Error('需指定贴纸和九组 [左,上,宽,高]')
 }
 await fs.access(base);await fs.access(image)
 const done=[]
 const tmp=await fs.mkdtemp(path.join(path.dirname(path.resolve(out)),'.yt-diy-'))
 try{
  for(const level of o.level?[o.level]:levels){
   const file=level+'.bda'
   const result=await rekey(base,path.join(tmp,file),{...c,level})
   if(o.preview&&level!=='简约')for(const nine of [false,true]){
    const png=level+(nine?'九键':'全键')+'-电脑模拟.png'
    await require('./baidu-preview.cjs')(path.join(tmp,file),path.join(tmp,png),level==='华丽',nine,result.theme)
   }
   done.push({level,file,...result})
  }
  await fs.mkdir(out)
  for(const file of await fs.readdir(tmp))await fs.rename(path.join(tmp,file),path.join(out,file))
  console.log(JSON.stringify(done))
 }finally{await fs.rm(tmp,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
