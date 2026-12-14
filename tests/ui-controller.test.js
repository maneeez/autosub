'use strict';
// Minimal DOM simulation exercises production controller wiring. This is not
// Chromium/CEP visual QA. No real provider, Premiere, DPAPI or Windows calls.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.join(__dirname,'../extension'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
class Element {
  constructor(tag,id){this.tagName=tag;this.id=id;this.value='';this.disabled=false;this.checked=false;this.hidden=false;this.type='';this.listeners={};this.children=[];this.options=[];this.text='';}
  addEventListener(event,handler){this.listeners[event]=handler;}
  async emit(event){if(this.listeners[event])await this.listeners[event]({preventDefault(){}});}
  setAttribute(name,value){this[name]=value;}
  appendChild(el){this.children.push(el);if(el.tagName==='option')this.options.push(el);}
  set textContent(text){this.text=text;if(text===''){this.children=[];this.options=[];}}
  get textContent(){return this.text;}
  querySelector(selector){const m=selector.match(/value="([^"]+)"/);return m?this.options.find(o=>o.value===m[1]):null;}
}
async function setup(){
 const elements={};for(const m of html.matchAll(/<(\w+)\b([^>]*\bid="([^"]+)"[^>]*)>/g)){const el=new Element(m[1],m[3]),attrs=m[2];el.value=(attrs.match(/\bvalue="([^"]*)"/)||[])[1]||'';el.type=(attrs.match(/\btype="([^"]*)"/)||[])[1]||'';el.disabled=/\bdisabled\b/.test(attrs);elements[el.id]=el;}
 for(const m of html.matchAll(/<select\b[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){
  const select=elements[m[1]];for(const op of m[2].matchAll(/<option([^>]*)>([^<]*)<\/option>/g)){const el=new Element('option');el.value=(op[1].match(/value="([^"]*)"/)||[])[1]||op[2];el.disabled=/disabled/.test(op[1]);select.appendChild(el);if(/selected/.test(op[1]))select.value=el.value;}
  if(!select.value)select.value=select.options[0].value;
 }
 const calls={host:0,pipeline:0,options:null};let resolvePipeline;
 const bridge={async call(name){calls.host++;if(name==='refresh')return {appPath:'C:/Adobe',sequenceName:'Test',tracks:[{index:0,name:'Dialogue'},{index:1,name:'A2'}]};throw new Error(name);}};
 const setting={async load(){return {};},async loadKey(){return '';},async save(){},async removeKey(){},async saveKey(){}};
 const pipeline={async run(options){calls.pipeline++;calls.options=options;await new Promise(resolve=>resolvePipeline=resolve);return {count:4,cleanupWarning:false};}};
 const localRequire=(name)=>{
  if(name===path.join(root,'core/settings.js'))return setting;
  if(name===path.join(root,'core/bridge.js'))return {create:()=>bridge};
  if(name===path.join(root,'core/pipeline.js'))return pipeline;
  if(name===path.join(root,'core/temp.js'))return {async stale(){},async retryFailed(){}};
  return require(name);
 };
 const ctx={document:{getElementById:id=>elements[id],createElement:tag=>new Element(tag),querySelectorAll:()=>Object.values(elements).filter(el=>['input','select','textarea','button'].includes(el.tagName))},window:{__adobe_cep__:{},location:{href:pathToFileURL(path.join(root,'index.html')).href},addEventListener(){}},require:localRequire,process,AbortController,setImmediate};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(root,'js/main.js'),'utf8'),ctx);await new Promise(setImmediate);
 return {el:elements,calls,finish:()=>resolvePipeline&&resolvePipeline()};
}
test('UI: animation/highlight stay disabled; native Progressive Words remains selectable',async()=>{const s=await setup();for(const id of ['animation','animationFrames','wordHighlight','normalColor','highlightColor','highlightScale'])assert.equal(s.el[id].disabled,true,id);assert.equal(s.el.karaoke.disabled,false);assert.equal(s.el.karaoke.querySelector('option[value="progressive-color"]').disabled,true);assert.equal(s.el.output.querySelector('option[value="graphic"]').disabled,true);assert.equal(s.el.provider.options.length,1);});
test('UI: Karaoke preset activates native words; manual max words remain editable; busy/idle restores gates',async()=>{const s=await setup();s.el.preset.value='Karaoke';await s.el.preset.emit('change');assert.equal(s.el.karaoke.value,'progressive-words');assert.equal(s.el.wordHighlight.value,'off');s.el.maxWords.value='6';assert.equal(s.el.maxWords.disabled,false);s.el.apiKey.value='fixture-only';const submitted=s.el.form.emit('submit');await new Promise(setImmediate);assert.equal(s.calls.pipeline,1);assert.equal(s.calls.options.settings.maxWords,6);assert.equal(s.calls.options.motion.karaoke,'progressive-words');assert.equal(s.calls.options.motion.animation,'none');assert.equal(s.el.karaoke.disabled,true);s.finish();await submitted;assert.equal(s.el.animation.disabled,true);assert.equal(s.el.wordHighlight.disabled,true);assert.equal(s.el.karaoke.disabled,false);assert.match(s.el.status.textContent,/Done/);});
test('UI: programmatic unsupported output is rejected before pipeline and extra host calls',async()=>{const s=await setup();s.el.apiKey.value='fixture-only';s.el.output.value='graphic';const before=s.calls.host;await s.el.form.emit('submit');assert.equal(s.calls.pipeline,0);assert.equal(s.calls.host,before);assert.match(s.el.status.textContent,/Graphic Text/);assert.equal(s.el.animation.disabled,true);});
