"""Original synthesized score + SFX for the pringles-court short (UK VAT case: are Pringles potato crisps? + 1975 US twist):
a COURTROOM-BAROQUE harpsichord minuet at 120 bpm in C major (Alberti arpeggios, pizzicato bass) for the court scenes, a
BOXING fight groove (kick/snare/brass stabs, A minor) for the three rounds, a 1970s FUNK clav + hi-hat groove for the twist,
and a final C-major cadence. SFX: gavel bangs, boxing bells, punches, crowd ooh/cheer, ka-ching coins, record scratch, stamp.
Music and SFX at 50 % of the voice (gated RMS)."""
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
# ---------------- music ----------------
music = np.zeros(N); BPM = 120; q = 60 / BPM; bar = 4 * q
def harp(n, dur=0.6):
    a = pluck(mid(n), dur, bright=0.75); b2 = pluck(mid(n + 12), dur * 0.6, bright=0.8); a[: len(b2)] += 0.5 * b2; return a
hc = {}
def hp(n, d=0.6):
    if (n, d) not in hc: hc[(n, d)] = harp(n, d)
    return hc[(n, d)]
def kick(): t = np.arange(int(0.25 * SR)) / SR; return np.sin(2 * np.pi * (50 + 90 * np.exp(-t * 30)) * t) * np.exp(-t * 12)
def snare(): return lp(noise(0.18), 0.6) * env(int(0.18 * SR), 0.001, 0.05) + tone(190, 0.18) * env(int(0.18 * SR), 0.001, 0.04) * 0.5
def hat(): n = noise(0.05); return (n - lp(n, 0.3)) * env(len(n), 0.0005, 0.015)
def brass(notes, d=0.25):
    out = np.zeros(int(d * SR))
    for n in notes: tt = np.arange(int(d * SR)) / SR; f = mid(n); out += lp(np.sign(np.sin(2 * np.pi * f * tt)) * 0.5 + np.sin(2 * np.pi * f * tt), 0.15) * env(len(tt), 0.01, d * 0.6)
    return out / len(notes)
def clav(n, d=0.18): tt = np.arange(int(d * SR)) / SR; f = mid(n); s = np.sign(np.sin(2 * np.pi * f * tt)) * 0.4 + np.sin(4 * np.pi * f * tt) * 0.3; return lp(s, 0.4) * env(len(tt), 0.002, d * 0.5)
PROG = [[48, 52, 55, 60], [53, 57, 60, 65], [55, 59, 62, 67], [48, 52, 55, 60]]   # C F G C (Alberti)
FIGHT = [45, 45, 48, 45, 50, 48, 43, 44]
FUNK = [45, None, 45, 48, None, 50, 52, None]
BOUT = (SEG(4) - 0.05, SEG(9) - 0.05); TWIST = (SEG(9) - 0.05, SEG(11) - 0.05)
t = 0.0; b = 0
while t < N / SR:
    if BOUT[0] <= t < BOUT[1]:
        for k in range(8):
            place(music, pl(FIGHT[k] - 12, 0.25), t + k * q / 2, 0.6); place(music, hat(), t + k * q / 2, 0.25)
            if k in (0, 4): place(music, kick(), t + k * q / 2, 0.9)
            if k in (2, 6): place(music, snare(), t + k * q / 2, 0.55)
        place(music, brass([57, 60, 64], 0.22), t, 0.35); place(music, brass([55, 59, 62], 0.22), t + 3 * q / 2, 0.3)
    elif TWIST[0] <= t < TWIST[1]:
        for k in range(8):
            n = FUNK[k]
            if n: place(music, clav(n + 12), t + k * q / 2, 0.4); place(music, pl(n - 12, 0.2), t + k * q / 2, 0.5)
            place(music, hat(), t + k * q / 2 + (q / 4 if k % 2 else 0), 0.3)
            if k in (0, 3, 5): place(music, kick(), t + k * q / 2, 0.8)
            if k in (2, 6): place(music, snare(), t + k * q / 2, 0.5)
    else:
        ch_ = PROG[b % 4]; lvl = 1.0 if t < SEG(11) else 0.8
        for k, idx in enumerate([0, 2, 1, 2, 0, 2, 1, 3]): place(music, hp(ch_[idx] + 12, 0.5), t + k * q / 2, 0.28 * lvl)
        place(music, pl(ch_[0] - 12, 0.5), t, 0.55 * lvl); place(music, pl(ch_[0] - 5, 0.5), t + 2 * q, 0.45 * lvl)
        if b % 2: place(music, hp(ch_[3] + 19, 0.8), t + 3 * q, 0.15 * lvl)
    b += 1; t += bar
fade = np.ones(N); nf = int(1.0 * SR); fade[-nf:] = np.linspace(1, 0, nf); music *= fade

# ---------------- SFX ----------------
for s in STARTS[1:]: place(sfx, whoosh(0.35), s - 0.15, 0.25)
def add(*xs):
    out = np.zeros(max(len(x) for x in xs))
    for x in xs: out[: len(x)] += x
    return out
def gavel(): return add(thunk() * 1.3, lp(noise(0.05), 0.9) * env(int(0.05 * SR), 0.0005, 0.01) * 1.5, tone(620, 0.12) * env(int(0.12 * SR), 0.001, 0.03) * 0.5)
def boxbell(): s = ting(1175) + 0.7 * ting(1760) + 0.4 * ting(2637); return s
def punch(): return lp(noise(0.15), 0.25) * env(int(0.15 * SR), 0.001, 0.04) * 2 + tone(80, 0.15) * env(int(0.15 * SR), 0.001, 0.05)
def ooh(d=1.0): tt = np.arange(int(d * SR)) / SR; f = 220 + 60 * np.sin(np.pi * tt / d); s = sum(lp(np.sign(np.sin(2 * np.pi * np.cumsum(f * (1 + 0.01 * i)) / SR)), 0.05) for i in range(5)); return s * np.sin(np.linspace(0, np.pi, len(tt))) * 0.4
def kaching(): return np.concatenate([lp(noise(0.08), 0.5) * 0.5, ting(2637) + ting(3520) * 0.6])
def scratch(): return np.concatenate([sweep(300, 1200, 0.15, lambda p: np.sign(np.sin(p))), sweep(1200, 200, 0.25, lambda p: np.sign(np.sin(p)))]) * 0.3 + lp(noise(0.4), 0.5)[: int(0.4 * SR)] * 0.3
def crunch(): out = np.zeros(int(0.35 * SR)); [place(out, lp(noise(0.03), 0.8) * env(int(0.03 * SR), 0.0005, 0.01), i * 0.04, 1 - i * 0.1) for i in range(7)]; return out * 1.5
def stampS(): return add(thunk() * 1.2, page() * 0.6)
def dingding(at): place(sfx, boxbell(), at, 0.5); place(sfx, boxbell(), at + 0.22, 0.45)
# hook
place(sfx, gavel(), 0.27, 0.9); place(sfx, ooh(0.9), 0.4, 0.35); place(sfx, gavel(), T2("court") + 0.35, 0.8)
place(sfx, punch(), T2("not", 0) + 0.1, 0.6); place(sfx, buzzer() * 0.6, T2("potato", 0), 0.4)
place(sfx, chime(), SEG(1), 0.3); place(sfx, stampS(), T2("taxed"), 0.8); place(sfx, ting(1568), T2("wasnt"), 0.4)
place(sfx, ooh(0.8), SEG(2) + 0.3, 0.25); place(sfx, sweep(300, 900, 0.6) * 0.4, T2("fortytwo"), 0.5); place(sfx, ting(2093), T2("potato", 2), 0.35)
place(sfx, pop(700), T2("flour"), 0.6); place(sfx, pop(900), T2("fat"), 0.6); place(sfx, chirp(), T2("shape") + 0.2, 0.3); place(sfx, magic(0.6), T2("nature") - 0.2, 0.3)
# the bout
dingding(SEG(4)); place(sfx, stampS(), T2("crisps", 1), 0.7); place(sfx, cheer(1.0), T2("crisps", 1) + 0.1, 0.3)
dingding(SEG(5)); place(sfx, punch(), SEG(5) + 0.25, 0.8); place(sfx, gavel(), T2("not", 2), 0.9); place(sfx, cheer(1.4), T2("crisps", 2), 0.45)
dingding(SEG(6)); place(sfx, fanfare(), T2("2009"), 0.3); place(sfx, ooh(1.0), T2("ancient"), 0.3)
place(sfx, crunch(), SEG(7) + 0.2, 0.6); place(sfx, magic(0.9), T2("essence"), 0.4)
place(sfx, drumroll(0.5), SEG(8), 0.4); place(sfx, gavel(), T2("yes"), 1.0); place(sfx, crash(), T2("yes"), 0.35); place(sfx, ooh(1.0), T2("yes") + 0.15, 0.35)
place(sfx, kaching(), T2("pay"), 0.6); place(sfx, kaching(), T2("tax", 1) + 0.2, 0.4)
# twist
place(sfx, scratch(), SEG(9) - 0.1, 0.7); place(sfx, ting(1760), T2("1975"), 0.35)
place(sfx, grunt(), T2("rivals"), 0.5); place(sfx, stampS(), T2("chips"), 0.7); place(sfx, buzzer() * 0.6, T2("chips") + 0.05, 0.3)
place(sfx, scribble(), T2("renamed"), 0.6); place(sfx, pop(1100), T2("crisps", 3), 0.6)
place(sfx, ting(2093), T2("very") + 0.2, 0.4); place(sfx, punch(), T2("fought"), 0.7); place(sfx, punch(), T2("fought") + 0.2, 0.5)
place(sfx, chime(), SEG(11), 0.35); place(sfx, kaching(), T2("millions"), 0.6)
for i, w in enumerate(["chip", "crisp", "neither"]): place(sfx, pop(800 + i * 200), T2(w), 0.6)
place(sfx, boxbell(), T2("vote"), 0.45)
# ---------------- mix ----------------
def grms(x, thr=-45):
    w = int(0.05 * SR); fr = x[: len(x) // w * w].reshape(-1, w); r = np.sqrt((fr ** 2).mean(1) + 1e-12)
    db = 20 * np.log10(r); return np.sqrt((r[db > thr] ** 2).mean())
vr = grms(voice)
music *= 0.5 * vr / grms(music)
for _ in range(3): music *= 0.5 * vr / grms(music)
sfx *= 0.5 * vr / grms(sfx)
pk = np.abs(voice).max() * 0.7
sfx = np.clip(sfx, -pk, pk); sfx *= min(1.0, 0.5 * vr / grms(sfx))
mix = voice + music + sfx
print("music vs voice dB:", round(20 * np.log10(grms(music) / vr), 2), " sfx vs voice dB:", round(20 * np.log10(grms(sfx) / vr), 2))
mix /= max(1.0, np.abs(mix).max() / 0.95)
sf.write("mix.wav", mix.astype(np.float32), SR)
print("len", N / SR)
