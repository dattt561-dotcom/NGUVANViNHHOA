import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../js/features/41-login-sync-password.js', import.meta.url), 'utf8');
const marker = '/* ----- Thuộc tính bàn phím cho ô đăng nhập';
const end = source.indexOf(marker);
assert.ok(end > 0, 'update-channel block must remain isolated before unrelated login UI helpers');
const updateSource = source.slice(0, end);

let localVersion = '6.2.5.51';
let remoteVersion = '6.2.5.52';
let lastRequest = null;
const elements = new Map();
const storage = new Map();
const makeElement = (tag) => ({
  tagName: tag,
  style: {},
  attributes: {},
  children: [],
  listeners: {},
  textContent: '',
  setAttribute(k, v) { this.attributes[k] = String(v); },
  addEventListener(k, fn) { this.listeners[k] = fn; },
  append(...nodes) { this.children.push(...nodes); },
  remove() { if (this.id) elements.delete(this.id); this.removed = true; },
  querySelector(selector) {
    if (selector === '[data-hv-update-label]') return this.children.find((x) => x.attributes?.['data-hv-update-label'] !== undefined) || null;
    return null;
  },
});
const document = {
  baseURI: 'https://example.github.io/physics-hub/',
  hidden: false,
  querySelector(selector) {
    assert.equal(selector, 'meta[name="hv-version"]');
    return { content: localVersion };
  },
  getElementById(id) { return elements.get(id) || null; },
  createElement: makeElement,
  body: { appendChild(el) { elements.set(el.id, el); } },
  documentElement: { appendChild(el) { elements.set(el.id, el); } },
  addEventListener() {},
};
const window = { addEventListener() {}, showToast() {} };
const navigator = { onLine: true };
const context = {
  window, document, navigator, location: { href: 'https://example.github.io/physics-hub/' },
  URL, AbortSignal, Date, String, Number, Math, Promise,
  setTimeout() { return 1; }, setInterval() { return 2; },
  clearTimeout() {},
  localStorage: {
    getItem(k) { return storage.get(k) ?? null; },
    setItem(k, v) { storage.set(k, String(v)); },
  },
  fetch: async (url, options) => {
    lastRequest = { url: String(url), options };
    return { ok: true, status: 200, async text() { return `<html><head><meta name="hv-version" content="${remoteVersion}"></head></html>`; } };
  },
  console: { debug() {} },
};
vm.createContext(context);
vm.runInContext(updateSource, context, { filename: '41-login-sync-password.update-channel.js' });

let result = await window.hvCheckUpdate(true);
assert.equal(result.available, true);
assert.equal(result.remoteVersion, '6.2.5.52');
assert.ok(lastRequest.url.startsWith('https://example.github.io/physics-hub/index.html?'));
assert.ok(lastRequest.url.includes('_hv_version_probe='));
assert.equal(lastRequest.options.cache, 'no-store');
assert.ok(lastRequest.options.headers['Cache-Control'].includes('no-cache'));
let bar = document.getElementById('hvUpdateBar');
assert.ok(bar, 'newer remote build renders the update bar');
assert.equal(bar.children[0].textContent, 'Có bản cập nhật 6.2.5.52');
assert.equal(bar.children[1].textContent, 'Cập nhật');
assert.equal(bar.children[2].textContent, 'Để sau');
assert.ok(bar.style.cssText.includes('bottom:max(16px,env(safe-area-inset-bottom))'));

bar.children[2].listeners.click();
assert.equal(document.getElementById('hvUpdateBar'), null, 'dismiss hides the update bar');
result = await window.hvCheckUpdate(true);
assert.equal(result.available, true);
assert.equal(document.getElementById('hvUpdateBar'), null, 'dismissed version is not shown again');

remoteVersion = '6.2.5.53';
result = await window.hvCheckUpdate(true);
assert.equal(result.available, true);
assert.equal(document.getElementById('hvUpdateBar').children[0].textContent, 'Có bản cập nhật 6.2.5.53', 'a later release must bypass an older dismissed version');

remoteVersion = localVersion;
result = await window.hvCheckUpdate(true);
assert.equal(result.available, false);
assert.equal(document.getElementById('hvUpdateBar'), null, 'no update bar is shown when versions match');

console.log('PASS: runtime version probe on GitHub Pages subpath, no-store request, bottom update bar, dismiss-per-version and later-release detection.');
