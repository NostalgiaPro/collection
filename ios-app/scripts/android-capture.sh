#!/bin/bash
# Screenshot Arcade, Shelf, Lists, and Demo on a booted emulator.
set -eu
mkdir -p android-media
adb logcat -c || true
adb install -r ios-app/android/app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n com.thenostalgiapro.shelf/.MainActivity

wait_loaded() {
  needle="$1"
  i=0
  line=""
  while [ "$i" -lt 60 ]; do
    line="$(adb logcat -d | grep "ShelfShell loaded" | tail -1 || true)"
    case "$line" in
      *offline.html*)
        echo "Offline fallback while waiting for $needle"
        echo "$line"
        adb logcat -d | grep ShelfShell | tail -40 || true
        exit 1
        ;;
      *"$needle"*)
        echo "ready $line"
        return 0
        ;;
    esac
    i=$((i + 1))
    sleep 1
  done
  echo "Timed out waiting for $needle. Last: ${line:-none}"
  adb logcat -d | grep ShelfShell | tail -40 || true
  exit 1
}

wait_loaded "/arcade/"
sleep 2
adb exec-out screencap -p > android-media/01-arcade.png
adb shell am start -a android.intent.action.VIEW -d "nostalgiapro://shelf" -p com.thenostalgiapro.shelf
wait_loaded "localhost/index.html"
sleep 2
adb exec-out screencap -p > android-media/02-shelf.png
adb shell am start -a android.intent.action.VIEW -d "nostalgiapro://lists" -p com.thenostalgiapro.shelf
wait_loaded "/rankings.html"
sleep 2
adb exec-out screencap -p > android-media/03-lists.png
adb shell am start -a android.intent.action.VIEW -d "nostalgiapro://demo" -p com.thenostalgiapro.shelf
wait_loaded "/play/"
sleep 2
adb exec-out screencap -p > android-media/04-demo.png
ls -lh android-media
