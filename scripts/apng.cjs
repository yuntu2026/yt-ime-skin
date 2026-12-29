'use strict'
const {crc32}=require('node:zlib')
const num=x=>{const b=Buffer.alloc(4);b.writeUInt32BE(x);return b}
const chunk=(name,payload)=>{const b=Buffer.concat([Buffer.from(name),payload]);return Buffer.concat([num(payload.length),b,num(crc32(b))])}
function apng(frames,ms=110){
 const header=frames[0].subarray(0,33), data=[header,chunk('acTL',Buffer.concat([num(frames.length),num(0)]))]
 let seq=0
 for(let i=0;i<frames.length;i++){
  const f=frames[i]
  if(!f.subarray(0,33).equals(header)) throw Error('frame format')
  const fc=Buffer.alloc(26); fc.writeUInt32BE(seq++);header.copy(fc,4,16,24);fc.writeUInt16BE(Array.isArray(ms)?ms[i]:ms,20);fc.writeUInt16BE(1000,22)
  data.push(chunk('fcTL',fc))
  for(let o=8;o<f.length;){
   const size=f.readUInt32BE(o),kind=f.toString('ascii',o+4,o+8)
   if(kind==='IDAT') data.push(i?chunk('fdAT',Buffer.concat([num(seq++),f.subarray(o+8,o+8+size)])):f.subarray(o,o+12+size))
   o+=12+size
  }
 }
 return Buffer.concat([...data,chunk('IEND',Buffer.alloc(0))])
}
module.exports=apng
