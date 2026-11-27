// Builds a fully static copy of the game into docs/vault-diggers/ for GitHub Pages (or any static host).
// Online play in the static build is peer-to-peer (WebRTC via PeerJS); solo play works offline.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Output goes straight into the published GitHub Pages folder (docs/vault-diggers).
const OUT = path.resolve(ROOT, '..', '..', 'docs', 'vault-diggers');
const copy = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.cpSync(from, to, { recursive: true }); };

fs.rmSync(OUT, { recursive: true, force: true });
copy(path.join(ROOT, 'public'), OUT);
copy(path.join(ROOT, 'game'), path.join(OUT, 'game'));
const three = path.join(ROOT, 'node_modules', 'three');
for (const f of ['three.module.js', 'three.core.js']) copy(path.join(three, 'build', f), path.join(OUT, 'vendor/three/build', f));
copy(path.join(three, 'examples/jsm/controls/OrbitControls.js'), path.join(OUT, 'vendor/three/examples/jsm/controls/OrbitControls.js'));
copy(path.join(three, 'LICENSE'), path.join(OUT, 'vendor/three/LICENSE'));
copy(path.join(ROOT, 'node_modules/peerjs/dist/peerjs.min.js'), path.join(OUT, 'vendor/peerjs/peerjs.min.js'));
copy(path.join(ROOT, 'node_modules/peerjs/LICENSE'), path.join(OUT, 'vendor/peerjs/LICENSE'));

let bytes = 0, files = 0;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
  const p = path.join(d, e.name);
  if (e.isDirectory()) walk(p); else { bytes += fs.statSync(p).size; files++; }
});
walk(OUT);
console.log(`Built docs/vault-diggers/ (${files} files, ${(bytes / 1024).toFixed(0)} KB)`);
