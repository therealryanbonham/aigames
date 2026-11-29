// D3 suite: Sea and Island of Echoes deepening (src/deep-sea.twee, src/deep-echoes.twee).
// Checks: one click in and one click back for every new place, the Tidon's Wake voyage (hook edit, full path with each choice, skip),
// finds (fragments, shells, lost things, pages, charts), four puzzles in Cozy and Brave plus two Master boxes, seven choices and nine
// companion moments (present and away), nine return visits, the errands (three lenses, the word, the poem, the note, the overdue books,
// the second letter by Moon-Post, the echo seed), Tune Match (scoring, Cozy forgiveness, no sound engine, High Scores), map pins, hint givers,
// rendering and save size.
const fs = require('fs');
const path = require('path');
module.exports = {
  name: 'd3',
  async run(t) {
    const { page } = t;
    const V = () => t.vars();
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const here = () => ev(() => SugarCube.State.passage);
    const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'deepen-manifest.json'), 'utf8'));
    const d3Names = new Set();
    for (const f of ['deep-sea.twee', 'deep-echoes.twee']) {
      for (const chunk of fs.readFileSync(path.join(__dirname, '..', '..', 'src', f), 'utf8').split(/^:: /m).slice(1)) {
        const head = chunk.slice(0, chunk.indexOf('\n')).replace(/\s*\{.*\}\s*$/, '');
        const tm = head.match(/\s*\[([^\]]*)\]\s*$/);
        const tags = tm ? tm[1].split(/\s+/) : [];
        if (!tags.includes('script') && !tags.includes('stylesheet')) { d3Names.add((tm ? head.slice(0, tm.index) : head).trim()); }
      }
    }
    const mine = manifest.filter(m => d3Names.has(m.name));
    const SORREL = { sorrelFriendship: 1, sorrelSleeping: 0, sorrelGuardingBoat: 0, sorrelSearching: 0, sorrelDrained: 0 };
    const FRESH = {
      bits: {}, rel: {}, errands: {}, choices: {}, kind: 0, curious: 0, brave: 0, voyages: {}, moonPost: [], treeMet: 0,
      deeds: [], stars: 0, starLog: [], clues: [], seedLog: [], dreamSeeds: 0, lanterns: [], mode: 'brave', act: 3, observatoryOpen: 0,
      sorrelFriendship: 0, sorrelSleeping: 1, sorrelGuardingBoat: 0, sorrelSearching: 0, sorrelDrained: 0, endingReached: 0,
      answerState: {}, chartRead: 0, lampLit: 0, coveMet: 0, reefTuneSolved: 0, piratesFriends: 0, nibRescued: 0, crownFound: 0,
      carvelloLetter: 0, sorrelIslandReunion: 0, metEchoSpirit: 0, escapeFireLit: 0, shipUpgrades: []
    };
    async function reset(extra) { await t.set(Object.assign({}, FRESH, extra || {})); await ev(() => { SugarCube.State.variables.bits = {}; }); }
    async function closeAll() { await t.closeDialog(); await page.waitForTimeout(120); await t.closeDialog(); await page.waitForTimeout(60); }
    const dialogText = () => t.text('#ui-dialog-body');
    const dialogOpen = () => ev(() => SugarCube.Dialog.isOpen());
    async function go(name) { await t.play(name); }
    async function look(label) { await page.click('#passages .look-btn:has-text("' + label + '")'); await page.waitForTimeout(120); await t.checkErrors('look ' + label); }
    async function action(label) { await t.clickAction(label); await page.waitForTimeout(80); await t.checkErrors('action ' + label); }
    async function lookAndClose(host, label) { await go(host); await look(label); const txt = await dialogText(); await closeAll(); return txt; }
    const bit = (set, key) => ev(a => SugarCube.setup.bit.has(a[0], a[1]), [set, key]);
    const count = set => ev(s => SugarCube.setup.bit.count(s), set);
    const errand = k => ev(s => SugarCube.setup.errand.stage(s), k);
    const solved = id => ev(i => SugarCube.setup.solved(i), id);
    const linkCount = n => page.locator('#passages a[data-passage="' + n.replace(/"/g, '\\"') + '"]').count();
    const ISLAND = { sorrelIslandReunion: 1, metEchoSpirit: 1 };
    // ----- fresh game
    await ev(() => { sessionStorage.clear(); });
    await page.reload();
    await page.waitForSelector('#passages', { timeout: 15000 });
    await page.waitForTimeout(300);
    await go('Sea Chart');
    await reset();
    // ----- manifest and flags
    t.assert(mine.length === d3Names.size, 'every D3 passage is in the manifest (' + mine.length + ' of ' + d3Names.size + ')');
    t.assert(d3Names.size >= 80, 'D3 adds at least 80 passages (' + d3Names.size + ')');
    t.assert(await ev(() => ['crystalLens', 'tuneSecret', 'letter2'].every(k => SugarCube.setup.reg.flag.includes(k)) && SugarCube.setup.reg.flag.indexOf('journalGuide') === 0 && SugarCube.setup.reg.flag.indexOf('tuft2') === 14 && SugarCube.setup.reg.flag.indexOf('floatFlag') === 32), 'D3 flags are appended without moving the older keys');
    // ----- places: one click in, one click back
    for (const m of mine.filter(x => x.kind === 'place')) {
      await reset(m.needs || {});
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
    // gated links stay hidden until their gate is true
    await reset(); await go('Sea Chart');
    t.assert((await linkCount('Fishing Dock')) === 0 && (await linkCount('Seaweed Maze')) === 0, 'the new chart places wait for the chart to be read');
    await reset(); await go('Pirate Cove');
    t.assert((await linkCount("Pirate Cove - Crumpet's Galley")) === 0, 'the Galley waits until you have met Captain Crumpet');
    await reset(); await go('Choir Reef');
    t.assert((await linkCount('Arcade - Tune Match')) === 0, 'Tune Match waits for the reef tune');
    // ----- the Tidon's Wake voyage: hook edit, full path with each choice, the skip path
    await reset(); await go('Whale Belly - Escape');
    t.assert((await linkCount("Voyage - Tidon's Wake 1")) === 1 && (await linkCount('Island of Echoes')) === 0, 'the escape now leads to the voyage, not straight to the island');
    await reset({ sorrelSearching: 1 }); await go("Voyage - Tidon's Wake 1");
    t.assert((await t.text('#passages')).includes('green speck') && (await V()).voyages.tidon === 'begun', 'leg 1 hints at Sorrel searching and marks the voyage begun');
    for (const id of ['vt-a', 'vt-b', 'vt-c']) { await page.click('#passages p:has(#' + id + ') a'); await page.waitForTimeout(30); t.assert((await t.text('#' + id)).length > 10, 'spot ' + id); }
    for (const [i, trait] of [[0, 'curious'], [1, 'brave'], [2, 'kind']]) {
      const letter = 'abc'[i];
      await reset(); await go("Voyage - Tidon's Wake Event");
      t.assert((await page.locator('#passages .choice-btn').count()) === 3, 'the Event offers three choices');
      await page.locator('#passages .choice-btn').nth(i).click(); await page.waitForTimeout(40);
      t.assert((await V()).choices.wakeRide === letter && (await V())[trait] >= 1, 'voyage option ' + letter + ' is stored and nudges ' + trait);
      await page.click('#passages a[data-passage="Voyage - Tidon\'s Wake Landing"]'); await page.waitForTimeout(60);
      t.assert((await V()).voyages.tidon === letter && (await linkCount('Island of Echoes')) === 1, 'the Landing records ' + letter + ' and links to the island');
    }
    t.assert((await ev(() => SugarCube.setup.voyage.line('tidon'))).includes('waved'), 'the log line reads from the choice');
    await reset(); await go("Voyage - Tidon's Wake 1");
    await page.click('#passages a[data-passage="Voyage - Tidon\'s Wake Landing"]'); await page.waitForTimeout(60);
    t.assert((await V()).voyages.tidon === 'done', 'the Skip link lands at once and logs a plain entry');
    await page.click('#passages a[data-passage="Island of Echoes"]'); await page.waitForTimeout(80);
    t.assert((await here()).startsWith('Island of Echoes'), 'the Landing leads to the Island of Echoes (' + (await here()) + ')');
    // ----- finds
    await reset();
    const finds = [
      ['Fishing Dock', 'Pick up the shiny shell', 'shell', 'Dock Shell'],
      ['Message-in-a-Bottle Reef', 'Open the bottle with the lamp drawing', 'frag', 'Message in a Bottle'],
      ['Lighthouse - Gallery Walk', 'Open the old logbook', 'frag', 'Lighthouse Logbook'],
      ['Echo Beach', 'Pick up the humming shell', 'shell', 'Echo Beach Shell'],
      ['Echo Beach', 'Ask who is there', 'frag', "The Echo's Half Name"],
      ['Bell Meadow', 'Peek inside the bell with the tag', 'frag', 'Bell That Rings for No One'],
      ["Carvello's Camp", 'Look at the puppet with the lantern', 'frag', 'Carved Keeper'],
      ['Whale Belly - Carvings Corner', 'Look at the corner with the pinned bottle scrap', 'chart', 'Bottle Reef Scrap'],
      ['Pirate Cove - Lookout Barrel', 'Pick up the feather by the rope', 'lost', "Crumpet's Hat Feather"],
      ["Lighthouse Isle - Keeper's Garden", 'Look under the biggest leaf', 'lost', "Hollis's Lens Cap"]
    ];
    for (const [host, label, set, key] of finds) {
      const txt = await lookAndClose(host, label);
      t.assert((await bit(set, key)) && txt.length > 40, set + ' found: ' + key);
    }
    t.assert((await count('frag')) === 5 && (await count('shell')) === 2 && (await count('lost')) === 2 && (await count('chart')) === 1, 'each find is counted once');
    await go('Fishing Dock'); await look('Pick up the shiny shell'); await closeAll();
    t.assert((await count('shell')) === 2 && (await page.locator('#passages .look-btn:has-text("(found)")').count()) >= 1, 'a second look does not count twice');
    await ev(() => SugarCube.setup.openJournal('dreams')); await page.waitForTimeout(80);
    const jt = await dialogText();
    t.assert(['Message in a Bottle', 'Lighthouse Logbook', "The Echo's Half Name", 'Bell That Rings for No One', 'Carved Keeper'].every(n => jt.includes(n)), 'the Journal lists the five new Forgotten Dreams');
    await closeAll();
    // ----- puzzles in Cozy and Brave, and what each one opens
    const puzzles = [
      ['shellrow', 'Whale Song Shallows', '5', '15', '9', 'Lift the deepest-humming shell', 'shell', 'Whale Song Shell'],
      ['seaweedmaze', 'Seaweed Maze', 'right', 'right', 'left', 'Unroll the scrap on the floor', 'chart', 'Seaweed Corner'],
      ['hammockcount', "Sailors' Rest Island - Hammock Grove", '6', '18', '7', 'Pick up the paper the gull sat on', 'page', 'The Brave Little Buoy'],
      ['whispersteps', 'Whisper Steps', '10', '32', '12', 'Reach into the hollow', 'lost', "Carvello's Chisel"]
    ];
    for (const [id, host, cozy, brave, wrong, lab, set, key] of puzzles) {
      await reset({ mode: 'cozy' }); await go(host); await t.type(id, wrong);
      t.assert(!(await solved(id)), id + ': a wrong answer is not solved');
      await t.type(id, cozy);
      t.assert(await solved(id), id + ' is solvable in Cozy');
      await reset({ mode: 'brave' }); await go(host);
      t.assert((await page.locator('#passages .look-btn:has-text("' + lab + '")').count()) === 0, id + ': the find waits for the puzzle');
      await t.type(id, brave);
      t.assert(await solved(id), id + ' is solvable in Brave');
      await go(host);
      t.assert((await page.locator('#passages .look-btn:has-text("' + lab + '")').count()) === 1, id + ': solving shows the find');
      await look(lab); await closeAll();
      t.assert(await bit(set, key), id + ': the find is collected (' + key + ')');
    }
    await reset(); await go('Lighthouse - Gallery Walk');
    await t.type('gallerymaster', '6');
    t.assert(!(await solved('gallerymaster')), 'the Master gallery question rejects a wrong answer');
    await t.type('gallerymaster', '12');
    t.assert((await solved('gallerymaster')) && ((await V()).starLog || []).includes('master:gallerymaster'), 'the Master gallery question is solvable and earns a star');
    await reset(); await go('Bell Meadow');
    await t.type('bellmaster', '24');
    t.assert(await solved('bellmaster'), 'the Master bell question is solvable');
    // small interactions
    for (const [host, label, sel] of [['Fishing Dock', 'Smile at the fisher', '#dock-rumor'], ["Pirate Cove - Crumpet's Galley", 'Taste the stew', '#galley-line'], ["Lighthouse Isle - Keeper's Garden", 'Tap a cabbage', '#kg-line'],
      ['Echo Beach', 'Call out “sun”', '#eb-line'], ['Lantern Pond', 'Blow on a light', '#lp-line'], ['Old Orchard', 'Listen to the hanging book', '#oo-line']]) {
      await reset(); await go(host);
      await page.click('#passages a.macro-link:has-text("' + label + '")'); await page.waitForTimeout(40);
      t.assert((await t.text(sel)).length > 10, host + ': ' + label + ' answers');
    }
    t.assert(((await V()).clues || []).length === 0, 'the last reset cleared clues');
    await reset(); await go('Fishing Dock'); await page.click('#passages a.macro-link:has-text("Smile at the fisher")'); await page.waitForTimeout(40);
    t.assert(((await V()).clues || []).some(c => c.key === 'dockRumor'), 'the fisher leaves a clue');
    // ----- choices, each option in its own run
    const choices = [
      ['dockCatch', 'Fishing Dock', ['Keep the fish', 'Biscuit', 'brave'], ['Let it go', 'thank you', 'kind'], ['Ask it for news', 'Friends are near', 'curious']],
      ['restBlanket', "Sailors' Rest Island", ['Leave your blanket', 'two', 'kind'], ['Keep it', 'long trip', 'brave'], ['Read the sign again', 'drawing of a hammock', 'curious']],
      ['bottleReply', 'Message-in-a-Bottle Reef', ['Write back', 'I got your bottle', 'kind'], ['Draw back', 'smiling boat', 'curious'], ['Keep it secret', 'secret you have not thought of', 'brave']],
      ['bellRing', 'Bell Meadow', ['Ring a bell', 'ring of light', 'brave'], ['Leave them be', 'sigh with relief', 'kind'], ['Listen closely', 'feel it in your chest', 'curious']],
      ['carvelloAsk', "Carvello's Camp", ['Tell the whole truth', 'misses you', 'brave'], ['Tell him a kind half', 'letters is loved', 'kind'], ['Ask him a question', 'ink on his nose', 'curious']]
    ];
    for (const [key, host, ...opts] of choices) {
      for (let i = 0; i < 3; i++) {
        const [label, text, trait] = opts[i]; const letter = 'abc'[i];
        await reset(); await go(host);
        t.assert((await page.locator('#passages .choice-btn').count()) === 3, key + ': three buttons');
        const at = await here();
        await page.click('#passages .choice-btn:has-text("' + label + '")'); await page.waitForTimeout(60);
        const v = await V();
        t.assert((await t.text('#passages .choice-result')).includes(text) && v.choices[key] === letter && v[trait] >= 1 && (await here()) === at, key + ' option ' + letter + ': result, letter, ' + trait + ' nudge, no navigation');
        if (i === 0) {
          const nudged = v[trait];
          await go(host);
          t.assert(!(await page.locator('#passages .choice-btn').count()) && (await page.locator('#passages .choice-result').count()) === 1 && (await V())[trait] === nudged, key + ': a revisit shows only the result and adds no points');
        }
      }
    }
    // ----- companion moments: present, away, and each choice
    await reset(); await go('Fishing Dock');
    t.assert((await page.locator('#passages .companion-moment').count()) === 0, 'no moment while Sorrel is asleep or away');
    await reset({ sorrelFriendship: 1, sorrelSleeping: 0, sorrelGuardingBoat: 1 }); await go('Fishing Dock');
    t.assert((await page.locator('#passages .companion-moment').count()) === 0, 'no moment while Sorrel waits at the barrier');
    for (const m of mine.filter(x => x.kind === 'moment')) {
      const key = m.name.replace('Moment - ', '');
      await reset(Object.assign({}, SORREL, m.from === "Carvello's Camp" || ['Echo Beach', 'Bell Meadow', 'Lantern Pond'].includes(m.from) ? ISLAND : {}));
      await go(m.from);
      t.assert((await page.locator('#passages .companion-moment[data-mom="' + key + '"]').count()) === 1, 'the moment ' + key + ' shows in ' + m.from + ' with Sorrel here');
      const hasChoice = (await page.locator('#passages .companion-moment .choice-btn').count()) === 3;
      if (!hasChoice) { t.assert(await bit('mom', key), key + ' is marked seen at once'); }
      else { t.assert(!(await bit('mom', key)), key + ' waits for the choice before it is seen'); await page.locator('#passages .companion-moment .choice-btn').first().click(); await page.waitForTimeout(40); t.assert(await bit('mom', key), key + ' is seen after the choice'); }
      await go(m.from);
      t.assert((await page.locator('#passages .companion-moment').count()) === 0, key + ' does not repeat');
    }
    for (const [i, trait] of [[0, 'kind'], [1, 'brave'], [2, 'curious']]) {
      await reset(SORREL); await go('Fishing Dock');
      await page.locator('#passages .companion-moment .choice-btn').nth(i).click(); await page.waitForTimeout(40);
      t.assert((await V()).choices.momSea === 'abc'[i] && (await V())[trait] >= 1, 'momSea option ' + 'abc'[i] + ' nudges ' + trait);
    }
    for (const [i, trait] of [[0, 'kind'], [1, 'curious'], [2, 'brave']]) {
      await reset(Object.assign({}, SORREL, ISLAND)); await go('Lantern Pond');
      await page.locator('#passages .companion-moment .choice-btn').nth(i).click(); await page.waitForTimeout(40);
      t.assert((await V()).choices.momPond === 'abc'[i] && (await V())[trait] >= 1, 'momPond option ' + 'abc'[i] + ' nudges ' + trait);
    }
    // ----- return visits: gate off, gate on, first and repeat text, one counted visit
    const visits = [
      ['Hollis 2', 'Lighthouse Isle', "Hear Hollis's lighthouse stories", 'hollis', { lampLit: 0 }, { lampLit: 1 }],
      ['Hollis 3', 'Lighthouse Isle', 'Tell Hollis a story', 'hollis', { errands: { hollisLens: 2 } }, { errands: { hollisLens: -1 } }],
      ['Tamsin 2', 'Choir Reef', 'Ask Tamsin for her four-note secret', 'tamsin', { reefTuneSolved: 0 }, { reefTuneSolved: 1 }],
      ['Crumpet 2', 'Pirate Cove', 'Chat with Captain Crumpet', 'crumpet', { piratesFriends: 0 }, { piratesFriends: 1 }],
      ['Crumpet 3', 'Pirate Cove', 'Sing a pirate lullaby', 'crumpet', { piratesFriends: 1 }, { piratesFriends: 1, __verse: 1 }],
      ['Cabin Boy 2', 'Pirate Cove', 'Swap tall tales with the cabin boy', 'cabinboy', { nibRescued: 0 }, { nibRescued: 1 }],
      ['Echo Spirit 2', 'Island of Echoes', 'Talk to the Echo Spirit', 'echospirit', Object.assign({}, ISLAND, { crownFound: 0 }), Object.assign({}, ISLAND, { crownFound: 1 })],
      ['Carvello 2', 'Island of Echoes', 'Chat with Carvello again', 'carvello', Object.assign({}, ISLAND, { carvelloLetter: 0 }), Object.assign({}, ISLAND, { carvelloLetter: 1 })],
      ['Carvello 3', 'Island of Echoes', 'Sit with Carvello for a while', 'carvello', Object.assign({}, ISLAND, { __c2: 1 }), Object.assign({}, ISLAND, { __c2: 1, __c3: 1 })]
    ];
    const prep = async st => {
      const o = Object.assign({}, st); const verse = o.__verse, c2 = o.__c2, c3 = o.__c3; delete o.__verse; delete o.__c2; delete o.__c3;
      await reset(o);
      if (verse) { await ev(() => SugarCube.setup.bit.add('flag', 'verseDock')); }
      if (c2) { await ev(() => SugarCube.setup.bit.add('flag', 'carvello2')); }
      if (c3) { await ev(() => { SugarCube.State.variables.errands.carvelloLetter = -1; }); }
    };
    for (const [title, host, label, npc, off, on] of visits) {
      await prep(off); await go(host);
      t.assert((await page.locator('.game-actions button:has-text("' + label + '")').count()) === 0, title + ': no action while the gate is closed');
      await prep(on); await go(host);
      t.assert((await page.locator('.game-actions button:has-text("' + label + '")').count()) === 1, title + ': the action shows when the gate is open');
      await action(label);
      const first = await dialogText();
      const rel1 = ((await V()).rel || {})[npc] | 0;
      t.assert(first.length > 40 && rel1 === 1, title + ': opens a dialog and counts one visit (' + rel1 + ')');
      await closeAll();
      t.assert((await dialogOpen()) === false && (await here()) === host, title + ': closing returns to ' + host + ' (' + (await here()) + ')');
      await action(label);
      const second = await dialogText();
      const rel2 = ((await V()).rel || {})[npc] | 0;
      t.assert(second !== first && rel2 === 1, title + ': the second visit reads differently and does not count twice (' + rel2 + ')');
      await closeAll();
    }
    await prep({ lampLit: 1 }); await go('Lighthouse Isle'); await action("Hear Hollis's lighthouse stories");
    t.assert((await dialogText()).includes('small pirate'), 'Hollis visit 2 foreshadows the small pirate who wished for a light'); await closeAll();
    await prep({ reefTuneSolved: 1 }); await go('Choir Reef'); await action('Ask Tamsin for her four-note secret');
    t.assert((await dialogText()).includes('Low, mid, high, mid') && (await bit('flag', 'tuneSecret')), 'Tamsin teaches the four-note secret'); await closeAll();
    // ----- errands, start to finish
    const chat = async (host, label) => { await go(host); await action(label); await closeAll(); };
    // the three lenses, the poem and Keeper Hollis
    await reset({ lampLit: 1 });
    await go('Lighthouse Isle');
    t.assert((await page.locator('.game-actions button:has-text("Give Hollis the three lenses")').count()) === 0, 'the lens delivery waits for three lenses');
    await lookAndClose('Crystal Hall - Whisper Alcove', 'Pick up a clear crystal');
    t.assert((await bit('flag', 'crystalLens')) && (await errand('hollisLens')) === 1, 'the Crystal Lens sets its flag');
    await lookAndClose('Gumdrop Tree - Hollow', 'Pick up the little round glass');
    t.assert(await bit('flag', 'mirrorLens'), 'the Mirror Lens sets its flag');
    await go("Pirate Cove - Crumpet's Galley");
    t.assert((await page.locator('#passages .look-btn:has-text("brass lens")').count()) === 0 && (await page.locator('#passages .look-btn:has-text("Read the poem")').count()) === 0, 'the lens and the poem reading wait for the poem');
    await look('Ask the Captain about his log'); await closeAll();
    t.assert((await errand('crumpetPoem')) === 1, 'the Captain asks for a poem (stage 1)');
    await lookAndClose('Fishing Dock', 'Read the rhyme on the post');
    await lookAndClose('Whale Song Shallows', 'Read the rhyme on the rock');
    t.assert((await errand('crumpetPoem')) === 1, 'two verses keep the poem errand at stage 1');
    await go('Pirate Cove - Lookout Barrel');
    t.assert((await bit('flag', 'verseBarrel')) && (await errand('crumpetPoem')) === 2, 'the third verse (Lookout Barrel) gives stage 2');
    await lookAndClose("Pirate Cove - Crumpet's Galley", 'Read the poem to the Captain');
    t.assert((await errand('crumpetPoem')) === -1 && (await bit('warm', 'crumpet')) && (await bit('flag', 'poemRead')), 'the poem is read: errand finished, Crumpet warm');
    await lookAndClose("Pirate Cove - Crumpet's Galley", "Take the Captain's brass lens");
    t.assert((await bit('flag', 'lensPirate')) && (await errand('hollisLens')) === 2, 'the pirate lens makes three lenses (hollisLens stage 2)');
    await go("Pirate Cove - Crumpet's Galley");
    t.assert((await page.locator('#passages .look-btn:has-text("brass lens")').count()) === 0, 'the lens is not offered twice');
    await go('Lighthouse Isle'); await action('Give Hollis the three lenses');
    t.assert((await dialogText()).includes('Three lenses') && (await errand('hollisLens')) === -1 && (await bit('warm', 'hollis')), 'the lenses go to Hollis: errand finished, Hollis warm');
    await closeAll();
    await go('Lighthouse Isle');
    t.assert((await page.locator('.game-actions button:has-text("Give Hollis the three lenses")').count()) === 0 && (await page.locator('.game-actions button:has-text("Tell Hollis a story")').count()) === 1, 'after the delivery the story action opens');
    await reset({ lampLit: 0 });
    await ev(() => { ['crystalLens', 'mirrorLens', 'lensPirate'].forEach(k => SugarCube.setup.bit.add('flag', k)); });
    await go('Lighthouse Isle');
    t.assert((await page.locator('.game-actions button:has-text("Give Hollis the three lenses")').count()) === 0, 'the lenses wait for the lamp to be lit');
    await reset({ lampLit: 1, shipUpgrades: ['spyglass'], errands: { hollisLens: 2 } });
    await ev(() => { ['crystalLens', 'mirrorLens', 'lensPirate'].forEach(k => SugarCube.setup.bit.add('flag', k)); });
    await go('Lighthouse Isle'); await action('Give Hollis the three lenses');
    t.assert((await dialogText()).includes('twice as far'), 'the spyglass upgrade adds a line to the delivery'); await closeAll();
    // the poem verses found before the Captain asks still count
    await reset();
    await lookAndClose('Fishing Dock', 'Read the rhyme on the post'); await lookAndClose('Whale Song Shallows', 'Read the rhyme on the rock'); await go('Pirate Cove - Lookout Barrel');
    await lookAndClose("Pirate Cove - Crumpet's Galley", 'Ask the Captain about his log');
    t.assert((await errand('crumpetPoem')) === 2, 'verses found before the Captain asks give stage 2 at once');
    // the word the Echo lost: three sounds in any order
    await reset();
    await lookAndClose("Pirate Cove - Crumpet's Galley", 'Listen to the little pot');
    t.assert((await errand('echoWord')) === 1 && (await bit('flag', 'wordMe')), 'finding a sound starts the word errand');
    await lookAndClose('Message-in-a-Bottle Reef', 'Read the bottle with the red ribbon');
    t.assert((await errand('echoWord')) === 1, 'reading the note does not restart or finish the errand');
    await lookAndClose('Whale Song Shallows', 'Listen to the sand');
    t.assert((await errand('echoWord')) === 1, 'two sounds keep the word errand at stage 1');
    await lookAndClose('Message-in-a-Bottle Reef', 'Catch the humming bottle');
    t.assert((await errand('echoWord')) === 2, 'three sounds give stage 2');
    await reset(ISLAND); await go('Island of Echoes');
    t.assert((await page.locator('.game-actions button:has-text("Say the three sounds aloud")').count()) === 0, 'the word action waits for all three sounds');
    await reset(ISLAND); await t.set({ errands: { echoWord: 2 } }); await go('Island of Echoes');
    await action('Say the three sounds aloud');
    t.assert((await dialogText()).includes('Welcome') && (await errand('echoWord')) === -1 && (await bit('flag', 'wordSaid')) && (await bit('warm', 'echospirit')), 'the word is said: errand finished, the Echo Spirit is warm');
    await closeAll();
    // Tamsin's note: ask, two halves, play
    await reset({ reefTuneSolved: 1 });
    await go('Choir Reef');
    t.assert((await page.locator('.game-actions button:has-text("Play Tamsin\'s lost note")').count()) === 0, 'the note action waits for both halves');
    await action('Ask Tamsin about her song'); await closeAll();
    t.assert((await errand('tamsinNote')) === 1, "Tamsin's note errand starts");
    await go('Seaweed Maze'); await t.type('seaweedmaze', 'right'); await go('Seaweed Maze'); await look('Read the note on the strand'); await closeAll();
    t.assert((await errand('tamsinNote')) === 1, 'one half keeps the note errand at stage 1');
    await lookAndClose("Lighthouse Isle - Keeper's Garden", 'Read the scrap tied to the carrots');
    t.assert((await errand('tamsinNote')) === 2, 'both halves give stage 2');
    await go('Choir Reef'); await action("Play Tamsin's lost note");
    t.assert((await errand('tamsinNote')) === -1 && (await bit('warm', 'tamsin')), 'the note is played: errand finished, Tamsin warm'); await closeAll();
    await reset({ reefTuneSolved: 1 }); await ev(() => { ['noteMaze', 'noteGarden'].forEach(k => SugarCube.setup.bit.add('flag', k)); });
    await go('Choir Reef'); await action('Ask Tamsin about her song'); await closeAll();
    t.assert((await errand('tamsinNote')) === 2, 'halves found before Tamsin asks give stage 2 at once');
    // the two overdue books go home by Moon-Post
    await reset({ treeMet: 1, observatoryOpen: 1, act: 4 });
    await lookAndClose('Message-in-a-Bottle Reef', 'Fish out the soggy book');
    t.assert((await errand('quillMail')) === 1, 'the first overdue book starts the errand');
    await lookAndClose("Carvello's Camp", 'Look at the wobbly stool');
    t.assert((await errand('quillMail')) === 2, 'the second overdue book gives stage 2');
    await ev(() => SugarCube.setup.openJournal('errands')); await page.waitForTimeout(80);
    t.assert((await dialogText()).includes('Two Overdue Books') && (await dialogText()).includes('Treehouse'), 'the Journal tells you to use the Moon-Post'); await closeAll();
    await go('Treehouse - Moon-Post');
    await page.click('.tree-panel .look-btn:has-text("Send: Two Overdue Books")'); await page.waitForTimeout(80);
    t.assert((await errand('quillMail')) === 3 && (await V()).moonPost.join() === 'quillMail', 'the kite takes the books');
    await go('Treehouse');
    await page.click('.moon-arrival .look-btn'); await page.waitForTimeout(100);
    t.assert((await dialogText()).includes('Quill') && (await errand('quillMail')) === -1 && (await bit('warm', 'quill')), "Quill's reply arrives, the errand is finished and Quill is warm");
    await closeAll();
    // Carvello's second letter by Moon-Post
    await reset({ treeMet: 1, observatoryOpen: 1, act: 4 });
    await go("Carvello's Camp");
    await look('Ask what he is writing');
    t.assert((await dialogText()).includes('letter') && (await errand('carvelloLetter')) === 1 && (await bit('flag', 'letter2')) && (await bit('trophy', 'puppetGift')), 'Carvello hands over the second letter and a puppet keepsake');
    await closeAll();
    await go("Carvello's Camp");
    t.assert((await page.locator('#passages .look-btn:has-text("Ask what he is writing")').count()) === 0, 'the letter is not offered twice');
    await go('Treehouse - Moon-Post');
    await page.click('.tree-panel .look-btn:has-text("Send: A Second Letter for Marco")'); await page.waitForTimeout(80);
    t.assert((await errand('carvelloLetter')) === 2, 'the kite takes the letter');
    await go('Treehouse');
    await page.click('.moon-arrival .look-btn'); await page.waitForTimeout(100);
    t.assert((await dialogText()).includes('Dear Father') && (await errand('carvelloLetter')) === -1 && (await bit('warm', 'carvello')), "Marco's reply arrives and the errand is finished");
    await closeAll();
    await reset(Object.assign({}, ISLAND, { errands: { carvelloLetter: -1 } })); await ev(() => SugarCube.setup.bit.add('flag', 'carvello2')); await go('Island of Echoes');
    t.assert((await page.locator('.game-actions button:has-text("Sit with Carvello for a while")').count()) === 1, "Marco's reply opens Carvello's third visit");
    // the echo seed
    await reset(); await lookAndClose('Old Orchard', 'Open a quiet fruit');
    t.assert((await bit('flag', 'echoSeed')) && ((await V()).clues || []).some(c => c.key === 'echoSeed'), 'the echo seed is kept and a clue is added');
    // the Journal lists the errands
    await reset({ errands: { echoWord: 1, hollisLens: 2, crumpetPoem: 1, tamsinNote: 1 } });
    await ev(() => SugarCube.setup.openJournal('errands')); await page.waitForTimeout(80);
    const et = await dialogText();
    t.assert(['A Word the Echo Lost', 'A Lens for a Lamp', "Captain Crumpet's Poem", "Tamsin's Missing Note"].every(n => et.includes(n)) && et.includes('all three lenses'), 'the Journal Errands tab lists the new errands'); await closeAll();
    // ----- Tune Match
    await reset({ reefTuneSolved: 1 });
    t.assert(await ev(() => SugarCube.setup.arcade.unlocked('tunematch')), 'Tune Match unlocks with the reef tune');
    await reset(); t.assert(!(await ev(() => SugarCube.setup.arcade.unlocked('tunematch'))), 'Tune Match stays locked before the reef tune');
    await ev(() => { SugarCube.setup.tuneMatch.stepOverride = 12; window.AudioContext = undefined; window.webkitAudioContext = undefined; });
    const waitTurn = () => page.waitForFunction(() => /Your turn/.test((document.querySelector('.tunematch .tm-status') || {}).textContent || ''), null, { timeout: 8000 });
    const pressAll = async notes => { for (const n of notes) { await page.click('.tunematch .tm-pad[data-note="' + n + '"]'); } };
    // Brave: four pads, tune starts at 3 and reaches 8
    const braveSeq = ['low', 'mid', 'high', 'bell', 'low', 'mid', 'high', 'bell'];
    await reset({ reefTuneSolved: 1, mode: 'brave' });
    await ev(s => { SugarCube.setup.tuneMatch.forceSeq = s.slice(); }, braveSeq);
    await go('Arcade - Tune Match');
    t.assert((await page.locator('#passages .tm-pad').count()) === 4, 'Brave Tune Match shows four pads');
    t.assert(!(await t.text('#passages .tm-words')).includes('The tune'), 'Brave keeps the tune in words hidden until asked');
    for (let len = 3; len <= 8; len++) { await waitTurn(); await pressAll(braveSeq.slice(0, len)); }
    await page.waitForTimeout(40);
    t.assert((await t.text('#passages .tm-status')).includes('8 notes') && (await ev(() => SugarCube.setup.arcade.best('tunematch', 'brave'))) === 8, 'a perfect Brave round copies 8 notes and records the best');
    t.assert(await page.locator('#passages .tm-restart').isVisible(), 'the game ends with Play again');
    await t.checkErrors('tune match brave');
    // a wrong note ends a Brave round gently
    await ev(() => { SugarCube.setup.tuneMatch.forceSeq = ['low', 'low', 'low']; });
    await page.click('#passages .tm-restart'); await waitTurn();
    await page.click('.tunematch .tm-pad[data-note="bell"]'); await page.waitForTimeout(30);
    t.assert((await t.text('#passages .tm-status')).includes('ends here') && (await ev(() => SugarCube.setup.arcade.best('tunematch', 'brave'))) === 8, 'a wrong note ends the round and keeps the old best');
    // Cozy: three pads, one slip forgiven, the tune shown in words
    const cozySeq = ['low', 'high', 'mid', 'low', 'high', 'mid'];
    await reset({ reefTuneSolved: 1, mode: 'cozy' });
    await ev(s => { SugarCube.setup.tuneMatch.forceSeq = s.slice(); }, cozySeq);
    await go('Arcade - Tune Match');
    t.assert((await page.locator('#passages .tm-pad').count()) === 3, 'Cozy Tune Match shows three pads');
    await waitTurn();
    t.assert((await t.text('#passages .tm-words')).includes('The tune: low, high'), 'Cozy shows the tune in words');
    const slipText = await ev(() => { document.querySelector('.tunematch .tm-pad[data-note="mid"]').click(); return document.querySelector('.tunematch .tm-status').textContent; });
    t.assert(slipText.includes('That is fine'), 'Cozy forgives the first slip');
    for (let len = 2; len <= 6; len++) { await waitTurn(); await pressAll(cozySeq.slice(0, len)); }
    await page.waitForTimeout(40);
    t.assert((await ev(() => SugarCube.setup.arcade.best('tunematch', 'cozy'))) === 6, 'a Cozy round with one forgiven slip copies 6 notes');
    await ev(() => { SugarCube.setup.tuneMatch.stepOverride = null; });
    // Arcade Corner and High Scores
    await reset({ treeMet: 1, observatoryOpen: 1, reefTuneSolved: 1, mode: 'brave', act: 4 });
    await go('Treehouse - Arcade Corner');
    t.assert((await t.text('#passages')).includes('Tune Match'), 'the Arcade Corner lists Tune Match');
    await page.click('#passages .look-btn:has-text("Play Tune Match")'); await page.waitForTimeout(150);
    t.assert((await page.locator('#ui-dialog-body .tunematch').count()) === 1, 'Tune Match opens from the Arcade Corner');
    await closeAll();
    await ev(() => SugarCube.setup.openPassageDialog('High Scores', 'Dialog - High Scores')); await page.waitForTimeout(80);
    t.assert((await dialogText()).includes('Tune Match: Cozy 6, Brave 8'), 'High Scores shows the Tune Match best for each mode (' + (await dialogText()).replace(/\n/g, ' ').slice(0, 140) + ')');
    await closeAll();
    await reset({ reefTuneSolved: 1 }); await go('Arcade - Tune Match'); await look('How to play');
    t.assert((await dialogText()).includes('Cozy') && (await dialogText()).includes('do not need sound'), 'the rules dialog explains Cozy and that sound is optional'); await closeAll();
    await ev(() => { sessionStorage.clear(); });
    await page.reload();
    await page.waitForSelector('#passages', { timeout: 15000 });
    await page.waitForTimeout(300);
    await go('Sea Chart');
    t.assert((await ev(() => SugarCube.setup.arcade.best('tunematch', 'brave'))) === 8, 'the Tune Match score is still there after a reload');
    // ----- map pins, hint givers, rendering
    const map = await ev(() => SugarCube.setup.mapPlaces.flatMap(p => p.p));
    const missingOnMap = mine.filter(m => m.kind === 'place' || m.kind === 'arcade').map(m => m.name).filter(n => !map.includes(n));
    t.assert(!missingOnMap.length, 'every new place is on the map (missing: ' + missingOnMap.join('; ') + ')');
    t.assert(await ev(() => ['restisland', 'shallows'].every(id => SugarCube.setup.mapPlaces.some(p => p.id === id))), 'the two new pins exist (Sailors\u2019 Rest Island, Whale Song Shallows)');
    for (const n of ['Fishing Dock', 'Seaweed Maze', "Pirate Cove - Crumpet's Galley", 'Lighthouse - Gallery Walk', "Sailors' Rest Island"]) {
      await reset({ act: 3 }); await go(n);
      const who = await ev(() => SugarCube.setup.hintGiver());
      t.assert(!['Pip', 'The Echo Spirit', 'Mitten', 'Bartholomew', 'Cogsby', 'Wisp', 'The Star Keeper'].includes(who), n + ' hint giver is sensible (' + who + ')');
    }
    for (const n of ['Echo Beach', 'Bell Meadow', 'Lantern Pond', 'Whisper Steps', 'Old Orchard', "Carvello's Camp"]) {
      await reset({ act: 3 }); await go(n);
      t.assert((await ev(() => SugarCube.setup.hintGiver())) === 'The Echo Spirit', n + ' belongs to the Echo Spirit hint giver');
    }
    await reset({ act: 3 }); await go('Whale Belly - Carvings Corner');
    t.assert((await ev(() => SugarCube.setup.hintGiver())) === 'Carvello', 'the Carvings Corner keeps Carvello as hint giver');
    for (const state of ['empty', 'full']) {
      await reset({ treeMet: 1, observatoryOpen: 1, act: 4 });
      if (state === 'full') {
        await ev(() => { const s = SugarCube.setup, v = SugarCube.State.variables; Object.keys(s.reg).forEach(k => s.reg[k].forEach(x => s.bit.add(k, x))); v.kind = 40; v.curious = 40; v.brave = 40; v.errands = { echoWord: 2, hollisLens: 2, crumpetPoem: 2, tamsinNote: 2, quillMail: 2, carvelloLetter: 1 }; });
        await t.set(Object.assign({ chartRead: 1, lampLit: 1, coveMet: 1, reefTuneSolved: 1, piratesFriends: 1, nibRescued: 1, crownFound: 1, carvelloLetter: 1 }, SORREL, ISLAND));
      }
      for (const m of mine.filter(x => x.kind !== 'place' && x.kind !== 'arcade')) {
        const r = await t.render(m.name);
        t.assert(!r.errs.length && r.words <= 160, 'render (' + state + ') ' + m.name + ' ' + r.words + ' words ' + r.errs.join('|'));
        if (r.words > 120) { console.log('  note: ' + m.name + ' has ' + r.words + ' words'); }
      }
      for (const m of mine.filter(x => x.kind === 'place' || x.kind === 'arcade')) {
        await t.set(m.needs || {}); await t.play(m.name);
        const words = await ev(() => document.querySelector('#passages').innerText.split(/\s+/).filter(Boolean).length);
        t.assert((await here()) === m.name && words <= 190, 'play (' + state + ') ' + m.name + ' ' + words + ' words');
      }
    }
    // ----- save size and privacy
    await reset();
    const size = await ev(() => {
      const s = SugarCube.setup, v = SugarCube.State.variables;
      [['frag', ['Message in a Bottle', 'Lighthouse Logbook', "The Echo's Half Name", 'Bell That Rings for No One', 'Carved Keeper']], ['shell', ['Dock Shell', 'Whale Song Shell', 'Echo Beach Shell']],
        ['lost', ["Hollis's Lens Cap", "Tamsin's Baton", "Crumpet's Hat Feather", "Carvello's Chisel"]], ['page', ['The Brave Little Buoy']], ['chart', ['Seaweed Corner', 'Bottle Reef Scrap']],
        ['mom', ['Sailboat Morning', 'Chart Table', 'Fog Bank Song', 'Reef Lullaby', 'Lighthouse Stairs', 'Echo Beach Greeting', 'Bell Meadow Nap', 'Lantern Pond Wish', "Carvello's Camp Supper"]]]
        .forEach(([set, keys]) => keys.forEach(k => s.bit.add(set, k)));
      s.reg.flag.slice(15).forEach(k => s.bit.add('flag', k));
      v.errands = { echoWord: -1, hollisLens: -1, crumpetPoem: -1, tamsinNote: -1, quillMail: -1, carvelloLetter: -1 };
      v.choices = { dockCatch: 'a', restBlanket: 'b', bottleReply: 'c', bellRing: 'a', carvelloAsk: 'b', momSea: 'a', momPond: 'b', wakeRide: 'c' };
      v.voyages = { tidon: 'a' };
      return JSON.stringify({ b: v.bits, e: v.errands, c: v.choices, r: v.rel, y: v.voyages }).length;
    });
    t.assert(size < 1800, 'all D3 state is small in a save (' + size + ' bytes)');
    t.assert((await ev(() => document.cookie)) === '', 'no cookies');
    const keys = await ev(() => Object.keys(localStorage));
    t.assert(keys.every(k => /^SugarCube|^dreamland\.scores\.v1$/.test(k) || /^\S+\.(saves|settings|state)/.test(k) || k.indexOf('Adventures') >= 0 || /^sc\./.test(k)), 'localStorage holds only the game keys: ' + keys.join(', '));
    // leave a clean page for any suite that runs after this one
    await ev(() => { sessionStorage.clear(); });
    await page.reload();
    await page.waitForSelector('#passages', { timeout: 15000 });
    await page.waitForTimeout(300);
  }
};
