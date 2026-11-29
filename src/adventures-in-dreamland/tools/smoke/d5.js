// D5 suite: Everwinter and Tick-Tock Town (src/deep-everwinter.twee, src/deep-ticktock.twee).
// Checks: one click in and back for every new place, both voyages (Observatory hook edits, every choice, the skip links), finds, seven puzzles
// in Cozy and Brave plus one Master box, four choices, six companion moments, eight return visits, the errands (mitten, globes, spring, parade,
// Marco's letter, the book in the snow, two seeds), Sliding Blocks and Lamp Panels scoring, hint givers, map pins, rendering, save size and privacy.
const fs = require('fs');
const path = require('path');
module.exports = {
  name: 'd5',
  async run(t) {
    const { page } = t;
    const V = () => t.vars();
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const here = () => ev(() => SugarCube.State.passage);
    const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'deepen-manifest.json'), 'utf8'));
    const names = new Set();
    for (const file of ['deep-everwinter.twee', 'deep-ticktock.twee']) {
      for (const chunk of fs.readFileSync(path.join(__dirname, '..', '..', 'src', file), 'utf8').split(/^:: /m).slice(1)) {
        const head = chunk.slice(0, chunk.indexOf('\n')).replace(/\s*\{.*\}\s*$/, '');
        const tm = head.match(/\s*\[([^\]]*)\]\s*$/);
        const tags = tm ? tm[1].split(/\s+/) : [];
        if (!tags.includes('script') && !tags.includes('stylesheet')) { names.add((tm ? head.slice(0, tm.index) : head).trim()); }
      }
    }
    const mine = manifest.filter(m => names.has(m.name));
    const SORREL = { sorrelFriendship: 1, sorrelSleeping: 0, sorrelGuardingBoat: 0, sorrelSearching: 0, sorrelDrained: 0, sorrelIslandReunion: 1 };
    const FRESH = {
      bits: {}, rel: {}, errands: {}, choices: {}, kind: 0, curious: 0, brave: 0, voyages: {}, moonPost: [], treeMet: 0,
      deeds: [], stars: 0, starLog: [], clues: [], seedLog: [], dreamSeeds: 0, lanterns: [], mode: 'brave', act: 4, observatoryOpen: 1,
      sorrelFriendship: 0, sorrelSleeping: 1, sorrelGuardingBoat: 0, sorrelSearching: 0, sorrelDrained: 0, endingReached: 0,
      answerState: {}, sorrelIslandReunion: 0, everwinterDone: 0, globesSolved: 0, teachSolved: 0, mayorTalked: 0, marcoReunion: 0, marcoMet: 0, carvelloLetter: 0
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
    await go('Everwinter Village');
    t.assert(!(await ev(() => SugarCube.setup.arcade.unlocked('slideblocks'))) && !(await ev(() => SugarCube.setup.arcade.unlocked('lamppanels'))), 'both new games are locked on a fresh game');
    await reset();
    // ----- manifest, flags, hint regex
    t.assert(mine.length === names.size, 'every D5 passage is in the manifest (' + mine.length + ' of ' + names.size + ')');
    t.assert(names.size >= 75, 'D5 adds at least 75 passages (' + names.size + ')');
    t.assert(await ev(() => {
      const f = SugarCube.setup.reg.flag;
      return ['mitten2', 'hoarfrost2', 'shopkeeper2', 'globeLake', 'globeHill', 'frostSeed', 'cogsby2', 'cogsby3', 'tuppence2', 'marco2', 'marco3', 'springFitted', 'paradeSet', 'gearSeed', 'letterDelivered'].every(k => f.includes(k)) &&
        f.indexOf('journalGuide') === 0 && f.indexOf('treeWelcome') === 1;
    }), 'the new flags are appended to the registry, the old order is untouched');
    t.assert(await ev(() => SugarCube.setup.reg.flag.indexOf('moonBead') < SugarCube.setup.reg.flag.indexOf('mitten2') && SugarCube.setup.reg.seed.includes('mitten')), 'new flags come after the D4 flags, and the mitten seed is registered');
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
    // ----- the voyages: Observatory hook edits, every choice, the skip links, the landing
    for (const { v, door, lantern, arrival, label, choiceKey, traits } of [
      { v: 'Snow Slide', door: 'Snowflake Door', lantern: 'Winter Lantern', arrival: 'Everwinter - Arrival', label: 'snowslide', choiceKey: 'slideLean', traits: ['curious', 'brave', 'kind'] },
      { v: 'Cog Rail', door: 'Gear Door', lantern: 'Brass Lantern', arrival: 'Tick-Tock Town - Arrival', label: 'cograil', choiceKey: 'railPull', traits: ['brave', 'kind', 'curious'] }]) {
      await reset(); await go('Dreamway Observatory');
      t.assert((await linkCount('Voyage - ' + v + ' 1')) === 1 && (await linkCount(arrival)) === 0, door + ' leads to the ' + v + ' voyage, not straight to the realm');
      t.assert(!(await t.text('#passages')).includes(door + ' (lantern lit)'), door + ' is plain when the lantern is dark');
      await reset({ lanterns: [lantern] }); await go('Dreamway Observatory');
      t.assert((await t.text('#passages')).includes(door + ' (lantern lit)') && (await linkCount('Voyage - ' + v + ' 1')) === 1, door + ' says (lantern lit) and still leads to the voyage');
      await reset({ sorrelIslandReunion: 1 }); await go('Dreamway Observatory'); await clickLink('Voyage - ' + v + ' 1');
      t.assert((await V()).voyages[label] === 'begun' && (await t.text('#passages')).includes('Sorrel'), v + ' leg 1 marks the voyage begun and shows Sorrel');
      for (let i = 0; i < 3; i++) {
        const letter = 'abc'[i];
        await reset(); await go('Voyage - ' + v + ' Event');
        t.assert((await page.locator('#passages .choice-btn').count()) === 3, v + ' Event offers three choices');
        await page.locator('#passages .choice-btn').nth(i).click(); await page.waitForTimeout(40);
        t.assert((await V()).choices[choiceKey] === letter && (await V())[traits[i]] >= 1, v + ' option ' + letter + ' is stored and nudges ' + traits[i]);
        await clickLink('Voyage - ' + v + ' Landing');
        t.assert((await V()).voyages[label] === letter && (await linkCount(arrival)) === 1, v + ' Landing records ' + letter + ' and links to ' + arrival);
        await clickLink(arrival);
        t.assert((await here()) === arrival, v + ' Landing leads into the realm');
      }
      await reset(); await go('Voyage - ' + v + ' 1'); await clickLink('Voyage - ' + v + ' Landing');
      t.assert((await V()).voyages[label] === 'done', v + ': the Skip link lands at once and logs a plain entry');
    }
    await reset(); await ev(() => { SugarCube.State.variables.voyages = { snowslide: 'a', cograil: 'c' }; });
    t.assert((await ev(() => SugarCube.setup.voyage.line('snowslide'))).includes('left') && (await ev(() => SugarCube.setup.voyage.line('cograil'))).includes('gears'), 'both voyages have log lines that read from the choice');
    await reset({ treeMet: 1 }); await ev(() => { SugarCube.State.variables.voyages = { snowslide: 'b', cograil: 'a' }; });
    await go('Treehouse - Window Seat');
    t.assert((await page.locator('#passages .voyage-list li').count()) === 2, 'the Window Seat logs both new voyages');
    await look('The Snow Slide'); t.assert((await dialogText()).includes('right'), 'the log entry reads from the choice'); await closeAll();
    // ----- finds
    await reset({ marcoMet: 1 });
    const finds = [
      ['Snowglobe Shop - Workshop Window', 'Look at the globe with the empty chair', 'frag', 'Empty Snowglobe House'],
      ['Gear Gallery - Music Box Room', 'Look at the box with a note tied on', 'frag', 'Music Box Winding Down'],
      ["Marco's Clock Shop - Back Bench", 'Look at the watch on the nail', 'frag', 'Visiting Hours Watch'],
      ['Ticking Park', 'Pick the clock-flower with a shell petal', 'shell', 'Brass Shell'],
      ['Tick-Tock Rooftop Walk', 'Look at the little bird on the chimney', 'page', 'The Clockwork Bird'],
      ['Everwinter - Hush of Snow', 'Catch a flake that is writing on the air', 'page', 'Snow That Wanted to Stay']
    ];
    for (const [host, label, set, key] of finds) {
      const txt = await lookAndClose(host, label);
      t.assert((await bit(set, key)) && txt.length > 40, set + ' found: ' + key);
    }
    t.assert((await count('frag')) === 3 && (await count('page')) === 2 && (await count('shell')) === 1, 'each find is counted once');
    await go('Ticking Park'); await look('Pick the clock-flower with a shell petal'); await closeAll();
    t.assert((await count('shell')) === 1 && (await lookCount('(found)')) >= 1, 'a second look does not count twice');
    await ev(() => SugarCube.setup.openJournal('dreams')); await page.waitForTimeout(80);
    t.assert((await dialogText()).includes('Empty Snowglobe House') && (await dialogText()).includes('Visiting Hours Watch'), 'the Journal lists the new Forgotten Dreams'); await closeAll();
    // ----- puzzles in Cozy and Brave, and what each one opens
    const puzzles = [
      ['hutcount', 'Frozen Lake - Fishing Huts', '6', '11', '9', 'Reach into the hatch', 'lost', "Shopkeeper's Tiny Key"],
      ['colourlight', 'Aurora Hill - Colour Cave', 'blue', 'violet', 'red', 'Pick up the shining shell', 'shell', 'Frost Shell'],
      ['partsort', "Cogsby's Workshop - Spare Parts Yard", '15', '19', '9', 'Look in the little drawer', 'lost', "Cogsby's Key Wheel"],
      ['weatherdials', 'Hoarfrost Hall - Weather Room', 'snow', 'sun', 'rain', null, null, null],
      ['timetable', "Mayor's Hall - Records Room", '8', '60', '9', null, null, null],
      ['parkclocks', 'Ticking Park', '6', '36', '9', null, null, null]
    ];
    for (const [id, host, cozy, brave, wrong, lab, set, key] of puzzles) {
      await reset({ mode: 'cozy' }); await go(host); await t.type(id, wrong);
      t.assert(!(await solved(id)), id + ': a wrong answer is not solved');
      await t.type(id, cozy);
      t.assert(await solved(id), id + ' is solvable in Cozy');
      await reset({ mode: 'brave' }); await go(host);
      if (lab) { t.assert((await lookCount(lab)) === 0, id + ': the find waits for the puzzle'); }
      await t.type(id, brave);
      t.assert(await solved(id), id + ' is solvable in Brave');
      if (lab) {
        await go(host);
        t.assert((await lookCount(lab)) === 1, id + ': solving shows the find');
        await look(lab); await closeAll();
        t.assert(await bit(set, key), id + ': the find is collected (' + key + ')');
      }
    }
    await reset(); await go("Mayor's Hall - Records Room");
    await t.type('timetablemaster', '18');
    t.assert(!(await solved('timetablemaster')), 'the Master question rejects a wrong answer');
    await t.type('timetablemaster', '24');
    t.assert((await solved('timetablemaster')) && ((await V()).starLog || []).includes('master:timetablemaster'), 'the Master question is solvable and earns a star');
    await reset(); await go('Aurora Hill - Colour Cave'); await t.type('colourlight', 'purple');
    t.assert(await solved('colourlight'), 'colourlight accepts purple as well as violet');
    // seeds from the cave and the yard
    await reset(); await go('Aurora Hill - Colour Cave');
    t.assert((await lookCount('Look at the frosty seed pod')) === 0, 'the frosty seed waits for the cave puzzle');
    await t.type('colourlight', 'violet'); await go('Aurora Hill - Colour Cave'); await look('Look at the frosty seed pod'); await closeAll();
    t.assert((await bit('flag', 'frostSeed')) && ((await V()).clues || []).some(c => c.key === 'frostSeed'), 'the frost seed sets its flag and clue');
    await go("Cogsby's Workshop - Spare Parts Yard"); await look('Look at the brass seed pod'); await closeAll();
    t.assert((await bit('flag', 'gearSeed')) && ((await V()).clues || []).some(c => c.key === 'gearSeed'), 'the gear seed sets its flag and clue');
    t.assert(((await V()).errands || {}).trollSeeds == null, 'neither seed touches the trollSeeds errand');
    // small interactions
    for (const [host, label, sel] of [["Mitten's Burrow", 'Try on a very tall hat', '#mb-line'], ['Hot Cocoa Cart', 'Smell the steam', '#hc-line'], ['Snowglobe Shop - Workshop Window', 'Tap on the window glass', '#ww-line'],
      ['Frozen Lake - Skate Shed', 'Lace up a tiny pair of skates', '#ss-line'], ['Aurora Hill - Sledding Ridge', 'Give the sled a tiny push', '#sr-line'], ['Hoarfrost Hall - Kitchen', 'Warm your hands at the stove', '#hk-line'],
      ["Everwinter - Lamplighter's Steps", 'Count the lamps', '#ls-line'], ["Everwinter - Lamplighter's Steps", 'Sit on the tiny stool', '#ls-line2'], ['Tick-Tock Clock Fountain', 'Cup your hands under the water', '#cf-line'],
      ["Lamp Street - Lamplighter's Shed", 'Peek in a jar of wicks', '#lls-line'], ["Marco's Clock Shop - Back Bench", 'Sit on the bench', '#bb-line'], ['Tick-Tock Rooftop Walk', 'Wave at the whole town', '#rw-line'],
      ['Tick-Tock Bakery', 'Tap a dough clock', '#tb-line'], ['Tick-Tock Post Office', 'Look into the round slot', '#po-line']]) {
      await reset({ marcoMet: 1 }); await go(host);
      await page.click('#passages a.macro-link:has-text("' + label + '")'); await page.waitForTimeout(40);
      t.assert((await t.text(sel)).length > 10, host + ': ' + label + ' answers');
    }
    await reset(); await go('Tick-Tock Bakery');
    t.assert(((await V()).clues || []).some(c => c.key === 'bakeryHint'), 'the bakery gives its recipe hint');
    // ----- choices, each option in its own run
    const choices = [
      ['snowmanFace', 'Snowman Row', ['Give it a smile', 'sigh with relief', 'kind'], ['Give it a surprised face', 'learned something wonderful', 'curious'], ['Give it a funny face', 'starts to shake', 'brave']],
      ['lastCocoa', 'Hot Cocoa Cart', ['Drink it', 'cinnamon and snow', 'curious'], ['Share it with Mitten', 'warmest paws', 'kind'], ['Give it to a snowman', 'curl around it', 'brave']],
      ['pendulumStair', 'Clock Tower - Pendulum Stair', ['Step on every tick', 'part of the clock', 'brave'], ['Skip a few', 'off-beat', 'curious'], ['Ride the swing', 'does not seem to mind', 'kind']],
      ['musicTune', 'Gear Gallery - Music Box Room', ['Wind it fast', 'hopping mouse', 'brave'], ['Wind it slow', 'like a yawn', 'kind'], ['Leave it be', 'one soft note', 'curious']]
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
    await reset(); await ev(() => { SugarCube.State.variables.choices = { lastCocoa: 'c' }; }); await go('Snowman Row');
    t.assert((await t.text('#passages')).includes('tiny cup of cocoa'), 'the snowman keeps the cocoa you gave it');
    await reset(); await go('Hot Cocoa Cart'); await page.click('#passages .choice-btn:has-text("Share it with Mitten")'); await page.waitForTimeout(40);
    t.assert(await bit('warm', 'mitten'), 'sharing the cocoa makes Mitten warm');
    // ----- companion moments: present, away, each choice
    await reset(); await go('Snowman Row');
    t.assert((await page.locator('#passages .companion-moment').count()) === 0, 'no moment while Sorrel is asleep or away');
    await reset({ sorrelFriendship: 1, sorrelSleeping: 0, sorrelGuardingBoat: 1 }); await go('Snowman Row');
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
    for (let i = 0; i < 3; i++) {
      const order = ['kind', 'curious', 'brave'];
      await reset(SORREL); await go('Hoarfrost Hall - Kitchen');
      await page.locator('#passages .companion-moment .choice-btn').nth(i).click(); await page.waitForTimeout(40);
      t.assert((await V()).choices.momEmber === 'abc'[i] && (await V())[order[i]] >= 1, 'momEmber option ' + 'abc'[i] + ' nudges ' + order[i]);
    }
    // ----- return visits: gate off, gate on, first and repeat text, one counted visit
    const visits = [
      ['Mitten 2', 'Everwinter Village', 'Tell Mitten about your travels', 'mitten', { lanterns: ['Winter Lantern'] }, { lanterns: ['Winter Lantern', 'Brass Lantern'] }],
      ['Hoarfrost 2', "Everwinter - Warden's Hall", 'Sit with Warden Hoarfrost', 'hoarfrost', { everwinterDone: 0 }, { everwinterDone: 1 }],
      ['Shopkeeper 2', 'Snowglobe Shop', 'Chat with the Shopkeeper again', 'shopkeeper', { globesSolved: 0 }, { globesSolved: 1 }],
      ['Cogsby 2', "Cogsby's Workshop", 'Chat with Cogsby again', 'cogsby', { teachSolved: 0 }, { teachSolved: 1 }],
      ['Cogsby 3', "Cogsby's Workshop", 'Teach Cogsby a joke', 'cogsby', {}, { __flag: 'springFitted' }],
      ['Tuppence 2', "Tick-Tock Town - Mayor's Hall", "Hear the Mayor's new plan", 'tuppence', { mayorTalked: 0 }, { mayorTalked: 1 }],
      ['Marco 2', "Marco's Clock Shop", 'Sit with Marco a while', 'marco', { marcoReunion: 0 }, { marcoReunion: 1 }],
      ['Marco 3', "Marco's Clock Shop", 'Ask what Marco will do about the island', 'marco', { marcoReunion: 1 }, { marcoReunion: 1, __done: 'carvelloLetter' }]
    ];
    const prep = async st => {
      const o = Object.assign({}, st); const fl = o.__flag, dn = o.__done; delete o.__flag; delete o.__done;
      await reset(o);
      if (fl) { await ev(k => SugarCube.setup.bit.add('flag', k), fl); }
      if (dn) { await ev(k => { SugarCube.State.variables.errands[k] = -1; }, dn); }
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
    await prep({ everwinterDone: 1 }); await go("Everwinter - Warden's Hall"); await action('Sit with Warden Hoarfrost');
    t.assert((await dialogText()).includes('scarf') && (await bit('trophy', 'warmScarf')) && (await bit('warm', 'hoarfrost')), 'Hoarfrost visit 2 gives the warm scarf trophy and makes her warm'); await closeAll();
    await prep({ lanterns: ['Winter Lantern', 'Storyteller\u2019s Lantern'] }); await go('Everwinter Village'); await action('Tell Mitten about your travels');
    t.assert((await dialogText()).includes('stories grow') && !(await dialogText()).includes('town of clocks'), 'Mitten visit 2 mentions only the lanterns you lit'); await closeAll();
    // ----- errands, start to finish
    // Mitten's missing mitten (the D1 thread must be at stage 2)
    await reset(); await go("Mitten's Burrow");
    t.assert((await lookCount('Follow the tugging thread')) === 0, 'the mitten look waits for the red thread');
    await reset({ errands: { mittenThread: 2 } }); await go("Mitten's Burrow");
    await look('Follow the tugging thread'); await closeAll();
    t.assert((await errand('mittenThread')) === 3, 'finding the mate moves the thread errand to stage 3');
    await go('Everwinter Village');
    t.assert((await actionCount('Give Mitten the red mitten')) === 1, 'the return action shows at stage 3');
    await ev(() => SugarCube.setup.openJournal('errands')); await page.waitForTimeout(80);
    t.assert((await dialogText()).includes('matching mitten'), 'the Journal shows the new third step'); await closeAll();
    await action('Give Mitten the red mitten');
    t.assert((await errand('mittenThread')) === -1 && (await bit('warm', 'mitten')) && ((await V()).seedLog || []).includes('mitten') && ((await V()).clues || []).some(c => c.key === 'mittenGift'), 'the mitten goes back: errand finished, Mitten warm, a Dream Seed and a clue');
    await closeAll();
    await go('Everwinter Village');
    t.assert((await actionCount('Give Mitten the red mitten')) === 0, 'the return action goes away when done');
    await reset({ errands: { mittenThread: 1 } }); await go('Everwinter Village');
    t.assert((await actionCount('Give Mitten the red mitten')) === 0, 'no return action at stage 1');
    // the three globes
    await reset({ globesSolved: 1 }); await go('Frozen Lake - Fishing Huts');
    t.assert((await lookCount('Set the lake globe')) === 0, 'the lake globe waits until the Shopkeeper has asked');
    await go('Snowglobe Shop'); await action('Chat with the Shopkeeper again'); await closeAll();
    t.assert((await errand('globePlace')) === 1, 'the Shopkeeper starts the globe errand');
    await go('Everwinter Village');
    t.assert((await actionCount('Set the last globe in the Square')) === 0, 'the Square globe waits for the other two');
    await go('Frozen Lake - Fishing Huts'); await look('Set the lake globe on the hut step'); await closeAll();
    t.assert((await errand('globePlace')) === 1 && (await bit('flag', 'globeLake')), 'one globe set, still stage 1');
    await go('Frozen Lake - Fishing Huts');
    t.assert((await lookCount('Set the lake globe')) === 0, 'the lake globe is not offered twice');
    await go('Aurora Hill - Sledding Ridge'); await look('Set the hill globe in the snow'); await closeAll();
    t.assert((await errand('globePlace')) === 2, 'two globes set give stage 2');
    await go('Everwinter Village'); await action('Set the last globe in the Square');
    t.assert((await errand('globePlace')) === -1 && (await bit('warm', 'shopkeeper')), 'the Square globe finishes the errand and the Shopkeeper is warm'); await closeAll();
    await go('Snowglobe Shop - Workshop Window');
    t.assert((await t.text('#passages')).includes('shop glows softly'), 'the Workshop Window shows the glow once the globes are placed');
    // the spring
    await reset({ teachSolved: 1 }); await go("Cogsby's Workshop - Spare Parts Yard");
    t.assert((await lookCount('Dig out a bouncy spring')) === 0, 'the spring waits until Cogsby has asked');
    await go("Cogsby's Workshop"); await action('Chat with Cogsby again'); await closeAll();
    t.assert((await errand('springFit')) === 1, 'Cogsby asks for a spring (stage 1)');
    t.assert((await actionCount("Fit the spring in Cogsby's knee")) === 0 && (await actionCount('Teach Cogsby a joke')) === 0, 'the fitting and the joke wait');
    await go("Cogsby's Workshop - Spare Parts Yard"); await look('Dig out a bouncy spring'); await closeAll();
    t.assert((await errand('springFit')) === 2, 'the spring gives stage 2');
    await go("Cogsby's Workshop"); await action("Fit the spring in Cogsby's knee");
    t.assert((await errand('springFit')) === -1 && (await bit('flag', 'springFitted')) && (await bit('warm', 'cogsby')) && ((await V()).clues || []).some(c => c.key === 'cogsbyGear'), 'the spring is fitted: errand finished, Cogsby warm, a gear kept'); await closeAll();
    await go("Cogsby's Workshop");
    t.assert((await actionCount("Fit the spring in Cogsby's knee")) === 0 && (await actionCount('Teach Cogsby a joke')) === 1, 'the fitting goes away and the joke opens');
    // the parade
    await reset({ mayorTalked: 1 }); await go('Ticking Park');
    t.assert((await lookCount('Set the park clocks together')) === 0, 'the park clocks wait until the Mayor has asked');
    await go("Tick-Tock Town - Mayor's Hall"); await action("Hear the Mayor's new plan"); await closeAll();
    t.assert((await errand('paradeClocks')) === 1, 'the Mayor asks for a parade (stage 1)');
    await go('Ticking Park');
    t.assert((await lookCount('Set the park clocks together')) === 0, 'the clocks wait for the puzzle');
    await t.type('parkclocks', '36'); await go('Ticking Park');
    t.assert((await lookCount('Set the park clocks together')) === 1, 'solving the clocks shows the finish');
    await look('Set the park clocks together');
    t.assert((await errand('paradeClocks')) === -1 && (await bit('flag', 'paradeSet')) && (await bit('warm', 'tuppence')) && ((await V()).clues || []).some(c => c.key === 'paradeBooked'), 'the parade is booked: errand finished, Tuppence warm'); await closeAll();
    // Marco's letter, handed over in person, then Marco's note by Moon-Post
    await reset({ marcoReunion: 1, marcoMet: 1, errands: { carvelloLetter: 1 } }); await ev(() => SugarCube.setup.bit.add('flag', 'letter2'));
    await go("Marco's Clock Shop");
    t.assert((await actionCount("Give Marco Carvello's second letter")) === 1 && (await actionCount('Ask what Marco will do about the island')) === 0, 'the letter action shows and the island question waits');
    await action("Give Marco Carvello's second letter");
    t.assert((await errand('carvelloLetter')) === -1 && (await errand('marcoNote')) === 1 && (await bit('flag', 'letterDelivered')) && (await bit('warm', 'marco')), 'the letter is delivered: errand finished, Marco warm, his note starts'); await closeAll();
    await go("Marco's Clock Shop");
    t.assert((await actionCount("Give Marco Carvello's second letter")) === 0 && (await actionCount('Ask what Marco will do about the island')) === 1, 'the letter goes away and the island question opens');
    await action('Ask what Marco will do about the island');
    t.assert((await dialogText()).includes('I will go') && ((await V()).clues || []).some(c => c.key === 'marcoPlan'), 'Marco decides about the island'); await closeAll();
    await ev(() => { SugarCube.State.variables.treeMet = 1; });
    await go('Treehouse - Moon-Post');
    await page.click('.tree-panel .look-btn:has-text("Send: A Note for Carvello")'); await page.waitForTimeout(80);
    t.assert((await errand('marcoNote')) === 2 && (await V()).moonPost.join() === 'marcoNote', 'the kite takes the note');
    await go('Treehouse');
    await page.click('.moon-arrival .look-btn'); await page.waitForTimeout(100);
    t.assert((await dialogText()).includes('Father') && (await errand('marcoNote')) === -1 && (await bit('warm', 'carvello')), "Carvello's reply arrives, the errand is finished and he is warm"); await closeAll();
    // the letter action does not show if the letter went by Moon-Post, or without the letter
    await reset({ marcoReunion: 1, marcoMet: 1, errands: { carvelloLetter: 2 } }); await ev(() => SugarCube.setup.bit.add('flag', 'letter2')); await go("Marco's Clock Shop");
    t.assert((await actionCount("Give Marco Carvello's second letter")) === 0, 'no letter action after the letter was sent by Moon-Post');
    await reset({ marcoReunion: 1, marcoMet: 1 }); await go("Marco's Clock Shop");
    t.assert((await actionCount("Give Marco Carvello's second letter")) === 0, 'no letter action without a second letter');
    // the book in the snow, by Moon-Post
    await reset({ treeMet: 1 }); await go('Everwinter - Hush of Snow');
    await look('Dig out the book in the snowbank'); await closeAll();
    t.assert((await errand('snowBook')) === 1, 'the snow book starts its errand');
    await go('Everwinter - Hush of Snow');
    t.assert((await lookCount('Dig out the book in the snowbank')) === 0, 'the book is not dug out twice');
    await ev(() => SugarCube.setup.openJournal('errands')); await page.waitForTimeout(80);
    t.assert((await dialogText()).includes('A Book in the Snow') && (await dialogText()).includes('Moon-Post'), 'the Journal tells you to use the Moon-Post'); await closeAll();
    await go('Treehouse - Moon-Post');
    await page.click('.tree-panel .look-btn:has-text("Send: A Book in the Snow")'); await page.waitForTimeout(80);
    t.assert((await errand('snowBook')) === 2, 'the kite takes the book');
    await go('Treehouse');
    await page.click('.moon-arrival .look-btn'); await page.waitForTimeout(100);
    t.assert((await dialogText()).includes('Quill') && (await errand('snowBook')) === -1 && (await bit('warm', 'quill')), "Quill's reply arrives and the errand is finished"); await closeAll();
    // ----- Sliding Blocks
    await reset(); await go('Everwinter Village');
    await go('Frozen Lake');
    t.assert(await ev(() => SugarCube.setup.arcade.unlocked('slideblocks')), 'Sliding Blocks unlocks at the Frozen Lake');
    await go('Frozen Lake - Skate Shed');
    await ev(() => { SugarCube.setup.slideBlocks.forceStart = [1, 2, 3, 4, 5, 6, 7, 0, 8]; });
    await clickLink('Arcade - Sliding Blocks');
    t.assert((await page.locator('#passages .sb-tile').count()) === 9, 'Sliding Blocks shows nine spots');
    await page.click('#passages .sb-tile[data-tile="1"]'); await page.waitForTimeout(30);
    t.assert((await page.getAttribute('#passages .slideblocks', 'data-moves')) === '0' && (await t.text('#passages .sb-msg')).includes('cannot slide'), 'a tile that does not touch the empty spot stays put');
    await page.click('#passages .sb-tile[data-tile="8"]'); await page.waitForTimeout(40);
    t.assert((await page.getAttribute('#passages .slideblocks', 'data-over')) === '1' && (await ev(() => SugarCube.setup.arcade.best('slideblocks', 'brave'))) === 1, 'one slide finishes the near-solved board and records 1 move');
    t.assert((await t.text('#passages .sb-msg')).includes('best so far'), 'a first score is a best');
    await ev(() => { SugarCube.setup.slideBlocks.forceStart = [1, 2, 3, 4, 5, 6, 0, 7, 8]; });
    await page.click('#passages .sb-again'); await page.waitForTimeout(40);
    await page.click('#passages .sb-tile[data-tile="7"]'); await page.click('#passages .sb-tile[data-tile="8"]'); await page.waitForTimeout(40);
    t.assert((await page.getAttribute('#passages .slideblocks', 'data-over')) === '1' && (await ev(() => SugarCube.setup.arcade.best('slideblocks', 'brave'))) === 1, 'a slower game does not replace a better best (lower is better)');
    await ev(() => { SugarCube.setup.slideBlocks.forceStart = null; });
    for (const mode of ['brave', 'cozy']) {
      await reset({ mode }); await go('Arcade - Sliding Blocks');
      for (let n = 0; n < 5; n++) {
        await page.click('#passages .sb-again'); await page.waitForTimeout(20);
        const tiles = (await page.getAttribute('#passages .slideblocks', 'data-tiles')).split(',').map(Number);
        const flat = tiles.filter(x => x), inv = flat.reduce((a, x, i) => a + flat.slice(i + 1).filter(y => y < x).length, 0);
        t.assert(tiles.length === 9 && flat.length === 8 && inv % 2 === 0 && (await page.getAttribute('#passages .slideblocks', 'data-over')) === '0', 'a ' + mode + ' puzzle is shuffled, not solved, and can be solved (inversions ' + inv + ')');
      }
    }
    t.assert(await ev(() => (SugarCube.setup.arcade.games.slideblocks.title === 'Sliding Blocks')), 'Sliding Blocks is in the arcade list');
    // ----- Lamp Panels
    await reset(); await go('Gear Gallery');
    await go('Lamp Street');
    t.assert(await ev(() => SugarCube.setup.arcade.unlocked('lamppanels')), 'Lamp Panels unlocks at Lamp Street');
    await go("Lamp Street - Lamplighter's Shed");
    await ev(() => { SugarCube.setup.lampPanels.forcePresses = [4]; });
    await clickLink('Arcade - Lamp Panels');
    t.assert((await page.locator('#passages .lp-panel').count()) === 9 && (await page.getAttribute('#passages .lamppanels', 'data-lit')) === '101000101', 'forcing press 4 leaves only the four corners lit');
    await page.click('#passages .lp-panel[data-pos="4"]'); await page.waitForTimeout(40);
    t.assert((await page.getAttribute('#passages .lamppanels', 'data-over')) === '1' && (await ev(() => SugarCube.setup.arcade.best('lamppanels', 'brave'))) === 1, 'pressing the same panel again lights everything: 1 press recorded');
    await ev(() => { SugarCube.setup.lampPanels.forcePresses = [0, 8]; });
    await page.click('#passages .lp-again'); await page.waitForTimeout(40);
    await page.click('#passages .lp-panel[data-pos="0"]'); await page.click('#passages .lp-panel[data-pos="8"]'); await page.waitForTimeout(40);
    t.assert((await page.getAttribute('#passages .lamppanels', 'data-over')) === '1' && (await ev(() => SugarCube.setup.arcade.best('lamppanels', 'brave'))) === 1, 'a two-press game finishes and does not replace the better best');
    t.assert((await page.locator('#passages .lp-panel:not([disabled])').count()) === 0, 'panels lock when the board is lit');
    await ev(() => { SugarCube.setup.lampPanels.forcePresses = null; });
    for (const mode of ['brave', 'cozy']) {
      await reset({ mode }); await go('Arcade - Lamp Panels');
      for (let n = 0; n < 5; n++) {
        await page.click('#passages .lp-again'); await page.waitForTimeout(20);
        const lit = await page.getAttribute('#passages .lamppanels', 'data-lit');
        t.assert(lit.length === 9 && lit !== '111111111' && (await page.getAttribute('#passages .lamppanels', 'data-over')) === '0', 'a ' + mode + ' board starts mixed, not all lit (' + lit + ')');
      }
    }
    t.assert((await page.locator('#passages .lp-panel i.fa-lightbulb').count()) === 9, 'every panel has a Font Awesome lightbulb icon (free solid and regular)');
    await reset(); await go('Arcade - Lamp Panels'); await look('How to play');
    t.assert((await dialogText()).includes('Sliding Blocks') && (await dialogText()).includes('Lamp Panels'), 'the Arcade Tips card covers both games'); await closeAll();
    const scores = await ev(() => localStorage.getItem('dreamland.scores.v1') || '');
    t.assert(scores.includes('slideblocks') && scores.includes('lamppanels'), 'both scores live in the device-only score key');
    await reset({ treeMet: 1 }); await ev(() => { SugarCube.State.variables.lanterns = []; }); await go('Treehouse - Arcade Corner');
    t.assert((await t.text('#passages')).includes('Sliding Blocks') && (await t.text('#passages')).includes('Lamp Panels'), 'the Treehouse Arcade Corner lists both games');
    // ----- map pins, hint givers, rendering
    const map = await ev(() => SugarCube.setup.mapPlaces.flatMap(p => p.p));
    const missingOnMap = mine.filter(m => m.kind === 'place' || m.kind === 'voyage' || m.kind === 'arcade').map(m => m.name).filter(n => !map.includes(n));
    t.assert(!missingOnMap.length, 'every new place, arcade and voyage passage is on the map (missing: ' + missingOnMap.join('; ') + ')');
    const winterNames = mine.filter(x => (x.kind === 'place' || x.kind === 'arcade' || x.kind === 'voyage') && /Everwinter|Snow|Hoarfrost|Mitten|Cocoa|Frozen|Aurora|Sliding/.test(x.name)).map(x => x.name);
    const tickNames = mine.filter(x => (x.kind === 'place' || x.kind === 'arcade' || x.kind === 'voyage') && !winterNames.includes(x.name)).map(x => x.name);
    for (const n of winterNames) { await reset({ marcoMet: 1 }); await go(n); t.assert((await ev(() => SugarCube.setup.hintGiver())) === 'Mitten', n + ' belongs to the Mitten hint giver'); }
    for (const n of tickNames) { await reset({ marcoMet: 1 }); await go(n); t.assert((await ev(() => SugarCube.setup.hintGiver())) === 'Cogsby', n + ' belongs to the Cogsby hint giver'); }
    await reset(); await go('Clock Tower - Gear Loft');
    t.assert((await ev(() => SugarCube.setup.hintGiver())) !== 'Cogsby', 'the Upside-Down Island Clock Tower does not use the Cogsby hint giver');
    for (const state of ['empty', 'full']) {
      await reset({ treeMet: 1 });
      if (state === 'full') {
        await ev(() => { const s = SugarCube.setup, v = SugarCube.State.variables; Object.keys(s.reg).forEach(k => s.reg[k].forEach(x => s.bit.add(k, x))); v.kind = 40; v.curious = 40; v.brave = 40; v.errands = { mittenThread: 3, globePlace: 2, springFit: 2, paradeClocks: 1, marcoNote: 2, snowBook: 2, carvelloLetter: 1 }; v.moonPost = ['marcoNote!', 'snowBook!']; v.lanterns = ['Winter Lantern', 'Brass Lantern']; });
        await t.set(Object.assign({ everwinterDone: 1, globesSolved: 1, teachSolved: 1, mayorTalked: 1, marcoReunion: 1, marcoMet: 1 }, SORREL));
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
      [['frag', ['Empty Snowglobe House', 'Music Box Winding Down', 'Visiting Hours Watch']], ['shell', ['Frost Shell', 'Brass Shell']], ['lost', ["Shopkeeper's Tiny Key", "Cogsby's Key Wheel"]], ['page', ['The Clockwork Bird', 'Snow That Wanted to Stay']],
        ['mom', ['Snowman Row', 'Sledding Ridge', 'Hoarfrost Kitchen', 'Clock Fountain', 'Music Box Room', 'Rooftop Walk']]].forEach(([set, keys]) => keys.forEach(k => s.bit.add(set, k)));
      s.reg.flag.slice(-15).forEach(k => s.bit.add('flag', k));
      v.errands = { mittenThread: -1, globePlace: -1, springFit: -1, paradeClocks: -1, marcoNote: -1, snowBook: -1 };
      v.choices = { snowmanFace: 'a', lastCocoa: 'b', pendulumStair: 'c', musicTune: 'a', momEmber: 'b', slideLean: 'c', railPull: 'a' };
      v.voyages = { snowslide: 'a', cograil: 'c' };
      return JSON.stringify({ b: v.bits, e: v.errands, c: v.choices, r: v.rel, y: v.voyages }).length;
    });
    t.assert(size < 1500, 'all D5 state is small in a save (' + size + ' bytes)');
    t.assert((await ev(() => document.cookie)) === '', 'no cookies');
    const keys = await ev(() => Object.keys(localStorage));
    t.assert(keys.every(k => /^SugarCube|^dreamland\.scores\.v1$/.test(k) || /^\S+\.(saves|settings|state)/.test(k) || k.indexOf('Adventures') >= 0 || /^sc\./.test(k)), 'localStorage holds only the game keys: ' + keys.join(', '));
    for (const file of ['deep-everwinter.twee', 'deep-ticktock.twee']) {
      const src = fs.readFileSync(path.join(__dirname, '..', '..', 'src', file), 'utf8');
      t.assert(!/https?:|src=|url\(|<iframe|<img|<video/i.test(src), file + ' has no web addresses, images, videos or iframes');
      const icons = [...src.matchAll(/fa-([a-z-]+)/g)].map(x => x[1]);
      t.assert(icons.every(i => ['lightbulb'].includes(i)), file + ' uses only known free icons (' + [...new Set(icons)].join(', ') + ')');
    }
    // leave a clean page for any suite that runs after this one
    await ev(() => { sessionStorage.clear(); });
    await page.reload();
    await page.waitForSelector('#passages', { timeout: 15000 });
    await page.waitForTimeout(300);
  }
};
