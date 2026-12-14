'use strict';
const {UserError}=require('./errors');
function create(cep){return {call(method,payload){return new Promise((resolve,reject)=>{
  if(!cep||typeof cep.evalScript!=='function')return reject(new UserError('HOST','Buka panel ini melalui Premiere: Window > Extensions (Legacy) > AutoSub mr.h.'));
  if(!/^[a-zA-Z]+$/.test(method))return reject(new Error('Invalid bridge method'));
  const arg=JSON.stringify(JSON.stringify(payload||{})).replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
  // No arbitrary code injection; the host owns a fixed dispatch table. No request contains an API key.
  cep.evalScript('$._autoSubMRH11.dispatch('+JSON.stringify(method)+','+arg+')',raw=>{
    let value;try{value=JSON.parse(raw);}catch(e){return reject(new UserError('HOST_RESPONSE','Premiere tidak merespons dengan benar. Tutup/buka panel dan restart Premiere jika berulang.'));}
    if(!value.ok)return reject(new UserError(value.code||'HOST',value.error||'Operasi Premiere gagal.'));
    resolve(value);
  });
})}};}
module.exports={create};
