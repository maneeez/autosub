'use strict';
const fs=require('fs'),path=require('path');
// Search installed Adobe presets, never download or synthesize an undocumented .epr.
async function candidates(appPath,custom){
  const found=custom?[custom]:[],seen=new Set(),dirs=[];
  for(const base of [appPath,path.dirname(appPath||''),path.join(process.env.ProgramFiles||'C:\\Program Files','Adobe','Adobe Premiere Pro 2026')]){
    if(base){dirs.push(path.join(base,'MediaIO','systempresets'));dirs.push(path.join(base,'Settings','Encoder Presets'));}
  }
  async function walk(dir,depth){
    if(depth>5||seen.has(dir)||found.length>200)return;seen.add(dir);
    let entries;try{entries=await fs.promises.readdir(dir,{withFileTypes:true});}catch(e){return;}
    for(const ent of entries){
      const p=path.join(dir,ent.name);if(ent.isSymbolicLink())continue;
      if(ent.isDirectory())await walk(p,depth+1);
      else if(/\.epr$/i.test(ent.name)&&(/57415645|wave|wav|pcm|audio|音频|オーディオ/i.test(p)))found.push(p);
    }
  }
  for(const d of dirs)await walk(d,0);
  const ordered=Array.from(new Set(found));
  if(custom)return [custom].concat(ordered.filter(p=>p!==custom).sort(rank));
  return ordered.sort(rank);
}
function rank(a,b){const score=p=>(/57415645|wave|wav/i.test(p)?20:0)+(/16000|16\s*k|16khz/i.test(p)?8:0)+(/mono/i.test(p)?4:0)+(/48000|48\s*k/i.test(p)?2:0)+(/16.bit/i.test(p)?1:0);return score(b)-score(a);}
module.exports={candidates};
