#!/usr/bin/env node
// Flesch-Kincaid grade per passage. Usage: node tools/readability.js [--top N] [name...]
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.twee'));
const passages = [];
for (const f of files) {
  const parts = fs.readFileSync(path.join(dir, f), 'utf8').split(/^:: /m).slice(1);
  for (const p of parts) {
    const nl = p.indexOf('\n');
    const head = p.slice(0, nl);
    const name = head.replace(/\s*(\[[^\]]*\])?\s*(\{.*\})?\s*$/, '').trim();
    const tags = (head.match(/\[([^\]]*)\]/) || [, ''])[1];
    passages.push({ name, tags, body: p.slice(nl + 1), isNew: /^(deep-|treehouse)/.test(f) });
  }
}
function syl(w) {
  w = w.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  if (w.length <= 3) return 1;
  w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const m = w.match(/[aeiouy]{1,2}/g);
  return m ? m.length : 1;
}
function plain(t) {
  return t.replace(/<<[^>]*>>/g, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/\[\[([^\]]*?)(?:->|\|)[^\]]*\]\]/g, '$1').replace(/\[\[([^\]]*)\]\]/g, '$1')
    .replace(/[\/*_"“”]{1,2}/g, '').replace(/\s+/g, ' ').trim();
}
function grade(t) {
  const s = plain(t);
  const sentences = s.split(/[.!?]+(?:\s|$)/).filter(x => x.trim().split(/\s+/).filter(Boolean).length > 0);
  const words = s.split(/\s+/).filter(w => /[a-z]/i.test(w));
  if (!sentences.length || words.length < 20) return null;
  const sy = words.reduce((a, w) => a + syl(w), 0);
  return { grade: 0.39 * words.length / sentences.length + 11.8 * sy / words.length - 15.59, words: words.length, avg: words.length / sentences.length };
}
const args = process.argv.slice(2);
const topIdx = args.indexOf('--top');
const top = topIdx >= 0 ? +args[topIdx + 1] : 15;
const rows = passages.filter(p => !/script|stylesheet|widget/.test(p.tags) && !/^Story/.test(p.name))
  .map(p => ({ name: p.name, isNew: p.isNew, ...(grade(p.body) || {}) })).filter(r => r.grade != null);
rows.sort((a, b) => b.grade - a.grade);
for (const r of rows.slice(0, top)) console.log(r.grade.toFixed(1).padStart(5), String(r.words).padStart(4) + 'w', r.avg.toFixed(1).padStart(5) + ' avg', r.name);
const fresh = rows.filter(r => r.isNew);
console.log('\nWorst new passages (files deep-*.twee and treehouse.twee), grade and words:');
for (const r of fresh.slice(0, 5)) console.log(r.grade.toFixed(1).padStart(5), String(r.words).padStart(4) + 'w', r.name);
if (fresh.length) console.log(`new passages scored: ${fresh.length}, words: ${fresh.reduce((a, r) => a + r.words, 0)}, average grade ${(fresh.reduce((a, r) => a + r.grade, 0) / fresh.length).toFixed(1)}`);
const all = rows.reduce((a, r) => a + r.words, 0);
console.log(`passages scored: ${rows.length}, words: ${all}`);
