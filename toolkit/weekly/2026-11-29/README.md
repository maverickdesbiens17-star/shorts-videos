# Weekly compilation — 2026-11-29 (week 2026-11-23 → 11-29)
"7 True Stories That Sound Completely Made Up" — 1920x1080, 30 fps, 8:01.
Order: herring-fort, rhino-vote, dragon-bones, bicycle-africa, star-canoe, evolution-letter-40, fur-trade-secret (biggest twist last).
New original material: Kokoro af_heart 0.94 intro + 6 bridges + outro (voice/*/script.txt), animated engine scenes with
word-by-word captions, painted per-story backdrops, left title card (story n/7, title, date, place), right animated vignette,
progress dots; each Short slides into the centre screen (576x1024).
Build (from a work dir with web/ = toolkit/engine + main.js + data.js, voice/<sec>/voice.wav from tts.py):
1. `python3 timeline.py` (data.js + timeline.json)  2. `node render.mjs frames all 2`  (THUMB=1 → thumbnail)
3. `python3 mix.py && python3 limit.py`  4. `python3 encode2.py 1 && python3 encode2.py 2` (2-pass ~1.4 Mb/s so the MP4 stays < 100 MB)
5. AAC at 160k overshot true peak on a few transients: final audio = loudnorm-linear wav +0.7 dB through a 4x-oversampled
   lookahead limiter (ceiling 0.72), AAC 192k, muxed with `-c:v copy` → −14.5 LUFS, sample peak −0.9 dBFS, 94 MB.
QA: freezedetect n=0.003 d=0.4 → 3 borderline 0.40–0.47 s hits (one inside the star-canoe Short itself); no black frames.
