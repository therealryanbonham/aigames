# AGENTS.md

Browser games made with AI, for kids. Published as a static site on GitHub Pages.

## Layout and publishing
- `docs/` is the published site. GitHub Pages serves it from branch `main`, folder `/docs`. There is no build step on GitHub.
- `docs/index.html` is the landing page. Its `GAMES` list needs an entry (image, alt text, color, tags) for each game. Screenshots go in `docs/assets/`.
- Simple games are plain HTML/JS/CSS, edited directly in `docs/<game>/`.
- Complex games keep raw source in `src/<game>/` and build into `docs/<game>/`. Never hand-edit build output.
  - `src/vault-diggers/`: `npm ci`, `npm test`, `npm run build` (writes `docs/vault-diggers/`), `npm run preview`.
  - `src/adventures-in-dreamland/`: a Twine/SugarCube story. Read its own `AGENTS.md` first. `./publish.sh` writes `docs/adventures-in-dreamland/` (it adds the shared footer and the page's CSP). Tests: compile with `tools/tweego/tweego -f sugarcube-2 -o /tmp/test.html src`, then `node tools/smoke-test.js`, `node tools/check-reachability.js`, and `node tools/a11y-check.js` (needs `npm install --no-save axe-core`). Tweego lives in `tools/tweego/` and is git-ignored.
- Commit the built output in `docs/` along with the source change.
- Every page under `docs/` has a strict Content Security Policy (meta tag). After editing an inline `<script>`, run `node scripts/csp.mjs --write` and commit. `node scripts/csp.mjs` checks all pages. Vault Diggers' policy is hand-maintained in `src/vault-diggers/public/index.html`. Adventures in Dreamland's policy is written by `src/adventures-in-dreamland/tools/aigames-wrap.js`; it allows `'unsafe-eval'` because the SugarCube engine runs story code with eval. This is the only page allowed to use it.
- Every game has a version and a changelog in `docs/changelog/data.js` (newest first). When you publish a change to a game, bump its version and add an entry. The index page shows the latest version and date for each game from that file, and links to `docs/changelog/`. Use the first number for big new content, the middle for new levels or features, the last for small fixes.
- Every game page uses the shared footer in `docs/shared/` (a link back to the index, the game name and version, and a "What's new" link). Add `<div data-game-footer="game-id"></div>` where it fits, then load `../changelog/data.js` and `../shared/gamefooter.js`. The id must match the key in `data.js`. New games must include it.
- Write changelog entries for kids: 4th grade reading level, short sentences, plain words, 2 to 5 bullets that say what changed for the player (not code details).
- Links must be relative. The site is served from the `/aigames/` subpath.
- `LICENSE` and `THIRD_PARTY_NOTICES.md` stay at the root. Update the notices when you add a library.

## Audience: kids
- Write all text at a 4th grade reading level. Use short sentences and plain words.
- Use color themes with strong contrast (WCAG AA or better). Never use color as the only signal.
- Use large, readable fonts (body text 18px or more), big tap targets, visible focus states, and keyboard and touch support.
- Respect `prefers-reduced-motion`. Avoid flashing.

## Safety and privacy (top priority)
- No chat, free-text messaging, usernames shown to others, voice, or any user-generated content shared between players.
- Multiplayer may use only fixed, safe interactions, such as preset emotes. Vault Diggers pairs players on the same network by copy-and-paste codes, with no STUN, TURN or signaling server. Do not add one.
- No accounts, no personal data collection, no analytics, no ads, no tracking, and no cookies beyond what a game needs locally. Keep saves in `localStorage` only.
- Load nothing from third parties at runtime: no CDNs, remote fonts, scripts, images, or iframes. Vendor libraries into the repo and record them in `THIRD_PARTY_NOTICES.md`.
- Multiplayer must be secure. Validate and rate-limit all incoming messages, cap sizes and counts, never trust the client, and never render peer data as HTML (use `textContent`). Avoid exposing IP addresses or other identifying details where possible.
- Never use `eval`, `innerHTML` with untrusted data, or `postMessage` without checking the origin.
- Content must be age-appropriate. Avoid violence beyond cartoon slapstick, and avoid anything scary or mature.

## Before finishing
- Run the game's tests and build, and confirm the built output works under a static server.
- Check for any external URL in the code or output (`grep -rn "https\?://" docs/<game>`). The only allowed links are ones the user clicks on purpose.
