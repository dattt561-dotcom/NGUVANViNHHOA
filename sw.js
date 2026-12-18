/* Physics Hub – Service Worker 6.2.5.61 (student username auth / multi-class assignments) */
const VERSION = 'hv-6.2.5.61';
const SHELL_CACHE = 'hv-shell-' + VERSION;
const ASSET_CACHE = 'hv-assets-' + VERSION;
const SHELL = [
  './', './index.html',
  './css/01-base.css?v=d4ded4c6',
  './css/02-responsive.css?v=49c343b5',
  './css/03-dark-a11y.css?v=0f490665',
  './css/04-community.css?v=7bdc4cd0',
  './css/05-effects.css?v=e687857c',
  './css/06-materials.css?v=bfd614ee',
  './css/07-hubs.css?v=7d5eac43',
  './css/08-workspace.css?v=e0e9e49e',
  './css/09-intro.css?v=46ba7009',
  './css/10-focus-login.css?v=3f4ccf00',
  './css/11-perf-modern.css?v=4224f7ee',
  './css/12-smooth.css?v=e4cb5261',
  './css/13-device-adaptive.css?v=7d796dc1',
  './css/14-exam-editor.css?v=fba86e13',
  './css/15-question-bank.css?v=37642b67',
  './css/16-physics-formula-library.css?v=c9c1db04',
  './css/17-thcs-essay-physics-keyboard.css?v=ee0a7490',
  './css/18-auth-qr-ai-workflow.css?v=a40794a4',
  './js/core/01-boot.js?v=4e352471',
  './js/core/02-storage-sound-theme.js?v=4d39fdf3',
  './js/core/03-supabase.js?v=56ff48e7',
  './js/core/04-ai-auth.js?v=1c32c718',
  './js/core/05-ui-realtime-intro.js?v=ca8fc43b',
  './js/pages/10-nav-tabs.js?v=6a0869c8',
  './js/pages/11-student-submit.js?v=2500f264',
  './js/pages/12-teacher-assignments.js?v=84e87a5f',
  './js/pages/13-classes-accounts.js?v=fc2ea4ef',
  './js/pages/14-grading.js?v=822c32fb',
  './js/pages/15-dashboard-khbd.js?v=b6479c85',
  './js/pages/16-import-admin.js?v=a64b08ff',
  './js/pages/17-library-chat.js?v=9d8e5d8d',
  './js/pages/18-anticheat-exam.js?v=89a57315',
  './js/pages/19-games-voice.js?v=bb802596',
  './js/pages/20-social.js?v=9d70ca29',
  './js/pages/21-analytics.js?v=6b4e89e4',
  './js/pages/22-landing-init.js?v=a59857a0',
  './js/features/30-community.js?v=18a006e6',
  './js/features/31-feedback-pwa.js?v=2160661c',
  './js/features/32-effects-landing.js?v=ccb570c8',
  './js/features/33-accounts-session.js?v=864f5dfd',
  './js/features/34-materials.js?v=c0920162',
  './js/features/35-hubs.js?v=cedbf2ec',
  './js/features/36-realtime-assignments.js?v=553b308b',
  './js/features/37-workspace-worklog.js?v=8f8b0e04',
  './js/features/38-focus-timer.js?v=635bb766',
  './js/features/39-perf-extras.js?v=d46a92e2',
  './js/features/40-modern-apis.js?v=8379ca06',
  './js/features/41-login-sync-password.js?v=bb4a10af',
  './js/features/42-gpu-bg.js?v=34a367cd',
  './js/features/43-device-runtime.js?v=b23c6bbc',
  './js/features/44-motion-system.js?v=d94998d0',
  './js/features/45-platform-upgrade.js?v=71219f5f',
  './js/features/46-exam-workflow.js?v=44019c15',
  './js/features/47-assignment-exam-sync.js?v=7a5e7875',
  './js/features/48-import-format-adapters.js?v=857be431',
  './js/features/49-exam-submit-queue.js?v=b110050b',
  './js/features/50-exam-editor-matrix-export.js?v=9822fb7a',
  './js/features/51-audio-listening.js?v=39b9c34e',
  './js/features/52-document-intelligence.js?v=4d85e5f4',
  './js/features/53-teacher-question-bank.js?v=29e698c5',
  './js/features/54-cycle-aware-repair.js?v=c9b7df91',
  './js/features/55-answer-key-context-bridge.js?v=8016556a',
  './js/features/56-mtef-equation-integrity.js?v=6348d58b',
  './js/features/57-physics-formula-library.js?v=792453ad',
  './js/features/58-thcs-essay-physics-keyboard.js?v=0e32d4c1',
  './js/features/59-auth-qr-attempt-ai.js?v=4b88e3e9',
  './js/features/60-teacher-pro-analytics.js?v=82a40f5a',
  './js/features/61-student-multiclass-runtime.js?v=a72cdf2d',
  './js/core/99-sw-register.js?v=0239a53e'
];
const MAX_ASSETS = 80;                    // số tệp tối đa trong cache tài nguyên
const TTL = 7 * 24 * 3600 * 1000;         // hạn dùng cache tài nguyên: 7 ngày

const NEVER_CACHE = ['supabase.co', 'supabase.in', 'generativelanguage.googleapis.com', 'api.anthropic.com', 'api.openai.com', 'api.deepseek.com', 'api.groq.com', 'api.mistral.ai', 'openrouter.ai', 'meet.google.com'];
const STATIC_HOSTS = ['cdn.tailwindcss.com', 'cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(SHELL_CACHE).then(function (c) {
      return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () {}); }));
    }).then(function () { return true; }) // Keep the new worker waiting; the page applies it only after the learner confirms.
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

  // Version probes must reach the origin/CDN and must not create one cache entry per nonce.
  if (url.searchParams.has('_hv_version_probe') || /(?:^|\/)version\.json$/i.test(url.pathname)) return;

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
