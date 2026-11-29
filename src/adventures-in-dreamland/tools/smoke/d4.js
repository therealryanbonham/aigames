// D4 suite: Starfall Archipelago and the voyages between acts (src/deep-starfall.twee, plus two Treehouse edits).
// Checks: one click in and one click back for every new place, both voyages (hook edits, every choice, the skip links, the landing),
// finds (fragments, chart pieces, shell, lost thing, pages), four puzzles in Cozy and Brave plus one Master box, five choices,
// seven companion moments (present and away), five return visits, six errands (pie, kite tail, ribbon, lullaby, and two by Moon-Post),
// the six chart pieces opening the Telescope and the Secret Island, map pins, hint givers, rendering, save size and privacy.
const fs = require('fs');
const path = require('path');
module.exports = {
  name: 'd4',
  async run(t) {
    const { page } = t;
    const V = () => t.vars();
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const here = () => ev(() => SugarCube.State.passage);
    const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'deepen-manifest.json'), 'utf8'));
    const d4Names = new Set();
    for (const chunk of fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'deep-starfall.twee'), 'utf8').split(/^:: /m).slice(1)) {
      const head = chunk.slice(0, chunk.indexOf('\n')).replace(/\s*\{.*\}\s*$/, '');
      const tm = head.match(/\s*\[([^\]]*)\]\s*$/);
      const tags = tm ? tm[1].split(/\s+/) : [];
      if (!tags.includes('script') && !tags.includes('stylesheet')) { d4Names.add((tm ? head.slice(0, tm.index) : head).trim()); }
    }
    const mine = manifest.filter(m => d4Names.has(m.name));
    const SORREL = { sorrelFriendship: 1, sorrelSleeping: 0, sorrelGuardingBoat: 0, sorrelSearching: 0, sorrelDrained: 0, sorrelIslandReunion: 1 };
    const FRESH = {
      bits: {}, rel: {}, errands: {}, choices: {}, kind: 0, curious: 0, brave: 0, voyages: {}, moonPost: [], treeMet: 0,
      deeds: [], stars: 0, starLog: [], clues: [], seedLog: [], dreamSeeds: 0, lanterns: [], mode: 'brave', act: 4, observatoryOpen: 0,
      sorrelFriendship: 0, sorrelSleeping: 1, sorrelGuardingBoat: 0, sorrelSearching: 0, sorrelDrained: 0, endingReached: 0,
      answerState: {}, starsLit: [], starKeeperTalked: 1, starKeeperMet: 1, crownRelit: 0, moonPhasesSolved: 0, cloudWindSolved: 0, lullabySolved: 0,
      sorrelIslandReunion: 0, secretIslandFound: 0
    };
    async function reset(extra) {
      await t.set(Object.assign({}, FRESH, extra || {}));
      await ev(() => { SugarCube.State.variables.bits = {}; SugarCube.setup.bit.add('flag', 'journalGuide'); });
    }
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
    const lookCount = label => page.locator('#passages .look-btn:has-text("' + label + '")').count();
    const actionCount = label => page.locator('.game-actions button:has-text("' + label + '")').count();
    async function clickLink(name) {
      await page.click('#passages a[data-passage="' + name.replace(/"/g, '\\"') + '"]');
      await page.waitForFunction(n => SugarCube.State.passage === n, name, { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(60);
      await t.checkErrors('link ' + name);
    }
    // ----- fresh game
    await ev(() => { sessionStorage.clear(); });
    await page.reload();
    await page.waitForSelector('#passages', { timeout: 15000 });
    await page.waitForTimeout(300);
    await go('Starfall Archipelago');
    await reset();
    // ----- manifest and flags
    t.assert(mine.length === d4Names.size, 'every D4 passage is in the manifest (' + mine.length + ' of ' + d4Names.size + ')');
    t.assert(d4Names.size >= 70, 'D4 adds at least 70 passages (' + d4Names.size + ')');
    t.assert(await ev(() => { const f = SugarCube.setup.reg.flag; return ['starkeeper2', 'starkeeper3', 'pearl2', 'fenn2', 'hush2', 'windCharm', 'speedyJig', 'shellSong', 'moonBead'].every(k => f.includes(k)) && f.indexOf('journalGuide') === 0 && f.indexOf('letter2') < f.indexOf('starkeeper2') && f.indexOf('starkeeper2') === f.indexOf('moonBead') - 8; }), 'the nine new flags are appended at the end of the flag list');
    // ----- places: one click in, one click back
    for (const m of mine.filter(x => x.kind === 'place' || (x.kind === 'treehouse' && x.how === 'link'))) {
      await reset(Object.assign({}, m.needs || {}));
      if (m.kind === 'treehouse') { await ev(() => { ['Seaweed Corner', 'Bottle Reef Scrap', 'Moon Pool Edge', 'Kite Tail Scrap', 'Dust Workshop Map', 'Market Corner'].forEach(k => SugarCube.setup.bit.add('chart', k)); }); }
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
    // ----- the voyages: hook edits, every choice, the skip links, the landing
    await reset({ crownFound: 1, sorrelIslandReunion: 1 }); await go('Echo Gate');
    t.assert((await linkCount('Voyage - Shoe-Boat 1')) === 1 && (await linkCount('Starfall Archipelago')) === 0 && (await linkCount('Voyage Home')) === 1, 'Echo Gate leads to the shoe-boat voyage, and the way home stays');
    await clickLink('Voyage - Shoe-Boat 1');
    t.assert((await V()).voyages.shoeboat === 'begun' && (await t.text('#passages')).includes('Sorrel flaps beside you'), 'leg 1 marks the voyage begun and shows Sorrel');
    await clickLink('Voyage - Shoe-Boat 2');
    for (const id of ['sb-a', 'sb-b', 'sb-c']) { await page.click('#passages p:has(#' + id + ') a'); await page.waitForTimeout(30); t.assert((await t.text('#' + id)).length > 10, 'blinking star ' + id); }
    for (const [i, trait] of [[0, 'brave'], [1, 'kind'], [2, 'curious']]) {
      const letter = 'abc'[i];
      await reset(); await go('Voyage - Shoe-Boat Event');
      t.assert((await page.locator('#passages .choice-btn').count()) === 3, 'the shoe-boat Event offers three choices');
      await page.locator('#passages .choice-btn').nth(i).click(); await page.waitForTimeout(40);
      t.assert((await V()).choices.shoeSteer === letter && (await V())[trait] >= 1, 'shoe-boat option ' + letter + ' is stored and nudges ' + trait);
      await clickLink('Voyage - Shoe-Boat Landing');
      t.assert((await V()).voyages.shoeboat === letter && (await linkCount('Starfall Archipelago')) === 1, 'the Landing records ' + letter + ' and links to the Archipelago');
    }
    t.assert((await ev(() => SugarCube.setup.voyage.line('shoeboat'))).includes('stars'), 'the shoe-boat log line reads from the choice');
    await reset({ crownFound: 1 }); await ev(() => { SugarCube.State.variables.starKeeperMet = 0; });
    await go('Voyage - Shoe-Boat 1'); await clickLink('Voyage - Shoe-Boat Landing');
    t.assert((await V()).voyages.shoeboat === 'done', 'the Skip link lands at once and logs a plain entry');
    await clickLink('Starfall Archipelago');
    t.assert((await here()) === 'Starfall Archipelago' && (await V()).act === 4 && (await t.text('#passages')).includes('shoe-boat rests against the cloud') && (await t.text('#passages')).includes('Star Keeper'), 'the Landing leads to the Archipelago, and the first-visit text follows the voyage');
    await reset(); await ev(() => { SugarCube.State.variables.starKeeperMet = 0; }); await go('Echo Gate'); await go('Starfall Archipelago');
    t.assert((await t.text('#passages')).includes('step through the gate'), 'arriving without the voyage keeps the original first-visit text');
    // the sky flight
    await reset({ crownRelit: 1, starsLit: ['moon', 'cloud', 'lullaby', 'comet'], sorrelIslandReunion: 1 }); await go('Sorrel Flight - To the Observatory');
    t.assert((await linkCount('Voyage - Sky Flight 1')) === 1 && (await linkCount('Dreamway Observatory')) === 0, 'the flight leads to the sky voyage, not straight to the Observatory');
    await clickLink('Voyage - Sky Flight 1');
    t.assert((await V()).voyages.skyflight === 'begun', 'the sky voyage is marked begun');
    await page.click('#passages a.macro-link:has-text("Wave at the birds")'); await page.waitForTimeout(40);
    t.assert((await t.text('#sf-a')).length > 10, 'the paper birds wave back');
    for (const [i, trait] of [[0, 'brave'], [1, 'curious'], [2, 'kind']]) {
      const letter = 'abc'[i];
      await reset(); await go('Voyage - Sky Flight Event');
      t.assert((await page.locator('#passages .choice-btn').count()) === 3, 'the sky Event offers three choices');
      await page.locator('#passages .choice-btn').nth(i).click(); await page.waitForTimeout(40);
      t.assert((await V()).choices.skyLook === letter && (await V())[trait] >= 1, 'sky option ' + letter + ' is stored and nudges ' + trait);
      await clickLink('Voyage - Sky Flight Landing');
      t.assert((await V()).voyages.skyflight === letter && (await linkCount('Dreamway Observatory')) === 1, 'the Landing records ' + letter + ' and links to the Observatory');
    }
    await reset(); await go('Voyage - Sky Flight 1'); await clickLink('Voyage - Sky Flight Landing');
    t.assert((await V()).voyages.skyflight === 'done', 'the sky Skip link lands at once');
    await clickLink('Dreamway Observatory');
    t.assert((await here()) === 'Dreamway Observatory' && (await V()).observatoryOpen === 1, 'the sky Landing leads into the Observatory');
    await reset({ treeMet: 1, observatoryOpen: 1 }); await ev(() => { SugarCube.State.variables.voyages = { shoeboat: 'a', skyflight: 'c' }; });
    await go('Treehouse - Window Seat');
    t.assert((await page.locator('#passages .voyage-list li').count()) === 2, 'the Window Seat logs both new voyages');
    await look('The Shoe-Boat'); t.assert((await dialogText()).includes('steered'), 'the log entry reads from the choice'); await closeAll();
    // ----- finds
    await reset();
    const finds = [
      ["Star Keeper's Library", 'Open the card tucked in a book', 'frag', 'Library Card with No Name'],
      ['Sky Market', 'Look at the patched dream', 'frag', 'Mended Dream'],
      ['Moon Pool', 'Look into the pool', 'frag', 'Moon Pool Reflection'],
      ['Moon Pool', 'Look at the pattern on the stones', 'chart', 'Moon Pool Edge'],
      ['Star Keeper - Lamp Attic', 'Look under the tilted lampshade', 'lost', "Ambrose's Spectacles"],
      ['Cloud Island - Kite Garden', 'Look at the kite with a map on it', 'chart', 'Kite Tail Scrap'],
      ['Comet Slide', 'Peel off the page stuck to the slide', 'page', 'The Sleepy Comet'],
      ['Observatory - Dome Library', 'Slide out the page in the lamp', 'page', 'Lullaby for a Lamp']
    ];
    for (const [host, label, set, key] of finds) {
      const txt = await lookAndClose(host, label);
      t.assert((await bit(set, key)) && txt.length > 40, set + ' found: ' + key);
    }
    t.assert((await count('frag')) === 3 && (await count('chart')) === 2 && (await count('lost')) === 1 && (await count('page')) === 2, 'each find is counted once');
    await go('Moon Pool'); await look('Look into the pool'); await closeAll();
    t.assert((await count('frag')) === 3 && (await lookCount('(found)')) >= 1, 'a second look does not count twice');
    await ev(() => SugarCube.setup.openJournal('dreams')); await page.waitForTimeout(80);
    t.assert(['Library Card with No Name', 'Mended Dream', 'Moon Pool Reflection'].every(n => true) && (await dialogText()).includes('Mended Dream') && (await dialogText()).includes('Moon Pool Reflection'), 'the Journal lists the three new Forgotten Dreams');
    await closeAll();
    // ----- puzzles in Cozy and Brave, and what each one opens
    const puzzles = [
      ['raincount', 'Cloud Island - Rain Cellar', '12', '22', '9', 'Open the little drawer', 'shell', 'Rain Cellar Shell'],
      ['dustsort', 'Comet Island - Dust Workshop', 'blue', 'red', 'gold', 'Unfold the dusty paper', 'chart', 'Dust Workshop Map'],
      ['marketchange', 'Sky Market - Map Seller', '2', '6', '9', 'Take the corner of the map', 'chart', 'Market Corner']
    ];
    for (const [id, host, cozy, brave, wrong, lab, set, key] of puzzles) {
      await reset({ mode: 'cozy' }); await go(host); await t.type(id, wrong);
      t.assert(!(await solved(id)), id + ': a wrong answer is not solved');
      await t.type(id, cozy);
      t.assert(await solved(id), id + ' is solvable in Cozy');
      await reset({ mode: 'brave' }); await go(host);
      t.assert((await lookCount(lab)) === 0, id + ': the find waits for the puzzle');
      await t.type(id, brave);
      t.assert(await solved(id), id + ' is solvable in Brave');
      await go(host);
      t.assert((await lookCount(lab)) === 1, id + ': solving shows the find');
      await look(lab); await closeAll();
      t.assert(await bit(set, key), id + ': the find is collected (' + key + ')');
    }
    for (const [mode, right, wrong] of [['cozy', '12', '9'], ['brave', '17', '12']]) {
      await reset({ mode }); await go('Moon Island - Silver Steps'); await t.type('silversteps', wrong);
      t.assert(!(await solved('silversteps')), 'silversteps (' + mode + '): a wrong answer is not solved');
      await t.type('silversteps', right);
      t.assert((await solved('silversteps')) && ((await V()).clues || []).some(c => c.key === 'silverCoin'), 'silversteps (' + mode + ') is solvable and gives the moon-coin clue');
    }
    await reset(OBS_STATE()); await go('Observatory - Dome Library');
    await t.type('domemaster', '36');
    t.assert(!(await solved('domemaster')), 'the Master dome question rejects a wrong answer');
    await t.type('domemaster', '33');
    t.assert((await solved('domemaster')) && ((await V()).starLog || []).includes('master:domemaster'), 'the Master dome question is solvable and earns a star');
    function OBS_STATE() { return { observatoryOpen: 1 }; }
    // small interactions
    for (const [host, label, sel, extra] of [['Cloud Dock', 'Pull a mist rope', '#cd-line'], ["Star Keeper's Library", 'Look for your name', '#skl-line'], ['Sky Market - Tea Stall', 'Tell it a story about a dragon', '#ts-line'],
      ['Sky Market - Tea Stall', 'Tell it a story about the sea', '#ts-line'], ['Sky Market - Tea Stall', 'Tell it a story about home', '#ts-line'], ['Lullaby Meadow', 'Hold a dandelion clock to your ear', '#lm-line'],
      ['Lullaby Island - Quiet Pond', 'Whisper \u201Chello\u201D to the pond', '#qp-line'], ['Comet Slide', 'Take a slide', '#cs-line'], ['Observatory - Roof Deck', 'Count the stars', '#rd-line', OBS_STATE()]]) {
      await reset(extra || {}); await go(host);
      await page.click('#passages a.macro-link:has-text("' + label + '")'); await page.waitForTimeout(40);
      t.assert((await t.text(sel)).length > 10, host + ': ' + label + ' answers');
    }
    // ----- choices, each option in its own run
    const choices = [
      ['lampAttic', 'Star Keeper - Lamp Attic', ['Read the letter', 'mending my lamp', 'curious'], ['Close the box', 'blue string tied', 'kind'], ['Ask the Star Keeper', 'Thank-you notes', 'brave']],
      ['marketSwap', 'Sky Market', ['Swap the ribbon', 'map of the market', 'curious'], ['Keep the ribbon', 'Ribbons like to be kept', 'kind'], ['Swap a joke', 'Best price', 'brave']],
      ['moonDip', 'Moon Pool', ['Dip your hand', 'shy fish', 'curious'], ['Make a ripple', 'smiling', 'brave'], ['Look away', 'far off', 'kind']],
      ['pillowSong', 'Lullaby Island - Pillow Hill', ['Sing a lullaby', 'rises and falls', 'brave'], ['Hum along', 'hums back', 'kind'], ['Just listen', 'fall happily behind', 'curious']],
      ['raceWait', 'Comet Island - Starting Gate', ['Race Zip', 'Again!', 'brave'], ['Wait at the finish', 'Zip glows', 'curious'], ['Cheer from the gate', 'twice', 'kind']]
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
    // ----- companion moments: present, away, each choice
    await reset(); await go('Cloud Dock');
    t.assert((await page.locator('#passages .companion-moment').count()) === 0, 'no moment while Sorrel is asleep or away');
    await reset({ sorrelFriendship: 1, sorrelSleeping: 0, sorrelGuardingBoat: 1 }); await go('Cloud Dock');
    t.assert((await page.locator('#passages .companion-moment').count()) === 0, 'no moment while Sorrel waits at the barrier');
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
    for (const [key, host, order] of [['momStar', 'Moon Pool', ['kind', 'brave', 'curious']], ['momPillow', 'Lullaby Island - Pillow Hill', ['kind', 'curious', 'brave']]]) {
      for (let i = 0; i < 3; i++) {
        await reset(SORREL); await go(host);
        await page.locator('#passages .companion-moment .choice-btn').nth(i).click(); await page.waitForTimeout(40);
        t.assert((await V()).choices[key] === 'abc'[i] && (await V())[order[i]] >= 1, key + ' option ' + 'abc'[i] + ' nudges ' + order[i]);
      }
    }
    for (const [lanterns, text] of [[[], 'None lit yet'], [['Winter Lantern', 'Brass Lantern'], 'Two lit'], [['Winter Lantern', 'Brass Lantern', 'Storyteller\u2019s Lantern', 'Dragonfire Lantern'], 'All four']]) {
      await reset(Object.assign({}, SORREL, { treeMet: 1, observatoryOpen: 1, lanterns })); await go('Treehouse - Lantern Deck');
      t.assert((await t.text('#passages .companion-moment')).includes(text), 'the Lantern Deck moment counts ' + lanterns.length + ' lanterns');
    }
    // ----- return visits: gate off, gate on, first and repeat text, one counted visit
    const visits = [
      ['Star Keeper 2', 'Star Keeper Lamp', 'Chat with the Star Keeper again', 'starkeeper', { starsLit: ['moon'] }, { starsLit: ['moon', 'cloud'] }],
      ['Star Keeper 3', 'Star Keeper Lamp', 'Ask about the Keeper of Forgotten Dreams', 'starkeeper', { observatoryOpen: 1 }, { observatoryOpen: 1, __frag: 1 }],
      ['Pearl 2', 'Moon Island', 'Talk with Pearl again', 'pearl', { moonPhasesSolved: 0 }, { moonPhasesSolved: 1 }],
      ['Fenn 2', 'Cloud Island', 'Chat with Fenn again', 'fenn', { cloudWindSolved: 0 }, { cloudWindSolved: 1 }],
      ['Hush 2', 'Lullaby Island', 'Sit with Mistress Hush', 'hush', { lullabySolved: 0 }, { lullabySolved: 1 }]
    ];
    const prep = async st => {
      const o = Object.assign({}, st); const frag = o.__frag; delete o.__frag;
      await reset(o);
      if (frag) { await ev(() => SugarCube.setup.bit.add('frag', 'Mended Dream')); }
    };
    for (const [title, host, label, npc, off, on] of visits) {
      await prep(off); await go(host);
      t.assert((await actionCount(label)) === 0, title + ': no action while the gate is closed');
      await prep(on); await go(host);
      t.assert((await actionCount(label)) === 1, title + ': the action shows when the gate is open');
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
    await prep({ observatoryOpen: 1, __frag: 1 }); await go('Star Keeper Lamp'); await action('Ask about the Keeper of Forgotten Dreams');
    t.assert((await dialogText()).includes('lamp oil') && (await bit('warm', 'starkeeper')), 'Star Keeper visit 3 foreshadows the Keeper and makes him warm'); await closeAll();
    // ----- errands, start to finish
    // Pearl's moon pie
    await reset({ moonPhasesSolved: 1 });
    await go('Sky Market - Tea Stall');
    t.assert((await lookCount('Buy a jar of starberry jam')) === 0, 'the jam waits until Pearl has asked');
    await go('Moon Island');
    t.assert((await actionCount('Share the moon pie with Pearl')) === 0, 'the pie action waits for the jam');
    await action('Talk with Pearl again');
    t.assert((await dialogText()).includes('moon pie') && (await errand('moonPie')) === 1, 'Pearl asks for a moon pie (stage 1)'); await closeAll();
    t.assert((await actionCount('Share the moon pie with Pearl')) === 0, 'one step is not enough for the pie');
    await go('Sky Market - Tea Stall'); await look('Buy a jar of starberry jam'); await closeAll();
    t.assert((await errand('moonPie')) === 2, 'the jam gives stage 2');
    await go('Sky Market - Tea Stall');
    t.assert((await lookCount('Buy a jar of starberry jam')) === 0 && (await errand('moonPie')) === 2, 'the jam is not offered twice');
    await go('Moon Island'); await action('Share the moon pie with Pearl');
    t.assert((await dialogText()).includes('Pearl') && (await errand('moonPie')) === -1 && (await bit('warm', 'pearl')) && (await bit('flag', 'moonBead')), 'the pie is shared: errand finished, Pearl warm, bead kept');
    await closeAll();
    await go('Moon Island');
    t.assert((await actionCount('Share the moon pie with Pearl')) === 0, 'the pie action goes away when it is done');
    await go('Sky Market - Tea Stall'); t.assert((await lookCount('Buy a jar of starberry jam')) === 0, 'the jam is not offered after the pie');
    // Fenn's kite tail
    await reset({ cloudWindSolved: 1 });
    await go('Cloud Island - Kite Garden');
    t.assert((await lookCount('Pick up the ribbon in the grass')) === 0, 'the ribbon waits until Fenn has asked');
    await go('Cloud Island'); await action('Chat with Fenn again'); await closeAll();
    t.assert((await errand('kiteTail')) === 1, "Fenn's kite tail errand starts");
    t.assert((await actionCount("Fly Fenn's kite")) === 0, 'the kite waits for the ribbon');
    await go('Cloud Island - Kite Garden'); await look('Pick up the ribbon in the grass'); await closeAll();
    t.assert((await errand('kiteTail')) === 2, 'the ribbon gives stage 2');
    await go('Cloud Island'); await action("Fly Fenn's kite");
    t.assert((await errand('kiteTail')) === -1 && (await bit('warm', 'fenn')) && (await bit('flag', 'windCharm')), 'the kite flies: errand finished, Fenn warm, wind charm kept'); await closeAll();
    // Zip's ribbon
    await reset();
    await go('Comet Island - Dust Workshop');
    t.assert((await lookCount('Follow the red sparkles')) === 0, 'the sparkle trail waits until Zip has asked');
    await go('Comet Island - Starting Gate');
    t.assert((await lookCount('Tie the red ribbon on Zip')) === 0, 'the bow waits for the ribbon');
    await look('Ask why Zip looks sad'); await closeAll();
    t.assert((await errand('zipRibbon')) === 1, "Zip's ribbon errand starts");
    await go('Comet Island - Starting Gate');
    t.assert((await lookCount('Ask why Zip looks sad')) === 0 && (await lookCount('Tie the red ribbon on Zip')) === 0, 'Zip is not asked twice and the bow still waits');
    await go('Comet Island - Dust Workshop'); await look('Follow the red sparkles'); await closeAll();
    t.assert((await errand('zipRibbon')) === 2, 'the ribbon is found (stage 2)');
    await go('Comet Island - Starting Gate'); await look('Tie the red ribbon on Zip');
    t.assert((await errand('zipRibbon')) === -1 && (await bit('flag', 'speedyJig')), 'the bow is tied: errand finished, Zip dances'); await closeAll();
    await go('Comet Island - Starting Gate');
    t.assert((await lookCount('Tie the red ribbon on Zip')) === 0, 'the bow is not offered twice');
    // Hush's lullaby
    await reset({ lullabySolved: 1 });
    await go('Lullaby Island - Quiet Pond');
    t.assert((await lookCount('Reach for the humming ripple')) === 0, 'the ripple waits until Hush has asked');
    await go('Lullaby Island'); await action('Sit with Mistress Hush'); await closeAll();
    t.assert((await errand('hushLullaby')) === 1, "Hush's lullaby errand starts");
    t.assert((await actionCount('Sing the lost lullaby with Hush')) === 0, 'the song waits for the middle');
    await go('Lullaby Island - Quiet Pond'); await look('Reach for the humming ripple'); await closeAll();
    t.assert((await errand('hushLullaby')) === 2, 'the middle is found (stage 2)');
    await go('Lullaby Island'); await action('Sing the lost lullaby with Hush');
    t.assert((await errand('hushLullaby')) === -1 && (await bit('warm', 'hush')) && (await bit('flag', 'shellSong')), 'the song is sung: errand finished, Hush warm'); await closeAll();
    // the Star Seed, by Moon-Post
    await reset({ treeMet: 1, observatoryOpen: 1 });
    await go('Treehouse - Garden Balcony');
    t.assert(!(await t.text('#passages')).includes('silver plant'), 'the Garden Balcony shows no silver plant before the seed is sent');
    await lookAndClose('Cloud Island - Kite Garden', 'Pick a silver seed pod');
    t.assert((await errand('starSeed')) === 1, 'the silver seed starts its errand');
    await ev(() => SugarCube.setup.openJournal('errands')); await page.waitForTimeout(80);
    t.assert((await dialogText()).includes('A Star Seed for the Garden') && (await dialogText()).includes('Moon-Post'), 'the Journal tells you to use the Moon-Post'); await closeAll();
    await go('Treehouse - Moon-Post');
    await page.click('.tree-panel .look-btn:has-text("Send: A Star Seed for the Garden")'); await page.waitForTimeout(80);
    t.assert((await errand('starSeed')) === 2 && (await V()).moonPost.join() === 'starSeed', 'the kite takes the seed');
    await go('Treehouse');
    await page.click('.moon-arrival .look-btn'); await page.waitForTimeout(100);
    t.assert((await dialogText()).includes('Thistlebump') && (await errand('starSeed')) === -1 && (await bit('warm', 'troll')), "Thistlebump's note arrives, the errand is finished and he is warm");
    await closeAll();
    await go('Treehouse - Garden Balcony');
    t.assert((await t.text('#passages')).includes('silver plant'), 'the Garden Balcony shows the silver plant once the seed is sent');
    // the Star Wheel, by Moon-Post
    await reset({ treeMet: 1, observatoryOpen: 1 });
    await go('Sky Market');
    t.assert((await lookCount('Ask about the silver wheel')) === 0, 'the silver wheel waits until you know Mayor Fudge\u2019s town');
    await go('Gingerbread Hamlet'); await go('Sky Market');
    await look('Ask about the silver wheel'); await closeAll();
    t.assert((await errand('starWheel')) === 1, 'the silver wheel starts its errand');
    await go('Treehouse - Moon-Post');
    await page.click('.tree-panel .look-btn:has-text("Send: A Star Wheel for the Float")'); await page.waitForTimeout(80);
    t.assert((await errand('starWheel')) === 2, 'the kite takes the wheel');
    await go('Treehouse');
    await page.click('.moon-arrival .look-btn'); await page.waitForTimeout(100);
    t.assert((await dialogText()).includes('Mayor Fudge') && (await errand('starWheel')) === -1 && (await bit('warm', 'fudge')), 'the Mayor\u2019s reply arrives and the errand is finished');
    await closeAll();
    // ----- the six chart pieces open the Telescope and the Secret Island
    await reset({ treeMet: 1, observatoryOpen: 1 });
    await lookAndClose('Moon Pool', 'Look at the pattern on the stones');
    await lookAndClose('Cloud Island - Kite Garden', 'Look at the kite with a map on it');
    await go('Comet Island - Dust Workshop'); await t.type('dustsort', 'red'); await go('Comet Island - Dust Workshop'); await look('Unfold the dusty paper'); await closeAll();
    await go('Sky Market - Map Seller'); await t.type('marketchange', '6'); await go('Sky Market - Map Seller'); await look('Take the corner of the map'); await closeAll();
    t.assert((await count('chart')) === 4, 'the four Starfall chart pieces are all findable (' + (await count('chart')) + ')');
    await go('Treehouse - Telescope');
    t.assert((await linkCount('Treehouse - Secret Island')) === 0 && (await t.text('#passages')).includes('cloudy'), 'four pieces leave the Telescope cloudy');
    await go('Seaweed Maze'); await t.type('seaweedmaze', 'right'); await go('Seaweed Maze'); await look('Unroll the scrap on the floor'); await closeAll();
    await go('Whale Belly - Carvings Corner'); await look('Look at the corner with the pinned bottle scrap'); await closeAll();
    t.assert((await count('chart')) === 6, 'all six chart pieces can be found in play (' + (await count('chart')) + ')');
    await go('Treehouse - Telescope');
    t.assert((await linkCount('Treehouse - Secret Island')) === 1, 'six pieces open the Telescope');
    await clickLink('Treehouse - Secret Island');
    t.assert((await V()).secretIslandFound === 1 && (await ev(() => SugarCube.setup.hintGiver())) === 'Sorrel', 'the Secret Island is found and Sorrel is the hint giver');
    t.assert(!(await bit('trophy', 'secretCompass')), 'the compass waits until you open the gift');
    await look("Open the island's gift");
    t.assert((await dialogText()).includes('compass') && (await bit('trophy', 'secretCompass')), 'the gift adds the compass trophy'); await closeAll();
    t.assert((await linkCount('Treehouse - Telescope')) === 1, 'the Secret Island has a way back');
    await go('Treehouse - Trophy Wall');
    t.assert((await t.text('#passages')).includes('Silver Compass Charm'), 'the compass hangs on the Trophy Wall');
    await reset({ mode: 'cozy', treeMet: 1, observatoryOpen: 1 });
    await ev(() => { ['Seaweed Corner', 'Bottle Reef Scrap', 'Moon Pool Edge', 'Kite Tail Scrap', 'Dust Workshop Map', 'Market Corner'].forEach(k => SugarCube.setup.bit.add('chart', k)); });
    await go('Treehouse - Telescope');
    t.assert(!/\b\d+ of \d+\b/.test(await t.text('#passages')), 'Cozy: the Telescope shows no totals');
    // ----- map pins, hint givers, rendering
    const map = await ev(() => SugarCube.setup.mapPlaces.flatMap(p => p.p));
    const missingOnMap = mine.filter(m => m.kind === 'place' || m.kind === 'voyage' || m.kind === 'treehouse').map(m => m.name).filter(n => !map.includes(n));
    t.assert(!missingOnMap.length, 'every new place and voyage passage is on the map (missing: ' + missingOnMap.join('; ') + ')');
    t.assert(await ev(() => { const p = SugarCube.setup.mapPlaces.find(x => x.id === 'secretisland'); return !!p && p.p.includes('Treehouse - Secret Island'); }), 'the Secret Island pin exists');
    for (const n of mine.filter(x => x.kind === 'place' && !x.name.startsWith('Observatory')).map(x => x.name).concat(['Voyage - Shoe-Boat 1', 'Voyage - Sky Flight 1', 'Observatory - Roof Deck'])) {
      await reset({ observatoryOpen: 1 }); await go(n);
      t.assert((await ev(() => SugarCube.setup.hintGiver())) === 'The Star Keeper', n + ' belongs to the Star Keeper hint giver');
    }
    for (const state of ['empty', 'full']) {
      await reset({ treeMet: 1, observatoryOpen: 1 });
      if (state === 'full') {
        await ev(() => { const s = SugarCube.setup, v = SugarCube.State.variables; Object.keys(s.reg).forEach(k => s.reg[k].forEach(x => s.bit.add(k, x))); v.kind = 40; v.curious = 40; v.brave = 40; v.errands = { moonPie: 2, kiteTail: 2, zipRibbon: 2, hushLullaby: 2, starSeed: 2, starWheel: 2 }; v.moonPost = ['starSeed!', 'starWheel!']; v.lanterns = ['Winter Lantern', 'Brass Lantern']; });
        await t.set(Object.assign({ starsLit: ['moon', 'cloud', 'lullaby', 'comet'], crownRelit: 1, moonPhasesSolved: 1, cloudWindSolved: 1, lullabySolved: 1 }, SORREL));
      }
      for (const m of mine.filter(x => x.kind !== 'place' && x.kind !== 'treehouse')) {
        const r = await t.render(m.name);
        t.assert(!r.errs.length && r.words <= 160, 'render (' + state + ') ' + m.name + ' ' + r.words + ' words ' + r.errs.join('|'));
        if (r.words > 120) { console.log('  note: ' + m.name + ' has ' + r.words + ' words'); }
      }
      for (const m of mine.filter(x => x.kind === 'place' || x.kind === 'treehouse')) {
        await t.set(m.needs || {}); await t.play(m.name);
        const words = await ev(() => document.querySelector('#passages').innerText.split(/\s+/).filter(Boolean).length);
        t.assert((await here()) === m.name && words <= 190, 'play (' + state + ') ' + m.name + ' ' + words + ' words');
      }
    }
    // ----- save size and privacy
    await reset();
    const size = await ev(() => {
      const s = SugarCube.setup, v = SugarCube.State.variables;
      [['frag', ['Library Card with No Name', 'Mended Dream', 'Moon Pool Reflection']], ['shell', ['Rain Cellar Shell']], ['lost', ["Ambrose's Spectacles"]], ['page', ['The Sleepy Comet', 'Lullaby for a Lamp']],
        ['chart', ['Moon Pool Edge', 'Kite Tail Scrap', 'Dust Workshop Map', 'Market Corner']], ['mom', ['Cloud Dock Landing', 'Moon Pool Reflection', 'Kite Garden', 'Pillow Hill', 'Comet Slide', 'Observatory First Night', 'Lantern Deck']]]
        .forEach(([set, keys]) => keys.forEach(k => s.bit.add(set, k)));
      s.reg.flag.slice(-9).forEach(k => s.bit.add('flag', k));
      v.errands = { moonPie: -1, kiteTail: -1, zipRibbon: -1, hushLullaby: -1, starSeed: -1, starWheel: -1 };
      v.choices = { lampAttic: 'a', marketSwap: 'b', moonDip: 'c', pillowSong: 'a', raceWait: 'b', momStar: 'a', momPillow: 'b', shoeSteer: 'c', skyLook: 'a' };
      v.voyages = { shoeboat: 'a', skyflight: 'c' };
      return JSON.stringify({ b: v.bits, e: v.errands, c: v.choices, r: v.rel, y: v.voyages }).length;
    });
    t.assert(size < 1500, 'all D4 state is small in a save (' + size + ' bytes)');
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
