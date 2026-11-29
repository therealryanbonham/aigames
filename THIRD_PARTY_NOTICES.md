# Third-Party Notices

The original code in this repository is MIT licensed (see `LICENSE`). The
third-party components below are bundled in `vendor/` directories and keep
their own licenses.

| Component | Used by | License | Copyright | Location |
|---|---|---|---|---|
| [three.js](https://threejs.org/) (incl. `OrbitControls`) | Vault Diggers | MIT | 2010-2026 three.js authors | `vault-diggers/vendor/three/` (license: `LICENSE`) |
| [JSLogo](https://www.calormen.com/jslogo/) (`logo.js`, `turtle.js`) | Turtle Drawing | Apache-2.0 | 2011 Joshua Bell | `turtle-ide/vendor/` (license: `LICENSE-APACHE-2.0.txt`) |
| [SugarCube](https://www.motoslave.net/sugarcube/2/) 2.37.3 story format (bundles jQuery, lz-string and small polyfills, each with its notice inside the page) | Adventures in Dreamland | BSD-2-Clause | 2013-2024 Thomas Michael Edwards | compiled into `adventures-in-dreamland/index.html` (notices kept in the file) |
| [Font Awesome Free](https://fontawesome.com/) 7.3.1 (solid and regular) | Adventures in Dreamland | Icons CC BY 4.0, fonts SIL OFL 1.1, code MIT | Fonticons, Inc. | `adventures-in-dreamland/fonts/fontawesome/`, CSS in `index.html` (license: `fonts/LICENSES/FontAwesome-Free-LICENSE.txt`) |
| Cinzel, Lora, Andika and Atkinson Hyperlegible fonts | Adventures in Dreamland | SIL OFL 1.1 | The Cinzel Project Authors; The Lora Project Authors; SIL International; Braille Institute of America | `adventures-in-dreamland/fonts/` (licenses: `fonts/LICENSES/`) |
| Music: "Tiny Kingdom", "Pirate Dance", "Beautiful Village" by David Fesliyan | Adventures in Dreamland | [Fesliyan Studios policy](https://www.fesliyanstudios.com/policy): free for non-commercial use with credit; commercial use needs a paid license | David Fesliyan, Fesliyan Studios | `adventures-in-dreamland/audio/`. Credit shown on the title screen and in the side bar |
| `<<first>>` macro from [ChapelR custom macros](https://github.com/ChapelR/custom-macros-for-sugarcube-2) | Adventures in Dreamland | Unlicense (public domain) | Chapel | inside `adventures-in-dreamland/index.html` |
| Flood fill (`floodfill.js`), from [eleks/canvasPaint](https://github.com/eleks/canvasPaint/blob/master/js/index.js) | Turtle Drawing | Not stated upstream | Unknown | `turtle-ide/vendor/floodfill.js` |

## Network services
None. The games load nothing from outside servers. Vault Diggers online play uses
WebRTC with no STUN, TURN or signaling server: players on the same network trade
codes by hand.

Adventures in Dreamland's pictures (title background, whale) were made with AI image tools by the
project owner. They are not third-party works.

## Open items
- The source of "Beautiful Village" is not confirmed on the Fesliyan Studios site. Confirm it or
  replace the track. If the games ever earn money, buy the Fesliyan Studios commercial license first.

- `floodfill.js` has no license in the file or, as far as we could see, upstream.
  Replace it with an original implementation or get permission before
  distributing this repository publicly.
- Apache-2.0 asks that modified files carry a notice of the change. If
  `logo.js` or `turtle.js` were modified from upstream, add a comment saying so.
