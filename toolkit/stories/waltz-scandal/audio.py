"""waltz-scandal mix. Music: a SYNTHESIZED Viennese waltz (3/4, D major, ~179 bpm) — the pack has no waltz and the story IS the waltz;
exactly 30 bars stretched to the video length, the last bars (IV-I-V7) lead back into bar 1 so the bed loops seamlessly with the video.
SFX: the real Pixabay pack (toolkit/assets) on every cut and action; synthesized only: quill scratch. Music and SFX at 50 % (-6 dB)
of the voice's gated RMS."""
import sys, json, numpy as np, soundfile as sf
sys.path.insert(0, "../../tools"); import pack
from scipy.signal import lfilter
SR = pack.SR; rng = np.random.default_rng(16)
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
def lpf(x, k): return lfilter([k], [1, -(1 - k)], x)
mf = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------------- the waltz ----------------
BARS = 30; BAR = DUR / BARS; BEAT = BAR / 3
I, V7, IV = [62, 66, 69], [57, 61, 64, 67], [55, 59, 62]
A = [(I, [(66, 1), (69, 1), (74, 1)]), (I, [(74, 2), (73, 1)]), (V7, [(73, 1), (76, 1), (79, 1)]), (V7, [(79, 2), (78, 1)]),
     (V7, [(76, 1), (73, 1), (69, 1)]), (V7, [(67, 2), (69, 1)]), (I, [(66, 1), (69, 1), (74, 1)]), (I, [(74, 3)])]
B = [(I, [(78, 1), (76, 1), (74, 1)]), (I, [(74, 2), (69, 1)]), (IV, [(71, 1), (74, 1), (79, 1)]), (IV, [(79, 2), (78, 1)]),
     (I, [(78, 1), (74, 1), (69, 1)]), (V7, [(73, 1), (76, 1), (79, 1)]), (I, [(78, 2), (76, 1)]), (I, [(74, 3)])]
C = [(IV, [(71, 1), (74, 1), (79, 1)]), (IV, [(79, 2), (78, 1)]), (I, [(78, 1), (74, 1), (69, 1)]), (V7, [(73, 1), (76, 1), (79, 1)]),
     (V7, [(76, 1), (73, 1), (69, 1)]), (V7, [(67, 1), (69, 1), (73, 1)])]
SONG = A + B + A + C; assert len(SONG) == BARS
M = np.zeros(N + SR * 2)
def add(sig, at):
    i = int(at * SR); idx = (np.arange(i, i + len(sig))) % N; np.add.at(M, idx, sig)  # wraps: notes ringing past the end land in bar 1
def pluck(f, d, a=0.3, bright=4):  # piano-ish / pizzicato
    t = np.arange(int(d * SR)) / SR; env = np.exp(-t * bright) * np.minimum(1, t / 0.004)
    return a * env * (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) * np.exp(-t * 6) + 0.12 * np.sin(6 * np.pi * f * t) * np.exp(-t * 9))
def bowed(f, d, a=0.16):  # soft violin section: detuned saws, vibrato, slow attack, low-passed
    t = np.arange(int(d * SR)) / SR; vib = 1 + 0.004 * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t / 0.25); x = 0
    for det in (-0.003, 0, 0.004):
        ph = np.cumsum(2 * np.pi * f * (1 + det) * vib / SR); x = x + (2 * ((ph / (2 * np.pi)) % 1) - 1)
    env = np.minimum(1, t / 0.07) * np.minimum(1, (d - t) / 0.08); return a * lpf(x / 3, 0.18) * env
def tri(at):  # triangle ding
    t = np.arange(int(0.6 * SR)) / SR; add(0.05 * np.sin(2 * np.pi * 2600 * t) * np.exp(-t * 7), at)
for b, (ch, mel) in enumerate(SONG):
    t0 = b * BAR
    add(pluck(mf(ch[0] - 12), BEAT * 1.6, 0.42, 3.5), t0)                 # OOM
    for k in (1, 2):                                                         # pah pah
        for m in ch[1:]: add(pluck(mf(m), BEAT * 0.9, 0.11, 9), t0 + k * BEAT)
    tt = t0
    for m, nb in mel: add(bowed(mf(m), nb * BEAT * 0.98), tt); add(pluck(mf(m + 12), nb * BEAT, 0.035, 5), tt); tt += nb * BEAT
    if b % 4 == 0: tri(t0)
music = M[:N] * 0.6

# ---------------- SFX ----------------
sfx = np.zeros(N); P = lambda name, at, g=1.0, **k: pack.place(sfx, name, at, g, wrap=True, **k)
def scratch(d):  # quill on paper
    n = int(d * SR); x = rng.standard_normal(n); x = x - lpf(x, 0.3); t = np.arange(n) / SR
    return x * (0.4 + 0.6 * (np.sin(2 * np.pi * 7 * t) > 0)) * np.minimum(1, (d - t) / 0.05) * 0.5
W = ["whoosh_02", "whoosh_03", "whoosh_04", "whoosh_01"]
for i, s in enumerate(STARTS[1:]): P(W[i % 4], s, 0.3, align="peak", max_len=0.9)
P("thud_01", T2("newspaper") + 0.25, 0.7); P("paper_rip_01", T2("newspaper"), 0.3, max_len=0.4)
P("impact_02", T2("indecent"), 0.7); P("gasp_01", T2("indecent") + 0.1, 0.4)
P("record_scratch_01", SEG(1), 0.4, max_len=0.5)
P("ding_01", T2("hand"), 0.45, max_len=0.9); P("gasp_01", T2("waist"), 0.7); P("pop_01", T2("waist"), 0.5)
P("bell_01", T2("1816"), 0.4, max_len=1.4); P("whoosh_04", T2("waltz", 0), 0.4)
P("fanfare_01", T2("royal"), 0.4, max_len=1.4)
P("gasp_01", T2("horrified"), 0.6); P("heartbeat_01", T2("horrified") + 0.2, 0.4, max_len=1.0)
P(scratch(T2("limbs") - T2("voluptuous") + 0.5), T2("voluptuous"), 0.45)
P("stomp_01", T2("man"), 0.6); P("impact_01", T2("man") + 0.05, 0.5)
P("paper_rip_01", T2("warned"), 0.4, max_len=0.6); P("slide_whistle_01", T2("away"), 0.4, max_len=0.8)
P("glitch_01", T2("foul"), 0.35, max_len=0.6); P("impact_02", T2("contagion"), 0.5)
P("pop_01", T2("french"), 0.4); P("impact_02", T2("worthless"), 0.6); P("boo_01", T2("master") + 0.1, 0.3, max_len=0.8)
P("record_scratch_01", SEG(7) - 0.05, 0.6); P("gasp_01", T2("waltz", 1), 0.3)
P("ding_01", T2("today"), 0.35, max_len=0.8); P("cheer_01", T2("weddings"), 0.45, max_len=1.4)
P("whoosh_03", T2("this", 2) - 0.05, 0.5)

def grms(x, thr=-45):
    w = int(0.05 * SR); fr = x[: len(x) // w * w].reshape(-1, w); r = np.sqrt((fr ** 2).mean(1) + 1e-12)
    db = 20 * np.log10(r); return np.sqrt((r[db > thr] ** 2).mean())
vr = grms(voice)
music *= 0.5 * vr / grms(music)
sfx *= 0.5 * vr / grms(sfx); pk = np.abs(voice).max() * 0.8; sfx = np.clip(sfx, -pk, pk); sfx *= min(1.0, 0.5 * vr / grms(sfx))
mix = voice + music + sfx
print("music vs voice dB:", round(20 * np.log10(grms(music) / vr), 2), " sfx vs voice dB:", round(20 * np.log10(grms(sfx) / vr), 2))
mix /= max(1.0, np.abs(mix).max() / 0.95)
sf.write("mix.wav", mix.astype(np.float32), SR); sf.write("music_only.wav", (music / np.abs(music).max() * 0.9).astype(np.float32), SR); print("len", N / SR)
