"""Original synthesized score + SFX for the poop-spy short (Vietnam War spy droppings: CIA tiger-dung sensor vs the military T-1151):
a 1960s SPY-SURF theme at 112 bpm in E minor — twangy reverbed lead with tremolo, a sneaky staccato bass ostinato, bongos + shaker,
a sonar-ping colour on radio lines; a tense pedal drone (no drums) for the night-trail sensing section, back to full band for the
missions, a comic "flies buzz + tuba blat" for the disgusting beat and a final twang tag. Music and SFX at 50 % of the voice (gated RMS)."""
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
# pad the voice so the audio covers the whole picture (DUR = voice + 0.6 s)
voice = np.concatenate([voice, np.zeros(int(0.65 * SR))]); N = len(voice); sfx = np.zeros(N)
# ---------------- music: spy-surf, 112 bpm, E minor ----------------
music = np.zeros(N); BPM = 112; q = 60 / BPM; bar = 4 * q
def twang(n, dur=0.5, trem=0.0):
    t = np.arange(int(dur * SR)) / SR; f = mid(n) * (1 + 0.004 * np.sin(2 * np.pi * 6 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR; s = np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.3 * np.sign(np.sin(ph)) * 0.5
    s = lp(s, 0.35) * env(len(t), 0.003, dur * 0.6)
    if trem: s *= 0.6 + 0.4 * np.sin(2 * np.pi * trem * t)
    return s
def spring(sig):  # cheap spring-reverb: a few decaying combs
    out = sig.copy()
    for dly, g_ in [(0.031, 0.45), (0.047, 0.35), (0.071, 0.25), (0.113, 0.18)]:
        k = int(dly * SR); y = np.zeros(len(sig) + k * 6)
        for r in range(1, 6): y[r * k: r * k + len(sig)] += sig * (g_ ** r)
        out = out + y[: len(sig)]
    return out
def bongo(f=320): s = tone(f, 0.15) * env(int(0.15 * SR), 0.001, 0.04); return s + lp(noise(0.15), 0.5) * env(int(0.15 * SR), 0.001, 0.01) * 0.3
def shaker(): n = lp(noise(0.08), 0.9) - lp(noise(0.08), 0.4); return n * np.sin(np.linspace(0, np.pi, len(n))) * 0.6
def ping(): s = tone(1480, 1.5) * env(int(1.5 * SR), 0.002, 0.5); return s + 0.3 * tone(2960, 1.5) * env(int(1.5 * SR), 0.002, 0.2)
BASS = [40, 40, 43, 40, 45, 43, 40, 38]       # E E G E A G E D (eighths)
LEAD = [[64, None, 67, 71, 70, None, 67, None], [64, None, 67, 71, 74, 72, 71, None], [69, None, 72, 76, 75, None, 72, None], [71, 70, 67, 64, 66, None, 63, None]]
CHORDS = [[52, 55, 59], [52, 55, 59], [57, 60, 64], [59, 63, 66]]  # Em Em Am B7
TENSE = (SEG(3) - 0.05, SEG(5) - 0.05)          # sensor section: drone + ticks only
QUIET = (SEG(11) - 0.05, SEG(12))                # lesson line: soft
t = 0.0; b = 0
while t < N / SR:
    tense = TENSE[0] <= t < TENSE[1]; quiet = QUIET[0] <= t < QUIET[1]
    if tense:
        place(music, lp(tone(mid(40), bar) + 0.5 * tone(mid(47), bar), 0.2) * np.sin(np.linspace(0, np.pi, int(bar * SR))) * 0.6, t, 0.5)
        for k in range(8): place(music, pl(BASS[k] + 12, 0.2), t + k * q / 2, 0.25)
        place(music, twang(76, bar * 0.9, trem=8), t, 0.12)
    elif quiet:
        for k in range(4): place(music, chord([n + 12 for n in CHORDS[b % 4]], 1.0), t + k * q, 0.12)
    else:
        lvl = 0.85 if t < SEG(1) else 1.0
        for k in range(8):
            place(music, pl(BASS[k], 0.22), t + k * q / 2, 0.55 * lvl)
            place(music, shaker(), t + k * q / 2, 0.25 * lvl)
            if k in (0, 3, 6): place(music, bongo(300), t + k * q / 2, 0.35 * lvl)
            if k in (2, 5, 7): place(music, bongo(420), t + k * q / 2, 0.3 * lvl)
            n = LEAD[b % 4][k]
            if n is not None: place(music, twang(n, q * 0.9, trem=0 if k % 4 else 7), t + k * q / 2, 0.22 * lvl)
        for k in (1, 3): place(music, chord(CHORDS[b % 4], 0.25), t + k * q, 0.18 * lvl)
    b += 1; t += bar
music = spring(music)
fade = np.ones(N); nf = int(1.0 * SR); fade[-nf:] = np.linspace(1, 0, nf); music *= fade

# ---------------- SFX cues ----------------
for s in STARTS[1:]: place(sfx, whoosh(0.35), s - 0.15, 0.25)
def squish(): return lp(noise(0.25), 0.2) * np.sin(np.linspace(0, np.pi, int(0.25 * SR))) * 2 + sweep(300, 500, 0.25)[: int(0.25 * SR)] * 0.3
def antenna(): a = np.pad(ting(2349) * 0.4, (int(0.3 * SR), 0)); a[: int(0.35 * SR)] += sweep(400, 2400, 0.35)[: int(0.35 * SR)] * 0.5; return a
def radio(d=0.8):
    out = np.zeros(int(d * SR))
    for i in range(int(d / 0.12)): place(out, np.sign(tone(1000, 0.06)) * 0.25 * env(int(0.06 * SR), 0.002, 0.05), i * 0.12 + (0.03 if i % 3 == 1 else 0))
    return out
def static(d=0.6): return (lp(noise(d), 0.9) - lp(noise(d), 0.3)) * np.sin(np.linspace(0, np.pi, int(d * SR))) * 0.5
def rumble(d=1.4): n = lp(noise(d), 0.015) * 8 + tone(45, d) * 0.4; return n * np.sin(np.linspace(0, np.pi, int(d * SR)))
def step(): return thump() * 0.8
def prop(d=1.6): tt = np.arange(int(d * SR)) / SR; return lp(noise(d), 0.1) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 26 * tt))) * np.sin(np.linspace(0, np.pi, len(tt))) * 2
def rotor(d=1.6): tt = np.arange(int(d * SR)) / SR; return (lp(noise(d), 0.05) * 3 + tone(60, d) * 0.3) * (0.4 + 0.6 * (np.sin(2 * np.pi * 9 * tt) > 0.3)) * np.sin(np.linspace(0, np.pi, len(tt)))
def morse_(pattern, at, gain=0.5):
    tt = at
    for c in pattern:
        if c == ".": place(sfx, np.sign(tone(880, 0.07)) * 0.3 * env(int(0.07 * SR), 0.002, 0.06), tt, gain); tt += 0.11
        elif c == "-": place(sfx, np.sign(tone(880, 0.2)) * 0.3 * env(int(0.2 * SR), 0.002, 0.18), tt, gain); tt += 0.24
        else: tt += 0.12
def blat(): tt = np.arange(int(0.6 * SR)) / SR; f = 70 * (1 - 0.15 * tt); return lp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)), 0.08) * env(len(tt), 0.01, 0.3) * 1.2
def lock(): return np.concatenate([beep(), beep(), np.sign(tone(1320, 0.4)) * 0.3 * env(int(0.4 * SR), 0.002, 0.35)])
def eww(): return sweep(700, 300, 0.5, lambda p: np.sign(np.sin(p))) * 0.25
# hook
place(sfx, squish(), 0.05, 0.6); place(sfx, antenna(), 0.25, 0.6); place(sfx, radio(0.9), 0.7, 0.4); place(sfx, thunk(), 0.35, 0.5)
place(sfx, rotor(1.8), T2("vietnam", 0), 0.5)
place(sfx, magic(0.6), T2("fake", 0), 0.35); place(sfx, ting(1568), T2("fake", 0) + 0.55, 0.4); place(sfx, thunk(), T2("poop", 0) + 0.1, 0.6)
# CIA version
place(sfx, ting(1760), SEG(1) + 0.1, 0.35); place(sfx, page(), SEG(1) + 0.2, 0.7); place(sfx, thunk(), SEG(1) + 0.35, 0.6)
place(sfx, roar(1.0), T2("tiger", 0), 0.45)
place(sfx, chirp(), SEG(2) + 0.2, 0.3); place(sfx, chirp(), SEG(2) + 1.1, 0.3); place(sfx, roar(0.8), T2("jungles") + 0.1, 0.25)
place(sfx, buzz(1.2), T2("nobody", 0), 0.4); place(sfx, eww(), T2("twice") - 0.1, 0.5)
# sensor (tense)
place(sfx, creak(), SEG(3) + 0.05, 0.6); place(sfx, click(), SEG(3) + 0.45, 0.7)
place(sfx, rumble(1.4), T2("trucks"), 0.7)
for i in range(5): place(sfx, step(), T2("footsteps") + i * 0.22, 0.6)
place(sfx, sweep(300, 900, 0.6) * 0.4, T2("300"), 0.4); place(sfx, ting(2093), T2("meters"), 0.35)
place(sfx, ping(), SEG(4), 0.4); place(sfx, radio(1.0), T2("radioed") + 0.2, 0.5)
place(sfx, radio(1.0), T2("coded"), 0.6); place(sfx, static(0.5), T2("americans"), 0.4); place(sfx, scribble(), T2("americans") + 0.4, 0.5)
# military version
place(sfx, conch() * 0.6, SEG(5) + 0.1, 0.4); place(sfx, pop(900), SEG(5) + 0.15, 0.6); place(sfx, gavel() if "gavel" in globals() else thunk(), T2("rival") + 0.15, 0.6)
place(sfx, page(), T2("rival") + 0.05, 0.7)
place(sfx, woof(), T2("dog"), 0.8); place(sfx, woof(), T2("dog") + 0.25, 0.6)
place(sfx, sweep(900, 1800, 0.3, lambda p: np.sign(np.sin(p))) * 0.25, T2("monkey"), 0.6); place(sfx, sweep(1800, 900, 0.3, lambda p: np.sign(np.sin(p))) * 0.25, T2("monkey") + 0.3, 0.5)
for i in range(6): place(sfx, tick() * 2, T2("crusted") + i * 0.12, 0.5)
place(sfx, shh(), SEG(7) + 0.1, 0.5); place(sfx, zip_(), T2("hid"), 0.5); place(sfx, squish(), T2("hid") + 0.35, 0.5)
place(sfx, rumble(1.6), T2("supply"), 0.6)
for i in range(3): place(sfx, flip(), SEG(8) + i * 0.4, 0.8)
place(sfx, ping(), T2("guided") - 0.05, 0.35); place(sfx, prop(1.6), T2("guided"), 0.6)
place(sfx, lock(), T2("target") - 0.05, 0.55)
place(sfx, wind(1.2), SEG(9), 0.4); place(sfx, creak(), SEG(9) + 0.4, 0.4)
morse_("... --- ...", T2("call"), 0.5)
place(sfx, rotor(1.8), T2("rescue") - 0.2, 0.6); place(sfx, cheer(1.2), T2("rescue") + 0.5, 0.35)
# recap + lesson + ending
place(sfx, page(), SEG(10) + 0.05, 0.7); place(sfx, page(), SEG(10) + 0.25, 0.7)
place(sfx, roar(0.6), T2("animals"), 0.3); place(sfx, woof(), T2("animals") + 0.3, 0.6)
place(sfx, buzz(1.5), T2("one"), 0.5); place(sfx, blat(), T2("disgusting"), 0.6)
place(sfx, chime(), SEG(11) + 0.1, 0.4); place(sfx, eww(), T2("touch") + 0.3, 0.6); place(sfx, buzzer() * 0.5, T2("touch") + 0.35, 0.4)
place(sfx, antenna(), SEG(12) + 0.1, 0.4); place(sfx, ting(2349), SEG(12) + 0.6, 0.4); place(sfx, pop(1200), SEG(12) + 0.9, 0.5)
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
