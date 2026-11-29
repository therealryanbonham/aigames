// M0 suite: answer box, hints, journal, map, play style, stars and deeds, saves, Nightmare spread,
// plus a sweep that renders every passage once.
module.exports = {
  name: 'm0',
  async run(t) {
    const { page } = t;
    const V = () => t.vars();

    // --- title and start
    await t.play('Title Screen');
    t.assert(await page.locator('#load-button').count() === 1, 'Title Screen has a Load Game button');
    await t.play('Character Selection');
    t.assert((await page.locator('select').count()) >= 2, 'Character Selection has charType and play style lists');
    await t.play('Lollipop Forest - Cave Entrance');
    let v = await V();
    t.assert(v.mode === 'brave' && v.act === 1 && v.stars === 0, 'defaults: brave, act 1, 0 stars');

    // --- sweep: every non-system passage renders without a SugarCube or JS error
    await t.set({ villageChiefInCage: 0, villageGateUnlocked: 1, $D: 0 });
    for (const p of t.passages) {
      if (p.tags.some(x => ['script', 'stylesheet', 'widget'].includes(x))) continue;
      if (/^Story(Init|Title|Author|Subtitle|Data|Menu|Caption)$/.test(p.name) || p.name === 'Navigation') continue;
      if (p.tags.includes('Dialog')) {
        await page.evaluate(n => { SugarCube.Dialog.setup(n, 'smoke'); SugarCube.Dialog.wiki(SugarCube.Story.get(n).processText()); SugarCube.Dialog.open(); }, p.name);
        await t.checkErrors('dialog passage "' + p.name + '"');
        await t.closeDialog();
      } else {
        await t.play(p.name);
        // Castle and the sea events are random or staged; Whale Belly - Workshop forwards when the fire is lit.
      }
    }
    // reset to a clean start for the system checks
    await page.evaluate(() => { const sv = SugarCube.State.variables; ['Driftwood Bundle', 'Whale Oil Flask'].forEach(k => sv.inventory.delete(k)); ['jellyfishAsleep', 'poolCrossed'].forEach(k => delete sv[k]); sv.escapeFireLit = 0; sv.answerState = {}; sv.stars = 0; sv.starLog = []; sv.deeds = []; sv.clues = []; });

    // --- stars, deeds, clues are unique per key
    await t.play('Lollipop Forest - Cave Entrance');
    await page.evaluate(() => { const s = SugarCube.setup; s.addStar('t1', 'x'); s.addStar('t1', 'x'); s.addDeed('d1', 'Deed', 'text'); s.addDeed('d1', 'Deed', 'text'); s.addClue('c1', 'clue'); s.addClue('c1', 'clue'); });
    v = await V();
    t.assert(v.starLog.filter(k => k === 't1').length === 1, 'a star key counts once');
    t.assert(v.deeds.filter(d => d.key === 'd1').length === 1 && v.clues.filter(c => c.key === 'c1').length === 1, 'deeds and clues count once');

    // --- Riddle on the answer box
    await t.set({ whaleFound: false, randomRiddles: [], correctAnswers: 0, currentRiddleIndex: 0, answerState: {}, mode: 'brave' });
    await t.play('Riddle');
    v = await V();
    t.assert(v.randomRiddles.length === 3, 'brave mode: three riddles');
    t.assert(await page.locator('.answerbox').count() === 1, 'Riddle shows an answer box');
    await page.click('.ab-submit');
    t.assert((await t.text('.ab-result')).includes('Type an answer'), 'empty submit asks for an answer');
    await t.type('riddle-0', 'zzzz wrong');
    t.assert((await t.text('.ab-count')).includes('Tries: 1'), 'attempt counter shows 1');
    for (let i = 0; i < 2; i++) { await t.type('riddle-0', 'nope' + i); }
    t.assert(await page.locator('.ab-hintbtn').isVisible(), 'brave mode: hint button after 3 misses');
    for (let i = 0; i < 3; i++) { await page.click('.ab-hintbtn'); }
    const hints = await t.text('.ab-hint');
    t.assert((hints.match(/says:/g) || []).length === 3, 'three hint steps appear');
    t.assert(hints.includes(v.randomRiddles[0].answer), 'third hint shows the answer');
    for (let i = 0; i < 3; i++) {
      v = await V();
      const r = v.randomRiddles[v.currentRiddleIndex];
      const typed = i === 0 ? '  The ' + r.answer.toUpperCase() + '! ' : (i === 1 ? 'it is a ' + r.answer : r.answer + 's');
      await t.type('riddle-' + i, typed);
      t.assert((await V()).correctAnswers === i + 1, 'forgiving match accepts "' + typed.trim() + '"');
      await page.click('a:has-text("Go on"), .macro-link:has-text("Go on")');
      await page.waitForTimeout(80);
    }
    t.assert((await t.text('#passages')).includes('Great Whale'), 'after three riddles the whale appears');
    t.assert((await V()).deeds.some(d => d.key === 'riddleSailor'), 'riddle deed awarded');

    // --- Cozy mode shrinks the riddles and brings hints sooner
    await t.set({ mode: 'cozy', randomRiddles: [], correctAnswers: 0, currentRiddleIndex: 0, answerState: {} });
    await t.play('Riddle');
    t.assert((await V()).randomRiddles.length === 2, 'cozy mode: two riddles');
    await t.type('riddle-0', 'wrongo');
    t.assert(await page.locator('.ab-hintbtn').isVisible(), 'cozy mode: hint button after 1 miss');

    // --- belly puzzles, brave size
    await t.set({ mode: 'brave', jellyfishAsleep: undefined, poolCrossed: undefined, escapeFireLit: 0, answerState: {} });
    await page.evaluate(() => { delete SugarCube.State.variables.jellyfishAsleep; delete SugarCube.State.variables.poolCrossed; });
    await t.play('Whale Belly - North');
    await t.clickAction('Touch the Barnacles');
    await t.type('barnacles', 'blue, blue, green');
    t.assert((await V()).jellyfishAsleep !== 1, 'wrong barnacle pattern does not sleep the jellyfish');
    await t.type('barnacles', 'Blue Green blue GREEN blue');
    t.assert((await V()).jellyfishAsleep === 1, 'barnacle pattern solved');
    await t.closeDialog();
    await t.play('Whale Belly - South');
    await t.clickAction('Place the Stepping Stones');
    await t.type('stones', '3 1 4 2 5');
    t.assert((await V()).poolCrossed !== 1, 'wrong stone order rejected');
    await t.type('stones', '1, 2, 3, 4, 5');
    t.assert((await V()).poolCrossed === 1, 'stones solved');
    await t.closeDialog();
    await t.addItem('Driftwood Bundle'); await t.addItem('Whale Oil Flask');
    await t.set({ shipwrightTalked: 1 });
    await t.play('Whale Belly - Workshop');
    await t.clickAction('Build the Fire');
    await t.type('escapefire', 'red and blue');
    t.assert((await V()).escapeFireLit !== 1, 'wrong jars do not light the fire');
    await t.type('escapefire', 'yellow + red');
    t.assert((await V()).escapeFireLit === 1, 'fire lit with red and yellow');
    await t.closeDialog();
    await page.waitForTimeout(150);
    t.assert((await page.evaluate(() => SugarCube.State.passage)) === 'Whale Belly - Escape', 'closing the dialog after the fire goes to Escape');
    // closing without solving must not move on
    await t.set({ escapeFireLit: 0, answerState: {} });
    await t.addItem('Driftwood Bundle'); await t.addItem('Whale Oil Flask');
    await t.play('Whale Belly - Workshop');
    await t.clickAction('Build the Fire');
    await t.closeDialog();
    await page.waitForTimeout(150);
    t.assert((await page.evaluate(() => SugarCube.State.passage)) === 'Whale Belly - Workshop', 'closing the fire dialog unsolved stays in the workshop');

    // --- cozy sizes for belly puzzles
    await t.set({ mode: 'cozy', answerState: {} });
    await page.evaluate(() => { ['Driftwood Bundle', 'Whale Oil Flask'].forEach(k => SugarCube.State.variables.inventory.delete(k)); });
    await page.evaluate(() => { delete SugarCube.State.variables.jellyfishAsleep; delete SugarCube.State.variables.poolCrossed; });
    await t.play('Whale Belly - North');
    await t.clickAction('Touch the Barnacles');
    await t.type('barnacles', 'blue green blue');
    t.assert((await V()).jellyfishAsleep === 1, 'cozy barnacle pattern has 3 colors');
    await t.closeDialog();
    await t.play('Whale Belly - South');
    await t.clickAction('Place the Stepping Stones');
    await t.type('stones', '123');
    t.assert((await V()).poolCrossed === 1, 'cozy stones have 3 pieces');
    await t.closeDialog();
    await t.set({ mode: 'brave' });

    // --- journal, map, saves
    await t.play('Lollipop Forest - Cave Entrance');
    await page.evaluate(() => SugarCube.setup.openJournal());
    const jt = await t.text('#ui-dialog-body');
    t.assert(jt.includes('Where was I?') && jt.includes('Dream Stars'), 'journal opens with goals and stars');
    await page.click('.mode-btn:has-text("Cozy")');
    t.assert((await V()).mode === 'cozy', 'play style button switches to cozy');
    await t.closeDialog();
    await page.evaluate(() => SugarCube.setup.openMap());
    t.assert(await page.locator('.map-node.seen').count() >= 1, 'map shows visited places');
    t.assert(await page.locator('.map-node.here').count() === 1, 'map marks where you are');
    await page.click('.map-node.seen >> nth=0');
    t.assert((await t.text('.map-info')).length > 10, 'tapping a place shows a note');
    await t.closeDialog();
    await page.evaluate(() => SugarCube.setup.openSaves());
    await page.waitForTimeout(100);
    t.assert(/save|slot|load/i.test(await t.text('#ui-dialog-body')), 'save and load dialog opens from the menu helper');
    await t.closeDialog();
    t.assert(await page.locator('#menu-core, #story-caption, #menu-story').count() > 0, 'story menu area is present');
    t.assert((await t.text('#menu-story')).includes('Save / Load') && (await t.text('#menu-story')).includes('Journal'), 'StoryMenu lists Journal and Save / Load');

    // --- Nightmare spread: acts and lanterns, not turns
    await t.set({ act: 1, lanterns: [], turnCount: 500, sorrelFriendship: undefined });
    await page.evaluate(() => { delete SugarCube.State.variables.sorrelFriendship; });
    await t.play('Orange Lollipop Forest');
    t.assert((await V()).nightmareSpread === 0, 'many turns in act 1 no longer raise the spread');
    await t.set({ act: 3 });
    await t.play('Yellow Lollipop Forest');
    t.assert((await V()).nightmareSpread === 2, 'act 3 gives spread 2');
    await t.set({ act: 5 });
    await t.play('Yellow Lollipop Forest');
    t.assert((await V()).nightmareSpread === 3, 'act 5 with no lanterns gives spread 3');
    await page.evaluate(() => { SugarCube.setup.lightLantern('Winter Lantern'); SugarCube.setup.lightLantern('Winter Lantern'); SugarCube.setup.lightLantern('Brass Lantern'); });
    v = await V();
    t.assert(v.lanterns.length === 2 && v.nightmareSpread === 1, 'two lanterns lit: spread 1, lantern counted once');
    await t.set({ act: 9 });
    await t.play('Yellow Lollipop Forest');
    t.assert((await V()).nightmareSpread === 3, 'act 9 keeps spread 3');
  }
};
