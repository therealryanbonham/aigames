// D7 suite: the Hollow of Forgotten Dreams and the Castle (src/deep-hollow.twee, src/deep-castle.twee, the reader in src/treehouse.twee).
// Checks: the manifest, the new registry names, one click in and back for every new place, both voyages and their hooks, the finds,
// the two small puzzles in Cozy and Brave, the Forgotten Dream bands (Wisp and Grimble at 0, 5, 10, 20 and 30), every epilogue
// (seven picks plus Garden Day), the Hall of Deeds in Cozy and Brave, the bedtime reader at 3 and 9 pages, seven moments, four return
// visits, six errands, completable collections, hint givers, the finale chain to Castle - The End in both modes, and privacy.
const fs = require('fs');
const path = require('path');
module.exports = {
  name: 'd7',
  async run(t) {
    const { page } = t;
    const V = () => t.vars();
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const here = () => ev(() => SugarCube.State.passage);
    const root = path.join(__dirname, '..', '..');
    const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'deepen-manifest.json'), 'utf8'));
    const names = new Set();
    for (const file of ['deep-hollow.twee', 'deep-castle.twee']) {
      for (const chunk of fs.readFileSync(path.join(root, 'src', file), 'utf8').split(/^:: /m).slice(1)) {
        const head = chunk.slice(0, chunk.indexOf('\n')).replace(/\s*\{.*\}\s*$/, '');
        const tm = head.match(/\s*\[([^\]]*)\]\s*$/);
        const tags = tm ? tm[1].split(/\s+/) : [];
        if (!tags.includes('script') && !tags.includes('stylesheet')) { names.add((tm ? head.slice(0, tm.index) : head).trim()); }
      }
    }
    names.add('Treehouse - Reader Cover'); names.add('Treehouse - Reader Goodnight');
    const mine = manifest.filter(m => names.has(m.name));
    const C = { crownFound: 1, sealBroken: 1 };
    const SORREL = { sorrelFriendship: 1, sorrelSleeping: 0, sorrelGuardingBoat: 0, sorrelSearching: 0, sorrelDrained: 0, sorrelIslandReunion: 1 };
    const FRESH = {
      bits: {}, rel: {}, errands: {}, choices: {}, kind: 0, curious: 0, brave: 0, voyages: {}, moonPost: [], treeMet: 0, deeds: [], stars: 0, starLog: [], clues: [],
      seedLog: [], dreamSeeds: 0, lanterns: [], mode: 'brave', act: 9, observatoryOpen: 1, sorrelFriendship: 0, sorrelSleeping: 1, sorrelGuardingBoat: 0, sorrelSearching: 0,
      sorrelDrained: 0, endingReached: 0, answerState: {}, sorrelIslandReunion: 0, epilogue: '', fragBandSeen: '', hallSeen: 0, crownFound: 0, sealBroken: 0, castleMet: 0,
      hollowDone: 0, wispTalked: 0, pipFriend: 0, action: [], storyEnding: '', grimbleStays: 0
    };
    async function reset(extra) {
      await t.set(Object.assign({}, FRESH, extra || {}));
      await ev(() => { SugarCube.State.variables.bits = {}; SugarCube.setup.bit.add('flag', 'journalGuide'); });
    }
    async function closeAll() { await t.closeDialog(); await page.waitForTimeout(120); await t.closeDialog(); await page.waitForTimeout(60); }
    const dialogText = () => t.text('#ui-dialog-body');
    async function go(name) { await t.play(name); }
    async function look(label) { await page.click('#passages .look-btn:has-text("' + label + '")'); await page.waitForTimeout(120); await t.checkErrors('look ' + label); }
    async function action(label) { await t.clickAction(label); await page.waitForTimeout(80); await t.checkErrors('action ' + label); }
    const bit = (set, key) => ev(a => SugarCube.setup.bit.has(a[0], a[1]), [set, key]);
    const count = set => ev(s => SugarCube.setup.bit.count(s), set);
    const errand = k => ev(s => SugarCube.setup.errand.stage(s), k);
    const solved = id => ev(i => SugarCube.setup.solved(i), id);
    const linkCount = n => page.locator('#passages a[data-passage="' + n.replace(/"/g, '\\"') + '"]').count();
    const lookCount = label => page.locator('#passages .look-btn:has-text("' + label + '")').count();
    const actionCount = label => page.locator('.game-actions button:has-text("' + label + '")').count();
    const addFrags = n => ev(k => { const s = SugarCube.setup; s.reg.frag.slice(0, k).forEach(x => s.bit.add('frag', x)); }, n);
    async function clickLink(name) {
      await page.click('#passages a[data-passage="' + name.replace(/"/g, '\\"') + '"]');
      await page.waitForFunction(n => SugarCube.State.passage === n, name, { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(60);
      await t.checkErrors('link ' + name);
    }
    async function clickText(text) {
      await page.click('#passages a:has-text("' + text + '")');
      await page.waitForTimeout(80);
      await t.checkErrors('text link ' + text);
    }
    // ----- fresh game
    await ev(() => { sessionStorage.clear(); });
    await page.reload();
    await page.waitForSelector('#passages', { timeout: 15000 });
    await page.waitForTimeout(300);
    await reset();
    // ----- manifest and registry
    t.assert(mine.length === names.size, 'every D7 passage is in the manifest (' + mine.length + ' of ' + names.size + ')');
    t.assert(names.size >= 68, 'D7 adds at least 68 passages (' + names.size + ')');
    t.assert(await ev(() => {
      const f = SugarCube.setup.reg.flag, d = SugarCube.setup.reg.draw;
      return f.indexOf('woodBook') < f.indexOf('wisp2') && f.indexOf('journalGuide') === 0 && f.indexOf('keyGarden') === f.length - 1 && d.length === 8 && d.indexOf('Garden Wall') === 6 && d.indexOf('Tower Beam') === 7 && d[0] === 'Armory Wall';
    }), 'the new flags are appended and the two reserved drawing slots were renamed in place');
    t.assert(await ev(() => SugarCube.setup.reg.seed.slice(-2).join() === 'wisp,keeper' && SugarCube.setup.reg.seed.indexOf('chapter') === 9), 'the wisp and keeper seeds are appended to the seed list');
    // ----- places: one click in, one click back
    for (const m of mine.filter(x => x.kind === 'place')) {
      await reset(Object.assign({}, m.needs || {}));
      await go(m.from);
      const sel = '#passages a[data-passage="' + m.name.replace(/"/g, '\\"') + '"]';
      t.assert((await page.locator(sel).count()) >= 1, 'place link on ' + m.from + ' -> ' + m.name);
      if (!(await page.locator(sel).count())) { continue; }
      await page.click(sel);
      await page.waitForFunction(n => SugarCube.State.passage === n, m.name, { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(50);
      await t.checkErrors('place ' + m.name);
      t.assert((await here()) === m.name, 'arrived at ' + m.name + ' (now ' + (await here()) + ')');
      const backSel = '#passages a[data-passage="' + m.back.replace(/"/g, '\\"') + '"]';
      t.assert((await page.locator(backSel).count()) >= 1, m.name + ' has a way back (' + m.back + ')');
      if (await page.locator(backSel).count()) {
        await page.click(backSel);
        await page.waitForFunction(n => SugarCube.State.passage === n, m.back, { timeout: 5000 }).catch(() => {});
        await t.checkErrors('back to ' + m.back);
        t.assert((await here()) === m.back, 'back at ' + m.back + ' (now ' + (await here()) + ')');
      }
    }
    // castle places refuse entry before the seal is broken
    await reset({ crownFound: 1, sealBroken: 0 }); await go('Castle - Gardens');
    t.assert((await here()) === 'Castle Gate', 'a Castle place sends you back to the gate while the seal is whole');
    // ----- hooks: Observatory, Voyage Home, Epilogue Stars
    const L4 = ['Winter Lantern', 'Brass Lantern', 'Storyteller\u2019s Lantern', 'Dragonfire Lantern'];
    await reset({ lanterns: L4 }); await go('Dreamway Observatory');
    t.assert((await linkCount('Voyage - Silver Stair 1')) === 1 && (await linkCount('Forgotten Hollow - Arrival')) === 0, 'the Silver Door leads to the Silver Stair voyage');
    await reset({ lanterns: L4, hollowDone: 1 }); await go('Dreamway Observatory');
    t.assert((await linkCount('Voyage - Silver Stair 1')) === 1, 'the open Silver Door also leads to the voyage');
    await reset({ lanterns: L4 }); await go('Voyage Home - From the Sky');
    t.assert((await linkCount('Voyage - Home Wind 1')) === 1 && (await linkCount('Castle Gate')) === 0, 'the flight home leads to the Home Wind voyage');
    await reset(C); await go('Castle - Epilogue Stars');
    t.assert((await linkCount('Castle - Epilogue Choose')) === 1 && (await linkCount('Castle - The End')) === 0, 'Epilogue Stars leads to the epilogue chooser');
    // ----- voyages: every choice, the skip links
    for (const { key, first, event, landing, next, choice, traits, via } of [
      { key: 'silverstair', first: 'Voyage - Silver Stair 1', event: 'Voyage - Silver Stair Event', landing: 'Voyage - Silver Stair Landing', next: 'Forgotten Hollow - Arrival', choice: 'silverStep', traits: ['curious', 'kind', 'brave'], via: 'Dreamway Observatory' },
      { key: 'homewind', first: 'Voyage - Home Wind 1', event: 'Voyage - Home Wind 2', landing: 'Voyage - Home Wind Landing', next: 'Castle Gate', choice: 'homeWave', traits: ['kind', 'curious', 'brave'], via: 'Voyage Home - From the Sky' }]) {
      await reset({ lanterns: L4, sorrelIslandReunion: 1 }); await go(via); await clickLink(first);
      t.assert((await V()).voyages[key] === 'begun' && (await t.text('#passages')).length > 80, key + ' leg 1 marks the voyage begun');
      for (let i = 0; i < 3; i++) {
        const letter = 'abc'[i];
        await reset({ lanterns: L4 }); await go(event);
        t.assert((await page.locator('#passages .choice-btn').count()) === 3, event + ' offers three choices');
        await page.locator('#passages .choice-btn').nth(i).click(); await page.waitForTimeout(40);
        t.assert((await V()).choices[choice] === letter && (await V())[traits[i]] >= 1, key + ' option ' + letter + ' is stored and nudges ' + traits[i]);
        await clickLink(landing);
        t.assert((await V()).voyages[key] === letter && (await linkCount(next)) === 1, key + ' Landing records ' + letter + ' and links on to ' + next);
        await clickLink(next);
      }
      await reset({ lanterns: L4 }); await go(first); await clickLink(landing);
      t.assert((await V()).voyages[key] === 'done', key + ': the Skip link lands at once and logs a plain entry');
    }
    await reset(); await ev(() => { SugarCube.State.variables.voyages = { silverstair: 'a', homewind: 'c' }; });
    t.assert((await ev(() => SugarCube.setup.voyage.line('silverstair'))).includes('counted') && (await ev(() => SugarCube.setup.voyage.line('homewind'))).includes('Castle'), 'both voyages have log lines that read from the choice');
    // ----- finds
    const finds = [
      ['Dream Library - Lantern Shelf', 'Look at the worn stool', 'frag', "The Keeper's Stool", {}],
      ['Memory Maze - Sunny Corner', 'Look at the quiet shelf', 'frag', 'The Quiet Shelf', {}],
      ['Staircase - Rest Landing', 'Look at the chair', 'frag', 'Chair Worn Smooth', {}],
      ['Staircase - Rest Landing', 'Look at the wall by the window', 'draw', 'Staircase Wall', {}],
      ['Castle - Attic of Old Dreams', 'Look at the shelf', 'frag', 'Attic Crown Hole', C],
      ['Castle - Bell Tower', 'Look at the rope tag', 'frag', 'Bell Rope Tag', C],
      ['Castle - Bell Tower', 'Look at the flask', 'recipe', 'Starlight Cocoa', C],
      ['Castle - Bell Tower', 'Look at the old beam', 'draw', 'Tower Beam', C],
      ['Castle - Secret Passage', 'Look at the little door', 'frag', "The Keeper's Door", C],
      ['Castle - Secret Passage', 'Listen at the wall', 'shell', 'Castle Shell', C],
      ['Castle - Gardens', 'Look at the bench', 'recipe', 'Friendship Pie', C],
      ['Castle - Gardens', 'Look at the low wall', 'draw', 'Garden Wall', C],
      ['Castle - Pantry Below', 'Look at the stained card on the soup pot', 'recipe', 'Castle Soup', C]
    ];
    for (const [host, label, set, key, needs] of finds) {
      await reset(needs); await go(host);
      t.assert((await lookCount(label)) === 1, host + ' shows "' + label + '"');
      await look(label);
      t.assert((await dialogText()).length > 60, label + ' opens a text');
      await closeAll();
      t.assert(await bit(set, key), label + ' collects ' + key);
    }
    // two finds wait for a small puzzle
    for (const [host, id, label, set, key, cozy, brave, wrong, needs] of [
      ['Forgotten Hollow - Dream Pond', 'pondripples', 'Look up at the sky', 'draw', 'Hollow Ceiling', '12', '24', '13', {}],
      ['Castle - Armory of Toys', 'toyshelf', 'Look at the panel', 'draw', 'Armory Wall', 'blue', '16', 'green', C]]) {
      await reset(Object.assign({ mode: 'cozy' }, needs)); await go(host); await t.type(id, wrong);
      t.assert(!(await solved(id)), id + ' rejects a wrong answer');
      await t.type(id, cozy);
      t.assert(await solved(id), id + ' is solvable in Cozy');
      await reset(Object.assign({ mode: 'brave' }, needs)); await go(host);
      t.assert((await lookCount(label)) === 0, id + ': the find waits for the puzzle');
      await t.type(id, brave);
      t.assert(await solved(id), id + ' is solvable in Brave');
      await go(host);
      t.assert((await lookCount(label)) === 1, id + ': solving shows the find');
      await look(label); await closeAll();
      t.assert(await bit(set, key), id + ': the find is collected (' + key + ')');
    }
    // a small choice
    for (let i = 0; i < 3; i++) {
      await reset(); await go('Dream Library - Lantern Shelf');
      await page.locator('#passages .choice-btn').nth(i).click(); await page.waitForTimeout(40);
      t.assert((await V()).choices.lanternTag === 'abc'[i] && (await V())[['brave', 'kind', 'curious'][i]] >= 1, 'lanternTag option ' + 'abc'[i] + ' nudges ' + ['brave', 'kind', 'curious'][i]);
    }
    // ----- collections complete
    await reset();
    await ev(() => {
      const s = SugarCube.setup;
      ['draw', 'shell', 'recipe', 'frag'].forEach(set => s.reg[set].forEach(k => s.collect.add(set, k)));
    });
    const dd = (await V()).deeds.map(d => d.key);
    t.assert((await count('draw')) === 8 && dd.includes('collect-draw'), 'all eight wall drawings can be found and earn the deed');
    t.assert((await count('shell')) === 12 && dd.includes('collect-shell'), 'all twelve shells earn the deed');
    t.assert((await count('recipe')) === 7 && dd.includes('collect-recipe'), 'all seven recipe cards earn the deed');
    t.assert((await count('frag')) === 30 && dd.includes('collect-frag') && (await ev(() => SugarCube.setup.fragBand())) === 'all', 'all thirty Forgotten Dreams earn the deed and the all band');
    // every fragment has a passage
    t.assert(await ev(() => SugarCube.setup.reg.frag.every(k => SugarCube.Story.has('Fragment - ' + k))), 'every one of the thirty Forgotten Dreams has a written passage');
    // ----- the Forgotten Dream bands
    t.assert(await ev(() => [0, 9, 10, 19, 20, 29, 30].map(n => { SugarCube.State.variables.bits = {}; SugarCube.setup.reg.frag.slice(0, n).forEach(x => SugarCube.setup.bit.add('frag', x)); return SugarCube.setup.fragBand(); }).join() === 'few,few,some,some,many,many,all'), 'fragBand gives few, some, many and all at the right counts');
    const bands = [[0, 'few', 'open hands', 'found no forgotten things'], [5, 'few', 'Each one is precious', 'A few small ones'], [12, 'some', 'good handful', 'Shelves and shelves'],
      [22, 'many', 'So many', 'You found so many'], [30, 'all', 'Every single one', 'You found every one']];
    for (const mode of ['cozy', 'brave']) {
      for (const [n, band, wispLine, grimbleLine] of bands) {
        await reset(Object.assign({ mode }, C)); await addFrags(n);
        await go('Forgotten Hollow - Fragments Tally');
        const tt = await t.text('#passages');
        t.assert(tt.includes(wispLine) && (await V()).fragBandSeen === band, mode + ' ' + n + ' dreams: Wisp reads the ' + band + ' line');
        t.assert(mode === 'cozy' ? !tt.includes('of thirty') : (n === 0 || tt.includes('of thirty')), mode + ' ' + n + ' dreams: the count shows in Brave only');
        await go("Castle - Grimble's Fragments");
        const gg = await t.text('#passages');
        t.assert(gg.includes(grimbleLine.replace('You found ', '')) || gg.includes(grimbleLine), mode + ' ' + n + ' dreams: Grimble answers the ' + band + ' band');
        t.assert((await linkCount("Castle - The Keeper's Name")) === (band === 'all' ? 1 : 0), n + ' dreams: the Keeper\u2019s Name opens only at all thirty');
      }
    }
    await reset(C); await addFrags(30); await go("Castle - The Keeper's Name");
    t.assert((await V()).seedLog.includes('keeper') && (await V()).dreamSeeds === 1, 'the Keeper\u2019s Name gives the keeper Dream Seed once');
    await go("Castle - The Keeper's Name");
    t.assert((await V()).dreamSeeds === 1, 'the keeper seed is not given twice');
    // ----- epilogues: the pick, then each ending
    const pick = () => ev(() => SugarCube.setup.pickEpilogue());
    const setTraits = (k, c, b) => ev(a => { const v = SugarCube.State.variables; v.kind = a[0]; v.curious = a[1]; v.brave = a[2]; }, [k, c, b]);
    const picks = [['kind', [10, 0, 0], 6], ['curious', [2, 9, 0], 6], ['brave', [0, 3, 8], 6], ['even', [5, 4, 4], 6], ['quiet', [10, 0, 0], 2], ['keeper', [10, 0, 0], 30]];
    const endName = { kind: 'Castle - Epilogue Kind Hearth', curious: 'Castle - Epilogue Curious Library', brave: 'Castle - Epilogue Brave Voyage', even: 'Castle - Epilogue Even Hearts',
      quiet: 'Castle - Epilogue Quiet Morning', keeper: "Castle - Epilogue Keeper's Chair", garden: 'Castle - Epilogue Garden Day' };
    for (const [want, tr, nFrag] of picks) {
      await reset(C); await addFrags(nFrag); await setTraits(tr[0], tr[1], tr[2]);
      t.assert((await pick()) === want, 'the traits ' + tr + ' with ' + nFrag + ' dreams pick the ' + want + ' epilogue (got ' + (await pick()) + ')');
      await go('Castle - Epilogue Choose');
      t.assert((await linkCount('Castle - Epilogue Stars')) === 1 && (await page.locator('#passages a:has-text("Read your ending")').count()) === 1, 'the chooser offers your ending and a way back');
      await clickText('Read your ending');
      t.assert((await here()) === endName[want] && (await V()).epilogue === want, want + ' epilogue is reached from the chooser');
      t.assert((await linkCount('Castle - The End')) === 1 && (await t.text('#passages')).length > 200, want + ' epilogue ends on a link to Castle - The End');
      await clickLink('Castle - The End');
      t.assert((await V()).endingReached === 1, want + ' epilogue leads on to Castle - The End');
    }
    // few traits with a clear lead of 2 stays even; no errands but many finds is not quiet
    await reset(C); await addFrags(6); await setTraits(7, 5, 0);
    t.assert((await pick()) === 'even', 'a lead of only two points is an even-hearts ending');
    await reset(C); await addFrags(6); await setTraits(0, 10, 0);
    await ev(() => { SugarCube.State.variables.errands = { x: 1 }; });
    t.assert((await pick()) === 'curious', 'errands keep a trait ending from turning quiet');
    // Garden Day
    await reset(C); await addFrags(6); await setTraits(0, 0, 0);
    await go('Castle - Epilogue Choose');
    t.assert((await page.locator('#passages a:has-text("Read about the garden")').count()) === 0, 'Garden Day is hidden without five seeds');
    await ev(() => ['sorrel', 'chief', 'tuft', 'troll', 'balloon'].forEach(k => SugarCube.setup.bit.add('seed', k)));
    await go('Castle - Epilogue Choose');
    t.assert((await page.locator('#passages a:has-text("Read about the garden")').count()) === 1, 'Garden Day is offered with five seeds');
    await clickText('Read about the garden');
    t.assert((await here()) === endName.garden && (await t.text('#passages')).includes('Thistlebump'), 'Garden Day shows the garden');
    // Pip lines
    await reset(C); await go('Castle - Epilogue Kind Hearth');
    t.assert(!(await t.text('#passages')).includes('Pip'), 'the kind epilogue has a neutral line without Pip');
    await reset(Object.assign({ pipFriend: 1 }, C)); await go('Castle - Epilogue Kind Hearth');
    t.assert((await t.text('#passages')).includes('Pip'), 'the kind epilogue has a Pip line when Pip is a friend');
    for (const n of ['Castle - Pantry Below', 'Castle - Gardens', 'Forgotten Hollow - Dream Pond']) { await reset(Object.assign({ pipFriend: 1 }, C)); await go(n); t.assert((await t.text('#passages')).includes('Pip'), n + ' has a Pip line when Pip is a friend'); }
    // ----- the Hall of Deeds, Cozy and Brave
    for (const mode of ['cozy', 'brave']) {
      await reset(Object.assign({ mode, endingReached: 1 }, C)); await addFrags(8);
      await ev(() => {
        const v = SugarCube.State.variables, s = SugarCube.setup;
        v.deeds = [{ key: 'a', title: 'First Deed', text: 'It was kind.' }]; v.stars = 7; v.lanterns = ['Winter Lantern'];
        v.voyages = { homewind: 'a' }; s.bit.add('warm', 'sorrel'); s.bit.add('warm', 'wisp'); v.rel = { sorrel: 3 };
        s.bit.add('shell', 'Castle Shell'); v.errands = { wispWords: -1 };
        s.errand.define('wispWords', { title: "Wisp's Lost Words", steps: ['x'] });
      });
      await go('Castle - The End');
      t.assert((await linkCount('Castle - Hall of Deeds')) === 1, mode + ': the Hall is a Nearby link from the end');
      await clickLink('Castle - Hall of Deeds');
      t.assert((await V()).hallSeen === 1 && (await linkCount('Hall of Deeds - Journey Wall')) === 1 && (await linkCount('Hall of Deeds - Friends Wall')) === 1 && (await linkCount('Hall of Deeds - Secrets Wall')) === 1, mode + ': the Hall links to the three walls and sets hallSeen');
      t.assert((await page.locator('#passages a:has-text("Kind Hearth")').count()) === 1 && (await page.locator("#passages a:has-text(\"The Keeper's Chair\")").count()) === 0, mode + ': the Hall lists the open endings and keeps the locked one hidden');
      await clickLink('Hall of Deeds - Journey Wall');
      let tx = await t.text('#passages');
      t.assert(tx.includes('First Deed') && tx.includes('Lanterns lit: 1') && (mode === 'brave' ? tx.includes('Dream Stars: 7') : !tx.includes('Dream Stars: 7')), mode + ': the Journey Wall shows deeds and lanterns, stars as a number in Brave only');
      await clickLink('Castle - Hall of Deeds'); await clickLink('Hall of Deeds - Friends Wall');
      tx = await t.text('#passages');
      t.assert(tx.includes('Sorrel') && tx.includes('Wisp') && (mode === 'brave' ? tx.includes('Warm friends: 2 of') : !tx.includes('Warm friends:')), mode + ': the Friends Wall lists warm friends, with a count in Brave only');
      await clickLink('Castle - Hall of Deeds'); await clickLink('Hall of Deeds - Secrets Wall');
      tx = await t.text('#passages');
      t.assert(tx.includes('Forgotten Dreams you kept') && tx.includes("Wisp's Lost Words") && (mode === 'brave' ? tx.includes('8 of 30') && tx.includes('1 of 12') : !tx.includes('8 of 30')), mode + ': the Secrets Wall lists dreams and errands, with counts in Brave only');
    }
    await reset({ treeMet: 1, endingReached: 1 }); await go('Treehouse - Trophy Wall');
    t.assert((await linkCount('Castle - Hall of Deeds')) === 1, 'the Treehouse Trophy Wall links to the Hall once the ending is reached');
    await reset({ treeMet: 1, endingReached: 0 }); await go('Treehouse - Trophy Wall');
    t.assert((await linkCount('Castle - Hall of Deeds')) === 0, 'the Hall link waits for the ending');
    await reset(C); await go('Castle - Hall of Deeds');
    t.assert((await t.text('#passages')).includes('three big books'), 'the Hall renders on a fresh game');
    // ----- the bedtime reader
    await reset({ treeMet: 1 }); await ev(() => SugarCube.setup.reg.page.slice(0, 2).forEach(k => SugarCube.setup.bit.add('page', k)));
    await go('Treehouse - Story Nook');
    t.assert((await linkCount('Treehouse - Reader Cover')) === 0, 'the reader is closed with two pages');
    for (const n of [3, 9]) {
      await reset({ treeMet: 1 }); await ev(k => SugarCube.setup.reg.page.slice(0, k).forEach(x => SugarCube.setup.bit.add('page', x)), n);
      await go('Treehouse - Story Nook');
      t.assert((await linkCount('Treehouse - Reader Cover')) === 1, 'the reader opens with ' + n + ' pages');
      await clickLink('Treehouse - Reader Cover');
      t.assert((await page.locator('.reader-box .reader-text').count()) === 1 && (await page.locator('.reader-box .reader-jump button').count()) === n, n + ' pages: the book shows one page and a button for each page');
      const first = await t.text('.reader-text');
      t.assert(first.length > 40 && (await page.locator('.reader-box button:has-text("Back")').isDisabled()), n + ' pages: the first page has text and Back is off');
      for (let i = 1; i < n; i++) {
        await page.click('.reader-box button:has-text("Next page")'); await page.waitForTimeout(40);
        await t.checkErrors('reader next');
      }
      t.assert((await t.text('.reader-text')) !== first && (await page.locator('.reader-box button:has-text("Next page")').count()) === 0 && (await linkCount('Treehouse - Reader Goodnight')) === 1, n + ' pages: the last page offers Goodnight');
      await page.click('.reader-box button:has-text("Back")'); await page.waitForTimeout(40);
      t.assert((await page.locator('.reader-box button:has-text("Next page")').count()) === 1, n + ' pages: Back returns a page');
      await page.locator('.reader-jump button').first().click(); await page.waitForTimeout(40);
      t.assert((await t.text('.reader-text')) === first, n + ' pages: a title button jumps to that page');
      await go('Treehouse - Reader Cover'); await page.locator('.reader-jump button').last().click(); await page.waitForTimeout(40);
      await clickLink('Treehouse - Reader Goodnight');
      t.assert((await here()) === 'Treehouse - Reader Goodnight' && (await linkCount('Treehouse - Story Nook')) === 1, n + ' pages: Goodnight is a stopping place with a way back');
    }
    // nothing is scored: the reader changes no counts
    t.assert((await V()).stars === 0, 'reading is not scored');
    // ----- moments
    await reset(); await go('Castle - Gardens');
    t.assert((await page.locator('#passages .companion-moment').count()) === 0, 'no moment while Sorrel is asleep or away');
    await reset(Object.assign({}, SORREL, C, { sorrelDrained: 1 })); await go('Castle - Gardens');
    t.assert((await page.locator('#passages .companion-moment').count()) === 0, 'no moment while Sorrel is drained, before the farewell');
    for (const m of mine.filter(x => x.kind === 'moment')) {
      const key = m.name.replace('Moment - ', '');
      await reset(Object.assign({}, SORREL, m.needs || {}));
      await go(m.from);
      t.assert((await page.locator('#passages .companion-moment[data-mom="' + key + '"]').count()) === 1, 'the moment ' + key + ' shows in ' + m.from + ' with Sorrel here');
      const hasChoice = (await page.locator('#passages .companion-moment .choice-btn').count()) === 3;
      if (!hasChoice) { t.assert(await bit('mom', key), key + ' is marked seen at once'); }
      else { t.assert(!(await bit('mom', key)), key + ' waits for the choice before it is seen'); await page.locator('#passages .companion-moment .choice-btn').first().click(); await page.waitForTimeout(40); t.assert(await bit('mom', key), key + ' is seen after the choice'); }
      await go(m.from);
      t.assert((await page.locator('#passages .companion-moment').count()) === 0, key + ' does not repeat');
    }
    for (let i = 0; i < 3; i++) {
      const order = ['curious', 'kind', 'brave'];
      await reset(Object.assign({}, SORREL, C)); await go('Castle - Bell Tower');
      await page.locator('#passages .companion-moment .choice-btn').nth(i).click(); await page.waitForTimeout(40);
      t.assert((await V()).choices.momBellTower === 'abc'[i] && (await V())[order[i]] >= 1, 'momBellTower option ' + 'abc'[i] + ' nudges ' + order[i]);
    }
    // Sorrel's farewell and Grimble read the older moment choices
    await reset(Object.assign({}, C, { sorrelDrained: 1 })); await ev(() => { SugarCube.State.variables.choices = { momCave: 'c' }; });
    await go("Castle - Sorrel's Farewell");
    t.assert((await t.text('#passages')).includes('asked me about the boy'), 'the farewell remembers asking Sorrel about the boy');
    await reset(C); await ev(() => { SugarCube.State.variables.choices = { momStar: 'a' }; }); await go("Castle - Sorrel's Farewell");
    t.assert((await t.text('#passages')).includes('just right'), 'the farewell remembers the star pool');
    await reset(C); await go("Castle - Sorrel's Farewell");
    t.assert((await linkCount('Castle - Epilogue Friends')) === 1, 'the farewell still leads on without any moment choices');
    await reset(C); await addFrags(30); await go('Castle - Grimble Talks');
    t.assert((await t.text('#passages')).includes('found my shelves') && (await linkCount("Castle - Grimble's Fragments")) === 1, 'Grimble Talks notices all thirty dreams and offers the fragments scene');
    await reset(C); await go('Castle - Grimble Talks');
    t.assert((await linkCount("Castle - Grimble's Fragments")) === 1 && !(await t.text('#passages')).includes('found my shelves'), 'Grimble Talks works with no dreams at all');
    // ----- return visits
    const visits = [
      ['Wisp 2', 'Forgotten Hollow', 'Chat with Wisp again', 'wisp', { wispTalked: 0, dreamSeeds: 0 }, { wispTalked: 1, dreamSeeds: 3 }],
      ['Wisp 3', 'Forgotten Hollow', 'Say a last goodnight to Wisp', 'wisp', { seedLog: [] }, { seedLog: ['wispGift'] }],
      ['Bellwick 2', 'Castle', 'Chat with Bellwick again', 'bellwick', null, Object.assign({ castleMet: 1 }, C)],
      ['Bellwick 3', 'Castle', 'Ask Bellwick about the Hall', 'bellwick', Object.assign({}, C), Object.assign({ errands: { bellwickKeys: -1 } }, C)]
    ];
    for (const [title, host, label, npc, off, on] of visits) {
      if (off) { await reset(off); await go(host); t.assert((await actionCount(label)) === 0, title + ': no action while the gate is closed'); }
      await reset(on); await go(host);
      t.assert((await actionCount(label)) === 1, title + ': the action shows when the gate is open');
      await action(label);
      const first = await dialogText();
      const rel1 = ((await V()).rel || {})[npc] | 0;
      t.assert(first.length > 40 && rel1 === 1, title + ': opens a dialog and counts one visit (' + rel1 + ')');
      await closeAll(); await go(host); await action(label);
      t.assert(((await V()).rel || {})[npc] === 1, title + ': a second open adds no visit');
      await closeAll();
    }
    await reset({ wispTalked: 1, dreamSeeds: 3 }); await ev(() => { SugarCube.State.variables.choices = { pondWish: 'b' }; }); await go('Forgotten Hollow'); await action('Chat with Wisp again');
    t.assert((await dialogText()).includes('wished for someone else'), 'Wisp reads the pond wish choice'); await closeAll();
    await reset(Object.assign({ errands: { bellwickKeys: -1 } }, C)); await go('Castle'); await action('Ask Bellwick about the Hall');
    t.assert((await V()).hallSeen === 1, 'Bellwick Visit 3 opens the Hall'); await closeAll();
    await go('Castle'); t.assert((await linkCount('Castle - Hall of Deeds')) === 1, 'the Hall shows as a Nearby link in the courtyard after Bellwick opens it');
    // ----- errand: Wisp's lost words
    await reset({ wispTalked: 1, dreamSeeds: 3 });
    for (const [host] of [['Dream Library - Lantern Shelf'], ['Memory Maze - Sunny Corner'], ['Staircase - Rest Landing']]) {
      await go(host); t.assert((await page.locator('#passages a:has-text("Pick up the small word-lamp")').count()) === 0, host + ': no lamp before Wisp asks');
    }
    await go('Forgotten Hollow'); await action('Chat with Wisp again'); await closeAll();
    t.assert((await errand('wispWords')) === 1, 'Wisp asks about the lost words (stage 1)');
    const lampHosts = ['Dream Library - Lantern Shelf', 'Memory Maze - Sunny Corner', 'Staircase - Rest Landing'];
    for (let i = 0; i < 3; i++) {
      await go(lampHosts[i]);
      await page.click('#passages a:has-text("Pick up the small word-lamp")'); await page.waitForTimeout(60);
      await t.checkErrors('lamp ' + i);
      t.assert((await t.text('#passages')).includes('lamp wakes'), 'lamp ' + (i + 1) + ' wakes');
      t.assert((await errand('wispWords')) === (i === 2 ? 2 : 1), 'the words errand moves on after lamp ' + (i + 1));
      await go(lampHosts[i]);
      t.assert((await page.locator('#passages a:has-text("Pick up the small word-lamp")').count()) === 0, 'lamp ' + (i + 1) + ' is gone once picked up');
    }
    await go("Forgotten Hollow - Wisp's Bench");
    t.assert((await actionCount('Hear Wisp read the words')) === 1, 'the bench offers the words once all three lamps are found');
    await action('Hear Wisp read the words'); await closeAll();
    t.assert((await errand('wispWords')) === -1 && (await V()).seedLog.includes('wisp') && (await bit('warm', 'wisp')), 'the words errand finishes with the wisp Dream Seed');
    await go("Forgotten Hollow - Wisp's Bench");
    t.assert((await actionCount('Hear Wisp read the words')) === 0, 'the words action is gone after it is done');
    // ----- errand: Bellwick's keys
    await reset(C);
    for (const h of ['Castle - Pantry Below', 'Castle - Armory of Toys', 'Castle - Gardens']) { await go(h); t.assert((await page.locator('#passages a.macro-link').filter({ hasText: /Look behind the flour jar|Look in the toy chest|Look under the bench/ }).count()) === 0, h + ': no key before Bellwick asks'); }
    await go('Castle'); await action('Chat with Bellwick again'); await closeAll();
    t.assert((await errand('bellwickKeys')) === 1, 'Bellwick asks about the keys');
    for (const [h, lab] of [['Castle - Pantry Below', 'Look behind the flour jar'], ['Castle - Armory of Toys', 'Look in the toy chest'], ['Castle - Gardens', 'Look under the bench']]) {
      await go(h); await page.click('#passages a:has-text("' + lab + '")'); await page.waitForTimeout(60); await t.checkErrors(lab);
      t.assert((await t.text('#passages')).includes('key'), lab + ' finds a key');
    }
    t.assert((await errand('bellwickKeys')) === 2, 'three keys move the errand to the return step');
    await go('Castle'); await action('Give Bellwick the keys'); await closeAll();
    t.assert((await errand('bellwickKeys')) === -1 && (await bit('warm', 'bellwick')), 'the keys errand finishes and Bellwick is warm');
    // ----- errand: a meal for a friend
    await reset({ treeMet: 1 }); await go('Treehouse - Kitchen Nook');
    t.assert((await actionCount('Plan a meal for a friend')) === 0, 'the kitchen errand waits for three recipe cards');
    await ev(() => SugarCube.setup.reg.recipe.slice(0, 3).forEach(k => SugarCube.setup.bit.add('recipe', k)));
    await go('Treehouse - Kitchen Nook'); await action('Plan a meal for a friend'); await closeAll();
    t.assert((await errand('cookFriend')) === 1, 'the kitchen errand starts');
    await go('Treehouse - Kitchen Nook');
    t.assert((await actionCount('Serve the meal')) === 0, 'no serving before the guest and dish are chosen');
    await action('Choose the guest and the dish');
    t.assert((await errand('cookFriend')) === 2 && (await page.locator('#ui-dialog-body .choice-btn').count()) === 6, 'the dialog shows two choices of three');
    await page.locator('#ui-dialog-body .choice-btn').nth(2).click(); await page.waitForTimeout(40);
    await page.locator('#ui-dialog-body .choice-btn').first().click(); await page.waitForTimeout(40);
    await closeAll();
    t.assert((await V()).choices.cookGuest === 'c' && (await V()).choices.cookDish === 'a', 'the guest and the dish are stored');
    await go('Treehouse - Kitchen Nook');
    t.assert((await actionCount('Serve the meal')) === 1 && (await actionCount('Choose the guest and the dish')) === 0, 'serving opens once both are chosen');
    await action('Serve the meal');
    t.assert((await dialogText()).includes('Grimble') , 'the guest has a warm line'); await closeAll();
    t.assert((await errand('cookFriend')) === -1 && (await bit('trophy', 'cookServed')), 'the meal errand finishes with the serving spoon');
    // ----- errand: Quill's thanks by Moon-Post
    await reset({ treeMet: 1 }); await ev(() => ['qBookCellar', 'qBookHammock', 'qBookInk', 'bookReef'].forEach(k => SugarCube.setup.bit.add('flag', k)));
    await go('Treehouse');
    t.assert((await errand('quillThanks')) === 0 && !(await t.text('#passages')).includes('moon-kite'), 'four books bring no thank-you yet');
    await ev(() => SugarCube.setup.bit.add('flag', 'woodBook'));
    await go('Treehouse');
    t.assert((await page.locator('#passages .moon-arrival').count()) === 1, 'the fifth book brings a moon-kite with a note');
    await page.click('#passages .moon-arrival .look-btn'); await page.waitForTimeout(100);
    t.assert((await dialogText()).includes('Quill') && (await errand('quillThanks')) === -1, 'the note from Quill is read and the errand is done'); await closeAll();
    await go('Treehouse'); t.assert((await page.locator('#passages .moon-arrival').count()) === 0, 'the note does not arrive twice');
    // ----- errand: the Troll's Garden on the balcony
    await reset({ treeMet: 1 }); await go('Treehouse - Garden Balcony');
    t.assert((await lookCount('Look at the silver vines on the rail')) === 0, 'the balcony vines wait for five seeds');
    await ev(() => ['sorrel', 'chief', 'tuft', 'troll', 'balloon'].forEach(k => SugarCube.setup.bit.add('seed', k)));
    await go('Treehouse - Garden Balcony'); await look('Look at the silver vines on the rail'); await closeAll();
    t.assert((await errand('gardenGrows')) === -1, 'the Troll\u2019s Garden grows on the balcony');
    // ----- errand: the courtyard parade
    await reset(Object.assign({ errands: { float: -1, paradeClocks: -1 } }, C)); await go('Castle');
    t.assert((await actionCount('Plan the courtyard parade')) === 0, 'two float parts are not enough for the parade');
    await reset(Object.assign({ errands: { float: -1, paradeClocks: -1, starWheel: 2 } }, C)); await go('Castle');
    t.assert((await actionCount('Plan the courtyard parade')) === 1, 'three float parts open the parade');
    await action('Plan the courtyard parade');
    t.assert((await dialogText()).includes('Fudge') && (await dialogText()).includes('silver wheel'), 'the parade shows the parts you gave'); await closeAll();
    t.assert((await errand('courtyardParade')) === -1, 'the parade errand is finished'); await go('Castle');
    t.assert((await actionCount('Plan the courtyard parade')) === 0, 'the parade action is gone afterwards');
    // ----- shell song
    await reset({ treeMet: 1 }); await ev(() => SugarCube.setup.reg.shell.forEach(k => SugarCube.setup.bit.add('shell', k)));
    await go('Treehouse - Collection Shelf');
    t.assert((await page.locator('#passages a:has-text("Play the shell song")').count()) === 1, 'the complete shell set plays its song on the Collection Shelf');
    // ----- hint givers
    for (const [p, who] of [['Hall of Deeds - Journey Wall', 'Steward Bellwick'], ['Voyage - Home Wind 1', 'Steward Bellwick'], ['Voyage - Silver Stair 1', 'Wisp'], ['Castle - Bell Tower', 'Steward Bellwick'],
      ['Forgotten Hollow - Dream Pond', 'Wisp'], ['Treehouse - Reader Cover', 'Sorrel']]) {
      await reset(Object.assign({}, C, { act: 9 })); await go(p);
      t.assert((await ev(() => SugarCube.setup.hintGiver())) === who, p + ' is helped by ' + who);
    }
    // ----- map pins
    const map = await ev(() => JSON.stringify(SugarCube.setup.mapPlaces));
    const missingOnMap = mine.filter(m => m.kind === 'place' || m.kind === 'voyage').map(m => m.name).filter(n => !map.includes(JSON.stringify(n).slice(1, -1)));
    t.assert(missingOnMap.length === 0, 'every new place and voyage is on the map (missing: ' + missingOnMap.join('; ') + ')');
    // ----- the finale chain in both modes, by links
    for (const mode of ['cozy', 'brave']) {
      await reset(Object.assign({ mode, sorrelDrained: 0, sorrelFarewellDone: 1 }, C));
      await go('Castle - Epilogue Friends');
      await clickLink('Castle - Epilogue Stars');
      await clickLink('Castle - Epilogue Choose');
      await clickText('Read your ending');
      t.assert((await t.text('#passages')).length > 150, mode + ': the epilogue reads');
      await clickLink('Castle - The End');
      const v = await V();
      t.assert(v.endingReached === 1 && v.deeds.some(d => d.key === 'homeAgain') && (await linkCount('Castle - Promise Kept')) === 1, mode + ': the chain reaches Castle - The End with the promise link');
      await clickLink('Castle - Hall of Deeds');
      t.assert((await linkCount('Castle')) >= 1, mode + ': the Hall has a way back to the Castle');
    }
    // ----- the rest of the player-facing text is plain: no icons, no web addresses, nothing from outside
    for (const f of ['deep-hollow.twee', 'deep-castle.twee']) {
      const src = fs.readFileSync(path.join(root, 'src', f), 'utf8');
      t.assert(!/http|src=|url\(|<iframe|<img|<video|<audio|\bfa-/i.test(src), f + ' has no web address, image, embed or icon');
      t.assert(!/Grimble.{0,40}\b(dies|dead|kill|fight)/i.test(src), f + ' keeps Grimble gentle');
    }
    t.assert((await ev(() => document.cookie)) === '', 'no cookies are set');
  }
};
