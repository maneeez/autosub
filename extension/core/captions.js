'use strict';
const {UserError}=require('./errors');
const {PRESETS}=require('./caption-presets');
const timing=require('./word-timing');
const dangling=new Set('ke di dari yang dan atau dengan untuk pada dalam karena agar supaya sebagai the a an to of for in on at and or with from'.split(' '));
const terminal=s=>/[.!?…]["'”’)]*$/.test(s);
const clause=s=>/[,;:]["'”’)]*$/.test(s);
const plain=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
function validate(o) {
  if(!Number.isInteger(o.maxWords)||o.maxWords<1||o.maxWords>12) throw new UserError('SETTINGS','Max Words harus 1–12.');
  if(!Number.isFinite(o.minDuration)||o.minDuration<.1||o.minDuration>10||!Number.isFinite(o.maxDuration)||o.maxDuration<o.minDuration||o.maxDuration>15) throw new UserError('SETTINGS','Durasi minimal 0,1–10 detik; maksimal harus ≥ minimal dan ≤ 15 detik.');
  if(!Number.isFinite(o.gapTolerance)||o.gapTolerance<0||o.gapTolerance>3) throw new UserError('SETTINGS','Gap tolerance harus 0–3 detik.');
}
function segment(words,o,range) {
  validate(o);
  const start=range.start, end=range.end;
  if(!Number.isFinite(start)||!Number.isFinite(end)||start<0||end<=start)throw new UserError('RANGE','Rentang caption tidak valid.');
  const ws=words.filter(w=>w.end>start && w.start<end).map(w=>{
    const original=timing.canonical(w);
    return {word:original.text,start:Math.max(start,original.start),end:Math.min(end,original.end),original};
  }).sort((a,b)=>a.start-b.start);
  const cues=[]; let i=0;
  while(i<ws.length) {
    let stop=i+1;
    while(stop<ws.length && stop-i<o.maxWords) {
      const prev=ws[stop-1], next=ws[stop];
      if(terminal(prev.word) || next.start-prev.end>o.gapTolerance || next.end-ws[i].start>o.maxDuration) break;
      if(o.preset==='Natural' && clause(prev.word) && prev.end-ws[i].start>=o.minDuration) break;
      stop++;
    }
    // Prefer a clause boundary near the end; avoid dangling prepositions/conjunctions.
    if(stop<ws.length && !terminal(ws[stop-1].word)) {
      for(let k=stop-1;k>i+Math.max(0,Math.floor((stop-i)/2)-1);k--) {
        if(clause(ws[k-1].word)) {stop=k;break;}
      }
      while(stop>i+1 && dangling.has(plain(ws[stop-1].word))) stop--;
    }
    // Rebalance a short one-word tail inside a phrase, never across punctuation
    // or silence. Keep max words/duration hard and do not rewrite any word.
    if(stop-i>=3 && stop<ws.length) {
      const tail=ws[stop],prev=ws[stop-1],after=ws[stop+1];
      const singleTail=!after||terminal(tail.word)||after.start-tail.end>o.gapTolerance;
      if(singleTail && tail.end-tail.start<o.minDuration && tail.start-prev.end<=o.gapTolerance && !terminal(prev.word) && !clause(prev.word) && tail.end-prev.start<=o.maxDuration) {
        let candidate=stop-1;
        while(candidate>i+2 && dangling.has(plain(ws[candidate-1].word)))candidate--;
        if(candidate-i>=2 && stop+1-candidate<=o.maxWords && !dangling.has(plain(ws[candidate-1].word)) && tail.end-ws[candidate].start<=o.maxDuration)stop=candidate;
      }
    }
    const group=ws.slice(i,stop), s=group[0].start;
    let e=Math.min(end,Math.max(s+.001,group[group.length-1].end));
    // Min duration is a target, never cross the next cue or a long silence.
    const next=ws[stop]; const ceiling=Math.min(end,s+o.maxDuration,next?next.start:end);
    if(!next || next.start-e<=o.gapTolerance) e=Math.min(ceiling,Math.max(e,s+o.minDuration));
    else e=Math.min(ceiling,e+.08);
    e=Math.min(e,s+o.maxDuration);
    if(e>s) cues.push(timing.cue(group,s,e));
    i=stop;
  }
  for(let j=0;j<cues.length-1;j++) cues[j].end=Math.min(cues[j].end,cues[j+1].start);
  return cues.filter(c=>c.end-c.start>=.001);
}
function time(sec) {
  let ms=Math.max(0,Math.round(sec*1000)); const h=Math.floor(ms/3600000);ms%=3600000;const m=Math.floor(ms/60000);ms%=60000;const s=Math.floor(ms/1000);ms%=1000;
  const p=(v,n)=>String(v).padStart(n,'0');return p(h,2)+':'+p(m,2)+':'+p(s,2)+','+p(ms,3);
}
function srt(cues) {
  return '\ufeff'+cues.filter(c=>Math.round(c.end*1000)>Math.round(c.start*1000)).map((c,i)=>(i+1)+'\r\n'+time(c.start)+' --> '+time(c.end)+'\r\n'+c.text.replace(/[<>\r\n]/g,' ')+'\r\n').join('\r\n');
}
function chunks(start,end,size,overlap) {
  const result=[];size=size||240;overlap=overlap===undefined?1:overlap;
  for(let cursor=start;cursor<end-.0001;cursor+=size) result.push({coreStart:cursor,coreEnd:Math.min(end,cursor+size),start:Math.max(start,cursor-overlap),end:Math.min(end,cursor+size+overlap)});
  return result;
}
function appendChunk(out,words,c) {
  for(const w of words) {
    const mapped={word:w.word,start:w.start+c.start,end:w.end+c.start};
    const mid=(mapped.start+mapped.end)/2;
    if(mid<c.coreStart || mid>=c.coreEnd) continue;
    const prior=out[out.length-1];
    if(prior && plain(prior.word)===plain(mapped.word) && Math.abs(prior.start-mapped.start)<.3 && mapped.start<prior.end) continue;
    out.push(mapped);
  }
}
module.exports={PRESETS,validate,segment,srt,time,chunks,appendChunk};
