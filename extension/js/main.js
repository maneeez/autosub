(function(){
'use strict';
const $=id=>document.getElementById(id);
if(typeof require!=='function' || !window.__adobe_cep__){$('status').textContent='Buka panel melalui Premiere > Window > Extensions (Legacy) > AutoSub mr.h v1.1.';$('generate').disabled=true;return;}
const path=require('path');
// CEP resolves relative require paths inconsistently. Always anchor modules to the HTML document.
const base=path.dirname(require('url').fileURLToPath(window.location.href));
const local=name=>require(path.join(base,name));
const providers=local('providers/index.js'),settings=local('core/settings.js'),caps=local('core/captions.js'),pipeline=local('core/pipeline.js'),temp=local('core/temp.js');
const {safeMessage,UserError}=local('core/errors.js');
const motion=local('core/motion-settings.js'),support=local('core/capabilities.js');
const bridge=local('core/bridge.js').create(window.__adobe_cep__);
let busy=false,controller=null,appPath='',wavPreset='',saving=Promise.resolve(),initializing=true;
const motionFields=Object.keys(motion.DEFAULTS);
const savedFields=['model','language','source','range','preset','maxWords','minDuration','maxDuration','gapTolerance','output'].concat(motionFields);
function motionState(changed){const values={};motionFields.forEach(k=>values[k]=$(k).value);return motion.normalize(values,changed);}
function writeMotion(values){motionFields.forEach(k=>$(k).value=values[k]);}
function applyCapabilities(){
  $('motionFields').disabled=true;
  motionFields.forEach(k=>{const blocked=k!=='karaoke';$(k).disabled=blocked||busy;if(blocked)$(k).title=support.capabilities.reason;});
  $('karaoke').querySelector('option[value="progressive-color"]').disabled=true;
  const disabled=$('output').querySelector('option[value="graphic"]');if(disabled)disabled.disabled=true;
  $('outputNote').textContent=$('karaoke').value==='progressive-words'?'Progressive Words aktif: teks bertambah mengikuti timestamp, melalui cue native bertahap.':'Output aktif: Native Captions. Karaoke Off; animasi dan highlight tidak diterapkan.';
}
function state(text,type,percent){$('status').textContent=text;$('stateDot').className='dot '+(type||'');$('progress').hidden=!busy;if(percent!==undefined)$('progress').value=percent;}
function lock(value){busy=value;document.querySelectorAll('form input, form select, form textarea, form button, .utility button').forEach(el=>{el.disabled=value;});$('cancel').hidden=!value;$('cancel').disabled=false;$('progress').hidden=!value;applyCapabilities();}
function config(){const o={};savedFields.forEach(k=>o[k]=$(k).value);Object.assign(o,motionState());o.wavPreset=wavPreset;return o;}
function segmentation(){return {preset:$('preset').value,maxWords:Number($('maxWords').value),minDuration:Number($('minDuration').value),maxDuration:Number($('maxDuration').value),gapTolerance:Number($('gapTolerance').value)};}
function showUsage(u){let text='Sisa kuota audio tidak tersedia dari API.';if(u && u.requestsRemaining!==undefined)text+='\nSisa request per hari (header terakhir): '+u.requestsRemaining+(u.requestLimit!==undefined?' / '+u.requestLimit:'')+'.';if(u&&u.requestReset)text+=' Reset: '+u.requestReset+'.';$('usage').textContent=text+'\nLihat dashboard untuk pemakaian audio aktual.';}
function showError(e){state(safeMessage(e)+(e.cleanupWarning?'\nSebagian file/sesi sementara belum terhapus. Klik Bersihkan sesi; file terkunci dicoba lagi; file tertinggal lebih dari 24 jam dibersihkan saat panel dibuka.':''),'error');}
async function refresh(){const r=await bridge.call('refresh');appPath=r.appPath;const previous=$('source').value;$('source').textContent='';let opt=document.createElement('option');opt.value='selected';opt.textContent='Selected Clip';$('source').appendChild(opt);r.tracks.forEach(t=>{const op=document.createElement('option');op.value=String(t.index);op.textContent='A'+(t.index+1)+(t.name?' · '+t.name:'');$('source').appendChild(op);});$('source').value=Array.from($('source').options).some(o=>o.value===previous)?previous:'selected';$('sequenceInfo').textContent=r.sequenceName+' · '+r.tracks.length+' audio tracks';return r;}
function openLink(kind){try{const p=providers.get($('provider').value),url=kind==='keys'?p.keysURL:p.dashboard;if(!/^https:\/\/console\.groq\.com\//.test(url))return;
  if(window.cep&&window.cep.util)window.cep.util.openURLInDefaultBrowser(url);
  else require('child_process').spawn(path.join(process.env.SystemRoot||'C:\\Windows','explorer.exe'),[url],{windowsHide:true}).on('error',()=>state('Buka '+url+' di browser.','warning'));
}catch(e){showError(e);}}
function queueKeySave(){
  const remember=$('rememberKey').checked,key=$('apiKey').value.trim();
  saving=saving.catch(()=>{}).then(()=>remember&&key?settings.saveKey('groq',key):settings.removeKey('groq'));
  saving.catch(showError);return saving;
}
$('toggleKey').addEventListener('click',()=>{const show=$('apiKey').type==='password';$('apiKey').type=show?'text':'password';$('toggleKey').textContent=show?'Hide':'Show';$('toggleKey').setAttribute('aria-label',show?'Sembunyikan API key':'Tampilkan API key');});
$('getKey').addEventListener('click',()=>openLink('keys'));$('dashboard').addEventListener('click',()=>openLink('dashboard'));
$('rememberKey').addEventListener('change',queueKeySave);$('apiKey').addEventListener('change',()=>{if($('rememberKey').checked)queueKeySave();});
$('refresh').addEventListener('click',async()=>{if(busy)return;try{await refresh();state('Timeline diperbarui.');}catch(e){showError(e);}});
$('preset').addEventListener('change',()=>{const p=caps.PRESETS[$('preset').value];if(!p)return;for(const k of ['maxWords','minDuration','maxDuration','gapTolerance'])$(k).value=p[k];const m=motion.normalize(Object.assign({},motion.DEFAULTS,p));if($('preset').value==='Karaoke')m.karaoke='progressive-words';writeMotion(m);applyCapabilities();});
$('wordHighlight').addEventListener('change',()=>writeMotion(motionState('wordHighlight')));
$('karaoke').addEventListener('change',()=>{writeMotion(motionState('karaoke'));applyCapabilities();});
$('output').addEventListener('change',()=>{try{support.assertOutput($('output').value);}catch(e){$('output').value='native';showError(e);}applyCapabilities();});
$('cancel').addEventListener('click',()=>{if(controller){controller.abort();$('cancel').disabled=true;state('Membatalkan setelah operasi Premiere selesai...','busy');}});
$('test').addEventListener('click',async()=>{if(busy||initializing)return;lock(true);controller=new AbortController();try{state('Mengecek koneksi...','busy',10);if($('rememberKey').checked)queueKeySave();await saving;const p=providers.get($('provider').value);const r=await p.test({apiKey:$('apiKey').value.trim(),model:$('model').value,signal:controller.signal});showUsage(r.usage);state('Key diterima; model tersedia. Test ini tidak mengunggah audio atau membuat caption.');}catch(e){showError(e);}finally{controller=null;lock(false);}});
$('form').addEventListener('submit',async event=>{event.preventDefault();if(busy||initializing)return;let apiKey=$('apiKey').value.trim();if(!apiKey){state('Masukkan API key terlebih dahulu.','error');return;}
  lock(true);controller=new AbortController();
  const requestedSource=$('source').value;
  try{support.assertOutput($('output').value);if($('rememberKey').checked)queueKeySave();await saving;caps.validate(segmentation());await settings.save(config());await refresh();if($('source').value!==requestedSource)throw new UserError('NO_AUDIO','Audio track pilihan berubah/tidak tersedia. Pilih ulang Audio Source.');
    const result=await pipeline.run({bridge,appPath,wavPreset,output:$('output').value,motion:motion.effective($('output').value,motionState()),provider:providers.get($('provider').value),apiKey,model:$('model').value,language:$('language').value,context:$('context').value.trim(),source:$('source').value,range:$('range').value,settings:segmentation(),signal:controller.signal,onStatus:(msg,p)=>state(msg,'busy',p),onUsage:showUsage,onCommit:()=>{$('cancel').disabled=true;}});
    state('Done · '+result.count+' caption dibuat di track native baru.'+(result.cleanupWarning?'\nCleanup belum lengkap. Klik Bersihkan sesi di Audio Setup.':''),result.cleanupWarning?'warning':'',100);
  }catch(e){showError(e);}finally{apiKey='';controller=null;lock(false);}
});
$('choosePreset').addEventListener('click',async()=>{if(busy)return;try{const r=await bridge.call('choosePreset');if(r.path){const checked=await bridge.call('validatePresets',{paths:[r.path]});wavPreset=checked.path;$('presetPath').textContent=wavPreset;await settings.save(config());state('Preset WAV dipilih.');}}catch(e){showError(e);}});
$('autoPreset').addEventListener('click',async()=>{wavPreset='';$('presetPath').textContent='Otomatis';try{await settings.save(config());state('Pencarian preset WAV otomatis diaktifkan.');}catch(e){showError(e);}});
$('cleanup').addEventListener('click',async()=>{if(busy)return;try{await temp.retryFailed();await temp.stale();const r=await bridge.call('cleanupSessions');state(r.cleaned?'Sesi sementara dibersihkan. File lama yang tidak terkunci sudah diperiksa.':'Sebagian salinan sequence belum dapat dihapus. Periksa sequence AutoSub_TMP_ di Project panel.',r.cleaned?'':'warning');}catch(e){showError(e);}});
window.addEventListener('beforeunload',()=>{if(controller)controller.abort();});
(async()=>{lock(true);try{const o=await settings.load();savedFields.forEach(k=>{if(o[k]!==undefined&&k!=='source'&&k!=='output')$(k).value=String(o[k]);});$('output').value='native';const restoredMotion=motionState();if(restoredMotion.karaoke==='progressive-color')restoredMotion.karaoke='off';writeMotion(restoredMotion);applyCapabilities();wavPreset=typeof o.wavPreset==='string'?o.wavPreset:'';$('presetPath').textContent=wavPreset||'Otomatis';await temp.stale();
  try{const key=await settings.loadKey('groq');if(key){$('apiKey').value=key;$('rememberKey').checked=true;}}catch(e){showError(e);}
  try{await refresh();if(o.source && Array.from($('source').options).some(x=>x.value===o.source))$('source').value=o.source;}catch(e){showError(e);}
}finally{initializing=false;lock(false);}})().catch(showError);
})();
