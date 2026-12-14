'use strict';
const {UserError}=require('./errors');
// Conservative capability decision for the supported 26.3 public API surface.
// A generic keyframe API is not a text-layer factory or a per-word text-range API.
const reason='Not supported by current Premiere API';
const capabilities=Object.freeze({nativeCaptions:true,graphicText:false,animation:false,wordHighlight:false,nativeProgressiveWords:true,progressiveColor:false,textStyle:false,reason});
function assertOutput(output) {
  if(output===undefined || output==='native')return;
  if(output==='graphic')throw new UserError('GRAPHICS_UNSUPPORTED','Graphic Text tanpa MOGRT belum didukung oleh jalur API Premiere 26.3 yang terverifikasi. Pilih Native Captions. Belum ada upload atau perubahan timeline.');
  throw new UserError('OUTPUT','Output tidak dikenal. Pilih Native Captions.');
}
function assertEffective(options) {
  options=options||{};assertOutput(options.output);
  const m=options.motion||{};
  if((m.animation&&m.animation!=='none')||(m.wordHighlight&&m.wordHighlight!=='off')||(m.karaoke&&!['off','progressive-words'].includes(m.karaoke)))
    throw new UserError('MOTION_UNSUPPORTED','Animasi, Word Highlight, dan Progressive Color tidak tersedia untuk output native saat ini. Karaoke native hanya mendukung Progressive Words.');
}
module.exports={capabilities,assertOutput,assertEffective};
