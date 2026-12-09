"""calc-protest mix: REAL audio pack (toolkit/assets). Looping mock-epic bed (music_epic_01) + Pixabay SFX on every cut and action.
Synthesized only: calculator key beeps, a crowd chant murmur and cricket chirps (not in the pack). Music and SFX each at 50 % (-6 dB)
of the voice's gated RMS. The bed loops seamlessly (RETENTION UPGRADE: no ending, the video loops into frame 0)."""
import sys, json, numpy as np, soundfile as sf
sys.path.insert(0, "../../tools"); import pack
from scipy.signal import lfilter
SR = pack.SR; rng = np.random.default_rng(11)
voice, vsr = sf.read("voice/voice.wav"); voice = np.interp(np.arange(len(voice) * SR // vsr) * vsr / SR, np.arange(len(voice)), voice)
DUR = float(open("web/data.js").read().split("window.DUR=")[1].rstrip(";")); N = int(DUR * SR)
voice = np.concatenate([voice, np.zeros(max(0, N - len(voice)))])[:N]
STARTS = json.load(open("starts.json"))
SEGS = json.load(open("voice/segments.json")); WORDS = []
for s in SEGS:  # same word timing as main.js
    ws = s["text"].split(); wt = [len("".join(c for c in w if c.isalnum())) + 1.5 + (2 if w[-1] in ".,?:" else 0) for w in ws]; tt = s["start"]
    for w, k in zip(ws, wt): d = (s["end"] - s["start"]) * k / sum(wt); WORDS.append(("".join(c for c in w.lower() if c.isalnum()), tt)); tt += d
def T2(w, n=0):
    hits = [t for x, t in WORDS if x == w]
    if n >= len(hits): raise SystemExit("missing word " + w)
    return hits[n]
SEG = lambda i: SEGS[i]["start"]
def noise(d): return rng.standard_normal(int(d * SR))
def lpf(x, k): return lfilter([k], [1, -(1 - k)], x)
def beep(f=2400, d=0.07):  # calculator key beep
    t = np.arange(int(d * SR)) / SR; return np.sign(np.sin(2 * np.pi * f * t)) * 0.3 * np.exp(-t * 30)
def chant(d=1.2):  # crowd shouting in rhythm (filtered noise, pulsed)
    n = int(d * SR); t = np.arange(n) / SR; x = sum(lpf(noise(d), 0.05 + 0.03 * i) for i in range(3))
    return x * (0.5 + 0.5 * (np.sin(2 * np.pi * 3.2 * t) > 0)) * np.sin(np.linspace(0, np.pi, n)) * 2.2
def chirp():  # cricket
    t = np.arange(int(0.5 * SR)) / SR; return np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 30 * t) > 0.3) * (t < 0.18) * 0.4

music = pack.loop_bed("epic_01", DUR)
sfx = np.zeros(N); P = lambda name, at, g=1.0, **k: pack.place(sfx, name, at, g, wrap=True, **k)
W = ["whoosh_01", "whoosh_02", "whoosh_03", "whoosh_04"]
for i, s in enumerate(STARTS[1:]): P(W[i % 4], s, 0.35, align="peak", max_len=0.9)
P(chant(1.4), 0.0, 0.35)                                        # frame 0: teacher shouting, crowd behind (wraps around the loop)
P("stomp_01", T2("marched"), 0.5, max_len=0.8); P("stomp_01", T2("marched") + 0.35, 0.4, max_len=0.8)
P("impact_02", T2("marched") + 0.05, 0.5)                       # APRIL 1986 stamp
P("gasp_01", T2("calculators", 0) + 0.1, 0.5)
for i in range(3): P("pop_01", SEG(1) + i * 0.18, 0.5, speed=1 + 0.1 * i)
P(chant(1.1), T2("chants"), 0.6)
P(beep(), T2("button") + 0.05, 0.7); P(beep(1800), T2("button") + 0.2, 0.6)
P("riser_01", SEG(2), 0.4, max_len=1.2)
P("whoosh_04", T2("air"), 0.5); P("boom_01", T2("pilot"), 0.35, max_len=1.2)
P("ding_01", T2("council"), 0.4, max_len=0.9)
for i in range(6): P(beep(2000 + 150 * i), T2("every", 0) + i * 0.12, 0.45)
P("cheer_01", T2("little"), 0.35, max_len=1.2)
P("slide_whistle_01", T2("golf") - 0.1, 0.45)
P("impact_01", T2("warned"), 0.6)
P("boom_01", T2("destruction", 0), 0.9); P("impact_02", T2("destruction", 0) + 0.1, 0.6)
P(chirp(), T2("from") + 0.1, 0.6); P(chirp(), T2("from") + 0.6, 0.5)
P("gasp_01", T2("feared"), 0.5); P("record_scratch_01", T2("cheat"), 0.5, max_len=0.7)
P("paper_rip_01", T2("eight"), 0.6); P("clock_tick_01", T2("eight") + 0.2, 0.4, max_len=0.8)
P("fanfare_01", T2("bring") - 0.1, 0.5, max_len=1.4); P("cheer_01", T2("bring"), 0.45, max_len=1.2)
P("record_scratch_01", SEG(9) - 0.05, 0.6)
P("ding_01", T2("need"), 0.5, max_len=0.9); P("impact_02", T2("need") + 0.05, 0.4)

def grms(x, thr=-45):
    w = int(0.05 * SR); fr = x[: len(x) // w * w].reshape(-1, w); r = np.sqrt((fr ** 2).mean(1) + 1e-12)
    db = 20 * np.log10(r); return np.sqrt((r[db > thr] ** 2).mean())
vr = grms(voice)
music *= 0.5 * vr / grms(music)
sfx *= 0.5 * vr / grms(sfx); pk = np.abs(voice).max() * 0.8; sfx = np.clip(sfx, -pk, pk); sfx *= min(1.0, 0.5 * vr / grms(sfx))
mix = voice + music + sfx
print("music vs voice dB:", round(20 * np.log10(grms(music) / vr), 2), " sfx vs voice dB:", round(20 * np.log10(grms(sfx) / vr), 2))
mix /= max(1.0, np.abs(mix).max() / 0.95)
sf.write("mix.wav", mix.astype(np.float32), SR); print("len", N / SR)
