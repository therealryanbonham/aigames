#!/usr/bin/env node
/*
 * Accessibility audit with axe-core (developer tool only, never shipped with the game).
 *
 *   tools/tweego/tweego -f sugarcube-2 -o build/index.html src     (or ./serve.sh, which also links fonts/ and media/)
 *   npm install --no-save axe-core                                   (once; or set AXE_PATH to axe.min.js)
 *   node tools/a11y-check.js [build/index.html]
 *
 * Opens a sample of passages and the Journal, Map and Text and Colors dialogs in all three color themes,
 * plus a phone-sized screen with Extra big text, and reports WCAG 2.2 A/AA problems. Exit 1 if any are found.
 * The page must sit next to fonts/ and media/ (build/ does after ./serve.sh).
 */
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const http = require('http');

function req(names) { for (const n of names) { try { return require(n); } catch (e) { /* next */ } } return null; }
let globalRoot = ''; try { globalRoot = cp.execSync('npm root -g', { encoding: 'utf8' }).trim(); } catch (e) { /* ignore */ }
const pw = req(['playwright', 'playwright-core', path.join(globalRoot, 'playwright'), path.join(globalRoot, '@playwright', 'cli', 'node_modules', 'playwright'), path.join(globalRoot, '@playwright', 'cli', 'node_modules', 'playwright-core')]);
if (!pw) { console.error('Playwright not found.'); process.exit(2); }
let axePath = process.env.AXE_PATH;
if (!axePath) { try { axePath = require.resolve('axe-core/axe.min.js'); } catch (e) { /* none */ } }
if (!axePath || !fs.existsSync(axePath)) { console.error('axe-core not found. Run: npm install --no-save axe-core  (or set AXE_PATH)'); process.exit(2); }

const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'build', 'index.html'));
const dir = path.dirname(file);
const types = { '.html': 'text/html', '.woff2': 'font/woff2', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.css': 'text/css', '.js': 'text/javascript' };
const server = http.createServer((q, s) => {
  const p = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || path.basename(file));
  fs.readFile(p, (err, data) => { if (err) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); s.end(data); });
});

const PASSAGES = ['Character Selection', 'Lollipop Forest - Cave Entrance', 'Mountain Peak', 'Shimmer Path', 'Whale Belly - North', 'Sugarplum Market',
  'Dreamway Observatory', 'Treehouse', 'Frozen Lake', 'Lamp Street', 'Castle - Throne Room', 'Riddle'];
const THEMES = ['Storybook Day (light)', 'Starry Night (dark)', 'Super Clear (high contrast)'];
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];

server.listen(0, async () => {
  const base = 'http://localhost:' + server.address().port + '/' + path.basename(file);
  const browser = await pw.chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const outside = []; page.on('request', r => { if (!r.url().startsWith('http://localhost:')) { outside.push(r.url()); } });
  await page.goto(base); await page.waitForFunction(() => window.SugarCube && SugarCube.Engine);
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await page.reload(); await page.waitForFunction(() => window.SugarCube && SugarCube.Engine);
  await page.addScriptTag({ path: axePath });
  const audit = sel => page.evaluate(async ([s, tags]) => (await axe.run(s || document, { runOnly: { type: 'tag', values: tags } })).violations
    .map(v => v.id + ' (' + v.nodes.length + '): ' + v.nodes.slice(0, 2).map(n => n.target.join(' ') + ' ' + ((n.any[0] || {}).message || '')).join(' | ')), [sel, TAGS]);
  const set = o => page.evaluate(o => { Object.assign(SugarCube.settings, o); SugarCube.Setting.save(); SugarCube.setup.applyTheme(); }, o);
  const problems = [];
  await page.waitForTimeout(600);
  (await audit()).forEach(v => problems.push('Title Screen: ' + v));
  await page.evaluate(() => SugarCube.Engine.play('Character Selection')); await page.waitForTimeout(500);
  for (const theme of THEMES) {
    await set({ theme });
    for (const p of PASSAGES) {
      await page.evaluate(n => { const v = SugarCube.State.variables; v.act = v.act || 4; v.observatoryOpen = 1; SugarCube.Engine.play(n); }, p);
      await page.waitForTimeout(1100);
      (await audit()).forEach(v => problems.push(theme + ' / ' + p + ': ' + v));
    }
    for (const [name, fn] of [['Journal', () => SugarCube.setup.openJournal()], ['Map', () => SugarCube.setup.openMap()], ['Text and Colors', () => SugarCube.UI.settings()]]) {
      await page.evaluate(fn); await page.waitForTimeout(300);
      (await audit('#ui-dialog')).forEach(v => problems.push(theme + ' / ' + name + ' dialog: ' + v));
      await page.evaluate(() => SugarCube.Dialog.close()); await page.waitForTimeout(150);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await set({ theme: THEMES[0], textSize: 'Extra big', spacing: 'Roomy' });
  await page.evaluate(() => SugarCube.Engine.play('Frozen Lake')); await page.waitForTimeout(1100);
  (await audit()).forEach(v => problems.push('Phone, Extra big: ' + v));
  if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2)) { problems.push('Phone, Extra big: the page scrolls sideways'); }
  outside.forEach(u => problems.push('Outside request: ' + u));
  await browser.close(); server.close();
  if (problems.length) { console.log(problems.join('\n')); console.log('\n' + problems.length + ' accessibility problems.'); process.exit(1); }
  console.log('OK: no WCAG 2.2 A/AA problems found by axe-core in ' + (PASSAGES.length * THEMES.length + 1 + 9 + 1) + ' screens, and no outside requests.');
});
