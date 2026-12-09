"""Realistic 3D-style backgrounds for the Ricks-Clips look (owner's goal, 2026-12-08).
Usage (from work/<slug>):  python3 ../../tools/bg.py bg.json      bg.json = {"key": "scene description (place, era, light)", ...}
Writes web/bg/<key>.jpg (1188x2112: 9:16 + 10 % margin for parallax), raw files in bg_raw/. Free generator (image.pollinations.ai, no key):
outputs ~576x1024 with a small logo bottom-right -> cropped off, upscaled, sharpened, dark images brightened. Retries 3x per image;
if one still fails, the script says so: draw that scene's background with paint.js instead (never block the daily video).
Prompts: describe an EMPTY scene (no people, no text), the era/place, the light; the style suffix is added here."""
import sys, os, json, time, subprocess, urllib.parse
from PIL import Image, ImageFilter, ImageStat, ImageEnhance
SUF = ", stylized 3D render, Unreal Engine 5 style, soft cinematic lighting, highly detailed, vertical composition, empty scene, no people, no text"
spec = json.load(open(sys.argv[1])); seed = int(sys.argv[2]) if len(sys.argv) > 2 else 21
os.makedirs("bg_raw", exist_ok=True); os.makedirs("web/bg", exist_ok=True); failed = []
for k, p in spec.items():
    raw = f"bg_raw/{k}.jpg"; ok = os.path.exists(raw) and os.path.getsize(raw) > 20000
    for attempt in range(4):
        if ok: break
        time.sleep(58)  # PACE: free tier = 1 image / 45 s per IP (2026-12-09)
        u = "https://image.pollinations.ai/prompt/" + urllib.parse.quote(p + SUF) + f"?width=1080&height=1920&nologo=true&seed={seed + attempt}"
        r = subprocess.run(["curl", "-s", "-m", "180", "-o", raw, "-w", "%{http_code}", u], capture_output=True, text=True)
        ok = r.stdout == "200" and os.path.exists(raw) and os.path.getsize(raw) > 20000
        if not ok: time.sleep(10)
    if not ok: failed.append(k); continue
    im = Image.open(raw).convert("RGB"); w, h = im.size; h2 = int(h * 0.94); w2 = min(w, int(h2 * 9 / 16)); x0 = (w - w2) // 2
    im = im.crop((x0, 0, x0 + w2, h2)).resize((1188, 2112), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
    L = ImageStat.Stat(im.convert("L")).mean[0] / 255
    if L < 0.33: im = ImageEnhance.Brightness(im).enhance(min(1.7, 0.36 / max(L, 0.05)))
    ImageEnhance.Color(im).enhance(1.12).save(f"web/bg/{k}.jpg", quality=90); print("ok", k)
print("FAILED (draw these with paint.js):", failed) if failed else print("all backgrounds ready")
