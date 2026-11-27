# Vault Diggers

A co-op, 3D-rendered dig-and-dash heist game for 1 to 4 players in the browser. Collect every gold
nugget, dig holes to trap the guards, and climb the escape ladder that appears.

## Play

    npm install
    npm start          # game + WebSocket server on http://localhost:3000
    npm test           # rules, level, multiplayer and balance tests
    npm run balance    # full balance table (bots at 1, 2 and 4 players)
    npm run build      # static site into ../../docs/vault-diggers
    npm run preview    # serve docs/ locally on http://localhost:4173/vault-diggers/

Controls: arrows/WASD move, Z/Q dig left, X/E dig right, P or Esc pauses, drag to orbit,
wheel to zoom, C switches between the follow and overview cameras, M mutes.

## Publishing on GitHub Pages
The game is published at https://therealryanbonham.github.io/aigames/vault-diggers/ from the
repo's `docs/` folder (Pages source: branch, `/docs`). To update it:
    npm test && npm run build
`npm run build` writes straight into `docs/vault-diggers/` at the repo root. Commit and push.
The static build needs no server:
- **Play solo** runs the simulation in a Web Worker in your tab and works offline.
- **Host a game** starts the game in your tab. Press "Add a friend" to get a code, send it to a
  friend on the same Wi-Fi, then paste the reply code they send back. Each friend needs their own
  code (up to 3 friends). The host's tab runs the game, so it must stay open.
  No server is used: WebRTC runs with no STUN, TURN or signaling server, so nothing leaves your
  network and the game works only between devices on the same network. Pasted codes are checked
  (`public/signal.js`): only local-network addresses are accepted, and size and format are capped.
When the page is served by `npm start`, the same buttons use the Node server's WebSocket rooms instead.

## Rules

- **Start and pause:** every level starts paused and shows its tip. Any key starts a 3-2-1
  countdown. P or Esc pauses and resumes. Pausing freezes everything: guards, hole timers,
  respawn timers and invulnerability.
  - In multiplayer, pause is shared: anyone can pause or resume for the whole team, and
    everyone sees who paused.
  - Each runner can start 3 pauses per level in multiplayer (resuming is unlimited), and there
    is a 1-second cooldown between toggles, so one player can't keep stopping the game.
  - Solo pauses are unlimited, and a solo game pauses itself when you switch tabs.

- Gold: 100 points. Keys: 50. Trapping a guard: 25 for every runner. Crushing a guard in a
  refilling hole: 75 for every runner.
- When all gold is collected the escape ladder appears and an alarm speeds guards up by 15%.
  The first runner to reach the top wins 500 points, the rest of the team gets 200, and the
  team gains a life.
- Holes refill after 6 seconds and crush anyone inside. A runner in any one-tile pit can hold
  up for about a second to climb out.
- Sealed vaults: dig through the roof from above to get in, and through the floor to get out.
- Blue doors open for good when a runner walks into them holding a key. Keys are shared by the team.
- Teleporter pads: pads with the same colour are linked. Guards use them too. After any use, the
  pair goes dim and recharges for 2.5 seconds, so a guard cannot follow you straight through.
- Orange guards are 30% faster.

## Multiplayer design

- **Server-authoritative.** One simulation (`game/room.js`) runs on the Node server or in the
  host's browser. Clients send only key states and dig requests, and get 30 snapshots a second.
- **Shared life pool:** 2 + 4 per runner (6 solo, 10 duo, 14 trio, 18 quad), plus 1 per 400 cells
  of map over 600 (up to +4 on the largest maps). That is a minimum at each level start; lives
  carried over are kept. A runner who joins mid-level adds 4 lives, but only when the team
  reaches a new size, so leaving and rejoining doesn't add lives. A runner with no lives left spectates (the camera follows a teammate)
  and returns at the next level. If everyone is out, the team retries the same level with fresh
  lives and half their score.
- **Difficulty scaling:** maps define optional extra guards (`E`), which come into play with the
  3rd and 4th runner. A guard that joins mid-level fades in at its post.
- **Respawns:** a runner reappears at whichever of the four ground-floor spawns (two at each end)
  is farthest from guards and not on top of a teammate. Any guard within 7 tiles is sent back to
  a free guard post. A runner gets 3 seconds of invulnerability, or 5 when joining.
- **Guards** chase the nearest living runner, route around each other (so they never merge into
  one), and fade in for 1.2 seconds when they respawn, during which they are harmless.
- Runners pass through each other. Teammates can trap each other in holes, but anyone can climb out.

## Levels

25 levels that never get smaller, from 32x18 up to 64x40. The camera follows your runner on
the larger levels.
- **Levels 1-10** are hand-made. Each introduces an idea: ropes, mandatory digging, guard
  traps, keys and doors, teleporters, fast guards, the alarm, and a finale.
- **Levels 11-25** come from a seeded generator (`game/levelgen.js`). Each has fixed
  parameters (size, guards, fast guards, vaults, steel strongrooms with keys, split maps,
  teleporters, gaps and ropes), and difficulty climbs through them.
- `scripts/find-seeds.mjs` picks each generated level's seed: the first one that passes all
  checks below, with 6 solo and 3 four-player bot runs.
- Guard speed rises with campaign position (+0.08 per level to level 10, then +0.02), but
  guards stay slower than runners.

`test/levels.test.js` checks every level for:
- keys reachable before their doors
- no soft-locks: every gold piece and the exit stay reachable from every reachable cell
- digging required exactly where intended
- a bot clearing it under the real server rules, within a par time that grows with map size

`test/balance.test.js` checks space per guard, guard distance from spawns and par time. It also
plays each level with a guard-dodging bot that has a reaction lag. The bot must clear every
level solo and as a four-player team within the life pool.

## Security

- **Untrusted game state:** in peer-to-peer mode the host's browser sends the game state, so
  guests check every message in `public/validate.js` before rendering. Colours must be hex,
  numbers are clamped, names are filtered, and level size and list lengths are capped.
- **Join and rate limits:** the host accepts one join per guest connection and rate-limits each
  guest (60 messages/s, kicked on sustained floods).
- **Free lives:** extra lives are granted only when the team reaches a new size in a level, so
  leaving and rejoining can't farm lives.
- **Content Security Policy** (in `index.html`): scripts load only from the site itself plus the
  hashed import map. Network access is limited to the site itself (`connect-src 'self'`); WebRTC is not covered by CSP, so `net.js` passes no ICE servers. After editing
  the import map, update the hash (a test checks it).
- **Node server limits**, set by environment variables:
  - `MAX_ROOMS` (200), `MAX_CONNECTIONS` (800) and `MAX_CONN_PER_IP` (8);
  - `TRUST_PROXY=1` takes the client IP from `X-Forwarded-For`, for use behind a proxy;
  - `ALLOWED_ORIGINS`: a comma-separated list of other sites allowed to connect. The server's
    own host is always allowed; other sites are refused.

  It also rate-limits messages per socket, drops sockets that don't join within 10 s, pings
  every 30 s to remove dead connections, and sends `nosniff`/`DENY` headers.
- **Inherent to peer-to-peer:** players see each other's IP addresses (the lobby says so; they are on the same network), and a
  host can cheat because the host runs the game. Use the Node server for untrusted public games.

`test/security.test.js` covers each of these.

## Layout

- `game/`: pure ES modules shared by the server and browser (`world.js` physics, digging and
  pathfinding; `room.js` simulation; `levels.js` maps; `levelgen.js` level generator)
- `server/server.js`: static files + WebSocket rooms (`ws`)
- `public/`: client (`main.js` Three.js renderer, `net.js` transports, `sim-worker.js` in-browser simulation, `validate.js` message checks, `ratelimit.js`)
- `scripts/`: static build and preview
