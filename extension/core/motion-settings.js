'use strict';
// Settings only. No unimplemented graphics/animation renderers are called.
const {UserError}=require('./errors');
const DEFAULTS=Object.freeze({animation:'pop',animationFrames:4,wordHighlight:'off',normalColor:'#ffffff',highlightColor:'#ffff00',highlightScale:115,karaoke:'off'});
const ANIMATIONS=['none','fade','pop','punch','slide-up','slide-down'];
const HIGHLIGHTS=['off','color','scale','color-scale'];
const KARAOKE=['off','progressive-words','progressive-color'];
function normalize(input,changed) {
  const s=Object.assign({},DEFAULTS,input||{});
  if(!ANIMATIONS.includes(s.animation))s.animation=DEFAULTS.animation;
  if(!HIGHLIGHTS.includes(s.wordHighlight))s.wordHighlight='off';
  if(!KARAOKE.includes(s.karaoke))s.karaoke='off';
  s.animationFrames=Number(s.animationFrames);if(!Number.isInteger(s.animationFrames)||s.animationFrames<2||s.animationFrames>20)s.animationFrames=4;
  s.highlightScale=Number(s.highlightScale);if(!Number.isFinite(s.highlightScale)||s.highlightScale<100||s.highlightScale>200)s.highlightScale=115;
  for(const key of ['normalColor','highlightColor'])if(!/^#[0-9a-f]{6}$/i.test(s[key]))s[key]=DEFAULTS[key];
  // A direct change wins; when restoring stale/conflicting settings choose highlight.
  if(changed==='karaoke' && s.karaoke!=='off')s.wordHighlight='off';
  else if(s.wordHighlight!=='off')s.karaoke='off';
  return s;
}
function effective(output,settings) {
  if(output!=='native')throw new UserError('GRAPHICS_UNSUPPORTED','Graphic Text belum tersedia. Gunakan Native Captions.');
  const selected=(settings&&settings.karaoke)||'off';
  if(!['off','progressive-words'].includes(selected))throw new UserError('KARAOKE_UNSUPPORTED','Progressive Color belum tersedia. Pilih Off atau Progressive Words (native).');
  return {animation:'none',wordHighlight:'off',karaoke:selected};
}
module.exports={DEFAULTS,ANIMATIONS,HIGHLIGHTS,KARAOKE,normalize,effective};
