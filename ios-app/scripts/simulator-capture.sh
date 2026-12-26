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
# bootstatus can hang on a stalled hosted simulator. Fail the step instead of
# sitting until the job timeout.
xcrun simctl bootstatus "$UDID" -b &
BOOT_PID=$!
BOOTED=0
for _ in $(seq 1 300); do
  if ! kill -0 "$BOOT_PID" 2>/dev/null; then
    wait "$BOOT_PID"
    BOOTED=1
    break
  fi
  sleep 1
done
if [ "$BOOTED" -ne 1 ]; then
  echo "Timed out waiting for simulator boot"
  kill "$BOOT_PID" || true
  wait "$BOOT_PID" || true
  exit 1
fi
xcrun simctl install "$UDID" "$APP"
xcrun simctl terminate "$UDID" "$BUNDLE" || true

LAUNCH_PID=0
cleanup() {
  if [ "$LAUNCH_PID" -gt 0 ] && kill -0 "$LAUNCH_PID" 2>/dev/null; then
    kill "$LAUNCH_PID" || true
    wait "$LAUNCH_PID" || true
  fi
}
trap cleanup EXIT

start_app() {
  local route="${1:-}"
  if [ "$LAUNCH_PID" -gt 0 ] && kill -0 "$LAUNCH_PID" 2>/dev/null; then
    kill "$LAUNCH_PID" || true
    wait "$LAUNCH_PID" || true
  fi
  xcrun simctl terminate "$UDID" "$BUNDLE" || true
  : > "$CONSOLE"
  echo "Launch $BUNDLE ${route:-}"
  if [ -n "$route" ]; then
    xcrun simctl launch --console --terminate-running-process "$UDID" "$BUNDLE" "$route" > "$CONSOLE" 2>&1 &
  else
    xcrun simctl launch --console --terminate-running-process "$UDID" "$BUNDLE" > "$CONSOLE" 2>&1 &
  fi
  LAUNCH_PID=$!
}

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
  if ! xcrun simctl io "$UDID" screenshot "$OUT/$1"; then
    # Dual-display simulators such as iPhone Duo need an explicit display.
    xcrun simctl io "$UDID" screenshot --display=1 "$OUT/$1"
  fi
  echo "saved $1"
}

start_app
wait_loaded "/arcade/"
sleep 2
shot "01-arcade.png"
start_app "nostalgiapro://shelf"
wait_loaded "loaded /index.html"
sleep 2
shot "02-shelf.png"
start_app "nostalgiapro://lists"
wait_loaded "rankings.html"
sleep 2
shot "03-lists.png"
start_app "nostalgiapro://demo"
wait_loaded "/play/"
sleep 2
shot "04-demo.png"
raw_check() {
  local slug="$1" n="$2"
  xcrun simctl terminate "$UDID" "$BUNDLE" || true
  : > "$CONSOLE"
  xcrun simctl launch --console --terminate-running-process "$UDID" "$BUNDLE" --np-raw "/arcade/$slug/" > "$CONSOLE" 2>&1 &
  LAUNCH_PID=$!
  sleep 15
  shot "$n-raw-$slug.png"
  grep "ShelfShell" "$CONSOLE" > "$OUT/$n-raw-$slug.log" || true
  local last; last="$(grep "ShelfShell loaded" "$CONSOLE" | tail -1 || true)"
  echo "RAW $slug -> $last"
  case "$last" in *"/arcade/$slug/"*) echo "RAW_OK $slug" ;; *) echo "RAW_FAIL $slug" ;; esac
}
raw_check clutch-ball-4000 05
raw_check battle-karts 06
ls -lh "$OUT"
