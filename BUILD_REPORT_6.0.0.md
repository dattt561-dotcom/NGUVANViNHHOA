# KHTN HUB 6.0.0 — Build & Verification Report

## Delivered
- GSAP 3.15.1 + ScrollTrigger + Lenis 1.3.30 motion system, synchronized through the GSAP ticker with native-scroll fallback.
- Server-side AI provider router for OpenAI, Anthropic Claude, Google Gemini, DeepSeek, Groq, Mistral and OpenRouter.
- Provider secrets remain in Supabase Edge Function environment variables; no populated provider keys are shipped in this archive.
- Improved grading validation, role checks, class-scoped data exports/backups, Excel import validation/batching, PDF/SVG exports and Service Worker fingerprints.

## Static checks completed
- JavaScript syntax: 35 files passed `node --check`.
- Edge Function TypeScript: passed `tsc --noEmit` with a minimal Deno global type shim.
- CSS parser: 13 files passed `tinycss2` parsing.
- HTML structural scan: 515 IDs; no duplicate IDs.
- Local asset scan: 48 local CSS/JS references; all paths exist.
- Service Worker: 50 precache entries; no missing files; all 48 CSS/JS cache fingerprints match the HTML and file hashes.
- AI Router SQL: `supabase/ai_router_setup.sql` matches the 6.0.0 section appended to `supabase_setup.sql`.
- Secret scan: `.env.example` contains blank provider key placeholders only.
- Archive root is designed to contain `index.html`, `css/`, `js/`, `sw.js` and `supabase/` directly.

## Checks not possible in this build environment
- A local Chromium navigation smoke test was attempted but the environment blocked requests to `127.0.0.1` with `ERR_BLOCKED_BY_ADMINISTRATOR`. No browser-level end-to-end pass is claimed.
- The Supabase migration has not been executed against the user's production database.
- The Edge Function has not been deployed to the user's Supabase project.
- Provider authentication, actual multi-provider failover, rate limits and real model responses have not been tested because production API secrets and project access were not provided.
- Real-device FPS, Core Web Vitals and rendering performance have not been measured. GSAP/Lenis use the browser animation/render loop and do not force 120 FPS on 60 Hz or constrained devices.

## Deployment checklist
1. Upload the contents of this archive to the EdgeOne web root, preserving the folder structure.
2. Run `supabase/ai_router_setup.sql` in the target Supabase SQL Editor (or run only the 6.0.0 AI Router section at the end of `supabase_setup.sql`).
3. From the project root, run `supabase functions deploy ai-orchestrator --no-verify-jwt`.
4. Add provider key/model pairs to Supabase Edge Function Secrets. Set `AI_ALLOWED_ORIGINS` to the exact production origin(s). Never commit or upload real `.env` files or provider keys.
5. Sign in and use Settings → AI Router → “Kiểm tra tuyến”. The response should identify the actual provider, model and number of attempts.

## Important boundaries
- The seven providers are supported by code, but only providers with a valid API key and model ID configured in Edge Function Secrets participate in failover.
- The local Gemini key remains an optional, explicitly configured compatibility fallback on that device; it is not part of the managed provider chain.
- The provider order saved in the browser is advisory only while `AI_ALLOW_CLIENT_ORDER=false` (recommended); server-side order variables remain authoritative.
