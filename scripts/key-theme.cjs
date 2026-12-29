'use strict'
const {mix}=require('./art.cjs')
// Palette, silhouette and light direction are shared by symbols, keycaps and feedback.
module.exports=function style(t,rich){
 const {id,ink,red,paper,gold,mark,dark}=t
 const [r,baseWeight,depth]=[[14,4,6],[30,2,8],[8,2,4],[0,4,8],[18,2,5],[0,2,5],[10,1,2],[16,2,4]][id]
 const weight=t.art==='原画'&&id===4?1.25:baseWeight
 const pixel=t.pixel,tech=id===5,glass=t.material==='玻璃',flat=t.material==='磨砂'
 const deep=dark?mix(paper,gold,.16):mix(ink,red,.26)
 const light=dark?ink:mix('#ffffff',paper,.3)
 const line=dark?gold:mix(ink,red,.52)
 function cap(w,h,active,fn=false,hint=false){
  const d=Math.min(active?2:depth,h*.1),y=2+(active?depth-2:0)
  const bottom=h-d-1
  const base=fn?deep:paper,edge=fn?gold:line
  const face=active?mix(base,fn?red:gold,dark?.17:fn?.22:.32):base
  const shape=(x,top,b,style)=>{
   const right=w-x,q=Math.min(10,(w-2*x)/4,(b-top)/4)
   if(pixel||tech){
    const cut=pixel?'v'+q+'h-'+q:'l-'+q+' '+q
    return '<path d="M'+(x+q)+' '+top+cut+'V'+(b-q)+(pixel?'h'+q+'v'+q:'l'+q+' '+q)+'H'+(right-q)+(pixel?'v-'+q+'h'+q:'l'+q+' -'+q)+'V'+(top+q)+(pixel?'h-'+q+'v-'+q:'l-'+q+' -'+q)+'Z" '+style+'/>'
   }
   return '<rect x="'+x+'" y="'+top+'" width="'+(w-2*x)+'" height="'+(b-top)+'" rx="'+Math.max(1,r-x+2)+'" '+style+'/>'
  }
  const shine=glass?.29:t.material==='奶油'?.23:tech?.09:.04
  const a=mix(face,'#ffffff',flat?0:shine)
  const b=mix(face,fn?ink:red,flat?0:glass?.14:pixel?.04:.08)
  let s='<defs><linearGradient id="tone" x2="0" y2="1"><stop stop-color="'+a+'"/><stop offset=".62" stop-color="'+face+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient></defs>'
  s+=shape(2,y+d,bottom+d-1,'fill="'+mix(deep,edge,.44)+'"')
  s+=shape(2,y,bottom,'fill="url(#tone)" stroke="'+(flat?mix(face,edge,.30):edge)+'" stroke-width="'+weight+'"')
  if(!pixel&&!flat&&(glass||rich||id===2))s+=shape(6,y+4,bottom-4,'fill="none" stroke="'+(glass?'#ffffff':gold)+'" opacity=".65" stroke-width="1.4"')
  if(!pixel&&(glass||id===1))s+='<path d="M14 '+(y+11)+'q4 -5 12 -5h'+(w*.32)+'" fill="none" stroke="white" stroke-width="4" stroke-linecap="round" opacity=".8"/>'
  if((pixel||tech)&&!t.simple)s+='<path d="M10 '+(y+7)+'h'+Math.min(13,w*.19)+'M'+(w-10)+' '+(bottom-7)+'h-'+Math.min(13,w*.18)+'" stroke="'+edge+'" stroke-width="'+weight+'"/>'
  if(hint||active)s+=mark(w-16,bottom-15,9,0,fn?light:red)
  return s
 }
 function scene(){
  const bg=dark?paper:mix(ink,red,glass?.64:.41)
  const tile=pixel?'<path d="M0 0H28V28H0ZM28 28H56V56H28Z" fill="'+gold+'"/>':
   tech?'<path d="M0 14H22L42 34H56M15 56V45L0 30"/>':
   id===2?'<path d="M28 0L56 28L28 56L0 28ZM28 8L48 28L28 48L8 28Z"/>':
   id===1?'<circle cx="28" cy="28" r="6" fill="'+gold+'"/>':
   glass?'<path d="M0 56L56 0M-4 30L30 -4M22 60L60 22"/>':'<path d="M0 56L56 0"/>'
  let s='<defs><linearGradient id="night" x2=".3" y2="1"><stop stop-color="'+bg+'"/><stop offset="1" stop-color="'+mix(bg,glass?paper:red,glass?.48:.55)+'"/></linearGradient><pattern id="tile" width="56" height="56" patternUnits="userSpaceOnUse"><g stroke="'+gold+'" stroke-width="1.4" fill="none">'+tile+'</g></pattern></defs><rect width="840" height="706" fill="url(#night)"/>'
  if(!flat&&!t.simple)s+='<rect width="840" height="706" fill="url(#tile)" opacity="'+(rich?.095:.05)+'"/>'
  s+='<rect x="10" y="6" width="820" height="108" rx="'+r*1.65+'" stroke="'+gold+'" stroke-width="2.5" fill="'+paper+'"/>'
  if(!flat&&!t.simple&&!t.rich)for(const [x,y,size] of [[140,49,21],[177,66,9],[207,39,14],...(rich?[[286,54,12],[252,70,6],[333,40,7]]:[])])s+=mark(x,y,size,pixel?0:x*.1,x===140?red:gold)
  return s
 }
 return {cap,scene,deep,light,weight:t.art==='原画'&&id===4?6.5:[10,9,7.5,12,8,7,7,9][id],join:pixel||tech?'miter':'round',end:pixel||tech?'square':'round',r}
}
