'use strict';
const {UserError}=require('./errors');
// Canonical word timestamps are absolute sequence-relative seconds. Source In
// and timecode display offsets must not be applied again here.
function canonical(word) {
  const text=typeof word.text==='string'?word.text:word.word;
  if(typeof text!=='string'||!text.trim()||!Number.isFinite(word.start)||!Number.isFinite(word.end)||word.start<0||word.end<=word.start)
    throw new UserError('WORD_TIMING','Timestamp kata tidak valid. Caption tidak dibuat; tidak ada timing perkiraan.');
  return {text:text.trim(),start:word.start,end:word.end};
}
function cue(group,start,end) {
  const words=group.map(w=>canonical(w.original||w));
  return {text:words.map(w=>w.text).join(' ').replace(/\s+([,.!?;:])/g,'$1'),start,end,words};
}
// Pure timing model for regression and future renderer integration. This is
// NOT an enabled Premiere karaoke/highlight output. Intervals are [start,end).
function stateAt(cue,time,mode) {
  if(!['off','current','progressive-words','progressive-color'].includes(mode))throw new UserError('WORD_MODE','Mode timestamp tidak dikenal.');
  if(!Number.isFinite(time))throw new UserError('WORD_TIMING','Waktu evaluasi kata tidak valid.');
  const inCue=time>=cue.start&&time<cue.end;
  const active=[],spoken=[],visible=[];
  if(inCue)cue.words.forEach((w,index)=>{
    if(time>=w.start&&time<w.end)active.push(index);
    if(time>=w.start)spoken.push(index);
    if(mode!=='progressive-words'||time>=w.start)visible.push(index);
  });
  return {visible,active:mode==='current'?active:[],highlighted:mode==='progressive-color'?spoken:(mode==='current'?active:[])};
}
module.exports={canonical,cue,stateAt};
