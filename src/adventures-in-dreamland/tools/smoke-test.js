#!/usr/bin/env node
/*
 * Headless smoke test for the compiled story (SugarCube 2.37).
 *
 *   tools/tweego/tweego -f sugarcube-2 -o /tmp/test.html src
 *   node tools/smoke-test.js [/tmp/test.html] [--only suiteName] [--list]
 *
 * Fails (exit 1) on any uncaught JavaScript error, console error (except failed media/network loads),
 * SugarCube error message in the page, or failed assertion.
 *
 * Suites live in tools/smoke/*.js, sorted by file name (natural order, so m10 runs after m9). Each exports { name, run(ctx) }.
 * Later milestones extend the test by adding a suite file (for example tools/smoke/m1.js).
 * The context offers: page, play(name), vars(), set(obj), assert(cond, msg), checkErrors(label),
 * openDialog helpers, type(boxId, text), passages (names and tags from the compiled HTML).
 */
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

function loadPlaywright() {
  const tried = [];
  const candidates = ['playwright', 'playwright-core'];
  for (const c of candidates) { try { return require(c); } catch (e) { tried.push(c); } }
  let globalRoot = '';
  try { globalRoot = cp.execSync('npm root -g', { encoding: 'utf8' }).trim(); } catch (e) { /* ignore */ }
  const extra = [
    path.join(globalRoot, 'playwright'),
    path.join(globalRoot, '@playwright', 'cli', 'node_modules', 'playwright'),
    path.join(globalRoot, '@playwright', 'cli', 'node_modules', 'playwright-core')
  ];
  for (const p of extra) { try { return require(p); } catch (e) { tried.push(p); } }
  console.error('Could not load Playwright. Tried: ' + tried.join(', '));
  process.exit(2);
}

const args = process.argv.slice(2);
const file = path.resolve(args.find(a => !a.startsWith('--') && a !== args[args.indexOf('--only') + 1]) || '/tmp/test.html');
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;

const suiteDir = path.join(__dirname, 'smoke');
// The original m* suites run first (natural order, so m10 runs after m9). Deepening suites (d0, d1, ...) run after them.
const suiteRank = f => (/^m\d/.test(f) ? 0 : 1);
const suites = fs.readdirSync(suiteDir).filter(f => f.endsWith('.js')).sort((a, b) => suiteRank(a) - suiteRank(b) || a.localeCompare(b, undefined, { numeric: true })).map(f => require(path.join(suiteDir, f)));
if (args.includes('--list')) { suites.forEach(s => console.log(s.name)); process.exit(0); }
if (!fs.existsSync(file)) { console.error('Compiled story not found: ' + file); process.exit(2); }

function readPassages(html) {
  const out = [];
  for (const m of html.matchAll(/<tw-passagedata\s+([^>]*)>/g)) {
    const attr = n => { const r = m[1].match(new RegExp('\\b' + n + '="([^"]*)"')); return r ? r[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'") : ''; };
    out.push({ name: attr('name'), tags: attr('tags').split(/\s+/).filter(Boolean) });
  }
  return out;
}

(async () => {
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  const problems = [];
  const IGNORE_CONSOLE = /Failed to load resource|net::ERR|ERR_FILE_NOT_FOUND|ERR_BLOCKED|Autoplay|NotSupportedError|play\(\) request|media resource|AudioContext/i;
  page.on('pageerror', e => { if (!/failed to load any of the sources/i.test(e.message)) problems.push('JS error: ' + e.message); });
  page.on('console', m => { if (m.type() === 'error' && !IGNORE_CONSOLE.test(m.text())) problems.push('Console error: ' + m.text()); });
  page.on('dialog', d => d.dismiss().catch(() => {}));
  // Privacy: the game may only load its own files. Any request to another origin fails the run.
  page.on('request', r => { const u = r.url(); if (/^(https?|wss?|ftp):/i.test(u)) problems.push('Network request outside the game: ' + u); });

  let failures = 0, passed = 0;
  const ctx = {
    page,
    passages: readPassages(fs.readFileSync(file, 'utf8')),
    assert(cond, msg) { if (cond) { passed++; } else { failures++; console.log('  FAIL: ' + msg); } },
    async play(name) {
      await page.evaluate(n => SugarCube.Engine.play(n), name);
      await page.waitForFunction(n => SugarCube.State.passage === n, name, { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(40);
      await ctx.checkErrors('passage "' + name + '"');
    },
    vars: () => page.evaluate(() => JSON.parse(JSON.stringify(Object.assign({}, SugarCube.State.variables, { inventory: Array.from((SugarCube.State.variables.inventory || new Map()).keys()) })))),
    set: obj => page.evaluate(o => { Object.assign(SugarCube.State.variables, o); }, obj),
    addItem: key => page.evaluate(k => { SugarCube.State.variables.inventory.set(k, k); }, key),
    async checkErrors(label) {
      const found = await page.evaluate(() => Array.from(document.querySelectorAll('.error-view, .error')).map(e => e.textContent.trim().slice(0, 200)));
      for (const f of found) { problems.push('SugarCube error on ' + label + ': ' + f); }
    },
    async type(boxId, text) {
      await page.fill('#ab-in-' + boxId, text);
      await page.click('.answerbox[data-box="' + boxId + '"] .ab-submit');
      await page.waitForTimeout(40);
    },
    // Render a passage's text into a detached-looking div (no navigation). Returns { errs, words }.
    render: (name, temps) => page.evaluate(([n, tmp]) => {
      const S = SugarCube;
      if (tmp) { Object.keys(tmp).forEach(k => { S.State.temporary[k] = tmp[k]; }); }
      const d = document.createElement('div'); d.id = 'render-check'; document.body.appendChild(d);
      let errs = [];
      try { new S.Wikifier(d, S.Story.get(n).processText()); } catch (e) { errs.push('JS: ' + e.message); }
      errs = errs.concat(Array.from(d.querySelectorAll('.error-view, .error')).map(e => e.textContent.trim().slice(0, 200)));
      const words = (d.innerText || '').split(/\s+/).filter(Boolean).length;
      d.remove();
      return { errs, words };
    }, [name, temps || null]),
    text: sel => page.evaluate(s => Array.from(document.querySelectorAll(s)).map(e => e.innerText).join('\n'), sel),
    async closeDialog() { await page.evaluate(() => SugarCube.Dialog.close()); await page.waitForTimeout(80); },
    async clickAction(label) {
      await page.click('.game-actions button:has-text("' + label + '")');
      await page.waitForTimeout(80);
    }
  };

  await page.goto('file://' + file);
  await page.waitForSelector('#passages', { timeout: 15000 });
  await page.waitForTimeout(300);

  for (const s of suites) {
    if (only && s.name !== only) continue;
    const before = problems.length, fbefore = failures;
    console.log('Suite: ' + s.name);
    try { await s.run(ctx); } catch (e) { failures++; console.log('  FAIL: suite threw: ' + e.stack.split('\n').slice(0,6).join(' | ')); }
    await ctx.checkErrors('end of suite ' + s.name);
    const newProblems = problems.slice(before);
    newProblems.forEach(p => console.log('  PROBLEM: ' + p));
    console.log('  ' + (newProblems.length || failures > fbefore ? 'FAILED' : 'ok'));
  }
  await browser.close();
  const bad = failures + problems.length;
  console.log(`\n${passed} checks passed, ${failures} failed, ${problems.length} page problems.`);
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
