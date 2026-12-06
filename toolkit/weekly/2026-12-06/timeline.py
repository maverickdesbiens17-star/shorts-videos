"""Builds the compilation timeline (frame-exact) -> web/data.js + timeline.json"""
import json, math, os
V = "/home/claude/shorts-videos/videos"
STORIES = [  # order: strongest hook first, biggest twist last
 dict(slug="poop-spy", file="2026-12-01-poop-spy.mp4", frames=1284, title="The Spy Gadget Made of Fake Poop", date="1960s", place="Vietnam's jungle trails", theme="spy"),
 dict(slug="ebay-town", file="2026-12-03-ebay-town.mp4", frames=1243, title="The Town Sold on the Internet", date="2002 – 2007", place="Bridgeville, California", theme="town"),
 dict(slug="goldfish-gulp", file="2026-11-30-goldfish-gulp.mp4", frames=1343, title="The Great Goldfish Gulp", date="MARCH 1939", place="Harvard → campuses across the USA", theme="fish"),
 dict(slug="bun-ban", file="2026-12-05-bun-ban.mp4", frames=1292, title="The Hot Cross Bun Ban", date="1592", place="London, England", theme="bun"),
 dict(slug="hatpin-panic", file="2026-12-04-hatpin-panic.mp4", frames=1278, title="The Great Hatpin Panic", date="1903 – 1910", place="New York → Chicago → Australia", theme="hatpin"),
 dict(slug="pringles-court", file="2026-12-02-pringles-court.mp4", frames=1329, title="Pringles vs. the Taxman", date="2007 – 2009", place="London courts, UK", theme="court"),
 dict(slug="yoyo-rain", file="2026-12-06-yoyo-rain.mp4", frames=1112, title="The Yo-Yo Ban That Made It Rain", date="JANUARY 1933", place="Damascus, Syria", theme="yoyo"),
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
for s in secs: print(s["kind"], s.get("slug", s.get("name")), s["f0"], round(s["t0"], 2), round(s["dur"], 2))
