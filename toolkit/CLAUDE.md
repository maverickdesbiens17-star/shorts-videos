# auto-video-ai: « It Actually Happened » Shorts studio

Toolkit used by Claude to make vertical (1080x1920, 30 fps) animated history Shorts in **English** for the channel
« It Actually Happened » (YouTube + Instagram @faitsfouss + TikTok). Flat 2D cartoon characters (bean heads, ink
outlines) on painted 2D backgrounds, a free TTS voice-over, synthesized music/SFX, and word-by-word captions.

## Owner's rules (always)
- **Maximum quality every time**, even if it takes longer.
- Everything must stay **free**: no paid voices, no paid video generators.
- **Every sentence must have an image that shows what is said** (numbers, dates and places on screen when spoken; one
  clear picture per key word such as "Knights" → a knight, "Archers" → archers). Check with a per-sentence sheet before delivering.
- Topics: trending, true, verified with a web search, **not already overdone** (no English Short above ~100k views,
  not posted by several channels in the last month). Prefer the true version of a story over the viral myth.
- Original characters and shots only. Never copy another creator's video.
- Voice: calm female storyteller, Kokoro `af_heart`, speed ~0.94. Claude cannot hear audio: tell the owner to check names' pronunciation.
- Music and SFX at 50 % (−6 dB) of the voice's gated RMS; final loudness ~−14 LUFS.
- **Real audio pack (owner, 2026-12-08):** `assets/music/` (10 tracks) and `assets/sfx/` (32 effects), Pixabay Content
  License, no attribution needed, no track marked Content ID. Use them in every new video instead of synthesized music/SFX
  (load the mp3 with ffmpeg/soundfile, trim/loop/fade the music to the video length, place SFX on cuts/actions). List,
  durations and sources: `assets/manifest.json`. Keep synthesized sounds only for something the pack does not have.

## OWNER'S VISUAL GOAL (2026-12-08): look like Ricks Clips (UC_VeFWlNnRIg558hAeIpJ4w) — quality and style
Their characters are the same kind as ours (round heads, simple faces, thick outlines); the difference is the WORLD: every shot is a
realistic, detailed 3D-style environment (streets, rooms, skies with real light and depth). So from now on: our 2D characters and props
over REALISTIC BACKGROUNDS for every shot — no flat colour fills, no paint.js scenery unless a background could not be generated.
- `tools/bg.py bg.json` generates them (free, see its docstring); write one EMPTY-scene prompt per location (~8-14 per video, reuse
  a location across shots with different zoom/blur). In main.js use `bgImg(key, t, d, {z0, z1, blur, dark, pan, x, y})` (copy the
  helper + `bgLoad` from `stories/holy-smoke-v3/main.js`, and set `window.ready` inside `bgLoad.then`). Close-ups: blur 4-6 (depth of
  field). Drop cartoon pews/counters/walls that the background already shows; keep characters' feet on the background's floor.
- Light a silhouette or dark character with a warm radial glow so it reads on dark backgrounds.
- LIGHTING (2026-12-08, owner approved): characters and big props are drawn on an offscreen layer, toon-shaded (light from the upper
  left: lit spot, terminator, core shadow), tinted 12 % with the background's average colour and dropped with a soft shadow, so they sit IN
  the picture. Copy `OC`/`shadeLayer`/`dropLayer`/`lit()` + the new `ch()` + `bgAvg` from `stories/holy-smoke-v4/main.js` (`let g`, not const);
  wrap big props with `lit(cx, cy, r, () => P.thing(g, ...))`. Rendering is ~2x slower (~2 min for 770 frames) — fine.
- Worked examples: `stories/holy-smoke-v3` (backgrounds, its bg/ images are reused by v4) and `stories/holy-smoke-v4` (backgrounds + lighting).
- REALISTIC PROPS (owner, 2026-12-08): objects that matter to the story (the banned object, money, documents' holders, food...) are cut-out
  3D-style images, not paint.js drawings: `tools/props.py props.json` → web/props/<key>.png (GrabCut cut-out; options `bg: "dark"` for objects
  with white parts, `colourful: true` for objects without grey/white parts, `floor: true` to drop a pale floor patch). Look at the cut-outs on
  a coloured sheet before using them; trim leftovers. Draw with `propImg(k, x, y, h, {rot, sx, ctx, shadow})` (copy it + `prLoad` from
  `stories/holy-smoke-v6/main.js`; `ctx: gg` inside a `held` callback). `coins()` there uses a real coin image. Keep cartoon only for hands,
  speech effects and symbols (no-sign, meter, stamps).

## STORY STYLE v5 (owner, 2026-12-08) — humour, dialogue, mascot, lip-sync, movement. Worked example: `stories/holy-smoke-v5`
- HUMOUR like Ricks Clips: not a list of facts. Each script has 2-3 jokes: a character line with a punchline ("Bless you. Bless you. BLESS YOU!"),
  sarcasm, a reaction. Keep the RETENTION rules (shock hook, 25-35 s, end on the twist, loop).
- DIALOGUE: characters speak their own short lines in their own Kokoro voice. In script.txt: `[bm_george@1.05] Tobacco in church? You're out!|0.15`
  (tools/tts.py reads `[voice@speed]`; segments.json gets a "voice" field). 2-3 character lines per video, ≤ 8 words each; the narrator
  (voice of the day) does the rest. Show the speaker in close-up (`face()`), talking, with the line in quotes as the tag.
- MASCOT "TILLY" (channel identity — never change her design): kid time-traveller, orange tuque + yellow pompom, teal jacket, big round
  glasses, brown hair (`TILLY` in holy-smoke-v5/main.js). In EVERY video: one short reaction line in her voice `[af_sky@1.1]` ("Wait. What?",
  "Nope.", "They did WHAT?") in close-up at the twist, + one corner cameo `mascotPeek(T, t0, expr)` elsewhere.
- LIP-SYNC: tts.py writes `amp.json` (voice loudness per frame) → put it in data.js as `window.AMP`; `talk(T, open, closed)` and
  `talk3(T, big, mid, closed)` pick mouths from it. Pass `speak: 1` to the character whose own line is playing (head bob on the beats).
- MOVEMENT: `ch()` now squashes & stretches every character on each cut (SHOT_T), breathes, bobs when speaking, `spin: 1` wobbles a
  flying character; make crowds hop/dance (`y - hop`), never leave anyone frozen.

## NICHE (owner, 2026-12-08)
Every Short = an absurd ban / panic / law around an everyday object or habit. Topic reserve, saturation notes and where to dig for
new ones: `TOPICS.md` (read it first, update it every run).

## REAL AUDIO PACK (owner, 2026-12-08) — use it in every new video
- `assets/music/` (10 tracks: mystery ×2, medieval, dark ambient ×2, documentary, quirky, sneaky, epic ×2) and `assets/sfx/` (32 effects:
  whoosh ×4, impact ×2, boom, riser ×2, stomp, fanfare, pop, thud, boo, slide whistle, ding, paper rip, cheer, camera shutter, cash register,
  sneeze, door slam, thunder, rain, wind, clock tick, heartbeat, typewriter, record scratch, gasp, church bell, glitch). Pixabay Content
  License (commercial use + monetisation OK, no attribution); list, lengths and source pages in `assets/manifest.json`.
- Use them INSTEAD of synthesized music/SFX; keep synthesized sounds only for what the pack lacks (e.g. sniffs, murmurs).
- Helper `tools/pack.py` (import from audio.py: `sys.path.insert(0, "../../tools"); import pack`): `pack.loop_bed(name, dur)` = music bed that
  loops seamlessly (rhythm-matched crossfade — required by the loop ending), `pack.place(buf, "whoosh_03", at, gain, align="peak", wrap=True)`
  (onset- or peak-aligned, leading silence trimmed, `max_len`, `speed` for pitch variety), `pack.bed()` for a normal bed with fades.
  Worked example: `stories/holy-smoke-v2/audio_pack.py`. Note: `music_medieval_01` is recorded very quietly (gain is normalised anyway).
- Rotate the music track by mood (anti-template rule) and log which one was used. Music and SFX stay at 50 % (−6 dB) of the voice's gated RMS.
- Claude cannot hear audio: always ask the owner to listen to the mix.

## RETENTION UPGRADE (owner, 2026-12-08) — overrides every older rule below where they differ
Almost every Short stalls at ~1,100-1,300 views; only hatpin-panic (80 % viewed, 69 % engaged) broke out (4,300). 30-50 % swipe away at the
start and the rest watch 50-60 %. So: (1) frame 0 = close-up of the object/character IN ACTION with the big shock text already visible and the
camera moving; voice lead-in ≤ 0.05 s (tools/tts.py default is now 0.05); first sentence ≤ 10 words = the shock. (2) Kokoro speed 1.10, one test
voice per day from 2026-12-09 (am_michael, am_fenrir, bm_george, af_bella, am_puck, af_heart), then keep the best by retention. (3) 25-35 s
(65-90 words), a new picture every ~1 s. (4) No "why it matters", no closing question, no "COMMENT ↓": end on the twist (the viewer question
goes in the description). (5) Seamless loop: last shot/words flow into frame 0/first words, no fade-out or music ending (pack.loop_bed).
Targets: ≥ 70 % engagedViews/views, ≥ 85 % average viewed. Worked example: `stories/holy-smoke-v2` (25.6 s test remake, am_michael 1.10).

## VIEWS FIX (owner, 2026-11-28 — overrides the length/word counts below)
The owner: "views dropped since the first videos, fix it". YouTube Analytics: war-of-the-bucket 1,125 views / 68.6 % viewed,
dragon-bones 1,322 / 57 %, then rhino 359 / 51 %, star-canoe 14 / 37 %; engagedViews/views fell from 56-69 % to ~43 %, so the Shorts
feed stopped pushing them (Instagram fell the same way → the content is the main cause). Rules from now on:
- LENGTH 35-45 s (about 95-115 words), a new picture every 1-1.5 s. No more 60-65 s videos.
- HOOK: first sentence ≤ 10 words = the absurd conflict / shocking fact itself (never a date, place or setup first). Frame 1 shows
  the most striking image with big text.
- TOPIC APPEAL: premise understandable in 3 s by an American viewer (absurd conflicts, silly wars, tricks/scams, small beats big,
  bizarre laws/jobs/foods, animals in history, "How did X work?"). Avoid slow biographies of little-known travellers/scientists.
  A known topic is OK with a fresh TRUE angle if existing Shorts on it are all < 10k views.
- TITLE: question or "How/Why…" with the conflict, ≤ 50 characters.
- One short "why it matters" sentence; closing question ≤ 8 words.
- Never delete + re-upload a video; max 1 upload per day per platform.
- Track retention daily (free): Composio YOUTUBE_QUERY_ANALYTICS ids "channel==MINE", dimensions "video",
  metrics "views,engagedViews,averageViewDuration,averageViewPercentage,likes,subscribersGained" (lags ~2 days).
  Targets ≥ 65 % viewed, ≥ 60 % engaged; log in memory /areas/sujets-videos.md and learn from best vs worst.

## RETENTION FIX (owner, 2026-12-05: "the videos don't work well enough, improve it") — overrides VIEWS FIX where they differ
YouTube Analytics (97 % of our views come from the Shorts feed): retention curves of Pringles and goldfish stay > 100 % for the
first ~4 s (the hook works, people even rewatch it) then CRASH between ~10 % and ~20 % of the video (seconds 4-9: 1.12 → 0.80 and
1.10 → 0.67); relativeRetentionPerformance is only 0.32-0.45 in the first half = worse than most Shorts of the same length. That
moment is always sentence 2 = setup ("In 1939, at Harvard…", "In 1592, London's market clerk…"). Rules from now on:
- SENTENCE 2 NEVER STARTS WITH A DATE, PLACE OR NAME. It escalates the hook (a crazier detail, a stake, a "but") — dates/places go
  on screen as stamps, or are spoken later in a short clause. Seconds 3-10 must contain the most surprising image after the hook.
- OPEN LOOP by second 6: promise the twist ("…and the reason is even weirder", "but that's not the strangest part").
- LENGTH 30-38 s (about 80-100 words). The last 10 % also leaks: cut the outro to one line.
- First 10 s: a new picture every ≤ 1 s, camera always moving.
- LOOP ENDING: the last line + last shot lead straight back into the first frame/sentence so replays count (e.g. end on the
  same image as frame 1, question answered by the hook).
- Before rendering, read the script aloud in your head as a viewer: if any sentence 2-4 could be skipped, cut or replace it.
## Quality bar (built in war-of-the-bucket v3 — reuse these helpers from its main.js)
- ~30 shots for 40 s: a new picture every 1–2 s, sub-cuts on key words; `SHOTS = [[start, fn], ...]`.
- Face close-ups with `face()`; talking/shouting mouths with `talk(T, "shout", "stern")`;
  extra faces in toon.js: shout, shout2, yell, gulp, talk, deadpan.
- Effects: `sweat`, `angry` vein, `sparkle`, `speedLines`, camera `shakeAmt`, `stamp()` labels (NOVEMBER 1325, THE LEGEND, SOUVENIR…),
  `bigNum` counters, `tag` labels; decor: `sun`, `birds`, `tufts` (grass+flowers), dusk light for evening lines.
- SFX on every cut (whoosh) and every action (stomp, fanfare, gulp pop, gate thunk, boo, slide whistle, ting, rip, cheer).
- Never leave a shot static: QA flags freezes ≥0.4 s — add a slow push-in or idle motion.
## Engine additions (dragon-bones, 2026-11-23)
- toon.js arm poses via `opts.pose`: `"point"` (+`pointUp`), `"hold"` (+`held: (g, x, y, u) => draw object`), `"chin"`, `"cheek"`;
  hats `douli` (conical straw) and `guapi` (skullcap, `knot` colour). `dress` gives long robes.
- paint.js: `glyph` (oracle-style sun/moon/rain/person/tree/mountain/king/?), `bone` (scapula, glyphs, crack, glow), `shell`,
  `crackMark`, `hall` (Chinese gate tower), `drawers` (apothecary wall), `mortar`, `lantern`, `turtle`, `ox`, `hotRod`, `flame`.
- Story-level ideas worth reusing: `seal()` label (red name-seal), red-X "cross out the legend" transition, KEY-word caption accent colour,
  CJK text via `"Noto Serif CJK SC"` (installed). Each story must change palette/structure/caption accent (anti-template rule).
## Engine additions (rhino-vote, 2026-11-24)
- toon.js: pose `"give"` (arm straight out at chest height, `held` drawn in the open hand: handing a ballot/stamp/megaphone to
  someone; place the receiver facing back with `pose: "give"` too), pose `"cheer"` (both arms up), hat `"fedora"` (`cap` colour,
  `band`), suits via `o.tie` (+ optional `o.shirt`: white shirt V + necktie, no buttons).
- paint.js: `rhino` (cartoon star animal: walk `phase`, expr neutral/happy/proud/wink/shock, `sash` rosette, `mouthOpen`, `dir`),
  `ballotBox`, `ballot` (name + animated X), `newspaper`, `skyline50s`, `bonde` (tram), `pothole`, `palm`, `maple`, `fleur`.
- main.js ideas: `T_(word, nth)` is now an EXACT word match (accents stripped) and throws if missing — "top"/"took" no longer match
  "to"; `placard()` campaign-sign label; VHS "◀◀ REWIND" transition (scene replayed backwards + scanlines + tape-stop in audio.py);
  scoreboard race bars; split-screen comparison; `starts.json` (shot starts) feeds the whoosh cues in audio.py.
- Rising-from-behind trick: draw the character first, clipped above the occluder's top edge, then the occluder.
## Engine additions (star-canoe, 2026-11-24 evening)
- toon.js: `o.beard` (full beard, any colour), bare chest via `o.bare` (+ `o.tattoo` chevron bands, `o.wrap` waist cloth),
  `o.lei` (flower garland: one colour or an array).
- paint.js: `ocean` (layered animated swells; `amp` for storms), `stars`, `bigStar` (glowing navigation star), `canoe`
  (double-hulled voyaging canoe, crab-claw sails, `crew` heads, `rock`, `sails`), `raft` (balsa raft with sun-face sail), `island`,
  `tern`, `pig`, `dog`, `chicken`, `compass`, `paperMap`, `sextant`, `starCompass`, `phone`.
- tools/starts.mjs: writes `starts.json` (shot starts) straight from main.js — run it from work/<slug> before audio.py.
- main.js ideas: `tapa()` bark-cloth banner label, `bigX`/`check` marks, `pin()` map pins, `pacMap()` + `route()` animated map routes,
  `calPage()` flip calendar (old page shows the previous number), object handed mid-air between two characters (glowing star),
  crew "inside" a hull by clipping at the gunwale. audio.py now computes word times exactly like main.js (`T_`, `SEG`) — no hand-typed cue times.
- Captions moved to y = 0.70·H (was 0.60) so they no longer cover faces; keep faces/heads above ~1250 px.
## Engine additions (bicycle-africa, 2026-11-26)
- toon.js: hat `"safari"` (domed canvas sun hat, `cap` + `band`), expression `smirk` (smug, half-closed eyes).
- paint.js: `bikeSide` (1930s touring bicycle in side view with spinning wheels + crank; optional built-in SIDE-PROFILE rider
  {skin, shirt, pants, boots, hat:"safari"|hair, pack} who actually pedals — knees solved from hip→pedal; `still`, `bags`, `frame`, `dir`),
  `acacia`, `dunes`, `lion` (roar 0..1), `camel` (walk phase, returns hump-top y for a rider in `mode:"sit"`), `riverBoat` (name on bow),
  `mosquito`, `tent` (glow), `lighthouse` (rotating beam), `whiteTown` (Algiers-style), `africa` + `AFRICA` normalised outline.
- main.js ideas: `postmark()` round ink cancellation label (date auto-fits the ring) as a "travel diary" timeline device;
  `diaryMap()` + `routeTo(k)` running route that advances with each dated sentence; bike held over the head (pose "cheer" + bike drawn above);
  ch(..., {mode:"sit"}) to seat a character on an animal.
- Topic research: YouTube search via Composio `YOUTUBE_SEARCH_YOU_TUBE` (free quota) — use `totalResults` as a saturation score;
  famous "weird facts" are covered by dozens of AI channels the same week, prefer little-known people/adventures.
## Engine additions (fur-trade-secret, 2026-11-27)
- toon.js: hat `"tuque"` (knitted wool cap: ribbed cuff + pompom; `cap`, `cuff`, `knot`), `o.longHair` (long hair hanging behind the head,
  any colour — use with hat `"hair"` for women/old women), axe prop: `prop: ["axe", strike0..1]` (felling axe instead of the hammer).
- paint.js: `spruce` (snowy conifer), `snowfall` (screen-space), `snowGround`, `fort` (palisade fur-trade fort: bastion, gate `gateOpen`,
  lit `inside`, `sign` text, pennant), `furCanoe` (birchbark canoe with animated paddlers + `bales`), `bale`, `pelt`, `tallShip` (c.1800
  three-master, `dir`), `hearth` (stone fireplace + fire glow), `logWall`, `washtub`, `stocking`, `croft` (Orkney stone cottage),
  `standingStones`, `babyBundle`, `atlantic` (stylised N. Atlantic map: Hudson Bay + Scotland/Orkney; `NAMER`/`HBAY`/`SCOT`), `clockFace`.
- main.js ideas: COUNTDOWN structure — `clueCard(n)` birch-bark card with a red wax number + `clueShot()` intro shot + `badge()` "CLUE #n"
  pill during each clue's scenes; `ledger()` company account-book label (handwritten lines that write themselves, red `bigX` cross-out
  to rename someone); jacket-flaps wipe transition for a reveal; `coin()` spinning coins.
- Topic research lesson: AI channels publish whatever an LLM "knows" first (Ada Blackjack, Köpenick, Nain Singh, Hamel, Kate Shelley,
  Hatfield, Tom Thumb, Otis... all 10+ Shorts this month). Check `totalResults` + upload dates with YOUTUBE_SEARCH_YOU_TUBE (order=date)
  before writing anything; Isobel Gunn had 80 results / 2 Shorts.
## Engine additions (evolution-letter, 2026-11-28)
- toon.js: hat `"bald"` (bare dome; side hair tufts behind the ears in `o.hair`), `o.sideburns` (mutton-chop tufts, any colour),
  `o.glasses` (round spectacles). Victorian gentlemen: `tie` + `bald`/`hair` + sideburns.
- paint.js: `birdwing` (flapping butterfly), `beetle` (top view, `horn` 0..1, walking legs), `leaf` + `jungle` (layered tropical leaves),
  `volcanoIsle`, `stiltHut`, `victorianRoom` (damask wallpaper, dado, wainscot, floorboards), `frame` (gilt portrait/landscape),
  `lectern`, `bookcase`, `envelope` (flap opens, letter slides out, wax seal, address), `book` (cloth-bound cover with gold title),
  `cricket` (awkward-silence gag), `chair` (spot-lit empty chair + name card), `treeOfLife` (ink branching sketch that draws itself),
  `specimenBox`.
- main.js ideas: COLD OPEN ON THE ENDING → calendar pages flying BACKWARDS as the rewind transition (different from the VHS rewind);
  `report()` society-minutes label, `quoteCard()` handwritten quote, `zzz()` sleepers, `audience()` heads behind pews, `worldMap()` +
  `dashRoute()` mail route Ternate→Suez→England; `push()` is now half-linear so slow push-ins never trip the freeze QA.
- Pitfalls seen: a stamp in the same colour as the wallpaper is invisible; text drawn inside `held` is mirrored when the character
  has flip −1 (counter-scale x); `face()` draws the whole body — only use it when the body runs off the bottom of the frame.
## Engine additions (herring-fort, 2026-11-29)
- toon.js: heraldic surcoats `o.cross` (St George cross colour), `o.saltire` (St Andrew X), `o.fleurs` (powdered gold lilies);
  `o.ruff` (Elizabethan pleated collar). A character with `dress` still needs `pants` (mix() crashes on undefined colours).
- paint.js: `herring` (silver fish, `wink`), `barrel` (herring barrel; `open` 0..1 bursts staves + flying fish), `cart` (two-wheeled
  supply cart with barrels, rolling wheels, `smash`), `bombard` (15th-c. cannon, `fire` 0..1 flash/smoke/recoil), `stake`,
  `longbow` (`draw` 0..1), `arrowFly`, `standard` (pennon on a pole: "george" / "france" / "scot", `fallen`).
- main.js ideas: MYSTERY QUESTION FIRST as the hook ("Why did … hide behind a wall of fish?") answered as a fast mechanism;
  `fishWall()` brick wall of fish, TOP-DOWN wagon-ring formation (carts lerp from a line into a circle), illuminated `manuscript()`
  label (red drop cap + gold border), calendar flipping FORWARD for "months later", stage + curtains + laughing audience,
  letter shuffle FASTOLF → FALSTAFF (matched letters fly, extra letters fade), balance `scale()` moral.
- Pitfalls: pose "give" + `held` with small `u` drew nothing visible for archers — draw the bow in screen space next to the hand
  instead; keep tags ≤ ~1000 px wide (size 100 for 12 letters).
- Topic research 2026-11-29: AI channels had covered EVERY candidate this week (lobster war, kettle war, Autun rats, guano act,
  Psalmanazar, Tirpitz pig, Telefon Hírmondó, honey war, Aroostook, bathtub hoax, herrings) — all with 300-2,000 views. Use the
  "known topic, fresh true angle, all Shorts < 10k" rule and win on hook + pace + angle (here: the hero → Shakespeare's coward twist).
## Engine additions (goldfish-gulp, 2026-11-30)
- toon.js: hat `"boater"` (1930s flat straw boater; `cap` straw, `band` ribbon), varsity letter sweaters `o.letter` (chenille letter on
  the chest, `letterCol`, `letterRim`) + `o.stripes` (collar/hem stripes). `ch()` now un-mirrors the letter automatically when flip = −1.
- paint.js: `goldfish` (orange, flowing tail; `flop`, `wink`, `scared`), `fishbowl` (glass bowl, water, weeds, bubbles, swimming fish),
  `pennant` (felt college pennant with text), `mouse` (white lab mouse), `worm`, `record78` (shellac record, `bite` mark), `typewriter`.
- main.js ideas: RECORD-RACE structure — `scoreboard()` 1930s stadium board (bulbs, flip-number tiles, highlighted row) re-used as the
  running device and as the ending ("YOU? ??" row = comment prompt); `headline()` spinning newspaper; `gulpFish()` fish tossed in an arc
  into a mouth (clipped at the lips); `MOUTH(x, hy, s)` = mouth position for `face()` = (x, hy + 50·s) (eye line is at hy).
- Pitfalls: `face()` with s ≤ 1.6 still shows the legs — use s ≈ 1.9–2.3 for real close-ups; something held at the mouth hides the
  eyes in stills, so keep props to the side of the head; numpy SFX helpers must have equal lengths before adding (pad/slice).
## Engine additions (poop-spy, 2026-12-01)
- toon.js: hat `"boonie"` (floppy jungle boonie hat with foliage loops; `cap`, `band`), hat `"flight"` (1960s pilot helmet: hard shell,
  dark visor band, ear cups, centre stripes; `cap`, `visor`, `stripe`).
- paint.js: `dropping` (fake animal dropping hiding a transmitter: kind "tiger" grainy log / "dog" moss-crusted coil; `antenna` 0..1 with
  blinking LED, `open` 0..1 lid lifts → batteries + circuit, `stink`, `flies`, cartoon `eyes` "open"/"wink", `shine`), `radioRings`,
  `tiger` (side-view walking Bengal tiger, look calm/sniff/shock), `monkey` (sitting macaque, `shock`), `truck` (1960s cargo truck, spinning
  wheels, night `lights` beam), `plane` (prop attack plane, spinning prop), `heli` (rescue helicopter, rotor blur, hoist `cable`),
  `receiver` (field radio console with phosphor scope showing coded pulses).
- main.js ideas: TWO AGENCIES / TWO VERSIONS structure with `dossier()` manila case-file label (FILE No., typed title, red TOP SECRET /
  CLASSIFIED stamp) as the running device, `vsBadge()` starburst, `crosshair()` lock-on, `morse()` typed dots/dashes, `ripples()` ground
  vibration ellipses + `boot()` prints, `calendar()` WEEK flip, `pedestal()` + `glassCase()` museum display; audio.py: spy-surf 112 bpm,
  `spring()` reverb, `morse_()` beeps, `rotor()`, `prop()`, `rumble()`, `lock()`.
- Pitfall: a hand/arm drawn as a thin coloured stroke reads as a pencil — draw a thick sleeve + fingers.
## Engine additions (pringles-court, 2026-12-02)
- toon.js: hat `"wig"` (British court wig: curled crown rows + side rolls; `cap` colour) — judges/barristers = wig + `dress` robe +
  white `tie`/`shirt` bands; hat `"bowler"` (round dome, short brim; `cap`, `band`).
- paint.js: `crisp` (generic saddle-shaped stacked crisp, cartoon eyes/mouth, boxing `gloves`, `legs`, `cheer`), `crispTube` (unbranded
  can, `open` stack, `label`), `potato` (face, `glow`), `gavel` (`strike` 0..1), `courtroom` (oak panels, scales crest, bench, `dim`),
  `boxingRing` (spotlight, ropes, canvas `col`), `ringBell`, `bust` (marble philosopher), `clockTower`, `foodBasket`, `chipBag`,
  `supermarket70s`, `voteBoard` (CHIP / CRISP / NEITHER style ending, `hi` lights the spoken option, -2 = cycle).
- main.js ideas: THREE-ROUND BOUT structure — `roundCard(n)` + boxing bell + running `scoreTop(a, b)` LED scoreboard (flashes the
  side that scores), `cardUp()` panel verdict card, `pctColumn()` percentage measuring column, `balance()` scale, `coinsRain()`,
  `magnifier()`, `swirl()` twist transition, USA/UK split; ending = vote board (comments as votes). audio.py: courtroom-baroque
  harpsichord (Alberti) / boxing groove / 70s funk clav sections, `gavel()`, `boxbell()`, `punch()`, `ooh()`, `kaching()`, `scratch()`, `add()`.
- Keep big objects out of the caption band (y ≈ 1250–1450): labels under the caption get hidden.
- Topic research 2026-12-02: Wrong Way Corrigan (15 Shorts in 2 days), army goat, whisky geese, cow shoes, wine bricks, turnspit dogs,
  hair-powder & brick taxes, tomato case, Jaffa Cakes, X-Men tariff — all covered this week. Pringles VAT: ~9 Shorts, max 5k.
## Engine additions (ebay-town, 2026-12-03)
- paint.js: `redwood` (tall coastal redwood, rust fluted trunk, layered crown, sways), `river` (animated band with ripples), `cottage`
  (clapboard house: porch, chimney smoke, `lit` windows), `postOffice` (false-front + waving striped flag), `tombstone`, `trussBridge`,
  `crt` (beige 2002 CRT monitor + keyboard + mouse; `draw(gg, x, y, w, h)` paints the clipped screen with scanlines), `auctionPage`
  (generic early-2000s auction web page — NO real brand logo: title, `thumb` picture callback, current bid, time left, BID button `press`,
  `sold` stamp), `cursorArrow` (Win98 pointer, `click` rings), `forSale` realtor sign (`pop` = hammered in), `priceTag` (swinging tag),
  `townSign` (green highway sign + POP.), `wallet` (empty, moth flies out), `california` + `CALI` outline.
- main.js ideas: PRICE-HISTORY LOOP structure — running stock-ticker `chart(n, k)` that adds one sale per act (crossed-out first point =
  deal that never closed), `calFlip(from, to, k)` tear-off YEAR calendar between acts, town shrunk into a picture and dropped into a
  shopping cart, the scene living inside the CRT screen (`townThumb`) for "on the internet"; audio.py: Americana banjo rolls 108 bpm G,
  auction tension section, slide-guitar sad turn, `modem()` dial-up, `keys()`, `caw()`, `rattle()`, `flutter()`.
- Pitfall: a story `bird()`/helper defined in an older main.js is not in the engine — copy it or the page throws at render time.
## Engine additions (hatpin-panic, 2026-12-04)
- toon.js: hat `"picture"` (Edwardian picture hat: pompadour hair in `o.hair`, huge tilted brim, low crown in `o.cap`, silk roses
  `o.flowers`, curling ostrich `o.plume`, and a steel HATPIN through the crown: `o.pin` length factor 0..2, `o.pinHead` colour);
  `opts.held` now also works with poses `"point"` and `"cheer"` (prop drawn in the raised hand — hatpin raised like a sword).
- paint.js: `hatpin` (long steel pin, jewelled head, `glint` 0..1 shine travelling along it), `ruler` (inch ruler, red `mark`),
  `gaslamp` (lit glow), `brownstones` (NY row houses, `dusk` lit windows), `flatiron` (1902 wedge skyscraper), `stage` (horse-drawn
  Fifth Avenue omnibus, rolling wheels, `inside` window callback), `sunflower`, `kangaroo` (hop phase), `australia` + `AUSTRALIA`
  outline, `councilRoom` (1910 council chamber with a public gallery rail).
- main.js ideas: COLD OPEN ON THE LAW (frame 1 = men cowering from a giant glinting hatpin) → POCKET-WATCH REWIND (`watch()` gilt watch,
  hands spin back, year swaps) → story → the watch winds FORWARD back to the chamber (callback); `ordinance()` city-ordinance document
  label, `quoteCard()` typewriter quote, `galleryWomen()` row of shouting heads, split-screen "BANNED vs FREE" moral; audio.py:
  ragtime stride piano 100 bpm F major, chromatic panic tremolo, council stomp, `shing()` steel glint, `clop()` hooves, `boing()`.
- Pitfall: a background `&` job inside a Bash call dies when the call returns — run tts.py in the foreground (~45 s).
## Engine additions (bun-ban, 2026-12-05)
- toon.js: hats `"tudor"` (Elizabethan flat bonnet: wide soft tilted brim, puffed crown, gold button `band`, feather `plume`, `plume:false`
  for mourners), `"coif"` (white linen cap: forehead band + side flaps + chin ties; `o.hair` fringe), `"baker"` (puffy linen cap),
  `"sailor"` (modern navy rating's cap: white top, black band + peak). Elizabethans = `tudor`/`coif` + `o.ruff`.
- paint.js: `bun` (glossy hot cross bun: piped cross, raisins, cartoon `expr` happy/shock/scared/wink/smug/sleep, `glow` magic aura,
  `mold` green fuzz, `old` blackened/cracked, `bounce`), `bunNet` (net of old buns hanging from a hook, `fresh` index = smiling new bun),
  `tudorStreet` (jettied timber-framed houses, leaded diamond windows, bun shop signs, cobbles; `dusk` lit windows), `marketStall`,
  `bakeOven` (domed brick oven, glowing mouth + smoke), `coffin` (pall, brass handles, optional `bun` on the lid), `churchyard`
  (tower with swinging `ring` bell, nave, yew, tombstones, `lit`), `holly`, `candle`, `pubInterior` (panels, beam, bar counter).
- main.js ideas: LOOPHOLE COUNTDOWN structure — `decree()` parchment scroll (rolled ends, wax seal) that gets three holes punched in it
  ("loopholes", numbered 3-2-1) and `iris()` zooms THROUGH a hole into each exception scene; `badge(n)` "LOOPHOLE #n" keyhole pill;
  `calGrid()` week of day-cards crossed out; split "REGULAR vs GOOD FRIDAY" mold test; `hands()` crowd of reaching arms; `rope()` +
  `pedestal()` museum display for "forbidden fruit". audio.py: Elizabethan lute + recorder galliard 3/4 116 bpm D major, tolling bell
  funeral drone, storm (thunder/wind), tiptoe pizzicato secret section, `tollbell()`, `jingle()`, `squelch()`, `unroll()`, `steps()`.
- Pitfall: `held` props in pose "hold" sit at belly height and look tiny — use r ≈ 15-22 (×u) or pose "point" with `pointUp` to lift them.
- Topic research 2026-12-05: pinball ban NYC (4 Shorts in 3 days), snail telegraph, toothpick/Harvard students, pineapple rental
  (10 Shorts this week), Cusco guinea-pig Last Supper, Red Flag Act, first speeding ticket 8 mph (10 Shorts in 2 days), Farallon egg war,
  Christmas ban 1647 / plum-pudding riot (10+ this week) — all saturated. Hot cross bun ban 1592: a few Shorts in Sept 2026 only.
## Engine additions (yoyo-rain, 2026-12-06)
- toon.js: hats `"fez"` (red felt tarboosh + black tassel; `cap`, `knot`), `"turban"` (white wrapped cleric's turban over a small coloured
  cap; `cap` cloth, `knot` cap top — sits high so eyes stay visible), `"crown"` (small gold cartoon crown over `o.hair`; `cap`, `band` jewel).
- paint.js: `yoyo` (front-view yo-yo: `spin`, `str` string to a hand point, cartoon `expr` happy/wink/shock/scared, `blur` motion streaks,
  `side` edge-on), `crackedEarth` (drought ground, `dry` 0..1 crack density, `shimmer`), `damascus` (1930s skyline: ablaq-striped mosque,
  turquoise dome, minarets, flat-roofed houses, `dusk`), `rainGauge` (glass tube, `fill` 0..1), `globe` (spinning cartoon Earth), `basket`
  (wicker basket, `fill` callback for contents, `label`), `die` (rolling die), `stormClouds` (cloud bank rolling in, `k` 0..1).
- main.js ideas: THE "EXPERIMENT" structure — `step(n, label)` lab pill (STEP 1 PROBLEM → 2 HYPOTHESIS → 3 TEST → 4 RESULT → 5 CONCLUSION)
  + `notebook()` graph-paper lab page whose lines write themselves (wrong hypothesis struck out in red); rain gauge as the running device
  (empty in the hook → overflowing at the result); `yoHeld()` = yo-yo bobbing on a string from a hand (held callback for pose "give"/"point");
  `noSign()` red prohibition circle; `prayerSparks()`; `arrowsUD()`; custom skies via `P.SKIES.drought/storm = [...]`; loop ending (girl
  over the BANNED basket → frame 1 = confiscated yo-yo). audio.py: D Hijaz oud (Karplus-Strong) + darbuka maqsum 100 bpm + ney lead,
  D-major craze bar, drought drone + wind, frame-drum decree, rain bed + thunder; `zipup/zipdown` yo-yo SFX, `policewh()`, `moo()`, `rainbed()`, `rattle()`.
- Pitfall: a prop held at chest height ends up behind the caption band (y ≈ 1250–1450) — raise the character (feet ≈ 1450) or use pose
  "point" with `pointUp` so the prop sits above the caption.
- Topic research 2026-12-06: Paris women's trousers ban (8+ Shorts since Oct, 2 this week), crinoline fires (2 this week), sliced-bread ban
  (6+ this week), slot machines → gum, penny lick, pull-tab, beard tax 1698 — saturated. Syria yo-yo ban 1933: 2 results in total.
## Engine additions (teddy-panic, 2026-12-07)
- toon.js: `o.collar` (clergy: black cassock front + white Roman-collar tab + cassock buttons; use with `dress` for a priest).
- paint.js: `teddy` (1900s jointed teddy bear sitting: `col`, `muzzle`, `expr` happy/shock/scared/wink/smug/sad/angry/sleep, `arms` down/up/hug/wave,
  `bow` ribbon, `tag` paper tag (auto width, un-mirrored with `dir` −1), `rip` 0..1 seam burst + stuffing, `look`, `bounce`, `blush`), `doll` (Edwardian porcelain
  doll), `cradle` (rocking, `baby`, `cobweb`), `woodChurch` (white clapboard church, swinging bell `ring`, `sign`), `churchInside` (arched windows +
  light shafts + pews), `pulpit` (draw after the preacher), `whiteHouse` (north portico, waving flag), `heightChart` (mugshot backdrop),
  `gamepad`, `comicBook` (generic, no real title), `toyShop` (striped awning, window `fill` callback).
- main.js ideas: RAP-SHEET structure — frame 1 = MUGSHOT (suspect holds a booking `placard()` in front of a height chart, camera `flash()`), a running
  `wanted()` poster that gains red CHARGE stamps as the accusations are spoken, mystery `SHADOW` silhouette (all colours dark) behind curtains for the
  "who was it named after?" open loop, `newsPaper()` spinning headlines, `panel()` comic-style "every new X gets a panic" triptych, NO COMMENT stamp.
  audio.py: toy-shop polka 2/4 132 bpm G major (oom-pah tuba, glockenspiel lead, snare), church organ (G minor) for the sermon, pizzicato mystery,
  brass march for the President; `shutter()`, `squeak()`, `rip()`, `kaching()`, `churchbell()`, `bang()`, `cry()`, `scratch()`, `spin()`.
- Pitfalls: a hugged prop (teddy) drawn at chest height covers a KID's face — put it at belly height (y ≈ feet − 180·s) and small (0.7–0.8);
  a camera flash on frame 1 washes out the hook frame — flash on the 2nd word instead; text drawn after a nested prop call inherits its fillStyle — set it again.
- Topic research 2026-12-07: straw hat riot 1922 (10+ Shorts in 3 days), Coca-Cola "40 barrels" trial (8+ since Nov), crossword craze 1924 (3 Shorts),
  tango ban 1913 (3 in Nov) — saturated. Teddy bear panic 1907: 4 results, 2 Shorts in Oct 2026 (one channel).
## Engine additions (holy-smoke, 2026-12-08)
- toon.js: hat `"mitre"` (papal/bishop's mitre: tall white pointed cap with gold orphrey bands + red cross; `cap`, `band`) — popes = mitre +
  white `dress` + crimson `jacket` (mozzetta); hat `"tricorne"` (18th-c. three-cornered hat over a powdered wig: `cap`, `band` trim, `hair` wig).
- paint.js: `cathedral` (gothic interior: stone piers, pointed arch, spinning rose window, gold retablo with flickering candles; `dim`, `floor`),
  `pew`, `giralda` (Seville bell tower, swinging bells `ring`), `snuffBox` (`open` lid), `snuffCloud` (brown powder puff `k`), `sneeze`
  (spray + droplets + "ACHOO!" text, `dir`), `tobaccoLeaf`, `papalKeys` (crossed keys emblem), `stPeters` (basilica facade + dome),
  `papalFactory` (ochre Roman factory, smoking chimney, sign), `cigPack` (unbranded), `churchDoors` (studded doors closing, k 0..1 —
  draw it clipped/scaled inside an arch for a door slam).
- main.js ideas: U-TURN METER structure — `meter(x, y, s, v)` gilded SIN ↔ SALE gauge as the running device (needle moves with each pope,
  record-scratch "U-TURN!" swings it), `bull()` papal bull with lead seal (slams, later torn in two halves that fall), `pinchHand()` giant
  pinch of snuff, `coins()` rain, `shelves()` shop wall (`packs`), `counter()`, split "BANNED vs SOLD" ending, frame 1 = man sneezing ON the Pope.
  audio.py: Spanish baroque folia 3/4 100 bpm D minor (strummed guitar, castanets, timpani) → Roman tarantella D major 6/8 (mandolin
  tremolo, tambourine) for the business half; `sniff()`, `sneezeS()`, `slam()`, `shutterR()`, `cash()`.
- Topic research 2026-12-08: golden fork / Venice princess, Sybaris dancing horses, Reykjavik dog ban, Belgian cat mail, Prussian coffee
  sniffers, Tokyo rabbit bubble, black gondolas law, Christmas ban, sliced bread, Singapore gum — all covered by several AI Shorts this week.
  Papal snuff ban: 1 result. Popular sites date Urban VIII's bull 1624, CNS says 1642 → year kept off the voice-over.
## Engine additions (calc-protest, 2026-12-09 — 1st video of the RETENTION UPGRADE format, am_michael 1.10, 31.9 s)
- tools: `bg.py`/`props.py` now wait 58 s before each request (pollinations free tier = 1 image / 45 s per IP: faster calls get HTTP 402
  FREE_LIMIT and every failed call resets the timer) → ~1.5 min per image, start them FIRST, detached:
  `setsid nohup bash -c "python3 -u ../../tools/bg.py bg.json > bg.log 2>&1; python3 -u ../../tools/props.py props.json > props.log 2>&1" &`
  and write main.js meanwhile. `render.mjs`/`starts.mjs` answer 404 for a missing bg/prop instead of crashing; guard `bgImg` with
  `im.naturalWidth` so you can check layouts before the images arrive. White objects (golf cart) need `bg: "dark"` in props.json.
- main.js ideas: PICKET-LINE structure — `sign()` cream poster-board picket sign on a stick (draw before the marcher; `calc: true` = real prop
  crossed out by a red no-circle), `marchers()` hopping picket line, `finger()` giant index finger pressing a key, `ledText()` red LED read-out
  over a prop's display, `eyes()` cartoon eyes on a real prop (the object "reacts"), `calCard()` tear-off YEAR card counting up, loop line
  "Which is wild, because…" → frame 0. Pitfall: expression "happy" exists only for animals/props — characters use "grin".
## Engine additions (comic-bonfire, 2026-12-10 — am_fenrir 1.10, 28.2 s)
- main.js ideas: SETUP → PAYOFF structure with a running prop — `folder()` manila "PROOF" case file (doctor waves it, later gets a red FAKE
  `stamp`), `comic()` original pulp comic cover (5 invented titles, halftone, `burn` 0..1 eats it from the bottom with charred edge + flames),
  `bonfire()` (logs + burning comics + flames + glow), `embers()` drifting sparks, `glow()` radial light, `fileCard()` typed patient card with a
  red correction (15 → 13), `twistQuote()` words that lift/spin into a new sentence, `tvPicture()` a background drawn small inside a TV prop
  with scanlines, "one becomes five" clone split. audio.py: synthesized `crackle()` fire bed (pack has no fire) at frame 0 and the loop end.
- Pitfall: `face()` eye line is for ADULTS — for `build: "kid"` (Tilly, kids) pass hy ≈ wanted eye y − 300·s, or the face sits ~500 px too low.
- Kids at s 1.0 look tiny next to adults: use s 1.3-1.5 for kids in wide shots.
## Engine additions (waltz-scandal, 2026-12-11 — bm_george 1.10, 30.2 s)
- main.js ideas: CHARGE-SHEET structure (the dance is the suspect: crime → evidence quote → witness → accomplice → today's verdict);
  `couple()` two front-view characters turning around a pivot (depth-sorted, facing each other, bob) = a waltzing pair; `glove()` white kid glove
  (the "scandalous hand"), `swirl()` spinning motion arcs, `notes()` floating ♪, `times()` 1816 newspaper with popping red headline,
  `quill()` scratching quill + a quote card whose lines reveal word by word, `fan()` fluttering lady's fan, `contagion()` green haze with 1-2-3
  orbiting, `chandelier()`; Regency cast: tailcoat = `tie: "#ffffff"` + `shirt` + sideburns, ladies = `dress` + `longHair`, mothers = hat `bonnet`.
- audio.py: SYNTHESIZED Viennese waltz (the pack has no waltz): exactly N bars stretched to the video length (oom-pah-pah plucks, bowed-saw
  violins, triangle every 4 bars), notes ringing past the end wrap into bar 1 → perfect loop; `scratch()` quill SFX.
- Pitfall: FACE expressions are only shout, shout2, yell, gulp, talk, deadpan, neutral, stern, grin, laugh, whistle, nervous, shock, relief,
  dazed, pained, smile, lick, smirk ("smileWide", "happy", "o", "frown" crash the page). `T_("this", n)` counts EVERY earlier "this".
## Engine additions (rink-panic, 2026-12-12 — af_bella 1.10, 29.5 s)
- main.js ideas: RUMOUR MILL → LAB TEST structure (a snowball of bigger and bigger accusations, then one investigator finds nothing);
  `ch(..., {skates: true})` = roller skates under any front-view character (lifted 36 px, spinning boxwood wheels, `skatesLocal`),
  `skater()` gliding with lean/sway, `skateToon()` side-view 1880s skate (fallback when the real `skate` prop is missing), `ring()` gold ring
  snapping in two, `portrait()` gilt wedding portrait that cracks down the middle, `nyt()` 1885 front page with a 2-line red headline (spinning
  newspaper sub-cut), `hellfire()` cartoon flames rising from the floor, `bunting()` red-white-blue swags, `magnifier()`, `divider()` rope that
  splits a room (men | women), `hearts()`. audio.py: synthesized `roll()` wheels-on-maple rumble (pack has none) at frame 0 and the loop end.
- Pitfall: pollinations answers HTTP 503 "Classic API is at its limit" in bursts — bg.py gives up after 4 tries; just re-run bg.py (it skips
  the images already made). Faces with `build: "kid"` (Tilly): s 2.4 + hy 80 keeps her boots out of the close-up.
## Still to improve
Side-view walking with held props (side-profile walker like bikeSide's rider), a real side-view sailing pose for characters on deck,
more music moods if the pack feels repetitive (pack added 2026-12-08, see Owner's rules).

## Layout
- `engine/` shared code: `toon.js` (character drawing `Pen` + `bodyFront`; adapted from
  github.com/mromidev/claude-animated-shorts `templates/bridge/toon.ts`, MIT; adds a medieval `kettle` helmet + `plume`),
  `paint.js` (sky, hills, cypress, towers, city, wall+gate, banner, bucket, well, horse, puff, burst…),
  `index.html` (loads `data.js` then `main.js`), caption font.
- `tools/`: `setup.sh` (one-time install), `tts.py` (Kokoro voice from `script.txt`, writes `voice.wav` + `segments.json`),
  `render.mjs` (Playwright headless Chromium → JPEG frames), `sheet.py` (contact sheet).
- `stories/<slug>/`: per-video files (`main.js` = the shots, `script.txt`, `segments.json`, `data.js`, `audio.py`, check sheet).
  `war-of-the-bucket` is the worked example (v2, the version the owner approved after fixes).

## How to make a new Short
1. `bash tools/setup.sh`
2. Pick + verify the topic; write `script.txt` (one sentence per line, `text|pause_seconds`), ~100 words ≈ 35–45 s (VIEWS FIX).
   Hook first line, escalate, twist in the last lines.
3. `mkdir -p work/<slug>/voice work/<slug>/web && cp script.txt work/<slug>/voice/ && cd work/<slug>/voice && python3 ../../../tools/tts.py af_heart 0.94`
4. `cp ../../engine/* work/<slug>/web/`; write `web/data.js` (`window.SEGS=<segments.json>;window.DUR=<seconds>;`)
   and `web/main.js` from the example: one shot per sentence (sub-cuts on key words with `T_("word", nth)`
   — nth counts earlier occurrences of the same word in the whole script!).
5. From `work/<slug>`: `node ../../tools/render.mjs stills/a "f1,f2,..."` + `python3 ../../tools/sheet.py stills/a sheet.jpg` →
   look at it, fix, then build the per-sentence check sheet (2 frames per sentence) and verify image ↔ words.
6. `node ../../tools/render.mjs frames all` (2D canvas: ~2 min for 1600 frames).
7. Adapt `audio.py` cues to the new timings, run it (writes `mix.wav`), then
   `ffmpeg -framerate 30 -i frames/f%04d.jpg -i mix.wav -c:v libx264 -crf 18 -pix_fmt yuv420p -af loudnorm=I=-14:TP=-1:linear=true -c:a aac -shortest out.mp4`
8. QA: `freezedetect` / `blackdetect` with ffmpeg; send the MP4 to the owner.

Chromium path used: `/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell`
(edit `tools/render.mjs` if the environment differs).
