// D0 suite: the deepening plumbing (src/deep-core.twee, src/treehouse.twee).
// Checks: registry and compact flags, traits, the choice macro, collections and the Journal tabs, companion moments,
// voyages, errands and Moon-Post, nearby links and extra actions, the arcade and High Scores (device only),
// the Treehouse rooms (render in an empty and a full state, one click in and one click back), the manifest,
// the v2.0 compatibility fixture, save size, Cozy trackers, privacy (no cookies, own storage keys only).
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..');

module.exports = {
  name: 'd0',
  async run(t) {
    const { page } = t;
    const V = () => t.vars();
    const here = () => page.evaluate(() => SugarCube.State.passage);
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const FRESH = {
      bits: {}, rel: {}, errands: {}, choices: {}, kind: 0, curious: 0, brave: 0, voyages: {}, moonPost: [], treeMet: 0,
      deeds: [], stars: 0, starLog: [], clues: [], seedLog: [], dreamSeeds: 0, lanterns: [], mode: 'brave', observatoryOpen: 0,
      sorrelFriendship: 0, sorrelSleeping: 1, sorrelGuardingBoat: 0, sorrelSearching: 0, sorrelDrained: 0, endingReached: 0
    };
    const WITH_SORREL = { sorrelFriendship: 1, sorrelSleeping: 0, sorrelGuardingBoat: 0, sorrelSearching: 0, sorrelDrained: 0 };
    async function reset(extra) { await t.set(Object.assign({}, FRESH, extra || {})); }
    async function wiki(text) {
      await ev(txt => {
        let d = document.getElementById('d0-test'); if (d) { d.remove(); }
        d = document.createElement('div'); d.id = 'd0-test'; d.style.cssText = 'position:fixed;top:0;left:0;z-index:999999;background:#fff;color:#000;max-width:40em'; document.body.appendChild(d);
        new SugarCube.Wikifier(d, txt);
      }, text);
      await page.waitForTimeout(40);
      await t.checkErrors('wikified text');
    }
    const dialogText = () => t.text('#ui-dialog-body');
    async function closeAll() { await t.closeDialog(); await page.waitForTimeout(100); await t.closeDialog(); }
    async function click(sel) { await page.click(sel); await page.waitForTimeout(80); await t.checkErrors('click ' + sel); }
    async function goLink(name) {
      await page.click('#passages a[data-passage="' + name.replace(/"/g, '\\"') + '"]');
      await page.waitForFunction(n => SugarCube.State.passage === n, name, { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(60);
      await t.checkErrors('passage "' + name + '"');
      t.assert((await here()) === name, 'moved to ' + name + ' (now at ' + (await here()) + ')');
    }
    async function enterTreehouse() {
      await page.click('#passages a[data-passage="Treehouse"]');
      await page.waitForFunction(() => /^Treehouse/.test(SugarCube.State.passage), null, { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(150);
      await t.checkErrors('entering the Treehouse');
    }
    const openJournal = async () => { await ev(() => SugarCube.setup.openJournal()); await page.waitForTimeout(60); };

    // ----- fresh game
    await ev(() => { sessionStorage.clear(); });
    await page.reload();
    await page.waitForSelector('#passages', { timeout: 15000 });
    await page.waitForTimeout(300);
    await t.play('Lollipop Forest - Cave Entrance');
    const init = await V();
    t.assert(init.bits && typeof init.bits === 'object' && init.treeMet === 0 && init.kind === 0 && Array.isArray(init.moonPost), 'StoryInit sets the D0 variables');

    // ----- registry and compact flags
    const reg = await ev(() => { const r = SugarCube.setup.reg; const o = {}; Object.keys(r).forEach(k => { o[k] = { n: r[k].length, uniq: new Set(r[k]).size === r[k].length }; }); return o; });
    const want = { frag: 30, mom: 40, shell: 12, draw: 8, lost: 10, page: 9, chart: 6, recipe: 7 };
    Object.keys(want).forEach(k => t.assert(reg[k].n === want[k], 'registry ' + k + ' has ' + want[k] + ' keys (' + reg[k].n + ')'));
    Object.keys(reg).forEach(k => t.assert(reg[k].uniq, 'registry ' + k + ' has no duplicate keys'));
    t.assert(await ev(() => SugarCube.setup.reg.trophy.every(k => SugarCube.setup.trophyInfo[k] && SugarCube.setup.trophyInfo[k].name)), 'every trophy has a name and a line');
    t.assert(await ev(() => SugarCube.setup.reg.warm.join() === Object.keys(SugarCube.setup.npcs).join()), 'warm keys follow the friend list');
    await reset();
    const bitsRun = await ev(() => {
      const b = SugarCube.setup.bit, r = SugarCube.setup.reg, out = { adds: 0, dup: 0, bad: 0, counts: {} };
      Object.keys(r).forEach(s => r[s].forEach(k => { if (b.add(s, k)) { out.adds++; } if (b.add(s, k)) { out.dup++; } }));
      Object.keys(r).forEach(s => { out.counts[s] = [b.count(s), r[s].length, b.keys(s).length]; });
      out.unknown = b.add('frag', 'No Such Key') || b.has('frag', 'No Such Key');
      out.size = JSON.stringify(SugarCube.State.variables.bits).length;
      out.max = Math.max.apply(null, Object.values(SugarCube.State.variables.bits).flat());
      return out;
    });
    t.assert(bitsRun.dup === 0 && bitsRun.unknown === false, 'bit sets add once and refuse unknown keys');
    t.assert(Object.values(bitsRun.counts).every(c => c[0] === c[1] && c[2] === c[1]), 'every set fills completely and reports its count and keys');
    t.assert(bitsRun.max <= 2147483647 && bitsRun.max > 0, 'bit words stay inside 31 bits (' + bitsRun.max + ')');
    t.assert(bitsRun.size <= 300, 'all sets full fit in 300 bytes of JSON (' + bitsRun.size + ')');
    await t.play('Yellow Lollipop Forest');
    const sortedBits = o => JSON.stringify(Object.keys(o || {}).sort().map(k => [k, o[k]]));
    const bitsBefore = sortedBits((await V()).bits);
    const ser = await ev(() => SugarCube.Save.serialize());
    await t.set({ bits: {} });
    await ev(s => SugarCube.Save.deserialize(s), ser);
    await page.waitForTimeout(400);
    await t.checkErrors('after load');
    t.assert(sortedBits((await V()).bits) === bitsBefore && bitsBefore.length > 100, 'bit sets survive a save and a load');

    // ----- traits
    await reset();
    const tr = await ev(() => {
      const s = SugarCube.setup, v = SugarCube.State.variables, o = {};
      s.nudge('kind', 5); o.low = s.trait('kind'); s.nudge('kind', 1); o.mid = s.trait('kind'); s.nudge('kind', 8); o.mid2 = s.trait('kind'); s.nudge('kind', 1); o.high = s.trait('kind');
      s.nudge('kind', -4); o.neg = v.kind; s.nudge('curious', 99); o.cap = v.curious; s.nudge('nothing', 3); o.other = v.nothing;
      return o;
    });
    t.assert(tr.low === 'low' && tr.mid === 'mid' && tr.mid2 === 'mid' && tr.high === 'high', 'traits change level at 6 and 15 (' + JSON.stringify(tr) + ')');
    t.assert(tr.neg === 15 && tr.cap === 40 && tr.other === undefined, 'a nudge is never a penalty, caps at 40 and ignores unknown names');

    // ----- choice macro: each option once, then stable on revisit
    for (const [letter, label, kind, brave] of [['a', 'Alpha', 2, 0], ['b', 'Beta', 0, 0], ['c', 'Gamma', 0, 1]]) {
      await reset();
      await wiki('<<choose "tc">><<opt "a" "Alpha">>Result A.<<nudge "kind" 2>><<opt "b" "Beta">>Result B.<<warm "carvello">><<opt "c" "Gamma">>Result C.<<nudge "brave" 1>><</choose>>');
      t.assert((await page.locator('#d0-test .choice-btn').count()) === 3, 'choice shows three buttons');
      const before = await here();
      await click('#d0-test .choice-btn:has-text("' + label + '")');
      t.assert((await t.text('#d0-test')).includes('Result ' + letter.toUpperCase()) && !(await page.locator('#d0-test .choice-btn').count()), 'choice ' + letter + ' shows its result and hides the buttons');
      const v = await V();
      t.assert(v.choices.tc === letter && v.kind === kind && v.brave === brave && (await here()) === before, 'choice ' + letter + ' stores the letter, nudges traits and does not navigate');
      t.assert((await ev(() => SugarCube.setup.bit.has('warm', 'carvello'))) === (letter === 'b'), 'choice b makes Carvello a warm friend');
      await wiki('<<choose "tc">><<opt "a" "Alpha">>Result A.<<nudge "kind" 2>><<opt "b" "Beta">>Result B.<<warm "carvello">><<opt "c" "Gamma">>Result C.<<nudge "brave" 1>><</choose>>');
      t.assert((await t.text('#d0-test')).includes('Result ' + letter.toUpperCase()) && (await V()).kind === kind && (await V()).brave === brave, 'revisiting a choice shows only the result and adds no points');
    }

    // ----- collections, Forgotten Dreams, the guide, the Journal tabs
    await reset();
    t.assert(!(await page.evaluate(() => (SugarCube.setup.journalTabs() || []).length)), 'no extra Journal tab shows before the first entry');
    await openJournal();
    t.assert((await page.locator('.journal-tab').count()) === 0, 'the Journal has no tab bar while it has only Goals');
    await closeAll();
    await wiki('<<addFragment "Bell Rope Tag">>');
    await page.waitForTimeout(700);
    t.assert((await dialogText()).includes('Your Journal has new pages'), 'the Journal Guide opens once after the first Forgotten Dream');
    await closeAll();
    await wiki('<<addFragment "Margin Note">>');
    await page.waitForTimeout(400);
    t.assert(!(await dialogText()).includes('Your Journal has new pages'), 'the Journal Guide is not offered twice');
    await closeAll();
    await openJournal();
    t.assert((await page.locator('.journal-tab[data-tab="dreams"]').count()) === 1 && (await page.locator('.journal-tab[aria-label="Forgotten Dreams"]').count()) === 1, 'the Forgotten Dreams tab appears with an aria-label');
    await click('.journal-tab[data-tab="dreams"]');
    t.assert((await t.text('.journal-panel')).includes('Dreams found: 2 of 30') && (await page.locator('.dream-slot').count()) === 28, 'Brave shows the count and a ? for each missing dream');
    await click('.dream-btn:has-text("Bell Rope Tag")');
    t.assert((await t.text('.dream-text')).includes('Ring for the Keeper'), 'a dream button opens its text');
    await t.set({ mode: 'cozy' });
    await openJournal();
    await click('.journal-tab[data-tab="dreams"]');
    t.assert(!(await t.text('.journal-panel')).includes(' of 30') && !(await page.locator('.dream-slot').count()), 'Cozy hides the total and the empty slots');
    await closeAll();
    // every collection completes and earns its deed
    await reset();
    for (const set of ['shell', 'draw', 'lost', 'page', 'chart', 'recipe']) {
      const keys = await ev(s => SugarCube.setup.reg[s].slice(), set);
      await wiki(keys.map(k => '<<addCollect "' + set + '" "' + k.replace(/"/g, '') + '">>').join(''));
      t.assert((await ev(s => SugarCube.setup.bit.count(s), set)) === keys.length, set + ' collection is completable (' + keys.length + ')');
      t.assert((await V()).deeds.some(d => d.key === 'collect-' + set), set + ' collection earns a deed');
    }
    await wiki(await ev(() => SugarCube.setup.reg.frag.map(k => '<<addFragment "' + k.replace(/"/g, '') + '">>').join('')));
    await page.waitForTimeout(700); await closeAll();
    t.assert((await ev(() => SugarCube.setup.bit.count('frag'))) === 30 && (await V()).deeds.some(d => d.key === 'collect-frag'), 'all thirty Forgotten Dreams can be found, and earn a deed');
    await t.set({ mode: 'brave' });
    await openJournal();
    await click('.journal-tab[data-tab="collections"]');
    t.assert((await t.text('.journal-panel')).includes('Song Shells: 12 of 12'), 'Brave Collections tab shows counts');
    await click('.journal-tab[data-tab="deeds"]');
    t.assert((await t.text('.journal-panel')).includes('Shell Singer'), 'the Deeds tab lists collection deeds');
    await closeAll();
    // look macro: opens a passage in a dialog with no navigation
    const p0 = await here();
    await wiki('<<look "Peek" "Dialog - Journal Guide">>');
    await click('#d0-test .look-btn');
    t.assert((await dialogText()).includes('Your Journal has new pages') && (await here()) === p0, 'look opens a passage in a dialog and does not navigate');
    await closeAll();

    // ----- companion presence rules
    const away = await ev(() => {
      const s = SugarCube.setup, v = SugarCube.State.variables, set = o => Object.assign(v, { sorrelFriendship: 1, sorrelSleeping: 0, sorrelGuardingBoat: 0, sorrelSearching: 0, sorrelDrained: 0 }, o);
      const r = {};
      v.sorrelFriendship = 0; r.noFriend = s.companionHere();
      set({}); r.friend = s.companionHere();
      set({ sorrelGuardingBoat: 1, sorrelReunion: 0 }); r.guard = s.companionHere();
      set({ sorrelGuardingBoat: 1, sorrelReunion: 1 }); r.guardReunited = s.companionHere();
      set({ sorrelGuardingBoat: 0, sorrelReunion: 0 });
      set({ sorrelSearching: 1, sorrelIslandReunion: 0 }); r.search = s.companionHere();
      set({ sorrelSearching: 1, sorrelIslandReunion: 1 }); r.searchFound = s.companionHere();
      set({ sorrelSearching: 0 });
      set({ sorrelSleeping: 1 }); r.sleep = s.companionHere();
      set({ sorrelDrained: 1, sorrelFarewellDone: 0 }); r.drained = s.companionHere();
      set({ sorrelDrained: 1, sorrelFarewellDone: 1 }); r.drainedDone = s.companionHere();
      return r;
    });
    t.assert(!away.noFriend && away.friend && !away.guard && away.guardReunited && !away.search && away.searchFound && !away.sleep && !away.drained && away.drainedDone, 'companionHere follows the away rules (' + JSON.stringify(away) + ')');
    // a real moment: shows once, waits for the choice, away leaves it unseen
    await reset(Object.assign({ observatoryOpen: 1, treeMet: 1, sorrelReunion: 0, sorrelIslandReunion: 0, sorrelFarewellDone: 0 }, WITH_SORREL, { sorrelSearching: 1 }));
    await t.play("Treehouse - Sorrel's Perch");
    t.assert(!(await page.locator('.companion-moment').count()) && !(await ev(() => SugarCube.setup.bit.has('mom', 'Treehouse Perch'))), 'Sorrel away (searching): no moment, and it stays unseen');
    await t.set({ sorrelSearching: 0 });
    await t.play("Treehouse - Sorrel's Perch");
    t.assert((await page.locator('.companion-moment').count()) === 1 && (await t.text('.companion-moment')).includes('Do you ever miss home'), 'Sorrel here: the moment shows');
    t.assert(!(await ev(() => SugarCube.setup.bit.has('mom', 'Treehouse Perch'))), 'a moment with a choice is not marked seen until chosen');
    await click('.companion-moment .choice-btn:has-text("Home is wherever")');
    t.assert((await ev(() => SugarCube.setup.bit.has('mom', 'Treehouse Perch'))) && (await V()).choices.momTreePerch === 'b' && (await V()).kind === 1, 'choosing marks the moment seen and nudges kindness');
    await t.play("Treehouse - Sorrel's Perch");
    t.assert(!(await page.locator('.companion-moment').count()), 'a seen moment does not show again');
    t.assert((await ev(() => SugarCube.setup.hintGiver())) === 'Sorrel', 'Sorrel gives hints in the Treehouse');

    // ----- voyages
    await reset({ treeMet: 1 });
    await ev(() => SugarCube.setup.voyage.define('test', { title: 'The Test Voyage', lines: { a: 'You waved at a gull.', b: 'You counted waves.' } }));
    await wiki('<<voyage "test">>');
    t.assert((await V()).voyages.test === 'begun', 'a voyage is marked begun');
    await t.play('Treehouse - Window Seat');
    t.assert(!(await t.text('#passages')).includes('The Test Voyage'), 'a begun voyage is not logged yet');
    await wiki('<<voyageDone "test" "b">>');
    await t.play('Treehouse - Window Seat');
    t.assert((await V()).voyages.test === 'b' && (await page.locator('.voyage-list .look-btn').count()) === 1, 'a finished voyage appears on the Window Seat');
    await click('.voyage-list .look-btn');
    t.assert((await dialogText()).includes('You counted waves.'), 'the voyage log entry shows the line for the choice made');
    await closeAll();

    // ----- errands and Moon-Post
    await reset({ treeMet: 1 });
    await ev(() => SugarCube.setup.errand.define('t1', { title: 'Test Errand', steps: ['Find the thing.', 'Send the thing.', 'Read the reply.'], moon: 2, reply: 'Dialog - Journal Guide' }));
    await wiki('<<errandStart "t1">>');
    t.assert((await ev(() => SugarCube.setup.errand.stage('t1'))) === 1, 'an errand starts at step 1');
    await openJournal();
    await click('.journal-tab[data-tab="errands"]');
    t.assert((await t.text('.journal-panel')).includes('Find the thing.') && (await t.text('.journal-panel')).includes('Step 1 of 3'), 'the Errands tab shows the next step (Brave adds the count)');
    await closeAll();
    await wiki('<<errandStage "t1" 2>>');
    await openJournal();
    await click('.journal-tab[data-tab="errands"]');
    t.assert((await t.text('.journal-panel')).includes('Send it from the Treehouse'), 'the Errands tab tells you to use the Moon-Post');
    await closeAll();
    await t.play('Treehouse - Moon-Post');
    await click('.tree-panel .look-btn:has-text("Send: Test Errand")');
    t.assert((await ev(() => SugarCube.setup.errand.stage('t1'))) === 3 && (await V()).moonPost.join() === 't1', 'sending by Moon-Post moves the errand on and records the kite');
    await t.play('Treehouse');
    t.assert((await V()).moonPost.join() === 't1!' && (await page.locator('.moon-arrival').count()) === 1, 'the reply arrives on the next Treehouse visit');
    await click('.moon-arrival .look-btn');
    t.assert((await dialogText()).includes('Your Journal has new pages'), 'the reply opens in a dialog');
    await closeAll();
    await wiki('<<errandDone "t1">>');
    t.assert((await ev(() => SugarCube.setup.errand.isDone('t1'))) && (await V()).stars === 1, 'an errand can be finished and earns a star');
    await openJournal();
    await click('.journal-tab[data-tab="errands"]');
    t.assert((await t.text('.journal-panel')).includes('Finished') && (await t.text('.journal-panel')).includes('Test Errand'), 'a finished errand is listed as finished');
    await closeAll();

    // ----- nearby links and extra actions
    await reset({ observatoryOpen: 0 });
    t.assert(await ev(() => SugarCube.setup.nearbyFor('Dreamway Observatory').length === 0), 'the nearby link stays hidden until the Observatory has been reached');
    await t.play('Dreamway Observatory');
    t.assert((await page.locator('.game-nearby a[data-passage="Treehouse"]').count()) === 1, 'the Observatory shows a Nearby link to the Treehouse');
    await enterTreehouse();
    t.assert((await here()) === 'Treehouse - Welcome' && (await V()).treeMet === 1, 'the first Treehouse visit goes to the Welcome and marks it seen');
    await click('.choice-btn:has-text("little stove")');
    t.assert((await V()).choices.treeWelcome === 'b' && (await V()).kind === 1, 'the Welcome choice nudges kindness');
    await goLink('Treehouse');
    await t.play('Treehouse - Trophy Wall');
    t.assert((await page.locator('.game-actions button:has-text("See My Deeds")').count()) === 1, 'a registered extra action appears');
    await t.clickAction('See My Deeds');
    t.assert((await dialogText()).includes('One day your deeds will hang in a hall'), 'the extra action opens its dialog');
    await closeAll();
    await page.waitForTimeout(150);
    t.assert((await here()) === 'Treehouse - Trophy Wall', 'closing the dialog returns to the same passage');

    // ----- arcade and High Scores (device only)
    await reset({ treeMet: 1 });
    await ev(() => {
      SugarCube.setup.arcade.register('d0test', { title: 'Test Game', unlock: () => true, start($b, mode) { $b.text('Playing in ' + mode + ' mode'); } });
      SugarCube.setup.arcade.register('d0locked', { title: 'Hidden Game', unlock: () => false, start() {} });
      SugarCube.setup.arcade.clear();
    });
    await t.play('Treehouse - Arcade Corner');
    t.assert((await page.locator('.tree-panel .look-btn:has-text("Play Test Game")').count()) === 1 && !(await page.locator('.look-btn:has-text("Hidden Game")').count()), 'only unlocked games are listed in the Arcade Corner');
    await click('.look-btn:has-text("Play Test Game")');
    t.assert((await dialogText()).includes('Playing in brave mode'), 'a game starts in a dialog with the play style');
    await closeAll();
    const sc = await ev(() => {
      const a = SugarCube.setup.arcade, r = {};
      r.first = a.report('d0test', 10, false); r.worse = a.report('d0test', 5, false); r.better = a.report('d0test', 12, false);
      r.low1 = a.report('d0time', 30, true); r.low2 = a.report('d0time', 40, true); r.low3 = a.report('d0time', 20, true);
      SugarCube.State.variables.mode = 'cozy'; r.cozy = a.report('d0test', 3, false); SugarCube.State.variables.mode = 'brave';
      r.nan = a.report('d0test', 'abc', false);
      r.bestBrave = a.best('d0test', 'brave'); r.bestCozy = a.best('d0test', 'cozy'); r.time = a.best('d0time', 'brave');
      return r;
    });
    t.assert(sc.first && !sc.worse && sc.better && sc.low1 && !sc.low2 && sc.low3 && sc.cozy && !sc.nan && sc.bestBrave === 12 && sc.bestCozy === 3 && sc.time === 20, 'scores keep the best per game and mode, in either direction (' + JSON.stringify(sc) + ')');
    await t.play('Treehouse - Arcade Corner');
    await click('.look-btn:has-text("High Scores")');
    t.assert((await dialogText()).includes('Test Game: Cozy 3, Brave 12') && (await dialogText()).includes('Scores stay on this device') && !(await dialogText()).includes('Hidden Game'), 'High Scores lists the best scores and says they stay on the device: ' + (await dialogText()).slice(0, 300));
    await page.click('#ui-dialog-body .look-btn:has-text("Clear my scores")');
    t.assert((await ev(() => SugarCube.setup.arcade.best('d0test', 'brave'))) === 12, 'Clear needs a second tap');
    await page.click('#ui-dialog-body .look-btn:has-text("Tap again")');
    await page.waitForTimeout(80);
    t.assert((await ev(() => SugarCube.setup.arcade.best('d0test', 'brave'))) === null, 'Clear my scores removes them');
    await closeAll();
    await ev(() => SugarCube.setup.arcade.report('d0test', 7, false));
    await page.reload();
    await page.waitForSelector('#passages', { timeout: 15000 });
    await page.waitForTimeout(300);
    t.assert((await ev(() => SugarCube.setup.arcade.best('d0test', 'brave'))) === 7, 'a score is still there after reloading the page');
    const keys = await ev(() => Object.keys(localStorage));
    const stray = keys.filter(k => k !== 'dreamland.scores.v1' && !/^(sugarcube|adventures|dreamland)/i.test(k) && !/saves|settings|state|index|slots/i.test(k));
    t.assert(stray.length === 0, 'localStorage holds only SugarCube keys plus dreamland.scores.v1 (' + keys.join(', ') + ')');
    t.assert((await ev(() => document.cookie)) === '', 'no cookies are set');
    await ev(() => SugarCube.setup.arcade.clear());

    // ----- Treehouse rooms: render in an empty and a full state, one click in, one click back, hint giver
    const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'deepen-manifest.json'), 'utf8'));
    const newFiles = ['treehouse.twee'].concat(fs.readdirSync(path.join(root, 'src')).filter(f => /^deep-.*\.twee$/.test(f) && f !== 'deep-core.twee'));
    const inFiles = [];
    for (const f of newFiles) {
      for (const chunk of fs.readFileSync(path.join(root, 'src', f), 'utf8').split(/^:: /m).slice(1)) {
        const head = chunk.slice(0, chunk.indexOf('\n')).replace(/\s*\{.*\}\s*$/, '');
        const tm = head.match(/\s*\[([^\]]*)\]\s*$/);
        const tags = tm ? tm[1].split(/\s+/) : [];
        if (!tags.includes('script') && !tags.includes('stylesheet')) { inFiles.push((tm ? head.slice(0, tm.index) : head).trim()); }
      }
    }
    const inManifest = manifest.map(m => m.name);
    t.assert(inFiles.every(n => inManifest.includes(n)), 'every new passage is in the manifest (missing: ' + inFiles.filter(n => !inManifest.includes(n)).join('; ') + ')');
    t.assert(inManifest.every(n => t.passages.some(p => p.name === n)), 'every manifest entry is a real passage');
    t.assert(new Set(inManifest).size === inManifest.length, 'the manifest has no duplicate names');
    const fullState = async () => {
      await reset({ treeMet: 1, observatoryOpen: 1, act: 4 });
      await ev(() => {
        const s = SugarCube.setup, v = SugarCube.State.variables;
        Object.keys(s.reg).forEach(k => s.reg[k].forEach(x => s.bit.add(k, x)));
        v.kind = 40; v.curious = 40; v.brave = 40;
        v.lanterns = ['Winter Lantern', 'Brass Lantern', 'Storyteller\u2019s Lantern', 'Dragonfire Lantern'];
        v.seedLog = ['sorrel', 'chief']; v.voyages = { test: 'a' }; v.rel = { sorrel: 3, carvello: 2 };
        s.voyage.define('test', { title: 'The Test Voyage', lines: { a: 'A good trip.' } });
        v.errands = { t1: 2, t2: -1 }; v.choices = { treeWelcome: 'a' }; v.endingReached = 1;
      });
      await t.set(WITH_SORREL);
    };
    for (const state of ['empty', 'full']) {
      if (state === 'full') { await fullState(); } else { await reset({ treeMet: 1, observatoryOpen: 1, act: 4 }); }
      for (const m of manifest) {
        if (m.kind === 'dialog') {
          const r = await t.render(m.name, m.temp || null);
          t.assert(!r.errs.length && r.words <= 160, 'render (' + state + ') ' + m.name + ' ' + r.words + ' words ' + r.errs.join('|'));
          if (r.words > 120) { console.log('  note: ' + m.name + ' has ' + r.words + ' words'); }
          continue;
        }
        if (m.how === 'goto') { continue; }
        await t.set(m.needs || {});
        await t.play(m.name);
        const words = await ev(() => document.querySelector('#passages').innerText.split(/\s+/).filter(Boolean).length);
        t.assert((await here()) === m.name && words <= 160, 'play (' + state + ') ' + m.name + ' ' + words + ' words');
        if (m.name.startsWith('Treehouse')) { t.assert((await ev(() => SugarCube.setup.hintGiver())) === 'Sorrel', m.name + ' hint giver is Sorrel'); }
        if (m.name.startsWith('Treehouse') && m.how === 'link') { t.assert(await page.locator('#passages a[data-passage="' + m.back + '"]').count() >= 1, m.name + ' has a way back (' + m.back + ')'); }
      }
    }
    // one click in, one click back, for every room
    // (the manifest now holds Forgotten Dream passages, and the first one offers the Journal Guide: close it)
    await closeAll();
    await fullState();
    await closeAll();
    for (const m of manifest.filter(x => x.kind === 'treehouse' && x.how === 'link' && x.name !== 'Treehouse')) {
      await t.set(m.needs || {});
      await t.play(m.from);
      await goLink(m.name);
      await goLink(m.back);
    }
    await t.set({ treeMet: 0 });
    await t.play('Treehouse');
    await page.waitForFunction(() => SugarCube.State.passage === 'Treehouse - Welcome', null, { timeout: 3000 }).catch(() => {});
    t.assert((await here()) === 'Treehouse - Welcome', 'the hub sends a first visit to the Welcome');
    // trophy wall and trophy look
    await fullState();
    await t.play('Treehouse - Trophy Wall');
    t.assert((await page.locator('.trophy-list .look-btn').count()) === 16, 'the Trophy Wall shows every trophy found');
    await click('.trophy-list .look-btn >> nth=1');
    t.assert((await dialogText()).includes('Brass Cog'), 'a trophy opens its look-closer dialog');
    await closeAll();
    // lanterns fill the Treehouse with trophies by themselves
    await reset({ treeMet: 1, observatoryOpen: 1, lanterns: ['Brass Lantern'] });
    await t.play('Treehouse');
    t.assert((await ev(() => SugarCube.setup.bit.has('trophy', 'lanternBrass'))) && !(await ev(() => SugarCube.setup.bit.has('trophy', 'lanternWinter'))), 'a lit lantern adds its trophy on a Treehouse visit');
    // garden: show a seed
    await reset({ treeMet: 1, seedLog: ['sorrel'] });
    await t.play('Treehouse - Garden Balcony');
    await click('.garden-list .look-btn');
    t.assert(await ev(() => SugarCube.setup.bit.has('seed', 'sorrel')) && (await t.text('.garden-list')).includes('A plant is growing'), 'a Dream Seed can be shown to the garden');
    t.assert((await V()).dreamSeeds === 0, 'showing a seed does not spend it');

    // ----- Cozy hides optional trackers
    await reset({ mode: 'cozy', treeMet: 1 });
    await ev(() => { SugarCube.setup.bit.add('shell', 'Brass Shell'); SugarCube.setup.bit.add('warm', 'carvello'); SugarCube.setup.bit.add('trophy', 'warmScarf'); });
    await t.play('Treehouse - Collection Shelf');
    t.assert(!(await t.text('.tree-panel')).includes(' of ') && (await page.locator('.tree-panel .collection-rows li').count()) === 1, 'Cozy: the Collection Shelf shows only drawers with something in them, and no totals');
    await click('.drawer-btn');
    t.assert((await t.text('.tree-panel')).includes('Brass Shell'), 'opening a drawer shows what is in it');
    await t.play('Treehouse - Trophy Wall');
    t.assert(!(await t.text('.tree-panel')).includes(' of '), 'Cozy: the Trophy Wall shows no total');
    await openJournal();
    await click('.journal-tab[data-tab="friends"]');
    t.assert(!(await page.locator('.trait-row').count()) && (await t.text('.journal-panel')).includes('Carvello'), 'Cozy: the Friends tab hides the trait icons and keeps the friends');
    await t.set({ mode: 'brave' });
    await openJournal();
    await click('.journal-tab[data-tab="friends"]');
    t.assert((await page.locator('.trait-row .trait').count()) === 3, 'Brave: the Friends tab shows three trait icons');
    await closeAll();

    // ----- map pin
    await reset({ treeMet: 1 });
    await t.play('Treehouse - Window Seat');
    const pin = await ev(() => { const s = SugarCube.setup, pl = s.mapPlaces.find(p => p.id === 'observatory' && p.p.includes('Treehouse - Window Seat')); return { has: !!pl, seen: pl && s.placeSeen(pl) && s.placeHere(pl), add: s.mapAdd('cave', ['Test Name']) && s.mapAdd('cave', ['Test Name']), n: s.mapPlaces.find(p => p.id === 'cave').p.filter(x => x === 'Test Name').length }; });
    t.assert(pin.has && pin.seen && pin.add && pin.n === 1, 'the Treehouse shows on the Observatory map pin, and mapAdd adds a name once');
    await ev(() => { const c = SugarCube.setup.mapPlaces.find(p => p.id === 'cave'); c.p = c.p.filter(x => x !== 'Test Name'); });

    // ----- compatibility with a v2.0 end state, and save size
    const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'v2-end-state.json'), 'utf8'));
    const baseline = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'baseline-size.json'), 'utf8')).bytes;
    await ev(fx => {
      const v = SugarCube.State.variables;
      ['bits', 'rel', 'errands', 'choices', 'kind', 'curious', 'brave', 'voyages', 'moonPost', 'treeMet'].forEach(k => { delete v[k]; });
      Object.keys(fx).forEach(k => { v[k] = fx[k]; });
    }, fixture);
    t.assert((await V()).bits === undefined, 'the v2.0 fixture has none of the D0 variables');
    await t.play('Dreamway Observatory');
    await enterTreehouse();
    await t.play('Treehouse');
    await t.play('Treehouse - Collection Shelf');
    await openJournal();
    t.assert((await t.text('#ui-dialog-body')).includes('Where was I?'), 'a v2.0 save opens the Treehouse and the Journal without errors: ' + (await here()) + ' ' + (await t.text('#ui-dialog-body')).slice(0, 100));
    await closeAll();
    // all-features-on state, measured against the stored v2.0 size
    const grown = await ev(() => {
      const s = SugarCube.setup, v = SugarCube.State.variables;
      Object.keys(s.reg).forEach(k => s.reg[k].forEach(x => s.bit.add(k, x)));
      v.kind = 40; v.curious = 40; v.brave = 40; v.treeMet = 1;
      v.rel = {}; Object.keys(s.npcs).forEach(k => { v.rel[k] = 3; });
      v.errands = {}; for (let i = 0; i < 24; i++) { v.errands['errandNumber' + i] = -1; }
      v.choices = {}; for (let i = 0; i < 70; i++) { v.choices['choiceKey' + i] = 'b'; }
      v.voyages = {}; for (let i = 0; i < 12; i++) { v.voyages['voyageName' + i] = 'c'; }
      v.moonPost = []; for (let i = 0; i < 6; i++) { v.moonPost.push('errandNumber' + i + '!'); }
      return JSON.stringify(v).length;
    });
    const sizeOfFixture = Buffer.byteLength(JSON.stringify(fixture));
    t.assert(grown - baseline <= 6144, 'all-features-on state adds at most 6 KB over the v2.0 end state (' + (grown - baseline) + ' bytes; fixture ' + sizeOfFixture + ')');
    console.log('  note: all-features-on state adds ' + (grown - baseline) + ' bytes over the v2.0 end state');
    t.assert((await ev(() => document.cookie)) === '', 'still no cookies at the end of the suite');

    // leave the page clean for any suite that runs after this one
    await ev(() => { sessionStorage.clear(); });
    await page.reload();
    await page.waitForSelector('#passages', { timeout: 15000 });
    await page.waitForTimeout(300);
  }
};
