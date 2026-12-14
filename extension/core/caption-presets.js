'use strict';
function preset(segmentation,motion){return Object.freeze(Object.assign({},segmentation,motion));}
const PRESETS=Object.freeze({
  Clean:preset({maxWords:4,minDuration:.65,maxDuration:3.2,gapTolerance:.45},{animation:'fade',animationFrames:4,wordHighlight:'off',karaoke:'off'}),
  TikTok:preset({maxWords:3,minDuration:.55,maxDuration:2.4,gapTolerance:.35},{animation:'pop',animationFrames:4,wordHighlight:'color',highlightColor:'#ffff00',karaoke:'off'}),
  Reels:preset({maxWords:3,minDuration:.65,maxDuration:2.8,gapTolerance:.4},{animation:'punch',animationFrames:3,wordHighlight:'color-scale',highlightScale:115,karaoke:'off'}),
  YouTube:preset({maxWords:4,minDuration:1,maxDuration:5,gapTolerance:.65},{animation:'fade',animationFrames:4,wordHighlight:'off',karaoke:'off'}),
  Karaoke:preset({maxWords:4,minDuration:.8,maxDuration:4.5,gapTolerance:.5},{animation:'none',animationFrames:4,wordHighlight:'off',karaoke:'progressive-color'}),
  // Keep the user's existing Natural option and stored v1.0 settings compatible.
  Natural:preset({maxWords:10,minDuration:.8,maxDuration:5.5,gapTolerance:.5},{animation:'none',animationFrames:4,wordHighlight:'off',karaoke:'off'})
});
module.exports={PRESETS};
