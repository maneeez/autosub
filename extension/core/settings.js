'use strict';
const fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process');
const {UserError}=require('./errors');
const root=path.join(process.env.APPDATA||os.homedir(),'AutoSub mr.h v1.1');
const keyFile=id=>{if(id!=='groq')throw new Error('Unsupported credential');return path.join(root,id+'.dpapi');};
function dpapi(mode,input){return new Promise((resolve,reject)=>{
  const exe=path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
  const p=cp.spawn(exe,['-NoLogo','-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',path.join(__dirname,'credentials.ps1'),'-Mode',mode],{windowsHide:true,stdio:['pipe','pipe','ignore']});
  let result='',done=false;
  const fail=()=>{if(done)return;done=true;clearTimeout(timer);reject(new UserError('KEYSTORE','Penyimpanan key Windows tidak tersedia. Nonaktifkan Remember API key untuk memakai key hanya selama panel terbuka.'));};
  const timer=setTimeout(()=>{p.kill();fail();},15000);
  p.on('error',fail);p.stdin.on('error',fail);p.stdout.on('data',b=>{result+=b.toString('utf8');if(result.length>32768){p.kill();fail();}});
  p.on('close',code=>{if(code!==0)return fail();if(done)return;done=true;clearTimeout(timer);resolve(result);});
  p.stdin.end(input);
});}
async function saveKey(id,key){const encrypted=await dpapi('protect',key);await fs.promises.mkdir(root,{recursive:true});await fs.promises.writeFile(keyFile(id),encrypted,{mode:0o600});}
async function loadKey(id){try{return await dpapi('unprotect',await fs.promises.readFile(keyFile(id),'utf8'));}catch(e){if(e.code==='ENOENT')return '';throw e;}}
async function removeKey(id){try{await fs.promises.unlink(keyFile(id));}catch(e){if(e.code!=='ENOENT')throw e;}}
async function load(){try{const o=JSON.parse(await fs.promises.readFile(path.join(root,'settings.json'),'utf8'));return o&&typeof o==='object'?o:{};}catch(e){return {};}}
async function save(o){await fs.promises.mkdir(root,{recursive:true});const safe={};for(const k of ['model','language','source','range','preset','maxWords','minDuration','maxDuration','gapTolerance','wavPreset','output','animation','animationFrames','wordHighlight','normalColor','highlightColor','highlightScale','karaoke'])if(o[k]!==undefined)safe[k]=o[k];await fs.promises.writeFile(path.join(root,'settings.json'),JSON.stringify(safe,null,2),'utf8');}
module.exports={root,saveKey,loadKey,removeKey,load,save};
