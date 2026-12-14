'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const C=require('../extension/core/captions'),G=require('../extension/providers/groq');
function words(text,offset=0){return text.split(' ').map((word,i)=>({word,start:offset+i*.3,end:offset+i*.3+.23}));}
function options(maxWords=4){return Object.assign({preset:'TikTok'},C.PRESETS.TikTok,{maxWords});}
test('Indonesian words: max 4, avoid dangling ke, preserve punctuation',()=>{
 const w=words('saya mau pergi ke pasar sekarang. Lalu pulang.');
 const cues=C.segment(w,options(),{start:0,end:6});
 assert.equal(cues[0].text,'saya mau pergi');assert.equal(cues[1].text,'ke pasar sekarang.');assert.ok(cues.every(c=>c.text.split(' ').length<=4));
});
test('English word fixture, max words 2',()=>{const cues=C.segment(words('We are going to school today. Hello again!'),options(2),{start:0,end:8});assert.ok(cues.every(c=>c.text.split(' ').length<=2));assert.equal(cues.map(c=>c.text).join(' '),'We are going to school today. Hello again!');});
test('Max words 1–12, no drops and no overlap for 300 words',()=>{for(let maxWords=1;maxWords<=12;maxWords++){const ws=words(Array(300).fill('kata').join(' '));const cs=C.segment(ws,options(maxWords),{start:0,end:100});assert.equal(cs.map(c=>c.text).join(' ').split(' ').length,300);cs.forEach((c,i)=>{assert.ok(c.text.split(' ').length<=maxWords);assert.ok(c.end>c.start);assert.ok(c.end-c.start<=2.400001);if(i)assert.ok(c.start>=cs[i-1].end);});}});
test('Silence and punctuation split before max words',()=>{const ws=[{word:'Halo.',start:0,end:.4},{word:'bro',start:.5,end:.8},{word:'lanjut',start:4,end:4.4}];const cs=C.segment(ws,options(),{start:0,end:6});assert.equal(cs.length,3);assert.ok(cs[1].end<1);});
test('Range clipping and nonzero sequence placement',()=>{const ws=words('satu dua tiga empat',12);const cs=C.segment(ws,options(),{start:12.1,end:12.8});assert.equal(cs[0].start,12.1);assert.ok(cs[0].end<=12.8);assert.match(C.srt(cs),/00:00:12,100/);});
test('Chunk timestamp maps to sequence once, not sourceIn twice',()=>{const out=[];C.appendChunk(out,[{word:'Halo',start:.25,end:.75}],{start:75,coreStart:75,coreEnd:80});assert.equal(out[0].start,75.25);assert.match(C.srt(C.segment(out,options(),{start:75,end:80})),/00:01:15,250/);});
test('Overlap owner and repeated words near boundaries',()=>{const out=[];const cs=C.chunks(20,510,240,1);assert.equal(cs.length,3);C.appendChunk(out,[{word:'halo',start:239.3,end:239.7}],cs[0]);C.appendChunk(out,[{word:'halo',start:.3,end:.7},{word:'lagi',start:1.2,end:1.6}],cs[1]);assert.deepEqual(out.map(w=>w.word),['halo','lagi']);});
test('Invalid settings and missing word times are rejected',()=>{assert.throws(()=>C.validate(options(13)));assert.throws(()=>G.normalize({text:'hello',segments:[{start:0,end:1,text:'hello'}]}),/timestamp|timestamps/);assert.throws(()=>G.normalize({text:'hello',words:[{word:'hello',start:-1,end:0}]}));});
test('Silence response is valid; high-confidence hallucination is filtered',()=>{assert.deepEqual(G.normalize({text:'',words:[]}).words,[]);assert.equal(G.normalize({text:'Thank you',words:[{word:'Thank',start:0,end:1}],segments:[{start:0,end:2,no_speech_prob:.95,avg_logprob:-2}]}).words.length,0);});
test('SRT escaping, timestamp carry and hour-long sequence time',()=>{assert.equal(C.time(59.9996),'00:01:00,000');assert.equal(C.time(3600),'01:00:00,000');assert.ok(!C.srt([{start:0,end:1,text:'<b>halo\nworld</b>'}]).includes('<b>'));});
module.exports={words,options};
