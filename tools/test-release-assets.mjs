import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const index=read('index.html'), sw=read('sw.js');
const version='6.2.5.51';
assert.ok(index.includes(`content="${version}"`),'HTML version must match release');
assert.ok(sw.includes(`const VERSION = 'hv-${version}'`),'Service Worker namespace must match release');
const htmlAssets=new Map();
for(const m of index.matchAll(/(?:href|src)="((?:css|js)\/[A-Za-z0-9_./-]+\.(?:css|js))\?v=([0-9a-f]{8})"/g)) htmlAssets.set(m[1],m[2]);
const swAssets=new Map();
for(const m of sw.matchAll(/'\.\/((?:css|js)\/[A-Za-z0-9_./-]+\.(?:css|js))\?v=([0-9a-f]{8})'/g)) swAssets.set(m[1],m[2]);
assert.ok(htmlAssets.size>=66,'HTML must fingerprint all local CSS/JS assets including Pro live analytics');
assert.deepEqual([...swAssets.keys()].sort(),[...htmlAssets.keys()].sort(),'Service Worker and HTML must cache the same local assets');
for(const [asset,expected] of htmlAssets){
  const full=path.join(root,asset);
  assert.ok(fs.existsSync(full),'Missing local asset '+asset);
  const actual=crypto.createHash('sha1').update(fs.readFileSync(full)).digest('hex').slice(0,8);
  assert.equal(expected,actual,'HTML fingerprint mismatch: '+asset);
  assert.equal(swAssets.get(asset),actual,'Service Worker fingerprint mismatch: '+asset);
}
const parser=crypto.createHash('sha1').update(fs.readFileSync(path.join(root,'js/pages/12-teacher-assignments.js'))).digest('hex');
assert.equal(parser,'fab509fd9656a4bf2a0febf127db4a3711cf4423','Teacher parser/splitter must remain byte-identical');
const formulaOrder=index.indexOf('js/features/57-physics-formula-library.js');
const essayOrder=index.indexOf('js/features/58-thcs-essay-physics-keyboard.js');
const authAiOrder=index.indexOf('js/features/59-auth-qr-attempt-ai.js');
const proOrder=index.indexOf('js/features/60-teacher-pro-analytics.js');
const swOrder=index.indexOf('js/core/99-sw-register.js');
assert.ok(formulaOrder>index.indexOf('js/features/56-mtef-equation-integrity.js')&&formulaOrder<essayOrder&&essayOrder<authAiOrder&&authAiOrder<proOrder&&proOrder<swOrder,'Formula library, essay keyboard, auth/QR/AI and Teacher Pro analytics must load in dependency order before SW registration');
assert.ok(htmlAssets.has('css/17-thcs-essay-physics-keyboard.css'),'Dual-level essay/keyboard stylesheet must be registered');
assert.ok(htmlAssets.has('js/features/58-thcs-essay-physics-keyboard.js'),'Dual-level essay/keyboard module must be registered');
assert.ok(htmlAssets.has('css/18-auth-qr-ai-workflow.css'),'Auth/QR/workflow stylesheet must be registered');
assert.ok(htmlAssets.has('js/features/59-auth-qr-attempt-ai.js'),'Auth/QR/attempt/AI workflow module must be registered');
console.log(`PASS: ${htmlAssets.size}/${htmlAssets.size} HTML/SW cache fingerprints, version ${version}, dual-level module ordering and teacher parser SHA-1.`);

assert.ok(htmlAssets.has('js/features/60-teacher-pro-analytics.js'),'Teacher Pro live analytics module must be registered and fingerprinted');
