/* Physics Hub – Service Worker 6.2.5.30 (giới hạn cache, hạn dùng TTL, Navigation Preload, Background Sync) */
const VERSION = 'hv-6.2.5.30';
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
  './css/09-intro.css?v=91aab36a',
  './css/10-focus-login.css?v=c667d3f4',
  './css/11-perf-modern.css?v=bddbb8d0',
  './css/12-smooth.css?v=a42d02fa',
  './css/13-device-adaptive.css?v=61bdc412',
  './js/core/01-boot.js?v=204d9dfa',
  './js/core/02-storage-sound-theme.js?v=691c941b',
  './js/core/03-supabase.js?v=a139ddc4',
  './js/core/04-ai-auth.js?v=bea353f1',
  './js/core/05-ui-realtime-intro.js?v=f2184599',
  './js/pages/10-nav-tabs.js?v=69604aad',
  './js/pages/11-student-submit.js?v=5826cc01',
  './js/pages/12-teacher-assignments.js?v=4925d9ca',
  './js/pages/13-classes-accounts.js?v=bb0efc59',
  './js/pages/14-grading.js?v=5eb6d7f0',
  './js/pages/15-dashboard-khbd.js?v=2011617a',
  './js/pages/16-import-admin.js?v=f3fec578',
  './js/pages/17-library-chat.js?v=4738a69d',
  './js/pages/18-anticheat-exam.js?v=c5895f5d',
  './js/pages/19-games-voice.js?v=45a5c2f2',
  './js/pages/20-social.js?v=1437c2b3',
  './js/pages/21-analytics.js?v=b00f25f2',
  './js/pages/22-landing-init.js?v=66e34f91',
  './js/features/30-community.js?v=8d53b141',
  './js/features/31-feedback-pwa.js?v=92633e27',
  './js/features/32-effects-landing.js?v=18a0b142',
  './js/features/33-accounts-session.js?v=dd4e1e3e',
  './js/features/34-materials.js?v=d4492f32',
  './js/features/35-hubs.js?v=8a47b8de',
  './js/features/36-realtime-assignments.js?v=9ac0ba45',
  './js/features/37-workspace-worklog.js?v=0ab78b4f',
  './js/features/38-focus-timer.js?v=0088b0e7',
  './js/features/39-perf-extras.js?v=d814ede4',
  './js/features/40-modern-apis.js?v=6890b5fe',
  './js/features/41-login-sync-password.js?v=07f84e52',
  './js/features/42-gpu-bg.js?v=fc26e278',
  './js/features/43-device-runtime.js?v=7c00fc85',
  './js/features/44-motion-system.js?v=4d7b382f',
  './js/features/45-platform-upgrade.js?v=405e172f',
  './js/features/46-exam-workflow.js?v=fcc69082',
  './js/features/47-assignment-exam-sync.js?v=de54a009',
  './js/features/48-import-format-adapters.js?v=a74409c4',
  './js/core/99-sw-register.js?v=db93564c'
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
  else if (d === 'CLEAR_CACHES') e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }));
  else if (d === 'TRIM') e.waitUntil(trim(ASSET_CACHE, MAX_ASSETS));
});

// Background Sync: báo cho trang đang mở đẩy hàng đợi nhật ký làm bài
self.addEventListener('sync', function (e) {
  if (e.tag === 'hv-wl') {
    e.waitUntil(self.clients.matchAll({ includeUncontrolled: true }).then(function (cs) {
      cs.forEach(function (c) { c.postMessage({ t: 'flush' }); });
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
