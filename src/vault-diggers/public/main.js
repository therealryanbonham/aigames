import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { validateMessage } from './validate.js';
import { initTouch, isTouchDevice } from './touch.js';
import { soloTransport, hostTransport, guestPair, serverTransport, serverAvailable, randomCode, p2pSupported } from './net.js';

// ---------------------------------------------------------------- DOM / state
const $ = (id) => document.getElementById(id);
const canvas = $('view');
const lobby = $('lobby'), hud = $('hud'), banner = $('banner');
const params = new URLSearchParams(location.search);
$('name').value = localStorage.getItem('vd_name') || '';
$('code').value = params.get('room') || '';

let net = null, myId = null, level = null, lastState = null, muted = false;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let followCam = false, alarm = false, useServer = false;

// ---------------------------------------------------------------- three.js setup
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouchDevice() ? 1.5 : 2)); // tablets: keep frame rate up
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070a18);
scene.fog = new THREE.Fog(0x070a18, 30, 70);

const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
const controls = new OrbitControls(camera, canvas);
controls.enablePan = false;
controls.enableDamping = true;
controls.minAzimuthAngle = -0.9; controls.maxAzimuthAngle = 0.9;
controls.minPolarAngle = 0.9; controls.maxPolarAngle = 1.75;
controls.minDistance = 8; controls.maxDistance = 60;

scene.add(new THREE.HemisphereLight(0x9bb4ff, 0x30203a, 0.9));
const sun = new THREE.DirectionalLight(0xfff2d0, 2.2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun, sun.target);
const glow = new THREE.PointLight(0xffb040, 40, 30, 1.6);
scene.add(glow);

// On touch screens the top bar and the bottom pad/buttons cover part of the picture. Instead of nudging the
// world, shift the whole image so the 3D view's centre sits in the free area between them.
function viewInsets() {
  if (!touchMode) return { top: 0, bottom: 0 };
  const w = innerWidth, h = innerHeight;
  const bar = $('top').getBoundingClientRect();
  const top = Math.max(bar.height ? bar.bottom : 0, w > h ? 64 : 120) + 8;
  const bottom = Math.min(0.38 * Math.min(w, h), 200) + 28 + 8;
  return { top, bottom };
}
function applyInsets() {
  const w = innerWidth, h = innerHeight, { top, bottom } = viewInsets();
  if (top || bottom) camera.setViewOffset(w, h, 0, (bottom - top) / 2, w, h); else camera.clearViewOffset();
}
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  applyInsets();
  camera.updateProjectionMatrix();
  if (level) fitCamera(false);
}
addEventListener('resize', resize);
// iPad can change the visible size (rotation, Split View, floating keyboard) without a timely "resize".
addEventListener('orientationchange', () => setTimeout(resize, 300));
if (window.visualViewport) visualViewport.addEventListener('resize', resize);

// ---------------------------------------------------------------- textures & materials
function canvasTex(size, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
}

const brickTex = canvasTex(64, (g, s) => {
  g.fillStyle = '#4a1d0f'; g.fillRect(0, 0, s, s);
  for (let r = 0; r < 4; r++) {
    const off = r % 2 ? 16 : 0;
    for (let c = -1; c < 3; c++) {
      const hue = 14 + Math.random() * 6, l = 38 + Math.random() * 10;
      g.fillStyle = `hsl(${hue} 65% ${l}%)`;
      g.fillRect(c * 32 + off + 2, r * 16 + 2, 28, 12);
      g.fillStyle = 'rgba(255,200,150,.25)';
      g.fillRect(c * 32 + off + 2, r * 16 + 2, 28, 2);
    }
  }
});
const steelTex = canvasTex(64, (g, s) => {
  g.fillStyle = '#4b5470'; g.fillRect(0, 0, s, s);
  g.strokeStyle = '#2a3048'; g.lineWidth = 4; g.strokeRect(2, 2, s - 4, s - 4);
  g.fillStyle = '#9aa6c8';
  for (const [x, y] of [[10, 10], [54, 10], [10, 54], [54, 54]]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
  g.strokeStyle = '#363d58'; g.beginPath(); g.moveTo(8, 8); g.lineTo(56, 56); g.moveTo(56, 8); g.lineTo(8, 56); g.stroke();
});
const wallTex = canvasTex(128, (g, s) => {
  g.fillStyle = '#0d1226'; g.fillRect(0, 0, s, s);
  g.strokeStyle = '#1b2448'; g.lineWidth = 2;
  for (let i = 0; i <= s; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, s); g.moveTo(0, i); g.lineTo(s, i); g.stroke(); }
}, 16);

const M = {
  brick: new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.9 }),
  steel: new THREE.MeshStandardMaterial({ map: steelTex, roughness: 0.5, metalness: 0.6 }),
  ladder: new THREE.MeshStandardMaterial({ color: 0xc9a46a, roughness: 0.7, metalness: 0.2 }),
  exit: new THREE.MeshStandardMaterial({ color: 0x7dffb0, emissive: 0x30ff90, emissiveIntensity: 1.2, roughness: 0.4 }),
  rope: new THREE.MeshStandardMaterial({ color: 0xd9c9a0, roughness: 1 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xaa6a00, emissiveIntensity: 0.6, metalness: 0.9, roughness: 0.25 }),
  wall: new THREE.MeshStandardMaterial({ map: wallTex, roughness: 1 }),
  skin: new THREE.MeshStandardMaterial({ color: 0xf1c9a0, roughness: 0.8 }),
  guardBody: new THREE.MeshStandardMaterial({ color: 0x5a1020, roughness: 0.6, metalness: 0.4 }),
  guardDark: new THREE.MeshStandardMaterial({ color: 0x20202c, roughness: 0.5, metalness: 0.6 }),
  eye: new THREE.MeshBasicMaterial({ color: 0xff3030 }),
  pants: new THREE.MeshStandardMaterial({ color: 0x2a2f55, roughness: 0.9 }),
  fastBody: new THREE.MeshStandardMaterial({ color: 0xff7a1a, emissive: 0x501800, roughness: 0.5, metalness: 0.4 }),
  door: new THREE.MeshStandardMaterial({ color: 0x3a7bd5, emissive: 0x0a2050, metalness: 0.7, roughness: 0.35 }),
  doorBand: new THREE.MeshStandardMaterial({ color: 0xffd23f, metalness: 0.9, roughness: 0.3 }),
  key: new THREE.MeshStandardMaterial({ color: 0x7fd7ff, emissive: 0x2080c0, emissiveIntensity: 0.9, metalness: 0.8, roughness: 0.2 }),
  pad: [0xc05cff, 0x3dffd0, 0xff5c8a, 0xb8ff3d].map((c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.8, transparent: true, opacity: 0.85 })),
};
const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  railV: new THREE.BoxGeometry(0.07, 1, 0.12),
  rung: new THREE.BoxGeometry(0.58, 0.07, 0.07),
  rope: new THREE.CylinderGeometry(0.035, 0.035, 1, 6).rotateZ(Math.PI / 2),
  gem: new THREE.OctahedronGeometry(0.27),
};

// ---------------------------------------------------------------- level construction
const levelGroup = new THREE.Group();
scene.add(levelGroup);
let bricks = new Map(), hiddenLadders = [], goldMeshes = new Map(), doorMeshes = new Map(), keyMeshes = new Map(), padMeshes = [], padGroups = [];
let levelTiles = [];

function instanced(geo, mat, mats, shadow = true) {
  const m = new THREE.InstancedMesh(geo, mat, mats.length);
  mats.forEach((mx, i) => m.setMatrixAt(i, mx));
  m.castShadow = shadow; m.receiveShadow = true;
  return m;
}
const at = (x, y, z = 0) => new THREE.Matrix4().makeTranslation(x, -y, z);

function ladderMeshes(cells, mat) {
  const rails = [], rungs = [];
  for (const [x, y] of cells) {
    rails.push(at(x - 0.27, y), at(x + 0.27, y));
    for (let i = 0; i < 4; i++) rungs.push(at(x, y + 0.375 - i * 0.25));
  }
  const g = new THREE.Group();
  g.add(instanced(G.railV, mat, rails), instanced(G.rung, mat, rungs));
  return g;
}

function buildLevel(msg) {
  level = msg;
  levelTiles = msg.tiles;
  levelGroup.clear();
  for (const m of [...goldMeshes.values(), ...keyMeshes.values()]) scene.remove(m);
  bricks = new Map(); hiddenLadders = []; goldMeshes = new Map(); doorMeshes = new Map(); keyMeshes = new Map(); padMeshes = []; padGroups = [];
  const solids = [], ladders = [], ropes = [], hidden = [];
  msg.tiles.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '#') {
      const m = new THREE.Mesh(G.box, M.brick);
      m.position.set(x, -y, 0); m.castShadow = m.receiveShadow = true;
      levelGroup.add(m); bricks.set(y * msg.w + x, m);
    } else if (c === '=') solids.push(at(x, y));
    else if (c === 'H') ladders.push([x, y]);
    else if (c === 'S') hidden.push([x, y]);
    else if (c === '-') ropes.push(at(x, y - 0.38));
    else if (c === 'D') {
      const g = new THREE.Group();
      const slab = new THREE.Mesh(G.box, M.door); slab.scale.set(0.9, 1, 0.9); g.add(slab);
      for (const yy of [-0.3, 0.3]) { const b = new THREE.Mesh(G.box, M.doorBand); b.scale.set(0.95, 0.08, 0.95); b.position.y = yy; g.add(b); }
      const lock = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.035, 8, 16), M.doorBand); lock.position.z = 0.47; g.add(lock);
      g.position.set(x, -y, 0); g.traverse((o) => { o.castShadow = o.receiveShadow = true; });
      levelGroup.add(g); doorMeshes.set(y * msg.w + x, g);
    }
  }));
  for (const [x, y, id] of msg.pads || []) {
    const mat = M.pad[(+id - 1) % M.pad.length];
    const g = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.08, 24), mat);
    disc.position.y = -0.46; g.add(disc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 8, 24), mat);
    ring.rotation.x = Math.PI / 2; ring.position.y = -0.2; g.add(ring);
    const light = new THREE.PointLight(mat.color, 3, 3); light.position.y = 0; g.add(light);
    g.position.set(x, -y, 0);
    g.userData = { id, mats: [disc, ring], light };
    levelGroup.add(g); padMeshes.push(ring); padGroups.push(g);
  }
  if (solids.length) levelGroup.add(instanced(G.box, M.steel, solids));
  if (ladders.length) levelGroup.add(ladderMeshes(ladders, M.ladder));
  if (ropes.length) levelGroup.add(instanced(G.rope, M.rope, ropes, false));
  if (hidden.length) {
    const g = ladderMeshes(hidden, M.exit);
    g.visible = false;
    levelGroup.add(g);
    hiddenLadders.push(g);
  }

  // Back wall, floor slab and distant vault skyline give parallax when orbiting.
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(msg.w + 20, msg.h + 10), M.wall);
  wall.position.set(msg.w / 2 - 0.5, -msg.h / 2 + 0.5, -0.55);
  wall.receiveShadow = true;
  wall.material.map.repeat.set((msg.w + 20) / 2, (msg.h + 10) / 2);
  levelGroup.add(wall);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(msg.w + 20, 1, 8), M.steel);
  slab.position.set(msg.w / 2 - 0.5, -msg.h - 0.5, 2.5); slab.receiveShadow = true;
  levelGroup.add(slab);
  const sky = [];
  let seed = msg.index * 7919 + 13;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 40; i++) {
    const hgt = 3 + rnd() * 12, wd = 1 + rnd() * 2.5;
    const m = new THREE.Mesh(G.box, new THREE.MeshStandardMaterial({ color: 0x141a38, emissive: new THREE.Color().setHSL(0.55 + rnd() * 0.15, 0.6, 0.06), roughness: 1 }));
    m.scale.set(wd, hgt, 1.5 + rnd() * 2);
    m.position.set(-8 + rnd() * (msg.w + 16), -msg.h + hgt / 2 - 1 + rnd() * 2, -4 - rnd() * 14);
    sky.push(m);
  }
  levelGroup.add(...sky);

  const cx = msg.w / 2 - 0.5, cy = -msg.h / 2 + 0.5;
  sun.position.set(cx - 10, cy + 25, 22);
  sun.target.position.set(cx, cy, 0);
  const s = sun.shadow.camera;
  s.left = -msg.w * 0.7; s.right = msg.w * 0.7; s.top = msg.h * 0.8; s.bottom = -msg.h * 0.8; s.far = 80;
  s.updateProjectionMatrix();
  glow.position.set(cx, cy, 6);

  $('levelName').textContent = `Level ${(msg.index % (msg.total || 99)) + 1}/${msg.total || '?'}: ${msg.name}`;

  fitCamera(true);
}

function fitCamera(reset) {
  const cx = level.w / 2 - 0.5, cy = -level.h / 2 + 0.5;
  const vf = THREE.MathUtils.degToRad(camera.fov);
  // Frame the level inside the free area (see viewInsets), not under the pad, buttons and top bar.
  applyInsets();
  const ins = viewInsets();
  const free = Math.max(0.4, 1 - (ins.top + ins.bottom) / innerHeight);
  const dH = (level.h / 2 + 1.5) / (Math.tan(vf / 2) * free);
  const dW = (level.w / 2 + 1.5) / (Math.tan(vf / 2) * camera.aspect);
  const dist = Math.max(dH, dW);
  const shift = 0;
  controls.target.set(cx, cy, 0);
  // Fog starts beyond the whole level, so the overview of a big map is never hidden.
  scene.fog.near = dist * 1.1; scene.fog.far = dist * 2.4;
  camera.far = Math.max(200, dist * 4); camera.updateProjectionMatrix();
  if (reset || reset === 'overview') {
    // big levels, and touch screens held upright: follow your digger; C / 🎥 toggles the overview
    if (reset === true) followCam = level.w > 34 || (touchMode && camera.aspect < 1);
    camera.position.set(cx + dist * 0.12, cy - shift + dist * 0.28, dist * 0.95);
  } else {
    const dir = camera.position.clone().sub(controls.target).normalize();
    camera.position.copy(controls.target).addScaledVector(dir, dist);
  }
  controls.update();
}

// ---------------------------------------------------------------- characters
function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = true;
  return m;
}

function makeNameTag(text, color) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.font = 'bold 34px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 8; g.strokeStyle = '#000'; g.strokeText(text, 128, 32);
  g.fillStyle = color; g.fillText(text, 128, 32);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set(1.6, 0.4, 1); s.position.y = 1.0; s.renderOrder = 10;
  return s;
}

function makeRunner(color, guard, fast = false) {
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const shirt = guard ? (fast ? M.fastBody : M.guardBody) : new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
  const leg = (x) => { const p = new THREE.Group(); p.position.set(x, -0.05, 0); p.add(box(0.17, 0.4, 0.19, guard ? M.guardDark : M.pants, 0, -0.2, 0)); body.add(p); return p; };
  const arm = (x) => { const p = new THREE.Group(); p.position.set(x, 0.33, 0); p.add(box(0.12, 0.34, 0.13, guard ? M.guardDark : shirt, 0, -0.15, 0)); body.add(p); return p; };
  const parts = { legL: leg(-0.1), legR: leg(0.1), armL: arm(-0.28), armR: arm(0.28), body };
  body.add(box(0.42, 0.4, 0.26, shirt, 0, 0.15, 0));
  body.add(box(0.3, 0.3, 0.3, guard ? M.guardDark : M.skin, 0, 0.52, 0));
  if (guard) {
    body.add(box(0.07, 0.07, 0.04, M.eye, -0.08, 0.54, 0.16), box(0.07, 0.07, 0.04, M.eye, 0.08, 0.54, 0.16));
    body.add(box(0.05, 0.16, 0.05, M.guardDark, 0, 0.78, 0));
  } else {
    body.add(box(0.35, 0.13, 0.35, shirt, 0, 0.68, 0), box(0.35, 0.05, 0.12, shirt, 0, 0.62, 0.2));
    body.add(box(0.05, 0.05, 0.03, M.guardDark, -0.07, 0.53, 0.16), box(0.05, 0.05, 0.03, M.guardDark, 0.07, 0.53, 0.16));
  }
  root.userData = { parts, guard, rot: 0, phase: Math.random() * 6 };
  return root;
}

function animateRunner(e, dt, time) {
  const { parts, rot } = e.group.userData;
  const a = e.anim;
  const t = time * 14 + e.group.userData.phase;
  let swing = 0, armUp = 0, legOff = 0, targetRot = e.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
  const sw = Math.sin(t);
  parts.legL.rotation.set(0, 0, 0); parts.legR.rotation.set(0, 0, 0);
  parts.legL.position.y = parts.legR.position.y = -0.05;
  parts.armL.rotation.set(0, 0, 0); parts.armR.rotation.set(0, 0, 0);
  parts.body.position.y = 0; parts.body.rotation.set(0, 0, 0);
  if (a === 'walk') {
    parts.legL.rotation.x = sw * 0.9; parts.legR.rotation.x = -sw * 0.9;
    parts.armL.rotation.x = -sw * 0.7; parts.armR.rotation.x = sw * 0.7;
    parts.body.position.y = Math.abs(sw) * 0.04;
  } else if (a === 'climb') {
    targetRot = Math.PI;
    const s2 = Math.sin(time * 10 + e.group.userData.phase);
    parts.legL.position.y = -0.05 + Math.max(0, s2) * 0.18; parts.legR.position.y = -0.05 + Math.max(0, -s2) * 0.18;
    parts.armL.rotation.x = Math.PI * 0.85 - Math.max(0, s2) * 0.5; parts.armR.rotation.x = Math.PI * 0.85 - Math.max(0, -s2) * 0.5;
  } else if (a === 'rope' || a === 'ropeidle') {
    parts.armL.rotation.set(Math.PI, 0, 0.15); parts.armR.rotation.set(Math.PI, 0, -0.15);
    parts.armL.rotation.x = parts.armR.rotation.x = Math.PI * 0.95;
    if (a === 'rope') { parts.legL.rotation.x = sw * 0.4; parts.legR.rotation.x = -sw * 0.4; }
    parts.body.position.y = -0.04;
  } else if (a === 'fall') {
    parts.armL.rotation.z = 2.4; parts.armR.rotation.z = -2.4;
    parts.legL.rotation.z = 0.25; parts.legR.rotation.z = -0.25;
    targetRot = 0;
  } else {
    parts.body.position.y = Math.sin(time * 2.5 + e.group.userData.phase) * 0.012;
    parts.armL.rotation.z = 0.06; parts.armR.rotation.z = -0.06;
  }
  if (e.trapped) { parts.body.rotation.z = 0.35; parts.body.position.y = -0.08; parts.armL.rotation.x = parts.armR.rotation.x = 3; }
  let d = targetRot - e.group.userData.rot;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  e.group.userData.rot += d * Math.min(1, dt * 14);
  e.group.rotation.y = e.group.userData.rot;
}

// ---------------------------------------------------------------- entities
const runners = new Map(); // key -> {group, x, y, dir, anim}
function syncEntities(list, prefix, factory, now) {
  const seen = new Set();
  for (const s of list) {
    const key = prefix + s.id;
    seen.add(key);
    let e = runners.get(key);
    if (!e) {
      const group = factory(s);
      group.position.set(s.x, -s.y, 0);
      scene.add(group);
      e = { group, x: s.x, y: s.y, tx: s.x, ty: s.y, dir: s.dir || 1, anim: s.anim };
      runners.set(key, e);
    }
    if (Math.hypot(s.x - e.tx, s.y - e.ty) > 3) { e.x = s.x; e.y = s.y; }
    Object.assign(e, { tx: s.x, ty: s.y, dir: s.dir || e.dir, anim: s.anim, alive: s.alive !== false && !s.out, inv: !!s.inv, trapped: !!s.trapped });
  }
  for (const [key, e] of runners) {
    if (key.startsWith(prefix) && !seen.has(key)) { scene.remove(e.group); runners.delete(key); }
  }
}

// ---------------------------------------------------------------- particles & gold
const particles = [];
const MAX_PARTICLES = 600;
function burst(x, y, color, n = 14, speed = 3) {
  n = Math.min(n, MAX_PARTICLES - particles.length);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ color, transparent: true }));
    m.scale.setScalar(0.07 + Math.random() * 0.07);
    m.position.set(x, -y, 0.2);
    scene.add(m);
    particles.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * speed, Math.random() * speed, (Math.random() - 0.3) * speed), life: 0.7 + Math.random() * 0.4 });
  }
}

function syncGold(list) {
  const want = new Set();
  for (const [x, y] of list) {
    const key = y * level.w + x;
    want.add(key);
    if (!goldMeshes.has(key)) {
      const m = new THREE.Mesh(G.gem, M.gold);
      m.position.set(x, -y - 0.12, 0); m.castShadow = true; m.scale.set(1, 1.3, 0.7);
      scene.add(m); goldMeshes.set(key, m);
    }
  }
  for (const [key, m] of goldMeshes) if (!want.has(key)) { scene.remove(m); goldMeshes.delete(key); }
}

function syncKeys(list) {
  const want = new Set();
  for (const [x, y] of list) {
    const key = y * level.w + x;
    want.add(key);
    if (!keyMeshes.has(key)) {
      const g = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.045, 8, 16), M.key); ring.position.y = 0.14; g.add(ring);
      const shaft = new THREE.Mesh(G.box, M.key); shaft.scale.set(0.06, 0.3, 0.06); shaft.position.y = -0.1; g.add(shaft);
      const bit = new THREE.Mesh(G.box, M.key); bit.scale.set(0.12, 0.06, 0.06); bit.position.set(0.07, -0.2, 0); g.add(bit);
      g.position.set(x, -y, 0); g.traverse((o) => { o.castShadow = true; });
      scene.add(g); keyMeshes.set(key, g);
    }
  }
  for (const [key, m] of keyMeshes) if (!want.has(key)) { scene.remove(m); keyMeshes.delete(key); }
}

function syncHoles(holes, open) {
  const active = new Set();
  for (const [x, y, age] of holes) {
    const key = y * level.w + x, m = bricks.get(key);
    if (!m) continue;
    active.add(key);
    const remain = open - age;
    if (remain < 0.9) { m.visible = true; m.scale.set(1, 0.15 + 0.85 * (1 - remain / 0.9), 1); m.position.y = -y - 0.5 + m.scale.y / 2; }
    else m.visible = false;
  }
  for (const [key, m] of bricks) {
    if (!active.has(key) && (!m.visible || m.scale.y !== 1)) { m.visible = true; m.scale.set(1, 1, 1); m.position.y = -((key / level.w) | 0); }
  }
}

// ---------------------------------------------------------------- audio
let actx = null;
function beep(freq, dur = 0.12, type = 'square', vol = 0.05, slide = 0) {
  if (muted) return;
  try {
    actx ||= new AudioContext();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.linearRampToValueAtTime(freq + slide, actx.currentTime + dur);
    g.gain.value = vol; g.gain.linearRampToValueAtTime(0, actx.currentTime + dur);
    o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + dur);
  } catch { /* audio unavailable */ }
}

// ---------------------------------------------------------------- network & lobby
const status = (msg, error = false) => { const el = $('lobbyStatus'); el.textContent = msg; el.classList.toggle('error', error); };
const lobbyButtons = [...document.querySelectorAll('#joinForm button')];
const busy = (b) => lobbyButtons.forEach((x) => { x.disabled = b; });

function handleMessage(raw) {
  const m = validateMessage(raw); // untrusted in peer-to-peer mode: the host's browser sends it
  if (!m) return;
  if (m.type === 'welcome') {
    myId = m.id;
    lobby.hidden = true; hud.hidden = false;
    syncTouch();
    if (touchMode && innerHeight > innerWidth) toast('Tip: turn your device sideways for a bigger view', 4000);
    canvas.focus();
  } else if (m.type === 'level') {
    for (const e of runners.values()) scene.remove(e.group);
    runners.clear();
    buildLevel(m);
  } else if (m.type === 'state') onState(m);
  else if (m.type === 'error') leave(m.message);
}

function leave(reason) {
  if (net) { try { net.close(); } catch { /* already closed */ } }
  net = null; myId = null;
  hud.hidden = true; lobby.hidden = false; busy(false);
  syncTouch();
  if (reason) status(reason, true);
}

function showRoom(mode, code) {
  const el = $('roomInfo');
  el.textContent = '';
  if (mode === 'solo') { el.textContent = 'Solo game'; return; }
  if (mode === 'server') {
    const share = new URL(location.href);
    share.search = `?room=${encodeURIComponent(code)}`;
    history.replaceState(null, '', share);
    el.textContent = `Room ${code}   share: ${share.href}`;
    return;
  }
  if (mode === 'guest') { el.textContent = 'Playing on a friend\'s game'; return; }
  el.append('You are the host. Keep this tab open. ');
  const btn = document.createElement('button');
  btn.type = 'button'; btn.id = 'addPlayerBtn'; btn.textContent = 'Add a friend';
  btn.addEventListener('click', openHostPair);
  el.append(btn);
}
// ---- Copy-and-paste pairing (no servers) ----
const pairEl = $('pair');
const pairStatus = (msg, error = false) => { const el = $('pairStatus'); el.textContent = msg; el.classList.toggle('error', error); };
let pairCancel = null;
function closePair() {
  pairEl.hidden = true;
  if (pairCancel) { pairCancel(); pairCancel = null; }
  for (const id of ['pairHostOut', 'pairHostIn', 'pairGuestIn', 'pairGuestOut']) $(id).value = '';
  $('pairGuestReply').hidden = true; $('pairGuestGo').disabled = false;
  pairStatus('');
  if (!net) lobbyButtons.forEach((b) => { b.disabled = false; });
}
async function copyText(id, label) {
  const el = $(id); el.select();
  try { await navigator.clipboard.writeText(el.value); pairStatus('Copied! Now send it to your friend.'); }
  catch { pairStatus('Select the code and copy it by hand.', true); }
}
async function openHostPair() {
  if (!net?.createInvite) return;
  closePair();
  $('pairTitle').textContent = 'Add a friend';
  $('pairHostSteps').hidden = false; $('pairGuestSteps').hidden = true;
  pairEl.hidden = false;
  pairStatus('Making your code...');
  try {
    const invite = await net.createInvite();
    pairCancel = invite.cancel;
    $('pairHostOut').value = invite.code;
    pairStatus('');
    $('pairHostGo').onclick = async () => {
      pairStatus('Connecting...');
      try { await invite.accept($('pairHostIn').value); pairCancel = null; pairStatus('Almost there! Your friend will appear soon.'); setTimeout(closePair, 2500); }
      catch (err) { pairStatus(err.message || 'That code does not work.', true); }
    };
  } catch (err) { pairStatus(err.message || 'Could not make a code.', true); }
}
function openGuestPair() {
  closePair();
  const name = $('name').value.trim() || 'Digger';
  $('pairTitle').textContent = 'Join a friend';
  $('pairHostSteps').hidden = true; $('pairGuestSteps').hidden = false;
  pairEl.hidden = false;
  lobbyButtons.forEach((b) => { b.disabled = true; });
  $('pairGuestGo').onclick = async () => {
    $('pairGuestGo').disabled = true;
    pairStatus('Making your reply code...');
    try {
      const handlers = { onMessage: handleMessage, onClose: (r) => leave(r), onStatus: (r) => toast(r) };
      const pair = await guestPair(name, $('pairGuestIn').value, handlers);
      pairCancel = pair.cancel;
      $('pairGuestOut').value = pair.replyCode;
      $('pairGuestReply').hidden = false;
      pairStatus('Send the reply code to your host. Keep this page open.');
      const transport = await pair.ready;
      pairCancel = null;
      localStorage.setItem('vd_name', name);
      net = transport;
      pairEl.hidden = true;
      closePair();
      showRoom('guest');
    } catch (err) {
      $('pairGuestGo').disabled = false;
      pairStatus(err.message || 'That code does not work.', true);
    }
  };
}
$('pairHostCopy').addEventListener('click', () => copyText('pairHostOut'));
$('pairGuestCopy').addEventListener('click', () => copyText('pairGuestOut'));
$('pairClose').addEventListener('click', closePair);
async function start(mode) {
  const name = $('name').value.trim() || 'Digger';
  localStorage.setItem('vd_name', name);
  const handlers = { onMessage: handleMessage, onClose: (r) => leave(r), onStatus: (r) => toast(r) };
  if (net) leave();
  busy(true);
  try {
    if (mode === 'solo') {
      status('Starting...');
      net = soloTransport(name, handlers);
      showRoom('solo');
    } else if (mode === 'host') {
      const code = randomCode();
      if (!useServer && !p2pSupported()) throw new Error('This browser can not play with friends. Try a newer browser.');
      status('Creating room...');
      net = useServer ? await serverTransport(name, code, handlers) : await hostTransport(name, code, handlers);
      showRoom(useServer ? 'server' : 'host', code);
      if (!useServer) { status(''); busy(false); openHostPair(); }
    } else {
      const code = $('code').value.trim().toUpperCase();
      if (!/^[A-Z0-9_-]{1,16}$/.test(code)) { busy(false); status('Enter the room code from your host.', true); return; }
      status('Connecting...');
      net = await serverTransport(name, code, handlers);
      showRoom('server', code);
    }
    status('');
  } catch (err) {
    leave(err.message || String(err));
  }
}

$('soloBtn').addEventListener('click', () => start('solo'));
$('hostBtn').addEventListener('click', () => start('host'));
$('joinForm').addEventListener('submit', (e) => {
  e.preventDefault();
  if (useServer) start('join');
  else if (p2pSupported()) openGuestPair();
  else status('This browser can not play with friends. Try a newer browser.', true);
});
$('modeNote').textContent = 'Play with a friend on the same Wi-Fi. You trade short codes by hand, so nothing goes through any outside server. Only play with people you know.';
serverAvailable().then((ok) => {
  useServer = ok;
  $('code').hidden = !ok;
  $('joinBtn').textContent = ok ? 'Join' : "Join a friend's game";
  $('modeNote').textContent = ok ? 'Online games run on this server.' : $('modeNote').textContent;
});
let toastTimer = 0;
function toast(msg, ms = 3000) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

let bannerTimer = 0;
// Big banner text. All text goes in with textContent, never as HTML. rows: [{ color, cells: [..] }]
function flash(title, lines = [], ms = 2200, rows = null) {
  banner.replaceChildren(document.createTextNode(title));
  for (const line of lines) { const sm = document.createElement('small'); sm.textContent = line; banner.append(sm); }
  if (rows) {
    const table = document.createElement('table');
    for (const r of rows) {
      const tr = table.insertRow();
      r.cells.forEach((text, i) => { const td = tr.insertCell(); td.textContent = text; if (i === 0) td.style.color = r.color; else td.className = 'n'; });
    }
    banner.append(table);
  }
  banner.classList.add('show');
  clearTimeout(bannerTimer);
  if (ms) bannerTimer = setTimeout(() => banner.classList.remove('show'), ms);
}

let lastHud = '', lastHold = '';
function showHold(s) {
  touch.setPaused(s.hold === 'paused');
  const solo = net?.mode === 'solo';
  const key = `${s.hold}|${s.holdBy}|${s.holdT}`;
  if (key === lastHold) return;
  lastHold = key;
  if (s.hold === 'ready') {
    flash(String(level?.name ?? '').toUpperCase(), [String(level?.tip ?? ''), (touchMode ? 'Tap to start' : 'Press any key to start') + (solo ? '' : ' (anyone can start)')], 0);
  } else if (s.hold === 'paused') {
    flash('PAUSED', [(solo ? '' : `paused by ${s.holdBy}. `) + (touchMode ? 'Tap ▶ (top right) to resume' : 'Press P or Esc to resume')], 0);
  } else if (s.hold === 'countdown') {
    flash(String(s.holdT), [solo ? 'get ready' : `${s.holdBy} started the clock`], 0);
    beep(440 + (3 - s.holdT) * 110, 0.12, 'square', 0.05);
  } else if (key.startsWith('null') && lastState && banner.classList.contains('show') && !/CLEAR|GAME OVER|CAUGHT|CRUSHED|GO!/.test(banner.textContent)) {
    banner.classList.remove('show');
  }
}
function onState(s) {
  if (!level) return;
  lastState = s;
  syncEntities(s.players, 'p', (p) => { const g = makeRunner(p.color, false); g.add(makeNameTag(p.name, p.color)); return g; });
  syncEntities(s.guards, 'g', (g) => makeRunner(0, true, g.type === 'F'));
  for (const g of s.guards) { const e = runners.get('g' + g.id); if (e) e.inv = g.spawning; }
  const off = new Set(s.padsOff || []);
  for (const g of padGroups) {
    const on = !off.has(g.userData.id);
    g.userData.light.intensity = on ? 3 : 0.3;
    g.userData.mats.forEach((m) => { m.visible = on || m !== g.userData.mats[1]; });
  }
  syncGold(s.gold);
  syncHoles(s.holes, s.holeOpen);
  syncKeys(s.keyItems || []);
  for (const [x, y] of s.doors || []) { const d = doorMeshes.get(y * level.w + x); if (d) d.userData.open = true; }
  alarm = s.exit;
  hiddenLadders.forEach((g) => { g.visible = s.exit; });

  for (const ev of s.ev) {
    const e = runners.get('p' + ev.id);
    if (ev.e === 'gold') { burst(ev.x, ev.y, 0xffd23f, 10, 3); beep(880, 0.08, 'square', 0.05, 440); }
    else if (ev.e === 'dig') { burst(ev.x, ev.y - 0.3, 0xb5562b, 12, 2.5); beep(140, 0.15, 'sawtooth', 0.05, -60); }
    else if (ev.e === 'die') {
      burst(ev.x, ev.y, 0xff4040, 24, 5); beep(300, 0.4, 'sawtooth', 0.07, -240);
      const who = s.players.find((p) => p.id === ev.id);
      if (ev.id === myId) flash(ev.cause === 'crushed' ? 'CRUSHED!' : 'CAUGHT!', [s.lives > 0 || who?.alive ? 'respawning...' : 'no lives left: spectating until the level ends'], 2000);
      else if (who) toast(`${who.name} was ${ev.cause === 'crushed' ? 'crushed' : 'caught'}`);
    }
    else if (ev.e === 'exit') { flash('ESCAPE LADDERS OPEN!', ['alarm! guards are faster, climb to the top'], 2800); beep(520, 0.4, 'triangle', 0.08, 520); }
    else if (ev.e === 'complete') {
      const w = runners.get('p' + ev.id);
      const rows = [...s.players].sort((a, b) => b.score - a.score)
        .map((p) => ({ color: /^#[0-9a-f]{3,8}$/i.test(p.color) ? p.color : '#fff', cells: [p.name, `${p.gold} gold`, `${p.deaths} deaths`, String(p.score)] }));
      flash('LEVEL CLEAR', [`${s.players.find((p) => p.id === ev.id)?.name ?? ''} escaped in ${ev.time}s`], 4800, rows);
      beep(660, 0.5, 'triangle', 0.08, 660); if (w) burst(w.x, w.y, 0x7dffb0, 30, 6);
    }
    else if (ev.e === 'key') { burst(ev.x, ev.y, 0x7fd7ff, 14, 3); beep(1040, 0.15, 'triangle', 0.06, 300); }
    else if (ev.e === 'door') { burst(ev.x, ev.y, 0xffd23f, 20, 3); beep(220, 0.3, 'square', 0.06, 220); }
    else if (ev.e === 'tp') {
      burst(ev.x, ev.y, 0xc05cff, 16, 3); burst(ev.x2, ev.y2, 0xc05cff, 16, 3); beep(400, 0.25, 'sine', 0.07, 800);
      const r = runners.get((ev.kind === 'g' ? 'g' : 'p') + ev.id);
      if (r) { r.x = r.tx = ev.x2; r.y = r.ty = ev.y2; }
      if (ev.kind === 'g') toast('A guard used a teleporter!', 1500);
    }
    else if (ev.e === 'gspawn') {
      if (ev.fx !== undefined) burst(ev.fx, ev.fy, 0x8a1a2a, 14, 3);
      burst(ev.x, ev.y, 0xff5050, 10, 2);
      const r = runners.get('g' + ev.id);
      if (r) { r.x = r.tx = ev.x; r.y = r.ty = ev.y; }
    }
    else if (ev.e === 'pause' && ev.id !== myId) toast(`${s.players.find((p) => p.id === ev.id)?.name ?? 'Someone'} paused the game`);
    else if (ev.e === 'nopause' && ev.id === myId) toast('No pauses left this level (3 per player in multiplayer)');
    else if (ev.e === 'go') { beep(880, 0.2, 'square', 0.06); flash('GO!', [], 700); }
    else if (ev.e === 'gameover') beep(200, 0.8, 'sawtooth', 0.08, -150);
    void e;
  }
  showHold(s);
  if (s.status === 'gameover') flash('GAME OVER', ['the team retries this level with fresh lives'], 0);
  else if (s.status === 'playing' && banner.classList.contains('show') && banner.textContent.startsWith('GAME OVER')) banner.classList.remove('show');

  const sig = JSON.stringify([s.players.map((p) => [p.id, p.score, p.alive, p.out]), s.lives, s.gold.length, s.keys]);
  if (sig !== lastHud) {
    lastHud = sig;
    $('players').replaceChildren(...s.players.map((p) => {
      const li = document.createElement('li');
      li.className = `${p.id === myId ? 'me' : ''} ${p.alive ? '' : 'dead'}`.trim();
      if (/^#[0-9a-f]{3,8}$/i.test(p.color)) li.style.borderLeftColor = p.color;
      const nm = document.createElement('span'); nm.textContent = `${p.name}${p.id === myId ? ' (you)' : ''}${p.out ? ' (out)' : ''}`;
      const sc = document.createElement('span'); sc.className = 'score'; sc.textContent = String(p.score);
      li.append(nm, sc);
      return li;
    }));
    $('stats').textContent = `Lives ${s.lives}   Gold left ${s.gold.length}` + (s.keys ? `   Keys ${s.keys}` : '');
  }
}

// ---------------------------------------------------------------- input
const down = new Set();
let sent = { dx: 0, dy: 0 };
const KEYS = {
  ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', ArrowUp: 'U', KeyW: 'U', ArrowDown: 'D', KeyS: 'D',
};
let touchDir = { dx: 0, dy: 0 };
const clamp1 = (v) => Math.max(-1, Math.min(1, v));
function sendInput() {
  const dx = clamp1((down.has('R') ? 1 : 0) - (down.has('L') ? 1 : 0) + touchDir.dx);
  const dy = clamp1((down.has('D') ? 1 : 0) - (down.has('U') ? 1 : 0) + touchDir.dy);
  if (dx !== sent.dx || dy !== sent.dy) {
    sent = { dx, dy };
    net?.send({ type: 'input', dx, dy });
  }
}
const dig = (dir) => net?.send({ type: 'dig', dir });

const pause = () => net?.send({ type: 'pause' });
const toggleCamera = () => {
  followCam = !followCam;
  if (!followCam && level) fitCamera('overview');
  toast(followCam ? 'Follow camera' : 'Overview camera', 1200);
};

// ---- touch screens
let touchMode = isTouchDevice();
const touch = initTouch(document.body, {
  dir: (dx, dy) => { touchDir = { dx, dy }; sendInput(); if ((dx || dy) && lastState?.hold === 'ready') pause(); },
  dig: (dir) => { if (lastState?.hold === 'ready') pause(); else dig(dir); },
  pause: () => pause(),
  camera: toggleCamera,
  mute: () => (muted = !muted),
});
const syncTouch = () => {
  document.body.classList.toggle('touch', touchMode);
  if (touchMode && hud.hidden === false) touch.show(); else touch.hide();
  applyInsets(); camera.updateProjectionMatrix();
  if (level) fitCamera(followCam ? false : 'overview');
};
syncTouch();
// Hybrid devices: the first touch switches to touch controls, the first arrow key switches back.
addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !touchMode) { touchMode = true; syncTouch(); } }, { capture: true });
// Tap the game view to start a waiting level.
canvas.addEventListener('pointerdown', () => { if (lastState?.hold === 'ready') pause(); });
// iOS only plays audio once it has been unlocked inside a user gesture.
const unlockAudio = () => {
  try { actx ||= new AudioContext(); if (actx.state === 'suspended') actx.resume(); } catch { /* no audio */ }
};
addEventListener('pointerdown', unlockAudio, { capture: true });
addEventListener('keydown', unlockAudio, { capture: true });
addEventListener('keydown', (e) => {
  if (lobby.hidden === false || !pairEl.hidden || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
  if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) { pause(); e.preventDefault(); return; }
  // While a level waits to start, any other key (except camera/mute) starts it.
  if (lastState?.hold === 'ready' && !e.repeat && !['KeyC', 'KeyM'].includes(e.code) && !KEYS[e.code]) { pause(); e.preventDefault(); return; }
  // Only a mouse-and-keyboard machine switches the touch controls off. An iPad with a keyboard keeps them.
  if (KEYS[e.code] && touchMode && e.code.startsWith('Arrow') && !matchMedia('(pointer: coarse)').matches) { touchMode = false; syncTouch(); }
  if (KEYS[e.code]) { down.add(KEYS[e.code]); sendInput(); e.preventDefault(); }
  else if (['KeyZ', 'KeyQ', 'Comma'].includes(e.code)) { dig(-1); e.preventDefault(); }
  else if (['KeyX', 'KeyE', 'Period'].includes(e.code)) { dig(1); e.preventDefault(); }
  else if (e.code === 'KeyC' && !e.repeat) toggleCamera();
  else if (e.code === 'KeyM' && !e.repeat) { muted = !muted; }
});
addEventListener('keyup', (e) => { if (KEYS[e.code]) { down.delete(KEYS[e.code]); sendInput(); } });
const letGo = () => { down.clear(); touch.reset(); touchDir = { dx: 0, dy: 0 }; sendInput(); };
addEventListener('blur', letGo);
addEventListener('pagehide', letGo);
// Solo: pause automatically when the tab is hidden. In multiplayer the others keep playing.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) letGo();
  if (document.hidden && net?.mode === 'solo' && lastState && !lastState.hold && lastState.status === 'playing') pause();
});

// ---------------------------------------------------------------- main loop
let prevT = performance.now(), elapsed = 0;
const followPos = new THREE.Vector3();
function frame() {
  const nowT = performance.now(), dt = Math.min((nowT - prevT) / 1000, 0.1);
  prevT = nowT; elapsed += dt;
  const time = elapsed;
  const k = 1 - Math.exp(-16 * dt);

  for (const e of runners.values()) {
    e.x += (e.tx - e.x) * k; e.y += (e.ty - e.y) * k;
    e.group.position.set(e.x, -e.y, 0);
    e.group.visible = e.alive && (!e.inv || Math.floor(time * 10) % 2 === 0);
    animateRunner(e, dt, time);
  }
  for (const m of keyMeshes.values()) { m.rotation.y = time * 3; }
  for (const r of padMeshes) { r.position.y = -0.3 + ((time * 0.8) % 1) * 0.7; r.scale.setScalar(1 - ((time * 0.8) % 1) * 0.3); }
  for (const d of doorMeshes.values()) {
    if (d.userData.open && d.position.z > -2) { d.position.z -= dt * 2; d.scale.y = Math.max(0.01, d.scale.y - dt * 1.2); if (d.scale.y <= 0.02) d.visible = false; }
  }
  if (alarm) { glow.color.setHSL(0, 1, 0.5); glow.intensity = reduceMotion ? 40 : 40 + Math.sin(time * 8) * 30; }
  else { glow.color.set(0xffb040); glow.intensity = 40; }
  for (const m of goldMeshes.values()) { m.rotation.y = time * 2.2; m.position.y += Math.sin(time * 3 + m.position.x) * 0.0015; }
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt; p.v.y -= 9 * dt;
    p.m.position.addScaledVector(p.v, dt);
    p.m.material.opacity = Math.max(0, p.life * 1.5);
    if (p.life <= 0) { scene.remove(p.m); p.m.material.dispose(); particles.splice(i, 1); }
  }

  if (followCam && level) {
    let me = runners.get('p' + myId);
    if (me && !me.alive) {
      // spectate: follow a living teammate while dead
      me = [...runners.entries()].find(([k, e]) => k.startsWith('p') && e.alive)?.[1] || me;
    }
    if (me) {
      // Stay inside the level's edges, but never let the digger drift far from the middle of the free area
      // (otherwise it can end up under the top bar, the pad or the dig buttons).
      const near = (v, c, max) => v + THREE.MathUtils.clamp(c - v, -max, max);
      const fx = near(me.x, THREE.MathUtils.clamp(me.x, 8, level.w - 9), 5), fy = near(me.y, THREE.MathUtils.clamp(me.y, 5, level.h - 6), 2.5);
      followPos.set(fx, -fy + 1, 0);
      const delta = followPos.clone().sub(controls.target).multiplyScalar(1 - Math.exp(-5 * dt));
      controls.target.add(delta); camera.position.add(delta);
      const off = camera.position.clone().sub(controls.target);
      // keep about 18 tiles visible across, however narrow the screen
      const want = Math.max(15, 9 / (Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * camera.aspect));
      off.setLength(off.length() + (want - off.length()) * (1 - Math.exp(-3 * dt)));
      camera.position.copy(controls.target).add(off);
    }
  }
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
resize();
frame();
