// M3 suite: the Upside-Down Island (Act II expansion).
// Plays the Crossroads, the Upside-Down Orchard (gravity puzzle, Flip Stone Master, Gumdrop Tree), the Right-Side-Up
// Path and House, the Backwards Library (mirror book, cipher shelf Master), the Clock Tower of Tuesday (bells, Master),
// and the Weathervane Festival (three games, the Chief's secret, Grand Spin Master). Every puzzle is typed in through its answer box.
module.exports = {
  name: 'm3',
  async run(t) {
    const { page } = t;
    const V = () => t.vars();
    const here = () => page.evaluate(() => SugarCube.State.passage);
    async function go(name) {
      await page.click('#passages a[data-passage="' + name + '"]');
      await page.waitForFunction(n => SugarCube.State.passage === n, name, { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(60);
      await t.checkErrors('passage "' + name + '"');
      t.assert((await here()) === name, 'moved to ' + name + ' (now at ' + (await here()) + ')');
    }
    const hasLink = async name => (await page.locator('#passages a[data-passage="' + name + '"]').count()) > 0;
    const hasAction = async label => (await page.locator('.game-actions button:has-text("' + label + '")').count()) > 0;
    async function leaveDialog(expected) {
      await t.closeDialog();
      await page.waitForTimeout(150);
      if (expected) { t.assert((await here()) === expected, 'dialog closed back to ' + expected + ' (now at ' + (await here()) + ')'); }
    }
    const dialogText = () => t.text('#ui-dialog-body');
    // Opens an action dialog, types a wrong answer then the right one, and closes the dialog.
    async function solve(label, box, wrong, right, back) {
      await t.clickAction(label);
      if (wrong) {
        await t.type(box, wrong);
        t.assert(!((await V()).answerState[box] || {}).solved, box + ': a wrong answer does not solve it');
      }
      await t.type(box, right);
      t.assert(((await V()).answerState[box] || {}).solved === true, box + ': the right answer solves it');
      await leaveDialog(back);
    }
    // ----- setup: act 2 player, brave play style, Chief still in the cage
    await t.set({ mode: 'brave', act: 2, villageGateUnlocked: 1, villageChiefInCage: 1, answerState: {} });
    await t.play('Topsy Turvy Shore');
    t.assert(await hasLink('Topsy Turvy Crossroads'), 'the Shore links south to the Crossroads');
    await go('Topsy Turvy Crossroads');
    t.assert(await hasLink('Upside-Down Orchard') && await hasLink('Backwards Library') && await hasLink('Weathervane Festival'), 'the Crossroads links to the orchard, library and festival');
    // ----- festival is closed while the Chief is caged and the tower is stuck
    await go('Weathervane Festival');
    t.assert(!(await hasAction('Talk to the Chief')), 'no festival games while the Chief is caged');
    // ----- Upside-Down Orchard (core, Master, Gumdrop Tree)
    await go('Topsy Turvy Crossroads');
    await go('Upside-Down Orchard');
    t.assert(!(await hasLink('Orchard - Gumdrop Tree')), 'the Gumdrop Tree is hidden until the shelf is solved');
    await t.clickAction('Watch the Fruit');
    await leaveDialog('Upside-Down Orchard');
    await solve('Shake the Fruit Shelf', 'orchardorder', 'apple, pear, fig, plum', 'plum, fig, pear, apple', 'Upside-Down Orchard');
    t.assert((await V()).orchardSolved === 1, 'the orchard core puzzle is marked solved');
    t.assert(await hasLink('Orchard - Gumdrop Tree'), 'the Gumdrop Tree link appears');
    await solve('Try the Flip Stone', 'orchardflip', '3', '4', 'Upside-Down Orchard');
    t.assert((await V()).orchardFlipSolved === 1, 'the Flip Stone Master Challenge is solved');
    await go('Orchard - Gumdrop Tree');
    await t.clickAction('Ask for a Seed');
    t.assert((await V()).inventory.includes('Gumdrop Seed'), 'the tree gives a Gumdrop Seed');
    await leaveDialog('Orchard - Gumdrop Tree');
    t.assert(!(await hasAction('Ask for a Seed')), 'the seed is given only once');
    await go('Upside-Down Orchard');
    // ----- Right-Side-Up Path and House
    await go('Right-Side-Up Path');
    t.assert(!(await hasLink('Right-Side-Up House')), 'the house path is closed before planting');
    await t.clickAction('Plant the Gumdrop Seed');
    await leaveDialog('Right-Side-Up Path');
    t.assert((await V()).seedPlanted === 1 && !(await V()).inventory.includes('Gumdrop Seed'), 'planting uses the seed and sets seedPlanted');
    await go('Right-Side-Up House');
    await t.clickAction('Talk to Granny Tipple');
    await leaveDialog('Right-Side-Up House');
    t.assert(!(await hasAction('Count the Teacups')), 'the teacup Master waits for the riddle');
    await solve('Hear Her Riddle', 'houseriddle', 'a kite', 'a weather vane', 'Right-Side-Up House');
    await solve('Count the Teacups', 'housecups', '4', '6', 'Right-Side-Up House');
    // ----- Backwards Library
    await go('Right-Side-Up Path');
    await go('Upside-Down Orchard');
    await go('Topsy Turvy Crossroads');
    await go('Backwards Library');
    t.assert(!(await hasAction('Find Quill')), 'the mirror book waits for Quill');
    await t.clickAction('Talk to Quill');
    await leaveDialog('Backwards Library');
    t.assert((await V()).quillMet === 1, 'Quill is met');
    await t.clickAction('Look at the Mirror Books');
    await leaveDialog('Backwards Library');
    t.assert(!(await hasLink('Library - Cipher Shelf')), 'the cipher shelf is closed before the mirror book');
    await solve("Find Quill's Book", 'mirrorbook', 'lake', 'blue lake', 'Backwards Library');
    await go('Library - Cipher Shelf');
    await solve('Crack the Cipher', 'ciphershelf', 'apple', 'berry', 'Library - Cipher Shelf');
    t.assert((await V()).cipherSolved === 1, 'the cipher Master Challenge is solved');
    // ----- Clock Tower, then the festival opens
    await go('Backwards Library');
    await go('Topsy Turvy Crossroads');
    await go('Weathervane Festival');
    await t.set({ villageChiefInCage: 0 });
    await t.play('Weathervane Festival');
    t.assert(!(await hasAction('Talk to the Chief')), 'the festival waits for the tower even with the Chief free');
    await go('Clock Tower of Tuesday');
    await t.clickAction('Talk to Pendle');
    await leaveDialog('Clock Tower of Tuesday');
    t.assert(!(await hasAction("Hear Pendle's Story")), "Pendle's story waits for the bells");
    await solve('Set the Bells', 'towerorder', 'eat, bake, sell, sweep', 'bake, sell, eat, sweep', 'Clock Tower of Tuesday');
    t.assert((await V()).clockFixed === 1, 'the clock is fixed');
    await solve("Hear Pendle's Story", 'towerlie', 'lunch', 'breakfast', 'Clock Tower of Tuesday');
    // ----- Weathervane Festival
    await go('Weathervane Festival');
    t.assert(!(await hasAction('Lead the Parade')), 'the parade waits until the Chief names the order');
    await t.clickAction('Talk to the Chief');
    t.assert((await V()).paradeHeard === 1, 'the Chief tells the parade order');
    await leaveDialog('Weathervane Festival');
    await solve('Play Wind Guess', 'festwind', 'north', 'west', 'Weathervane Festival');
    await solve('Play Ring Toss', 'festring', '17', '18', 'Weathervane Festival');
    t.assert(!(await hasAction("Hear the Chief's Secret")), "the Chief's secret needs all three games");
    await solve('Lead the Parade', 'festparade', 'bell, drum', 'drum, flute, bell, whistle', 'Weathervane Festival');
    t.assert((await V()).festivalTrust === 3, 'the Chief trusts you after three games (trust ' + (await V()).festivalTrust + ')');
    await t.clickAction("Hear the Chief's Secret");
    t.assert((await V()).inventory.includes('Weathervane Charm') && (await V()).chiefSecretTold === 1, 'the Chief gives the charm and tells his secret');
    await leaveDialog('Weathervane Festival');
    await solve('Try the Grand Spin', 'festmaster', '14', '16', 'Weathervane Festival');
    t.assert((await V()).festMasterDone === 1, 'the Grand Spin Master Challenge is solved');
    const v = await V();
    for (const k of ['orchardFlip', 'teacups', 'cipherShelf', 'pendleStory', 'grandSpin']) {
      t.assert((v.deeds || []).some(d => d.key === k), 'Master deed earned: ' + k);
    }
    // ----- Cozy sizes
    await t.set({ mode: 'cozy', answerState: {}, orchardSolved: 0, clockFixed: 0, festWindDone: 0, festRingDone: 0, festParadeDone: 0, mirrorBookSolved: 0, paradeHeard: 0 });
    await t.play('Upside-Down Orchard');
    await solve('Shake the Fruit Shelf', 'orchardorder', null, 'plum, pear, apple', 'Upside-Down Orchard');
    await t.play('Backwards Library');
    await solve("Find Quill's Book", 'mirrorbook', null, 'moon', 'Backwards Library');
    await t.play('Clock Tower of Tuesday');
    await solve('Set the Bells', 'towerorder', null, 'bake, sell, eat', 'Clock Tower of Tuesday');
    await t.play('Weathervane Festival');
    await t.clickAction('Talk to the Chief');
    await leaveDialog('Weathervane Festival');
    await solve('Play Wind Guess', 'festwind', null, 'east', 'Weathervane Festival');
    await solve('Play Ring Toss', 'festring', null, '11', 'Weathervane Festival');
    await solve('Lead the Parade', 'festparade', null, 'drum, flute, bell', 'Weathervane Festival');
    // ----- map
    const ids = await page.evaluate(() => SugarCube.setup.mapPlaces.map(p => p.id));
    t.assert(['crossroads', 'orchard', 'rsupath', 'library', 'festival', 'tower'].every(i => ids.includes(i)), 'the map lists the six new places');
  }
};
