"""Original synthesized score + SFX for holy-smoke (a pope threatens excommunication over snuff in Seville churches; later the
papacy sells tobacco): SPANISH BAROQUE FOLIA in 3/4 at 100 bpm, D minor (strummed baroque guitar, bass, castanets, harpsichord-like lead),
pizzicato mystery for the open loop, timpani for the bull, a ROMAN TARANTELLA in D major 6/8 (mandolin tremolo, tambourine) after the
U-turn = the business half, quiet folia reprise at the end. SFX: whoosh on every cut, snuff sniffs, sneezes, stamps, bells, seal slam,
door slam, record scratch, coins / cash register, paper rip, shutter rattle, comment pop."""
import json, numpy as np, soundfile as sf
from scipy.signal import lfilter
SR = 48000
voice, vsr = sf.read("voice/voice.wav")
x = np.arange(len(voice) * 2) / 2.0
voice = np.interp(x, np.arange(len(voice)), voice)
N = len(voice); rng = np.random.default_rng(1970)
STARTS = json.load(open("starts.json"))

def env(n, a=0.005, r=0.2):
    e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    e *= np.exp(-np.arange(n) / (r * SR)); return e
def place(buf, sig, at, gain=1.0):
    i = int(at * SR); j = min(len(buf), i + len(sig))
    if 0 <= i < len(buf): buf[i:j] += gain * sig[: j - i]
def tone(f, dur): return np.sin(2 * np.pi * f * np.arange(int(dur * SR)) / SR)
def lp(sig, k=0.1): return lfilter([k], [1, -(1 - k)], sig)
def noise(dur): return rng.standard_normal(int(dur * SR))
mid = lambda n: 440 * 2 ** ((n - 69) / 12)
def pluck(f, dur=1.2, bright=0.35):
    n = int(dur * SR); p = max(2, int(SR / f)); buf = rng.uniform(-1, 1, p); out = np.zeros(n)
    for i in range(n):
        j = i % p; out[i] = buf[j]; buf[j] = 0.995 * (bright * buf[j] + (1 - bright) * buf[(j + 1) % p])
    return lp(out, 0.5) * env(n, 0.002, dur * 0.45)
cache = {}
def pl(n, dur=1.0):
    k = (n, dur)
    if k not in cache: cache[k] = pluck(mid(n), dur)
    return cache[k]
def chord(notes, dur=0.9): return sum(pl(n, dur) for n in notes) / len(notes)
def vib(n, dur=0.8):
    t = np.arange(int(dur * SR)) / SR; f = mid(n)
    return (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t * 8)) * env(len(t), 0.003, 0.35) * (1 + 0.25 * np.sin(2 * np.pi * 5.5 * t))

# word times (same weighting as main.js)
SEGS = json.load(open("voice/segments.json")); WORDS = []
for s in SEGS:
    ws = s["text"].split(); wt = [len("".join(c for c in w if c.isalnum())) + 1.5 + (2 if w[-1] in ".,?:" else 0) for w in ws]; tt = s["start"]
    for w, k in zip(ws, wt): d = (s["end"] - s["start"]) * k / sum(wt); WORDS.append(("".join(c for c in w.lower() if c.isalnum()), tt)); tt += d
def T_(w, n=0):
    hits = [t for x, t in WORDS if x == w]; return hits[n] if n < len(hits) else 1e9
SEG = lambda i: SEGS[i]["start"] if i < len(SEGS) else 1e9

# ---------------- music ----------------
sfx = np.zeros(N)
def whoosh(d=0.4):
    n = noise(d); e = np.sin(np.linspace(0, np.pi, len(n))) ** 2; return lp(n, 0.06) * e * 3
def ting(f0=1568):
    s = sum(tone(f, 1.2) * a for f, a in [(f0, 1), (f0 * 1.5, 0.5), (f0 * 2, 0.3)]); return s * env(len(s), 0.001, 0.35)
def thunk(): s = tone(90, 0.3) + lp(noise(0.3), 0.3) * 0.5; return s * env(len(s), 0.001, 0.07)
def pop(f=600): return tone(f, 0.12) * np.linspace(1, 0, int(0.12 * SR)) ** 2
def sweep(f0, f1, d, wave=np.sin):
    k = int(d * SR); f = np.linspace(f0, f1, k); return wave(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.linspace(0, np.pi, k))
def drumroll(d): n = noise(d) * (0.6 + 0.4 * np.sin(2 * np.pi * 28 * np.arange(int(d * SR)) / SR)); return lp(n, 0.25) * np.linspace(0.3, 1, len(n))
def crash(): return lp(noise(1.6), 0.7) * env(int(1.6 * SR), 0.001, 0.5)
def fanfare():
    out = np.zeros(int(1.4 * SR))
    for i, (n, d) in enumerate([(65, 0.15), (69, 0.15), (72, 0.15), (77, 0.9)]):
        tt = np.arange(int(d * SR)) / SR; f = mid(n); s = np.sign(np.sin(2 * np.pi * f * tt)) * 0.4 + np.sin(2 * np.pi * f * tt)
        place(out, lp(s, 0.2) * env(len(tt), 0.01, d), [0, 0.15, 0.3, 0.45][i])
    return out
def cheer(d=1.6):
    n = sum(lp(noise(d), 0.05 + 0.03 * i) * (1 + 0.5 * np.sin(2 * np.pi * (3 + i) * np.arange(int(d * SR)) / SR)) for i in range(4))
    return n * np.minimum(1, np.arange(len(n)) / (0.15 * SR)) * np.exp(-np.arange(len(n)) / (0.9 * SR)) * 1.5
def splash(): n = lp(noise(0.6), 0.35); return n * env(len(n), 0.002, 0.18) * 1.5
def gush(d=1.0): n = lp(noise(d), 0.15); return n * np.sin(np.linspace(0, np.pi, len(n))) * 2
def bell(): return ting(1320) + 0.6 * ting(1980)
def typer(): return lp(noise(0.03), 0.8) * env(int(0.03 * SR), 0.0005, 0.006)
def heehaw():
    out = np.zeros(int(1.2 * SR))
    for i, (f0, f1) in enumerate([(900, 600), (300, 260), (900, 600), (300, 260)]):
        k = int(0.28 * SR); f = np.linspace(f0, f1, k); s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.sin(np.linspace(0, np.pi, k))
        place(out, lp(s, 0.3), i * 0.29)
    return out
def buzzer(): return lp(np.sign(np.sin(2 * np.pi * 110 * np.arange(int(0.4 * SR)) / SR)), 0.2) * env(int(0.4 * SR), 0.005, 0.3)
def wahwah():
    out = np.zeros(int(2.2 * SR))
    for i, n in enumerate([58, 57, 56, 55]):
        d = 0.45 if i < 3 else 1.0; tt = np.arange(int(d * SR)) / SR; f = mid(n) * (1 + (0.02 * np.sin(2 * np.pi * 6 * tt) if i == 3 else 0))
        s = lp(np.sign(np.sin(2 * np.pi * np.cumsum(np.full(len(tt), 1.0) * f) / SR)), 0.12) * np.sin(np.linspace(0, np.pi, len(tt)))
        place(out, s, i * 0.45)
    return out
def rewind(d=1.1):
    out = np.zeros(int(d * SR))
    for i in range(14): place(out, sweep(2400, 900, 0.07), i * d / 14, 0.6)
    return out + 0.3 * lp(noise(d), 0.3) * np.sin(np.linspace(0, np.pi, int(d * SR)))
def flip(): return lp(noise(0.12), 0.4) * env(int(0.12 * SR), 0.002, 0.04)
def chime(): return sum(ting(f) * 0.4 for f in (2093, 2637, 3136))
def scribble(): return lp(noise(0.18), 0.6) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 22 * np.arange(int(0.18 * SR)) / SR))) * 0.6
def beep(): return np.sign(tone(440, 0.18)) * 0.3 * env(int(0.18 * SR), 0.005, 0.15)

def thunder(): n = lp(noise(2.0), 0.02) * 6; return n * env(len(n), 0.01, 0.6)
def woof(): s = sweep(420, 260, 0.18, lambda p: np.sign(np.sin(p))) * 0.5; return lp(s, 0.25)
def oink(): s = sweep(300, 220, 0.25, lambda p: np.sign(np.sin(p)) * 0.5 + np.sin(3 * p)); return lp(s, 0.2) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 30 * np.arange(len(s)) / SR)))
def cluck(): return sum(np.roll(np.pad(lp(sweep(900, 600, 0.06), 0.4), (0, int(0.4 * SR))), int(i * 0.1 * SR)) for i in range(3))
def chirp(): return np.concatenate([sweep(2600, 3600, 0.08), sweep(3200, 2300, 0.1)])
def shh(): n = lp(noise(0.7), 0.6) - lp(noise(0.7), 0.1); return n * np.sin(np.linspace(0, np.pi, len(n)))
def click(): return lp(noise(0.03), 0.9) * env(int(0.03 * SR), 0.0005, 0.005) + tone(2400, 0.03) * env(int(0.03 * SR), 0.0005, 0.01)
def magic(d=0.9): return sum(sweep(800 * (1 + i * 0.5), 2400 * (1 + i * 0.5), d) * 0.3 for i in range(3))
def conch(): tt = np.arange(int(1.4 * SR)) / SR; f = 233 * (1 + 0.01 * np.sin(2 * np.pi * 5 * tt)); return lp(np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)), 0.1) * np.minimum(1, tt / 0.2) * np.minimum(1, (1.4 - tt) / 0.3)
def errbeep(): return np.concatenate([beep(), np.zeros(int(0.06 * SR)), beep() * 0.8])

def bike_bell(): return ting(2637) * 0.8 + np.roll(np.pad(ting(2637) * 0.6, (0, int(0.2 * SR))), int(0.16 * SR))[: len(ting(2637))] if False else np.concatenate([ting(2637)[: int(0.16 * SR)], ting(2637)])
def thump(): s = tone(70, 0.25) + lp(noise(0.25), 0.25); return s * env(len(s), 0.001, 0.05)
def clank(): s = sum(tone(f, 0.6) * a for f, a in [(523, 1), (1187, 0.7), (1810, 0.5), (2730, 0.4)]); return s * env(len(s), 0.001, 0.12) + 0.6 * lp(noise(0.6), 0.5) * env(int(0.6 * SR), 0.001, 0.08)
def roar(d=1.3): n = lp(noise(d), 0.04) * (1 + 0.6 * np.sin(2 * np.pi * 34 * np.arange(int(d * SR)) / SR)); return n * np.sin(np.linspace(0, np.pi, len(n))) ** 0.5 * 5
def buzz(d=1.2): tt = np.arange(int(d * SR)) / SR; f = 560 + 40 * np.sin(2 * np.pi * 3 * tt); return lp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)), 0.3) * 0.3 * np.sin(np.linspace(0, np.pi, len(tt)))
def neigh(): return sweep(900, 1400, 0.25) * 0.6 + np.pad(sweep(1300, 700, 0.6) * (1 + 0.5 * np.sin(2 * np.pi * 18 * np.arange(int(0.6 * SR)) / SR)), (int(0.2 * SR), 0))[: int(0.85 * SR)].__array__() * 0 + 0
def grunt(): s = sweep(140, 90, 0.5, lambda p: np.sign(np.sin(p))); return lp(s, 0.1) * 0.8
def whistle(): tt = np.arange(int(0.7 * SR)) / SR; f = 2600 + 200 * np.sign(np.sin(2 * np.pi * 30 * tt)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(tt), 0.01, 0.5) * 0.6
def zip_(): return sweep(300, 1600, 0.25) * 0.5
def tick(): return lp(noise(0.02), 0.9) * env(int(0.02 * SR), 0.0005, 0.004)

def wind(d=1.5): n = lp(noise(d), 0.02) * 5 * (0.7 + 0.3 * np.sin(2 * np.pi * 0.7 * np.arange(int(d * SR)) / SR)); return n * np.sin(np.linspace(0, np.pi, len(n)))
def gull(): return np.concatenate([sweep(1800, 2600, 0.12), sweep(2400, 1500, 0.25)]) * 0.5
def creak(): tt = np.arange(int(0.6 * SR)) / SR; f = 180 + 60 * np.sin(2 * np.pi * 1.5 * tt); return lp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)), 0.15) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 40 * tt))) * np.sin(np.linspace(0, np.pi, len(tt))) * 0.4
def crackle(d=1.5):
    out = np.zeros(int(d * SR))
    for i in range(int(d * 25)): place(out, lp(noise(0.01), 0.9) * env(int(0.01 * SR), 0.0002, 0.002), rng.uniform(0, d - 0.02), rng.uniform(0.2, 1))
    return out
def chop(): c = clank()[: int(0.3 * SR)]; return thunk() * 1.2 + c * 0.15

def page(): return lp(noise(0.09), 0.5) * env(int(0.09 * SR), 0.002, 0.03)
def snore(): tt = np.arange(int(0.9 * SR)) / SR; s = lp(noise(0.9), 0.04) * (0.5 + 0.5 * np.sin(2 * np.pi * 30 * tt)) * np.sin(np.linspace(0, np.pi, len(tt))) * 3; return s
def glass():
    out = np.zeros(int(1.4 * SR))
    for i in range(18): place(out, ting(rng.uniform(2500, 5200)) * 0.4, rng.uniform(0, 0.5), rng.uniform(0.3, 1))
    return out + lp(noise(1.4), 0.8) * env(int(1.4 * SR), 0.001, 0.15)

def T2(w, n=0):
    v = T_(w, n)
    if v > 1e8: raise SystemExit("missing word " + w)
    return v
voice = np.concatenate([voice, np.zeros(int(0.65 * SR))]); N = len(voice); sfx = np.zeros(N)



music = np.zeros(N); BPM = 100; q = 60 / BPM; bar = 3 * q
def timp(n, d=0.6): tt = np.arange(int(d * SR)) / SR; return (np.sin(2 * np.pi * mid(n) * tt) + 0.3 * lp(noise(d), 0.05) * 3) * env(len(tt), 0.002, 0.25)
def cast(): n = lp(noise(0.05), 0.85) - lp(noise(0.05), 0.2); return n * env(len(n), 0.0005, 0.01) * 1.2
def tamb(): return add(lp(noise(0.12), 0.9) * env(int(0.12 * SR), 0.001, 0.05), ting(5200)[: int(0.12 * SR)] * 0.2)
def strum(notes, d=0.6, gap=0.012): out = np.zeros(int((d + 0.1) * SR)); [place(out, pl(n, d), i * gap, 1 / len(notes)) for i, n in enumerate(notes)]; return out
def harp(n, d=0.4): return pl(n, d) * 1.2
def pizz(n): return pl(n, 0.4) * 1.4
def add(*xs):
    out = np.zeros(max(len(x) for x in xs))
    for x in xs: out[: len(x)] += x
    return out
# Folia: Dm A Dm C F C Dm A | Dm A Dm C F C Dm-A Dm
FOL = [[50, 53, 57, 62], [45, 52, 57, 61], [50, 53, 57, 62], [48, 52, 55, 60], [53, 57, 60, 65], [48, 52, 55, 60], [50, 53, 57, 62], [45, 52, 57, 61]]
FMEL = [[74, 74, 76], [73, None, 76], [77, 76, 74], [72, None, 74], [77, 79, 81], [79, 77, 76], [74, 76, 77], [76, None, 73]]
TAR = [[50, 54, 57], [45, 49, 52], [50, 54, 57], [43, 47, 50], [45, 49, 52], [50, 54, 57]]
TMEL = [74, 78, 81, 78, 74, 78, 73, 76, 79, 76, 73, 76, 74, 78, 81, 86, 81, 78, 79, 83, 79, 76, 79, 83, 81, 78, 76, 73, 76, 79, 74, 74, 74, 74, None, None]
MYST = (SEG(2) - 0.05, SEG(3) - 0.05); BIZ = (SEG(6) - 0.05, SEG(10) - 0.05); END = SEG(10) - 0.05
t = 0.0; b = 0
while t < N / SR:
    if MYST[0] <= t < MYST[1]:
        for k, n in enumerate([38, 41, 44]): place(music, pizz(n + 12), t + k * q, 0.7)
        place(music, harp(86, 0.6), t, 0.12); t += bar; b += 1; continue
    if BIZ[0] <= t < BIZ[1]:  # tarantella 6/8, two beats of dotted quarters per "bar" of 0.9 s
        tb = 0.9; e = tb / 6; ch_ = TAR[b % 6]
        place(music, pl(ch_[0] - 12, 0.4), t, 0.9); place(music, pl(ch_[0] - 5, 0.4), t + 3 * e, 0.7)
        for k in (1, 2, 4, 5): place(music, strum(ch_, 0.25, 0.006), t + k * e, 0.5)
        for k in range(6): place(music, tamb(), t + k * e, 0.25 if k % 3 else 0.45)
        for k in range(6):
            n = TMEL[(b * 6 + k) % len(TMEL)]
            if n is not None:
                for r in range(3): place(music, pl(n, 0.12), t + k * e + r * e / 3, 0.25)  # mandolin tremolo
        t += tb; b += 1; continue
    lvl = 0.7 if t >= END else 1.0
    ch_ = FOL[b % 8]
    place(music, pl(ch_[0] - 12, 1.2), t, 0.9 * lvl)
    place(music, strum(ch_, 0.8), t, 0.7 * lvl); place(music, strum(ch_, 0.5), t + q * 1.5, 0.45 * lvl); place(music, strum(ch_, 0.5), t + 2 * q, 0.45 * lvl)
    for k in (0, 1.5, 2, 2.5): place(music, cast(), t + k * q, 0.5 * lvl)
    for k, n in enumerate(FMEL[b % 8]):
        if n is not None: place(music, harp(n, 0.5 if k < 2 else 0.8), t + k * q, 0.45 * lvl)
    if SEG(3) - 0.05 <= t < SEG(6) - 0.05: place(music, timp(38, 0.5), t, 0.5)
    t += bar; b += 1
place(music, strum([50, 53, 57, 62, 65, 69], 2.5, 0.03), DUR_END := (N / SR - 2.6), 0.6)
fade = np.ones(N); nf = int(1.0 * SR); fade[-nf:] = np.linspace(1, 0, nf); music *= fade

# ---------------- SFX ----------------
for s in STARTS[1:]: place(sfx, whoosh(0.35), s - 0.15, 0.25)
def add(*xs):
    out = np.zeros(max(len(x) for x in xs))
    for x in xs: out[: len(x)] += x
    return out
def stampS(): return add(thunk() * 1.2, page() * 0.6)
def punch(): return lp(noise(0.15), 0.25) * env(int(0.15 * SR), 0.001, 0.04) * 2 + tone(80, 0.15) * env(int(0.15 * SR), 0.001, 0.05)
def ooh(d=1.0): tt = np.arange(int(d * SR)) / SR; f = 220 + 60 * np.sin(np.pi * tt / d); s = sum(lp(np.sign(np.sin(2 * np.pi * np.cumsum(f * (1 + 0.01 * i)) / SR)), 0.05) for i in range(5)); return s * np.sin(np.linspace(0, np.pi, len(tt))) * 0.4
def slidewh(up=True): return sweep(500, 1800, 0.5) if up else sweep(1800, 400, 0.5)
def murmur(d=1.6): return sum(lp(noise(d), 0.03 + 0.02 * i) * (1 + 0.6 * np.sin(2 * np.pi * (2 + i * 1.3) * np.arange(int(d * SR)) / SR)) for i in range(4)) * np.sin(np.linspace(0, np.pi, int(d * SR))) * 1.5
def unroll(d=0.4): out = np.zeros(int(d * SR)); [place(out, page() * 0.7, i * d / 6) for i in range(6)]; return out
def squelch(): tt = np.arange(int(0.35 * SR)) / SR; f = 160 + 120 * np.sin(2 * np.pi * 6 * tt); return lp(np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 25 * tt))), 0.2) * env(len(tt), 0.005, 0.15)
def puff_(): n = lp(noise(0.4), 0.1); return n * env(len(n), 0.01, 0.12) * 2
def steps(n=4, gap=0.3): out = np.zeros(int((n * gap + 0.2) * SR)); [place(out, thump() * 0.6, i * gap) for i in range(n)]; return out
def jingle(d=1.0): out = np.zeros(int(d * SR)); [place(out, ting(rng.choice([2349, 2637, 2960, 3136])) * 0.35, rng.uniform(0, d - 0.3)) for _ in range(12)]; return out
def clankbars(): return add(clank() * 0.8, thunk())
def zipup(): return sweep(400, 1600, 0.22) * 0.6
def zipdown(): return sweep(1600, 400, 0.22) * 0.6
def yoyo_(n=2, gap=0.32): out = np.zeros(int((n * gap + 0.3) * SR)); [place(out, zipdown() if i % 2 == 0 else zipup(), i * gap) for i in range(n)]; return out
def policewh(): tt = np.arange(int(0.6 * SR)) / SR; f = 2800 + 250 * np.sign(np.sin(2 * np.pi * 28 * tt)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(tt), 0.01, 0.4) * 0.6
def moo(): tt = np.arange(int(1.0 * SR)) / SR; f = 130 - 20 * tt; return lp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)), 0.06) * np.sin(np.linspace(0, np.pi, len(tt))) * 0.9
def creaks(): out = np.zeros(int(0.9 * SR)); [place(out, lp(noise(0.06), 0.4) * env(int(0.06 * SR), 0.001, 0.02) * 1.5, i * 0.13) for i in range(6)]; return out
def rainbed(d): n = lp(noise(d), 0.5) * 0.7 + lp(noise(d), 0.08) * 1.2; return n * np.minimum(1, np.arange(len(n)) / (0.4 * SR)) * np.minimum(1, (len(n) - np.arange(len(n))) / (0.6 * SR))
def rattle(): out = np.zeros(int(0.7 * SR)); [place(out, lp(noise(0.03), 0.8) * env(int(0.03 * SR), 0.0005, 0.008) * 1.4, rng.uniform(0, 0.6)) for _ in range(10)]; return out
def heathum(d=1.2): tt = np.arange(int(d * SR)) / SR; return lp(noise(d), 0.01) * 4 * np.sin(np.linspace(0, np.pi, len(tt)))

def shutter(): return add(click() * 1.5, lp(noise(0.08), 0.5) * env(int(0.08 * SR), 0.001, 0.02))
def squeak(): return sweep(900, 1500, 0.12) * 0.5 + np.pad(sweep(1500, 1000, 0.15) * 0.5, (int(0.12 * SR), 0))[: int(0.12 * SR)].__array__() * 0
def rip(): n = noise(0.45); return lp(n, 0.7) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 45 * np.arange(len(n)) / SR))) * env(len(n), 0.002, 0.2) * 1.2
def kaching(): return add(ting(2637) * 0.6, ting(3520) * 0.5, clank()[: int(0.3 * SR)] * 0.3)
def churchbell(): s = sum(tone(f, 2.0) * a for f, a in [(392, 1), (784, 0.5), (941, 0.35), (1176, 0.25)]); return s * env(len(s), 0.002, 0.7)
def bang(): return add(thump() * 1.5, thunk())
def cry(): tt = np.arange(int(0.6 * SR)) / SR; f = 520 + 120 * np.sin(2 * np.pi * 3 * tt); return lp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)), 0.2) * np.sin(np.linspace(0, np.pi, len(tt))) * 0.4
def scratch(): return sweep(1200, 200, 0.35, lambda p: np.sign(np.sin(p))) * 0.4
def spin(): out = np.zeros(int(0.5 * SR)); [place(out, page() * 0.8, i * 0.07) for i in range(7)]; return out
def sniff(): n = lp(noise(0.35), 0.5) - lp(noise(0.35), 0.08); return n * np.sin(np.linspace(0, np.pi, len(n))) ** 2 * 1.4
def sneezeS(): a = sweep(300, 700, 0.35) * 0.3 + lp(noise(0.35), 0.2) * np.linspace(0, 0.5, int(0.35 * SR)); b = lp(noise(0.4), 0.6) * env(int(0.4 * SR), 0.002, 0.12) * 2.2; return np.concatenate([a, b])
def slam(): return add(thump() * 2.0, thunk() * 1.5, lp(noise(0.8), 0.05) * env(int(0.8 * SR), 0.001, 0.25) * 3)
def shutterR(d=1.2): out = np.zeros(int(d * SR)); [place(out, lp(noise(0.03), 0.7) * env(int(0.03 * SR), 0.0005, 0.01) * 1.2, i * 0.045) for i in range(int(d / 0.045) - 1)]; return out
def cash(): return add(kaching(), np.pad(rattle(), (int(0.05 * SR), 0)))
place(sfx, sneezeS(), 0.35, 0.55); place(sfx, churchbell() * 0.5, 0.05, 0.2)
place(sfx, stampS(), T2("excommunication", 0) + 0.2, 0.8); place(sfx, bang(), T2("threatened"), 0.3)
place(sfx, clank()[: int(0.3 * SR)], T2("pinch", 0), 0.3); place(sfx, sniff(), T2("tobacco", 0), 0.5)
place(sfx, murmur(1.0) * 0.5, SEG(1), 0.25); [place(sfx, sniff(), T2("sniffing") + i * 0.3, 0.35) for i in range(3)]; place(sfx, sniff(), T2("snuff") + 0.1, 0.6)
place(sfx, churchbell() * 0.6, T2("mass"), 0.3)
[place(sfx, sneezeS(), T2("sneezing") + i * 0.22, 0.5 - i * 0.05) for i in range(4)]; place(sfx, ooh(0.8) * 0.5, T2("prayers"), 0.25)
place(sfx, drumroll(1.0) * 0.5, T2("wait"), 0.25); place(sfx, cash(), T2("sold", 0) + 0.05, 0.55)
place(sfx, churchbell(), SEG(3), 0.4); place(sfx, stampS(), SEG(3) + 0.1, 0.5); place(sfx, unroll(), T2("complained"), 0.4)
place(sfx, fanfare(), T2("urban"), 0.4); place(sfx, slam(), T2("struck") + 0.22, 0.8)
place(sfx, ting(880), T2("church", 0), 0.35); place(sfx, slidewh(True), T2("youre"), 0.4); place(sfx, slam(), T2("out") + 0.33, 0.9); place(sfx, stampS(), T2("church", 1), 0.7)
place(sfx, pop(700), T2("banned", 0), 0.45); place(sfx, churchbell() * 0.7, T2("saint"), 0.35); place(sfx, stampS(), T2("saint") + 0.05, 0.5)
place(sfx, scratch(), SEG(6) - 0.05, 0.7); place(sfx, slidewh(True), SEG(6) + 0.3, 0.4)
place(sfx, cash(), T2("sales"), 0.6); place(sfx, stampS(), T2("tobacco", 2), 0.5)
place(sfx, stampS(), T2("1725"), 0.6); place(sfx, rip(), T2("dropped") + 0.1, 0.7); place(sfx, stampS(), T2("excommunication", 1) + 0.3, 0.5)
place(sfx, creak(), T2("excommunication", 1) + 0.5, 0.5); place(sfx, cheer(1.0) * 0.4, T2("excommunication", 1) + 0.7, 0.3)
place(sfx, steps(5, 0.2), SEG(8) + 0.2, 0.35); place(sfx, chime(), T2("papal"), 0.35); place(sfx, clank()[: int(0.4 * SR)], T2("factory"), 0.35)
place(sfx, kaching(), T2("vatican"), 0.45); place(sfx, shutterR(1.2), T2("stopped"), 0.5); place(sfx, pop(500), T2("cigarettes"), 0.4)
place(sfx, stampS(), T2("2018"), 0.7); place(sfx, buzzer() * 0.5, T2("2018") + 0.4, 0.35)
place(sfx, buzzer() * 0.6, T2("banned", 1), 0.35); place(sfx, cash(), T2("sold", 1), 0.5)
place(sfx, sniff(), SEG(11) + 0.4, 0.45); place(sfx, pop(900), T2("pinch", 1) + 0.2, 0.45)
# ---------------- mix ----------------
def grms(x, thr=-45):
    w = int(0.05 * SR); fr = x[: len(x) // w * w].reshape(-1, w); r = np.sqrt((fr ** 2).mean(1) + 1e-12)
    db = 20 * np.log10(r); return np.sqrt((r[db > thr] ** 2).mean())
vr = grms(voice)
for _ in range(3): music *= 0.5 * vr / grms(music)
sfx *= 0.5 * vr / grms(sfx)
pk = np.abs(voice).max() * 0.7
sfx = np.clip(sfx, -pk, pk); sfx *= min(1.0, 0.5 * vr / grms(sfx))
mix = voice + music + sfx
print("music vs voice dB:", round(20 * np.log10(grms(music) / vr), 2), " sfx vs voice dB:", round(20 * np.log10(grms(sfx) / vr), 2))
mix /= max(1.0, np.abs(mix).max() / 0.95)
sf.write("mix.wav", mix.astype(np.float32), SR)
print("len", N / SR)
