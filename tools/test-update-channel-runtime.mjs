import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../js/features/41-login-sync-password.js',import.meta.url),'utf8');
const marker='/* ----- Thuộc tính bàn phím cho ô đăng nhập';
const end=source.indexOf(marker);
assert.ok(end>0,'update-channel block must remain isolated before unrelated login UI helpers');
const updateSource=source.slice(0,end);
let localVersion='6.2.5.60',remoteVersion='6.2.5.61',examActive=false,lastRequest=null,reloaded='';
const elements=new Map();
const makeElement=(tag)=>({
  tagName:tag,style:{},attributes:{},children:[],listeners:{},textContent:'',classList:{contains(name){return examActive&&name==='hidden';},add(){},remove(){}},
  setAttribute(k,v){this.attributes[k]=String(v);},addEventListener(k,fn){this.listeners[k]=fn;},append(...nodes){this.children.push(...nodes);},appendChild(node){this.children.push(node);return node;},
  remove(){if(this.id)elements.delete(this.id);this.removed=true;},focus(){this.focused=true;},
  querySelector(selector){if(selector==='[data-hv-update-label]')return this.children.find(x=>x.attributes?.['data-hv-update-label']!==undefined)||null;if(selector==='button')return this.children.find(x=>x.tagName==='button')||null;if(selector==='[data-hv-update-detail]')return this.children.find(x=>x.attributes?.['data-hv-update-detail']!==undefined)||null;return null;}
});
const body={appendChild(el){elements.set(el.id,el);},classList:{contains(name){return name==='hv-runner-open'&&examActive;}}};
const document={
  baseURI:'https://example.github.io/physics-hub/',hidden:false,
  scripts:[{src:'https://example.github.io/physics-hub/js/features/41-login-sync-password.js?v=fixture'}],
  querySelector(selector){assert.equal(selector,'meta[name="hv-version"]');return {content:localVersion};},
  getElementById(id){return elements.get(id)||null;},createElement:makeElement,body,documentElement:{appendChild(el){elements.set(el.id,el);}},addEventListener(){}
};
const window={addEventListener(){},showToast(){}};
const navigator={onLine:true};
const location={href:'https://example.github.io/physics-hub/classes/12/exam?room=abc',replace(url){reloaded=url;}};
const storage=new Map();const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)};
const context={window,document,navigator,location,URL,AbortSignal,Date,String,Number,Math,Promise,localStorage,setTimeout(){return 1;},setInterval(){return 2;},clearTimeout(){},fetch:async(url,options)=>{lastRequest={url:String(url),options};return {ok:true,status:200,async text(){return `<html><head><meta name="hv-version" content="${remoteVersion}"></head></html>`;}};},console:{debug(){}}};
vm.createContext(context);vm.runInContext(updateSource,context,{filename:'41-login-sync-password.update-channel.js'});
assert.ok(document.getElementById('hvUpdateBar'),'An update/status tab must be rendered immediately, before the network response.');

let result=await window.hvCheckUpdate(true);
assert.equal(result.available,true);assert.equal(result.remoteVersion,'6.2.5.61');
assert.ok(lastRequest.url.startsWith('https://example.github.io/physics-hub/index.html?'));
assert.ok(lastRequest.url.includes('_hv_version_probe='));assert.equal(lastRequest.options.cache,'no-store');
assert.ok(lastRequest.options.headers['Cache-Control'].includes('no-cache'));
let bar=document.getElementById('hvUpdateBar'),overlay=document.getElementById('hvMandatoryUpdateOverlay');
assert.ok(bar,'A textual update tab must be shown when a newer build exists');
assert.equal(bar.children[0].textContent,'CÓ BẢN MỚI 6.2.5.61 · CẬP NHẬT BẮT BUỘC');assert.equal(storage.get('hv_update_required_version'),'6.2.5.61','Required version must survive reload/offline sessions.');
assert.equal(bar.children[1].textContent,'Cập nhật ngay');
assert.ok(bar.style.cssText.includes('top:max(9px,env(safe-area-inset-top))'),'The update tab must remain visible above the mandatory overlay.');
assert.ok(overlay,'A newer build must block the old app with a mandatory overlay');
const card=overlay.children[0];assert.equal(card.children[0].textContent,'CẬP NHẬT BẮT BUỘC');
assert.equal(card.children[3].textContent,'CẬP NHẬT NGAY');
assert.ok(overlay.style.cssText.includes('pointer-events:auto'));
assert.equal(bar.children.length,2,'There must be no defer/dismiss control.');

examActive=true;window.hvEnforceRequiredUpdate();
assert.equal(document.getElementById('hvMandatoryUpdateOverlay'),null,'During an active exam the blocking overlay must be deferred.');
assert.ok(bar.style.cssText.includes('bottom:max(14px,env(safe-area-inset-bottom))'));
assert.equal(bar.children[0].textContent,'CÓ BẢN MỚI 6.2.5.61 · CẬP NHẬT SAU KHI NỘP BÀI');
examActive=false;window.hvEnforceRequiredUpdate();
assert.ok(document.getElementById('hvMandatoryUpdateOverlay'),'After the exam, mandatory blocking must return.');

await bar.children[1].listeners.click();
assert.ok(reloaded.includes('_hv_refresh='),'Update button must reload with a cache-busting query.');
assert.ok(reloaded.startsWith('https://example.github.io/physics-hub/classes/12/exam?room=abc&'),'Update reload must preserve the current nested route/query.');

remoteVersion=localVersion;result=await window.hvCheckUpdate(true);
assert.equal(result.available,false);assert.ok(document.getElementById('hvUpdateBar'),'The textual update tab must remain visible even when the current deployment is latest.');assert.equal(document.getElementById('hvMandatoryUpdateOverlay'),null);
assert.match(document.getElementById('hvUpdateBar').children[0].textContent,/ĐÃ DÙNG BẢN MỚI NHẤT/);assert.equal(storage.has('hv_update_required_version'),false,'Installed/latest build must clear the old mandatory marker.');
remoteVersion='6.2.5.62';result=await window.hvCheckUpdate(true);
assert.equal(result.available,true);assert.equal(document.getElementById('hvUpdateBar').children[0].textContent,'CÓ BẢN MỚI 6.2.5.62 · CẬP NHẬT BẮT BUỘC');
context.fetch=async()=>{throw new Error('simulated offline probe');};
result=await window.hvCheckUpdate(true);
assert.equal(result.required,true,'A failed version probe must not clear a pending mandatory upgrade.');
assert.equal(document.getElementById('hvUpdateBar').children[0].textContent,'CÓ BẢN MỚI 6.2.5.62 · CẬP NHẬT BẮT BUỘC','A failed network check must keep the forced-update tab visible.');
console.log('PASS: runtime update probe, visible forced-update tab, blocking overlay, no dismissal, exam-safe deferral, preserved route reload and subsequent release detection.');
