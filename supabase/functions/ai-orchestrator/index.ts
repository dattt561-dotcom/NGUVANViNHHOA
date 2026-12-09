// KHTN HUB AI Orchestrator — Supabase Edge Function
// Provider keys stay in Supabase Function Secrets; never put them in the browser bundle.
const PROVIDERS = ['openai', 'anthropic', 'gemini', 'deepseek', 'groq', 'mistral', 'openrouter'] as const;
type Provider = typeof PROVIDERS[number];
type Msg = { role: 'user' | 'assistant'; content: string };
const breaker = new Map<string, { failures: number; until: number }>();

function env(name: string, fallback = ''): string { return (Deno.env.get(name) || fallback).trim(); }
function json(data: unknown, status = 200, origin = '*') {
  return new Response(JSON.stringify(data), { status, headers: {
    'content-type': 'application/json; charset=utf-8',
    'access-control-allow-origin': origin,
    'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info, x-hv-session',
    'access-control-allow-methods': 'POST, OPTIONS',
    'vary': 'Origin'
  }});
}
function allowedOrigin(req: Request): string {
  const origin = req.headers.get('origin') || '*';
  const allowed = env('AI_ALLOWED_ORIGINS', 'https://bare-fuchsia-bs8iza5h.edgeone.dev').split(',').map(x => x.trim()).filter(Boolean);
  if (allowed.includes('*')) return '*';
  return allowed.includes(origin) ? origin : '';
}
function str(v: unknown, max = 50000): string { return typeof v === 'string' ? v.slice(0, max) : ''; }
function normalizeMessages(input: unknown): Msg[] {
  if (!Array.isArray(input)) return [];
  return input.slice(-24).map((m: any): Msg => ({
    role: (m?.role === 'assistant' || m?.role === 'model' ? 'assistant' : 'user') as Msg['role'],
    content: str(m?.content || m?.text, 18000)
  })).filter(m => m.content.trim());
}
function modelFor(provider: Provider): string { return env(provider.toUpperCase() + '_MODEL'); }
function keyFor(provider: Provider): string { return env(provider.toUpperCase() + '_API_KEY'); }
function configured(provider: Provider): boolean { return !!(keyFor(provider) && modelFor(provider)); }
function routeOrder(task: string, preferred: unknown): Provider[] {
  const taskKey = 'AI_PROVIDER_ORDER_' + task.toUpperCase().replace(/[^A-Z0-9]/g, '_');
  const server = env(taskKey, env('AI_PROVIDER_ORDER', PROVIDERS.join(',')))
    .split(',').map(x => x.trim().toLowerCase()).filter((x): x is Provider => PROVIDERS.includes(x as Provider));
  const allowClient = env('AI_ALLOW_CLIENT_ORDER', 'false').toLowerCase() === 'true';
  const client = allowClient && Array.isArray(preferred)
    ? preferred.map(x => String(x).toLowerCase()).filter((x): x is Provider => PROVIDERS.includes(x as Provider)) : [];
  const order = client.length ? client.concat(server) : server;
  return [...new Set(order)].filter(configured);
}
function extractOpenAI(data: any): string {
  const c = data?.choices?.[0]?.message?.content;
  if (typeof c === 'string') return c.trim();
  if (Array.isArray(c)) return c.map((x: any) => x?.text || '').join('').trim();
  return '';
}
async function fetchJson(url: string, init: RequestInit, timeoutMs = 15000): Promise<any> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const message = data?.error?.message || data?.message || `HTTP ${res.status}`;
      throw new Error(`${res.status}: ${String(message).slice(0, 500)}`);
    }
    return data;
  } finally { clearTimeout(timer); }
}
async function openAICompat(provider: Provider, system: string, messages: Msg[], temperature: number, maxTokens: number, timeoutMs: number): Promise<string> {
  const defaults: Record<string, string> = {
    openai: 'https://api.openai.com/v1/chat/completions',
    deepseek: 'https://api.deepseek.com/chat/completions',
    groq: 'https://api.groq.com/openai/v1/chat/completions',
    mistral: 'https://api.mistral.ai/v1/chat/completions',
    openrouter: 'https://openrouter.ai/api/v1/chat/completions'
  };
  const url = env(provider.toUpperCase() + '_BASE_URL', defaults[provider]);
  const msgs = (system ? [{ role: 'system', content: system }] : []).concat(messages);
  const tokenField = provider === 'openai' ? env('OPENAI_MAX_TOKENS_FIELD', 'max_completion_tokens') : 'max_tokens';
  const body: Record<string, unknown> = { model: modelFor(provider), messages: msgs, temperature, [tokenField]: maxTokens, stream: false };
  const headers: Record<string, string> = { 'content-type': 'application/json', 'authorization': `Bearer ${keyFor(provider)}` };
  if (provider === 'openrouter') {
    headers['HTTP-Referer'] = env('OPENROUTER_SITE_URL', 'https://khtn-hub.app');
    headers['X-Title'] = env('OPENROUTER_APP_NAME', 'KHTN HUB');
  }
  const data = await fetchJson(url, { method: 'POST', headers, body: JSON.stringify(body) }, timeoutMs);
  return extractOpenAI(data);
}
async function anthropic(system: string, messages: Msg[], temperature: number, maxTokens: number, timeoutMs: number): Promise<string> {
  const data = await fetchJson(env('ANTHROPIC_BASE_URL', 'https://api.anthropic.com/v1/messages'), {
    method: 'POST', headers: {
      'content-type': 'application/json', 'x-api-key': keyFor('anthropic'),
      'anthropic-version': env('ANTHROPIC_VERSION', '2023-06-01')
    }, body: JSON.stringify({ model: modelFor('anthropic'), max_tokens: maxTokens, temperature: Math.max(0, Math.min(1, temperature)),
      ...(system ? { system } : {}), messages: messages.map(m => ({ role: m.role, content: m.content })) })
  }, timeoutMs);
  return (data?.content || []).filter((x: any) => x?.type === 'text').map((x: any) => x.text || '').join('\n').trim();
}
async function gemini(system: string, messages: Msg[], temperature: number, maxTokens: number, timeoutMs: number): Promise<string> {
  const model = modelFor('gemini');
  const url = `${env('GEMINI_BASE_URL', 'https://generativelanguage.googleapis.com/v1beta/models')}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(keyFor('gemini'))}`;
  const data = await fetchJson(url, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      contents: messages.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
      ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
      generationConfig: { temperature, maxOutputTokens: maxTokens }
    })
  }, timeoutMs);
  return (data?.candidates?.[0]?.content?.parts || []).map((p: any) => p?.text || '').join('').trim();
}
async function callProvider(provider: Provider, system: string, messages: Msg[], temperature: number, maxTokens: number, timeoutMs: number): Promise<string> {
  if (provider === 'anthropic') return anthropic(system, messages, temperature, maxTokens, timeoutMs);
  if (provider === 'gemini') return gemini(system, messages, temperature, maxTokens, timeoutMs);
  return openAICompat(provider, system, messages, temperature, maxTokens, timeoutMs);
}
async function authorizeAndConsume(req: Request, task: string): Promise<boolean> {
  const url = env('SUPABASE_URL');
  const publicKey = env('SUPABASE_ANON_KEY') || (() => {
    try { const all = JSON.parse(env('SUPABASE_PUBLISHABLE_KEYS', '{}')); return all.default || Object.values(all)[0] || ''; } catch (_) { return ''; }
  })();
  if (!url || !publicKey) throw new Error('Supabase Edge Function thiếu SUPABASE_URL hoặc SUPABASE_ANON_KEY.');
  const auth = req.headers.get('authorization') || `Bearer ${publicKey}`;
  const studentToken = req.headers.get('x-hv-session');
  const quotaController = new AbortController();
  const quotaTimer = setTimeout(() => quotaController.abort(), 10000);
  let r: Response;
  try {
    r = await fetch(`${url.replace(/\/$/, '')}/rest/v1/rpc/hv_ai_consume_quota`, {
      method: 'POST', headers: { apikey: publicKey, authorization: auth, 'content-type': 'application/json' },
      body: JSON.stringify({ p_session_token: studentToken && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(studentToken) ? studentToken : null,
        p_limit: Math.max(1, Math.min(120, Number(env('AI_RATE_LIMIT', '40')) || 40)),
        p_window_minutes: Math.max(1, Math.min(1440, Number(env('AI_RATE_WINDOW_MINUTES', '60')) || 60)),
        p_task: task }),
      signal: quotaController.signal
    });
  } finally { clearTimeout(quotaTimer); }
  if (!r.ok) {
    const detail = await r.text().catch(() => '');
    console.error('AI quota RPC failed:', r.status, detail.slice(0, 400));
    throw new Error('Không xác minh được phiên đăng nhập hoặc giới hạn AI. Hãy chạy SQL bổ sung 6.0.0.');
  }
  return (await r.json()) === true;
}

Deno.serve(async (req: Request) => {
  const origin = allowedOrigin(req);
  if (!origin) return json({ error: 'Origin không được phép.' }, 403, 'null');
  if (req.method === 'OPTIONS') return new Response('ok', { headers: {
    'access-control-allow-origin': origin,
    'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info, x-hv-session',
    'access-control-allow-methods': 'POST, OPTIONS', 'vary': 'Origin'
  }});
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405, origin);

  try {
    const contentLength = Number(req.headers.get('content-length') || 0);
    if (contentLength > 160000) return json({ error: 'Request body vượt quá giới hạn 160 KB.' }, 413, origin);
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Request body không hợp lệ.' }, 400, origin);
    const system = str(body.systemPrompt, 12000);
    const messages = normalizeMessages(body.messages);
    if (!messages.length) return json({ error: 'Thiếu nội dung câu hỏi.' }, 400, origin);
    const totalChars = system.length + messages.reduce((n, m) => n + m.content.length, 0);
    if (totalChars > Number(env('AI_MAX_INPUT_CHARS', '70000'))) return json({ error: 'Nội dung vượt quá giới hạn đầu vào.' }, 413, origin);

    const task = ['grading', 'chat', 'lesson', 'quiz', 'dictionary', 'feedback', 'general'].includes(body.task) ? body.task : 'general';
    const authorized = await authorizeAndConsume(req, task);
    if (!authorized) {
      const teacherOnly = task === 'grading' || task === 'lesson';
      return json({ error: teacherOnly
        ? 'Chức năng này chỉ dành cho giáo viên/quản trị, hoặc phiên đã hết hạn/đạt giới hạn.'
        : 'Phiên đăng nhập không hợp lệ hoặc đã vượt giới hạn. Mặc định tối đa 40 yêu cầu/giờ/tài khoản.' }, 403, origin);
    }
    const order = routeOrder(task, body.preferredProviders);
    if (!order.length) return json({ error: 'Chưa cấu hình mô hình AI. Hãy thêm API key và model ID vào Supabase Edge Function Secrets.' }, 503, origin);
    const rawTemperature = Number(body.temperature ?? 0.55);
    const rawMaxTokens = Number(body.maxTokens ?? 1800);
    const temperature = Number.isFinite(rawTemperature) ? Math.max(0, Math.min(1.5, rawTemperature)) : 0.55;
    const maxTokens = Number.isFinite(rawMaxTokens) ? Math.max(64, Math.min(8192, rawMaxTokens)) : 1800;
    const started = Date.now();
    const totalBudget = Math.max(10000, Math.min(120000, Number(env('AI_TOTAL_TIMEOUT_MS', '90000')) || 90000));
    const providerBudget = Math.max(5000, Math.min(45000, Number(env('AI_PROVIDER_TIMEOUT_MS', '16000')) || 16000));
    const deadline = started + totalBudget;
    const attempts: Array<{ provider: string; outcome: string }> = [];

    for (const provider of order) {
      const remaining = deadline - Date.now();
      if (remaining <= 0) { attempts.push({ provider, outcome: 'total-time-budget-exhausted' }); break; }
      const cb = breaker.get(provider);
      if (cb && cb.until > Date.now()) { attempts.push({ provider, outcome: 'circuit-open' }); continue; }
      try {
        const text = await callProvider(provider, system, messages, temperature, maxTokens, Math.min(providerBudget, remaining));
        if (!text.trim()) throw new Error('Provider trả về nội dung rỗng.');
        breaker.set(provider, { failures: 0, until: 0 });
        attempts.push({ provider, outcome: 'success' });
        return json({ text, provider, model: modelFor(provider), latencyMs: Date.now() - started,
          attempts: attempts.length, attemptedProviders: attempts.map(x => x.provider), task }, 200, origin);
      } catch (err) {
        const prev = breaker.get(provider) || { failures: 0, until: 0 };
        const failures = prev.failures + 1;
        const cooldown = failures >= 3 ? 45000 : 0;
        breaker.set(provider, { failures, until: cooldown ? Date.now() + cooldown : 0 });
        const message = err instanceof Error ? err.message : String(err);
        attempts.push({ provider, outcome: message.slice(0, 200) });
        console.warn(`[AI Router] ${provider} failed; trying next provider`, message.slice(0, 300));
      }
    }
    return json({ error: 'Tất cả mô hình trong tuyến dự phòng đều thất bại hoặc hết thời gian xử lý.', attempts,
      hint: 'Kiểm tra API key, model ID, quota và quyền truy cập của từng nhà cung cấp.' }, 502, origin);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Lỗi hệ thống AI.';
    return json({ error: message }, 500, origin);
  }
});
