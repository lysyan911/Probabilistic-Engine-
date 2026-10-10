#!/usr/bin/env bash
# Starts the AI engine (KoboldCpp) and the chat app (SillyTavern).
# Press Ctrl+C in this window to stop everything.
set -euo pipefail

KIT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$KIT_DIR"
[[ -f config.env ]] || { echo "Not installed yet - run: bash install.sh"; exit 1; }
# shellcheck source=/dev/null
source config.env

PORT=5001
mkdir -p logs

if curl -fs "http://127.0.0.1:$PORT/api/v1/model" >/dev/null 2>&1; then
  echo "KoboldCpp is already running on port $PORT."
  KCPP_PID=""
else
  echo "Loading $MODEL_NAME ... (first load can take a minute)"
  # GPU_FLAGS is intentionally unquoted: it holds zero or more flags.
  # shellcheck disable=SC2086
  bin/koboldcpp --model "$MODEL_FILE" --contextsize "$CONTEXT" --port "$PORT" \
    --skiplauncher --quiet $GPU_FLAGS > logs/koboldcpp.log 2>&1 &
  KCPP_PID=$!
fi

cleanup() {
  if [[ -n "${KCPP_PID:-}" ]] && kill -0 "$KCPP_PID" 2>/dev/null; then
    echo; echo "Stopping KoboldCpp..."
    kill "$KCPP_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

if [[ -n "$KCPP_PID" ]]; then
  until curl -fs "http://127.0.0.1:$PORT/api/v1/model" >/dev/null 2>&1; do
    if ! kill -0 "$KCPP_PID" 2>/dev/null; then
      echo "KoboldCpp stopped unexpectedly. Last lines of logs/koboldcpp.log:"
      tail -n 25 logs/koboldcpp.log
      exit 1
    fi
    sleep 2
  done
  echo "Model loaded."
fi

if [[ "${USE_SILLYTAVERN:-1}" == "1" && -f SillyTavern/server.js ]]; then
  echo "Starting SillyTavern - it opens in your browser at http://127.0.0.1:8000"
  echo "Press Ctrl+C here to stop the chatbot."
  cd SillyTavern
  "$KIT_DIR/node/bin/node" server.js
else
  URL="http://127.0.0.1:$PORT"
  echo "Chat is ready at $URL  (Press Ctrl+C here to stop.)"
  if command -v open >/dev/null; then open "$URL"; elif command -v xdg-open >/dev/null; then xdg-open "$URL" >/dev/null 2>&1 || true; fi
  if [[ -n "$KCPP_PID" ]]; then wait "$KCPP_PID"; fi
fi
