'use strict';
const {UserError}=require('./errors');
function build(cues,options) {
  const mode=(options&&options.karaoke)||'off';
  if(mode==='off')return cues; // Baseline native output, unchanged.
  if(mode!=='progressive-words')throw new UserError('KARAOKE_UNSUPPORTED','Progressive Color tidak didukung. Pilih Off atau Progressive Words (native).');
  const frame=options&&Number(options.frame);
  const step=Number.isFinite(frame)&&frame>0?frame:.001;
  const result=[];
  for(const cue of cues) {
    // Premiere cannot show two different states in one video frame. Coalesce
    // simultaneous/same-frame word starts, without altering canonical times.
    const events=[];let prefix='';
    for(const word of cue.words) {
      prefix=(prefix+' '+word.text).trim().replace(/\s+([,.!?;:])/g,'$1');
      if(word.start>=cue.end)continue;
      const bucket=Math.min(Math.round(word.start/step),Math.ceil(cue.end/step)-1);
      const at=Math.max(cue.start,bucket*step);
      if(at>=cue.end)continue;
      const last=events[events.length-1];
      if(last&&bucket<=last.bucket){last.text=prefix;continue;}
      events.push({bucket,start:at,text:prefix});
    }
    for(let i=0;i<events.length;i++) {
      const e=events[i],end=i+1<events.length?events[i+1].start:cue.end;
      if(Math.round(end*1000)<=Math.round(e.start*1000))continue;
      result.push({text:e.text,start:e.start,end,words:cue.words});
    }
  }
  if(cues.length&&!result.length)throw new UserError('NATIVE_TIMING','Durasi kata terlalu singkat untuk cue native yang valid. Pilih Karaoke Off atau ubah range.');
  return result;
}
module.exports={build};
