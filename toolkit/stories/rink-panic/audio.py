"""rink-panic mix: REAL audio pack (toolkit/assets). Looping quirky bed (music_quirky_01, playful 1880s romp) + Pixabay SFX on every cut and action.
Synthesized only: roller-skate wheel rumble on maple boards (not in the pack). Music and SFX each at 50 % (-6 dB)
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
def roll(d):  # skate wheels on a wooden floor: low rumble + rhythmic plank-joint clicks
    n = int(d * SR); t = np.arange(n) / SR; x = lpf(noise(d), 0.03) * 2.2 * (0.8 + 0.2 * np.sin(2 * np.pi * 1.7 * t))
    for k in np.arange(0.05, d, 0.16): i = int(k * SR); m = min(250, n - i); x[i:i + m] += rng.standard_normal(m) * np.exp(-np.arange(m) / 35) * 0.9
    return x * 0.5 * np.minimum(1, np.minimum(t, d - t) / 0.08)

music = pack.loop_bed("quirky_01", DUR)
sfx = np.zeros(N); P = lambda name, at, g=1.0, **k: pack.place(sfx, name, at, g, wrap=True, **k)
W = ["whoosh_01", "whoosh_02", "whoosh_03", "whoosh_04"]
for i, s in enumerate(STARTS[1:]): P(W[i % 4], s, 0.35, align="peak", max_len=0.9)
P(roll(T2("blamed", 0) + 0.1), 0.0, 0.6)                                   # frame 0: the rolling skate (wraps with the loop end)
P(roll(DUR - STARTS[-1] + 0.05), STARTS[-1] - 0.05, 0.6)
P("ding_01", 0.02, 0.25, max_len=0.6)
P(roll(1.0), T2("blamed", 0), 0.35); P("stomp_01", T2("blamed", 0) + 0.25, 0.3)
P("impact_01", T2("blamed", 0) + 0.15, 0.3)
P("glitch_01", T2("marriages"), 0.4, max_len=0.4); P("impact_02", T2("marriages") + 0.05, 0.6)
P("slide_whistle_01", SEG(1), 0.4, max_len=0.8); P(roll(0.9), SEG(1), 0.4)
P("gasp_01", T2("betrayals"), 0.5)
P("pop_01", T2("secret"), 0.4); P("stomp_01", T2("second"), 0.4); P("stomp_01", T2("wives"), 0.45)
P("typewriter_01", SEG(2), 0.5, max_len=0.9)
P("paper_rip_01", T2("blamed", 1), 0.3); P("whoosh_04", T2("blamed", 1) - 0.05, 0.4)
P("thud_01", T2("skating", 0) + 0.15, 0.7); P("impact_02", T2("rink", 0), 0.5)
P("bell_01", SEG(3) - 0.05, 0.3, max_len=0.9); P("thunder_01", T2("pits"), 0.4, max_len=1.2)
P("boom_01", T2("perdition"), 0.5, max_len=1.0)
P("ding_01", SEG(4), 0.3, max_len=0.6); P("riser_01", T2("dangerous") - 0.3, 0.3, max_len=0.6); P("impact_01", T2("dangerous") + 0.1, 0.5)
P(roll(1.0), T2("weaker") - 0.1, 0.45); P("ding_01", T2("sex"), 0.4, max_len=0.6)
P("door_slam_01", SEG(5), 0.3, max_len=0.5)
P("pop_01", T2("men"), 0.4); P("pop_01", T2("women"), 0.4, speed=1.15)
P("stomp_01", T2("banned"), 0.6); P("impact_02", T2("together"), 0.4)
P("cash_register_01", T2("heiress"), 0.4, max_len=1.0)
P(roll(1.2), T2("eloped") - 0.1, 0.45); P("fanfare_01", T2("eloped"), 0.25, max_len=1.0)
P("pop_01", T2("instructor"), 0.4)
P("record_scratch_01", SEG(7) - 0.05, 0.5, max_len=0.6); P("impact_02", T2("skate"), 0.6)
P("riser_02", SEG(8) - 0.1, 0.3, max_len=0.8); P("ding_01", T2("american"), 0.3, max_len=0.6)
P("clock_tick_01", T2("looking"), 0.4, max_len=1.2)
P("heartbeat_01", SEG(9), 0.5, max_len=0.9)
P("record_scratch_01", SEG(10) - 0.05, 0.4, max_len=0.5); P("boo_01", T2("nothing") + 0.2, 0.25, max_len=0.8)
P(roll(1.2), T2("only"), 0.5); P("slide_whistle_01", T2("wrecked"), 0.5, max_len=1.0)
P("thud_01", T2("knees") - 0.05, 0.8); P("impact_01", T2("knees"), 0.5)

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
