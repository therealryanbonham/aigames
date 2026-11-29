// D6 suite: Storybook Wood and Emberhollow (src/deep-storybook.twee, src/deep-ember.twee).
// Checks: one click in and back for every new place, both voyages (Observatory hook edits, every choice, the skip links), finds, seven puzzles
// in Cozy and Brave plus one Master box, the choices, seven companion moments, nine return visits, the errands (missing chapter, secret, fourth house,
// Pip's first flame, the wood book, two seeds), the Pip friend state and the Treehouse basket, hint givers, map pins, rendering, save size and privacy.
const fs = require('fs');
const path = require('path');
module.exports = {
  name: 'd6',
  async run(t) {
    const { page } = t;
    const V = () => t.vars();
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const here = () => ev(() => SugarCube.State.passage);
    const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'deepen-manifest.json'), 'utf8'));
    const names = new Set();
    for (const file of ['deep-storybook.twee', 'deep-ember.twee']) {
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
      answerState: {}, sorrelIslandReunion: 0, storyEnding: '', builderOrderSolved: 0, beanCauseSolved: 0, retellSolved: 0, girlMet: 0, cousinsMet: 0, sorrelStoryTold: 0, sorrelStoryAnswer: '', pipFriend: 0, storybookDone: 0, emberDone: 0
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
    await reset();
    // ----- manifest, flags, seeds, hint regex
    t.assert(mine.length === names.size, 'every D6 passage is in the manifest (' + mine.length + ' of ' + names.size + ')');
    t.assert(names.size >= 74, 'D6 adds at least 74 passages (' + names.size + ')');
    t.assert(await ev(() => {
      const f = SugarCube.setup.reg.flag;
      return ['bartholomew2', 'bartholomew3', 'builders2', 'gardener2', 'chatterwing2', 'girl2', 'pip2', 'cinderwing2', 'cousins2', 'chapterPond', 'chapterNook', 'whisperBench', 'pageSeed', 'emberSeed', 'woodBook'].every(k => f.includes(k)) &&
        f.indexOf('journalGuide') === 0 && f.indexOf('treeWelcome') === 1 && f.indexOf('letterDelivered') < f.indexOf('bartholomew2');
    }), 'the new flags are appended after the D5 flags, the old order is untouched');
    t.assert(await ev(() => SugarCube.setup.reg.seed.includes('mitten') && SugarCube.setup.reg.seed.indexOf('chapter') > SugarCube.setup.reg.seed.indexOf('mitten')), 'the chapter seed is appended to the seed list');
    t.assert((await ev(() => SugarCube.setup.pipHere())) === false, 'Pip is not a companion on a fresh game');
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
    // gated places stay hidden until their errand reaches the right step
    await reset(); await go("Builders' Meadow - Tool Shed");
    t.assert((await linkCount("Builders' Meadow - Fourth Little House")) === 0, 'the Fourth Little House is hidden until the hammer is found');
    await reset(); await go("Treehouse - Sorrel's Perch");
    t.assert((await linkCount("Treehouse - Pip's Basket")) === 0, "Pip's Basket is hidden until Pip is your friend");
    // ----- the voyages: Observatory hook edits, every choice, the skip links, the landing
    for (const { v, door, lantern, arrival, label, choiceKey, traits } of [
      { v: 'Page Boat', door: 'Book Door', lantern: 'Storyteller\u2019s Lantern', arrival: 'Storybook Wood - Arrival', label: 'pageboat', choiceKey: 'pageTurn', traits: ['curious', 'brave', 'kind'] },
      { v: 'Ember Wind', door: 'Flame Door', lantern: 'Dragonfire Lantern', arrival: 'Emberhollow - Arrival', label: 'emberwind', choiceKey: 'emberFollow', traits: ['brave', 'kind', 'curious'] }]) {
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
    await reset({ treeMet: 1 }); await ev(() => { SugarCube.State.variables.voyages = { pageboat: 'a', emberwind: 'c' }; });
    t.assert((await ev(() => SugarCube.setup.voyage.line('pageboat'))).includes('page') && (await ev(() => SugarCube.setup.voyage.line('emberwind'))).includes('hum'), 'both voyages have log lines that read from the choice');
    await go('Treehouse - Window Seat');
    t.assert((await page.locator('#passages .voyage-list li').count()) === 2, 'the Window Seat logs both new voyages');
    // ----- finds
    await reset();
    const finds = [
      ['Storybook Wood - Reading Nook', 'Look at the bookmark that sticks out', 'frag', 'Bookmark at To Be Continued'],
      ['Storybook Wood - Margin Path', 'Read the note on the biggest stone', 'frag', 'Margin Note'],
      ['Storybook Wood - Chapter Pond', 'Look at the drawing pinned to the post', 'frag', "Hooded Girl's Drawing"],
      ['Emberhollow - Ash Garden', 'Look at the words written in the ash', 'frag', 'Ash Writing'],
      ["Elder's Den - Story Corner", 'Pick up the warm stone with the handprint', 'frag', 'Warm Stone Handprint'],
      ['Beanstalk Garden - Top Leaf', "Read the writing on the leaf's veins", 'page', 'The Beanstalk Who Stayed Small'],
      ['Gossip Glade - Feather Post', 'Look at the button stuck under a feather', 'lost', "Chatterwing's Silver Button"]
    ];
    for (const [host, label, set, key] of finds) {
      const txt = await lookAndClose(host, label);
      t.assert((await bit(set, key)) && txt.length > 40, set + ' found: ' + key);
    }
    t.assert((await count('frag')) === 5 && (await count('page')) === 1 && (await count('lost')) === 1, 'each find is counted once');
    await go('Emberhollow - Ash Garden'); await look('Look at the words written in the ash'); await closeAll();
    t.assert((await count('frag')) === 5 && (await lookCount('(found)')) >= 1, 'a second look does not count twice');
    await ev(() => SugarCube.setup.openJournal('dreams')); await page.waitForTimeout(80);
    t.assert((await dialogText()).includes('Ash Writing') && (await dialogText()).includes('Margin Note'), 'the Journal lists the new Forgotten Dreams'); await closeAll();
    // ----- puzzles in Cozy and Brave, and what each one opens
    const puzzles = [
      ['indexstairs', 'Storybook Wood - Index Stairs', 'h', 'p', 'z', null, null, null],
      ['pondpages', 'Storybook Wood - Chapter Pond', '12', '20', '9', null, null, null],
      ['seedwish', 'Beanstalk Garden - Seed Shed', '12', '23', '9', 'Look at the Someday seed', 'flag', 'pageSeed'],
      ['marketwarm', 'Emberhollow - Cinder Market', '12', '1', '9', null, null, null],
      ['rockchord', 'Emberhollow - Singing Rocks', 'high', 'high', 'low', 'Pick up the humming shell', 'shell', 'Page Shell'],
      ['cradlerock', 'Egg Shelf - Cradle Room', '8', '24', '9', 'Look at the egg with the little tag', 'frag', 'Egg with No Name']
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
    await reset(); await go('Storybook Wood - Index Stairs'); await t.type('indexstairs', 'p'); await go('Storybook Wood - Index Stairs');
    t.assert(((await V()).clues || []).some(c => c.key === 'indexHint'), 'the Index Stairs leave a Recipe hint in the Journal');
    await reset(); await go('Emberhollow - Cinder Market'); await t.type('marketwarm', '1'); await go('Emberhollow - Cinder Market');
    t.assert(((await V()).clues || []).some(c => c.key === 'cinderToken'), 'the Cinder Market gives its warm token clue');
    await reset(); await go('Emberhollow - Warm Library');
    await t.type('warmlibrary', '18');
    t.assert(!(await solved('warmlibrary')), 'the Master question rejects a wrong answer');
    await t.type('warmlibrary', '6');
    t.assert((await solved('warmlibrary')) && ((await V()).starLog || []).includes('master:warmlibrary'), 'the Master question is solvable and earns a star');
    // small interactions
    for (const [host, label, sel] of [['Storybook Wood - Reading Nook', 'Run a finger along the book spines', '#rn-line'], ['Gossip Glade - Whisper Bench', 'Whisper the word pear', '#wb-line'],
      ['Emberhollow - Overlook', 'Count the rivers', '#ov-line']]) {
      await reset(); await go(host);
      await page.click('#passages a.macro-link:has-text("' + label + '")'); await page.waitForTimeout(40);
      t.assert((await t.text(sel)).length > 10, host + ': ' + label + ' answers');
    }
    // ----- choices, each option in its own run
    const choices = [
      ['bridgeSentence', 'Storybook Wood - Bridge of Sentences', ['A funny wish', 'giggles', 'curious'], ['A true wish', 'steadier', 'kind'], ['A hopeful wish', 'stretches a little farther', 'brave']],
      ['dragonPage', 'Storybook Wood - Reading Nook', ['A gentle, sad ending', 'small ache', 'kind'], ['A silly ending', 'hundred bubbles', 'curious'], ['A brave ending', 'tallest mountain', 'brave']],
      ['stoneSwap', "Builders' Meadow - Tool Shed", ['Trade a stone for a story', 'raced a rainbow', 'curious'], ['Keep both and listen kindly', 'warmer for it', 'kind'], ['Tell a story of your own', 'learned to whistle', 'brave']],
      ['ashTruth', 'Emberhollow - Ash Garden', ['Tell a small truth', 'soft gold', 'kind'], ['Tell a big truth', 'leans against your shoulder', 'brave'], ['Tell a joke', 'giggles', 'curious']],
      ['pipSpot', "Emberhollow - Pip's Nest", ['Let Pip sit in it', 'happy hiss', 'kind'], ['Share it with Pip', 'chin on your knee', 'kind'], ['Lead Pip to a better spot', 'Better!', 'curious']]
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
    await reset(); await go("Emberhollow - Pip's Nest"); await page.click('#passages .choice-btn:has-text("Let Pip sit in it")'); await page.waitForTimeout(40);
    t.assert(await bit('warm', 'pip'), 'giving Pip the warm spot makes him warm');
    // ----- companion moments: present, away, each choice
    await reset(); await go('Storybook Wood - Bridge of Sentences');
    t.assert((await page.locator('#passages .companion-moment').count()) === 0, 'no moment while Sorrel is asleep or away');
    await reset({ sorrelFriendship: 1, sorrelSleeping: 0, sorrelGuardingBoat: 1 }); await go('Egg Shelf - Cradle Room');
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
      const order = ['brave', 'kind', 'curious'];
      await reset(SORREL); await go('Emberhollow - Overlook');
      await page.locator('#passages .companion-moment .choice-btn').nth(i).click(); await page.waitForTimeout(40);
      t.assert((await V()).choices.momOverlook === 'abc'[i] && (await V())[order[i]] >= 1, 'momOverlook option ' + 'abc'[i] + ' nudges ' + order[i]);
    }
    // ----- return visits: gate off, gate on, first and repeat text, one counted visit
    const visits = [
      ['Bartholomew 2', 'Storybook Wood Clearing', 'Ask Bartholomew about a missing chapter', 'bartholomew', { storyEnding: '' }, { storyEnding: 'picnic' }],
      ['Bartholomew 3', 'Storybook Wood Clearing', 'Visit Bartholomew again', 'bartholomew', {}, { __done: 'chapterMissing' }],
      ['Builders 2', "Builders' Meadow", 'Chat with the Builders again', 'builders', { builderOrderSolved: 0 }, { builderOrderSolved: 1 }],
      ['Gardener 2', 'Beanstalk Garden', 'Visit the Gardener again', 'gardener', { beanCauseSolved: 0 }, { beanCauseSolved: 1 }],
      ['Chatterwing 2', 'Gossip Glade', 'Chat with Dame Chatterwing again', 'chatterwing', { retellSolved: 0 }, { retellSolved: 1 }],
      ['Hooded Girl 2', "Gossip Glade - Hooded Girl's Path", 'Sit with the Hooded Girl again', 'hoodedgirl', null, { girlMet: 1 }],
      ['Pip 2', 'Emberhollow Hollow', 'Chat with Pip again', 'pip', { lanterns: [] }, { lanterns: ['Winter Lantern'] }],
      ['Cinderwing 2', "Emberhollow - Elder's Den", 'Sit quietly with Cinderwing', 'cinderwing', { sorrelStoryTold: 0 }, { sorrelStoryTold: 1 }],
      ['Cousins 2', 'Emberhollow Hollow', 'Tease Sorrel with his cousins', 'cousins', { cousinsMet: 0 }, { cousinsMet: 1 }]
    ];
    const prep = async st => {
      const o = Object.assign({}, st); const fl = o.__flag, dn = o.__done; delete o.__flag; delete o.__done;
      await reset(o);
      if (fl) { await ev(k => SugarCube.setup.bit.add('flag', k), fl); }
      if (dn) { await ev(k => { SugarCube.State.variables.errands[k] = -1; }, dn); }
    };
    for (const [title, host, label, npc, off, on] of visits) {
      if (off) { await prep(off); await go(host); t.assert((await actionCount(label)) === 0, title + ': no action while the gate is closed'); }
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
    await prep({ __done: 'chapterMissing' }); await go('Storybook Wood Clearing'); await action('Visit Bartholomew again');
    t.assert((await dialogText()).includes('book plate') && (await bit('trophy', 'bookPlate')), 'Bartholomew visit 3 gives the book plate trophy'); await closeAll();
    for (const [ans, text] of [['kept', 'kept in the heart'], ['honest', 'true things'], ['promise', 'promise']]) {
      await prep({ sorrelStoryTold: 1, sorrelStoryAnswer: ans }); await go("Emberhollow - Elder's Den"); await action('Sit quietly with Cinderwing');
      t.assert((await dialogText()).includes(text) && (await bit('warm', 'cinderwing')), 'Cinderwing visit 2 reads Sorrel\u2019s Story answer (' + ans + ')'); await closeAll();
    }
    await prep({ girlMet: 1 }); await go("Gossip Glade - Hooded Girl's Path"); await action('Sit with the Hooded Girl again');
    t.assert((await dialogText()).includes('pinned it by a pond'), 'the Hooded Girl tells the drawing story before the drawing is found'); await closeAll();
    await prep({ girlMet: 1 }); await ev(() => SugarCube.setup.bit.add('frag', "Hooded Girl's Drawing")); await go("Gossip Glade - Hooded Girl's Path"); await action('Sit with the Hooded Girl again');
    t.assert((await dialogText()).includes('You found it'), 'the Hooded Girl answers differently once the drawing is found'); await closeAll();
    await prep({ cousinsMet: 1, sorrelFriendship: 1, sorrelSleeping: 0, sorrelIslandReunion: 1 }); await go('Emberhollow Hollow'); await action('Tease Sorrel with his cousins');
    t.assert((await dialogText()).includes('teapot') && (await dialogText()).includes('large teapot'), 'the cousins tease Sorrel when he is here'); await closeAll();
    await prep({ cousinsMet: 1 }); await go('Emberhollow Hollow'); await action('Tease Sorrel with his cousins');
    t.assert(!(await dialogText()).includes('large teapot') && (await dialogText()).includes('teapot'), 'the cousins still read well when Sorrel is away'); await closeAll();
    // ----- errands, start to finish
    // the missing chapter, found in either order
    for (const order of [['pond', 'nook'], ['nook', 'pond']]) {
      await reset({ storyEnding: 'picnic' }); await go('Storybook Wood - Reading Nook');
      t.assert((await lookCount('Look behind the lamp')) === 0, 'the chapter page behind the lamp waits for Bartholomew');
      await go('Storybook Wood Clearing'); await action('Ask Bartholomew about a missing chapter'); await closeAll();
      t.assert((await errand('chapterMissing')) === 1, 'Bartholomew starts the chapter errand (stage 1)');
      t.assert((await actionCount('Read the chapter out loud')) === 0, 'the reading waits for both pages');
      for (const where of order) {
        if (where === 'pond') {
          await go('Storybook Wood - Chapter Pond');
          t.assert((await lookCount('Lift the big page from the water')) === 0, 'the pond page waits for the counting puzzle');
          await t.type('pondpages', '20'); await go('Storybook Wood - Chapter Pond');
          await look('Lift the big page from the water'); await closeAll();
        } else {
          await go('Storybook Wood - Reading Nook'); await look('Look behind the lamp'); await closeAll();
        }
        if (where === order[0]) { t.assert((await errand('chapterMissing')) === 1, 'one page found, still stage 1 (' + order.join(' then ') + ')'); }
      }
      t.assert((await errand('chapterMissing')) === 2, 'both pages found give stage 2 (' + order.join(' then ') + ')');
      await go('Storybook Wood Clearing'); await action('Read the chapter out loud');
      t.assert((await errand('chapterMissing')) === -1 && (await bit('warm', 'bartholomew')) && ((await V()).seedLog || []).includes('chapter') && (await bit('trophy', 'chapterReturned')), 'the chapter is read: errand finished, Bartholomew warm, a Dream Seed and a trophy'); await closeAll();
      await go('Storybook Wood Clearing');
      t.assert((await actionCount('Read the chapter out loud')) === 0 && (await actionCount('Visit Bartholomew again')) === 1, 'the reading goes away and the thank-you visit opens');
    }
    // the secret
    await reset({ retellSolved: 1 }); await go('Gossip Glade - Whisper Bench');
    t.assert((await lookCount('Listen at the far end of the bench')) === 0, 'the bench secret waits for Chatterwing');
    await go('Gossip Glade'); await action('Chat with Dame Chatterwing again'); await closeAll();
    t.assert((await errand('secretSaid')) === 1 && (await actionCount('Tell the secret the right way')) === 0, 'Chatterwing asks (stage 1) and the telling waits');
    await go('Gossip Glade - Feather Post');
    t.assert((await lookCount('Read the feather Chatterwing left for you')) === 0, 'the magpie page waits for the finished errand');
    await go('Gossip Glade - Whisper Bench'); await look('Listen at the far end of the bench'); await closeAll();
    t.assert((await errand('secretSaid')) === 2 && (await bit('flag', 'whisperBench')), 'listening at the bench gives stage 2');
    await go('Gossip Glade'); await action('Tell the secret the right way');
    t.assert((await errand('secretSaid')) === -1 && (await bit('warm', 'chatterwing')) && ((await V()).clues || []).some(c => c.key === 'magpieFeather'), 'the secret is said: errand finished, Chatterwing warm, a feather kept'); await closeAll();
    await go('Gossip Glade - Feather Post'); await look('Read the feather Chatterwing left for you'); await closeAll();
    t.assert(await bit('page', "The Magpie's Secret"), 'the Magpie\u2019s Secret page opens after the errand');
    // the fourth house
    await reset({ builderOrderSolved: 1 }); await go("Builders' Meadow - Tool Shed");
    t.assert((await t.text('#passages')).indexOf('Look in the grass behind the shed') < 0, 'the hammer waits for the Builders to ask');
    await go("Builders' Meadow"); await action('Chat with the Builders again'); await closeAll();
    t.assert((await errand('fourthHouse')) === 1, 'the Builders ask for a house (stage 1)');
    await go("Builders' Meadow - Tool Shed");
    await page.click('#passages a.macro-link:has-text("Look in the grass behind the shed")'); await page.waitForTimeout(60);
    t.assert((await errand('fourthHouse')) === 2, 'finding the hammer gives stage 2');
    await go("Builders' Meadow - Tool Shed"); await clickLink("Builders' Meadow - Fourth Little House");
    t.assert((await page.locator('#passages .choice-btn').count()) === 3 && (await lookCount('Hammer in the last nail')) === 0, 'the door choice shows and the last nail waits for it');
    await page.click('#passages .choice-btn:has-text("A round door")'); await page.waitForTimeout(60);
    t.assert((await V()).choices.fourthDoor === 'a', 'the door shape is stored');
    await go("Builders' Meadow - Fourth Little House");
    t.assert((await lookCount('Hammer in the last nail')) === 1, 'choosing a door shows the last nail');
    await look('Hammer in the last nail');
    t.assert((await errand('fourthHouse')) === -1 && (await bit('warm', 'builders')), 'the house is built: errand finished, the Builders are warm'); await closeAll();
    await go("Builders' Meadow - Fourth Little House");
    t.assert((await t.text('#passages')).includes('lamp glows inside'), 'the finished house shows its lamp');
    // Pip's first flame, and Pip as a friend
    await reset({ lanterns: ['Winter Lantern'] }); await go('Trial Grounds - Practice Ring');
    t.assert((await lookCount('Practise a spark with Pip')) === 0 && (await lookCount("Light Pip's small flame")) === 0, 'the Practice Ring waits for Pip to ask');
    await go('Emberhollow Hollow'); await action('Chat with Pip again'); await closeAll();
    t.assert((await errand('firstFlame')) === 1, 'Pip asks for help (stage 1)');
    await go('Trial Grounds - Practice Ring');
    t.assert((await lookCount("Light Pip's small flame")) === 0, 'the flame waits for the practice');
    await look('Practise a spark with Pip'); await closeAll();
    t.assert((await errand('firstFlame')) === 2, 'practice gives stage 2');
    await go('Trial Grounds - Practice Ring'); await look("Light Pip's small flame");
    t.assert((await errand('firstFlame')) === -1 && (await V()).pipFriend === 1 && (await bit('warm', 'pip')), 'the first flame: errand finished, $pipFriend is 1, Pip is warm'); await closeAll();
    t.assert((await ev(() => SugarCube.setup.pipHere())) === true, 'setup.pipHere() is true once the errand ends');
    await go('Trial Grounds - Practice Ring');
    t.assert((await t.text('#passages')).includes('scorch mark'), 'the Practice Ring shows the proud scorch mark afterwards');
    await ev(() => { SugarCube.State.variables.treeMet = 1; SugarCube.State.variables.observatoryOpen = 1; });
    await go("Treehouse - Sorrel's Perch"); await clickLink("Treehouse - Pip's Basket");
    t.assert((await t.text('#passages')).includes('Pip') && (await ev(() => SugarCube.setup.hintGiver())) === 'Sorrel', "Pip's Basket opens in the Treehouse with Sorrel as hint giver");
    await clickLink('Treehouse');
    // the book in the wood, by Moon-Post
    await reset({ treeMet: 1 }); await go('Storybook Wood - Reading Nook');
    await look('Check the shelf for an overdue book'); await closeAll();
    t.assert((await errand('woodBook')) === 1 && (await bit('flag', 'woodBook')), 'the wood book starts its errand');
    await go('Storybook Wood - Reading Nook');
    t.assert((await lookCount('Check the shelf for an overdue book')) === 0, 'the book is not taken twice');
    await ev(() => SugarCube.setup.openJournal('errands')); await page.waitForTimeout(80);
    t.assert((await dialogText()).includes('A Book in the Wood') && (await dialogText()).includes('Moon-Post'), 'the Journal tells you to use the Moon-Post'); await closeAll();
    await go('Treehouse - Moon-Post');
    await page.click('.tree-panel .look-btn:has-text("Send: A Book in the Wood")'); await page.waitForTimeout(80);
    t.assert((await errand('woodBook')) === 2, 'the kite takes the book');
    await go('Treehouse');
    await page.click('.moon-arrival .look-btn'); await page.waitForTimeout(100);
    t.assert((await dialogText()).includes('Quill') && (await errand('woodBook')) === -1 && (await bit('warm', 'quill')), "Quill's reply arrives and the errand is finished"); await closeAll();
    // seeds from the seed shed and the ash garden
    await reset(); await go('Emberhollow - Ash Garden');
    t.assert((await lookCount('Look at the glowing seed pod')) === 0, 'the glowing seed waits for a true word');
    await page.click('#passages .choice-btn:has-text("Tell a joke")'); await page.waitForTimeout(40); await go('Emberhollow - Ash Garden');
    t.assert((await lookCount('Look at the glowing seed pod')) === 0, 'a joke does not wake the seed');
    await reset(); await go('Emberhollow - Ash Garden'); await page.click('#passages .choice-btn:has-text("Tell a small truth")'); await page.waitForTimeout(40);
    await go('Emberhollow - Ash Garden'); await look('Look at the glowing seed pod'); await closeAll();
    t.assert((await bit('flag', 'emberSeed')) && ((await V()).clues || []).some(c => c.key === 'emberSeed') && ((await V()).errands || {}).trollSeeds == null, 'the ember seed sets its flag and clue and leaves trollSeeds alone');
    await reset(); await go('Beanstalk Garden - Seed Shed'); await t.type('seedwish', '23'); await go('Beanstalk Garden - Seed Shed'); await look('Look at the Someday seed'); await closeAll();
    t.assert(((await V()).clues || []).some(c => c.key === 'pageSeed') && ((await V()).errands || {}).trollSeeds == null, 'the page seed sets its clue and leaves trollSeeds alone');
    // ----- map pins, hint givers, rendering
    const map = await ev(() => SugarCube.setup.mapPlaces.flatMap(p => p.p));
    const missingOnMap = mine.filter(m => m.kind === 'place' || m.kind === 'voyage').map(m => m.name).filter(n => !map.includes(n));
    t.assert(!missingOnMap.length, 'every new place and voyage passage is on the map (missing: ' + missingOnMap.join('; ') + ')');
    const emberNames = mine.filter(x => (x.kind === 'place' || x.kind === 'voyage') && /Ember|Cinder|Trial Grounds|Elder|Cradle|Singing/.test(x.name)).map(x => x.name);
    const bookNames = mine.filter(x => (x.kind === 'place' || x.kind === 'voyage') && x.kind !== 'treehouse' && !emberNames.includes(x.name)).map(x => x.name);
    for (const n of emberNames) { await reset(); await go(n); t.assert((await ev(() => SugarCube.setup.hintGiver())) === 'Pip', n + ' belongs to the Pip hint giver'); }
    for (const n of bookNames) { await reset(); await go(n); t.assert((await ev(() => SugarCube.setup.hintGiver())) === 'Bartholomew', n + ' belongs to the Bartholomew hint giver'); }
    for (const state of ['empty', 'full']) {
      await reset({ treeMet: 1 });
      if (state === 'full') {
        await ev(() => { const s = SugarCube.setup, v = SugarCube.State.variables; Object.keys(s.reg).forEach(k => s.reg[k].forEach(x => s.bit.add(k, x))); v.kind = 40; v.curious = 40; v.brave = 40; v.errands = { chapterMissing: 2, secretSaid: 2, fourthHouse: 2, firstFlame: 2, woodBook: 2 }; v.choices = { dragonPage: 'a', pipSpot: 'b', ashTruth: 'a', fourthDoor: 'c' }; v.pipFriend = 1; });
        await t.set(Object.assign({ storyEnding: 'sail', builderOrderSolved: 1, beanCauseSolved: 1, retellSolved: 1, girlMet: 1, cousinsMet: 1, sorrelStoryTold: 1, sorrelStoryAnswer: 'kept' }, SORREL));
      }
      for (const m of mine.filter(x => x.kind !== 'place')) {
        const r = await t.render(m.name);
        t.assert(!r.errs.length && r.words <= 160, 'render (' + state + ') ' + m.name + ' ' + r.words + ' words ' + r.errs.join('|'));
        if (r.words > 120) { console.log('  note: ' + m.name + ' has ' + r.words + ' words'); }
      }
      for (const m of mine.filter(x => x.kind === 'place')) {
        await t.set(m.needs || {}); await t.play(m.name);
        const words = await ev(() => document.querySelector('#passages').innerText.split(/\s+/).filter(Boolean).length);
        t.assert((await here()) === m.name && words <= 190, 'play (' + state + ') ' + m.name + ' ' + words + ' words');
      }
    }
    // ----- save size and privacy
    await reset();
    const size = await ev(() => {
      const s = SugarCube.setup, v = SugarCube.State.variables;
      [['frag', ['Bookmark at To Be Continued', 'Margin Note', "Hooded Girl's Drawing", 'Ash Writing', 'Warm Stone Handprint', 'Egg with No Name']], ['shell', ['Page Shell']], ['lost', ["Chatterwing's Silver Button"]],
        ['page', ['The Beanstalk Who Stayed Small', "The Magpie's Secret"]], ['mom', ['Bridge of Sentences', 'Beanstalk Top Leaf', 'Margin Path', 'Singing Rocks', "Pip's Nest", 'Cradle Room', 'Emberhollow Overlook']]].forEach(([set, keys]) => keys.forEach(k => s.bit.add(set, k)));
      s.reg.flag.slice(-15).forEach(k => s.bit.add('flag', k));
      v.errands = { chapterMissing: -1, secretSaid: -1, fourthHouse: -1, firstFlame: -1, woodBook: -1 };
      v.choices = { bridgeSentence: 'a', dragonPage: 'b', stoneSwap: 'c', ashTruth: 'a', pipSpot: 'b', fourthDoor: 'a', momOverlook: 'c', pageTurn: 'a', emberFollow: 'b' };
      v.voyages = { pageboat: 'a', emberwind: 'c' };
      return JSON.stringify({ b: v.bits, e: v.errands, c: v.choices, r: v.rel, y: v.voyages }).length;
    });
    t.assert(size < 1700, 'all D6 state is small in a save (' + size + ' bytes)');
    t.assert((await ev(() => document.cookie)) === '', 'no cookies');
    const keys = await ev(() => Object.keys(localStorage));
    t.assert(keys.every(k => /^SugarCube|^dreamland\.scores\.v1$/.test(k) || /^\S+\.(saves|settings|state)/.test(k) || k.indexOf('Adventures') >= 0 || /^sc\./.test(k)), 'localStorage holds only the game keys: ' + keys.join(', '));
    for (const file of ['deep-storybook.twee', 'deep-ember.twee']) {
      const src = fs.readFileSync(path.join(__dirname, '..', '..', 'src', file), 'utf8');
      t.assert(!/https?:|src=|url\(|<iframe|<img|<video|<audio/i.test(src), file + ' has no web addresses, images, videos, audio or iframes');
      t.assert(!/fa-[a-z]/.test(src), file + ' uses no icons, so no Font Awesome names to check');
      t.assert(!new RegExp('\\b' + 'Pu' + 'ff' + '\\b').test(src), file + ' never uses the old dragon name');
    }
    // leave a clean page for any suite that runs after this one
    await ev(() => { sessionStorage.clear(); });
    await page.reload();
    await page.waitForSelector('#passages', { timeout: 15000 });
    await page.waitForTimeout(300);
  }
};
