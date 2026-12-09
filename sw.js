/* KHTN HUB – Service Worker 6.0 (giới hạn cache, hạn dùng TTL, Navigation Preload, Background Sync) */
const VERSION = 'hv-6.0.0-r2';
const SHELL_CACHE = 'hv-shell-' + VERSION;
const ASSET_CACHE = 'hv-assets-' + VERSION;
const SHELL = [
  './', './index.html',
  './css/01-base.css?v=66a9e11e9e',
  './css/02-responsive.css?v=404273b695',
  './css/03-dark-a11y.css?v=16262b42bc',
  './css/04-community.css?v=c3e37fb13a',
  './css/05-effects.css?v=6f7f5190f4',
  './css/06-materials.css?v=5d66b7d9eb',
  './css/07-hubs.css?v=957321dc58',
  './css/08-workspace.css?v=d7adacc23b',
  './css/09-intro.css?v=16b4d71a50',
  './css/10-focus-login.css?v=be88e3b6f9',
  './css/11-perf-modern.css?v=0484cb4be5',
  './css/12-smooth.css?v=5387d13f5c',
  './css/13-device-adaptive.css?v=f00caa9305',
  './js/core/01-boot.js?v=3c79fe9544',
  './js/core/02-storage-sound-theme.js?v=5568cd525f',
  './js/core/03-supabase.js?v=ea121fdf1c',
  './js/core/04-ai-auth.js?v=9bf4a57dac',
  './js/core/05-ui-realtime-intro.js?v=31eae23362',
  './js/pages/10-nav-tabs.js?v=0231c8ab6e',
  './js/pages/11-student-submit.js?v=1a79a2668b',
  './js/pages/12-teacher-assignments.js?v=24dd0a4b21',
  './js/pages/13-classes-accounts.js?v=3015d581f0',
  './js/pages/14-grading.js?v=cde060bb87',
  './js/pages/15-dashboard-khbd.js?v=400250d5c6',
  './js/pages/16-import-admin.js?v=33f3a19120',
  './js/pages/17-library-chat.js?v=d6bb9ea013',
  './js/pages/18-anticheat-exam.js?v=0fe4e062c7',
  './js/pages/19-games-voice.js?v=ddf9f9ff37',
  './js/pages/20-social.js?v=9575e03d86',
  './js/pages/21-analytics.js?v=02654bbe07',
  './js/pages/22-landing-init.js?v=edc7966627',
  './js/features/30-community.js?v=4f292b7ffe',
  './js/features/31-feedback-pwa.js?v=e91dbf918b',
  './js/features/32-effects-landing.js?v=9ec1512cf4',
  './js/features/33-accounts-session.js?v=65f6581f0c',
  './js/features/34-materials.js?v=afb19b47bc',
  './js/features/35-hubs.js?v=cd86ef2769',
  './js/features/36-realtime-assignments.js?v=e4a6b18256',
  './js/features/37-workspace-worklog.js?v=c800253df0',
  './js/features/38-focus-timer.js?v=4c13886c39',
  './js/features/39-perf-extras.js?v=1c5ca42226',
  './js/features/40-modern-apis.js?v=7d6dd45d72',
  './js/features/41-login-sync-password.js?v=b1ab31ca89',
  './js/features/42-gpu-bg.js?v=48d869eb5d',
  './js/features/43-device-runtime.js?v=b812d7568b',
  './js/features/44-motion-system.js?v=6348c49d8a',
  './js/features/45-platform-upgrade.js?v=110a392bbd',
  './js/core/99-sw-register.js?v=8d7bc1559c'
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
