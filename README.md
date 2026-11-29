# AI Games

A small collection of browser games. The published site lives in `docs/` (served by GitHub Pages from `/docs`). Open `docs/index.html` to pick one. Raw source for the more complex games lives in `src/`.

> **Made with AI, for my kids.** These games were generated with AI tools for my kids to play with. They are inspired by games that I or my kids have enjoyed in the past. They are hobby projects and may have bugs, and they are not affiliated with or endorsed by the creators of any game that inspired them.

## Adding a game
1. Create a folder in `docs/` with an `index.html` (for example `docs/my-game/`). If the game needs a build step, keep its source in `src/my-game/` and have the build write into `docs/my-game/`.
2. Add a screenshot to `docs/assets/` (about 800px wide, JPEG).
3. Add an entry to the `GAMES` list in `docs/index.html`, with its `image`, `alt` text, `color` and `tags`.
4. Add the shared footer to the game page (see `docs/shared/gamefooter.js` for how). It shows a link back to the index and the version.
5. Add its first version to `docs/changelog/data.js`. The index page shows the latest version from there. Add a new entry each time you publish a change, in simple words kids can read.

## Games
- **Adventures in Dreamland** (`docs/adventures-in-dreamland/`): a long story-and-puzzle adventure (Twine, SugarCube 2.37.3) for ages 8 to 14. `docs/adventures-in-dreamland/` is build output only. Source is in `src/adventures-in-dreamland/` (story files in its `src/`, notes in its `AGENTS.md`); run `./publish.sh` there to regenerate it. Needs the Tweego compiler in `src/adventures-in-dreamland/tools/tweego/` (not in git).
- **Geese Cat** (`docs/geese-cat/`): find the hidden cat among the geese.
- **Vault Diggers** (`docs/vault-diggers/`): co-op 3D dig-and-dash heist for 1 to 4 players. `docs/vault-diggers/` is build output only. Source is in `src/vault-diggers/`; run `npm install && npm run build` there to regenerate it.
- **Turtle Drawing** (`docs/turtle-ide/`): Logo turtle-graphics editor with an IDE-style UI, tutorial lessons and a searchable reference. Vendors JSLogo (Apache-2.0, Joshua Bell) in `docs/turtle-ide/vendor/`.

## License and credits
- Code written for this repo is MIT licensed. See [`LICENSE`](LICENSE).
- Bundled third-party libraries keep their own licenses: three.js (MIT), JSLogo (Apache-2.0), SugarCube (BSD-2-Clause), Font Awesome Free and several SIL OFL fonts. Adventures in Dreamland's music is by David Fesliyan (Fesliyan Studios), used free for non-commercial play with credit. Details are in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
