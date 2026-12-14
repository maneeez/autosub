'use strict';
const fs=require('fs');
const {UserError,checkCancel}=require('./errors');
const fail=()=>new UserError('WAV','Preset tidak menghasilkan WAV PCM/float yang didukung. Pilih Waveform Audio, PCM 16-bit (mono 16 kHz dianjurkan).');
async function read(handle,n,pos){const b=Buffer.alloc(n);const r=await handle.read(b,0,n,pos);return b.slice(0,r.bytesRead);}
async function inspect(handle){
  const stat=await handle.stat(),h=await read(handle,12,0);
  if(h.length<12||h.toString('ascii',0,4)!=='RIFF'||h.toString('ascii',8,12)!=='WAVE')throw fail();
  let pos=12,fmt=null,data=null;
  while(pos+8<=stat.size){
    const ch=await read(handle,8,pos),tag=ch.toString('ascii',0,4),n=ch.readUInt32LE(4);pos+=8;
    if(pos+n>stat.size)throw fail();
    if(tag==='fmt '){
      const b=await read(handle,Math.min(n,64),pos);if(b.length<16)throw fail();
      let code=b.readUInt16LE(0);if(code===65534){if(b.length<40)throw fail();code=b.readUInt16LE(24);}
      fmt={code,channels:b.readUInt16LE(2),rate:b.readUInt32LE(4),align:b.readUInt16LE(12),bits:b.readUInt16LE(14)};
    }
    if(tag==='data')data={offset:pos,size:n};
    pos+=n+(n%2);if(fmt&&data)break;
  }
  if(!fmt||!data||![1,3].includes(fmt.code)||fmt.channels<1||fmt.channels>32||fmt.rate<8000||fmt.rate>192000||![8,16,24,32].includes(fmt.bits)||fmt.align!==fmt.channels*fmt.bits/8||(fmt.code===3&&fmt.bits!==32)||data.size%fmt.align!==0)throw fail();
  return Object.assign(fmt,data,{frames:data.size/fmt.align,duration:data.size/fmt.align/fmt.rate});
}
function header(frames){const b=Buffer.alloc(44);b.write('RIFF');b.writeUInt32LE(36+frames*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(16000,24);b.writeUInt32LE(32000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(frames*2,40);return b;}
function sample(buf,pos,fmt){
  if(fmt.code===3)return buf.readFloatLE(pos);
  if(fmt.bits===8)return (buf[pos]-128)/128;
  if(fmt.bits===16)return buf.readInt16LE(pos)/32768;
  if(fmt.bits===24)return buf.readIntLE(pos,3)/8388608;
  return buf.readInt32LE(pos)/2147483648;
}
async function normalize(input,output,expectedDuration,signal){
  const src=await fs.promises.open(input,'r');let dst;
  try {
    const fmt=await inspect(src);
    if(!fmt.frames)throw new UserError('NO_AUDIO','Tidak ada audio pada rentang ini.');
    if(Math.abs(fmt.duration-expectedDuration)>.2)throw new UserError('AUDIO_RANGE','Durasi render tidak sesuai rentang timeline. Caption dihentikan untuk mencegah timing meleset.');
    if(fmt.duration>260)throw new UserError('TOO_LARGE','Render melebihi ukuran chunk yang diizinkan.');
    const total=Math.round(fmt.duration*16000),ratio=fmt.rate/16000;
    dst=await fs.promises.open(output,'wx');await dst.write(header(total));
    const half=16,phases=128,kernels=[];
    const cutoff=Math.min(1,16000/fmt.rate)*.90;
    for(let p=0;p<phases;p++){
      const k=[];let sum=0;
      for(let t=-half+1;t<=half;t++){
        const x=t-p/phases, sx=Math.PI*x*cutoff;
        const v=(Math.abs(sx)<1e-8?1:Math.sin(sx)/sx)*cutoff*(.5+.5*Math.cos(Math.PI*x/half));k.push(v);sum+=v;
      }
      kernels.push(k.map(v=>v/sum));
    }
    let peak=0;
    for(let base=0;base<total;base+=8192){
      checkCancel(signal);
      const count=Math.min(8192,total-base),lo=Math.max(0,Math.floor(base*ratio)-half),hi=Math.min(fmt.frames,Math.ceil((base+count)*ratio)+half+1);
      const raw=await read(src,(hi-lo)*fmt.align,fmt.offset+lo*fmt.align);
      if(raw.length!==(hi-lo)*fmt.align)throw fail();
      const mono=new Float32Array(hi-lo);
      for(let f=0;f<mono.length;f++){
        let v=0;for(let c=0;c<fmt.channels;c++)v+=sample(raw,f*fmt.align+c*fmt.bits/8,fmt);
        mono[f]=Number.isFinite(v)?v/fmt.channels:0;
      }
      const out=Buffer.alloc(count*2);
      for(let i=0;i<count;i++){
        const at=(base+i)*ratio,idx=Math.floor(at),kernel=kernels[Math.min(phases-1,Math.floor((at-idx)*phases))];let value=0;
        if(fmt.rate===16000)value=mono[idx-lo];
        else for(let t=-half+1;t<=half;t++)value+=mono[Math.max(0,Math.min(mono.length-1,idx+t-lo))]*kernel[t+half-1];
        peak=Math.max(peak,Math.abs(value));out.writeInt16LE(Math.round(Math.max(-1,Math.min(1,value))*32767),i*2);
      }
      await dst.write(out);await new Promise(resolve=>setImmediate(resolve));
    }
    return {duration:total/16000,silent:peak<.000015,bytes:44+total*2};
  }finally{await src.close();if(dst)await dst.close();}
}
module.exports={inspect,header,normalize};
