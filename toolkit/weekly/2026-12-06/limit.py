import numpy as np, soundfile as sf
from scipy.ndimage import maximum_filter1d
from scipy.signal import resample_poly, lfilter
x, sr = sf.read("mix.wav"); x = x * 10 ** (5.7 / 20)
up = resample_poly(x, 4, 1); pk = np.abs(up).reshape(-1, 4).max(1)[: len(x)]  # true-peak-ish envelope
ceil = 0.80; need = np.minimum(1.0, ceil / np.maximum(pk, 1e-9))
la = int(0.005 * sr); g = -maximum_filter1d(-need, size=2 * la + 1)  # min over window (lookahead both sides)
# smooth release (one-pole on attenuation, never above the required)
rel = np.exp(-1 / (0.08 * sr)); gs = np.empty_like(g); cur = 1.0
for i in range(len(g)):
    cur = min(g[i], rel * cur + (1 - rel) * g[i] if g[i] > cur else g[i]); gs[i] = cur
y = x * gs
print("peak", np.abs(resample_poly(y, 4, 1)).max())
sf.write("mix_lim.wav", y.astype(np.float32), sr)
