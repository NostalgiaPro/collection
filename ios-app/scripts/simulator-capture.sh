#!/bin/bash
# Boot an iPhone simulator, install the unsigned debug app, and capture the
# core flows plus an airplane-mode pass. Safe to re-run on a macOS runner.
# Manual equivalent, if this script is too fragile on a given image:
#   1. Open ios-app/ios/App/App.xcworkspace in Xcode 26.
#   2. Pick an iPhone simulator (iOS 16 or newer; the project targets iOS 16).
#   3. Run the App scheme. The first screen is Arcade, under a native tab bar.
#   4. Visit Shelf, Daily Shelf, Lists, and Demo from the tab bar.
#   5. Open a game from Arcade and tap to start.
#   6. Turn on Airplane Mode in the Simulator and open Shelf, Lists, Daily Shelf,
#      Anniversaries, and On This Day. Those pages are in the app bundle.
#   7. Long-press the icon for Arcade, Daily Shelf, and Shelf quick actions.
#   8. Tap the share button on a list, Daily Shelf, or a game page.
set -euo pipefail

UDID="${1:-}"
APP="${2:-}"
OUT="${3:-simulator-media}"
mkdir -p "$OUT"

if [ -z "$APP" ] || [ ! -d "$APP" ]; then
  echo "Usage: simulator-capture.sh <udid-or-empty> <App.app> <output-dir>"
  exit 1
fi

if [ -z "$UDID" ]; then
  pick() { xcrun simctl list devices available | grep -F "$1 (" | grep -v unavailable | head -1 || true; }
  LINE="$(pick "iPhone 17")"
  if [ -z "$LINE" ]; then LINE="$(pick "iPhone 16")"; fi
  if [ -z "$LINE" ]; then LINE="$(xcrun simctl list devices available | grep "iPhone" | grep -v unavailable | head -1)"; fi
  UDID="$(printf '%s\n' "$LINE" | sed -E 's/.*\(([A-F0-9-]+)\).*/\1/')"
fi

echo "Simulator $UDID"
xcrun simctl boot "$UDID" || true
xcrun simctl bootstatus "$UDID" -b
# Hide the software keyboard and the scroll indicator so screenshots show the page.
xcrun simctl status_bar "$UDID" override --time "9:41" --batteryState charged --batteryLevel 100 || true

xcrun simctl install "$UDID" "$APP"
xcrun simctl terminate "$UDID" com.thenostalgiapro.shelf || true
xcrun simctl launch "$UDID" com.thenostalgiapro.shelf

REC="$OUT/tour.mp4"
xcrun simctl io "$UDID" recordVideo --codec h264 --force "$REC" &
REC_PID=$!
cleanup() {
  if kill -0 "$REC_PID" 2>/dev/null; then
    kill -INT "$REC_PID" || true
    wait "$REC_PID" || true
  fi
  sudo pfctl -d >/dev/null 2>&1 || true
}
trap cleanup EXIT

sleep 6
xcrun simctl io "$UDID" screenshot "$OUT/01-arcade.png"

open_route() {
  xcrun simctl openurl "$UDID" "$1"
  sleep "${2:-3}"
}

open_route "nostalgiapro://game/shelf-links" 5
xcrun simctl io "$UDID" screenshot "$OUT/02-arcade-game.png"
open_route "nostalgiapro://shelf" 4
xcrun simctl io "$UDID" screenshot "$OUT/03-shelf.png"
open_route "nostalgiapro://daily" 4
xcrun simctl io "$UDID" screenshot "$OUT/04-daily.png"
open_route "nostalgiapro://lists" 4
xcrun simctl io "$UDID" screenshot "$OUT/05-lists.png"
open_route "nostalgiapro://demo" 4
xcrun simctl io "$UDID" screenshot "$OUT/06-demo.png"
open_route "nostalgiapro://anniversaries" 3
xcrun simctl io "$UDID" screenshot "$OUT/07-anniversaries.png"

echo "Blocking outbound network for the airplane-mode pass"
sudo pfctl -e || true
sudo pfctl -f - <<'EOF'
set block-policy drop
block drop out proto { tcp, udp } from any to any
pass out quick on lo0 all
pass out proto { tcp, udp } from any to 127.0.0.0/8
pass out proto { tcp, udp } from any to ::1
EOF

xcrun simctl terminate "$UDID" com.thenostalgiapro.shelf || true
sleep 1
xcrun simctl launch "$UDID" com.thenostalgiapro.shelf
sleep 6
xcrun simctl io "$UDID" screenshot "$OUT/08-offline-arcade.png"
open_route "nostalgiapro://shelf" 4
xcrun simctl io "$UDID" screenshot "$OUT/09-offline-shelf.png"
open_route "nostalgiapro://lists" 3
xcrun simctl io "$UDID" screenshot "$OUT/10-offline-lists.png"
open_route "nostalgiapro://daily" 3
xcrun simctl io "$UDID" screenshot "$OUT/11-offline-daily.png"
open_route "nostalgiapro://onthisday" 3
xcrun simctl io "$UDID" screenshot "$OUT/12-offline-onthisday.png"
open_route "nostalgiapro://anniversaries" 3
xcrun simctl io "$UDID" screenshot "$OUT/13-offline-anniversaries.png"

sudo pfctl -d || true
sleep 1
kill -INT "$REC_PID" || true
wait "$REC_PID" || true
REC_PID=""

xcrun simctl spawn "$UDID" log show --last 3m --style compact 2>/dev/null | grep "ShelfShell loaded" | tee "$OUT/load-log.txt" || true
echo "Captured media in $OUT"
ls -lh "$OUT"
