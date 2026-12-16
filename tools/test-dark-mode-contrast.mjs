import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dark = fs.readFileSync(path.join(root, 'css/03-dark-a11y.css'), 'utf8');
const responsive = fs.readFileSync(path.join(root, 'css/13-device-adaptive.css'), 'utf8');
const essay = fs.readFileSync(path.join(root, 'css/17-thcs-essay-physics-keyboard.css'), 'utf8');
const workflow = fs.readFileSync(path.join(root, 'css/18-auth-qr-ai-workflow.css'), 'utf8');
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

for (const required of ['#0f172a', '#1e293b', '#334155', '#f1f5f9', '#94a3b8']) {
  assert.ok(dark.includes(required), 'dark palette token present: ' + required);
}
assert.match(dark, /#confirmModal[\s\S]*?background:\s*#273449\s*!important[\s\S]*?border:\s*1px solid #475569\s*!important[\s\S]*?color:\s*#f1f5f9\s*!important/i, 'confirm cancel has dark surface and light readable text');
assert.match(dark, /#confirmModal[\s\S]*?:hover[\s\S]*?background:\s*#334155\s*!important/i, 'confirm cancel hover surface is explicit');
assert.match(responsive, /#appShell\s*>\s*header[\s\S]*?rgba\(15,\s*23,\s*42,\s*\.92\)/i, 'responsive header has dark surface after responsive overrides');
assert.match(responsive, /#hvCrumb[\s\S]*?rgba\(15,\s*23,\s*42,\s*\.92\)/i, 'breadcrumb has matching dark surface');
assert.match(dark, /#tab-settings[\s\S]*?background:\s*#1e293b\s*!important/i, 'settings cards have dark surface');
assert.match(dark, /button\[onclick\*="openFeedback"\][\s\S]*?background:\s*#0891b2\s*!important[\s\S]*?color:\s*#ffffff\s*!important/i, 'feedback button has cyan/white contrast');
assert.match(responsive, /#hvQuizAttempt[\s\S]*?background:\s*#f3f6f9\s*!important[\s\S]*?#hvStudentExamReviewModal[\s\S]*?background:\s*#f3f6f9\s*!important/i, 'exam runner and review stay isolated light surfaces');
assert.match(index, /href="css\/03-dark-a11y\.css\?v=[0-9a-f]{8}"/i, 'dark stylesheet cache fingerprint exists');
assert.match(index, /href="css\/13-device-adaptive\.css\?v=[0-9a-f]{8}"/i, 'responsive stylesheet cache fingerprint exists');
assert.ok(index.includes('content="6.2.5.52"'), 'HTML app version updated');
assert.ok(sw.includes("const VERSION = 'hv-6.2.5.52';"), 'service worker cache version updated');
assert.match(essay, /z-index:\s*2147483600/, 'essay photo viewer must remain above exam/result modals');
assert.match(workflow, /#confirmModal,#toastContainer\{z-index:2147483600!important\}/, 'global confirmation and toast overlays must remain at the required top z-index');
assert.match(essay, /\[data-theme=\"dark\"\][\s\S]*?hv-physics-full-keyboard[\s\S]*?background:/, 'Physics keyboard has a dark theme surface');
assert.match(essay, /\[data-theme=\"dark\"\][\s\S]*?hv-essay-student-answer[\s\S]*?color:/, 'essay student answer text remains readable in dark mode');
assert.ok(index.includes('css/17-thcs-essay-physics-keyboard.css'), 'essay/keyboard stylesheet is loaded');

function luminance(hex) {
  const rgb = hex.replace('#', '').match(/.{2}/g).map(v => parseInt(v, 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
}
function contrast(a, b) {
  const l1 = luminance(a), l2 = luminance(b);
  return (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05);
}
assert.ok(contrast('#f1f5f9', '#273449') >= 7, 'cancel label meets strong contrast on normal dark surface');
assert.ok(contrast('#f1f5f9', '#334155') >= 6, 'cancel label remains clear on hover surface');

console.log('PASS: Dark Mode modal/header/breadcrumb/settings contrast, isolated exam surfaces and cache versions.');
