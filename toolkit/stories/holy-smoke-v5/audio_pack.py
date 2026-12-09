"""holy-smoke-v2 mix with the owner's REAL audio pack (toolkit/assets): looping quirky music bed + Pixabay SFX on every cut and action.
Only the snuff sniffs and the church murmur stay synthesized (not in the pack). Music and SFX each at 50 % (-6 dB) of the voice's gated RMS."""
import sys, json, numpy as np, soundfile as sf
sys.path.insert(0, "../../tools"); import pack
SR = pack.SR; rng = np.random.default_rng(7)
voice, vsr = sf.read("voice/voice.wav"); voice = np.interp(np.arange(len(voice) * SR // vsr) * vsr / SR, np.arange(len(voice)), voice)
DUR = float(open("web/data.js").read().split("window.DUR=")[1].split(";")[0]); N = int(DUR * SR)
voice = np.concatenate([voice, np.zeros(max(0, N - len(voice)))])[:N]
STARTS = json.load(open("starts.json"))
SEGS = json.load(open("voice/segments.json")); WORDS = []
for s in SEGS:
    ws = s["text"].split(); wt = [len("".join(c for c in w if c.isalnum())) + 1.5 + (2 if w[-1] in ".,?:" else 0) for w in ws]; tt = s["start"]
    for w, k in zip(ws, wt): d = (s["end"] - s["start"]) * k / sum(wt); WORDS.append(("".join(c for c in w.lower() if c.isalnum()), tt)); tt += d
def T2(w, n=0):
    hits = [t for x, t in WORDS if x == w]
    if n >= len(hits): raise SystemExit("missing word " + w)
    return hits[n]
SEG = lambda i: SEGS[i]["start"]
def lp(x, k): out = np.zeros_like(x); acc = 0.0
def noise(d): return rng.standard_normal(int(d * SR))
from scipy.signal import lfilter
def lpf(x, k): return lfilter([k], [1, -(1 - k)], x)
def sniff(): n = lpf(noise(0.35), 0.5) - lpf(noise(0.35), 0.08); return n * np.sin(np.linspace(0, np.pi, len(n))) ** 2 * 1.4
def murmur(d=1.0): return sum(lpf(noise(d), 0.03 + 0.02 * i) * (1 + 0.6 * np.sin(2 * np.pi * (2 + i * 1.3) * np.arange(int(d * SR)) / SR)) for i in range(4)) * np.sin(np.linspace(0, np.pi, int(d * SR))) * 1.5

music = pack.loop_bed("sneaky_01", DUR)
sfx = np.zeros(N); P = lambda name, at, g=1.0, **k: pack.place(sfx, name, at, g, wrap=True, **k)
W = ["whoosh_02", "whoosh_03", "whoosh_04"]
for i, s in enumerate(STARTS[1:]): P(W[i % 3], s, 0.35, align="peak", max_len=0.9)
P("sneeze_01", 0.0, 0.9, align="peak")                       # frame 0 is mid-sneeze: its inhale wraps onto the end of the loop
P("pop_01", T2("snuff", 0), 0.5); P(sniff(), T2("snuff", 0) + 0.2, 0.5)
P("impact_02", T2("excommunicated") + 0.1, 0.8)
P(murmur(), SEG(1), 0.25); [P(sniff(), T2("sniffed") + i * 0.25, 0.35) for i in range(3)]
P("bell_01", T2("mass"), 0.5, max_len=1.2)
P("sneeze_01", SEG(2) - 0.05, 0.7, align="peak")
[P("sneeze_01", T2("bless", 1) - 0.1 + i * 0.12, 0.5 - i * 0.07, align="peak", speed=[1.0, 1.2, 0.9, 1.3][i]) for i in range(4)]
P("sneeze_01", T2("bless", 2) - 0.15, 0.8, align="peak", speed=0.85); P("impact_02", T2("bless", 2), 0.4)
P("riser_01", T2("wait", 0), 0.5, max_len=1.6); P("cash_register_01", T2("sold", 0), 0.9)
P("impact_01", T2("church", 0), 0.6, max_len=1.0)
P("slide_whistle_01", T2("youre"), 0.5); P("door_slam_01", T2("out") + 0.25, 1.0)
P("pop_01", T2("banned", 0), 0.6); P("bell_01", T2("saint"), 0.45, max_len=1.4); P("pop_01", T2("too"), 0.5)
P("record_scratch_01", SEG(6) - 0.05, 0.8); P("slide_whistle_01", SEG(6) + 0.25, 0.4)
P("cash_register_01", T2("selling"), 0.9)
P("gasp_01", SEG(7) - 0.05, 0.8); P("glitch_01", T2("what"), 0.3, max_len=0.4)
P("ding_01", T2("another"), 0.45, max_len=1.0); P("paper_rip_01", T2("dropped"), 0.9); P("thud_01", T2("punishment") + 0.25, 0.5, max_len=0.8)
P("stomp_01", T2("rome"), 0.35, max_len=1.0); P("ding_01", T2("papal"), 0.35, max_len=0.8); P("cheer_01", T2("factory"), 0.3, max_len=1.2)
P("cash_register_01", T2("vatican"), 0.7); P("pop_01", T2("cigarettes"), 0.6)
P("impact_02", T2("2018"), 0.8)
P(sniff(), SEG(10) + 0.1, 0.5); P("heartbeat_01", SEG(10), 0.4, max_len=0.9)

def grms(x, thr=-45):
    w = int(0.05 * SR); fr = x[: len(x) // w * w].reshape(-1, w); r = np.sqrt((fr ** 2).mean(1) + 1e-12)
    db = 20 * np.log10(r); return np.sqrt((r[db > thr] ** 2).mean())
vr = grms(voice)
music *= 0.5 * vr / grms(music)
sfx *= 0.5 * vr / grms(sfx); pk = np.abs(voice).max() * 0.8; sfx = np.clip(sfx, -pk, pk); sfx *= min(1.0, 0.5 * vr / grms(sfx))
mix = voice + music + sfx
print("music vs voice dB:", round(20 * np.log10(grms(music) / vr), 2), " sfx vs voice dB:", round(20 * np.log10(grms(sfx) / vr), 2))
mix /= max(1.0, np.abs(mix).max() / 0.95)
sf.write("mix_pack.wav", mix.astype(np.float32), SR); print("len", N / SR)
