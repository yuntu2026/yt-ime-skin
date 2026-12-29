'use strict'
// All detail stays inside fixed caps, leaving the central stretch strip and text clear.
module.exports=function panel(t,w,y,h){
 const {mix}=require('./art.cjs')
 const {paper,ink,red,gold,dark,material,pixel,simple,rich}=t
 const glass=material==='玻璃',enamel=material==='珐琅',flat=material==='磨砂'
 const shadow=mix(red,ink,.5),edge=dark?red:mix(red,paper,simple?.52:.12)
 const radius=({奶油:24,玻璃:16,珐琅:12,宣纸:6,磨砂:10,暗黑科技:3})[material]
 const bottom=y+h-1
 function frame(d,fill,stroke,width){
  const attr=' fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"'
  const b=bottom-d,a=y+d,x=w-d
  if(pixel)return '<path d="M'+(d+8)+' '+a+'H'+(x-8)+'v4h5v5h3V'+(b-9)+'h-3v5h-5v4H'+(d+8)+'v-4h-5v-5h-3V'+(a+9)+'h3v-5h5Z"'+attr+'/>'
  return '<rect x="'+d+'" y="'+a+'" width="'+(w-d*2)+'" height="'+(b-a)+'" rx="'+Math.max(2,radius-d)+'"'+attr+'/>'
 }
 const top=dark?mix(paper,red,.07):flat?paper:'#fff'
 const tint=mix(paper,material==='宣纸'?gold:red,glass?.16:flat?.025:.07)
 let s='<defs><linearGradient id="plate" x2="0" y2="1"><stop stop-color="'+top+'"/><stop offset=".58" stop-color="'+paper+'"/><stop offset="1" stop-color="'+tint+'"/></linearGradient></defs>'
 s+=frame(1.6,'url(#plate)',pixel?shadow:edge,pixel?2.8:enamel?2:1.45)
 if(!simple&&!flat)s+=frame(4.2,'none',glass?'#fff':gold,rich?1.55:.9)
 if(glass)s+='<path d="M14 '+(y+6)+'H'+(w-14)+'" stroke="white" opacity=".9" stroke-width="2"/>'
 if(rich){
  const accent=dark?red:gold
  for(const off of [0,1])s+='<g transform="translate('+(off?w:0)+' '+y+') scale('+(off?-1:1)+' 1)"><path d="M14 2h14M14 '+(h-3)+'h14" stroke="'+accent+'" stroke-width="3"/><path d="M7 15v-4h4V7h5" fill="none" stroke="'+accent+'" stroke-width="1.6"/></g>'
 }
 return s
}
