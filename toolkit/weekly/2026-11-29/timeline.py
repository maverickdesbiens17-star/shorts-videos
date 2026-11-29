"""Builds the compilation timeline (frame-exact) -> web/data.js + timeline.json"""
import json, math, os
V = "/home/claude/shorts-videos/videos"
STORIES = [  # order: strongest hook first, biggest twist last
 dict(slug="herring-fort", file="2026-11-29-herring-fort.mp4", frames=1338, title="The Battle of the Herrings", date="FEB 12, 1429", place="Rouvray, France", theme="herring"),
 dict(slug="rhino-vote", file="2026-11-24-rhino-vote.mp4", frames=1803, title="The Rhino Who Won an Election", date="OCTOBER 1959", place="São Paulo, Brazil", theme="rhino"),
 dict(slug="dragon-bones", file="2026-11-23-dragon-bones.mp4", frames=1943, title="The Dragon Bones Medicine", date="1899", place="Anyang & Beijing, China", theme="bones"),
 dict(slug="bicycle-africa", file="2026-11-26-bicycle-africa.mp4", frames=1909, title="Across Africa on a Bicycle", date="1931 – 1936", place="Libya → the Cape → Algiers", theme="bike"),
 dict(slug="star-canoe", file="2026-11-24-star-canoe.mp4", frames=1937, title="The Canoe That Sailed by the Stars", date="MAY – JUNE 1976", place="Maui, Hawaii → Tahiti", theme="canoe"),
 dict(slug="evolution-letter-40", file="2026-11-28-evolution-letter-40.mp4", frames=1311, title="The Letter That Shocked Darwin", date="1858", place="Ternate → London", theme="letter"),
 dict(slug="fur-trade-secret", file="2026-11-27-fur-trade-secret.mp4", frames=1941, title="The Fur Trader's Secret", date="1806 – 1809", place="Hudson's Bay posts, Canada", theme="fur"),
]
def vsec(name):
    segs = json.load(open(f"voice/{name}/segments.json"))
    import soundfile as sf
    n = sf.info(f"voice/{name}/voice.wav").frames / 24000
    return segs, math.ceil(n * 30)
secs = []; f = 0
def add(kind, frames, **kw):
    global f; secs.append(dict(kind=kind, f0=f, frames=frames, t0=f / 30, dur=frames / 30, **kw)); f += frames
segs, n = vsec("intro"); add("intro", n, name="intro", segs=segs)
for i, s in enumerate(STORIES):
    add("story", s["frames"], idx=i, **{k: v for k, v in s.items() if k != "frames"})
    if i < 6:
        segs, n = vsec(f"b{i+1}"); add("bridge", n, name=f"b{i+1}", idx=i, segs=segs)
segs, n = vsec("outro"); add("outro", n + 30, name="outro", segs=segs)
for s in secs:
    if "segs" in s:
        s["gsegs"] = [dict(text=x["text"], start=round(x["start"] + s["t0"], 3), end=round(x["end"] + s["t0"], 3)) for x in s["segs"]]
json.dump(secs, open("timeline.json", "w"), indent=1)
allsegs = [x for s in secs for x in s.get("gsegs", [])]
os.makedirs("web", exist_ok=True)
open("web/data.js", "w").write("window.SECS=" + json.dumps(secs) + ";window.SEGS=" + json.dumps(allsegs) + f";window.DUR={f/30};window.NF={f};")
print("total frames", f, "=", f / 30, "s")
for s in secs: print(s["kind"], s.get("slug", s.get("name")), round(s["t0"], 2), round(s["dur"], 2))
