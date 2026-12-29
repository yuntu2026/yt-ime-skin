'use strict'
// Edit only appearanceConfig's image/text styles and their references. Preserve action and layout tables.
function uint(n){
 let x=BigInt(n),b=[]
 do{let a=Number(x&127n);x>>=7n;b.push(x?a|128:a)}while(x)
 return Buffer.from(b)
}
function fields(b){
 let p=0,out=[]
 function num(){
  let x=0n
  for(let i=0;i<10&&p<b.length;i++){
   const a=b[p++];x|=BigInt(a&127)<<BigInt(i*7)
   if(a<128)return x
  }
  throw Error('外观配置数值异常')
 }
 while(p<b.length){
  const tag=Number(num()),w=tag&7,k=tag>>>3
  if(!k||![0,1,2,5].includes(w))throw Error('不支持此外观配置')
  if(!w){out.push({k,w,v:num()});continue}
  const len=w===2?Number(num()):w===1?8:4
  if(len>b.length-p)throw Error('外观配置长度异常')
  out.push({k,w,v:b.subarray(p,p+len)});p+=len
 }
 return out
}
const encode=a=>Buffer.concat(a.flatMap(({k,w,v})=>[uint(k*8+w),...(w===2?[uint(v.length)]:[]),w?v:uint(v)]))
const pick=(arr,k)=>arr.find(f=>f.k===k)
function edit(f,change){if(!f||f.w!==2)throw Error('不支持此版本');const a=fields(f.v);change(a);f.v=encode(a)}
module.exports=function layout(b,rich,t){
 const root=fields(b),defs=new Map(),clones=new Map()
 const name=item=>item?.v.toString('latin1').match(/res_[a-z0-9_]+/)?.[0]||''
 for(const f of root)if(f.k===1||f.k===2){
  const pair=fields(f.v),id=Number(pick(pair,1).v)
  if(t&&f.k===2)edit(f,p=>edit(pick(p,2),a=>{
   for(const item of a)if([4,5].includes(item.k)&&item.w===0&&item.v>>24n===255n)
    item.v=BigInt('0xff'+(item.k===4?t.ink:t.red).slice(1))
  }))
  defs.set(f.k+'-'+id,f)
  if(/^res_fore3_[15]$/.test(name(f)))edit(f,p=>edit(pick(p,2),a=>{
   for(const i of a)if([1,2].includes(i.k))edit(i,v=>{for(let j=v.length-1;j>=0;j--)if(v[j].k===5&&v[j].w===0)v.splice(j,1)})
  }))
 }
 let next=30000
 function clone(type,id,base,size=0,dark=true){
  const key=[type,id,base,size,dark].join('-')
  if(clones.has(key))return clones.get(key)
  const old=defs.get(type+'-'+id)
  if(!old)throw Error('缺少外观样式')
  while(defs.has('1-'+next)||defs.has('2-'+next))next++
  const label=next++,f={...old}
  edit(f,p=>{
   pick(p,1).v=BigInt(label)
   edit(pick(p,2),a=>{
    if(type===2){
     for(const i of a){
      if(dark&&(i.k===4||i.k===5)&&i.w===0)i.v=0xfffff4ddn
      if(i.k===3&&i.w===0&&size)i.v=BigInt(Math.min(size,Number(i.v)))
     }
    }else for(const i of a)if(i.k===1||i.k===2)edit(i,v=>{
     if(base)edit(pick(v,1),asset=>{
      const r=pick(asset,2);if(!/^res_btn_[12]$/.test(String(r.v)))throw Error('键帽类型未知')
      r.v=Buffer.from(String(r.v).replace('res_btn','yt_dark'))
     })
     else for(const t of v)if(t.k===5&&t.w===0)t.v=0xfffff4ddn
    })
   })
  })
  root.push(f);clones.set(key,label);return label
 }
 let count=0
 for(const panel of root.filter(f=>f.k===4))edit(panel,p=>edit(pick(p,2),a=>{
  for(const key of a.filter(f=>f.k===3))edit(key,rec=>edit(pick(rec,2),parts=>{
   const refs=parts.filter(f=>f.k===1||f.k===2).map(f=>{
    const vals=fields(f.v),idx=pick(vals,2),type=Number(pick(vals,1)?.v||1)
    return {f,vals,idx,type,n:name(defs.get(type+'-'+Number(idx?.v)))}
   })
   const slot=refs[1]?.n
   if(refs[0]?.n!=='res_btn_1'||!slot)return
   const pos=require('./key-art.cjs').position(slot,rich)
   if(pos){
    const offsets=parts.filter(f=>f.k===3)
    function move(i,x,y){
     if(!offsets[i])return
     const vector=(k,num)=>{const v=Buffer.alloc(4);v.writeFloatLE(num);return {k,w:5,v}}
     offsets[i].v=encode([vector(1,x),vector(2,y)])
    }
    move(0,pos[2],pos[3]);move(1,pos[4],pos[5])
    if(slot.startsWith('res_26bg_'))move(2,.251,-.306)
    if(!slot.includes('gnbg')&&refs[2].type===2){
     const r=refs[2],size=slot.startsWith('res_26bg_')?49:46
     r.idx.v=BigInt(clone(2,Number(r.idx.v),false,size,false));r.f.v=encode(r.vals)
    }
    if(slot.startsWith('res_9bg_'))move(2,pos[4]*.78,-.36)
   }
   if(!/^res_(26|9)gnbg_\d+$/.test(slot))return
   for(const [i,r] of refs.entries()){
    if(i===1||!r.idx||![1,2].includes(r.type)||(r.type===1&&!r.n))continue
    r.idx.v=BigInt(clone(r.type,Number(r.idx.v),i===0,pos?41:0))
    r.f.v=encode(r.vals)
   }
   count++
  }))
 }))
 if(!count)throw Error('未识别到百度功能键组')
 return encode(root)
}
