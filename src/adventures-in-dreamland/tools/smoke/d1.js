// D1 suite: Act I base game and Candy Kingdom deepening (src/deep-act1.twee, src/deep-candy.twee).
// Checks: one click in and one click back for every new place, the four Forgotten Dreams, shells, drawings and recipes,
// the three companion moments (here, away, choice), each option of all six choices, the ten return visits (gate off, gate on,
// first and repeat text, visit counter), every errand walked from start to finish (both orders for the wheel), the Journal,
// the Cloud Hop game (both modes, step mode, score kept after a reload, High Scores), map pins, hint givers, save size.
const fs = require('fs');
const path = require('path');
module.exports = {
  name: 'd1',
  async run(t) {
    const { page } = t;
    const V = () => t.vars();
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const here = () => ev(() => SugarCube.State.passage);
    const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'deepen-manifest.json'), 'utf8'));
    const d1Names = new Set();
    for (const f of ['deep-act1.twee', 'deep-candy.twee']) {
      for (const chunk of fs.readFileSync(path.join(__dirname, '..', '..', 'src', f), 'utf8').split(/^:: /m).slice(1)) {
        const head = chunk.slice(0, chunk.indexOf('\n')).replace(/\s*\{.*\}\s*$/, '');
        const tm = head.match(/\s*\[([^\]]*)\]\s*$/);
        const tags = tm ? tm[1].split(/\s+/) : [];
        if (!tags.includes('script') && !tags.includes('stylesheet')) { d1Names.add((tm ? head.slice(0, tm.index) : head).trim()); }
      }
    }
    const mine = manifest.filter(m => d1Names.has(m.name));
    const FRESH = {
      bits: {}, rel: {}, errands: {}, choices: {}, kind: 0, curious: 0, brave: 0, voyages: {}, moonPost: [], treeMet: 0,
      deeds: [], stars: 0, starLog: [], clues: [], seedLog: [], dreamSeeds: 0, lanterns: [], mode: 'brave', act: 1, observatoryOpen: 0,
      sorrelFriendship: 0, sorrelSleeping: 1, sorrelGuardingBoat: 0, sorrelSearching: 0, sorrelDrained: 0, endingReached: 0,
      trades: [], hamletTalked: [], answerState: {}, journalTutorial: 0, trollFriend: 0, cookieRewardGiven: 0, treatBasket: 0
    };
    const FRIEND = { sorrelFriendship: 1, sorrelSleeping: 0, sorrelGuardingBoat: 0, sorrelSearching: 0, sorrelDrained: 0 };
    async function reset(extra) { await t.set(Object.assign({}, FRESH, extra || {})); await ev(() => { const v = SugarCube.State.variables; v.bits = {}; }); }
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
    async function addLantern() { await t.addItem('Lantern'); }
    // ----- fresh game
    await ev(() => { sessionStorage.clear(); });
    await page.reload();
    await page.waitForSelector('#passages', { timeout: 15000 });
    await page.waitForTimeout(300);
    await go('Lollipop Forest - Cave Entrance');
    await reset();
    // ----- manifest covers the D1 passages
    t.assert(mine.length === d1Names.size, 'every D1 passage is in the manifest (' + mine.length + ' of ' + d1Names.size + ')');
    t.assert(d1Names.size >= 90, 'D1 adds at least 90 passages (' + d1Names.size + ')');
    // ----- the game is locked until the meadow is seen
    t.assert(!(await ev(() => SugarCube.setup.arcade.unlocked('cloudhop'))), 'Cloud Hop is locked before the meadow is visited');
    // ----- places: one click in, one click back
    for (const m of mine.filter(x => x.kind === 'place')) {
      await reset(Object.assign({}, FRIEND, m.needs || {}));
      await addLantern();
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
      if (m.name === 'Meadow Cloud Swing') { t.assert(await ev(() => SugarCube.setup.d1Flag('cloudSwing')), 'the swing unlocks Cloud Hop'); }
      t.assert((await page.locator(backSel).count()) >= 1, m.name + ' has a way back (' + m.back + ')');
      if (await page.locator(backSel).count()) {
        await page.click(backSel);
        await page.waitForFunction(n => SugarCube.State.passage === n, m.back, { timeout: 5000 }).catch(() => {});
        await t.checkErrors('back to ' + m.back);
        t.assert((await here()) === m.back, 'back at ' + m.back + ' (now ' + (await here()) + ')');
      }
    }
    // gated nearby links stay hidden until their gate is true
    await reset(); await addLantern(); await go('Large Cavern');
    t.assert((await page.locator('#passages a[data-passage="Sorrel\'s Pantry"]').count()) === 0, "Sorrel's Pantry is hidden before the friendship");
    await go('Candy Cane Lane');
    t.assert((await page.locator('#passages a[data-passage="Scout Lookout"]').count()) === 0, 'Scout Lookout is hidden in act 1');
    await go('Sugarplum Market');
    t.assert((await page.locator('#passages a[data-passage="Marzipan\'s Rooftop Garden"]').count()) === 0, 'the Rooftop Garden is hidden before the Journal lesson');
    // ----- fragments: one look in each of four places, counted once, shown in the Journal
    const frags = [['Sticky Puddle Glade', 'Listen to the biggest puddle', 'Half a Lullaby'], ['Cave Chimney Ledge', 'Pick up the scrap of paper', 'Unfinished Drawing'],
      ['Sugarplum Bakery - Back Room', 'Read the letter on the table', 'Letter Never Sent'], ['Licorice Bridge - Underside', 'Pick up the grey button', 'Button in the Dark']];
    await reset();
    for (const [host, label, key] of frags) {
      const txt = await lookAndClose(host, label);
      t.assert((await bit('frag', key)) && txt.length > 40, 'fragment found: ' + key);
    }
    t.assert((await count('frag')) === 4, 'four fragments counted');
    await go('Sticky Puddle Glade'); await look('Listen to the biggest puddle');
    t.assert((await dialogText()).length > 40, 'the look dialog opens again');
    await closeAll();
    t.assert((await count('frag')) === 4 && (await page.locator('#passages .look-btn:has-text("(found)")').count()) === 1, 'a second look is not counted twice and the button says found');
    await ev(() => SugarCube.setup.openJournal('dreams')); await page.waitForTimeout(80);
    const jt = await dialogText();
    t.assert(['Half a Lullaby', 'Unfinished Drawing', 'Letter Never Sent', 'Button in the Dark'].every(n => jt.includes(n)), 'the Journal lists all four Forgotten Dreams');
    await closeAll();
    // ----- shells, drawings, recipes
    await reset(Object.assign({}, FRIEND)); await addLantern();
    await lookAndClose('Cave Echo Pool', 'Lift the shell from the water');
    await lookAndClose('Tide Pools', 'Lift the humming shell');
    await lookAndClose('Glowworm Nook', 'Look at the chalk on the ceiling');
    await lookAndClose("Sorrel's Pantry", 'Look behind the shelf');
    await lookAndClose('Crystal Hall - Whisper Alcove', 'Listen to the carved wall');
    t.assert((await count('shell')) === 2 && (await count('draw')) === 3, 'two shells and three drawings found (' + (await count('shell')) + ', ' + (await count('draw')) + ')');
    // jam jar puzzle (Brave), then the recipe card
    await reset();
    await go('Jam Jar Cellar');
    t.assert((await page.locator('#passages .look-btn:has-text("recipe card")').count()) === 0, 'the recipe card is hidden until the jars are matched');
    await t.type('jamjars', 'apricot plum strawberry');
    t.assert(!(await ev(() => SugarCube.setup.solved('jamjars'))), 'a wrong jar order is not solved');
    await t.type('jamjars', 'apricot strawberry plum');
    t.assert(await ev(() => SugarCube.setup.solved('jamjars')), 'the jam jars are solvable');
    await go('Jam Jar Cellar');
    await look('Pick up the recipe card'); await closeAll();
    t.assert(await bit('recipe', 'Jelly Jam'), 'Jelly Jam recipe card found');
    // Cozy answers
    await reset({ mode: 'cozy' });
    await go('Jam Jar Cellar'); await t.type('jamjars', 'apricot strawberry');
    t.assert(await ev(() => SugarCube.setup.solved('jamjars')), 'the jam jars are solvable in Cozy (2 jars)');
    await go('Gumdrop Orchard'); await t.type('candypattern', 'red');
    t.assert(await ev(() => SugarCube.setup.solved('candypattern')), 'the gumdrop pattern is solvable in Cozy');
    await go('Icicle Chime Bank'); await t.type('icicletune', 'mid high low');
    t.assert(await ev(() => SugarCube.setup.solved('icicletune')), 'the icicle tune is solvable in Cozy');
    await reset();
    await go('Gumdrop Orchard'); await t.type('candypattern', 'blue');
    t.assert(await ev(() => SugarCube.setup.solved('candypattern')), 'the gumdrop pattern is solvable in Brave');
    await go('Icicle Chime Bank'); await t.type('icicletune', 'low mid high mid');
    t.assert(await ev(() => SugarCube.setup.solved('icicletune')), 'the icicle tune is solvable in Brave');
    // small interactions throw no errors
    await reset(); await addLantern();
    await go('Sprinkle Clearing');
    for (let i = 0; i < 5; i++) { await page.click('#passages a.macro-link:has-text("Catch a sprinkle")'); await page.waitForTimeout(40); }
    t.assert((await t.text('#passages')).includes('top it all off'), 'five sprinkles tell the joke');
    await go('Purple Pouch Hollow');
    await page.click('#passages a.macro-link:has-text("Read the first tag")'); await page.waitForTimeout(40);
    await page.click('#passages a.macro-link:has-text("Peek at the answer")'); await page.waitForTimeout(40);
    t.assert((await t.text('#passages')).includes('A clock!'), 'a pouch riddle reveals its answer');
    await go('Hamlet Well'); await page.click('#passages a.macro-link:has-text("Say “moon”")'); await page.waitForTimeout(40);
    t.assert((await t.text('#passages')).includes('oon... on'), 'the well sings the word back');
    await go('Market Fountain'); await page.click('#passages a.macro-link:has-text("Toss in a pebble")'); await page.waitForTimeout(40);
    t.assert((await t.text('#fountain-line')).length > 10, 'the fountain tells a rumor');
    await go('Glowworm Nook'); await page.click('#passages a.macro-link:has-text("Find a shape")'); await page.waitForTimeout(40);
    t.assert((await t.text('#glow-line')).length > 5, 'the glowworms show a shape');
    // ----- companion moments
    await reset(FRIEND); await addLantern();
    await go('Cave Echo Pool');
    t.assert((await page.locator('.companion-moment').count()) === 1 && (await page.locator('.companion-moment .choice-btn').count()) === 3, 'Cave Echo Pool: Sorrel is here with a three-way choice');
    t.assert(!(await bit('mom', 'Cave Echo Pool')), 'the moment waits for the choice before it is marked seen');
    const before = await here();
    await page.click('.companion-moment .choice-btn:has-text("Ask about the boy")'); await page.waitForTimeout(80);
    const v1 = await V();
    t.assert((await here()) === before && v1.choices.momCave === 'c' && v1.curious >= 1 && (await bit('mom', 'Cave Echo Pool')), 'the choice is stored (momCave = c), nudges curious, marks the moment seen, no navigation');
    t.assert((await t.text('.companion-moment')).includes('sing it ugly'), 'the result text shows in place');
    await go('Cave Echo Pool');
    t.assert((await page.locator('.companion-moment').count()) === 0, 'a seen moment does not show again');
    for (const [letter, label] of [['a', 'Tease him'], ['b', 'Cheer him on']]) {
      await reset(FRIEND); await addLantern(); await go('Cave Echo Pool');
      await page.click('.companion-moment .choice-btn:has-text("' + label + '")'); await page.waitForTimeout(60);
      t.assert((await V()).choices.momCave === letter, 'momCave option ' + letter + ' stores its letter');
    }
    for (const [letter, label] of [['a', 'Wish to know'], ['b', 'Wish for everyone'], ['c', 'Wish to be brave']]) {
      await reset(FRIEND); await addLantern(); await go('Glowworm Nook');
      await page.click('.companion-moment .choice-btn:has-text("' + label + '")'); await page.waitForTimeout(60);
      t.assert((await V()).choices.momGlow === letter && (await bit('mom', 'Glowworm Nook')), 'momGlow option ' + letter + ' stores its letter and marks the moment');
    }
    await reset(FRIEND); await go("Sorrel's Pantry");
    t.assert((await page.locator('.companion-moment').count()) === 1 && (await bit('mom', 'Pantry Shelf')), 'Pantry moment shows once and is marked at once (no choice)');
    t.assert((await t.text('.companion-moment')).includes('teaspoon'), 'the Pantry moment has its quiet joke');
    // away: the two away rules and asleep
    for (const away of [{ sorrelGuardingBoat: 1, sorrelReunion: 0 }, { sorrelSearching: 1, sorrelIslandReunion: 0 }, { sorrelSleeping: 1 }, { sorrelFriendship: 0 }]) {
      await reset(Object.assign({}, FRIEND, away)); await addLantern(); await go('Glowworm Nook');
      t.assert(!(await page.locator('.companion-moment').count()) && !(await bit('mom', 'Glowworm Nook')), 'Sorrel away ' + JSON.stringify(away) + ': no moment, and it stays unseen');
    }
    // ----- the six choices, each option in its own run
    const choices = [
      ['shareSweet', 'Pink Picnic Rock', ['Share it with the mouse', 'taste bigger', 'kind'], ['Ask the mouse its story', 'bells grow', 'curious'], ['Trade it for a map', 'Sticky Puddle Glade', 'brave']],
      ['pondWish', 'Peppermint Pond', ['Wish for yourself', 'skips three times', 'brave'], ['Wish for someone else', 'skips four times', 'kind'], ['Keep the wish quiet', 'not spoken', 'curious']],
      ['shortcutScenic', 'Toffee Tunnel', ['Squeeze through the tunnel', 'Toffee tugs', 'curious'], ['Take the scenic way', 'long way', 'kind'], ['Race the dripping toffee', 'dash between', 'brave']],
      ['helpStranger', 'Candy Cane Stalls', ['Help her now', 'hook the string', 'kind'], ['Finish your errand first', 'I will be back', 'brave'], ['Ask what a kind friend would do', 'two hands', 'curious']],
      ['fixSign', 'Old Toll Booth', ['Repaint the letters', 'paint slowly', 'brave'], ['Leave a kind note', 'Thank you for the smiles', 'kind'], ['Leave it crooked', 'look twice', 'curious']]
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
          const v2 = await V();
          t.assert(!(await page.locator('#passages .choice-btn').count()) && (await page.locator('#passages .choice-result').count()) === 1 && v2[trait] === nudged, key + ': a revisit shows only the result and adds no points');
        }
      }
    }
    await reset(); await go('Toffee Tunnel');
    t.assert((await page.locator('#passages a[data-passage="Sugarplum Market"]').count()) === 0, 'the tunnel exit to the market waits for the choice');
    await page.click('#passages .choice-btn >> nth=0'); await go('Toffee Tunnel');
    t.assert((await page.locator('#passages a[data-passage="Sugarplum Market"]').count()) === 1, 'after the choice the tunnel leads to the market');
    // ----- return visits: gate off, gate on, first and repeat text, counter
    const visits = [
      ['Marzipan 2', 'Sugarplum Market', 'Chat with Madam Marzipan', 'marzipan', { act: 1 }, { act: 2 }, 'flag:scoutSeen'],
      ['Marzipan 3', 'Sugarplum Market', 'Ask Madam Marzipan about recipes', 'marzipan', { trades: ['silk'] }, { trades: ['silk', 'rope', 'candle'] }],
      ['Thistlebump 2', 'Licorice Bridge', 'Chat with Thistlebump', 'troll', { trollFriend: 0 }, { trollFriend: 1 }],
      ['Thistlebump 3', 'Licorice Bridge', 'Give Thistlebump the seed', 'troll', { errands: {} }, { errands: { trollSeeds: 2 } }],
      ['Fudge 2', 'Gingerbread Hamlet', 'Chat with Mayor Fudge', 'fudge', { hamletTalked: ['pim'] }, { hamletTalked: ['pim', 'wafer'] }],
      ['Fudge 3', 'Gingerbread Hamlet', 'Tell Mayor Fudge about the wheel', 'fudge', { errands: { float: 1 } }, { errands: { float: 2 } }],
      ['Pim 2', 'Gingerbread Hamlet', 'Chat with Baker Pim', 'pim', { cookieRewardGiven: 0 }, { cookieRewardGiven: 1 }],
      ['Wafer 2', 'Gingerbread Hamlet', 'Chat with Mr. Wafer', 'wafer', { hamletTalked: [] }, { hamletTalked: ['wafer'] }],
      ['Jelly 2', 'Gingerbread Hamlet', 'Chat with Little Jelly', 'jelly', { hamletTalked: [] }, { hamletTalked: ['jelly'] }],
      ['Tuft 2', 'Old Oak', 'Chat with Tuft', 'tuft', { treatBasket: 0 }, { treatBasket: 1 }]
    ];
    for (const [title, host, label, npc, off, on, extra] of visits) {
      await reset(off); await go(host);
      t.assert((await page.locator('.game-actions button:has-text("' + label + '")').count()) === 0, title + ': no action while the gate is closed');
      await reset(on);
      if (extra === 'flag:scoutSeen') { await ev(() => SugarCube.setup.bit.add('flag', 'scoutSeen')); }
      await go(host);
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
    // ----- errands, start to finish
    const chat = async (host, label) => { await go(host); await action(label); await closeAll(); };
    // Baker Pim's trail
    await reset({ cookieRewardGiven: 1 });
    await chat('Gingerbread Hamlet', 'Chat with Baker Pim');
    t.assert((await errand('pimTrail')) === 1, "Pim's trail starts (stage 1)");
    await lookAndClose('Peppermint Pond', 'Look in the reeds');
    t.assert((await errand('pimTrail')) === 1, 'the pond does nothing before the ants');
    await lookAndClose('Crumb Trail - Sugar Ants', 'Follow the ants');
    t.assert((await errand('pimTrail')) === 2, 'the ants move the trail to stage 2');
    await lookAndClose('Peppermint Pond', 'Look in the reeds');
    t.assert((await errand('pimTrail')) === 3, 'the reeds give the sack (stage 3)');
    await chat('Gingerbread Hamlet', 'Chat with Baker Pim');
    t.assert((await errand('pimTrail')) === -1 && (await bit('recipe', 'Crumb Cake')) && (await bit('warm', 'pim')), "Pim's trail finishes with a recipe card and a warm friend");
    t.assert(((await V()).starLog || []).includes('errand-pimTrail'), 'a finished errand earns a star');
    // Mr. Wafer's wheel, both orders
    for (const order of ['spoke-first', 'oil-first']) {
      await reset({ hamletTalked: ['wafer'] });
      await chat('Gingerbread Hamlet', 'Chat with Mr. Wafer');
      t.assert((await errand('wobblyWheel')) === 1, 'the wheel errand starts (' + order + ')');
      if (order === 'spoke-first') {
        await lookAndClose('Balloon Field - Packing Shed', 'Look in the tool drawer');
        t.assert((await errand('wobblyWheel')) === 2, 'the spoke gives stage 2');
        await lookAndClose('Jam Jar Cellar', 'Look at the squeaky shelf wheel');
      } else {
        await lookAndClose('Jam Jar Cellar', 'Look at the squeaky shelf wheel');
        t.assert((await errand('wobblyWheel')) === 3, 'the oil gives stage 3');
        await lookAndClose('Balloon Field - Packing Shed', 'Look in the tool drawer');
      }
      t.assert((await errand('wobblyWheel')) === 4, 'spoke and oil together give stage 4');
      await chat('Gingerbread Hamlet', 'Chat with Mr. Wafer');
      t.assert((await errand('wobblyWheel')) === -1 && (await bit('recipe', 'Wafer Crisps')), 'the wheel rolls and Wafer Crisps is found (' + order + ')');
    }
    // Jelly's hide and seek
    await reset({ hamletTalked: ['jelly'] });
    await chat('Gingerbread Hamlet', 'Chat with Little Jelly');
    t.assert((await errand('hideSeek')) === 1, 'hide and seek starts');
    await lookAndClose('Hamlet Well', 'Peer deeper into the well');
    t.assert((await errand('hideSeek')) === 1, 'the well does nothing before the rooftop clue');
    await lookAndClose('Hamlet Rooftops', 'Check behind the tall chimney');
    t.assert((await errand('hideSeek')) === 2, 'the rooftop gives clue 2');
    await lookAndClose('Hamlet Well', 'Peer deeper into the well');
    t.assert((await errand('hideSeek')) === 3, 'the well gives clue 3');
    await go('Hamlet Schoolhouse'); await look('Look behind the slate');
    t.assert((await errand('hideSeek')) === -1 && ((await V()).seedLog || []).includes('jelly'), 'Jelly is found and a Dream Seed is given');
    t.assert((await page.locator('#ui-dialog-body .choice-btn').count()) === 3, 'Jelly offers the secret-place choice');
    await page.click('#ui-dialog-body .choice-btn:has-text("Keep it secret")'); await page.waitForTimeout(60);
    t.assert((await V()).choices.keepSecret === 'b' && (await V()).curious >= 1, 'the keepSecret choice is stored');
    await closeAll();
    for (const [letter, label] of [['a', 'Tell the others'], ['c', 'Give them a hint']]) {
      await reset({ errands: { hideSeek: 3 } });
      await go('Hamlet Schoolhouse'); await look('Look behind the slate');
      await page.click('#ui-dialog-body .choice-btn:has-text("' + label + '")'); await page.waitForTimeout(60);
      t.assert((await V()).choices.keepSecret === letter, 'keepSecret option ' + letter + ' stores its letter');
      await closeAll();
    }
    // Mayor Fudge's float
    await reset({ hamletTalked: ['pim', 'wafer'] });
    await chat('Gingerbread Hamlet', 'Chat with Mayor Fudge');
    t.assert((await errand('float')) === 1, "Fudge's float errand starts");
    await lookAndClose('Balloon Field - Packing Shed', 'Look in the wheel crate');
    t.assert((await errand('float')) === 2, 'the wheel crate gives the sugar wheel');
    await chat('Gingerbread Hamlet', 'Tell Mayor Fudge about the wheel');
    t.assert((await errand('float')) === -1 && (await bit('warm', 'fudge')), 'the float is finished and Fudge is a warm friend');
    // Thistlebump's seeds (cross-act errand)
    await reset({ trollFriend: 1 });
    await chat('Licorice Bridge', 'Chat with Thistlebump');
    t.assert((await errand('trollSeeds')) === 1, 'the seed errand starts');
    await go('Gumdrop Orchard');
    t.assert((await page.locator('#passages .look-btn:has-text("Look at the seed")').count()) === 0, 'the seed appears only after the pattern is solved');
    await t.type('candypattern', 'blue'); await go('Gumdrop Orchard');
    await look('Look at the seed'); await closeAll();
    t.assert((await errand('trollSeeds')) === 2, 'the candy seed moves the errand to stage 2');
    await chat('Licorice Bridge', 'Give Thistlebump the seed');
    t.assert((await errand('trollSeeds')) === 3 && (await bit('warm', 'troll')), 'Thistlebump takes the candy seed and the errand waits for later seeds');
    // clues for far-away places
    await reset();
    await lookAndClose('Candy Cane Stalls', 'Look at the red thread');
    t.assert((await errand('mittenThread')) === 1, 'the red thread starts the missing mitten errand');
    await lookAndClose('Old Oak - Knothole', 'Follow the red thread');
    t.assert((await errand('mittenThread')) === 2, 'the thread leads to the knothole (stage 2)');
    await lookAndClose('Old Oak - Knothole', 'Look at the blue book on the shelf');
    t.assert((await errand('bookOak')) === 2, 'the blue book is taken (stage 2, for Quill)');
    await lookAndClose('Crystal Hall - Whisper Alcove', 'Pick up a clear crystal');
    t.assert((await errand('hollisLens')) === 1, 'the crystal lens errand starts');
    await ev(() => SugarCube.setup.openJournal('errands')); await page.waitForTimeout(80);
    const et = await dialogText();
    t.assert(['The Missing Mitten', 'The Overdue Book', 'A Lens for a Lamp', "Thistlebump's Garden"].filter(n => et.includes(n)).length >= 3, 'the Journal Errands tab lists the new errands in plain words');
    await closeAll();
    // Marzipan's recipe card via the third visit
    await reset({ trades: ['silk', 'rope', 'candle'] });
    await chat('Sugarplum Market', 'Ask Madam Marzipan about recipes');
    t.assert((await bit('recipe', 'Sugar Bread')), 'Marzipan gives the Sugar Bread card on the third visit');
    t.assert((await count('recipe')) === 1, 'one recipe so far in this run');
    // ----- Cloud Hop
    await reset();
    await ev(() => { SugarCube.setup.cloudHop.stepOverride = 25; });
    await go('Meadow Cloud Swing');
    t.assert(await ev(() => SugarCube.setup.arcade.unlocked('cloudhop')), 'Cloud Hop is unlocked at the swing');
    await page.click('#passages a[data-passage="Arcade - Cloud Hop"]'); await page.waitForTimeout(150);
    t.assert((await page.locator('#passages .cloudhop .ch-cloud').count()) === 5, 'Cloud Hop shows five clouds');
    const played = await ev(() => new Promise(resolve => {
      const box = document.querySelector('#passages .cloudhop');
      const iv = setInterval(() => {
        if (box.getAttribute('data-over') === '1') { clearInterval(iv); resolve(box.getAttribute('data-hops')); return; }
        const goal = (box.getAttribute('data-goal') || '').split(',');
        if (goal.includes(box.getAttribute('data-pos'))) { box.querySelector('.ch-hop').click(); }
      }, 3);
      setTimeout(() => { clearInterval(iv); resolve('timeout'); }, 25000);
    }));
    t.assert(played === '10', 'a scripted Brave round lands 10 of 10 hops (' + played + ')');
    t.assert((await ev(() => SugarCube.setup.arcade.best('cloudhop', 'brave'))) === 10, 'the Brave score is recorded');
    t.assert((await t.text('#passages .ch-status')).includes('All done') && (await page.locator('#passages .ch-again').isVisible()), 'the game ends with a score and Play again');
    await page.click('#passages .ch-again'); await page.waitForTimeout(60);
    t.assert((await page.locator('#passages .ch-hop').isVisible()), 'Play again starts a new round');
    // a wrong hop is gentle; Cozy has a wider goal; step mode needs no timing
    await reset({ mode: 'cozy' });
    await go('Arcade - Cloud Hop');
    t.assert(((await page.getAttribute('#passages .cloudhop', 'data-goal')) || '').split(',').length === 2, 'Cozy has a goal two clouds wide');
    await page.click('#passages .ch-mode'); await page.waitForTimeout(40);
    t.assert(await page.locator('#passages .ch-move').isVisible(), 'step mode shows the Move button');
    const p0 = await page.getAttribute('#passages .cloudhop', 'data-pos');
    await page.click('#passages .ch-move'); await page.waitForTimeout(30);
    t.assert((await page.getAttribute('#passages .cloudhop', 'data-pos')) !== p0, 'the Move button moves the paw');
    for (let i = 0; i < 8; i++) {
      for (let k = 0; k < 6; k++) {
        const goal = ((await page.getAttribute('#passages .cloudhop', 'data-goal')) || '').split(',');
        if (goal.includes(await page.getAttribute('#passages .cloudhop', 'data-pos'))) { break; }
        await page.click('#passages .ch-move');
      }
      await page.click('#passages .ch-hop'); await page.waitForTimeout(20);
    }
    t.assert((await page.getAttribute('#passages .cloudhop', 'data-over')) === '1' && (await ev(() => SugarCube.setup.arcade.best('cloudhop', 'cozy'))) === 8, 'a Cozy round in step mode lands 8 of 8 with no timing');
    await t.checkErrors('cloud hop');
    await look('How to play');
    t.assert((await dialogText()).includes('Step mode'), 'the rules dialog explains step mode and Cozy');
    await closeAll();
    // the Treehouse Arcade Corner and High Scores show it
    await reset({ treeMet: 1, observatoryOpen: 1, mode: 'brave' });
    await go('Treehouse - Arcade Corner');
    t.assert((await t.text('#passages')).includes('Cloud Hop'), 'the Arcade Corner lists Cloud Hop');
    await page.click('#passages .look-btn:has-text("Play Cloud Hop")'); await page.waitForTimeout(150);
    t.assert((await page.locator('#ui-dialog-body .cloudhop').count()) === 1, 'Cloud Hop opens from the Arcade Corner');
    await closeAll();
    await ev(() => SugarCube.setup.openPassageDialog('High Scores', 'Dialog - High Scores')); await page.waitForTimeout(80);
    t.assert((await dialogText()).includes('Cloud Hop: Cozy 8, Brave 10'), 'High Scores shows the Cloud Hop best for each mode (' + (await dialogText()).slice(0, 80).replace(/\n/g, ' ') + ')');
    await closeAll();
    await ev(() => { SugarCube.setup.cloudHop.stepOverride = null; });
    // scores survive a reload (device only)
    await ev(() => { sessionStorage.clear(); });
    await page.reload();
    await page.waitForSelector('#passages', { timeout: 15000 });
    await page.waitForTimeout(300);
    await go('Lollipop Forest - Cave Entrance');
    t.assert((await ev(() => SugarCube.setup.arcade.best('cloudhop', 'brave'))) === 10, 'the Cloud Hop score is still there after a reload');
    // ----- map pins, hint givers, rendering
    const map = await ev(() => SugarCube.setup.mapPlaces.flatMap(p => p.p));
    const missingOnMap = mine.filter(m => m.kind === 'place' || m.kind === 'arcade').map(m => m.name).filter(n => !map.includes(n));
    t.assert(!missingOnMap.length, 'every new place is on the map (missing: ' + missingOnMap.join('; ') + ')');
    for (const n of ['Icicle Chime Bank', 'Gumdrop Orchard', 'Jam Jar Cellar']) {
      await reset(); await go(n);
      const who = await ev(() => SugarCube.setup.hintGiver());
      t.assert(who !== 'Pip' && who !== 'The Echo Spirit' && who !== 'Mitten', n + ' hint giver is sensible (' + who + ')');
    }
    for (const state of ['empty', 'full']) {
      await reset({ treeMet: 1, observatoryOpen: 1, act: 4 });
      if (state === 'full') {
        await ev(() => { const s = SugarCube.setup, v = SugarCube.State.variables; Object.keys(s.reg).forEach(k => s.reg[k].forEach(x => s.bit.add(k, x))); v.kind = 40; v.curious = 40; v.brave = 40; v.errands = { pimTrail: -1, hideSeek: -1, float: -1, wobblyWheel: -1, trollSeeds: 3, mittenThread: 2, bookOak: 2, hollisLens: 1 }; });
        await t.set(FRIEND);
      }
      let over = 0;
      for (const m of mine.filter(x => x.kind !== 'place' && x.kind !== 'arcade')) {
        const r = await t.render(m.name);
        t.assert(!r.errs.length && r.words <= 160, 'render (' + state + ') ' + m.name + ' ' + r.words + ' words ' + r.errs.join('|'));
        if (r.words > 120) { over++; console.log('  note: ' + m.name + ' has ' + r.words + ' words'); }
      }
      for (const m of mine.filter(x => x.kind === 'place' || x.kind === 'arcade')) {
        await t.set(m.needs || {}); await t.play(m.name);
        const words = await ev(() => document.querySelector('#passages').innerText.split(/\s+/).filter(Boolean).length);
        t.assert((await here()) === m.name && words <= 160, 'play (' + state + ') ' + m.name + ' ' + words + ' words');
      }
    }
    // ----- save size and privacy
    await reset(FRIEND);
    const size = await ev(() => {
      const s = SugarCube.setup, v = SugarCube.State.variables;
      ['Half a Lullaby', 'Unfinished Drawing', 'Letter Never Sent', 'Button in the Dark'].forEach(k => s.bit.add('frag', k));
      ['Cave Pool Shell', 'Tide Pool Shell'].forEach(k => s.bit.add('shell', k));
      ['Glowworm Ceiling', 'Pantry Wall', 'Crystal Whisper'].forEach(k => s.bit.add('draw', k));
      ['Sugar Bread', 'Crumb Cake', 'Wafer Crisps', 'Jelly Jam'].forEach(k => s.bit.add('recipe', k));
      v.errands = { mittenThread: 2, hollisLens: 1, trollSeeds: 3, bookOak: 2, float: -1, pimTrail: -1, wobblyWheel: -1, hideSeek: -1 };
      v.choices = { shareSweet: 'a', pondWish: 'b', shortcutScenic: 'c', helpStranger: 'a', fixSign: 'b', keepSecret: 'c', momCave: 'c', momGlow: 'a' };
      return JSON.stringify({ b: v.bits, e: v.errands, c: v.choices, r: v.rel }).length;
    });
    t.assert(size < 1500, 'all D1 state is small in a save (' + size + ' bytes)');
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
