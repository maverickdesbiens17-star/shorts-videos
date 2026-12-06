"""Audio for the weekly compilation: each Short keeps its own finished mix; the new narration (Kokoro af_heart 0.94) gets an
original light 'studio' bed (plucked I-V-vi-IV in C, 104 bpm, soft bass + shaker) and SFX (whoosh on every cut, pops/thumps on
labels), music and SFX at 50 % (-6 dB) of the narration's gated RMS; narration loudness matched to the Shorts' level."""
import json, subprocess, numpy as np, soundfile as sf
from scipy.signal import lfilter, resample_poly
SR = 48000; rng = np.random.default_rng(7)
SECS = json.load(open("timeline.json")); NF = SECS[-1]["f0"] + SECS[-1]["frames"]; N = int(NF / 30 * SR)
V = "/home/claude/shorts-videos/videos/"
def env(n, a=0.005, r=0.2):
    e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na); e *= np.exp(-np.arange(n) / (r * SR)); return e
def place(buf, sig, at, gain=1.0):
    i = int(at * SR); j = min(len(buf), i + len(sig))
    if 0 <= i < len(buf): buf[i:j] += gain * sig[: j - i]
def tone(f, d): return np.sin(2 * np.pi * f * np.arange(int(d * SR)) / SR)
def lp(x, k=0.1): return lfilter([k], [1, -(1 - k)], x)
def noise(d): return rng.standard_normal(int(d * SR))
mid = lambda n: 440 * 2 ** ((n - 69) / 12)
def pluck(f, dur=1.2, bright=0.4):
    n = int(dur * SR); p = max(2, int(SR / f)); buf = rng.uniform(-1, 1, p); out = np.zeros(n)
    for i in range(n): j = i % p; out[i] = buf[j]; buf[j] = 0.996 * (bright * buf[j] + (1 - bright) * buf[(j + 1) % p])
    return lp(out, 0.5) * env(n, 0.002, dur * 0.5)
cache = {}
def pl(n, d=1.0):
    if (n, d) not in cache: cache[(n, d)] = pluck(mid(n), d)
    return cache[(n, d)]
def grms(x, thr=-45):
    w = int(0.05 * SR); fr = x[: len(x) // w * w].reshape(-1, w); r = np.sqrt((fr ** 2).mean(1) + 1e-12); db = 20 * np.log10(r); return np.sqrt((r[db > thr] ** 2).mean())
def whoosh(d=0.4): n = noise(d); return lp(n, 0.06) * np.sin(np.linspace(0, np.pi, len(n))) ** 2 * 3
def pop(f=600): return tone(f, 0.12) * np.linspace(1, 0, int(0.12 * SR)) ** 2
def thump(): s = tone(70, 0.25) + lp(noise(0.25), 0.25); return s * env(len(s), 0.001, 0.05)
def ting(f0=1568): s = sum(tone(f, 1.2) * a for f, a in [(f0, 1), (f0 * 1.5, 0.5), (f0 * 2, 0.3)]); return s * env(len(s), 0.001, 0.35)
def sweep(f0, f1, d): k = int(d * SR); f = np.linspace(f0, f1, k); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.linspace(0, np.pi, k))
def cheer(d=1.4):
    n = sum(lp(noise(d), 0.05 + 0.03 * i) * (1 + 0.5 * np.sin(2 * np.pi * (3 + i) * np.arange(int(d * SR)) / SR)) for i in range(4))
    return n * np.minimum(1, np.arange(len(n)) / (0.15 * SR)) * np.exp(-np.arange(len(n)) / (0.9 * SR)) * 1.5
def click(): return lp(noise(0.03), 0.9) * env(int(0.03 * SR), 0.0005, 0.005) + tone(2400, 0.03) * env(int(0.03 * SR), 0.0005, 0.01)

shorts = np.zeros(N); voice = np.zeros(N); music = np.zeros(N); sfx = np.zeros(N)
# word times like main.js
def words(sec):
    out = []
    for s in sec["gsegs"]:
        ws = s["text"].split(); wt = [len("".join(c for c in w if c.isalnum())) + 1.5 + (2 if w[-1] in ".,?:" else 0) for w in ws]; tt = s["start"]
        for w, k in zip(ws, wt): d = (s["end"] - s["start"]) * k / sum(wt); out.append(("".join(c for c in w.lower() if c.isalnum()), tt)); tt += d
    return out
def TW(sec, w, n=0):
    hits = [t for x, t in words(sec) if x == w]
    if n >= len(hits): raise SystemExit("missing " + w)
    return hits[n]
BPM = 104; beat = 60 / BPM; PROG = [[48, 55, 60, 64], [43, 50, 55, 59], [45, 52, 57, 60], [41, 48, 53, 57]]
MEL = [76, 74, 72, 74, 76, 79, 76, 74, 72, 71, 72, 74, 72, 69, 67, 69]
for sec in SECS:
    t0, dur = sec["t0"], sec["dur"]
    if sec["kind"] == "story":
        wav = f"/tmp/{sec['slug']}.wav"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", V + sec["file"], "-vn", "-ac", "1", "-ar", str(SR), wav], check=True)
        a, _ = sf.read(wav); a = a[: int(dur * SR)]; place(shorts, a, t0)
        place(sfx, whoosh(0.45), t0 - 0.2, 0.5); continue
    v, vsr = sf.read(f"voice/{sec['name']}/voice.wav"); v = resample_poly(v, 2, 1); place(voice, v, t0)
    # bed
    m = np.zeros(int(dur * SR) + SR); t = 0.0; b = sec["f0"] // 30 % 4
    while t < dur:
        ch = PROG[b % 4]
        for k in range(4):
            place(m, pl(ch[0] - 12, 1.6) * 1.2, t + k * beat if k == 0 else 1e9)
            for j, n in enumerate(ch[1:]): place(m, pl(n + 12, 0.7) * 0.45, t + k * beat + j * beat / 3)
            place(m, lp(noise(0.06), 0.8) * env(int(0.06 * SR), 0.001, 0.02) * 0.5, t + k * beat + beat / 2)
        for k in range(4): place(m, pl(MEL[(b % 4) * 4 + k], 0.9) * 0.6, t + k * beat)
        b += 1; t += 4 * beat
    m = m[: int(dur * SR)]; fi = int(0.25 * SR); fo = int(0.8 * SR); m[:fi] *= np.linspace(0, 1, fi); m[-fo:] *= np.linspace(1, 0, fo)
    place(music, m, t0)
    # sfx: whoosh on every sentence cut, ting at section start
    for i, s in enumerate(sec["gsegs"]): place(sfx, whoosh(0.35), s["start"] - 0.15, 0.4)
    place(sfx, ting(1760), t0 + 0.05, 0.3)
    nm = sec["name"]
    cues = {"intro": [("spy", lambda: ting(2093)), ("tiger", thump), ("poop", lambda: pop(300)), ("town", thump), ("sold", lambda: ting(2637)), ("internet", click), ("banned", thump), ("rain", lambda: lp(noise(1.0), 0.3) * np.sin(np.linspace(0, np.pi, SR)) * 2), ("seven", lambda: sweep(500, 1400, 0.5)), ("true", thump), ("made", thump), ("last", lambda: sweep(1400, 400, 0.6)), ("twist", thump)],
            "b1": [("secret", thump), ("trails", lambda: pop(500)), ("air", lambda: whoosh(0.8)), ("spies", lambda: ting(1760)), ("gadgets", lambda: pop(800)), ("look", thump), ("next", lambda: pop(800)), ("sold", lambda: ting(2637)), ("internet", click)],
            "b2": [("headlines", thump), ("world", lambda: ting(2093)), ("tiny", lambda: pop(900)), ("show", lambda: cheer(1.0)), ("1939", thump), ("viral", lambda: sweep(500, 1300, 0.4)), ("goldfish", lambda: pop(600))],
            "b3": [("craze", lambda: pop(700)), ("two", thump), ("students", lambda: cheer(1.0)), ("headline", thump), ("bun", lambda: pop(500)), ("lost", lambda: sweep(900, 300, 0.5))],
            "b4": [("today", lambda: ting(1760)), ("year", thump), ("ban", thump), ("special", lambda: ting(2637)), ("problem", thump), ("wrong", lambda: sweep(900, 300, 0.5))],
            "b5": [("faded", lambda: sweep(1200, 400, 0.6)), ("1920s", thump), ("lesson", lambda: ting(1760)), ("words", thump), ("judges", thump), ("crisp", lambda: pop(700))],
            "b6": [("lost", thump), ("tax", lambda: ting(2093)), ("word", lambda: pop(700)), ("million", lambda: cheer(0.8)), ("last", lambda: sweep(1200, 500, 0.5)), ("toy", lambda: pop(900)), ("blamed", thump)],
            "outro": [("true", thump), ("craziest", lambda: pop(700)), ("comments", lambda: pop(900)), ("subscribe", click), ("happened", lambda: ting(2093)), ("every", thump)]}
    for w, f in cues[nm]: place(sfx, f(), TW(sec, w), 0.5)
    if nm == "outro":
        for i in range(6): place(sfx, lp(noise(0.09), 0.5) * env(int(0.09 * SR), 0.002, 0.03), TW(sec, "new") - t0 + t0 + i * 0.45, 0.6)
# levels: bed/sfx at -6 dB of narration (gated RMS); narration matched to the Shorts
vr = grms(voice); music *= 0.5 * vr / grms(music); sfx *= 0.5 * vr / grms(sfx)
pk = np.abs(voice).max() * 0.7; sfx = np.clip(sfx, -pk, pk)
print("music vs voice dB:", round(20 * np.log10(grms(music) / vr), 2), " sfx vs voice dB:", round(20 * np.log10(grms(sfx) / vr), 2))
narr = voice + music + sfx * (np.abs(shorts) < 1e-6) + 0
narr = voice + music
target = grms(shorts); k = target / grms(voice + music) * 1.0
mix = shorts + (voice + music) * k + sfx * k * 1.0
print("narration gain", round(20 * np.log10(k), 2), "dB")
mix /= max(1.0, np.abs(mix).max() / 0.97)
sf.write("mix.wav", mix.astype(np.float32), SR); print("len", N / SR)
