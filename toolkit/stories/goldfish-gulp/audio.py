"""Original synthesized score + SFX for the goldfish-gulp short (1939 goldfish-swallowing craze): a 1930s campus SWING
at 150 bpm in B-flat — walking bass, stride-piano offbeat chords, a clarinet-ish melody and brushed swing ride; drumrolls before each
new record, a fight-song fanfare + crowd on every record, a needle-scratch stop when the craze vanishes, then a soft piano tag for the
quote and the band back in for the ending. Music and SFX at 50 % of the voice (gated RMS)."""
import json, numpy as np, soundfile as sf
from scipy.signal import lfilter
SR = 48000
voice, vsr = sf.read("voice/voice.wav")
x = np.arange(len(voice) * 2) / 2.0
voice = np.interp(x, np.arange(len(voice)), voice)
N = len(voice); rng = np.random.default_rng(1939)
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
# ---------------- music: campus swing, 150 bpm, Bb major, swung eighths ----------------
music = np.zeros(N); BPM = 150; q = 60 / BPM; bar = 4 * q; sw = q * 0.66
def bass(n, d=0.5): return pl(n, d)
def clar(n, dur=0.3):
    t = np.arange(int(dur * SR)) / SR; f = mid(n) * (1 + 0.006 * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t / 0.15))
    ph = 2 * np.pi * np.cumsum(f) / SR; s = np.sin(ph) + 0.45 * np.sin(3 * ph) + 0.2 * np.sin(5 * ph)
    return lp(s, 0.3) * env(len(t), 0.02, dur * 0.9)
def ride(): n = lp(noise(0.12), 0.9) - lp(noise(0.12), 0.3); return n * env(len(n), 0.001, 0.04) * 0.5
def kick(): s = tone(65, 0.2); return s * env(len(s), 0.001, 0.06)
def snare_b(): n = lp(noise(0.15), 0.5); return n * env(len(n), 0.002, 0.05) * 0.6
CH = [[46, 50, 53, 57], [43, 46, 50, 53], [48, 51, 55, 58], [41, 45, 48, 51]]   # Bbmaj7 Gm7 Cm7 F7
WALK = [[34, 38, 41, 43], [31, 34, 38, 40], [36, 39, 43, 45], [29, 33, 36, 39]]
MEL = [[70, 72, 74, 77, 74, 72, 70, None], [67, 70, 74, None, 72, 70, 67, 65], [72, 74, 75, 79, 77, 75, 72, None], [77, 75, 72, 69, 65, 69, 72, 74]]
STOP = (T2("vanished") + 0.05, SEG(11) - 0.05)
SOFT = (SEG(10) - 0.1, SEG(11) - 0.05)
t = 0.0; b = 0
while t < N / SR:
    stop = STOP[0] <= t < STOP[1]; soft = SOFT[0] <= t < SOFT[1]
    if soft:
        c = CH[b % 4]
        for k in range(4): place(music, chord([n + 12 for n in c], 1.2), t + k * q, 0.18 if k % 2 == 0 else 0.1)
    elif not stop:
        c = CH[b % 4]; lvl = 0.85 if t < SEG(1) else 1.0
        for k in range(4):
            place(music, bass(WALK[b % 4][k], 0.5), t + k * q, 0.5 * lvl)
            if k % 2 == 1: place(music, chord([n + 12 for n in c], 0.3), t + k * q, 0.3 * lvl)
            place(music, ride(), t + k * q, 0.5 * lvl); place(music, ride() * 0.6, t + k * q + sw, 0.5 * lvl)
            if k % 2 == 0: place(music, kick(), t + k * q, 0.4 * lvl)
            else: place(music, snare_b(), t + k * q, 0.35 * lvl)
        for k, n in enumerate(MEL[b % 4]):
            if n is not None: place(music, clar(n, q * 0.55), t + (k // 2) * q + (k % 2) * sw, 0.2 * lvl)
    b += 1; t += bar
fade = np.ones(N); nf = int(1.0 * SR); fade[-nf:] = np.linspace(1, 0, nf); music *= fade

# ---------------- SFX cues ----------------
for s in STARTS[1:]: place(sfx, whoosh(0.35), s - 0.15, 0.25)
def gulp_(): return sweep(520, 180, 0.12) * 0.8 + pop(300) * 0.5
def chomp(): n = lp(noise(0.12), 0.6) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 60 * np.arange(int(0.12 * SR)) / SR))); return n * env(len(n), 0.001, 0.05) * 1.4
def squish(): return lp(noise(0.25), 0.2) * np.sin(np.linspace(0, np.pi, int(0.25 * SR))) * 2 + sweep(300, 500, 0.25)[: int(0.25 * SR)] * 0.3
def squeak(): return np.concatenate([sweep(2600, 3400, 0.07), np.zeros(int(0.04 * SR)), sweep(2800, 3600, 0.08)]) * 0.5
def scratch(): k = int(0.5 * SR); f = np.concatenate([np.linspace(900, 200, k // 2), np.linspace(200, 700, k - k // 2)]); return lp(noise(0.5), 0.5) * np.abs(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 1.5
def slurp(): n = lp(noise(0.7), 0.25) * (0.5 + 0.5 * np.sin(2 * np.pi * 18 * np.arange(int(0.7 * SR)) / SR)); return n * np.sin(np.linspace(0, np.pi, len(n))) + sweep(300, 900, 0.7) * 0.15
def kaching(): c = np.pad(chime(), (int(0.08 * SR), 0)); c[: len(thunk())] += thunk() * 0.6; return c
def flashpop(): s = sweep(3000, 6000, 0.25) * 0.15; s[: int(0.08 * SR)] += lp(noise(0.08), 0.9) * env(int(0.08 * SR), 0.0005, 0.02) * 1.2; return s
def crunch(): n = lp(noise(0.3), 0.7); return n * (0.4 + 0.6 * (rng.uniform(0, 1, len(n)) > 0.7)) * env(len(n), 0.001, 0.1) * 1.5
def gavel(): s = thunk() * 1.3; s[: int(0.1 * SR)] += tone(220, 0.1) * env(int(0.1 * SR), 0.001, 0.02) * 0.5; return s
def college_bell(): return sum(ting(f) * a for f, a in [(784, 0.6), (988, 0.4), (1175, 0.3)])
def boing(): tt = np.arange(int(0.6 * SR)) / SR; f = 220 + 120 * np.sin(2 * np.pi * 9 * tt) * np.exp(-tt * 4); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(tt), 0.002, 0.3)
def laugh_(d=1.4):
    out = np.zeros(int(d * SR))
    for i in range(7): place(out, sweep(500, 380, 0.14, lambda p: np.sign(np.sin(p))) * 0.3, i * 0.18)
    return lp(out, 0.3) + cheer(d) * 0.3
def series(fn, t0, t1, per, gain):
    t = t0
    while t < t1: place(sfx, fn(), t, gain); t += per
place(sfx, splash(), 0.05, 0.5); place(sfx, squish(), 0.3, 0.4); place(sfx, gulp_(), 1.0, 0.5)
place(sfx, college_bell(), T2("harvard"), 0.4)
place(sfx, splash(), T2("goldfish", 0), 0.6); place(sfx, squish(), T2("live") + 0.1, 0.5)
place(sfx, thunk(), T2("ten") + 0.2, 0.7); place(sfx, kaching(), T2("dollars"), 0.5)
place(sfx, flip(), SEG(1) + 0.05, 0.8); place(sfx, flip(), SEG(1) + 0.2, 0.6)
place(sfx, laugh_(1.0), T2("roommates"), 0.5); place(sfx, ting(1760), T2("bet"), 0.4)
place(sfx, whistle(), T2("dare"), 0.5)
place(sfx, sweep(900, 400, 0.4) * 0.4, SEG(2), 0.4); place(sfx, chomp(), T2("chewed") + 0.15, 0.9); place(sfx, chomp(), T2("twice"), 0.9)
place(sfx, gulp_(), T2("swallowed", 0), 0.9); place(sfx, cheer(1.4), T2("swallowed", 0) + 0.2, 0.6)
for i in range(4): place(sfx, flashpop(), T2("newspapers") + 0.1 + i * 0.4, 0.6)
for i in range(8): place(sfx, typer(), T2("newspapers") + 0.05 + i * 0.07, 1.0)
for i in range(6): place(sfx, pop(600 + 80 * i), SEG(3) + i * 0.12, 0.4)
place(sfx, bell(), T2("record", 0) + 0.05, 0.4)
series(gulp_, SEG(4) + 0.15, T2("twentyfive"), 0.22, 0.45)
place(sfx, fanfare(), T2("twentyfive") + 0.1, 0.5); place(sfx, cheer(1.0), T2("twentyfive") + 0.2, 0.4)
series(gulp_, SEG(5) + 0.12, T2("fortytwo") + 0.4, 0.18, 0.45); place(sfx, fanfare(), T2("fortytwo") + 0.1, 0.5)
place(sfx, slurp(), T2("chocolate") + 0.1, 0.6); place(sfx, ting(2093), T2("soda") + 0.2, 0.3)
place(sfx, drumroll(T2("gulped") - SEG(6)), SEG(6), 0.5)
series(gulp_, T2("gulped"), T2("gulped") + 1.1, 0.12, 0.4)
place(sfx, crash(), T2("eightynine") + 0.35, 0.6); place(sfx, fanfare(), T2("eightynine") + 0.35, 0.6); place(sfx, cheer(1.8), T2("eightynine") + 0.4, 0.7)
place(sfx, squish(), T2("worms"), 0.7); place(sfx, squeak(), T2("white") + 0.1, 0.6); place(sfx, squeak(), T2("mice") + 0.2, 0.5)
place(sfx, crunch(), T2("records") + 0.1, 0.9)
place(sfx, gavel(), SEG(8) + 0.2, 0.8); place(sfx, gavel(), SEG(8) + 0.45, 0.8)
place(sfx, scribble(), T2("save"), 0.6); place(sfx, scribble(), T2("cruel"), 0.6); place(sfx, scribble(), T2("wanton"), 0.6); place(sfx, ting(1568), T2("consumption") + 0.3, 0.4)
place(sfx, flip(), T2("may"), 0.8); for_ = [place(sfx, tick() * 2, SEG(9) + i * 0.25, 0.5) for i in range(8)]
place(sfx, scratch(), T2("vanished"), 0.8); place(sfx, wahwah() * 0.7, T2("vanished") + 0.3, 0.5); place(sfx, splash() * 0.4, T2("vanished") + 0.2, 0.4)
place(sfx, crackle(1.0), SEG(10), 0.3); place(sfx, scribble(), T2("i") + 0.05, 0.5); place(sfx, boing(), T2("matter") + 0.2, 0.5)
place(sfx, chime(), SEG(11) + 0.1, 0.4); place(sfx, buzzer() * 0.6, T2("phones"), 0.5); place(sfx, ting(2093), T2("needed"), 0.4)
place(sfx, bell(), SEG(12) + 0.3, 0.4); place(sfx, pop(1200), SEG(12) + 0.9, 0.5)
# ---------------- mix ----------------
def grms(x, thr=-45):
    w = int(0.05 * SR); fr = x[: len(x) // w * w].reshape(-1, w); r = np.sqrt((fr ** 2).mean(1) + 1e-12)
    db = 20 * np.log10(r); return np.sqrt((r[db > thr] ** 2).mean())
vr = grms(voice)
music *= 0.5 * vr / grms(music)
sfx *= 0.5 * vr / grms(sfx)
pk = np.abs(voice).max() * 0.7
sfx = np.clip(sfx, -pk, pk); sfx *= min(1.0, 0.5 * vr / grms(sfx))
mix = voice + music + sfx
print("music vs voice dB:", round(20 * np.log10(grms(music) / vr), 2), " sfx vs voice dB:", round(20 * np.log10(grms(sfx) / vr), 2))
mix /= max(1.0, np.abs(mix).max() / 0.95)
sf.write("mix.wav", mix.astype(np.float32), SR)
print("len", N / SR)
