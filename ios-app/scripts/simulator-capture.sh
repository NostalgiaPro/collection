#!/bin/bash
# Launch the app and screenshot Arcade, Shelf, Lists, and Demo.
# Usage: simulator-capture.sh <udid> <App.app> <output-dir>
set -euo pipefail

UDID="${1:?udid}"
APP="${2:?app}"
OUT="${3:-simulator-media}"
mkdir -p "$OUT"
BUNDLE="com.thenostalgiapro.shelf"
CONSOLE="$OUT/app-console.txt"
: > "$CONSOLE"

echo "Boot $UDID"
xcrun simctl boot "$UDID" || true
xcrun simctl bootstatus "$UDID" -b
xcrun simctl install "$UDID" "$APP"
xcrun simctl terminate "$UDID" "$BUNDLE" || true

echo "Launch $BUNDLE"
xcrun simctl launch --console "$UDID" "$BUNDLE" > "$CONSOLE" 2>&1 &
LAUNCH_PID=$!
cleanup() {
  if kill -0 "$LAUNCH_PID" 2>/dev/null; then
    kill "$LAUNCH_PID" || true
    wait "$LAUNCH_PID" || true
  fi
}
trap cleanup EXIT

wait_loaded() {
  local needle="$1"
  local i line=""
  for i in $(seq 1 60); do
    line="$(grep "ShelfShell loaded" "$CONSOLE" | tail -1 || true)"
    case "$line" in
      *offline.html*)
        echo "Offline fallback while waiting for $needle"
        echo "$line"
        cat "$CONSOLE"
        return 1
        ;;
      *"$needle"*)
        echo "ready $line"
        return 0
        ;;
    esac
    if ! kill -0 "$LAUNCH_PID" 2>/dev/null; then
      echo "App process exited before $needle"
      cat "$CONSOLE"
      return 1
    fi
    sleep 1
  done
  echo "Timed out waiting for $needle. Last: ${line:-none}"
  cat "$CONSOLE"
  return 1
}

shot() {
  xcrun simctl io "$UDID" screenshot "$OUT/$1"
  echo "saved $1"
}

wait_loaded "/arcade/"
sleep 2
shot "01-arcade.png"
xcrun simctl openurl "$UDID" "nostalgiapro://shelf"
wait_loaded "loaded /index.html"
sleep 2
shot "02-shelf.png"
xcrun simctl openurl "$UDID" "nostalgiapro://lists"
wait_loaded "lists.html"
sleep 2
shot "03-lists.png"
xcrun simctl openurl "$UDID" "nostalgiapro://demo"
wait_loaded "/play/"
sleep 2
shot "04-demo.png"
ls -lh "$OUT"
