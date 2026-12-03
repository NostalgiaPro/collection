#!/bin/bash
# Record one continuous simulator video, starting at app launch.
# Usage: simulator-record.sh <udid> <App.app> <output-dir>
set -euo pipefail
UDID="${1:?udid}"; APP="${2:?app}"; OUT="${3:-simulator-media}"
mkdir -p "$OUT"
BUNDLE="com.thenostalgiapro.shelf"
CONSOLE="$OUT/rec-console.txt"; : > "$CONSOLE"
xcrun simctl boot "$UDID" || true
xcrun simctl bootstatus "$UDID" -b
xcrun simctl install "$UDID" "$APP"
xcrun simctl terminate "$UDID" "$BUNDLE" || true
xcrun simctl status_bar "$UDID" override --time 9:41 --batteryState charged --batteryLevel 100 || true
sleep 3
xcrun simctl io "$UDID" recordVideo --codec h264 --force "$OUT/raw.mov" > "$OUT/rec.log" 2>&1 &
REC=$!
sleep 2
LAUNCH_PID=0
start_app() {
  if [ "$LAUNCH_PID" -gt 0 ] && kill -0 "$LAUNCH_PID" 2>/dev/null; then kill "$LAUNCH_PID" || true; wait "$LAUNCH_PID" 2>/dev/null || true; fi
  : > "$CONSOLE"
  if [ -n "${1:-}" ]; then
    xcrun simctl launch --console --terminate-running-process "$UDID" "$BUNDLE" "$1" > "$CONSOLE" 2>&1 &
  else
    xcrun simctl launch --console --terminate-running-process "$UDID" "$BUNDLE" > "$CONSOLE" 2>&1 &
  fi
  LAUNCH_PID=$!
}
wait_for() { for i in $(seq 1 40); do grep -q "ShelfShell loaded.*$1" "$CONSOLE" && return 0; sleep 1; done; cat "$CONSOLE"; return 0; }
echo "REC_LAUNCH_START $(date +%s)"
start_app;                       wait_for "/arcade/"; sleep 9
start_app "nostalgiapro://shelf"; wait_for "index.html"; sleep 8
start_app "nostalgiapro://lists"; wait_for "lists.html"; sleep 8
start_app "nostalgiapro://demo";  wait_for "/play/"; sleep 10
kill "$LAUNCH_PID" 2>/dev/null || true
kill -INT "$REC"; wait "$REC" 2>/dev/null || true
sleep 2
ls -lh "$OUT"
