"""Realistic 3D-style PROPS for the Ricks-Clips look (owner, 2026-12-08): objects as cut-out PNGs instead of flat drawings.
Usage (from work/<slug>):  python3 ../../tools/props.py props.json      props.json = {"key": "object description", "key2": {"p": "...", "bg": "dark", "colourful": true}}
  bg "dark" = ask a black background (for objects with white parts); colourful = object has no grey/white/pale parts; floor = remove a pale floor patch under it (bottom 40 %).
Writes web/props/<key>.png (transparent, trimmed). Free generator (image.pollinations.ai); the object is asked on a plain white
background, cut out with OpenCV GrabCut (needs opencv-contrib-python-headless; setup installs it). If one fails after 3 tries, keep the paint.js drawing for that object."""
import sys, os, json, time, subprocess, urllib.parse
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
SUF = ", single object, centered, isolated on a plain pure white background, studio product shot, stylized 3D render, soft lighting, no text, no logo, no hands"
spec = json.load(open(sys.argv[1])); seed = int(sys.argv[2]) if len(sys.argv) > 2 else 5
os.makedirs("props_raw", exist_ok=True); os.makedirs("web/props", exist_ok=True); failed = []
def cutout(path, out, colourful=False, floor=False):
    """GrabCut segmentation (handles grey gradient backgrounds and soft shadows), largest blob kept, feathered edge."""
    import cv2
    im = np.asarray(Image.open(path).convert("RGB")); h, w, _ = im.shape; im = im[: int(h * 0.93)].copy(); h = im.shape[0]
    mask = np.zeros(im.shape[:2], np.uint8); rect = (int(w * 0.05), int(h * 0.04), int(w * 0.90), int(h * 0.92))
    bgd = np.zeros((1, 65), np.float64); fgd = np.zeros((1, 65), np.float64)
    cv2.grabCut(cv2.cvtColor(im, cv2.COLOR_RGB2BGR), mask, rect, bgd, fgd, 6, cv2.GC_INIT_WITH_RECT)
    alpha = np.where((mask == 1) | (mask == 3), 1.0, 0.0).astype(np.float32)
    # remove leftover background patches (GrabCut keeps some shadow/floor): background-coloured pixels connected to the outside
    border = np.concatenate([im[2], im[-3], im[:, 2], im[:, -3]]).astype(np.float32); bgc = np.median(border, 0)
    imf = im.astype(np.float32); chroma = imf.max(2) - imf.min(2); val = imf.mean(2)
    bgl = (np.sqrt(((imf - bgc) ** 2).sum(2)) < 34) | ((chroma < 16) & (val < bgc.mean() + 8) & (val > 70))  # + grey cast shadows
    if colourful: bgl |= (chroma < 22) | (val > 165)  # object has no grey/white/pale parts: drop every such pixel reachable from outside
    if floor:  # light floor / shadow patch under the object: drop pale low-chroma pixels in the bottom 40 % of the picture
        rows = np.arange(im.shape[0])[:, None] > im.shape[0] * 0.6; bgl |= rows & (chroma < 40) & (val > 120)
    outside = alpha < 0.5
    for _ in range(3):
        lab, n = ndimage.label(bgl & (alpha > 0.5) | outside)
        touch = set(np.unique(lab[outside])) - {0}; alpha[np.isin(lab, list(touch)) & bgl] = 0; outside = alpha < 0.5
    alpha = ndimage.binary_opening(alpha > 0.5, iterations=2).astype(np.float32); alpha = ndimage.binary_fill_holes(alpha > 0.5).astype(np.float32)
    keep, nk = ndimage.label(alpha > 0.5)
    if nk > 1: sizes = ndimage.sum(np.ones_like(alpha), keep, range(1, nk + 1)); alpha = (keep == (1 + int(np.argmax(sizes)))).astype(np.float32)
    a = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5))
    rgba = Image.fromarray(im).convert("RGBA"); rgba.putalpha(a)
    bb = a.getbbox(); rgba = rgba.crop(bb) if bb else rgba
    rgba = rgba.resize((rgba.width * 2, rgba.height * 2), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2, percent=50))
    rgba.save(out); return float(alpha.mean())
for k, p in spec.items():
    o = p if isinstance(p, dict) else {"p": p}; p = o["p"]; suf = SUF.replace("plain pure white background", "plain flat black background") if o.get("bg") == "dark" else SUF
    raw = f"props_raw/{k}.jpg"; ok = os.path.exists(raw) and os.path.getsize(raw) > 15000
    for attempt in range(4):
        if ok: break
        time.sleep(58)  # PACE: free tier = 1 image / 45 s per IP (2026-12-09)
        u = "https://image.pollinations.ai/prompt/" + urllib.parse.quote(p + suf) + f"?width=1024&height=1024&nologo=true&seed={seed + attempt}"
        r = subprocess.run(["curl", "-s", "-m", "180", "-o", raw, "-w", "%{http_code}", u], capture_output=True, text=True)
        ok = r.stdout == "200" and os.path.exists(raw) and os.path.getsize(raw) > 15000
        if not ok: time.sleep(10)
    if not ok: failed.append(k); continue
    cov = cutout(raw, f"web/props/{k}.png", o.get("colourful", False), o.get("floor", False)); print("ok", k, "coverage", round(float(cov), 2))
    if cov < 0.04 or cov > 0.75: print("  WARNING: cut-out looks wrong for", k, "- check it or keep the drawing")
print("FAILED:", failed) if failed else print("all props ready")
