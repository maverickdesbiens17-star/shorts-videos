# Weekly compilation — 2026-12-06 (week 2026-11-30 → 12-06)
"7 True Stories That Sound Completely Made Up (Vol. 2)" — 1920x1080, 30 fps, 6:40 (399.5 s), 92 MB, −14.3 LUFS, sample peak −0.6 dBFS.
Order: poop-spy, ebay-town, goldfish-gulp, bun-ban, hatpin-panic, pringles-court, yoyo-rain (biggest twist last: it rained the next day).
New original material: Kokoro af_heart 0.94 intro + 6 three-sentence bridges ("why it matters" fact + link) + outro (voice/*/script.txt),
animated engine scenes with word-by-word captions (orange accent), painted per-story backdrops (jungle trail, redwoods, dorm pennants,
Tudor street, brownstones, courtroom, Damascus drought), left title card, right animated vignette, progress dots; Short in the centre (576x1024).
Build = same as weekly/2026-11-29 (work dir with web/ = toolkit/engine + main.js + data.js, node_modules symlinked to toolkit/node_modules):
1. `python3 timeline.py`  2. `node render.mjs frames all 4` (~6 min; THUMB=1 → thumbnail)  3. `python3 mix.py && python3 limit.py`
4. `python3 encode2.py 1 && python3 encode2.py 2` (2-pass 1.6 Mb/s, preset slow ≈ 30 min on 2 cores — run it with nohup in the background).
Pitfalls: toon.js faces are only shout/shout2/yell/gulp/talk/deadpan/neutral/stern/grin/laugh/whistle/nervous/shock/relief/pained/smile/smirk
("happy", "wink", "smug", "scared" are for P.bun/P.yoyo/P.rhino only — ch() throws); P.newspaper headline font = 0.13·w, keep heads ≤ ~11 chars.
QA: freezedetect n=0.003 d=0.4 → 4 borderline 0.40–0.43 s hits (3 inside the Shorts themselves, 1 on the £100M coin shot); no black frames.
Audio pitfall: ffmpeg's native AAC overshot a transient in the Pringles Short to +3.4 dBFS (loudnorm in encode2 is not enough). Fix used:
mix_lim.wav → volume +0.6 dB, lowpass 17.5 kHz, `-c:a aac -aac_coder twoloop -b:a 224k` → muxed with `-c:v copy` (peak −0.6 dBFS).
