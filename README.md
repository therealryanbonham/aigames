# AI Games

A small collection of browser games. Open `index.html` to pick one.

> **Made with AI, for my kids.** These games were generated with AI tools for my kids to play with. They are inspired by games that I or my kids have enjoyed in the past. They are hobby projects and may have bugs, and they are not affiliated with or endorsed by the creators of any game that inspired them.

## Adding a game
1. Create a folder with an `index.html` (for example `my-game/`).
2. Add a screenshot to `assets/` (about 800px wide, JPEG).
3. Add an entry to the `GAMES` list in the root `index.html`, with its `image`, `alt` text, `color` and `tags`.

## Games
- **Geese Cat** (`geese-cat/`): find the hidden cat among the geese.
- **Vault Diggers** (`vault-diggers/`): co-op 3D dig-and-dash heist for 1 to 4 players. This folder is build output only; the source lives in a separate project (`npm run build`, then copy `dist/`).
- **Turtle Drawing** (`turtle-ide/`): Logo turtle-graphics editor with an IDE-style UI, tutorial lessons and a searchable reference. Vendors JSLogo (Apache-2.0, Joshua Bell) in `vendor/`.

## License and credits
- Code written for this repo is MIT licensed. See [`LICENSE`](LICENSE).
- Bundled third-party libraries keep their own licenses: three.js (MIT), PeerJS (MIT) and JSLogo (Apache-2.0). Details are in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
