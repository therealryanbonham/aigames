#!/usr/bin/env node
/*
 * Name checks for the Twee story in src/.
 *   1. Duplicate passage names (case-insensitive). Fails.
 *   2. Banned names: names of protected characters, places and brands. Player-facing text must never use them.
 *      The list lives here, not in the story. Fails on a hit in any passage that is not a script or style passage.
 *   3. The old dragon name, which must not appear anywhere in the story text. Fails.
 *   4. Web addresses (http:// or https://) in new passages (files named deep-*.twee and treehouse.twee). Fails.
 *   5. Passage names that are empty or still say "Double-click this passage to edit it". Fails.
 * Usage: node tools/check-names.js [--src DIR]
 */
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2);
const srcDir = path.resolve(__dirname, '..', args.includes('--src') ? args[args.indexOf('--src') + 1] : 'src');
const BANNED = ['Mickey', 'Minnie Mouse', 'Donald Duck', 'Goofy', 'Simba', 'Mufasa', 'Elsa', 'Olaf', 'Moana', 'Hogwarts', 'Harry Potter', 'Dumbledore',
  'Gandalf', 'Frodo', 'Narnia', 'Aslan', 'Pikachu', 'Pokemon', 'Pok\u00e9mon', 'Mario', 'Luigi', 'Zelda', 'Pinocchio', 'Geppetto', 'Tinker Bell', 'Tinkerbell',
  'Peter Pan', 'Neverland', 'Captain Hook', 'Smaug', 'Toothless', 'Shrek', 'Elmo', 'SpongeBob', 'Winnie', 'Pooh', 'Piglet', 'Tigger', 'Eeyore',
  'Mordor', 'Hobbit', 'Gruffalo', 'Totoro', 'Hello Kitty', 'Minecraft', 'Fortnite', 'Roblox', 'Dora the', 'Bluey', 'Paddington', 'Hogsmeade', 'Jedi', 'Skywalker',
  'Wall-E', 'Nemo', 'Buzz Lightyear', 'Cinderella', 'Rapunzel', 'Willy Wonka', 'Oompa', 'Grinch', 'Cat in the Hat'];
const OLD_DRAGON = new RegExp('\\b' + 'Pu' + 'ff' + '\\b'); // case-sensitive: the dragon is Sorrel everywhere
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : (e.name.endsWith('.twee') ? [path.join(d, e.name)] : []));
const passages = [];
for (const f of walk(srcDir)) {
  for (const chunk of fs.readFileSync(f, 'utf8').split(/^:: /m).slice(1)) {
    const nl = chunk.indexOf('\n');
    let head = nl < 0 ? chunk : chunk.slice(0, nl);
    const body = nl < 0 ? '' : chunk.slice(nl + 1);
    head = head.replace(/\s*\{.*\}\s*$/, '');
    const tm = head.match(/\s*\[([^\]]*)\]\s*$/);
    const tags = tm ? tm[1].split(/\s+/).filter(Boolean) : [];
    const name = (tm ? head.slice(0, tm.index) : head).trim().replace(/\\:/g, ':');
    passages.push({ name, tags, body, file: path.basename(f) });
  }
}
const problems = [];
const seen = new Map();
for (const p of passages) {
  const k = p.name.toLowerCase();
  if (seen.has(k)) problems.push(`duplicate passage name: "${p.name}" (${seen.get(k)} and ${p.file})`); else seen.set(k, p.file);
  if (!p.name.trim()) problems.push(`empty passage name in ${p.file}`);
  if (/Double-click this passage to edit it/.test(p.body)) problems.push(`placeholder text in "${p.name}"`);
  const isCode = p.tags.some(t => ['script', 'stylesheet'].includes(t));
  if (!isCode) {
    for (const b of BANNED) {
      const re = new RegExp('(^|[^A-Za-z])' + b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^A-Za-z]|$)', 'i');
      if (re.test(p.name) || re.test(p.body)) problems.push(`banned name "${b}" in "${p.name}"`);
    }
    if (OLD_DRAGON.test(p.name) || OLD_DRAGON.test(p.body)) problems.push(`old dragon name in "${p.name}"`);
  }
  if (/^(deep-|treehouse)/.test(p.file) && /https?:\/\//i.test(p.body)) problems.push(`web address in new passage "${p.name}"`);
}
console.log(`Passages scanned: ${passages.length}.`);
if (problems.length) { console.log('Problems:'); problems.forEach(x => console.log('  ' + x)); process.exit(1); }
console.log('OK: no duplicates, no banned names, no old dragon name, no web addresses in new passages.');
