#!/usr/bin/env sh
# Deploy Physics Hub's AI router without adding a supabase/ folder to the release ZIP.
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
FUNCTION_SOURCE="$ROOT/tools/ai-orchestrator/index.ts"

if ! command -v supabase >/dev/null 2>&1; then
  echo "Supabase CLI chưa được cài. Cài CLI trước rồi chạy lại." >&2
  exit 1
fi

if [ -z "${SUPABASE_PROJECT_REF:-}" ]; then
  echo "Thiếu SUPABASE_PROJECT_REF. Hãy đặt biến này bằng Project Reference trong Supabase Dashboard." >&2
  exit 1
fi

if [ ! -f "$FUNCTION_SOURCE" ]; then
  echo "Không tìm thấy Edge Function: $FUNCTION_SOURCE" >&2
  exit 1
fi

TMP_DIR=$(mktemp -d)
trap 'rm -rf "$TMP_DIR"' EXIT HUP INT TERM
mkdir -p "$TMP_DIR/supabase/functions/ai-orchestrator"
cat > "$TMP_DIR/supabase/config.toml" <<'TOML'
[functions.ai-orchestrator]
verify_jwt = false
TOML
cp "$FUNCTION_SOURCE" "$TMP_DIR/supabase/functions/ai-orchestrator/index.ts"

cd "$TMP_DIR"
supabase functions deploy ai-orchestrator \
  --project-ref "$SUPABASE_PROJECT_REF" \
  --no-verify-jwt
