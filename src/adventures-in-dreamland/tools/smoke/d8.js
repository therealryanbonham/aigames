// D8 suite: balance and polish (src/deep-polish.twee, four rooms and a hub link in src/treehouse.twee).
// Checks: the manifest, postcards and late replies on the Errand Board (gated, readable, the reply choice), four Treehouse rooms (one click in,
// one click back), the wish choice (three trophies), five help dialogs (Treehouse actions and the Journal Help section), accessibility (focus rule,
// reduced-motion rule, Read Aloud text has no icon glyphs), the difficulty lint (every new answer box has hints and a Cozy size or is Master),
// the cross-act callback audit (every new character is named in at least three passages), the old dragon name, and privacy.
const fs = require('fs');
const path = require('path');
module.exports = {
  name: 'd8',
  async run(t) {
    const { page } = t;
    const V = () => t.vars();
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const here = () => ev(() => SugarCube.State.passage);
    const root = path.join(__dirname, '..', '..');
    const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'deepen-manifest.json'), 'utf8'));
    const polish = fs.readFileSync(path.join(root, 'src', 'deep-polish.twee'), 'utf8');
    const names = [];
    for (const chunk of polish.split(/^:: /m).slice(1)) {
      const head = chunk.slice(0, chunk.indexOf('\n')).replace(/\s*\{.*\}\s*$/, '');
      const tm = head.match(/\s*\[([^\]]*)\]\s*$/);
      const tags = tm ? tm[1].split(/\s+/) : [];
      if (!tags.includes('script') && !tags.includes('stylesheet')) { names.push((tm ? head.slice(0, tm.index) : head).trim()); }
    }
    const T = { treeMet: 1, observatoryOpen: 1 };
    const E = Object.assign({ endingReached: 1 }, T);
    const FRESH = { bits: {}, rel: {}, errands: {}, choices: {}, kind: 0, curious: 0, brave: 0, voyages: {}, moonPost: [], deeds: [], stars: 0, starLog: [], clues: [], mode: 'brave', act: 10, endingReached: 0, action: [], journalTutorial: 0, trollFriend: 0, lampLit: 0, carvelloLetter: 0, wardenLaughed: 0, quillMet: 0 };
    async function reset(extra) {
      await t.set(Object.assign({}, FRESH, T, extra || {}));
      await ev(() => { SugarCube.State.variables.bits = {}; SugarCube.setup.bit.add('flag', 'journalGuide'); });
    }
    async function closeAll() { await t.closeDialog(); await page.waitForTimeout(100); await t.closeDialog(); await page.waitForTimeout(60); }
    const dialogText = () => t.text('#ui-dialog-body');
    async function clickLink(name) {
      await page.click('#passages a[data-passage="' + name.replace(/"/g, '\\"') + '"]');
      await page.waitForFunction(n => SugarCube.State.passage === n, name, { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(60);
      await t.checkErrors('link ' + name);
    }
    const linkCount = n => page.locator('#passages a[data-passage="' + n.replace(/"/g, '\\"') + '"]').count();
    const cardButtons = () => page.locator('#passages .postcard-list .look-btn');

    await ev(() => { sessionStorage.clear(); });
    await page.reload();
    await page.waitForSelector('#passages', { timeout: 15000 });
    await page.waitForTimeout(300);

    // ----- manifest
    const mine = manifest.filter(m => names.includes(m.name));
    t.assert(names.length === 25, 'D8 adds 25 passages (' + names.length + ')');
    t.assert(mine.length === names.length, 'every D8 passage is in the manifest (' + mine.length + ' of ' + names.length + ')');

    // ----- postcards: hidden before the ending, gated after it
    await reset({ endingReached: 0, trollFriend: 1, lampLit: 1 });
    await t.play('Treehouse - Errand Board');
    t.assert((await cardButtons().count()) === 0 && (await t.text('#passages')).indexOf('Postcards') < 0, 'no postcards before the Castle ending');
    await reset(E);
    await t.play('Treehouse - Errand Board');
    t.assert((await cardButtons().count()) === 0, 'after the ending but with no friends made, there are no postcards (and no empty heading)');
    const gates = { journalTutorial: 1, trollFriend: 1, lampLit: 1, carvelloLetter: 1, wardenLaughed: 1, quillMet: 1 };
    await reset(Object.assign({}, E, gates));
    await t.play('Treehouse - Errand Board');
    t.assert((await cardButtons().count()) === 6, 'six postcards show when all six friends were met (' + (await cardButtons().count()) + ')');
    for (let i = 0; i < 6; i++) {
      await cardButtons().nth(i).click(); await page.waitForTimeout(120);
      const txt = await dialogText();
      t.assert(/Dear|Friend|Hi|To the/.test(txt) && txt.split(/\s+/).length <= 90, 'postcard ' + (i + 1) + ' opens and is short (' + txt.split(/\s+/).length + ' words)');
      await t.checkErrors('postcard ' + i);
      await closeAll();
    }
    // errand replies, one at a time by errand key
    const replies = { pimTrail: 'Pim', wobblyWheel: 'Wafer', hideSeek: 'Jelly', tippleSpoon: 'Tipple', hourGone: 'Pendle', hatGone: 'Flip-Flop', crumpetPoem: 'Crumpet', tamsinNote: 'Tamsin' };
    for (const [key, who] of Object.entries(replies)) {
      await reset(Object.assign({}, E, { errands: { [key]: -1 } }));
      await t.play('Treehouse - Errand Board');
      t.assert((await cardButtons().count()) === 1, 'finishing ' + key + ' brings one note from ' + who);
      await cardButtons().first().click(); await page.waitForTimeout(100);
      t.assert((await dialogText()).length > 60, 'the note from ' + who + ' opens');
      await closeAll();
    }
    await reset(Object.assign({}, E, gates, { errands: { pimTrail: -1, wobblyWheel: -1, hideSeek: -1, tippleSpoon: -1, hourGone: -1, hatGone: -1, crumpetPoem: -1, tamsinNote: -1 } }));
    await t.play('Treehouse - Errand Board');
    t.assert((await cardButtons().count()) === 14, 'all fourteen cards show in the full state (' + (await cardButtons().count()) + ')');
    // the reply choice
    for (const [i, letter, trait] of [[0, 'a', 'curious'], [1, 'b', 'kind'], [2, 'c', 'brave']]) {
      await reset(Object.assign({}, E, gates));
      await t.play('Treehouse - Errand Board');
      await page.locator('#passages .choice-btn').nth(i).click(); await page.waitForTimeout(60);
      const v = await V();
      t.assert(v.choices.postcardReply === letter && v[trait] >= 1 && (await here()) === 'Treehouse - Errand Board', 'postcard reply ' + letter + ' is stored, nudges ' + trait + ' and does not navigate');
    }
    // the card text reads state
    await reset(Object.assign({}, E, { carvelloLetter: 1, errands: { marcoNote: -1 } }));
    t.assert((await ev(() => SugarCube.Story.get('Dialog - Postcard Carvello').text)).includes('marcoNote'), 'the Carvello card reads the Marco note errand');

    // ----- rooms
    for (const m of mine.filter(x => x.kind === 'treehouse')) {
      await reset();
      await t.play('Treehouse');
      t.assert((await linkCount(m.name)) === 1, 'the Treehouse links to ' + m.name);
      await clickLink(m.name);
      t.assert((await here()) === m.name, 'arrived at ' + m.name);
      t.assert((await ev(() => SugarCube.setup.hintGiver())) === 'Sorrel', m.name + ' hint giver is Sorrel');
      await clickLink('Treehouse');
      t.assert((await here()) === 'Treehouse', m.name + ' has a way back');
    }
    await reset(); await t.play('Treehouse - Map Room');
    t.assert((await t.text('#passages')).includes('places glow') || (await t.text('#passages')).includes('One place glows'), 'the Map Room counts glowing places');
    await page.click('#passages .look-btn:has-text("big map")'); await page.waitForTimeout(150);
    t.assert((await page.locator('#ui-dialog-body .mapview').count()) === 1, 'the Map Room button opens the map');
    await closeAll();
    await reset({ mode: 'cozy' }); await t.play('Treehouse - Map Room');
    t.assert(!(await t.text('#passages')).includes('pins in all'), 'Cozy Map Room shows no totals');
    await reset({ mode: 'brave' }); await t.play('Treehouse - Map Room');
    t.assert((await t.text('#passages')).includes('pins in all'), 'Brave Map Room shows the total');
    await reset(); await t.play('Treehouse - Lost and Found Box');
    t.assert((await t.text('#passages')).includes('The box is empty'), 'an empty Lost and Found box says so');
    await ev(() => { SugarCube.setup.bit.add('lost', "Tipple's Spoon"); SugarCube.setup.bit.add('lost', "Quill's Bookmark"); });
    await t.play('Treehouse - Lost and Found Box');
    t.assert((await t.text('#passages')).includes("Tipple's Spoon") && (await linkCount('Treehouse - Moon-Post')) === 1, 'found lost things are listed, with a link to the Moon-Post');
    await reset({ mode: 'cozy' }); await ev(() => SugarCube.setup.bit.add('lost', "Tipple's Spoon")); await t.play('Treehouse - Lost and Found Box');
    t.assert(!/\d+ of \d+/.test(await t.text('#passages')), 'Cozy Lost and Found shows no totals');
    await reset(); await t.play('Treehouse - Reading Hammock');
    t.assert((await linkCount('Treehouse - Reader Cover')) === 0, 'the hammock hides the reader below three pages');
    await ev(() => ['The Clockwork Bird', 'The Sleepy Comet', 'Lullaby for a Lamp'].forEach(k => SugarCube.setup.bit.add('page', k)));
    await t.play('Treehouse - Reading Hammock');
    t.assert((await linkCount('Treehouse - Reader Cover')) === 1 && (await t.text('#passages')).includes('Press Speak'), 'the hammock opens the reader at three pages and has a Read Aloud tip');

    // ----- wishes
    for (const [i, key] of ['wishLamp', 'wishBell', 'wishSwing'].entries()) {
      await reset(); await t.play('Treehouse - Starlight Roof');
      await page.locator('#passages .choice-btn').nth(i).click(); await page.waitForTimeout(60);
      t.assert((await ev(k => SugarCube.setup.bit.has('trophy', k), key)) && (await V()).choices.treeWish === 'abc'[i], 'wish ' + 'abc'[i] + ' gives ' + key);
    }
    await ev(() => SugarCube.setup.bit.has('trophy', 'wishLamp'));
    await t.play('Treehouse - Starlight Roof');
    t.assert((await page.locator('#passages .choice-btn').count()) === 0, 'a made wish shows only its result when you return');
    t.assert((await t.text('#passages')).includes('good place to stop'), 'the Starlight Roof names a safe stopping place');

    // ----- help dialogs
    await reset(); await t.play('Treehouse');
    for (const label of ['Where was I?', 'Difficulty notes', 'Read Aloud help', 'Notes for grown-ups', 'Credits']) {
      t.assert((await page.locator('.game-actions button:has-text("' + label + '")').count()) >= 1, 'Treehouse offers the ' + label + ' button');
    }
    await t.clickAction('Credits'); await page.waitForTimeout(100);
    const credits = await dialogText();
    t.assert(credits.includes('Fesliyan') && credits.includes('Font Awesome') && credits.includes('Cinzel') && credits.includes('Twine') && !/https?:/.test(credits), 'Credits name the music, fonts, icons and tools, with no web address');
    await closeAll();
    await t.clickAction('Notes for grown-ups'); await page.waitForTimeout(100);
    const gu = await dialogText();
    t.assert(/no accounts/.test(gu) && /no tracking/.test(gu) && /this device/.test(gu) && /Clear/.test(gu), 'the Grown-Ups Notes cover accounts, tracking, device storage and clearing scores');
    await closeAll();
    await t.clickAction('Difficulty notes'); await page.waitForTimeout(100);
    t.assert(/Cozy/.test(await dialogText()) && /Brave/.test(await dialogText()), 'the Difficulty Notes explain both modes');
    await closeAll();
    await t.clickAction('Read Aloud help'); await page.waitForTimeout(100);
    t.assert(/voice/.test(await dialogText()) && /own device/.test(await dialogText()), 'the Read Aloud Help says voices stay on the device');
    await closeAll();
    await t.clickAction('Where was I?'); await page.waitForTimeout(100);
    t.assert(/You were here/.test(await dialogText()) && /stop at any time/.test(await dialogText()), 'Where Was I names the place and a safe stop');
    await closeAll();
    await ev(() => SugarCube.setup.openJournal()); await page.waitForTimeout(150);
    t.assert((await page.locator('#ui-dialog-body .journal-panel[data-panel="goals"] .help-btn').count()) === 5 && (await page.locator('#ui-dialog-body .journal-tabs').count()) === 0, 'the Journal Goals panel has five Help buttons and no extra tab');
    await page.locator('#ui-dialog-body .help-btn').last().click(); await page.waitForTimeout(150);
    t.assert((await dialogText()).includes('Fesliyan'), 'a Journal Help button opens its dialog');
    await closeAll();

    // ----- accessibility
    const css = await ev(() => Array.from(document.styleSheets).map(s => { try { return Array.from(s.cssRules).map(r => r.cssText).join('\n'); } catch (e) { return ''; } }).join('\n'));
    t.assert(/:focus-visible/.test(css) && /prefers-reduced-motion/.test(css), 'the stylesheet has focus-visible and reduced-motion rules');
    t.assert(/input\[type="text"\]:focus-visible/.test(css), 'text boxes keep a visible keyboard focus outline');
    let glyphs = 0;
    for (const n of ['Treehouse - Map Room', 'Treehouse - Starlight Roof', 'Treehouse - Reading Hammock', 'Treehouse', 'Treehouse - Errand Board', 'Castle - Hall of Deeds', 'Castle', 'Forgotten Hollow - Wisp\'s Bench', 'Moment - Treehouse Perch', 'Treehouse - Garden Balcony']) {
      await reset(E); await t.play(n);
      const text = await ev(() => (typeof getVisibleText === 'function' ? getVisibleText(document.getElementById('passages')) : document.getElementById('passages').innerText));
      if (/[\uE000-\uF8FF]/.test(text) || /fa-/.test(text)) { glyphs++; }
    }
    t.assert(glyphs === 0, 'Read Aloud text for ten new passages holds no icon glyphs (' + glyphs + ' bad)');
    const iconLines = polish.match(/fa-[a-z-]+/g) || [];
    const FREE = ['fa-envelope', 'fa-envelope-open', 'fa-map', 'fa-circle-question', 'fa-fas', 'fa-' + 'solid'];
    t.assert(iconLines.every(i => FREE.includes(i) || /^fa-(envelope|envelope-open|map|circle-question)$/.test(i)), 'new icons are Font Awesome Free names (' + [...new Set(iconLines)].join(', ') + ')');
    const faCss = fs.readFileSync(path.join(root, 'src', 'fonts.css'), 'utf8');
    for (const i of ['envelope', 'envelope-open', 'map', 'circle-question']) { t.assert(faCss.includes('.fa-' + i), 'the self-hosted Font Awesome CSS has fa-' + i); }

    // ----- difficulty lint: every new answer box has hints and a Cozy size, or is a Master box
    let boxes = 0, flagged = [];
    for (const f of fs.readdirSync(path.join(root, 'src')).filter(x => /^deep-.*\.twee$/.test(x))) {
      for (const m of fs.readFileSync(path.join(root, 'src', f), 'utf8').matchAll(/<<answerbox "([^"]+)" `(\{[\s\S]*?\})`>>/g)) {
        boxes++;
        const b = m[2];
        if (!/hints:\s*\[/.test(b) || (!/isCozy\(\)/.test(b) && !/master:\s*true/.test(b))) { flagged.push(f + ':' + m[1]); }
      }
    }
    t.assert(boxes >= 30 && flagged.length === 0, 'every new answer box (' + boxes + ') has hints and a Cozy size or is Master (flagged: ' + flagged.join(', ') + ')');

    // ----- callback audit: every new character is named in at least three passages
    const all = [];
    for (const f of fs.readdirSync(path.join(root, 'src')).filter(x => x.endsWith('.twee'))) {
      for (const chunk of fs.readFileSync(path.join(root, 'src', f), 'utf8').split(/^:: /m).slice(1)) { all.push(chunk); }
    }
    const cast = ['Pearl', 'Fenn', 'Mistress Hush', 'Zip', 'Ambrose', 'Mitten', 'Hoarfrost', 'Cogsby', 'Tuppence', 'Marco', 'Bartholomew', 'Chatterwing', 'Cinderwing', 'Pip', 'Wisp', 'Bellwick',
      'Hollis', 'Tamsin', 'Crumpet', 'Carvello', 'Quill', 'Pendle', 'Tipple', 'Flip-Flop', 'Mako', 'Tavi', 'Thistlebump', 'Marzipan', 'Fudge', 'Pim', 'Wafer', 'Tuft', 'Grimble'];
    const thin = cast.filter(n => all.filter(c => c.includes(n)).length < 3);
    t.assert(thin.length === 0, 'every character is named in at least three passages (thin: ' + thin.join(', ') + ')');
    // the six postcards and eight notes each name a second character from another act
    const crossAct = ['Postcard Marzipan:Pim', 'Postcard Hollis:Tamsin', 'Reply Pim:Tuft', 'Reply Pendle:Tuppence', 'Reply Flip-Flop:Mako', 'Reply Crumpet:Hollis'];
    for (const pair of crossAct) {
      const [pn, other] = pair.split(':');
      const chunk = all.find(c => c.startsWith(pn.startsWith('Postcard') ? 'Dialog - ' + pn : 'Errand - ' + pn));
      t.assert(chunk && chunk.includes(other), pn + ' mentions ' + other + ' (a callback to another place)');
    }

    // ----- the old dragon name and privacy
    const OLD = new RegExp('\\b' + 'Pu' + 'ff' + '\\b');
    const dirs = ['src', 'tools', 'docs', '.kiro/steering'];
    const hits = [];
    const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (!['tweego', 'node_modules', 'fixtures'].includes(e.name)) { walk(p); } }
      else if (/\.(twee|js|md|json|css|sh)$/.test(e.name) && OLD.test(fs.readFileSync(p, 'utf8'))) { hits.push(p); }
    });
    dirs.forEach(d => walk(path.join(root, d)));
    for (const f of ['todo.md', 'AGENTS.md']) { if (OLD.test(fs.readFileSync(path.join(root, f), 'utf8'))) { hits.push(f); } }
    t.assert(hits.length === 0, 'the old dragon name appears nowhere in src, tools, docs, todo.md, AGENTS.md or .kiro/steering (' + hits.join(', ') + ')');
    t.assert(!/https?:\/\/|src=|url\(|<iframe|<video|<audio|<img/.test(polish), 'deep-polish.twee has no web addresses, images, media or embeds');
    t.assert((await ev(() => document.cookie)) === '', 'no cookies');
  }
};
