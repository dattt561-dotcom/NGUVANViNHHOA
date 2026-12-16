/* Physics Hub – Service Worker 6.2.5.52 (auth, QR, attempt policy and AI proxy) */
const VERSION = 'hv-6.2.5.52';
const SHELL_CACHE = 'hv-shell-' + VERSION;
const ASSET_CACHE = 'hv-assets-' + VERSION;
const SHELL = [
  './', './index.html',
  './css/01-base.css?v=24dfa947',
  './css/02-responsive.css?v=f23fb384',
  './css/03-dark-a11y.css?v=6e981a31',
  './css/04-community.css?v=df5ee867',
  './css/05-effects.css?v=4535cb8d',
  './css/06-materials.css?v=ec65457f',
  './css/07-hubs.css?v=39adb494',
  './css/08-workspace.css?v=bf0144fc',
  './css/09-intro.css?v=5a61154f',
  './css/10-focus-login.css?v=c667d3f4',
  './css/11-perf-modern.css?v=bddbb8d0',
  './css/12-smooth.css?v=2d569543',
  './css/13-device-adaptive.css?v=f547301b',
  './css/14-exam-editor.css?v=6ce29dc6',
  './css/15-question-bank.css?v=c7793830',
  './css/16-physics-formula-library.css?v=f18a0807',
  './css/17-thcs-essay-physics-keyboard.css?v=bda20eb6',
  './css/18-auth-qr-ai-workflow.css?v=a79dcd31',
  './js/core/01-boot.js?v=4deb6ea5',
  './js/core/02-storage-sound-theme.js?v=691c941b',
  './js/core/03-supabase.js?v=5fac5bdf',
  './js/core/04-ai-auth.js?v=06e154ff',
  './js/core/05-ui-realtime-intro.js?v=6fc4b184',
  './js/pages/10-nav-tabs.js?v=5086b466',
  './js/pages/11-student-submit.js?v=cfbc08bf',
  './js/pages/12-teacher-assignments.js?v=da7549b6',
  './js/pages/13-classes-accounts.js?v=c6e8a15b',
  './js/pages/14-grading.js?v=f4a7ae0d',
  './js/pages/15-dashboard-khbd.js?v=07793b85',
  './js/pages/16-import-admin.js?v=50e64962',
  './js/pages/17-library-chat.js?v=73dc79d6',
  './js/pages/18-anticheat-exam.js?v=c3da9789',
  './js/pages/19-games-voice.js?v=d70bfba6',
  './js/pages/20-social.js?v=324769d9',
  './js/pages/21-analytics.js?v=2934c597',
  './js/pages/22-landing-init.js?v=509d1a03',
  './js/features/30-community.js?v=e2ecd50c',
  './js/features/31-feedback-pwa.js?v=342e79af',
  './js/features/32-effects-landing.js?v=2159fdd7',
  './js/features/33-accounts-session.js?v=dd4e1e3e',
  './js/features/34-materials.js?v=eccd08ef',
  './js/features/35-hubs.js?v=99ea2c70',
  './js/features/36-realtime-assignments.js?v=9ac0ba45',
  './js/features/37-workspace-worklog.js?v=0ab78b4f',
  './js/features/38-focus-timer.js?v=0088b0e7',
  './js/features/39-perf-extras.js?v=d814ede4',
  './js/features/40-modern-apis.js?v=6890b5fe',
  './js/features/41-login-sync-password.js?v=4c38a32b',
  './js/features/42-gpu-bg.js?v=fc26e278',
  './js/features/43-device-runtime.js?v=a0d9ef4b',
  './js/features/44-motion-system.js?v=eceef89a',
  './js/features/45-platform-upgrade.js?v=20aac875',
  './js/features/46-exam-workflow.js?v=e18585cb',
  './js/features/47-assignment-exam-sync.js?v=526d5477',
  './js/features/48-import-format-adapters.js?v=bbf11e01',
  './js/features/49-exam-submit-queue.js?v=13de384b',
  './js/features/50-exam-editor-matrix-export.js?v=16146e9e',
  './js/features/51-audio-listening.js?v=118b1790',
  './js/features/52-document-intelligence.js?v=05a53442',
  './js/features/53-teacher-question-bank.js?v=15779f9e',
  './js/features/54-cycle-aware-repair.js?v=390ab1c9',
  './js/features/55-answer-key-context-bridge.js?v=d5a2c075',
  './js/features/56-mtef-equation-integrity.js?v=960ad9d2',
  './js/features/57-physics-formula-library.js?v=26cc0bb9',
  './js/features/58-thcs-essay-physics-keyboard.js?v=6905615f',
  './js/features/59-auth-qr-attempt-ai.js?v=3c80aae8',
  './js/features/60-teacher-pro-analytics.js?v=449e0ed9',
  './js/core/99-sw-register.js?v=8e2c555f'
];
const MAX_ASSETS = 80;                    // số tệp tối đa trong cache tài nguyên
const TTL = 7 * 24 * 3600 * 1000;         // hạn dùng cache tài nguyên: 7 ngày

const NEVER_CACHE = ['supabase.co', 'supabase.in', 'generativelanguage.googleapis.com', 'api.anthropic.com', 'api.openai.com', 'api.deepseek.com', 'api.groq.com', 'api.mistral.ai', 'openrouter.ai', 'meet.google.com'];
const STATIC_HOSTS = ['cdn.tailwindcss.com', 'cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(SHELL_CACHE).then(function (c) {
      return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () {}); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    const keys = await caches.keys();
    await Promise.all(keys.filter(function (k) {
      return (k.indexOf('hv-shell-') === 0 && k !== SHELL_CACHE) || (k.indexOf('hv-assets-') === 0 && k !== ASSET_CACHE);
    }).map(function (k) { return caches.delete(k); }));
    if (self.registration.navigationPreload) { try { await self.registration.navigationPreload.enable(); } catch (_) {} }
    await self.clients.claim();
  })());
});

self.addEventListener('message', function (e) {
  const d = e.data;
  if (d === 'SKIP_WAITING') self.skipWaiting();
  else if (d === 'CLEAR_CACHES') e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('hv-shell-') === 0 || k.indexOf('hv-assets-') === 0; }).map(function (k) { return caches.delete(k); })); }));
  else if (d === 'TRIM') e.waitUntil(trim(ASSET_CACHE, MAX_ASSETS));
});

// Background Sync: báo cho trang đang mở đẩy hàng đợi nhật ký làm bài
self.addEventListener('sync', function (e) {
  if (e.tag === 'hv-wl') {
    e.waitUntil(self.clients.matchAll({ includeUncontrolled: true }).then(function (cs) {
      cs.forEach(function (c) { c.postMessage({ t: 'flush' }); });
    }));
  } else if (e.tag === 'hv-exam-submissions') {
    // Submission payloads live in IndexedDB; an authenticated page performs the RPC.
    // The worker never stores/replays Supabase or student session credentials.
    e.waitUntil(self.clients.matchAll({ includeUncontrolled: true }).then(function (cs) {
      cs.forEach(function (c) { c.postMessage({ t: 'flush-exam-submissions' }); });
    }));
  }
});

async function trim(name, max) {
  const c = await caches.open(name);
  const keys = await c.keys();
  for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]);
}


// Truyền phản hồi dạng dòng (ReadableStream) từ cache để trang bắt đầu dựng sớm khi ngoại tuyến
function streamResponse(res) {
  if (!res || !res.body || typeof ReadableStream === 'undefined') return res;
  const reader = res.body.getReader();
  const rs = new ReadableStream({
    async pull(c) { const r = await reader.read(); if (r.done) c.close(); else c.enqueue(r.value); },
    cancel() { try { reader.cancel(); } catch (_) {} }
  });
  return new Response(rs, { status: res.status, statusText: res.statusText, headers: res.headers });
}

async function stamp(res) {
  if (!res || res.type === 'opaque' || !res.ok) return res;
  const h = new Headers(res.headers);
  h.set('x-hv-ts', String(Date.now()));
  const body = await res.clone().blob();
  return new Response(body, { status: res.status, statusText: res.statusText, headers: h });
}

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (_) { return; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (NEVER_CACHE.some(function (h) { return url.hostname.indexOf(h) !== -1; })) return;

  // Trang HTML: mạng trước (có Navigation Preload), mất mạng mới dùng cache
  if (req.mode === 'navigate') {
    e.respondWith((async function () {
      try {
        const pre = await e.preloadResponse;
        const res = pre || await fetch(req);
        if (res && res.ok) { const copy = res.clone(); caches.open(SHELL_CACHE).then(function (c) { c.put('./', copy); }); }
        return res;
      } catch (_) {
        return streamResponse((await caches.match(req)) || (await caches.match('./')) || (await caches.match('./index.html')));
      }
    })());
    return;
  }

  // Thư viện CDN / font: stale-while-revalidate có hạn dùng + giới hạn dung lượng
  if (STATIC_HOSTS.indexOf(url.hostname) !== -1) {
    e.respondWith((async function () {
      const c = await caches.open(ASSET_CACHE);
      const hit = await c.match(req);
      const fresh = function () {
        return fetch(req).then(async function (res) {
          if (res && (res.ok || res.type === 'opaque')) { c.put(req, await stamp(res.clone())).then(function () { return trim(ASSET_CACHE, MAX_ASSETS); }).catch(function () {}); }
          return res;
        });
      };
      if (hit) {
        const ts = Number(hit.headers.get('x-hv-ts') || 0);
        if (ts && Date.now() - ts > TTL) { try { return await fresh(); } catch (_) { return hit; } }
        fresh().catch(function () {});
        return hit;
      }
      return fresh();
    })());
    return;
  }

  // CSS/JS đã đóng dấu phiên bản (?v=mã băm): cache trước, nội dung không đổi nếu URL không đổi
  if (url.origin === self.location.origin && /\/(css|js)\//.test(url.pathname) && url.search.indexOf('v=') !== -1) {
    e.respondWith(caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        if (res && res.ok) { const copy = res.clone(); caches.open(SHELL_CACHE).then(function (c) { c.put(req, copy); }); }
        return res;
      });
    }));
    return;
  }

  // Tệp cùng origin khác: mạng trước
  if (url.origin === self.location.origin) {
    e.respondWith(fetch(req).then(function (res) {
      if (res && res.ok) { const copy = res.clone(); caches.open(SHELL_CACHE).then(function (c) { c.put(req, copy); }); }
      return res;
    }).catch(function () { return caches.match(req); }));
  }
});
