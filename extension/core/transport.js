'use strict';
const https=require('https'),fs=require('fs'),crypto=require('crypto');
const {UserError,cancelled,checkCancel,httpError}=require('./errors');
function multipart(fields,size) {
  const boundary='AutoSub'+crypto.randomBytes(18).toString('hex');
  const parts=fields.map(([name,value])=>'--'+boundary+'\r\nContent-Disposition: form-data; name="'+name+'"\r\n\r\n'+value+'\r\n');
  parts.push('--'+boundary+'\r\nContent-Disposition: form-data; name="file"; filename="audio.wav"\r\nContent-Type: audio/wav\r\n\r\n');
  const head=Buffer.from(parts.join('')),tail=Buffer.from('\r\n--'+boundary+'--\r\n');
  return {boundary,head,tail,length:head.length+size+tail.length};
}
function request(opts,client) {
  client=client||https;
  return new Promise((resolve,reject)=>{
    try {checkCancel(opts.signal);}catch(e){reject(e);return;}
    let done=false,req,stream,timer;
    const finish=(err,value)=>{if(done)return;done=true;clearTimeout(timer);if(opts.signal)opts.signal.removeEventListener('abort',abort);if(stream)stream.destroy();if(err){if(req)req.destroy();reject(err);}else resolve(value);};
    const abort=()=>finish(cancelled());
    if(opts.signal)opts.signal.addEventListener('abort',abort);
    req=client.request({hostname:opts.hostname,port:443,path:opts.path,method:opts.file?'POST':'GET',headers:Object.assign({'Authorization':'Bearer '+opts.apiKey,'Accept':'application/json'},opts.multipart?{'Content-Type':'multipart/form-data; boundary='+opts.multipart.boundary,'Content-Length':opts.multipart.length}:{})},res=>{
      const buffers=[];let bytes=0;
      res.on('data',b=>{bytes+=b.length;if(bytes>8*1024*1024)finish(new UserError('INVALID_RESPONSE','Response provider terlalu besar/tidak valid.'));else buffers.push(b);});
      res.on('error',e=>finish(e));
      res.on('aborted',()=>finish(new UserError('NETWORK','Koneksi provider terputus saat menerima transkripsi.')));
      res.on('end',()=>{
        if(done)return;
        if(opts.onHeaders)opts.onHeaders(res.headers);
        const body=Buffer.concat(buffers).toString('utf8');
        if(res.statusCode<200||res.statusCode>=300)return finish(httpError(res.statusCode,res.headers,body));
        let data;try{data=JSON.parse(body);}catch(e){return finish(new UserError('INVALID_RESPONSE','Response API tidak valid (bukan JSON).'));}
        finish(null,{data,headers:res.headers});
      });
    });
    req.on('error',e=>finish(e));
    timer=setTimeout(()=>finish(new UserError('TIMEOUT','Provider timeout. Coba lagi dengan rentang lebih pendek.')),opts.timeout||180000);
    if(!opts.file) {req.end();return;}
    req.write(opts.multipart.head);
    stream=fs.createReadStream(opts.file);let sent=0;
    stream.on('data',b=>{sent+=b.length;if(opts.onProgress)opts.onProgress(sent/opts.size);});
    stream.on('error',e=>finish(e));
    stream.on('end',()=>{if(!done){req.end(opts.multipart.tail);if(opts.onUploaded)opts.onUploaded();}});
    stream.pipe(req,{end:false});
  });
}
module.exports={request,multipart};
