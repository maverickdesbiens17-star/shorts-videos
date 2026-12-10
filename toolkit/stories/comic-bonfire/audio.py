"""comic-bonfire mix: REAL audio pack (toolkit/assets). Looping dark-mystery piano bed (music_mystery_02, noir) + Pixabay SFX on every cut and action.
Synthesized only: bonfire crackle (not in the pack). Music and SFX each at 50 % (-6 dB)
of the voice's gated RMS. The bed loops seamlessly (RETENTION UPGRADE: no ending, the video loops into frame 0)."""
import sys, json, numpy as np, soundfile as sf
sys.path.insert(0, "../../tools"); import pack
from scipy.signal import lfilter
SR = pack.SR; rng = np.random.default_rng(11)
voice, vsr = sf.read("voice/voice.wav"); voice = np.interp(np.arange(len(voice) * SR // vsr) * vsr / SR, np.arange(len(voice)), voice)
DUR = float(open("web/data.js").read().split("window.DUR=")[1].split(";")[0]); N = int(DUR * SR)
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

def crackle(d):  # bonfire: low roar + random sharp pops
    n = int(d * SR); x = lpf(noise(d), 0.02) * 1.5; idx = rng.integers(0, n - 400, int(d * 28))
    for i in idx: x[i:i + 300] += rng.standard_normal(300) * np.exp(-np.arange(300) / 40) * rng.uniform(0.5, 2.0)
    return x * 0.5

music = pack.loop_bed("mystery_02", DUR)
sfx = np.zeros(N); P = lambda name, at, g=1.0, **k: pack.place(sfx, name, at, g, wrap=True, **k)
W = ["whoosh_01", "whoosh_02", "whoosh_03", "whoosh_04"]
for i, s in enumerate(STARTS[1:]): P(W[i % 4], s, 0.35, align="peak", max_len=0.9)
P(crackle(SEG(1) + 0.3), 0.0, 0.5)                               # frame 0: the burning comic (wraps with the ending crackle)
P(crackle(DUR - T2("but") + 0.1), T2("but") - 0.05, 0.5)
P("whoosh_04", T2("fire", 0), 0.5); P("pop_01", T2("books") + 0.4, 0.4)
for i in range(8): P("pop_01", SEG(1) + 0.1 + i * 0.11, 0.35, speed=0.9 + 0.05 * i)
P("thud_01", T2("thousand") + 0.3, 0.5)
P("impact_02", T2("thousand") + 0.35, 0.4)                       # SPENCER 1948 stamp
P("boom_01", T2("giant"), 0.6, max_len=1.2); P(crackle(1.6), T2("giant"), 0.6); P("cheer_01", T2("bonfire"), 0.4, max_len=1.2)
P("ding_01", T2("doctor", 0), 0.4, max_len=0.9); P("impact_01", T2("called"), 0.4)
P("gasp_01", T2("marijuana") + 0.1, 0.5)
P("door_slam_01", T2("criminals"), 0.5, max_len=0.6); P("impact_02", T2("proof", 0), 0.6)
P("bell_01", T2("senate"), 0.3, max_len=1.0); P("impact_01", T2("senate") + 0.2, 0.4)
P("thud_01", T2("trial"), 0.8); P("impact_02", T2("trial") + 0.05, 0.5)    # gavel
P("camera_shutter_01", T2("live"), 0.6); P("glitch_01", T2("tv"), 0.3, max_len=0.5)
P("heartbeat_01", SEG(5), 0.6, max_len=1.4); P("gasp_01", T2("publishers"), 0.4)
P("impact_02", T2("banned"), 0.6); P("paper_rip_01", T2("horror"), 0.6); P("record_scratch_01", T2("titles"), 0.35, max_len=0.6)
P("paper_rip_01", T2("decades"), 0.5); P("clock_tick_01", T2("decades") + 0.1, 0.4, max_len=1.0)
P("riser_01", T2("researcher"), 0.35, max_len=1.0)
P("riser_02", T2("opened") - 0.2, 0.4, max_len=0.9); P("impact_01", T2("secret"), 0.5)
P("typewriter_01", T2("changed"), 0.6, max_len=0.9); P("pop_01", T2("ages"), 0.5)
P("glitch_01", T2("twisted"), 0.6, max_len=0.7)
for i in range(4): P("pop_01", T2("five", 0) - 0.05 + i * 0.07, 0.5, speed=1 + 0.12 * i)
P("record_scratch_01", SEG(8) - 0.05, 0.6); P("gasp_01", T2("five", 1), 0.4)
P("impact_02", T2("fake"), 0.8); P("boo_01", T2("fake") + 0.1, 0.35, max_len=0.9)
P("whoosh_03", T2("but") - 0.05, 0.5)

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
