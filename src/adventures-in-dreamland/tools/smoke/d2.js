// D2 suite: Upside-Down Island deepening (src/deep-upside.twee).
// Checks: one click in and one click back for every new place, gated links, the Barrier voyage (full and skipped, all three
// choices, the hook edit), fragments, shells, lost things and story pages, five puzzles in Cozy and Brave plus a Master box,
// four choices (each option), eight return visits, the errands (Spoon, Hour, Hat, Quill's books, Mirror Lens, Upside Seed and
// the Moon-Post Float Flag), Ring Toss (scoring, step mode, High Scores, kept after a reload), map pins, hint givers, rendering, save size.
const fs = require('fs');
const path = require('path');
module.exports = {
  name: 'd2',
  async run(t) {
    const { page } = t;
    const V = () => t.vars();
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const here = () => ev(() => SugarCube.State.passage);
    const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'deepen-manifest.json'), 'utf8'));
    const d2Names = new Set();
    for (const chunk of fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'deep-upside.twee'), 'utf8').split(/^:: /m).slice(1)) {
      const head = chunk.slice(0, chunk.indexOf('\n')).replace(/\s*\{.*\}\s*$/, '');
      const tm = head.match(/\s*\[([^\]]*)\]\s*$/);
      const tags = tm ? tm[1].split(/\s+/) : [];
      if (!tags.includes('script') && !tags.includes('stylesheet')) { d2Names.add((tm ? head.slice(0, tm.index) : head).trim()); }
    }
    const mine = manifest.filter(m => d2Names.has(m.name));
    const FRESH = {
      bits: {}, rel: {}, errands: {}, choices: {}, kind: 0, curious: 0, brave: 0, voyages: {}, moonPost: [], treeMet: 0,
      deeds: [], stars: 0, starLog: [], clues: [], seedLog: [], dreamSeeds: 0, lanterns: [], mode: 'brave', act: 2, observatoryOpen: 0,
      sorrelFriendship: 0, sorrelSleeping: 1, sorrelGuardingBoat: 0, sorrelSearching: 0, sorrelDrained: 0, endingReached: 0,
      answerState: {}, villageGateUnlocked: 0, villageChiefInCage: 1, clockFixed: 0, quillMet: 0, mirrorBookSolved: 0, houseRiddleSolved: 0,
      orchardSolved: 0, unlockHiddenTemple: 0, flipFlopSecondVisit: 0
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
    const FESTIVAL = { clockFixed: 1, villageChiefInCage: 0 };
    // ----- fresh game
    await ev(() => { sessionStorage.clear(); });
    await page.reload();
    await page.waitForSelector('#passages', { timeout: 15000 });
    await page.waitForTimeout(300);
    await go('Topsy Turvy Shore');
    await reset();
    // ----- manifest covers the D2 passages
    t.assert(mine.length === d2Names.size, 'every D2 passage is in the manifest (' + mine.length + ' of ' + d2Names.size + ')');
    t.assert(d2Names.size >= 70, 'D2 adds at least 70 passages (' + d2Names.size + ')');
    t.assert(await ev(() => ['flip3', 'floatFlag', 'bmReturned'].every(k => SugarCube.setup.reg.flag.includes(k)) && SugarCube.setup.reg.flag.indexOf('journalGuide') === 0 && SugarCube.setup.reg.flag.indexOf('tuft2') === 14), 'D2 flags are appended to the flag list (old keys keep their place)');
    // ----- places: one click in, one click back
    for (const m of mine.filter(x => x.kind === 'place')) {
      await reset(m.needs || {});
      if (m.needs && m.needs.answerState) { await t.set({ answerState: m.needs.answerState }); }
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
    // gated nearby links stay hidden until their gate is true
    await reset(); await go('Inverted Windmill');
    t.assert((await linkCount('Windmill - Root Loft')) === 0, 'the Root Loft is hidden until the sails are set');
    await go('Backwards Library');
    t.assert((await linkCount('Library - Ink Cellar')) === 0, 'the Ink Cellar is hidden until Quill is met');
    await go('Clock Tower of Tuesday');
    t.assert((await linkCount('Clock Tower - Gear Loft')) === 0, 'the Gear Loft is hidden until the clock is fixed');
    await go('Weathervane Festival');
    t.assert((await linkCount('Festival Stage')) === 0 && (await linkCount('Festival Snack Tents')) === 0, 'the Stage and the Snack Tents wait for the festival to open');
    // ----- the Barrier voyage: hook edit, full path with each choice, the skip path
    await reset({ sorrelGuardingBoat: 1, villageChiefToldStory: 0 });
    await t.addItem('Topsy Turvy Gumdrops');
    await go('Magical Barrier');
    await action('Eat Topsy Turvy Gumdrops');
    await closeAll();
    t.assert((await here()) === 'Voyage - Barrier Crossing 1', 'eating the gumdrops starts the voyage (now ' + (await here()) + ')');
    t.assert((await t.text('#passages')).includes('Sorrel is watching') && (await ev(() => SugarCube.State.variables.voyages.barrier)) === 'begun', 'leg 1 mentions Sorrel and marks the voyage begun');
    for (const lbl of ['A fish in a scarf', 'A bubble full of music', 'A wave that waves back']) { await page.click('#passages a.macro-link:has-text("' + lbl + '")'); await page.waitForTimeout(40); }
    t.assert((await t.text('#passages')).includes('striped scarf') && (await t.text('#passages')).includes('tiny bells') && (await t.text('#passages')).includes('wave back'), 'the three odd things can be spotted');
    await page.click('#passages a[data-passage="Voyage - Barrier Crossing Event"]'); await page.waitForTimeout(80);
    t.assert((await here()) === 'Voyage - Barrier Crossing Event' && (await page.locator('#passages .choice-btn').count()) === 3, 'the Event offers three choices');
    await page.click('#passages .choice-btn:has-text("Sing back")'); await page.waitForTimeout(60);
    t.assert((await V()).choices.barrierHum === 'b' && (await V()).curious >= 1, 'singing back stores b and nudges curious');
    await page.click('#passages a[data-passage="Voyage - Barrier Crossing Landing"]'); await page.waitForTimeout(80);
    t.assert((await ev(() => SugarCube.State.variables.voyages.barrier)) === 'b' && (await ev(() => SugarCube.setup.voyage.line('barrier'))).includes('sang back'), 'the Landing records the choice and the log line');
    await page.click('#passages a[data-passage="Topsy Turvy Shore"]'); await page.waitForTimeout(80);
    t.assert((await here()) === 'Topsy Turvy Shore' && (await t.text('#passages')).includes('Everything on this island is upside down'), 'the Landing leads to the Shore, which still tells the arrival story');
    for (const [letter, label, trait] of [['a', 'Hold the rail', 'brave'], ['c', 'Close your eyes', 'kind']]) {
      await reset(); await go('Voyage - Barrier Crossing Event');
      await page.click('#passages .choice-btn:has-text("' + label + '")'); await page.waitForTimeout(60);
      t.assert((await V()).choices.barrierHum === letter && (await V())[trait] >= 1, 'barrierHum option ' + letter + ' stores its letter and nudges ' + trait);
    }
    await reset(); await go('Voyage - Barrier Crossing 1');
    await page.click('#passages a[data-passage="Voyage - Barrier Crossing Landing"]'); await page.waitForTimeout(80);
    t.assert((await here()) === 'Voyage - Barrier Crossing Landing' && (await ev(() => SugarCube.State.variables.voyages.barrier)) === 'done', 'Skip the voyage lands at once and logs a plain entry');
    t.assert((await page.locator('#passages a[data-passage="Topsy Turvy Shore"]').count()) === 1, 'the skip path leads to the same Shore');
    // ----- fragments, shells, lost things and story pages
    await reset();
    const finds = [
      ['Library - Reading Ceiling', 'Open the book that ends where it starts', 'frag', 'Backwards Bedtime Story'],
      ['Orchard - Root Cellar', 'Read the seed packet', 'frag', 'Seed Packet Marked Someday'],
      ["Tipple's Back Porch", 'Look at the two cups', 'frag', 'Teacup with Two Names'],
      ['Beach - Rising Tide Pools', 'Lift the humming shell', 'shell', 'Rising Tide Shell'],
      ['Cloud Pond', 'Dip your hand into the cloud', 'lost', "Quill's Bookmark"],
      ['Orchard - Squirrel Hammocks', "Listen to the squirrel's story", 'page', 'The Upside-Down Fox'],
      ["Flip-Flop's Hat Shop", 'Read the paper in the rain hat', 'page', 'A Hat Full of Weather']
    ];
    for (const [host, label, set, key] of finds) {
      const txt = await lookAndClose(host, label);
      t.assert((await bit(set, key)) && txt.length > 40, set + ' found: ' + key);
    }
    t.assert((await count('frag')) === 3 && (await count('shell')) === 1 && (await count('page')) === 2 && (await count('lost')) === 1, 'each find is counted once');
    await go('Cloud Pond'); await look('Dip your hand into the cloud'); await closeAll();
    t.assert((await count('lost')) === 1 && (await page.locator('#passages .look-btn:has-text("(found)")').count()) >= 1, 'a second look does not count twice');
    await ev(() => SugarCube.setup.openJournal('dreams')); await page.waitForTimeout(80);
    const jt = await dialogText();
    t.assert(['Backwards Bedtime Story', 'Seed Packet Marked Someday', 'Teacup with Two Names'].every(n => jt.includes(n)), 'the Journal lists the three new Forgotten Dreams');
    await closeAll();
    // ----- puzzles in Cozy and Brave
    const puzzles = [
      ['tidemarks', 'Upside-Down Beach', '10', '16', '12'],
      ['windmill', 'Inverted Windmill', 'red blue green', 'red blue green gold', 'green blue red'],
      ['signorder', 'Crossroads Signpost Corner', 'orchard festival library', 'shore orchard festival library', 'library festival orchard'],
      ['benchfair', "Elders' Bench", '5', '10', '9'],
      ['rhymestones', "Shaman's Garden - Rhyme Stones", 'far coat', 'far coat bee go', 'coat far']
    ];
    for (const [id, host, cozy, brave, wrong] of puzzles) {
      await reset({ mode: 'cozy' }); await go(host); await t.type(id, wrong);
      t.assert(!(await solved(id)), id + ': a wrong answer is not solved');
      await t.type(id, cozy);
      t.assert(await solved(id), id + ' is solvable in Cozy');
      await reset({ mode: 'brave' }); await go(host); await t.type(id, brave);
      t.assert(await solved(id), id + ' is solvable in Brave');
    }
    await reset(); await t.set({ clockFixed: 1 }); await go('Inverted Windmill');
    await t.type('windmill', 'red blue green gold'); await go('Inverted Windmill');
    t.assert((await linkCount('Windmill - Root Loft')) === 1, 'solving the windmill opens the Root Loft link');
    await reset({ clockFixed: 1 }); await go('Clock Tower - Gear Loft');
    await t.type('hourmath', '24');
    t.assert(!(await solved('hourmath')), 'the Master gear question rejects a wrong answer');
    await t.type('hourmath', '12');
    t.assert((await solved('hourmath')) && ((await V()).deeds || []).some(d => d.key === 'gearLoft'), 'the Master gear question is solvable and earns a deed');
    await reset(); await go('Windmill - Root Loft');
    await page.click('#passages a.macro-link:has-text("Look through the lens")'); await page.waitForTimeout(40);
    t.assert((await t.text('#loft-line')).length > 10, 'the loft lens answers');
    // small interactions throw no errors
    for (const [host, label, sel] of [['Hanging Bridge - Middle Plank', 'Step on the plank', '#plank-line'], ['Upside Well', 'Drop in a pebble', '#well-line'], ['Puddle Mirror', 'Wave at yesterday', '#pm-line'],
      ['Clock Tower - Bell Roof', 'Tap a small bell', '#bell-line'], ["Flip-Flop's Hat Shop", 'Try on the rain hat', '#hat-line'], ['Festival Snack Tents', 'Visit the Pie Tent', '#tent-line'], ['Cloud Pond - Floating Dock', 'Hop three times', '#dock-line']]) {
      await reset(); await go(host);
      await page.click('#passages a.macro-link:has-text("' + label + '")'); await page.waitForTimeout(40);
      t.assert((await t.text(sel)).length > 10, host + ': ' + label + ' answers');
      if (host === 'Festival Snack Tents') { t.assert(((await V()).clues || []).some(c => c.key === 'tentPie'), 'the Pie Tent leaves a recipe clue'); }
    }
    // ----- the four choices, each option in its own run
    const choices = [
      ['graffiti', 'Graffiti Alley', ['Paint a joke', 'silly fish', 'brave'], ['Paint a kind wish', 'bright', 'kind'], ['Paint a question', 'end of up', 'curious']],
      ['ceilingPath', 'Hanging Bridge', ['Walk the underside', 'hand over hand', 'brave'], ['Walk the top, slowly', 'nine of them', 'curious'], ['Help someone cross', 'good egg', 'kind']],
      ['stageFright', 'Festival Stage', ['Sing a song', 'wobbles', 'brave'], ['Hold the curtain', 'thumbs up', 'kind'], ['Cheer from the seats', 'Bravo', 'curious']]
    ];
    for (const [key, host, ...opts] of choices) {
      for (let i = 0; i < 3; i++) {
        const [label, text, trait] = opts[i]; const letter = 'abc'[i];
        await reset(FESTIVAL); await go(host);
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
    await reset(); await go("Tipple's Kitchen");
    t.assert((await page.locator('#passages .choice-btn').count()) === 0, 'the teacake choice waits for the teacake');
    for (const [letter, label, trait, text] of [['a', 'Eat it now', 'curious', 'bit of up'], ['b', 'Share it', 'kind', 'nicest seasoning'], ['c', 'Save it for the trip', 'brave', 'long road']]) {
      await reset(); await ev(() => SugarCube.setup.bit.add('flag', 'tipple2')); await go("Tipple's Kitchen");
      await page.click('#passages .choice-btn:has-text("' + label + '")'); await page.waitForTimeout(60);
      const v = await V();
      t.assert((await t.text('#passages .choice-result')).includes(text) && v.choices.teacake === letter && v[trait] >= 1, 'teacake option ' + letter + ': result, letter and ' + trait + ' nudge');
      if (letter === 'b') { t.assert(await bit('warm', 'tipple'), 'sharing the teacake makes Granny Tipple a warm friend'); }
    }
    // ----- return visits: gate off, gate on, first and repeat text, counter
    const visits = [
      ['Flip-Flop 3', 'Topsy Turvy Shore', "Hear Flip-Flop's newest wisdom", 'flipflop', { flipFlopSecondVisit: 1, orchardSolved: 0 }, { flipFlopSecondVisit: 1, orchardSolved: 1 }],
      ['Mako 2', 'Village Elders', 'Chat with Elder Mako', 'mako', { villageGateUnlocked: 0 }, { villageGateUnlocked: 1 }],
      ['Tavi 2', 'Village Elders', 'Chat with Elder Tavi', 'tavi', { villageGateUnlocked: 0 }, { villageGateUnlocked: 1 }],
      ['Shaman 2', 'Village Shaman', "Listen to the Shaman's new rhyme", 'shaman', { unlockHiddenTemple: 0 }, { unlockHiddenTemple: 1 }],
      ['Shaman 3', 'Village Shaman', 'Ask the Shaman about the Keeper', 'shaman', { villageChiefInCage: 1 }, { villageChiefInCage: 0 }],
      ['Tipple 2', 'Right-Side-Up House', 'Have tea with Granny Tipple', 'tipple', { houseRiddleSolved: 0 }, { houseRiddleSolved: 1 }],
      ['Quill 2', 'Backwards Library', 'Chat with Quill again', 'quill', { mirrorBookSolved: 0 }, { mirrorBookSolved: 1 }],
      ['Pendle 2', 'Clock Tower of Tuesday', 'Chat with Pendle again', 'pendle', { clockFixed: 0 }, { clockFixed: 1 }]
    ];
    for (const [title, host, label, npc, off, on] of visits) {
      await reset(off); await go(host);
      t.assert((await page.locator('.game-actions button:has-text("' + label + '")').count()) === 0, title + ': no action while the gate is closed');
      await reset(on); await go(host);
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
    await reset({ unlockHiddenTemple: 1 }); await go('Village Shaman'); await action("Listen to the Shaman's new rhyme");
    t.assert((await dialogText()).includes('silver door'), 'the Shaman rhyme points ahead to the silver door'); await closeAll();
    await reset({ villageChiefInCage: 0 }); await go('Village Shaman'); await action('Ask the Shaman about the Keeper');
    t.assert((await dialogText()).includes('Keeper') && (await bit('warm', 'shaman')), 'Shaman visit 3 names the Keeper and warms the Shaman'); await closeAll();
    // ----- errands, start to finish
    const chat = async (host, label) => { await go(host); await action(label); await closeAll(); };
    // Granny Tipple's spoon
    await reset({ houseRiddleSolved: 1 });
    await go('Upside Well');
    t.assert((await page.locator('#passages .look-btn:has-text("Reach for the glint")').count()) === 0, 'the spoon is out of reach before the errand');
    await go("Tipple's Kitchen");
    t.assert((await page.locator('#passages .look-btn:has-text("Think about where")').count()) === 0, 'the hunt is hidden before the clue');
    await look('Ask about the empty spoon jar'); await closeAll();
    t.assert((await errand('tippleSpoon')) === 1, 'the spoon errand starts (stage 1)');
    await go("Tipple's Kitchen"); await look('Look at the wet marks'); await closeAll();
    t.assert((await errand('tippleSpoon')) === 2, 'the wet marks give the clue (stage 2)');
    await go("Tipple's Kitchen"); await look('Think about where the spoon went');
    await page.click('#ui-dialog-body a.macro-link:has-text("The Cloud Pond")'); await page.waitForTimeout(40);
    await page.click('#ui-dialog-body a.macro-link:has-text("The Hanging Bridge")'); await page.waitForTimeout(40);
    t.assert((await errand('tippleSpoon')) === 2, 'the wrong places leave the errand at stage 2');
    await page.click('#ui-dialog-body a.macro-link:has-text("The Upside Well")'); await page.waitForTimeout(40);
    t.assert((await errand('tippleSpoon')) === 3, 'the well is the right place (stage 3)');
    await closeAll();
    await go('Upside Well'); await look('Reach for the glint'); await closeAll();
    t.assert(await bit('lost', "Tipple's Spoon"), 'the spoon is found in the well');
    await go("Tipple's Kitchen");
    await action('Return the silver spoon');
    t.assert((await errand('tippleSpoon')) === -1 && (await bit('warm', 'tipple')), 'the spoon goes home: the errand is finished and Granny Tipple is warm');
    await closeAll();
    await go("Tipple's Kitchen");
    t.assert((await page.locator('.game-actions button:has-text("Return the silver spoon")').count()) === 0, 'the return action is gone once the errand is done');
    t.assert(((await V()).starLog || []).includes('errand-tippleSpoon'), 'a finished errand earns a star');
    // Pendle's lost hour (both orders)
    for (const order of ['orchard-first', 'library-first']) {
      await reset({ clockFixed: 1 });
      await chat('Clock Tower of Tuesday', 'Chat with Pendle again');
      t.assert((await errand('hourGone')) === 1, 'the hour errand starts (' + order + ')');
      const a = order === 'orchard-first' ? ['Orchard - Root Cellar', 'Peek into the glowing jar'] : ['Library - Reading Ceiling', 'Pull out the ticking book'];
      const b = order === 'orchard-first' ? ['Library - Reading Ceiling', 'Pull out the ticking book'] : ['Orchard - Root Cellar', 'Peek into the glowing jar'];
      await lookAndClose(a[0], a[1]);
      t.assert((await errand('hourGone')) === 1, 'one piece of the hour keeps the errand at stage 1');
      await lookAndClose(b[0], b[1]);
      t.assert((await errand('hourGone')) === 2, 'both pieces give stage 2 (' + order + ')');
      await go('Clock Tower - Gear Loft'); await look('Pour the two pieces into the jar');
      t.assert((await dialogText()).includes('thirteenth') && (await errand('hourGone')) === -1 && (await bit('warm', 'pendle')), 'Pendle chimes thirteen once and the errand is finished (' + order + ')');
      await closeAll();
    }
    await reset({ clockFixed: 1 }); await lookAndClose('Orchard - Root Cellar', 'Peek into the glowing jar');
    t.assert((await errand('hourGone')) === 0 && !(await bit('flag', 'hourCellar')), 'the glowing jar does nothing before Pendle asks');
    // Flip-Flop's hat
    await reset({ flipFlopSecondVisit: 1, orchardSolved: 1 });
    await chat('Topsy Turvy Shore', "Hear Flip-Flop's newest wisdom");
    t.assert((await errand('hatGone')) === 1, 'Flip-Flop visit 3 starts the hat errand');
    await go('Cloud Pond'); t.assert((await page.locator('#passages .look-btn:has-text("floating hat")').count()) === 1, 'the pond offers the hat once the errand is on');
    await lookAndClose('Orchard - Squirrel Hammocks', 'Look at the hammock on the end');
    t.assert((await errand('hatGone')) === 2, 'the hammock sighting moves the errand to stage 2');
    await lookAndClose('Cloud Pond', 'Look for the floating hat');
    t.assert((await errand('hatGone')) === 3, 'the pond gives the hat (stage 3)');
    await go('Cloud Pond - Floating Dock');
    t.assert((await page.locator('#passages .look-btn:has-text("trail of shells")').count()) === 0, 'the shell trail waits for the hat to go home');
    await lookAndClose("Flip-Flop's Hat Shop", 'Hand Flip-Flop his top hat');
    t.assert((await errand('hatGone')) === -1 && (await bit('warm', 'flipflop')), 'the hat goes home and Flip-Flop is warm');
    await lookAndClose('Cloud Pond - Floating Dock', 'Follow the trail of shells');
    t.assert(await bit('shell', 'Pond Cloud Shell') && (await count('shell')) === 1, 'the secret shell trail gives the Pond Cloud Shell');
    await reset(); await lookAndClose("Flip-Flop's Hat Shop", 'Ask about the empty hook');
    t.assert((await errand('hatGone')) === 1, 'the shop can also start the hat errand');
    // Quill's four books, the blue oak book and the bookmark
    await reset({ mirrorBookSolved: 1, quillMet: 1, errands: { bookOak: 2 } });
    await go('Orchard - Root Cellar');
    t.assert((await page.locator('#passages a.macro-link:has-text("Take the dusty library book")').count()) === 0, 'no book to take before Quill asks');
    await chat('Backwards Library', 'Chat with Quill again');
    t.assert((await errand('quillBooks')) === 1 && (await errand('bookOak')) === -1, 'Quill asks for four books and the blue oak book is returned (bookOak finished)');
    const hide = [['Orchard - Root Cellar', 'Take the dusty library book'], ['Orchard - Squirrel Hammocks', 'Take the book under a pillow'], ['Library - Ink Cellar', 'Take the book from the barrel top'], ['Clock Tower - Bell Roof', 'Take the book from the bell basket']];
    for (let i = 0; i < 4; i++) {
      await go(hide[i][0]);
      await page.click('#passages a.macro-link:has-text("' + hide[i][1] + '")'); await page.waitForTimeout(50);
      t.assert((await errand('quillBooks')) === (i < 3 ? 1 : 2), 'book ' + (i + 1) + ' of 4 taken (errand stage ' + (await errand('quillBooks')) + ')');
    }
    await chat('Backwards Library', 'Chat with Quill again');
    t.assert((await errand('quillBooks')) === -1 && (await bit('warm', 'quill')), 'all four books go back and Quill is warm');
    await reset({ mirrorBookSolved: 1 });
    await lookAndClose('Cloud Pond', 'Dip your hand into the cloud');
    await chat('Backwards Library', 'Chat with Quill again');
    t.assert((await bit('flag', 'bmReturned')) && (await bit('warm', 'quill')), "Quill's bookmark is returned on the visit and she is warm");
    // Mirror Lens and Upside Seed
    await reset();
    await lookAndClose('Gumdrop Tree - Hollow', 'Pick up the little round glass');
    t.assert((await bit('flag', 'mirrorLens')) && (await errand('hollisLens')) >= 1, 'the Mirror Lens is found and the lens errand is on');
    await lookAndClose('Orchard - Squirrel Hammocks', 'Pick up the shiny seed');
    t.assert((await bit('flag', 'hammockSeed')) && ((await V()).clues || []).some(c => c.key === 'hammockSeed'), 'the hammock seed is kept and a clue is added');
    // the float flag goes by Moon-Post
    await reset({ treeMet: 1, observatoryOpen: 1, act: 4, ...FESTIVAL });
    await lookAndClose('Festival Stage - Backstage', 'Take down the pie flag');
    t.assert((await errand('floatFlag')) === 1, 'the pie flag starts the float errand');
    await ev(() => SugarCube.setup.openJournal('errands')); await page.waitForTimeout(80);
    t.assert((await dialogText()).includes('Send it from the Treehouse'), 'the Journal tells you to use the Moon-Post');
    await closeAll();
    await go('Treehouse - Moon-Post');
    await page.click('.tree-panel .look-btn:has-text("Send: A Flag for the Float")'); await page.waitForTimeout(80);
    t.assert((await errand('floatFlag')) === 2 && (await V()).moonPost.join() === 'floatFlag', 'the kite takes the flag');
    await go('Treehouse');
    await page.click('.moon-arrival .look-btn'); await page.waitForTimeout(100);
    t.assert((await dialogText()).includes('PERFECT') && (await errand('floatFlag')) === -1 && (await bit('warm', 'fudge')), "Fudge's reply arrives, the errand is finished and Fudge is warm");
    await closeAll();
    await ev(() => SugarCube.setup.openJournal('errands')); await page.waitForTimeout(80);
    const et = await dialogText();
    t.assert(et.includes('A Flag for the Float'), 'the Journal Errands tab lists the float errand'); await closeAll();
    // ----- Ring Toss
    await reset(FESTIVAL); await go('Weathervane Festival');
    t.assert(await ev(() => SugarCube.setup.arcade.unlocked('ringtoss')), 'Ring Toss unlocks once the Festival is visited');
    await ev(() => { SugarCube.setup.ringToss.stepOverride = 25; });
    await go('Festival Stage');
    await page.click('#passages a[data-passage="Arcade - Ring Toss"]'); await page.waitForTimeout(150);
    t.assert((await page.locator('#passages .ringtoss .rt-cell').count()) === 8, 'Ring Toss shows five lanes and three distances');
    const play = () => ev(() => new Promise(resolve => {
      const box = document.querySelector('#passages .ringtoss');
      const iv = setInterval(() => {
        if (box.getAttribute('data-over') === '1') { clearInterval(iv); resolve(box.getAttribute('data-score')); return; }
        const phase = box.getAttribute('data-phase'), pos = box.getAttribute('data-pos');
        const want = phase === 'aim' ? box.getAttribute('data-lane') : box.getAttribute('data-dist');
        if (pos === want) { box.querySelector('.rt-stop').click(); }
      }, 3);
      setTimeout(() => { clearInterval(iv); resolve('timeout'); }, 25000);
    }));
    const played = await play();
    t.assert(played === '8', 'a scripted Brave round rings 8 of 8 posts (' + played + ')');
    t.assert((await ev(() => SugarCube.setup.arcade.best('ringtoss', 'brave'))) === 8, 'the Brave score is recorded');
    t.assert((await t.text('#passages .rt-status')).includes('All done') && (await page.locator('#passages .rt-again').isVisible()), 'the game ends with a score and Play again');
    await page.click('#passages .rt-again'); await page.waitForTimeout(60);
    t.assert(await page.locator('#passages .rt-stop').isVisible(), 'Play again starts a new round');
    // a wrong throw is gentle; Cozy allows a lane off; step mode needs no timing
    await reset({ mode: 'cozy', ...FESTIVAL });
    await go('Arcade - Ring Toss');
    await page.click('#passages .rt-mode'); await page.waitForTimeout(40);
    t.assert(await page.locator('#passages .rt-move').isVisible(), 'step mode shows the Move button');
    const stepTo = async (key, want) => {
      for (let k = 0; k < 10; k++) {
        if ((await page.getAttribute('#passages .ringtoss', 'data-pos')) === want) { return; }
        await page.click('#passages .rt-move');
      }
    };
    for (let i = 0; i < 6; i++) {
      const lane = parseInt(await page.getAttribute('#passages .ringtoss', 'data-lane'), 10);
      await stepTo('aim', String(lane < 4 ? lane + 1 : lane - 1));
      await page.click('#passages .rt-stop');
      await stepTo('power', await page.getAttribute('#passages .ringtoss', 'data-dist'));
      await page.click('#passages .rt-stop'); await page.waitForTimeout(20);
    }
    t.assert((await page.getAttribute('#passages .ringtoss', 'data-over')) === '1' && (await ev(() => SugarCube.setup.arcade.best('ringtoss', 'cozy'))) === 6, 'a Cozy round in step mode, one lane off each time, rings 6 of 6');
    await t.checkErrors('ring toss');
    await look('How to play');
    t.assert((await dialogText()).includes('Step mode'), 'the rules dialog explains step mode and Cozy'); await closeAll();
    // a miss: wrong distance
    await reset({ mode: 'brave', ...FESTIVAL }); await go('Arcade - Ring Toss');
    await page.click('#passages .rt-mode'); await page.waitForTimeout(40);
    const lane0 = parseInt(await page.getAttribute('#passages .ringtoss', 'data-lane'), 10);
    await stepTo('aim', String(lane0)); await page.click('#passages .rt-stop');
    const dist0 = parseInt(await page.getAttribute('#passages .ringtoss', 'data-dist'), 10);
    await stepTo('power', String((dist0 + 1) % 3)); await page.click('#passages .rt-stop');
    t.assert((await t.text('#passages .rt-msg')).includes('Bonk') && (await page.getAttribute('#passages .ringtoss', 'data-score')) === '0', 'a miss is a gentle bonk and scores nothing');
    // the Arcade Corner and High Scores show it
    await reset({ treeMet: 1, observatoryOpen: 1, mode: 'brave', ...FESTIVAL });
    await go('Treehouse - Arcade Corner');
    t.assert((await t.text('#passages')).includes('Ring Toss'), 'the Arcade Corner lists Ring Toss');
    await page.click('#passages .look-btn:has-text("Play Ring Toss")'); await page.waitForTimeout(150);
    t.assert((await page.locator('#ui-dialog-body .ringtoss').count()) === 1, 'Ring Toss opens from the Arcade Corner');
    await closeAll();
    await ev(() => SugarCube.setup.openPassageDialog('High Scores', 'Dialog - High Scores')); await page.waitForTimeout(80);
    t.assert((await dialogText()).includes('Ring Toss: Cozy 6, Brave 8'), 'High Scores shows the Ring Toss best for each mode (' + (await dialogText()).replace(/\n/g, ' ').slice(0, 120) + ')');
    await closeAll();
    await ev(() => { SugarCube.setup.ringToss.stepOverride = null; });
    await ev(() => { sessionStorage.clear(); });
    await page.reload();
    await page.waitForSelector('#passages', { timeout: 15000 });
    await page.waitForTimeout(300);
    await go('Topsy Turvy Shore');
    t.assert((await ev(() => SugarCube.setup.arcade.best('ringtoss', 'brave'))) === 8, 'the Ring Toss score is still there after a reload');
    // ----- map pins, hint givers, rendering
    const map = await ev(() => SugarCube.setup.mapPlaces.flatMap(p => p.p));
    const missingOnMap = mine.filter(m => m.kind === 'place' || m.kind === 'arcade').map(m => m.name).filter(n => !map.includes(n));
    t.assert(!missingOnMap.length, 'every new place is on the map (missing: ' + missingOnMap.join('; ') + ')');
    for (const n of ['Upside-Down Beach', 'Inverted Windmill', 'Festival Snack Tents', "Shaman's Garden - Rhyme Stones", 'Library - Reading Ceiling']) {
      await reset(FESTIVAL); await go(n);
      const who = await ev(() => SugarCube.setup.hintGiver());
      t.assert(!['Pip', 'The Echo Spirit', 'Mitten', 'Bartholomew', 'Cogsby', 'Wisp', 'The Star Keeper'].includes(who), n + ' hint giver is sensible (' + who + ')');
    }
    for (const state of ['empty', 'full']) {
      await reset({ treeMet: 1, observatoryOpen: 1, act: 4 });
      if (state === 'full') {
        await ev(() => { const s = SugarCube.setup, v = SugarCube.State.variables; Object.keys(s.reg).forEach(k => s.reg[k].forEach(x => s.bit.add(k, x))); v.kind = 40; v.curious = 40; v.brave = 40; v.errands = { quillBooks: -1, tippleSpoon: -1, hourGone: -1, hatGone: -1, floatFlag: -1, hollisLens: 2, trollSeeds: 3, bookOak: -1 }; v.choices = { graffiti: 'a', ceilingPath: 'b', stageFright: 'c', teacake: 'b', barrierHum: 'a' }; });
        await t.set({ sorrelFriendship: 1, sorrelSleeping: 0, villageChiefInCage: 0, clockFixed: 1 });
      }
      for (const m of mine.filter(x => x.kind !== 'place' && x.kind !== 'arcade')) {
        const r = await t.render(m.name);
        t.assert(!r.errs.length && r.words <= 160, 'render (' + state + ') ' + m.name + ' ' + r.words + ' words ' + r.errs.join('|'));
        if (r.words > 120) { console.log('  note: ' + m.name + ' has ' + r.words + ' words'); }
      }
      for (const m of mine.filter(x => x.kind === 'place' || x.kind === 'arcade')) {
        await t.set(m.needs || {}); await t.play(m.name);
        const words = await ev(() => document.querySelector('#passages').innerText.split(/\s+/).filter(Boolean).length);
        t.assert((await here()) === m.name && words <= 160, 'play (' + state + ') ' + m.name + ' ' + words + ' words');
      }
    }
    // ----- save size and privacy
    await reset();
    const size = await ev(() => {
      const s = SugarCube.setup, v = SugarCube.State.variables;
      [['frag', ['Backwards Bedtime Story', 'Seed Packet Marked Someday', 'Teacup with Two Names']], ['shell', ['Rising Tide Shell', 'Pond Cloud Shell']], ['lost', ["Tipple's Spoon", "Quill's Bookmark"]], ['page', ['The Upside-Down Fox', 'A Hat Full of Weather']]]
        .forEach(([set, keys]) => keys.forEach(k => s.bit.add(set, k)));
      s.reg.flag.slice(15).forEach(k => s.bit.add('flag', k));
      v.errands = { quillBooks: -1, tippleSpoon: -1, hourGone: -1, hatGone: -1, floatFlag: -1, hollisLens: 1 };
      v.choices = { graffiti: 'a', ceilingPath: 'b', stageFright: 'c', teacake: 'b', barrierHum: 'a' };
      v.voyages = { barrier: 'a' };
      return JSON.stringify({ b: v.bits, e: v.errands, c: v.choices, r: v.rel, y: v.voyages }).length;
    });
    t.assert(size < 1500, 'all D2 state is small in a save (' + size + ' bytes)');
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
