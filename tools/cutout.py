#!/usr/bin/env python3
"""
Cut the flat studio background out of the Dr. Scent product photography so every item can float
on the storefront's dark product stage — the way the design mockup renders its product art.

How it works (no ML, deterministic):
  1. Sample the four corner patches; their median is the studio background colour.
  2. Build a mask of "looks like background" = RGB distance from that colour under a tolerance.
  3. Flood-fill that mask inward from the image border (scipy binary_propagation) so only pixels
     CONNECTED to the edge are cleared. Bright or white areas *inside* the product stay opaque,
     and a soft contact shadow that is close to the background colour is removed with it.
  4. Feather the alpha edge 0.6 px, trim to the content box, then write WebP.

Any image whose background is not flat (corner spread too wide, or the fill would eat almost
everything) is left as-is and reported, so the storefront can present it on a light plate instead
of pretending it is a cutout.

Usage:  python3 tools/cutout.py [--limit N] [--out public/products]
"""
import argparse
import json
import os
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import binary_erosion, binary_propagation, label

ROOT = Path(__file__).resolve().parents[1]
CACHE = Path("/tmp/drscent-src-images")


def fetch(url: str, dest: Path) -> Path:
    if dest.exists() and dest.stat().st_size > 0:
        return dest
    dest.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["curl", "-sL", "--fail", url, "-o", str(dest)], check=True)
    return dest


def corners(a: np.ndarray, patch: int = 24):
    h, w = a.shape[:2]
    p = patch
    return np.array([
        a[0:p, 0:p].reshape(-1, 3).mean(axis=0),
        a[0:p, w - p:w].reshape(-1, 3).mean(axis=0),
        a[h - p:h, 0:p].reshape(-1, 3).mean(axis=0),
        a[h - p:h, w - p:w].reshape(-1, 3).mean(axis=0),
    ])


def cutout(src: Path, dst: Path, tol: float = 26.0, feather: float = 0.7) -> dict:
    im = Image.open(src).convert("RGBA")
    a = np.asarray(im).astype(np.float32)
    h, w = a.shape[:2]
    c = corners(a)
    bg = np.median(c, axis=0)
    flatness = float(np.abs(c - bg).max())          # how uniform the studio sweep is

    rgb = a[:, :, :3]
    diff = np.sqrt(((rgb - bg) ** 2).sum(axis=2))
    near_bg = diff < tol
    seed = np.zeros((h, w), dtype=bool)
    seed[0, :] = seed[-1, :] = seed[:, 0] = seed[:, -1] = True
    seed &= near_bg
    outside = binary_propagation(seed, mask=near_bg)

    # ---- contact shadow ----
    # A studio sweep throws a soft neutral shadow under the product. It is not background-coloured,
    # so the first fill leaves it as a pale plinth that looks like a grey box on a dark card.
    # Clear anything that is (a) neutral and no brighter than the sweep, (b) reachable from the
    # border, and (c) in the lower half of the frame — where a contact shadow can only be.
    lum = 0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]
    mx = rgb.max(axis=2)
    mn = rgb.min(axis=2)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
    bg_lum = float(0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2])
    shadowish = (diff < 95) & (sat < 0.13) & (lum <= bg_lum + 6)
    shadowish[int(h * 0.45):, :] |= False          # only the lower half can hold a contact shadow
    shadowish[: int(h * 0.45), :] = False
    seed2 = np.zeros((h, w), dtype=bool)
    seed2[0, :] = seed2[-1, :] = seed2[:, 0] = seed2[:, -1] = True
    seed2 &= shadowish
    shadows = binary_propagation(seed2, mask=shadowish) & ~outside
    if shadows.mean() < 0.22:            # never let the shadow pass eat the product
        outside = outside | shadows

    outside = binary_erosion(outside, iterations=1) if outside.mean() > 0.995 else outside

    covered = float((~outside).mean())
    if flatness > 14 or covered < 0.012 or covered > 0.94:
        return {"ok": False, "reason": f"not flat / unsuited (flatness={flatness:.1f}, subject={covered:.0%})",
                "bg": [int(x) for x in bg], "flatness": round(flatness, 1), "covered": round(covered, 3)}

    alpha = np.where(outside, 0.0, 255.0).astype(np.float32)
    a[:, :, 3] = alpha
    out = Image.fromarray(a.astype(np.uint8), "RGBA")
    r, g, b, al = out.split()
    al = al.filter(ImageFilter.GaussianBlur(feather))
    out = Image.merge("RGBA", (r, g, b, al))

    bbox = out.getbbox()
    if bbox:
        out = out.crop(bbox)
    dst.parent.mkdir(parents=True, exist_ok=True)
    out.save(dst, "WEBP", quality=92, method=6)
    return {"ok": True, "size": out.size, "bg": [int(x) for x in bg],
            "flatness": round(flatness, 1), "covered": round(float(covered), 3),
            "kb": round(dst.stat().st_size / 1024, 1)}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--out", default="public/products")
    ap.add_argument("--manifest", default="src/lib/product-art.json")
    ap.add_argument("--tol", type=float, default=26.0)
    args = ap.parse_args()

    products = json.loads((Path("/tmp/dsaudit/products.json")).read_text())
    if args.limit:
        products = products[: args.limit]

    out_dir = ROOT / args.out
    out_dir.mkdir(parents=True, exist_ok=True)
    manifest = {}
    ok = kept = 0
    for p in products:
        url = p.get("thumbnail")
        handle = p["handle"]
        if not url:
            manifest[handle] = {"art": None, "reason": "no image"}
            continue
        ext = url.rsplit(".", 1)[-1].split("?")[0].lower() or "webp"
        src = fetch(url, CACHE / f"{handle}.{ext}")
        rel = f"{args.out}/{handle}.webp"
        try:
            r = cutout(src, ROOT / rel, tol=args.tol)
        except Exception as e:                                     # noqa: BLE001
            r = {"ok": False, "reason": f"error: {e}"}
        if r["ok"]:
            manifest[handle] = {"art": "/" + rel.removeprefix("public/"), "bg": r["bg"], "w": r["size"][0], "h": r["size"][1]}
            ok += 1
        else:
            # keep the photograph as delivered; the storefront puts non-cutouts on a light plate
            raw = ROOT / args.out / f"{handle}-raw.webp"
            Image.open(src).convert("RGB").save(raw, "WEBP", quality=90, method=6)
            manifest[handle] = {"art": None, "photo": "/" + str(raw.relative_to(ROOT)).removeprefix("public/"), "reason": r["reason"]}
            kept += 1
            print(f"  ! {handle}: {r['reason']}")
        print(f"  {'✓' if r['ok'] else '·'} {handle}")

    (ROOT / args.manifest).parent.mkdir(parents=True, exist_ok=True)
    (ROOT / args.manifest).write_text(json.dumps(manifest, indent=1))
    print(f"\ncut out {ok}, kept as photo {kept}, manifest -> {args.manifest}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
