# Third-Party Notices

The original code in this repository is MIT licensed (see `LICENSE`). The
third-party components below are bundled in `vendor/` directories and keep
their own licenses.

| Component | Used by | License | Copyright | Location |
|---|---|---|---|---|
| [three.js](https://threejs.org/) (incl. `OrbitControls`) | Vault Diggers | MIT | 2010-2026 three.js authors | `vault-diggers/vendor/three/` (license: `LICENSE`) |
| [PeerJS](https://peerjs.com/) | Vault Diggers | MIT | 2015 Michelle Bu and Eric Zhang | `vault-diggers/vendor/peerjs/` (license: `LICENSE`) |
| [JSLogo](https://www.calormen.com/jslogo/) (`logo.js`, `turtle.js`) | Turtle Drawing | Apache-2.0 | 2011 Joshua Bell | `turtle-ide/vendor/` (license: `LICENSE-APACHE-2.0.txt`) |
| Flood fill (`floodfill.js`), from [eleks/canvasPaint](https://github.com/eleks/canvasPaint/blob/master/js/index.js) | Turtle Drawing | Not stated upstream | Unknown | `turtle-ide/vendor/floodfill.js` |

## Network services

Vault Diggers multiplayer uses the free public PeerJS signaling server
(`0.peerjs.com`) to connect players. It is a third-party service with no
guarantee of availability. Game traffic is peer to peer.

## Open items

- `floodfill.js` has no license in the file or, as far as we could see, upstream.
  Replace it with an original implementation or get permission before
  distributing this repository publicly.
- Apache-2.0 asks that modified files carry a notice of the change. If
  `logo.js` or `turtle.js` were modified from upstream, add a comment saying so.
