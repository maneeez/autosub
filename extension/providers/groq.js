'use strict';
const fs=require('fs'),transport=require('../core/transport');
const {UserError}=require('../core/errors');
const models=['whisper-large-v3-turbo','whisper-large-v3'];
function language(code) {
  if(code==='auto')return '';if(code==='id'||code==='en')return code;
  throw new UserError('LANGUAGE','Bahasa tidak didukung adapter Groq. Pilih Indonesian, English, atau Auto Detect.');
}
function normalize(data) {
  if(!data || typeof data.text!=='string')throw new UserError('INVALID_RESPONSE','Response Groq tidak memiliki teks transkripsi yang valid.');
  if(!Array.isArray(data.words)) {
    if(!data.text.trim())return {text:'',words:[]};
    throw new UserError('TIMESTAMPS','Groq tidak mengembalikan word timestamps. Tidak dibuat timestamp perkiraan; coba lagi atau ganti model.');
  }
  const words=[];
  for(const w of data.words) {
    if(!w || typeof w.word!=='string' || !Number.isFinite(w.start) || !Number.isFinite(w.end) || w.start<0 || w.end<w.start)throw new UserError('INVALID_RESPONSE','Word timestamps dari Groq tidak valid.');
    // Ignore high-confidence no-speech segments; never manufacture word timing.
    if(Array.isArray(data.segments)&&data.segments.some(s=>Number(s.no_speech_prob)>.85 && Number(s.avg_logprob)<-1 && w.start>=s.start && w.end<=s.end))continue;
    if(w.word.trim() && w.end>w.start)words.push({word:w.word.trim(),start:w.start,end:w.end});
  }
  if(data.text.trim() && !data.words.length)throw new UserError('TIMESTAMPS','Groq mengembalikan teks tanpa timestamp kata. Coba ulang.');
  // Some Whisper responses omit punctuation in `words`. Restore display tokens only
  // when normalized lexical tokens match one-to-one; timestamps are untouched.
  const tokens=data.text.trim().split(/\s+/);
  const lexical=s=>s.toLowerCase().replace(/[.,!?;:\u2026\u201c\u201d\u2018\u2019"'()]/g,'');
  if(tokens.length===data.words.length) {
    const aligned=tokens.every((t,i)=>lexical(t)===lexical(data.words[i].word));
    if(aligned) for(const w of words) {
      const index=data.words.findIndex(original=>original.start===w.start&&original.end===w.end&&original.word.trim()===w.word);
      if(index>=0)w.word=tokens[index];
    }
  }
  return {text:data.text,words:words.sort((a,b)=>a.start-b.start)};
}
function usage(headers) {
  const out={};
  // These names are documented. Do not infer audio seconds or quota from token headers.
  for(const [key,label] of [['x-ratelimit-limit-requests','requestLimit'],['x-ratelimit-remaining-requests','requestsRemaining']]) {
    if(headers[key]!==undefined && /^\d+$/.test(String(headers[key])))out[label]=Number(headers[key]);
  }
  if(headers['x-ratelimit-reset-requests'])out.requestReset=String(headers['x-ratelimit-reset-requests']).replace(/[^0-9dhms. ]/g,'').slice(0,50);
  return out;
}
function create(client) {
  const send=client||transport.request;
  return {id:'groq',label:'Groq',enabled:true,models,maxBytes:24*1024*1024,dashboard:'https://console.groq.com/dashboard/usage',keysURL:'https://console.groq.com/keys',
    async test(o) {
      if(!o.apiKey)throw new UserError('AUTH','Masukkan API key.');
      const r=await send({hostname:'api.groq.com',path:'/openai/v1/models',apiKey:o.apiKey,signal:o.signal,timeout:20000});
      if(!r.data || !Array.isArray(r.data.data))throw new UserError('INVALID_RESPONSE','Daftar model provider tidak valid.');
      if(!r.data.data.some(m=>m.id===o.model))throw new UserError('MODEL','Key diterima tetapi model pilihan tidak tersedia untuk akun ini.');
      return {usage:usage(r.headers)};
    },
    async transcribe(o) {
      if(!models.includes(o.model))throw new UserError('MODEL','Model Groq tidak didukung.');
      const lang=language(o.language),stat=await fs.promises.stat(o.file);
      if(stat.size>24*1024*1024)throw new UserError('TOO_LARGE','File audio melebihi batas aman upload 24 MiB. Kurangi rentang.');
      if(stat.size<=44)throw new UserError('NO_AUDIO','Audio kosong. Periksa track/clip dan rentang.');
      const fields=[['model',o.model],['response_format','verbose_json'],['timestamp_granularities[]','word'],['timestamp_granularities[]','segment'],['temperature','0']];
      if(lang)fields.push(['language',lang]);if(o.context)fields.push(['prompt',o.context]);
      const r=await send({hostname:'api.groq.com',path:'/openai/v1/audio/transcriptions',apiKey:o.apiKey,file:o.file,size:stat.size,multipart:transport.multipart(fields,stat.size),signal:o.signal,onProgress:o.onProgress,onUploaded:o.onUploaded,onHeaders:h=>o.onUsage&&o.onUsage(usage(h))});
      const normalized=normalize(r.data);normalized.usage=usage(r.headers);return normalized;
    }
  };
}
module.exports=create();module.exports.create=create;module.exports.normalize=normalize;module.exports.usage=usage;module.exports.language=language;
