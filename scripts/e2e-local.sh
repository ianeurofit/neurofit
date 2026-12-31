#!/usr/bin/env bash
# HU037: runs the end-to-end suite against a throwaway Supabase, never against the working one.
# It starts a second local stack (ports 554xx), runs `pnpm test:e2e` and removes it.
# `--keep` leaves it running to try again.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
work="${E2E_WORKDIR:-${TMPDIR:-/tmp}/neurofit-e2e}"
cli=(pnpm dlx supabase@2.120.0)

mkdir -p "$work/supabase"
cp -r "$root/supabase/migrations" "$work/supabase/"
sed -e 's/^project_id = .*/project_id = "neurofit-e2e"/' -e 's/\b544\([0-9][0-9]\)\b/554\1/g' \
  "$root/supabase/config.toml" > "$work/supabase/config.toml"

stop() { [ "${1:-}" = "--keep" ] || "${cli[@]}" stop --no-backup --workdir "$work" >/dev/null 2>&1 || true; }
trap 'stop "${keep:-}"' EXIT
keep="${1:-}"

"${cli[@]}" start --workdir "$work" -x studio,realtime,storage-api,imgproxy,mailpit,edge-runtime,logflare,vector,postgres-meta,supavisor >/dev/null
eval "$("${cli[@]}" status --workdir "$work" -o env 2>/dev/null | grep -E '^(API_URL|ANON_KEY|SERVICE_ROLE_KEY)=')"

E2E_SUPABASE_URL="$API_URL" E2E_SUPABASE_KEY="$ANON_KEY" E2E_SUPABASE_SECRET="$SERVICE_ROLE_KEY" \
  pnpm --dir "$root" test:e2e
