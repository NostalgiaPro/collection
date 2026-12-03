#!/bin/bash
# Launch the installed app and screenshot Arcade, Shelf, Lists, and Demo.
# The app must already be installed. Usage:
#   simulator-capture.sh <udid> <App.app> <output-dir>
set -euo pipefail

UDID="${1:-}"
APP="${2:-}"
OUT="${3:-simulator-media}"
mkdir -p "$OUT"

if [ -z "$UDID" ] || [ -z "$APP" ] || [ ! -d "$APP" ]; then
  echo "Usage: simulator-capture.sh <udid> <App.app> <output-dir>"
  exit 1
fi

BUNDLE="com.thenostalgiapro.shelf"

echo "Boot $UDID"
xcrun simctl boot "$UDID" || true
xcrun simctl bootstatus "$UDID" -b
xcrun simctl install "$UDID" "$APP"
xcrun simctl terminate "$UDID" "$BUNDLE" || true

echo "Launch $BUNDLE"
xcrun simctl launch "$UDID" "$BUNDLE"

latest_load() {
  xcrun simctl spawn "$UDID" log show --last 30s --style compact 2>/dev/null | grep "ShelfShell loaded" | tail -1 || true
}

wait_loaded() {
  local needle="$1"
  local i line=""
  for i in $(seq 1 50); do
    line="$(latest_load)"
    case "$line" in
      *offline.html*)
        echo "Offline fallback while waiting for $needle"
        echo "$line"
        return 1
        ;;
      *"$needle"*)
        echo "ready $line"
        return 0
        ;;
    esac
    sleep 1
  done
  echo "Timed out waiting for $needle. Last: ${line:-none}"
  xcrun simctl spawn "$UDID" log show --last 30s --style compact 2>/dev/null | grep "ShelfShell" || true
  return 1
}

shot() {
  local name="$1"
  xcrun simctl io "$UDID" screenshot "$OUT/$name"
  echo "saved $name"
}

wait_loaded "/arcade/"
shot "01-arcade.png"

xcrun simctl openurl "$UDID" "nostalgiapro://shelf"
wait_loaded "/index.html"
shot "02-shelf.png"

xcrun simctl openurl "$UDID" "nostalgiapro://lists"
wait_loaded "/lists.html"
shot "03-lists.png"

xcrun simctl openurl "$UDID" "nostalgiapro://demo"
wait_loaded "/play/"
shot "04-demo.png"

ls -lh "$OUT"
