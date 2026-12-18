/* =====================================================================
   v4.9.4 · ĐĂNG NHẬP ỔN ĐỊNH MỌI THIẾT BỊ · TỰ CẬP NHẬT PHIÊN BẢN · ĐỒNG BỘ TÀI KHOẢN THEO CLOUD
   ===================================================================== */
function hvCleanCred(t){return String(t==null?'':t).normalize('NFC').replace(/[\u200B-\u200D\u2060\uFEFF]/g,'').replace(/[\u00A0\u2007\u202F]/g,' ');}
function hvCredCandidates(email,pass){
    const es=[],ps=[],seen={};const out=[];
    const addE=function(x){if(x&&es.indexOf(x)===-1)es.push(x);};const addP=function(x){if(x!=null&&ps.indexOf(x)===-1)ps.push(x);};
    const eRaw=String(email||''),eClean=hvCleanCred(eRaw).trim();
    addE(eRaw.trim());addE(eClean);addE(eClean.toLowerCase());
    const pRaw=String(pass==null?'':pass),pClean=hvCleanCred(pRaw);
    addP(pRaw);addP(pClean);addP(pRaw.trim());addP(pClean.trim());
    es.forEach(function(e){ps.forEach(function(p){const k=e+'\u0000'+p;if(!seen[k]){seen[k]=1;out.push({e:e,p:p});}});});
    return out.slice(0,8);
}
async function hvSignInRobust(email,pass){
    const c=hvCredCandidates(email,pass);let last=null;
    for(const x of c){const r=await SupabaseDB.signIn(x.e,x.p);if(r&&r.ok)return r;last=r;}
    return last||{ok:false,error:'Sai thông tin'};
}
/* ----- Kênh cập nhật bắt buộc: chỉ ghim thanh khi có bản mới hoặc lỗi cần người dùng xử lý ----- */
let hvUpdLast = 0, hvUpdVersion = '', hvUpdPromise = null, hvUpdRequestNo = 0, hvUpdChecking = false;
const HV_UPDATE_REQUIRED_KEY = 'hv_update_required_version';

function hvIsBuildVersion(value) {
    return /^\d+(?:\.\d+){1,5}$/.test(String(value || '').trim());
}
function hvGetCurrentBuildVersion() {
    const meta = document.querySelector('meta[name="hv-version"]');
    const fromMeta = String(meta && meta.content || '').trim();
    const fromRoot = String(document.documentElement && document.documentElement.getAttribute && document.documentElement.getAttribute('data-hv-version') || '').trim();
    const version = fromMeta || fromRoot || '0.0.0';
    return hvIsBuildVersion(version) ? version : '0.0.0';
}
function hvCompareBuildVersions(a, b) {
    const aa = String(a || '0').split('.').map(function (x) { return parseInt(x, 10) || 0; });
    const bb = String(b || '0').split('.').map(function (x) { return parseInt(x, 10) || 0; });
    for (let i = 0; i < Math.max(aa.length, bb.length, 3); i++) {
        const av = aa[i] || 0, bv = bb[i] || 0;
        if (av > bv) return 1;
        if (av < bv) return -1;
    }
    return 0;
}
function hvFindUpdaterScript() {
    try {
        return Array.from(document.scripts || []).find(function (node) {
            return /(?:^|\/)js\/features\/41-login-sync-password\.js(?:\?|$)/i.test(String(node.src || node.getAttribute && node.getAttribute('src') || ''));
        }) || null;
    } catch (_) { return null; }
}
function hvGetSiteIndexUrl() {
    const script = hvFindUpdaterScript();
    if (script) {
        try {
            const src = script.src || script.getAttribute('src');
            if (src) return new URL('../../index.html', src);
        } catch (_) {}
    }
    const active = new URL(location.href);
    active.hash = '';
    active.search = '';
    const path = active.pathname || '/';
    if (!/\/index\.html?$/i.test(path) && !path.endsWith('/')) active.pathname = path.slice(0, path.lastIndexOf('/') + 1) || '/';
    else if (/\/index\.html?$/i.test(path)) active.pathname = path.replace(/[^/]+$/, '');
    return new URL('index.html', active);
}
function hvGetSiteResourceUrl(name) {
    const script = hvFindUpdaterScript();
    if (script) {
        try {
            const src = script.src || script.getAttribute('src');
            if (src) return new URL('../../' + String(name || '').replace(/^\/+/, ''), src);
        } catch (_) {}
    }
    return new URL(String(name || '').replace(/^\/+/, ''), hvGetSiteIndexUrl());
}
function hvWithUpdateNonce(url) {
    const out = new URL(url.href || String(url));
    out.searchParams.set('_hv_version_probe', String(Date.now()) + '-' + (++hvUpdRequestNo));
    out.hash = '';
    return out;
}
function hvUpdateFetchText(url) {
    const requestUrl = hvWithUpdateNonce(url);
    const options = {
        cache: 'no-store', mode: 'same-origin', credentials: 'same-origin', redirect: 'follow',
        headers: { 'Cache-Control': 'no-cache, no-store, max-age=0', 'Pragma': 'no-cache', 'Expires': '0', 'X-HV-Version-Probe': '1' }
    };
    let timer = 0;
    let controller = null;
    if (typeof AbortController !== 'undefined') {
        controller = new AbortController();
        options.signal = controller.signal;
        timer = setTimeout(function () { try { controller.abort(); } catch (_) {} }, 12000);
    } else if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
        options.signal = AbortSignal.timeout(12000);
    }
    return fetch(requestUrl.href, options).then(function (response) {
        if (!response || !response.ok) throw new Error('HTTP ' + (response && response.status || 'không rõ') + ' khi đọc ' + requestUrl.pathname);
        if (response.url) {
            const finalUrl = new URL(response.url, requestUrl.href);
            if (finalUrl.origin !== requestUrl.origin) throw new Error('Probe phiên bản bị chuyển hướng sang nguồn khác.');
        }
        return response.text();
    }).finally(function () { if (timer) clearTimeout(timer); });
}
function hvReadRemoteBuildVersionFromJson(raw) {
    try {
        const data = JSON.parse(String(raw || ''));
        const version = typeof data === 'string' ? data : data && (data.version || data.currentVersion || data.current_version || data.buildVersion);
        return hvIsBuildVersion(version) ? String(version).trim() : '';
    } catch (_) { return ''; }
}
function hvReadRemoteBuildVersionFromHtml(html) {
    const tags = String(html || '').match(/<meta\b[^>]*>/gi) || [];
    const tag = tags.find(function (item) { return /\bname\s*=\s*["']hv-version["']/i.test(item); });
    if (!tag) return '';
    const content = tag.match(/\bcontent\s*=\s*["']([^"']+)["']/i);
    const version = content ? content[1].trim() : '';
    return hvIsBuildVersion(version) ? version : '';
}
async function hvFetchRemoteBuildVersion() {
    const candidates = [];
    const failures = [];
    const endpoints = [
        { url: hvGetSiteResourceUrl('version.json'), read: hvReadRemoteBuildVersionFromJson, name: 'version.json' },
        { url: hvGetSiteIndexUrl(), read: hvReadRemoteBuildVersionFromHtml, name: 'index.html' }
    ];
    const results = await Promise.all(endpoints.map(async function (endpoint) {
        try {
            const body = await hvUpdateFetchText(endpoint.url);
            const version = endpoint.read(body);
            if (!version) throw new Error(endpoint.name + ' không chứa version hợp lệ');
            return { version: version, source: endpoint.name };
        } catch (error) {
            failures.push(endpoint.name + ': ' + String(error && error.message || error));
            return null;
        }
    }));
    results.filter(Boolean).forEach(function (item) { candidates.push(item); });
    if (!candidates.length) throw new Error('Không đọc được version.json hoặc index.html. ' + failures.join(' · '));
    if (candidates.length > 1 && hvCompareBuildVersions(candidates[0].version, candidates[1].version) !== 0) {
        throw new Error('Hosting chưa đồng bộ phiên bản: version.json=' + candidates[0].version + ', index.html=' + candidates[1].version + '. Hãy hoàn tất deploy hai tệp cùng một lượt rồi kiểm tra lại.');
    }
    return candidates[0];
}
function hvUpdateExamActive() {
    const runner = document.getElementById('hvQuizAttempt');
    return !!(document.body && document.body.classList && document.body.classList.contains('hv-runner-open')) || !!(runner && !runner.classList.contains('hidden'));
}
function hvUpdateRemove(id) {
    const node = document.getElementById(id);
    if (!node) return;
    if (node.parentNode && node.parentNode.removeChild) node.parentNode.removeChild(node);
    else if (node.remove) node.remove();
}
function hvUpdateStoreRequiredVersion(version) {
    try { if (version) localStorage.setItem(HV_UPDATE_REQUIRED_KEY, String(version)); else localStorage.removeItem(HV_UPDATE_REQUIRED_KEY); } catch (_) {}
}
function hvUpdateGetRequiredVersion() {
    try { return String(localStorage.getItem(HV_UPDATE_REQUIRED_KEY) || '').trim(); } catch (_) { return ''; }
}
function hvUpdateEnsureTab() {
    let bar = document.getElementById('hvUpdateBar');
    if (!bar) {
        bar = document.createElement('div');
        bar.id = 'hvUpdateBar';
        bar.setAttribute('role', 'status');
        bar.setAttribute('aria-live', 'assertive');
        bar.setAttribute('aria-atomic', 'true');
        const label = document.createElement('span');
        label.setAttribute('data-hv-update-label', '');
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Thử lại';
        button.setAttribute('aria-label', 'Kiểm tra và cập nhật Physics Hub');
        button.addEventListener('click', function () {
            if (hvUpdChecking) return false;
            if (hvUpdVersion) return hvReloadFresh();
            return window.hvCheckUpdateNow();
        });
        bar.append(label, button);
        (document.body || document.documentElement).appendChild(bar);
    }
    bar.style.cssText = 'position:fixed;right:max(9px,env(safe-area-inset-right));top:max(9px,env(safe-area-inset-top));z-index:2147483647;display:flex;align-items:center;gap:8px;max-width:min(96vw,520px);padding:7px 9px 7px 11px;border:1px solid #8ab9c7;border-radius:12px;background:#f1fbff;color:#16465a;box-shadow:0 5px 22px rgba(12,45,60,.22);font:900 10px/1.35 Inter,system-ui,sans-serif;letter-spacing:.015em;pointer-events:auto;';
    return bar;
}
function hvUpdateSetTabState(message, buttonText, kind, busy) {
    const bar = hvUpdateEnsureTab();
    const label = bar && bar.querySelector('[data-hv-update-label]');
    const button = bar && bar.querySelector('button');
    if (label) label.textContent = String(message || 'KIỂM TRA CẬP NHẬT');
    if (bar) {
        const warning = kind === 'warning' || kind === 'error';
        bar.style.borderColor = warning ? '#d59b39' : '#8ab9c7';
        bar.style.background = warning ? '#fff7e7' : '#f1fbff';
        bar.style.color = warning ? '#74440a' : '#16465a';
    }
    if (button) {
        button.textContent = String(buttonText || 'Thử lại');
        button.disabled = !!busy;
        button.style.cssText = 'border:0;border-radius:8px;background:' + (kind === 'error' || kind === 'warning' ? '#9b620a' : '#087f9c') + ';color:#fff;padding:7px 9px;font:900 10px Inter,system-ui,sans-serif;white-space:nowrap;cursor:' + (busy ? 'wait' : 'pointer') + ';opacity:' + (busy ? '.75' : '1');
    }
    return !!bar;
}
function hvUpdateEnforce() {
    if (!hvUpdVersion || hvCompareBuildVersions(hvUpdVersion, hvGetCurrentBuildVersion()) <= 0) {
        hvUpdVersion = '';
        hvUpdateStoreRequiredVersion('');
        hvUpdateRemove('hvMandatoryUpdateOverlay');
        hvUpdateRemove('hvUpdateBar');
        return false;
    }
    const bar = hvUpdateEnsureTab();
    const active = hvUpdateExamActive();
    const label = bar && bar.querySelector('[data-hv-update-label]');
    const button = bar && bar.querySelector('button');
    if (bar) {
        bar.style.cssText = 'position:fixed;' + (active ? 'right:max(9px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));' : 'right:max(9px,env(safe-area-inset-right));top:max(9px,env(safe-area-inset-top));') + 'z-index:2147483647;display:flex;align-items:center;gap:8px;max-width:min(96vw,560px);padding:8px 10px;border:1px solid #d59b39;border-radius:12px;background:#fff7e7;color:#74440a;box-shadow:0 8px 28px rgba(28,65,82,.22);font:900 10px/1.35 Inter,system-ui,sans-serif;pointer-events:auto;';
        if (label) label.textContent = active ? 'CÓ BẢN MỚI ' + hvUpdVersion + ' · CẬP NHẬT SAU KHI NỘP BÀI' : 'CÓ BẢN MỚI ' + hvUpdVersion + ' · CẬP NHẬT BẮT BUỘC';
        if (button) { button.textContent = active ? 'Sau khi nộp bài' : 'Cập nhật ngay'; button.disabled = !!active; button.style.cssText = 'border:0;border-radius:8px;background:#9b620a;color:#fff;padding:7px 9px;font:900 10px Inter,system-ui,sans-serif;white-space:nowrap;cursor:' + (active ? 'not-allowed' : 'pointer') + ';'; }
    }
    if (active) { hvUpdateRemove('hvMandatoryUpdateOverlay'); return true; }
    let overlay = document.getElementById('hvMandatoryUpdateOverlay');
    if (overlay) {
        const detail = overlay.querySelector('[data-hv-update-detail]');
        if (detail) detail.textContent = 'Phiên bản đang chạy: ' + hvGetCurrentBuildVersion() + ' · Phiên bản mới: ' + hvUpdVersion + '. Thầy cô và học sinh cần cập nhật để tiếp tục sử dụng hệ thống.';
        return true;
    }
    overlay = document.createElement('div');
    overlay.id = 'hvMandatoryUpdateOverlay';
    overlay.setAttribute('role', 'presentation');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483646;display:grid;place-items:center;padding:20px;background:rgba(8,20,29,.88);backdrop-filter:blur(7px);font-family:Inter,system-ui,sans-serif;pointer-events:auto';
    const card = document.createElement('section');
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-labelledby', 'hvMandatoryUpdateTitle');
    card.style.cssText = 'width:min(100%,440px);padding:26px 22px;border-radius:20px;background:#fff;color:#173647;box-shadow:0 24px 80px rgba(0,0,0,.35);text-align:center';
    const tab = document.createElement('div'); tab.textContent = 'CẬP NHẬT BẮT BUỘC'; tab.style.cssText = 'display:inline-flex;padding:7px 11px;border-radius:999px;background:#fff0d5;color:#8a5200;font-size:10px;font-weight:900;letter-spacing:.08em';
    const title = document.createElement('h2'); title.id = 'hvMandatoryUpdateTitle'; title.textContent = 'Đã có phiên bản Physics Hub mới'; title.style.cssText = 'margin:16px 0 8px;font-size:21px;line-height:1.3;font-weight:900';
    const detail = document.createElement('p'); detail.setAttribute('data-hv-update-detail', ''); detail.textContent = 'Phiên bản đang chạy: ' + hvGetCurrentBuildVersion() + ' · Phiên bản mới: ' + hvUpdVersion + '. Thầy cô và học sinh cần cập nhật để tiếp tục sử dụng hệ thống.'; detail.style.cssText = 'margin:0 0 18px;color:#536d7b;font-size:13px;line-height:1.65';
    const updateButton = document.createElement('button'); updateButton.type = 'button'; updateButton.textContent = 'CẬP NHẬT NGAY'; updateButton.style.cssText = 'width:100%;border:0;border-radius:12px;background:#087f9c;color:#fff;padding:13px 16px;font-size:13px;font-weight:900;letter-spacing:.04em;cursor:pointer'; updateButton.addEventListener('click', hvReloadFresh);
    const note = document.createElement('small'); note.textContent = 'Nếu đang làm bài thi, hệ thống sẽ chờ đến khi nộp bài mới cho phép cập nhật.'; note.style.cssText = 'display:block;margin-top:13px;color:#718590;font-size:10px;line-height:1.5';
    card.append(tab, title, detail, updateButton, note); overlay.appendChild(card); (document.body || document.documentElement).appendChild(overlay);
    try { updateButton.focus(); } catch (_) {}
    return true;
}
function hvUpdateRestorePending() {
    const local = hvGetCurrentBuildVersion();
    const saved = hvUpdateGetRequiredVersion();
    if (hvIsBuildVersion(saved) && hvCompareBuildVersions(saved, local) > 0) { hvUpdVersion = saved; hvUpdateEnforce(); return true; }
    if (saved) hvUpdateStoreRequiredVersion('');
    hvUpdateRemove('hvMandatoryUpdateOverlay');
    hvUpdateRemove('hvUpdateBar');
    hvUpdVersion = '';
    return false;
}
function hvUpdateToast(message, kind) {
    try { if (typeof window.showToast === 'function') window.showToast(message, kind || 'info'); } catch (_) {}
}
async function hvCheckUpdate(force, options) {
    options = options || {};
    const manual = !!options.manual;
    const localVersion = hvGetCurrentBuildVersion();
    if (hvUpdPromise) {
        if (!manual) return hvUpdPromise;
        hvUpdateSetTabState('ĐANG KIỂM TRA PHIÊN BẢN · v' + localVersion, 'Đang kiểm tra…', 'info', true);
        return hvUpdPromise.then(function (result) {
            if (result && result.latest) hvUpdateToast('Đã kiểm tra thành công. Bạn đang dùng phiên bản mới nhất ' + localVersion + '.', 'success');
            else if (result && result.error) hvUpdateToast('Kiểm tra cập nhật chưa thành công: ' + String(result.error && result.error.message || result.error), 'warning');
            return result;
        });
    }
    if (!force && hvUpdLast && Date.now() - hvUpdLast < 30000) return { skipped: true, available: !!hvUpdVersion, localVersion: localVersion };
    if (navigator.onLine === false) {
        const error = new Error('Thiết bị đang ngoại tuyến.');
        if (hvUpdVersion) hvUpdateEnforce();
        else hvUpdateSetTabState('ĐANG NGOẠI TUYẾN · v' + localVersion, 'Thử lại', 'warning', false);
        if (manual) hvUpdateToast('Chưa thể kiểm tra cập nhật vì thiết bị đang ngoại tuyến.', 'warning');
        return { available: !!hvUpdVersion, offline: true, error: error };
    }
    hvUpdLast = Date.now();
    hvUpdChecking = true;
    if (manual) hvUpdateSetTabState('ĐANG KIỂM TRA PHIÊN BẢN · v' + localVersion, 'Đang kiểm tra…', 'info', true);
    const request = (async function () {
        try {
            const remote = await hvFetchRemoteBuildVersion();
            const remoteVersion = remote.version;
            const comparison = hvCompareBuildVersions(remoteVersion, localVersion);
            if (comparison > 0) {
                hvShowUpdateBar(remoteVersion);
                if (manual) hvUpdateToast('Đã phát hiện Physics Hub ' + remoteVersion + '. Hệ thống yêu cầu cập nhật.', 'warning');
                return { available: true, localVersion: localVersion, remoteVersion: remoteVersion, source: remote.source };
            }
            if (comparison < 0) throw new Error('Hosting đang trả về phiên bản ' + remoteVersion + ' thấp hơn bản đang chạy ' + localVersion + '. Kiểm tra lại CDN/deploy version.json và index.html.');
            hvUpdVersion = '';
            hvUpdateStoreRequiredVersion('');
            hvUpdateRemove('hvMandatoryUpdateOverlay');
            hvUpdateRemove('hvUpdateBar');
            if (manual) hvUpdateToast('Đã kiểm tra thành công. Bạn đang dùng phiên bản mới nhất ' + localVersion + '.', 'success');
            return { available: false, latest: true, localVersion: localVersion, remoteVersion: remoteVersion, source: remote.source };
        } catch (error) {
            if (hvUpdVersion) hvUpdateEnforce();
            else hvUpdateSetTabState('CHƯA KIỂM TRA ĐƯỢC · v' + localVersion, 'Thử lại', 'error', false);
            if (manual) hvUpdateToast('Kiểm tra cập nhật chưa thành công: ' + String(error && error.message || error), 'warning');
            console.debug('Physics Hub update check skipped:', error && error.message || error);
            return { available: !!hvUpdVersion, error: error, required: !!hvUpdVersion, localVersion: localVersion };
        }
    })();
    hvUpdPromise = request;
    try { return await request; }
    finally { hvUpdPromise = null; hvUpdChecking = false; }
}
function hvWaitForServiceWorker(registration, worker, timeoutMs) {
    if (!worker) return Promise.resolve(false);
    if (worker.state === 'activated') return Promise.resolve(true);
    return new Promise(function (resolve) {
        let finished = false;
        const sw = navigator.serviceWorker;
        const previousController = sw && sw.controller;
        const finish = function (ok) {
            if (finished) return;
            finished = true;
            clearTimeout(timer);
            try { worker.removeEventListener('statechange', onState); } catch (_) {}
            try { sw && sw.removeEventListener('controllerchange', onControllerChange); } catch (_) {}
            resolve(!!ok);
        };
        const requestActivation = function () {
            if (worker.state === 'installed' && registration && registration.waiting === worker) {
                try { worker.postMessage('SKIP_WAITING'); } catch (_) {}
            }
        };
        const onState = function () {
            requestActivation();
            if (worker.state === 'activated') finish(true);
            else if (worker.state === 'redundant') finish(false);
        };
        const onControllerChange = function () {
            if (sw && sw.controller && sw.controller !== previousController) finish(true);
        };
        const timer = setTimeout(function () { finish(worker.state === 'activated'); }, timeoutMs || 15000);
        try { worker.addEventListener('statechange', onState); } catch (_) {}
        try { sw && sw.addEventListener('controllerchange', onControllerChange); } catch (_) {}
        requestActivation();
        onState();
    });
}
async function hvPrepareServiceWorkerUpdate() {
    if (!navigator.serviceWorker || typeof navigator.serviceWorker.getRegistration !== 'function') return { supported: false, activated: false };
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration) return { supported: true, activated: false };
    let foundWorker = registration.waiting || registration.installing || null;
    let resolveFound;
    const found = new Promise(function (resolve) { resolveFound = resolve; });
    const onUpdateFound = function () { foundWorker = registration.installing || registration.waiting || foundWorker; resolveFound(foundWorker); };
    try { registration.addEventListener('updatefound', onUpdateFound); } catch (_) {}
    try { await registration.update(); } catch (_) {}
    if (!foundWorker) {
        let foundTimer = 0;
        await Promise.race([found, new Promise(function (resolve) { foundTimer = setTimeout(function () { resolve(null); }, 2500); })]);
        if (foundTimer) clearTimeout(foundTimer);
        foundWorker = foundWorker || registration.waiting || registration.installing || null;
    }
    try { registration.removeEventListener('updatefound', onUpdateFound); } catch (_) {}
    if (!foundWorker) return { supported: true, activated: false, unchanged: true };
    const activated = await hvWaitForServiceWorker(registration, foundWorker, 15000);
    return { supported: true, activated: activated, workerState: foundWorker.state };
}
async function hvReloadFresh() {
    if (hvUpdateExamActive()) {
        hvUpdateToast('Đang làm bài thi. Bản cập nhật sẽ chờ đến khi em nộp bài.', 'warning');
        hvUpdateEnforce();
        return false;
    }
    if (!hvUpdVersion) {
        const check = await hvCheckUpdate(true, { manual: true });
        if (!check || !check.available) return false;
    }
    try { if (typeof hvDraftSave === 'function') hvDraftSave(); } catch (_) {}
    const bar = document.getElementById('hvUpdateBar');
    const label = bar && bar.querySelector('[data-hv-update-label]');
    const button = bar && bar.querySelector('button');
    if (label) label.textContent = 'ĐANG CHUẨN BỊ CẬP NHẬT · v' + hvUpdVersion;
    if (button) { button.disabled = true; button.textContent = 'Đang tải…'; }
    hvUpdateToast('Đang tải và kích hoạt bản Physics Hub mới…', 'info');
    try {
        await hvPrepareServiceWorkerUpdate();
    } catch (error) { console.warn('Physics Hub service worker update:', error && error.message || error); }
    const target = new URL(location.href);
    target.searchParams.set('_hv_refresh', String(Date.now()));
    target.searchParams.set('_hv_version_probe', String(Date.now()) + '-reload');
    location.replace(target.href);
    return true;
}
window.hvReloadFresh = hvReloadFresh;
window.hvCheckUpdate = hvCheckUpdate;
window.hvShowUpdateBar = hvShowUpdateBar;
window.hvEnforceRequiredUpdate = hvUpdateEnforce;
window.hvCheckUpdateNow = function () { return hvCheckUpdate(true, { manual: true }); };
function hvShowUpdateBar(version) {
    const candidate = String(version || '').trim();
    if (!hvIsBuildVersion(candidate) || hvCompareBuildVersions(candidate, hvGetCurrentBuildVersion()) <= 0) return false;
    hvUpdVersion = candidate;
    hvUpdateStoreRequiredVersion(candidate);
    hvUpdateEnforce();
    return true;
}
// Chỉ giữ tab nổi khi có bản mới hoặc khi việc kiểm tra thất bại; bản mới nhất thì ẩn hoàn toàn.
hvUpdateRestorePending();
setTimeout(function () { hvCheckUpdate(true); }, 900);
setInterval(function () { if (hvUpdVersion) hvUpdateEnforce(); hvCheckUpdate(false); }, 60000);
document.addEventListener('visibilitychange', function () { if (!document.hidden) hvCheckUpdate(true); });
window.addEventListener('online', function () { hvCheckUpdate(true); });
window.addEventListener('hv-exam-submitted', function () { if (hvUpdVersion) hvUpdateEnforce(); });
if (typeof MutationObserver !== 'undefined') {
    try {
        let lastExamState = hvUpdateExamActive();
        const observer = new MutationObserver(function () {
            const active = hvUpdateExamActive();
            if (active !== lastExamState) { lastExamState = active; if (hvUpdVersion) hvUpdateEnforce(); }
        });
        if (document.body) observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        const examRunner = document.getElementById('hvQuizAttempt');
        if (examRunner) observer.observe(examRunner, { attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
    } catch (_) {}
}

/* ----- Thuộc tính bàn phím cho ô đăng nhập (không tự viết hoa / sửa chính tả / thêm dấu cách) ----- */
(function(){
    const set=function(id,attrs){const e=document.getElementById(id);if(!e)return;Object.keys(attrs).forEach(function(k){e.setAttribute(k,attrs[k]);});};
    set('loginEmail',{autocapitalize:'none',autocorrect:'off',spellcheck:'false',autocomplete:'username',inputmode:'text'});
    set('loginPassword',{autocapitalize:'off',autocorrect:'off',spellcheck:'false',autocomplete:'current-password'});
    set('loginRoleCode',{autocapitalize:'characters',autocorrect:'off',spellcheck:'false',autocomplete:'off'});
    set('regTeacherCode',{autocapitalize:'off',autocorrect:'off',spellcheck:'false',autocomplete:'off'});
    set('regStudentClassCode',{autocapitalize:'characters',autocorrect:'off',spellcheck:'false',autocomplete:'off'});
})();

/* =====================================================================
   v4.9.5 · CUỘN ẢO THẬT CHO BẢNG RẤT LỚN + DỰ PHÒNG SAO CHÉP
   ===================================================================== */
function hvVirtualTable(id,threshold){
    const tb=document.getElementById(id);if(!tb)return false;
    const rows=Array.from(tb.children);if(rows.length<threshold)return false;
    rows.forEach(function(r){r.remove();});
    const mk=function(){const tr=document.createElement('tr');tr.innerHTML='<td colspan="99" style="padding:0;border:0;height:0"></td>';return tr;};
    const top=mk(),bot=mk();tb.appendChild(top);tb.appendChild(bot);
    const H=new Array(rows.length).fill(0);let avg=48,s=0,e=0,raf=0;
    const hOf=function(i){return H[i]||avg;};
    const prefix=function(n){let t=0;for(let i=0;i<n;i++)t+=hOf(i);return t;};
    function render(){
        raf=0;const r=tb.getBoundingClientRect(),vh=window.innerHeight;
        const y=Math.max(0,-r.top-300);let acc=0,i=0;while(i<rows.length&&acc+hOf(i)<y){acc+=hOf(i);i++;}
        if(i>=rows.length)i=Math.max(0,rows.length-30);let j=i,span=0;const need=vh+600;while(j<rows.length&&span<need){span+=hOf(j);j++;}
        if(i===s&&j===e&&tb.children.length>2)return;
        for(let k=s;k<e;k++)if(rows[k].parentNode===tb)rows[k].remove();
        s=i;e=j;const frag=document.createDocumentFragment();for(let k=s;k<e;k++)frag.appendChild(rows[k]);tb.insertBefore(frag,bot);
        let sum=0,cnt=0;for(let k=s;k<e;k++){const h=rows[k].offsetHeight;if(h){H[k]=h;sum+=h;cnt++;}}if(cnt)avg=Math.round(sum/cnt)||avg;
        top.firstChild.style.height=prefix(s)+'px';bot.firstChild.style.height=(prefix(rows.length)-prefix(e))+'px';
        const tot=prefix(rows.length);if(Math.abs(tot-(render._tot||tot))>40&&(render._n=(render._n||0)+1)<5){render._tot=tot;onScroll();}else{render._tot=tot;render._n=0;}
    }
    const onScroll=function(){if(!raf)raf=requestAnimationFrame(render);};
    window.addEventListener('scroll',onScroll,{passive:true,capture:true});window.addEventListener('resize',onScroll,{passive:true});
    tb.__hvV={destroy:function(){window.removeEventListener('scroll',onScroll,true);window.removeEventListener('resize',onScroll);if(raf)cancelAnimationFrame(raf);}};
    render();return true;
}
function hvCopyFallback(t){return new Promise(function(res,rej){try{const ta=document.createElement('textarea');ta.value=t;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;top:-1000px;opacity:0';document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();ok?res():rej(new Error('copy failed'));}catch(e){rej(e);}});}
(function(){try{if(!navigator.clipboard||!navigator.clipboard.writeText)return;const w=navigator.clipboard.writeText.bind(navigator.clipboard);navigator.clipboard.writeText=function(t){return w(t).catch(function(){return hvCopyFallback(t);});};}catch(_){}})();

/* =====================================================================
   v4.9.6 · ĐỒNG BỘ TÀI KHOẢN GIÁO VIÊN GIỮA CÁC MÁY (Cloud là gốc)
   ===================================================================== */
function hvCloudErrMsg(e){
    const m=String(e&&e.message||e||'');
    if(/Email not confirmed/i.test(m))return 'Tài khoản đã có trên Cloud nhưng chưa được xác nhận email — quản trị viên cần xác nhận trong Supabase (xem hướng dẫn SQL).';
    if(/Invalid login credentials/i.test(m))return 'Email hoặc mật khẩu không khớp với tài khoản trên Cloud. Nếu tài khoản này chỉ có trên một máy, hãy đăng nhập ở máy đó một lần để hệ thống tự đồng bộ lên Cloud.';
    if(/rate limit|too many/i.test(m))return 'Thử quá nhiều lần — vui lòng chờ ít phút rồi thử lại.';
    if(/fetch|network|timeout/i.test(m))return 'Không kết nối được máy chủ — kiểm tra mạng rồi thử lại.';
    return '';
}
async function hvMigrateLocalTeacher(u,pass,tcode){
    try{
        if(!SupabaseDB.client||!SupabaseDB.online)return {ok:false,why:'offline'};
        const code=(currentUser&&currentUser.teacherCode)||u.teacherCode||(tcode?parseTeacherCode(tcode).teacherCode:'');
        const r=await SupabaseDB.signUpTeacher({email:String(u.email||'').trim().toLowerCase(),password:pass,name:u.name||'Giáo viên',teacherCode:code,school:u.school});
        if(!r||!r.ok){
            const err=String((r&&r.error)||'');
            if(/already (been )?registered|already exists/i.test(err))return {ok:false,why:'exists'};
            return {ok:false,why:'err',msg:err};
        }
        return {ok:true,session:!!(r.data&&r.data.session)||!!r.session};
    }catch(e){return {ok:false,why:'err',msg:String(e&&e.message||e)};}
}
function hvLocalOnlyBar(msg){
    let b=document.getElementById('hvLocalBar');
    if(!b){b=document.createElement('div');b.id='hvLocalBar';b.style.cssText='position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:100085;background:linear-gradient(135deg,#f59e0b,#0891b2);color:#fff;padding:9px 16px;border-radius:14px;font:800 12px Inter,system-ui,sans-serif;box-shadow:0 10px 28px rgba(0,0,0,.35);max-width:94vw;text-align:center;cursor:pointer';b.title='Bấm để ẩn';b.onclick=function(){b.remove();};document.body.appendChild(b);}
    b.textContent='⚠️ '+msg;
}
function hvMigrateToast(mg){
    if(!mg)return;
    if(mg.ok&&mg.session){showToast('Đã đồng bộ tài khoản lên Cloud ✓ — máy khác đăng nhập được với cùng email & mật khẩu.','success');return;}
    if(mg.ok&&!mg.session){hvLocalOnlyBar('Đã tạo tài khoản Cloud nhưng cần xác nhận email (Supabase → Authentication) thì máy khác mới đăng nhập được. Xem hướng dẫn SQL.');return;}
    if(mg.why==='exists'){hvLocalOnlyBar('Email này đã có trên Cloud với MẬT KHẨU KHÁC máy này. Hãy dùng mật khẩu Cloud hoặc nhờ quản trị viên đặt lại mật khẩu (xem hướng dẫn SQL).');return;}
    hvLocalOnlyBar('Đang dùng tài khoản cục bộ — chưa đăng nhập Cloud nên dữ liệu chưa lưu lên Cloud được.'+(mg.msg?' ('+mg.msg+')':''));
}

/* =====================================================================
   v4.9.7 · ĐỔI MẬT KHẨU THẬT TRÊN CLOUD (tự đổi + quản trị viên đặt lại)
   ===================================================================== */
async function handleChangePassword(e){
    e.preventDefault();
    const o=document.getElementById('oldPass').value,n=document.getElementById('newPass').value;
    if(!currentUser){return;}
    if(currentUser.role==='student'||currentUser.role==='parent'){showToast('Tài khoản học sinh/phụ huynh: nhờ giáo viên đổi mật khẩu giúp.','error');return;}
    if(n.length<6){showToast('Mật khẩu mới tối thiểu 6 ký tự','error');return;}
    if(n===o){showToast('Mật khẩu mới phải khác mật khẩu cũ','error');return;}
    const email=String(currentUser.email||'').trim();let cloudOk=false;
    try{
        if(SupabaseDB.online&&SupabaseDB.client){
            let verified=false;
            for(const c of hvCredCandidates(email,o)){const r=await SupabaseDB.client.auth.signInWithPassword({email:c.e,password:c.p});if(!r.error){verified=true;break;}}
            if(verified){
                const u=await SupabaseDB.client.auth.updateUser({password:n});
                if(u.error){showToast('Không đổi được mật khẩu: '+u.error.message,'error');return;}
                cloudOk=true;
            }
        }
        const users=getUsers();const lu=users.find(function(x){return String(x.email||'').toLowerCase()===email.toLowerCase();});
        const localOk=!!(lu&&(lu.password===o||hvCleanCred(lu.password).trim()===hvCleanCred(o).trim()));
        if(!cloudOk&&!localOk){showToast('MK cũ sai!','error');return;}
        if(lu){lu.password=n;saveUsers(users);}
        if(!cloudOk&&localOk&&SupabaseDB.online){try{hvMigrateToast(await hvMigrateLocalTeacher(lu,n,''));}catch(_){}}
        currentUser.password=n;safeSessionSet('hv_current_user',JSON.stringify(currentUser));
        document.getElementById('oldPass').value='';document.getElementById('newPass').value='';
        showToast(cloudOk?'Đổi MK thành công — áp dụng cho mọi máy ✓':'Đổi MK thành công (chỉ trên máy này)!','success');
    }catch(err){showToast('Lỗi đổi mật khẩu: '+(err&&err.message||err),'error');}
}
async function hvAdminTeacherAuth(o){
    if(!o.password||!SupabaseDB.client||!SupabaseDB.online)return;
    const email=String(o.email||'').trim().toLowerCase();
    if(!email)return;
    if(o.ec&&o.hasAuthUser&&o.password===(o.orig||''))return;
    let shouldSignUp=!o.hasAuthUser;
    if(!shouldSignUp){
        const r=await SupabaseDB.client.rpc('hv_admin_set_password',{p_email:email,p_password:o.password});
        if(!r.error){showToast('Đã đổi mật khẩu giáo viên trên Cloud ✓','success');return;}
        const m=String(r.error.message||'');
        if(/Không tìm thấy tài khoản/i.test(m)){
            shouldSignUp=true;
        }else if(/PGRST202|Could not find the function|does not exist/i.test(m)){
            showToast('Cloud chưa có hàm đặt lại mật khẩu — hãy chạy lại tệp supabase_setup.sql','error');return;
        }else if(/quản trị viên/i.test(m)){
            showToast('Tài khoản admin chưa có quyền "superadmin" trên Cloud — xem hướng dẫn SQL','error');return;
        }else{
            showToast('Không đổi được mật khẩu trên Cloud: '+m,'error');return;
        }
    }
    if(shouldSignUp){
        try{
            const sbUrl=(typeof SupabaseDB.getUrl==='function'?SupabaseDB.getUrl():'')||SupabaseDB.client.supabaseUrl||'';
            const sbKey=(typeof SupabaseDB.getKey==='function'?SupabaseDB.getKey():'')||SupabaseDB.client.supabaseKey||'';
            if(!sbUrl||!sbKey){showToast('Thiếu cấu hình URL/Key Supabase để tạo tài khoản Cloud.','error');return;}
            const mk=window.supabase.createClient(sbUrl,sbKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
            const s=await mk.auth.signUp({email,password:o.password,options:{data:{full_name:o.name,role:String(o.code||'').toLowerCase()==='bogiaoduc'?'superadmin':'teacher',teacher_code:o.code,school:o.school}}});
            if(s.error){
                if(/already registered|already exists/i.test(String(s.error.message||''))){
                    const r2=await SupabaseDB.client.rpc('hv_admin_set_password',{p_email:email,p_password:o.password});
                    if(!r2.error){showToast('Tài khoản đã có trên Cloud, đã đồng bộ mật khẩu mới ✓','success');return;}
                }
                showToast('Không tạo được tài khoản Cloud: '+s.error.message,'error');return;
            }
            if(s.data&&s.data.user){
                const teacherRole=String(o.code||'').toLowerCase()==='bogiaoduc'?'superadmin':'teacher';
                const up=await SupabaseDB.client.from('profiles').upsert([{id:s.data.user.id,email,full_name:o.name,role:teacherRole,teacher_code:o.code,school:o.school||'THCS & THPT Vĩnh Hòa'}],{onConflict:'id'});
                if(up.error)console.warn('profiles upsert',up.error);
            }
            showToast('Đã tạo tài khoản Cloud cho giáo viên ✓','success');
        }catch(err){showToast('Không tạo được tài khoản Cloud: '+(err&&err.message||err),'error');}
    }
}
