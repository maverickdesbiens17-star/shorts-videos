"""Helpers for the owner's real audio pack (toolkit/assets, Pixabay Content License — see assets/manifest.json).
Usage from work/<slug>/audio.py:  import sys; sys.path.insert(0, "../../tools"); import pack
  pack.sfx("whoosh_03")                      -> mono float array at 48 kHz, leading silence trimmed, short fade-out
  pack.place(buf, "impact_02", at, gain)     -> SFX starts (onset) at `at` s;  align="peak" puts its loudest moment at `at` (whooshes)
                                               wrap=True: anything before 0 / after the end wraps around (seamless loop videos)
  pack.loop_bed("quirky_01", dur)            -> music bed exactly `dur` s long that LOOPS seamlessly (tail crossfaded into the head at a
                                               rhythm-matched point); pack.bed(name, dur) = normal bed with 0.3 s fade-in / 1 s fade-out
  pack.MUSIC / pack.SFX                      -> available names
Claude cannot hear audio: always ask the owner to listen to the final mix."""
import os, glob, subprocess, numpy as np
SR = 48000
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets")
_cache = {}
MUSIC = sorted(os.path.basename(p)[6:-4] for p in glob.glob(os.path.join(ROOT, "music", "music_*.mp3")))
SFX = sorted(os.path.basename(p)[4:-4] for p in glob.glob(os.path.join(ROOT, "sfx", "sfx_*.mp3")))

def load(path):
    if path not in _cache:
        r = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True)
        _cache[path] = np.frombuffer(r.stdout, np.float32).astype(np.float64)
    return _cache[path]

def sfx(name, max_len=None, thr_db=-34):
    a = load(os.path.join(ROOT, "sfx", f"sfx_{name}.mp3")).copy()
    pk = np.abs(a).max() + 1e-9; idx = np.where(np.abs(a) > pk * 10 ** (thr_db / 20))[0]
    a = a[max(0, idx[0] - int(0.008 * SR)): idx[-1] + int(0.05 * SR)]
    if max_len: a = a[: int(max_len * SR)]
    nf = min(len(a) // 4, int(0.08 * SR)); a[-nf:] *= np.linspace(1, 0, nf) if nf else 1
    return a

def place(buf, name_or_sig, at, gain=1.0, align="onset", max_len=None, wrap=False, speed=1.0):
    s = sfx(name_or_sig, max_len) if isinstance(name_or_sig, str) else name_or_sig
    if speed != 1.0: s = np.interp(np.arange(0, len(s), speed), np.arange(len(s)), s)
    i = int(at * SR) - (int(np.argmax(np.abs(s))) if align == "peak" else 0)
    n = len(buf)
    idx = np.arange(i, i + len(s))
    if wrap: idx %= n; buf[idx] += gain * s  # np.add.at not needed: idx unique when len(s) <= n
    else:
        ok = (idx >= 0) & (idx < n); buf[idx[ok]] += gain * s[ok]
    return buf

def _env(a, hop):
    m = len(a) // hop; return np.sqrt((a[: m * hop].reshape(m, hop) ** 2).mean(1))

def loop_bed(name, dur, xf=0.6, skip=0.08):
    """A `dur`-second piece of the track that loops without a seam: picks a start s where the music at s + dur matches the music at s
    (onset-envelope correlation over 2 s, loud parts only), then crossfades the overhang into the head."""
    a = load(os.path.join(ROOT, "music", f"music_{name}.mp3")); n = int(dur * SR); x = int(xf * SR); hop = int(0.01 * SR)
    if len(a) < n + x + 3 * SR: a = np.concatenate([a] * (int((n + x) / len(a)) + 3))
    e = _env(a, hop); d = n // hop; w = 200; lo = int(len(e) * skip); best, bs = -9, lo
    med = np.median(e)
    for s in range(lo, len(e) - d - w - 1, 5):
        u, v = e[s: s + w], e[s + d: s + d + w]
        if u.mean() < med * 0.8 or v.mean() < med * 0.8: continue
        u2, v2 = u - u.mean(), v - v.mean(); c = (u2 * v2).sum() / (np.sqrt((u2 ** 2).sum() * (v2 ** 2).sum()) + 1e-9)
        c -= 0.5 * abs(np.log((u.mean() + 1e-9) / (v.mean() + 1e-9)))  # also match loudness
        if c > best: best, bs = c, s
    s = bs * hop; seg = a[s: s + n + x].copy(); out = seg[:n].copy()
    t = np.linspace(0, np.pi / 2, x); out[:x] = out[:x] * np.sin(t) + seg[n: n + x] * np.cos(t)
    return out

def bed(name, dur, start=0.0, fin=0.3, fout=1.0):
    a = load(os.path.join(ROOT, "music", f"music_{name}.mp3")); n = int(dur * SR); i = int(start * SR)
    while len(a) < i + n: a = np.concatenate([a, a])
    out = a[i: i + n].copy(); fi, fo = int(fin * SR), int(fout * SR)
    out[:fi] *= np.linspace(0, 1, fi); out[-fo:] *= np.linspace(1, 0, fo); return out
