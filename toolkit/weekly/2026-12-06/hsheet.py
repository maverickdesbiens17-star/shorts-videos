import sys, glob
from PIL import Image, ImageDraw
fs = sorted(glob.glob(sys.argv[1] + "/*.jpg")); cols = int(sys.argv[3]) if len(sys.argv) > 3 else 4
w, h = 640, 360; rows = (len(fs) + cols - 1) // cols
S = Image.new("RGB", (cols * w, rows * (h + 22)), "white"); d = ImageDraw.Draw(S)
for i, f in enumerate(fs):
    im = Image.open(f).resize((w, h)); x, y = (i % cols) * w, (i // cols) * (h + 22)
    S.paste(im, (x, y + 22)); d.text((x + 4, y + 4), f.split("/")[-1], fill="black")
S.save(sys.argv[2], quality=85)
