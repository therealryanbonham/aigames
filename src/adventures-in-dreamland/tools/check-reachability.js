#!/usr/bin/env node
/*
 * Reachability check for the Twee story in src/.
 * Starts at the start passage (default "Title Screen") plus the special passages SugarCube runs by itself,
 * and follows every way a passage can lead to another one:
 *   - [[links]] (all forms, also inside strings such as $north "[[Text->Passage]]")
 *   - Engine.play('Passage'), <<goto "Passage">>, <<include "Passage">>, <<display>>, <<popup>>
 *   - <<dialog>> bodies (the passages they <<include>>) and action objects {dialog: "...", goto: "..."}
 *   - data-passage="..." attributes
 *   - any quoted string that exactly equals a passage name (covers $north/$south/$east/$west and similar)
 * Reports passages that cannot be reached from Title Screen, and links to passages that do not exist.
 * Exit code 1 when either list is non-empty (after the allow list).
 *
 * Also follows D0 registry calls: setup.addNearby("A","B"), setup.addAction("A",{dialog:"B"}), <<look "text" "Name">>, <<companion "key">>.
 *
 * Usage: node tools/check-reachability.js [--src DIR] [--start NAME] [--allow FILE] [--json] [--verbose]
 * Allow list: tools/reachability-allow.txt, one passage name per line, "#" starts a comment.
 */
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def; };
const root = path.join(__dirname, '..');
const srcDir = path.resolve(root, opt('--src', 'src'));
const start = opt('--start', 'Title Screen');
const allowFile = path.resolve(root, opt('--allow', 'tools/reachability-allow.txt'));
const asJson = args.includes('--json');
const verbose = args.includes('--verbose');

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : (e.name.endsWith('.twee') || e.name.endsWith('.tw') ? [path.join(dir, e.name)] : []));
}

function parse() {
  const passages = new Map();
  for (const file of walk(srcDir)) {
    const text = fs.readFileSync(file, 'utf8');
    const chunks = text.split(/^:: /m).slice(1);
    for (const chunk of chunks) {
      const nl = chunk.indexOf('\n');
      let header = nl < 0 ? chunk : chunk.slice(0, nl);
      const body = nl < 0 ? '' : chunk.slice(nl + 1);
      header = header.replace(/\s*\{.*\}\s*$/, '');
      const tagMatch = header.match(/\s*\[([^\]]*)\]\s*$/);
      const tags = tagMatch ? tagMatch[1].split(/\s+/).filter(Boolean) : [];
      const name = (tagMatch ? header.slice(0, tagMatch.index) : header).trim().replace(/\\:/g, ':');
      passages.set(name, { name, tags, body, file: path.relative(root, file) });
    }
  }
  return passages;
}

const passages = parse();
const SPECIAL = new Set(['StoryInit', 'StoryMenu', 'StoryCaption', 'StoryBanner', 'StoryAuthor', 'StorySubtitle', 'StoryTitle', 'StoryData',
  'PassageReady', 'PassageDone', 'PassageHeader', 'PassageFooter', 'StoryShare', 'StoryInterface']);
const isSystem = p => SPECIAL.has(p.name) || p.tags.some(t => ['script', 'stylesheet', 'widget', 'init', 'Twine.image'].includes(t));

// Edges out of one passage. "refs" are explicit references (checked for existence), "literals" are
// quoted strings that happen to equal a passage name.
function edges(p) {
  const refs = new Set(), literals = new Set();
  const body = p.body;
  // [[links]]
  for (const m of body.matchAll(/\[\[([^\]]+?)\]\]/g)) {
    let t = m[1];
    const setter = t.indexOf('][');
    if (setter >= 0) t = t.slice(0, setter);
    let target = t;
    if (t.includes('->')) target = t.slice(t.lastIndexOf('->') + 2);
    else if (t.includes('<-')) target = t.slice(0, t.indexOf('<-'));
    else if (t.includes('|')) target = t.slice(t.indexOf('|') + 1);
    target = target.trim();
    if (!/^\$|^_|\(|\)/.test(target)) refs.add(target);
  }
  // macros and API calls with a literal name
  const call = /(?:Engine\.(?:play|goto)|Story\.get|Story\.has|<<(?:goto|include|display|popup))\s*\(?\s*(?:\[\[)?\s*(["'`])([^"'`]+?)\1/g;
  for (const m of body.matchAll(call)) refs.add(m[2].replace(/->.*$/, '').trim());
  // bare words: <<include Navigation>>, <<goto Foo>>
  for (const m of body.matchAll(/<<(?:include|display|goto)\s+([A-Za-z][\w -]*?)\s*>>/g)) refs.add(m[1].trim());
  for (const m of body.matchAll(/data-passage\s*=\s*(["'])([^"'$_]+)\1/g)) refs.add(m[2]);
  // D0 registries: <<look "text" "Name">> opens Name; <<companion "k">> opens "Moment - k" (skipped while that passage is not written yet)
  for (const m of body.matchAll(/<<look\s+(["'])(?:(?!\1).)*\1\s+(["'])((?:(?!\2).)+)\2/g)) refs.add(m[3].trim());
  for (const m of body.matchAll(/<<companion\s+(["'])((?:(?!\1).)+)\1/g)) { const n = 'Moment - ' + m[2]; if (passages.has(n)) refs.add(n); }
  for (const m of body.matchAll(/<<opt\b/g)) { /* choice options hold no links of their own */ }
  // quoted strings equal to a passage name (looked up by name, so stray apostrophes in prose cannot confuse it)
  for (const name of passages.keys()) {
    if (name === p.name) continue;
    for (const q of ['"', "'", '`']) {
      if (body.includes(q + name + q)) { literals.add(name); break; }
    }
  }
  return { refs, literals };
}

// Registry calls add an edge from the named passage: setup.addNearby("A", "B", ...) and setup.addAction("A", {text: "..", dialog: "B"})
const registryEdges = [];
for (const p of passages.values()) {
  for (const m of p.body.matchAll(/setup\.addNearby\(\s*(["'])((?:(?!\1).)+)\1\s*,\s*(["'])((?:(?!\3).)+)\3/g)) registryEdges.push({ from: p.name, a: m[2], b: m[4] });
  for (const m of p.body.matchAll(/setup\.addAction\(\s*(["'])((?:(?!\1).)+)\1\s*,\s*\{[^}]*?dialog\s*:\s*(["'])((?:(?!\3).)+)\3/g)) registryEdges.push({ from: p.name, a: m[2], b: m[4] });
}
const graph = new Map();
const missing = [];
for (const p of passages.values()) {
  const e = edges(p);
  const out = new Set();
  for (const r of e.refs) {
    if (passages.has(r)) out.add(r);
    else if (!isSystem(p) || /^(Story|Passage)/.test(r)) missing.push({ from: p.name, to: r });
  }
  for (const l of e.literals) out.add(l);
  graph.set(p.name, out);
}
for (const r of registryEdges) {
  if (!passages.has(r.a)) missing.push({ from: r.from, to: r.a });
  else if (!passages.has(r.b)) missing.push({ from: r.from, to: r.b });
  else { graph.get(r.a).add(r.b); graph.get(r.from).add(r.b); }
}

const roots = [start, ...[...passages.values()].filter(isSystem).map(p => p.name)];
if (!passages.has(start)) { console.error(`Start passage "${start}" not found in ${srcDir}`); process.exit(2); }
const seen = new Set();
const queue = [start];
// System passages run automatically, so what they reference is reachable too, but they are not
// counted as a way to reach story passages from Title Screen unless something references them.
for (const r of roots) { if (r !== start && passages.has(r)) queue.push(r); }
while (queue.length) {
  const n = queue.pop();
  if (seen.has(n) || !passages.has(n)) continue;
  seen.add(n);
  for (const t of graph.get(n) || []) if (!seen.has(t)) queue.push(t);
}

const allow = new Set(fs.existsSync(allowFile)
  ? fs.readFileSync(allowFile, 'utf8').split('\n').map(l => l.replace(/#.*/, '').trim()).filter(Boolean) : []);
const unreachable = [...passages.values()].filter(p => !seen.has(p.name) && !isSystem(p) && !allow.has(p.name)).map(p => p.name).sort();
const allowed = [...passages.values()].filter(p => !seen.has(p.name) && !isSystem(p) && allow.has(p.name)).map(p => p.name).sort();
const staleAllow = [...allow].filter(n => !passages.has(n) || seen.has(n));
const uniqMissing = [...new Map(missing.map(m => [m.from + '>' + m.to, m])).values()];

if (asJson) {
  console.log(JSON.stringify({ total: passages.size, reached: seen.size, unreachable, allowed, missing: uniqMissing, staleAllow }, null, 2));
} else {
  console.log(`Passages: ${passages.size}. Reached from "${start}": ${[...seen].filter(n => !isSystem(passages.get(n))).length} story passages.`);
  if (verbose && allowed.length) console.log(`Allowed unreachable (${allowed.length}): ${allowed.join('; ')}`);
  if (staleAllow.length) console.log(`Note: allow list entries that are missing or now reachable: ${staleAllow.join('; ')}`);
  if (uniqMissing.length) { console.log(`\nLinks to passages that do not exist (${uniqMissing.length}):`); for (const m of uniqMissing) console.log(`  ${m.from} -> ${m.to}`); }
  if (unreachable.length) { console.log(`\nUnreachable passages (${unreachable.length}):`); for (const n of unreachable) console.log(`  ${n}  (${passages.get(n).file})`); }
  if (!unreachable.length && !uniqMissing.length) console.log('OK: no unreachable passages and no missing targets.');
}
process.exit(unreachable.length || uniqMissing.length ? 1 : 0);
