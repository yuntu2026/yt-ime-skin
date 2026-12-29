'use strict'
// Decorations and label offsets use the same slot table. Values are fractions of the key, not pixels.
function position(slot,rich){
 const [id,index]=slot.replace(/^res_/,'').split('_'), n=+index
 if(id==='26gnbg'){
  const special={
   4:[1,70,-.195,.06,.247,0],
   5:[2,65,.211,.06,-.244,0],
   8:[3,62,-.22,.132,.225,0],
   9:[8,60,.208,.211,-.06,-.204]
  }
  return special[n]
 }
 if(id==='9gnbg'){
  return ({1:[2,74,.179,.064,-.235,-.055],2:[8,116,0,.217,0,-.185],
   3:[6,65,-.17,.176,.095,-.171],5:[1,74,.289,.075,-.14,0],
   6:rich?[7,49,0,.19,0,-.15]:null})[n]
 }
 if(id==='9bg'){
  return ({1:[0,97,-.257,.062,.209,.04],3:rich?[3,80,.287,.112,-.17,0]:null,
   5:[7,66,-.298,.131,.132,0],7:rich?[1,54,-.346,.227,.094,-.008]:null,
   9:rich?[6,58,.331,.16,-.119,-.004]:null})[n]
 }
 if(id==='26bg'){
  const face=({5:0,16:5,24:6,...(rich?{1:3,9:1,12:4,19:8,21:7,26:2}:{})})[n]
  if(face!==undefined)return [face,rich?51:48,.089,.215,-.139,-.151]
 }
}
module.exports={position}
