'use strict';
const fs=require('fs'),os=require('os'),path=require('path'),crypto=require('crypto');
const ROOT=path.join(os.tmpdir(),'AutoSub_mrh_v11');
const pending=new Set();
async function removeTree(dir){
  for(const ent of await fs.promises.readdir(dir,{withFileTypes:true})){
    const p=path.join(dir,ent.name);
    if(ent.isDirectory()&&!ent.isSymbolicLink())await removeTree(p);else await fs.promises.unlink(p);
  }
  await fs.promises.rmdir(dir);
}
async function cleanup(dir){
  if(path.dirname(dir)!==ROOT||!/^job_[a-f0-9]{24}$/.test(path.basename(dir)))throw new Error('Unsafe cleanup');
  try{const s=await fs.promises.lstat(dir);if(s.isSymbolicLink()||!s.isDirectory())return false;await removeTree(dir);pending.delete(dir);return true;}catch(e){if(e.code==='ENOENT'){pending.delete(dir);return true;}pending.add(dir);return false;}
}
async function create(){await fs.promises.mkdir(ROOT,{recursive:true});const dir=path.join(ROOT,'job_'+crypto.randomBytes(12).toString('hex'));await fs.promises.mkdir(dir);return dir;}
async function stale(){
  try{for(const name of await fs.promises.readdir(ROOT)){
    if(!/^job_[a-f0-9]{24}$/.test(name))continue;
    const p=path.join(ROOT,name),s=await fs.promises.lstat(p);
    if(s.isDirectory()&&!s.isSymbolicLink()&&Date.now()-s.mtimeMs>86400000)await cleanup(p);
  }}catch(e){/* Startup cleanup is best effort; a new job still validates write access. */}
}
async function retryFailed(){for(const dir of Array.from(pending))await cleanup(dir);}
module.exports={ROOT,create,cleanup,stale,retryFailed};
