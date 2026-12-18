import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../js/features/41-login-sync-password.js', import.meta.url), 'utf8');
const marker = '/* ----- Thuộc tính bàn phím cho ô đăng nhập';
const end = source.indexOf(marker);
assert.ok(end > 0, 'update-channel block must remain isolated before unrelated login UI helpers');
const updateSource = source.slice(0, end);

function createRuntime({ local = '6.2.5.61', remoteJson = '6.2.5.61', remoteHtml = remoteJson, saved = '', manifestAvailable = true } = {}) {
  let examActive = false;
  let fetchFailure = null;
  let reloaded = '';
  const requests = [];
  const toasts = [];
  const elements = new Map();
  const makeElement = (tag) => ({
    tagName: tag, style: {}, attributes: {}, children: [], listeners: {}, textContent: '', disabled: false,
    classList: { contains(name) { return name === 'hidden' ? !examActive : examActive && name === 'hv-runner-open'; }, add() {}, remove() {} },
    setAttribute(k, v) { this.attributes[k] = String(v); },
    addEventListener(k, fn) { this.listeners[k] = fn; },
    append(...nodes) { nodes.forEach((node) => { node.parentNode = this; this.children.push(node); }); },
    appendChild(node) { node.parentNode = this; this.children.push(node); if (node.id) elements.set(node.id, node); return node; },
    removeChild(node) { this.children = this.children.filter((item) => item !== node); if (node.id) elements.delete(node.id); node.parentNode = null; return node; },
    remove() { if (this.parentNode?.removeChild) this.parentNode.removeChild(this); else if (this.id) elements.delete(this.id); },
    focus() { this.focused = true; },
    querySelector(selector) {
      if (selector === '[data-hv-update-label]') return this.children.find((x) => x.attributes?.['data-hv-update-label'] !== undefined) || null;
      if (selector === 'button') return this.children.find((x) => x.tagName === 'button') || null;
      if (selector === '[data-hv-update-detail]') return this.children.find((x) => x.attributes?.['data-hv-update-detail'] !== undefined) || null;
      return null;
    }
  });
  const body = makeElement('body');
  body.classList = { contains(name) { return name === 'hv-runner-open' && examActive; } };
  const meta = { content: local };
  const document = {
    baseURI: 'https://example.github.io/physics-hub/',
    hidden: false,
    scripts: [{ src: 'https://example.github.io/physics-hub/js/features/41-login-sync-password.js?v=fixture' }],
    body,
    documentElement: { appendChild(el) { body.appendChild(el); }, getAttribute() { return ''; } },
    querySelector(selector) { assert.equal(selector, 'meta[name="hv-version"]'); return meta; },
    getElementById(id) { return elements.get(id) || null; },
    createElement: makeElement,
    addEventListener() {}
  };
  const storage = new Map();
  if (saved) storage.set('hv_update_required_version', saved);
  const localStorage = { getItem: (k) => storage.get(k) || null, setItem: (k, v) => storage.set(k, String(v)), removeItem: (k) => storage.delete(k) };

  const swListeners = {};
  const workerListeners = {};
  const worker = {
    state: 'installing',
    addEventListener(k, fn) { (workerListeners[k] ||= []).push(fn); },
    removeEventListener(k, fn) { workerListeners[k] = (workerListeners[k] || []).filter((x) => x !== fn); },
    postMessage(message) {
      if (message === 'SKIP_WAITING') {
        this.state = 'activated';
        registration.waiting = null;
        registration.active = this;
        serviceWorker.controller = this;
        (workerListeners.statechange || []).forEach((fn) => fn());
        (swListeners.controllerchange || []).forEach((fn) => fn());
      }
    }
  };
  const registration = {
    waiting: null, installing: worker, active: null,
    addEventListener() {}, removeEventListener() {},
    async update() { this.updateCalled = true; if (worker.state === 'installing') { worker.state = 'installed'; this.waiting = worker; this.installing = null; (workerListeners.statechange || []).forEach((fn) => fn()); } }
  };
  const serviceWorker = {
    controller: { old: true },
    addEventListener(k, fn) { (swListeners[k] ||= []).push(fn); },
    removeEventListener(k, fn) { swListeners[k] = (swListeners[k] || []).filter((x) => x !== fn); },
    async getRegistration() { return registration; }
  };

  const window = {
    addEventListener() {},
    showToast(message, kind) { toasts.push({ message, kind }); }
  };
  const navigator = { onLine: true, serviceWorker };
  const location = {
    href: 'https://example.github.io/physics-hub/classes/12/exam?room=abc',
    replace(url) { reloaded = url; }
  };
  const context = {
    window, document, navigator, location, localStorage, URL, Date, String, Number, Math, Promise,
    setTimeout() { return 1; }, setInterval() { return 2; }, clearTimeout() {},
    fetch: async (url, options) => {
      requests.push({ url: String(url), options });
      if (fetchFailure) throw fetchFailure;
      const parsed = new URL(String(url));
      if (parsed.pathname.endsWith('/version.json')) return { ok: manifestAvailable, status: manifestAvailable ? 200 : 404, url: parsed.href, async text() { return JSON.stringify({ app: 'Physics Hub', version: remoteJson }); } };
      if (parsed.pathname.endsWith('/index.html')) return { ok: true, status: 200, url: parsed.href, async text() { return `<html><head><meta name="hv-version" content="${remoteHtml}"></head></html>`; } };
      return { ok: false, status: 404, url: parsed.href, async text() { return ''; } };
    },
    console: { debug() {}, warn() {} }
  };
  vm.createContext(context);
  vm.runInContext(updateSource, context, { filename: '41-login-sync-password.update-channel.js' });
  return {
    window, document, navigator, location, registration, worker, storage, requests, toasts, meta,
    setExamActive(v) { examActive = !!v; },
    setRemote(json, html = json) { remoteJson = json; remoteHtml = html; },
    setLocal(v) { local = v; meta.content = v; },
    setFetchFailure(error) { fetchFailure = error; },
    get reloaded() { return reloaded; }
  };
}

// Latest build: no persistent badge, but manual check gives an explicit success response.
const latest = createRuntime();
assert.equal(latest.document.getElementById('hvUpdateBar'), null, 'Latest build must not leave a permanent floating tab on screen.');
let result = await latest.window.hvCheckUpdateNow();
assert.equal(result.latest, true);
assert.equal(result.remoteVersion, '6.2.5.61');
assert.equal(latest.document.getElementById('hvUpdateBar'), null, 'Successful latest-version check must remove the floating tab.');
assert.ok(latest.toasts.some((x) => /phiên bản mới nhất 6\.2\.5\.61/i.test(x.message)), 'Manual check must visibly confirm success.');
assert.ok(latest.requests.some((x) => x.url.includes('/version.json?_hv_version_probe=')), 'Probe must use the uncached canonical version manifest.');
assert.ok(latest.requests.some((x) => x.url.includes('/index.html?_hv_version_probe=')), 'Probe must independently cross-check the deployed HTML version.');
for (const request of latest.requests) {
  assert.equal(request.options.cache, 'no-store');
  assert.match(request.options.headers['Cache-Control'], /no-cache/);
}

// Legacy hosting without version.json still falls back to the index.html meta version.
const fallback = createRuntime({ manifestAvailable: false, local: '6.2.5.61', remoteHtml: '6.2.5.61' });
result = await fallback.window.hvCheckUpdateNow();
assert.equal(result.latest, true);
assert.equal(result.source, 'index.html');
assert.equal(fallback.document.getElementById('hvUpdateBar'), null);

// A pending mandatory version is restored after reload, but cleared when this build has been installed.
const restored = createRuntime({ local: '6.2.5.60', remoteJson: '6.2.5.61', saved: '6.2.5.61' });
assert.ok(restored.document.getElementById('hvUpdateBar'));
assert.ok(restored.document.getElementById('hvMandatoryUpdateOverlay'));
const alreadyInstalled = createRuntime({ local: '6.2.5.61', remoteJson: '6.2.5.61', saved: '6.2.5.61' });
assert.equal(alreadyInstalled.document.getElementById('hvUpdateBar'), null);
assert.equal(alreadyInstalled.storage.has('hv_update_required_version'), false);

// Newer remote build: tab + hard blocking overlay; active exam defers the block.
const upgrade = createRuntime({ remoteJson: '6.2.5.62', remoteHtml: '6.2.5.62' });
result = await upgrade.window.hvCheckUpdate(true);
assert.equal(result.available, true);
assert.equal(result.remoteVersion, '6.2.5.62');
let bar = upgrade.document.getElementById('hvUpdateBar');
assert.ok(bar);
assert.equal(bar.children[0].textContent, 'CÓ BẢN MỚI 6.2.5.62 · CẬP NHẬT BẮT BUỘC');
assert.equal(upgrade.storage.get('hv_update_required_version'), '6.2.5.62');
assert.ok(upgrade.document.getElementById('hvMandatoryUpdateOverlay'), 'Mandatory update must block use outside an active exam.');
upgrade.setExamActive(true);
upgrade.window.hvEnforceRequiredUpdate();
assert.equal(upgrade.document.getElementById('hvMandatoryUpdateOverlay'), null);
assert.equal(bar.children[0].textContent, 'CÓ BẢN MỚI 6.2.5.62 · CẬP NHẬT SAU KHI NỘP BÀI');
upgrade.setExamActive(false);
upgrade.window.hvEnforceRequiredUpdate();
assert.ok(upgrade.document.getElementById('hvMandatoryUpdateOverlay'), 'Mandatory blocking must return after the exam is complete.');

// The apply action now asks the browser to install/activate the waiting worker before reloading.
const overlay = upgrade.document.getElementById('hvMandatoryUpdateOverlay');
const applyButton = overlay.children[0].children.find((x) => x.tagName === 'button');
await applyButton.listeners.click();
assert.equal(upgrade.registration.updateCalled, true, 'The update action must ask the browser to revalidate sw.js.');
assert.equal(upgrade.worker.state, 'activated', 'An installing worker must receive SKIP_WAITING as soon as it reaches installed state.');
assert.ok(upgrade.reloaded.includes('_hv_refresh='));
assert.ok(upgrade.reloaded.includes('_hv_version_probe='));
assert.ok(upgrade.reloaded.startsWith('https://example.github.io/physics-hub/classes/12/exam?room=abc&'), 'Reload must preserve nested route and query parameters.');

// Once the new app build is loaded, the stored required marker is cleared and the badge disappears.
upgrade.setLocal('6.2.5.62');
upgrade.setRemote('6.2.5.62');
result = await upgrade.window.hvCheckUpdateNow();
assert.equal(result.latest, true);
assert.equal(upgrade.document.getElementById('hvUpdateBar'), null);
assert.equal(upgrade.document.getElementById('hvMandatoryUpdateOverlay'), null);
assert.equal(upgrade.storage.has('hv_update_required_version'), false);

// Mixed deployments must be reported as deployment inconsistency, never guessed as latest/newer.
const mixed = createRuntime({ remoteJson: '6.2.5.64', remoteHtml: '6.2.5.63' });
result = await mixed.window.hvCheckUpdateNow();
assert.ok(result.error);
assert.match(mixed.document.getElementById('hvUpdateBar').children[0].textContent, /CHƯA KIỂM TRA ĐƯỢC/);
assert.match(mixed.toasts[mixed.toasts.length - 1].message, /chưa đồng bộ phiên bản/i);

// Failed network check leaves a retry action; a lower stale CDN version is never reported as latest.
const degraded = createRuntime({ local: '6.2.5.61', remoteJson: '6.2.5.61' });
degraded.setFetchFailure(new Error('simulated offline/CDN failure'));
result = await degraded.window.hvCheckUpdateNow();
assert.ok(result.error);
bar = degraded.document.getElementById('hvUpdateBar');
assert.ok(bar, 'An actionable retry tab is shown only when verification fails.');
assert.match(bar.children[0].textContent, /CHƯA KIỂM TRA ĐƯỢC/);
assert.equal(bar.children[1].textContent, 'Thử lại');
degraded.setFetchFailure(null);
result = await degraded.window.hvCheckUpdateNow();
assert.equal(result.latest, true);
assert.equal(degraded.document.getElementById('hvUpdateBar'), null, 'Successful retry must clear the error tab.');

degraded.setLocal('6.2.5.63');
degraded.setRemote('6.2.5.62');
result = await degraded.window.hvCheckUpdateNow();
assert.ok(result.error, 'A stale CDN/hosting version lower than the running build must be diagnosed as an error, not latest.');
assert.match(degraded.document.getElementById('hvUpdateBar').children[0].textContent, /CHƯA KIỂM TRA ĐƯỢC/);

console.log('PASS: hidden latest status, visible manual success feedback, canonical JSON + HTML probes, forced update, exam-safe deferral, waiting-worker activation, route-preserving reload, retry recovery and stale-CDN detection.');
