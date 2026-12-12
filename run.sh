#!/usr/bin/env bash
# Starts the API and the dashboard, prints both URLs. Ctrl+C stops both.
#
# Config (env, all optional):
#   API_PORT        API port                          (4000)
#   WEB_PORT        dashboard port                    (5173)
#   DATA_PATH       dataset JSON                      (./data/requests.json)
#   API_LATENCY_MS  artificial API delay in ms        (800) so loading states are visible; 0 = off
#   VITE_USER_NAME  name recorded as the decider      (Jordan Lee)
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -d node_modules ]; then
  echo "Installing dependencies…"
  npm install
fi

export API_PORT="${API_PORT:-4000}"
# Demo default: a short delay so skeletons, spinners and busy states can be seen.
export API_LATENCY_MS="${API_LATENCY_MS:-800}"
export WEB_PORT="${WEB_PORT:-5173}"
# The dashboard calls /api on its own origin; Vite forwards it to the API.
export API_PROXY_TARGET="${API_PROXY_TARGET:-http://localhost:${API_PORT}}"

pids=()
cleanup() { kill "${pids[@]}" 2>/dev/null || true; }
trap cleanup EXIT INT TERM

npm run start -w @ping/api &
pids+=($!)
npm run dev -w @ping/web -- --clearScreen false &
pids+=($!)

wait_for() {
  for _ in $(seq 1 100); do
    curl -fs "$1" >/dev/null 2>&1 && return 0
    sleep 0.2
  done
  echo "Timed out waiting for $1" >&2
  return 1
}
wait_for "http://localhost:${API_PORT}/requests?pageSize=1"
wait_for "http://localhost:${WEB_PORT}/"

cat <<MSG

  Dashboard → http://localhost:${WEB_PORT}/requests
  API       → http://localhost:${API_PORT}/requests  (${API_LATENCY_MS} ms simulated latency)

  Note: the dataset's due dates are in the past, so pending requests show as overdue.

MSG

wait
