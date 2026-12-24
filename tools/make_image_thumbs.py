#!/usr/bin/env python3
"""Write display-sized WebP thumbnails and strip metadata.

    python3 tools/make_image_thumbs.py

Creates images/thumbs/<name>.webp for shelf covers and console hardware
photos used as small tiles. Full-size files stay in place for game-page
heroes and share cards. Also writes a 400px-wide header logo and a WebP
copy of the arcade hub card. Safe to re-run.
"""
import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "images")
THUMBS = os.path.join(IMG, "thumbs")
MAX_W = 360
LOGO_W = 400


def save_webp(im, dest, quality=78):
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    if im.mode not in ("RGB", "RGBA"):
        im = im.convert("RGBA" if "A" in im.getbands() else "RGB")
    im.save(dest, "WEBP", quality=quality, method=6, exact=False)


def thumb_one(src, dest, max_w=MAX_W):
    with Image.open(src) as im:
        im.load()
        w, h = im.size
        if w > max_w:
            nh = max(1, round(h * (max_w / float(w))))
            im = im.resize((max_w, nh), Image.Resampling.LANCZOS)
        save_webp(im, dest)


def real_photo_exists(stem):
    """True when images/<stem> has a real photo, not just a placeholder."""
    for ext in (".webp", ".jpg", ".jpeg", ".png"):
        if os.path.exists(os.path.join(IMG, stem + ext)):
            return True
    return False


def main():
    os.makedirs(THUMBS, exist_ok=True)
    made = 0
    skipped = 0
    # Placeholders first, then real photos, so a later placeholder pass
    # cannot overwrite a thumb made from RC's actual picture.
    sources = []
    for dirpath, dirnames, filenames in os.walk(IMG):
        dirnames[:] = [d for d in dirnames if d not in ("thumbs", "strip")]
        for name in filenames:
            low = name.lower()
            if not low.endswith((".webp", ".jpg", ".jpeg", ".png")):
                continue
            if name.startswith("np-script") or name.startswith("merch-fw-"):
                continue
            src = os.path.join(dirpath, name)
            rel = os.path.relpath(src, IMG)
            sources.append((rel.startswith("placeholders" + os.sep), src, rel, name))
    sources.sort(key=lambda row: (0 if row[0] else 1, row[2]))
    for is_placeholder, src, rel, name in sources:
        dest_name = name.rsplit(".", 1)[0] + ".webp"
        dest = os.path.join(THUMBS, dest_name)
        stem = dest_name.rsplit(".", 1)[0]
        if is_placeholder and real_photo_exists(stem):
            skipped += 1
            continue
        try:
            thumb_one(src, dest)
            made += 1
        except Exception as exc:
            skipped += 1
            print("skip", rel, exc)
    logo = os.path.join(IMG, "np-script.webp")
    if os.path.exists(logo):
        with Image.open(logo) as im:
            im.load()
            w, h = im.size
            if w > LOGO_W:
                nh = max(1, round(h * (LOGO_W / float(w))))
                im = im.resize((LOGO_W, nh), Image.Resampling.LANCZOS)
            save_webp(im, logo, quality=82)
            print(f"logo {im.size[0]}x{im.size[1]}")
    hub = os.path.join(ROOT, "arcade", "og-hub.jpg")
    hub_webp = os.path.join(ROOT, "arcade", "og-hub.webp")
    if os.path.exists(hub):
        with Image.open(hub) as im:
            im.load()
            w, h = im.size
            if w > 960:
                nh = max(1, round(h * (960 / float(w))))
                im = im.resize((960, nh), Image.Resampling.LANCZOS)
            save_webp(im.convert("RGB"), hub_webp, quality=76)
            print("arcade hub webp", os.path.getsize(hub_webp))
    print(f"{made} thumbs, {skipped} skipped")


if __name__ == "__main__":
    sys.exit(main())
