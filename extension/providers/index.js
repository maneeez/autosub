'use strict';
const {UserError}=require('../core/errors');
const entries=[require('./groq'),require('./deepgram'),require('./openai'),require('./google')];
function get(id){const p=entries.find(x=>x.id===id);if(!p||!p.enabled)throw new UserError('PROVIDER','Provider belum tersedia pada V1. Pilih Groq.');return p;}
module.exports={entries,get};
