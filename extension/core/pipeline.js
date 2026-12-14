'use strict';
const fs=require('fs'),path=require('path');
const caps=require('./captions'),wav=require('./wav'),temp=require('./temp'),presets=require('./presets');
const {UserError,checkCancel}=require('./errors');
const {assertEffective}=require('./capabilities');
const nativeOutput=require('./native-output');
async function run(o,deps){
  deps=deps||{};const files=deps.temp||temp,convert=deps.wav||wav,resolvePresets=deps.presets||presets;
  const notify=o.onStatus||(()=>{}),bridge=o.bridge,signal=o.signal;
  let dir=null,job=null,created=false,problem=null,cleanupWarning=false,count=0;
  try{
    assertEffective({output:o.output,motion:o.motion});
    caps.validate(o.settings);checkCancel(signal);
    notify('Preparing audio...',0);
    const info=await bridge.call('inspect',{source:o.source,range:o.range});
    const paths=await resolvePresets.candidates(o.appPath,o.wavPreset);
    if(!paths.length)throw new UserError('PRESET','Preset WAV Premiere tidak ditemukan. Buka Audio Setup > Pilih preset WAV.');
    const preset=await bridge.call('validatePresets',{paths});
    checkCancel(signal);
    try{dir=await files.create();}catch(e){throw new UserError('TEMP','Temporary file gagal dibuat. Periksa izin folder Temp dan ruang disk.');}
    job=path.basename(dir).slice(4);
    await bridge.call('begin',{job,info});
    const chunks=caps.chunks(info.start,info.end),words=[];
    for(let n=0;n<chunks.length;n++){
      checkCancel(signal);const chunk=chunks[n];
      notify('Exporting audio... '+(n+1)+'/'+chunks.length,Math.round(n/chunks.length*80));
      const source=path.join(dir,'render_'+n+'.wav'),file=path.join(dir,'audio_'+n+'.wav');
      const rendered=await bridge.call('render',{job,start:chunk.start,end:chunk.end,file:source,preset:preset.path});
      checkCancel(signal);
      const audio=await convert.normalize(source,file,rendered.end-rendered.start,signal);
      await fs.promises.unlink(source);
      if(!audio.silent){
        notify('Uploading... '+(n+1)+'/'+chunks.length,Math.round((n+.15)/chunks.length*80));
        const r=await o.provider.transcribe({file,apiKey:o.apiKey,model:o.model,language:o.language,context:o.context,signal,
          onProgress:f=>notify('Uploading... '+Math.round(f*100)+'% · '+(n+1)+'/'+chunks.length,Math.round((n+.15+.35*f)/chunks.length*80)),
          onUploaded:()=>notify('Transcribing... '+(n+1)+'/'+chunks.length,Math.round((n+.6)/chunks.length*80)),onUsage:o.onUsage});
        if(!r||!Array.isArray(r.words))throw new UserError('INVALID_RESPONSE','Provider tidak mengembalikan format timestamp yang valid.');
        if(r.words.some(w=>w.end>audio.duration+.5))throw new UserError('INVALID_RESPONSE','Timestamp provider melebihi durasi audio. Caption tidak dibuat agar tidak bergeser.');
        caps.appendChunk(words,r.words,Object.assign({},chunk,{start:rendered.start}));
      }
      await fs.promises.unlink(file);
    }
    checkCancel(signal);
    notify('Processing words...',85);
    // Yield before segmentation so the last network callback can paint status.
    await new Promise(resolve=>setImmediate(resolve));checkCancel(signal);
    const groups=caps.segment(words,o.settings,{start:info.start,end:info.end});
    const cues=nativeOutput.build(groups,{karaoke:o.motion&&o.motion.karaoke,frame:info.frame});
    if(!cues.length)throw new UserError('NO_SPEECH','Tidak ditemukan ucapan. Periksa track, clip disabled, mute/solo, dan rentang yang dipilih.');
    const file=path.join(dir,'AutoSub_'+job+'.srt');await fs.promises.writeFile(file,caps.srt(cues),'utf8');
    checkCancel(signal);notify('Creating captions...',90);
    // Once import starts, finish it; cancellation cannot safely roll back a native caption track.
    if(o.onCommit)o.onCommit();await bridge.call('finish',{job,file});created=true;count=cues.length;
  }catch(e){problem=e;}
  finally{
    notify('Cleaning temporary files...',97);
    if(job){try{const r=await bridge.call('cleanup',{job});if(!r.cleaned)cleanupWarning=true;}catch(e){cleanupWarning=true;}}
    if(dir && !(await files.cleanup(dir)))cleanupWarning=true;
  }
  if(problem){problem.cleanupWarning=cleanupWarning;throw problem;}
  return {created,count,cleanupWarning};
}
module.exports={run};
