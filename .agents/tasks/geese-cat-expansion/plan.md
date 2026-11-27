# Implementation Plan: Geese Cat expansion

Target: `/Users/ryan.bonham/Projects/aigames/geese-cat/index.html` (339 lines, one `<script>` IIFE, no build step, no test framework). Edit in place, no worktree. Work decomposes into 3 sequential FEATs (all in the same file, so strictly in order): FEAT-001 entities, FEAT-002 scenes and mechanics, FEAT-003 rules, meta and progress.

## Decisions (open points)

**Mixing vs rotation.** Features are cumulative: once introduced at level L they stay in all later levels, mixed per level with seeded ratios that grow with n. Only the *scene theme* rotates, in 3-level blocks: levels 1-3 meadow/pond (today's look), 4-6 farm, 7-9 snowy field, 10-12 city park, then repeat. Heavy "twist" mechanics (multi-cat, fog, zoom) are NOT cumulative; they follow a cycle so that no level stacks all three.

**Introduction levels** (levels 1-3 stay exactly as today: no feature):

| Level | Introduced |
|---|---|
| 4 | Theme rotation + clutter (bushes, hay bales, fences) that partly hides animals; scarf and tuxedo geese |
| 5 | Goslings (small yellow clusters); cat "loaf" pose; hints cost more (see below) |
| 6 | Mixed species (Canada, swan, duck); decoy geese with cat features (ears/tuft or hat, whiskers, curled tail) |
| 7 | Sleeping geese; cat "sleep" pose; hint cap per level |
| 8 | Flying geese; timed levels begin (every n%4==0: 8, 12, 16, ...) |
| 9 | Toy cat/statue decoys; moving (waddling) geese |
| 10 | Honk popups; cat gets a scarf |
| 11+ | Twist cycle by (n-11)%4: 0 multi-cat, 1 fog, 2 zoom/pan, 3 no twist. Multi-cat count = 2 for n 11-18, 3 for 19-26, 4 from 27 |
| 12 | Cat hat disguise (cat wears a goose-style hat) |
| 16 | Cat goose costume disguise (picked by seed between hat/costume from 16) |

Density ramps with n (accessory share, decoy share, toy count 1..4, moving share up to 25 geese, honk popup count 1..4). Total animals stay capped (geese cap 300 as today; clutter and extras count against a ~420 animal+clutter budget; zoom levels use a 1500x960 world with geese scaled up to the cap).

**Scoring/stars.** No decaying point score; stars plus best time. par(n) = 8 + 2.5*n seconds. 3 stars: 0 misses and time <= par. 2 stars: <= 2 misses and time <= 2*par. 1 star: any completion. Timed levels: limit(n) = max(40, 100 - 3*(n-8)) s; 3 stars: 0 misses and time <= 40% of limit; 2 stars: <= 2 misses and time <= 70% of limit; else 1 star. Timer expiry fails the round (no record, no unlock), message plus "Try again" replays the same seed. Stars are computed from stored best/minMisses, never stored (so old saves get stars automatically).

**Click counting.** Click on a goose, clutter or empty scene = +1 miss. Click on a toy cat/statue = +1 miss with its own message, and the toy is marked. Click on an already-found cat = no-op. Multi-cat: each cat found decrements the "Cats left" counter; the round ends when all are found. A pan/pinch gesture (pointer moved > 6px or 2 pointers) never counts as a click. Hint: +cost misses, where cost = 1 + floor(n/5) (levels 1-4 stay 1). Hint cap per level = unlimited for n<7, then max(1, 4 - floor(n/4)). Hard mode: no hints (button disabled), max 3 misses; the 4th miss fails the round (retry same seed).

**Daily challenge.** Date string `YYYY-MM-DD` (local) hashed to a seed; level n = 6 + (hash % 9) (6..14), so it always includes mid-game features. A "Daily" button in the header plus a first tile in the picker. Records live in `progress.daily`, never touch `unlocked` or `levels`. Replay of the same day gives the same picture.

**Determinism.** The existing `rng(seed)` call sequence in `build` is kept byte-for-byte for the base picture (cat position, cat palette, background, goose placement). All new randomness uses a second generator `rng2 = rng((seed ^ 0x9E3779B9) >>> 0)` (and per-feature `rng((seed + k) >>> 0)` if needed), created in `build`. Levels 1-3 therefore render the same picture as today for the same seed. For n>=4 pictures are deterministic per (n, seed) going forward; old saved seeds for n>=4 will show the new features (accepted). Hint offset stays `Math.random` (not part of the picture); honk popup positions/times come from `rng2` at build time.

**Progress format (backward-compatible).** Key stays `geesieCat.progress`; migration from `geesieCat.level` kept. New shape, all additions optional:
```
{ v:2, unlocked, levels:{ n:{ seed, best, minMisses, hard?:{best,minMisses} } },
  daily:{ 'YYYY-MM-DD':{ best, minMisses, hard?:{best,minMisses} } }, settings:{ hard:false } }
```
`loadProgress` accepts any object with `unlocked >= 1`, fills `levels={}`, `daily={}`, `settings={hard:false}` when missing, keeps unknown keys, and never drops existing fields on save. Old saves (no `v`) load unchanged; an older build reading a new save still finds `unlocked` and `levels`.

## Items

- [ ] 1. FEAT-001 Entities. Add `features(n)` (returns the table above as a config object; leave `level(n)` unchanged), `rng2`, and generalise `build` to return `targets: [{x,y,r,found}]` (cats), `toys: [{x,y,r}]`, `cats` count. Add drawing functions: goose variants (species canada/swan/duck, poses sleeping/flying, scarf/tuxedo accessories, cat-feature decoys, goslings), cat poses (sit/loaf/sleep), cat scarf, hat/goose-costume disguise, toy cat statue. Keep the head-never-covered rule for every cat (loop `coversHead` over each cat's head box; decoys and clutter drawn in front must also respect it). Click handler becomes: found-cat check over `targets` (skip found), toy check (miss, special message), else miss. Add "Cats left" stat shown when cats>1. Add a minimal `window.GC_TEST = {build, features, level}` hook.
      Files: geese-cat/index.html
      Verify: extract the script and run `node --check`; open with the playwright-cli skill, confirm no console errors, levels 1-3 render, `GC_TEST.build(2, 123).svg === GC_TEST.build(2, 123).svg`, and build(1..30, 123) each contain the expected cat count; click a toy and a goose (+1 miss each) and a cat (round ends).

- [ ] 2. FEAT-002 Scenes and mechanics (depends on 1). Add THEMES (meadow/farm/snow/city) with background and clutter (bush, hay, fence, snowdrift, bench/lamp) placed from `rng2` and drawn in the y-sorted order so they overlap animals but never a cat head (re-check after clutter). Add moving geese (waddle via CSS transform animation on a wrapper `<g>`, max 25 animated, cat never animated, animation-play-state paused when the tab is hidden). Add honk popups (timed "HONK!" bubbles from `rng2` schedule, pointer-events:none). Add fog mode (dark overlay with radial spotlight in a pointer-events:none `<g>` that follows `pointermove`/`touchmove`, re-anchored with `toSvgPoint`). Add zoom/pan for zoom levels: 1500x960 world, `viewBox` changes, pointer-event drag with a 6px threshold, wheel and pinch zoom clamped, `touch-action:none` only on those levels, reset on `start`. Click mapping keeps using `toSvgPoint` (`getScreenCTM` already accounts for the viewBox).
      Files: geese-cat/index.html
      Verify: playwright-cli: levels 4, 9, 10, 11-14, 20 load without console errors; at zoom level pan then click a known cat position (from `GC_TEST.build(...).targets`) converted to screen coords and confirm it registers; at fog level move pointer and confirm spotlight follows; node count of `#scene *` at a level-30 build stays under ~2500 (report it).

- [ ] 3. FEAT-003 Rules, meta, progress (depends on 1, 2). Add stars/par/limit functions, time-limit countdown with failure and "Try again", hint cost/cap, hard-mode toggle (checkbox button in header, persisted in `settings.hard`, disables Hint, miss cap), daily challenge (button + picker tile, `progress.daily`, separate from levels), and the progress format above (`loadProgress`/`saveProgress` extension with default-filling). Picker tiles show stars; timed levels show a clock mark; hard records stored under `rec.hard`. Keep locked future tile, `nextPicture` replay behaviour, and the 'New picture' button. Update the README Geese Cat line only if it still describes the game inaccurately (one sentence).
      Files: geese-cat/index.html, README.md (optional)
      Verify: playwright-cli: seed localStorage with an old-format save (`{"unlocked":5,"levels":{"1":{"seed":1,"best":10,"minMisses":0}}}`) and with the legacy `geesieCat.level=4`, reload, confirm both load and the picker shows the saved tiles with stars and a locked tile; beat a level and confirm the saved JSON keeps old fields; let a timed level expire and confirm failure and retry reuse the seed; hard mode: no hint, 4th miss fails; daily: two loads give identical `build` output, and the record appears under `daily` only.

- [ ] 4. Convergence: full-file check (`node --check`, playwright smoke across levels 1-30 and daily, no console errors), fix seams between FEATs, confirm levels 1-3 still look like today's and mobile viewport (390x844) works with touch pan.
      Files: geese-cat/index.html

## Digest

- `geese-cat/index.html` (only file; README.md optional one-line edit).
  - Blocks to change: `PALETTES`/`goose(p)`/`cat(p)` (lines ~65-97, add variants beside them); `sceneBackground(r)` (~99-113, becomes theme-aware); `loadProgress`/`saveProgress`/`progress` (~115-126); `level(n)` (~131, keep unchanged) and `build(n, seed)` (~136-197, keep the `r` sequence untouched, add `rng2`); `start(n, seed)` (~199); `nextPicture` (~213); the `svg` click handler (~224-255); hint handler (~262); `openPicker` (~278-300); header stats and buttons markup (~48-62); CSS block (~8-38).
  - Covering tests: none exist. Verification is `node --check` on the extracted script plus the playwright-cli browser checks listed per item.
  - Verified: there is no build or test command in the repo (README: open `index.html`); `node` v22 and `npx` are available; no `.agents` dir existed before; git is clean enough to commit per FEAT.
