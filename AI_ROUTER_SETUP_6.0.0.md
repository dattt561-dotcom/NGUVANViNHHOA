# KHTN HUB 6.0.0 — AI Router Setup

## Architecture

The browser calls `ai-orchestrator` through the existing Supabase client. Provider API keys stay in Supabase Edge Function Secrets; they must never be pasted into `index.html`, browser JavaScript, localStorage, or a public repository.

The Edge Function supports the following providers and tries the configured list in order:

- OpenAI — `OPENAI_API_KEY`, `OPENAI_MODEL`
- Anthropic Claude — `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`
- Google Gemini — `GEMINI_API_KEY`, `GEMINI_MODEL`
- DeepSeek — `DEEPSEEK_API_KEY`, `DEEPSEEK_MODEL`
- Groq — `GROQ_API_KEY`, `GROQ_MODEL`
- Mistral — `MISTRAL_API_KEY`, `MISTRAL_MODEL`
- OpenRouter — `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`

Each model ID must be one enabled for the provider account. Model catalogs and availability change; choose IDs from each provider's dashboard/docs rather than relying on hard-coded model names.

## 1. Apply database SQL

Run the appended section `6.0) AI ROUTER` from `supabase_setup.sql` in Supabase SQL Editor. It creates a private quota table and the `hv_ai_consume_quota` function. The function accepts either an authenticated teacher/superadmin Supabase session or a still-valid student/parent session token. Student and parent sessions cannot call the teacher-only `grading` or `lesson` tasks. The task name is checked in SQL before the provider is called.

## 2. Deploy Edge Function

Install/use Supabase CLI and deploy from the project root:

```bash
supabase functions deploy ai-orchestrator --no-verify-jwt
```

`verify_jwt = false` is necessary because KHTN HUB supports student sessions that are not Supabase Auth JWTs. The Edge Function immediately validates every request via `hv_ai_consume_quota`; it does not accept anonymous AI calls.

## 3. Set provider secrets

In Supabase Dashboard → Edge Functions → Secrets, set the API key and model pair for each provider you will use. Example variable names:

```text
OPENAI_API_KEY=...
OPENAI_MODEL=<model-id-enabled-in-your-account>
# Use max_tokens only if the selected OpenAI-compatible model expects the legacy parameter
OPENAI_MAX_TOKENS_FIELD=max_completion_tokens
ANTHROPIC_API_KEY=...
ANTHROPIC_MODEL=<model-id-enabled-in-your-account>
GEMINI_API_KEY=...
GEMINI_MODEL=<model-id-enabled-in-your-account>
DEEPSEEK_API_KEY=...
DEEPSEEK_MODEL=<model-id-enabled-in-your-account>
GROQ_API_KEY=...
GROQ_MODEL=<model-id-enabled-in-your-account>
MISTRAL_API_KEY=...
MISTRAL_MODEL=<model-id-enabled-in-your-account>
OPENROUTER_API_KEY=...
OPENROUTER_MODEL=<provider/model-id-enabled-in-your-account>
```

Set the chain order and limits if desired:

```text
AI_PROVIDER_ORDER=openai,anthropic,gemini,deepseek,groq,mistral,openrouter
AI_PROVIDER_ORDER_GRADING=anthropic,openai,gemini,deepseek
AI_PROVIDER_ORDER_CHAT=groq,openai,gemini,deepseek,openrouter
AI_RATE_LIMIT=40
AI_RATE_WINDOW_MINUTES=60
AI_MAX_INPUT_CHARS=70000
AI_PROVIDER_TIMEOUT_MS=16000
AI_TOTAL_TIMEOUT_MS=90000
AI_ALLOWED_ORIGINS=https://bare-fuchsia-bs8iza5h.edgeone.dev
AI_ALLOW_CLIENT_ORDER=false
```

`AI_ALLOWED_ORIGINS` should contain the production origin(s), comma-separated. The default is the known EdgeOne origin above; if you use another host or custom domain, set the full origin explicitly. Keep `AI_ALLOW_CLIENT_ORDER=false` for server-controlled routing, or set true to let the device's preferred order influence the chain (only configured providers remain eligible). The provider-order input in Settings is only effective when this setting is true; otherwise the server-defined order remains authoritative. Each provider attempt has a bounded timeout (default 16 seconds) and the full chain has a total budget (default 90 seconds).

For local CLI secret deployment, use `supabase secrets set --env-file .env` with a `.env` file excluded from version control. Never add `.env` or key values to this ZIP.

## 4. Verify

1. Publish the updated static site files from this ZIP.
2. Confirm the app can sign in and its Supabase client is initialized.
3. In Settings → Hệ điều phối AI đa mô hình, click **Kiểm tra tuyến**.
4. The response shows the provider, model, latency and number of attempts. If the first provider is intentionally unavailable, the next configured provider should answer.

The app retains an optional, user-entered Gemini key stored on that browser only for legacy compatibility. It is not part of the secure provider chain and is not automatically shared with other devices. Public unauthenticated AI fallbacks are not used automatically, so student work is not silently sent to an unconfigured third-party endpoint. For production, configure provider keys only in Supabase Edge Function Secrets.

## Rate limiting

The default quota is 40 requests per authenticated user or student/parent account per 60-minute window. Adjust `AI_RATE_LIMIT` and `AI_RATE_WINDOW_MINUTES` in Function Secrets. The database quota is enforced server-side; the in-memory provider circuit breaker is a best-effort per-isolate guard.
