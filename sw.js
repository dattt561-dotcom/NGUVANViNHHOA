/* Physics Hub – Service Worker 6.2.5.46 (auth, QR, attempt policy and AI proxy) */
const VERSION = 'hv-6.2.5.51-sw-hardened';
const SHELL_CACHE = 'hv-shell-' + VERSION;
const ASSET_CACHE = 'hv-assets-' + VERSION;
const SHELL = [
  './', './index.html',
  './css/01-base.css?v=315c7a3b',
  './css/02-responsive.css?v=404273b6',
  './css/03-dark-a11y.css?v=91be8101',
  './css/04-community.css?v=c3e37fb1',
  './css/05-effects.css?v=6f7f5190',
  './css/06-materials.css?v=5d66b7d9',
  './css/07-hubs.css?v=957321dc',
  './css/08-workspace.css?v=d7adacc2',
  './css/09-intro.css?v=c0223db1',
  './css/10-focus-login.css?v=be88e3b6',
  './css/11-perf-modern.css?v=0484cb4b',
  './css/12-smooth.css?v=94908a8d',
  './css/13-device-adaptive.css?v=fe139b7c',
  './css/14-exam-editor.css?v=4d263c39',
  './css/15-question-bank.css?v=cc208928',
  './css/16-physics-formula-library.css?v=5da56986',
  './css/17-thcs-essay-physics-keyboard.css?v=79407637',
  './css/18-auth-qr-ai-workflow.css?v=2b928dbb',
  './js/core/01-boot.js?v=61796a45',
  './js/core/02-storage-sound-theme.js?v=192c4229',
  './js/core/03-supabase.js?v=ab832cd2',
  './js/core/04-ai-auth.js?v=0826a720',
  './js/core/05-ui-realtime-intro.js?v=89e1441c',
  './js/pages/10-nav-tabs.js?v=1f52a45b',
  './js/pages/11-student-submit.js?v=ee87fbd7',
  './js/pages/12-teacher-assignments.js?v=86ba6b77',
  './js/pages/13-classes-accounts.js?v=d0ed8c9e',
  './js/pages/14-grading.js?v=6a6cf54e',
  './js/pages/15-dashboard-khbd.js?v=98b2b7d4',
  './js/pages/16-import-admin.js?v=a0ff5d4d',
  './js/pages/17-library-chat.js?v=528f1f4b',
  './js/pages/18-anticheat-exam.js?v=da4bae1b',
  './js/pages/19-games-voice.js?v=9bec8342',
  './js/pages/20-social.js?v=2e68673c',
  './js/pages/21-analytics.js?v=a1dfa58e',
  './js/pages/22-landing-init.js?v=01fc55fe',
  './js/features/30-community.js?v=11516a54',
  './js/features/31-feedback-pwa.js?v=a9126671',
  './js/features/32-effects-landing.js?v=17634f2e',
  './js/features/33-accounts-session.js?v=f0f513cb',
  './js/features/34-materials.js?v=841b86fa',
  './js/features/35-hubs.js?v=e9e1bd34',
  './js/features/36-realtime-assignments.js?v=e4a6b182',
  './js/features/37-workspace-worklog.js?v=2fdfd3d9',
  './js/features/38-focus-timer.js?v=d49e2108',
  './js/features/39-perf-extras.js?v=1c5ca422',
  './js/features/40-modern-apis.js?v=bc8e8def',
  './js/features/41-login-sync-password.js?v=64dba54a',
  './js/features/42-gpu-bg.js?v=48d869eb',
  './js/features/43-device-runtime.js?v=24f38187',
  './js/features/44-motion-system.js?v=db8d4ab3',
  './js/features/45-platform-upgrade.js?v=eb0e4cf9',
  './js/features/46-exam-workflow.js?v=3c794e81',
  './js/features/47-assignment-exam-sync.js?v=29ce2cb9',
  './js/features/48-import-format-adapters.js?v=e29e6af0',
  './js/features/49-exam-submit-queue.js?v=1823efcb',
  './js/features/50-exam-editor-matrix-export.js?v=9821bd9e',
  './js/features/51-audio-listening.js?v=61082e7e',
  './js/features/52-document-intelligence.js?v=06ce0fe8',
  './js/features/53-teacher-question-bank.js?v=0cc95972',
  './js/features/54-cycle-aware-repair.js?v=403a9b8a',
  './js/features/55-answer-key-context-bridge.js?v=b992f2f3',
  './js/features/56-mtef-equation-integrity.js?v=a6ff01ef',
  './js/features/57-physics-formula-library.js?v=3ac0995a',
  './js/features/58-thcs-essay-physics-keyboard.js?v=b5a2022c',
  './js/features/59-auth-qr-attempt-ai.js?v=9dab377b',
  './js/features/60-teacher-pro-analytics.js?v=c7fe84c2',
  './js/core/99-sw-register.js?v=ea9d0d23'
];
const MAX_ASSETS = 80;                    // số tệp tối đa trong cache tài nguyên
const TTL = 7 * 24 * 3600 * 1000;         // hạn dùng cache tài nguyên: 7 ngày

const NEVER_CACHE = ['supabase.co', 'supabase.in', 'generativelanguage.googleapis.com', 'api.anthropic.com', 'api.openai.com', 'api.deepseek.com', 'api.groq.com', 'api.mistral.ai', 'openrouter.ai', 'meet.google.com'];
const STATIC_HOSTS = ['cdn.tailwindcss.com', 'cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', function (e) {
  e.waitUntil((async function () {
    try {
      const c = await caches.open(SHELL_CACHE);
      // Precache HTML with cache:'no-store' first, then batch shell assets gently
      await Promise.all(['./', './index.html'].map(async function (u) {
        try {
          const r = await fetch(u, { cache: 'no-store' });
          if (r && r.ok) await c.put(u, r);
        } catch (_) {}
      }));
      for (let i = 0; i < SHELL.length; i += 8) {
        const batch = SHELL.slice(i, i + 8).filter(function (u) { return u !== './' && u !== './index.html'; });
        await Promise.all(batch.map(function (u) {
          return fetch(u, { cache: 'no-cache' }).then(function (r) {
            if (r && r.ok) return c.put(u, r);
          }).catch(function () {});
        }));
      }
    } catch (_) {}
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    const keys = await caches.keys();
    await Promise.all(keys.filter(function (k) {
      return k !== SHELL_CACHE && k !== ASSET_CACHE;
    }).map(function (k) { return caches.delete(k); }));
    if (self.registration.navigationPreload) { try { await self.registration.navigationPreload.disable(); } catch (_) {} }
    await self.clients.claim();
    try {
      const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      cs.forEach(function (client) { client.postMessage({ t: 'sw-updated', version: VERSION }); });
    } catch (_) {}
  })());
});

self.addEventListener('message', function (e) {
  const d = e.data;
  if (d === 'SKIP_WAITING') self.skipWaiting();
  else if (d === 'CLEAR_CACHES') e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }));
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

  // Trang HTML: luôn bypass HTTP cache (no-store) để nhận bản mới nhất ngay, mất mạng mới dùng cache
  if (req.mode === 'navigate' || (url.origin === self.location.origin && (url.pathname === '/' || /\/index\.html$/i.test(url.pathname)))) {
    e.respondWith((async function () {
      try {
        const res = await fetch(new Request(req.url, { cache: 'no-store', credentials: 'same-origin' }));
        if (res && res.ok) {
          const c1 = res.clone(), c2 = res.clone();
          caches.open(SHELL_CACHE).then(function (c) { c.put('./', c1); c.put('./index.html', c2); }).catch(function () {});
        }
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

  // Tệp cùng origin khác (không có ?v=): mạng trước với no-store
  if (url.origin === self.location.origin) {
    e.respondWith(fetch(req, { cache: 'no-store' }).then(function (res) {
      if (res && res.ok) { const copy = res.clone(); caches.open(SHELL_CACHE).then(function (c) { c.put(req, copy); }); }
      return res;
    }).catch(function () { return caches.match(req); }));
  }
});
