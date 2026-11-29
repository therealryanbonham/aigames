// M2 suite: the Candy Kingdom (Act I expansion).
// Plays the Sugarplum Market (Journal lesson, trades), the Gingerbread Hamlet mystery and its Master grid,
// Licorice Bridge tolls and the Master toll, Marshmallow Meadow timing puzzles, the balloon repair,
// and the Crystal Hall tune with its backward Master Challenge. Every puzzle is typed in through its answer box.
module.exports = {
  name: 'm2',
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
    async function leaveDialog(expected) {
      await t.closeDialog();
      await page.waitForTimeout(150);
      if (expected) { t.assert((await here()) === expected, 'dialog closed back to ' + expected + ' (now at ' + (await here()) + ')'); }
    }
    async function dialogButton(label) {
      await page.click('#ui-dialog-body button:has-text("' + label + '")');
      await page.waitForTimeout(200);
    }
    const dialogText = () => t.text('#ui-dialog-body');
    // ----- setup: a player in act 1 with a lantern, brave play style
    await t.set({ mode: 'brave', act: 1, sorrelFriendship: 1, answerState: {} });
    await t.addItem('Lantern');
    await t.play('Candy Cane Lane');
    t.assert(await hasLink('Sugarplum Market') && await hasLink('Licorice Bridge'), 'Candy Cane Lane links to the market and the bridge');
    // ----- Sugarplum Market and the Journal lesson
    await go('Sugarplum Market');
    t.assert(!(await page.locator('.game-actions button:has-text("Trade with Madam Marzipan")').count()), 'trading opens only after the Journal lesson');
    await t.clickAction('Talk to Madam Marzipan');
    t.assert((await dialogText()).includes('Journal'), 'Madam Marzipan teaches about the Journal');
    t.assert((await V()).journalTutorial === 1, 'the Journal lesson is marked done');
    await dialogButton('Open My Journal');
    t.assert((await dialogText()).includes('Where was I'), 'the Journal opens from the lesson');
    await leaveDialog();
    await t.play('Sugarplum Market');
    t.assert((await V()).clues.some(c => c.key === 'journalLesson'), 'the lesson adds a Journal clue');
    await t.clickAction('Look at the Stalls');
    await leaveDialog('Sugarplum Market');
    await t.clickAction('Trade with Madam Marzipan');
    t.assert((await dialogText()).includes('Nothing for me'), 'no trades without the right items');
    await leaveDialog('Sugarplum Market');
    // ----- Gingerbread Hamlet mystery (core)
    await go('Gingerbread Hamlet');
    await t.clickAction('Talk to Baker Pim');
    await leaveDialog('Gingerbread Hamlet');
    await t.clickAction('Talk to Mr. Wafer');
    await leaveDialog('Gingerbread Hamlet');
    await t.clickAction('Talk to Little Jelly');
    await leaveDialog('Gingerbread Hamlet');
    t.assert((await V()).hamletTalked.length === 3, 'all three villagers are interviewed');
    await go('Crumb Trail');
    await go('Old Oak');
    t.assert(!(await page.locator('.game-actions button:has-text("Talk to Tuft")').count()), 'Tuft stays hidden until the culprit is named');
    await t.clickAction('Think About the Clues');
    await t.type('culprit', 'goose');
    t.assert((await V()).cookieCulprit !== 1, 'a wrong suspect is rejected');
    await t.type('culprit', 'The Squirrel');
    t.assert((await V()).cookieCulprit === 1, 'the squirrel is named');
    await leaveDialog('Old Oak');
    await t.clickAction('Talk to Tuft');
    await leaveDialog('Old Oak');
    t.assert((await V()).cookieMysteryDone === 1 && (await V()).treatBasket === 1, 'the mystery is solved and Tuft returns the treats');
    await go('Crumb Trail');
    await go('Gingerbread Hamlet');
    await t.clickAction('Talk to Baker Pim');
    t.assert((await V()).inventory.includes('Gingerbread Cookie'), 'Baker Pim gives a Gingerbread Cookie');
    await leaveDialog('Gingerbread Hamlet');
    // Master clue grid
    await t.clickAction('Return the Treats');
    await t.type('treatgrid', 'pie, bun, cake, cookie');
    t.assert((await V()).treatsReturned !== 1, 'a wrong clue grid is rejected');
    await t.type('treatgrid', 'pie, bun, cookie, cake');
    t.assert((await V()).treatsReturned === 1 && (await V()).starLog.includes('master:treatgrid'), 'the clue grid Master Challenge earns a star');
    await leaveDialog('Gingerbread Hamlet');
    // ----- Licorice Bridge tolls
    await t.play('Licorice Bridge');
    t.assert(!(await hasLink('Marshmallow Meadow')), 'the bridge is closed before the tolls');
    await t.clickAction('Pay a Toll');
    await t.type('toll1', 'a table');
    t.assert((await V()).tollsPaid === 0, 'a wrong toll answer is rejected');
    await t.type('toll1', 'a clock');
    await leaveDialog('Licorice Bridge');
    await t.clickAction('Pay a Toll');
    await t.type('toll2', '16');
    await leaveDialog('Licorice Bridge');
    t.assert(!(await hasLink('Marshmallow Meadow')), 'Brave play needs a third toll');
    await t.clickAction('Pay a Toll');
    await t.type('toll3', 'egg');
    await leaveDialog('Licorice Bridge');
    t.assert((await V()).tollsPaid === 3 && await hasLink('Marshmallow Meadow'), 'three tolls open the bridge');
    await t.clickAction("Try the Troll's Puzzle");
    await t.type('tollmaster', '20');
    await t.type('tollmaster', '19');
    t.assert((await V()).starLog.includes('master:tollmaster'), 'the troll Master Challenge earns a star');
    await leaveDialog('Licorice Bridge');
    await t.clickAction('Sit with Thistlebump');
    await leaveDialog('Licorice Bridge');
    t.assert((await V()).trollFriend === 1, 'Thistlebump becomes a friend');
    await t.play('Sugarplum Market');
    t.assert(await hasLink('Marshmallow Meadow'), 'the Troll Tunnel shortcut links the market to the meadow');
    // ----- Marshmallow Meadow
    await go('Marshmallow Meadow');
    t.assert(!(await hasLink('Marshmallow Meadow - Balloon Field')), 'the balloon field is closed before the timing puzzles');
    await t.clickAction('Gather Cloud Fluff');
    await leaveDialog('Marshmallow Meadow');
    t.assert((await V()).inventory.includes('Cloud Fluff'), 'Cloud Fluff collected');
    await t.clickAction('Watch the Pads');
    await t.type('hop1', '5');
    await t.type('hop1', '6');
    await leaveDialog('Marshmallow Meadow');
    t.assert(!(await hasLink('Marshmallow Meadow - Balloon Field')), 'Brave play needs the second timing puzzle');
    await t.clickAction('Watch the Cloud Stream');
    await t.type('hop2', '9');
    await leaveDialog('Marshmallow Meadow');
    await t.clickAction('Try the Triple Pads');
    await t.type('triplehop', '12');
    t.assert((await V()).starLog.includes('master:triplehop'), 'the triple-pad Master Challenge earns a star');
    await leaveDialog('Marshmallow Meadow');
    t.assert(await hasLink('Marshmallow Meadow - Balloon Field'), 'the balloon field opens');
    // ----- Crystal Hall (cave expansion)
    await t.play('Cave Side Tunnel');
    t.assert(await hasLink('Crystal Hall'), 'the side tunnel leads to the Crystal Hall');
    await go('Crystal Hall');
    await t.clickAction('Read the Wall Carvings');
    t.assert((await dialogText()).includes('gold, pink, blue'), 'the carvings show the tune');
    await leaveDialog('Crystal Hall');
    await t.clickAction('Touch the Singing Crystals');
    await t.type('crystaltune', 'gold blue pink');
    t.assert((await V()).crystalTuneSolved !== 1, 'a wrong tune is rejected');
    await t.type('crystaltune', 'gold, pink, blue');
    t.assert((await V()).inventory.includes('Singing Crystal Shard'), 'the singing crystal gives a shard');
    await leaveDialog('Crystal Hall');
    await t.clickAction('Play the Tune Backward');
    await t.type('crystalback', 'blue, pink, gold');
    t.assert((await V()).starLog.includes('master:crystalback'), 'the backward tune Master Challenge earns a star');
    await leaveDialog('Crystal Hall');
    // ----- trades and balloon repair
    await t.play('Sugarplum Market');
    for (const [label, got] of [['Trade Cloud Fluff', 'Sugar Silk'], ['Trade Gingerbread Cookie', 'Peppermint Rope'], ['Trade Crystal Shard', 'Glow Candle']]) {
      await t.clickAction('Trade with Madam Marzipan');
      await dialogButton(label);
      t.assert((await here()) === 'Sugarplum Market', 'trade closes back at the market');
      t.assert((await V()).inventory.includes(got), 'traded for ' + got);
    }
    t.assert((await V()).trades.length === 3, 'three trades are recorded');
    await t.play('Marshmallow Meadow - Balloon Field');
    for (const label of ['Patch the Tear with Sugar Silk', 'Tie On the Peppermint Rope', 'Light the Glow Candle']) {
      await t.clickAction('Fix the Balloon');
      await dialogButton(label);
    }
    t.assert((await V()).balloonSilk === 1 && (await V()).balloonRope === 1 && (await V()).balloonLight === 1, 'all three balloon parts are fixed');
    await t.clickAction('Fix the Balloon');
    t.assert((await V()).balloonRepaired === 1, 'the balloon is repaired');
    await leaveDialog('Marshmallow Meadow - Balloon Field');
    // ----- Cozy play style: two tolls, one timing puzzle
    await t.set({ mode: 'cozy', tollsPaid: 2, meadowHop2: 0 });
    await t.play('Licorice Bridge');
    t.assert(await hasLink('Marshmallow Meadow'), 'Cozy play opens the bridge after two tolls');
    await t.play('Marshmallow Meadow');
    t.assert(await hasLink('Marshmallow Meadow - Balloon Field'), 'Cozy play needs only the first timing puzzle');
    await t.set({ mode: 'brave' });
    // ----- the map lists the new places
    await t.play('Candy Cane Lane');
    const places = await page.evaluate(() => SugarCube.setup.mapPlaces.map(p => p.id));
    t.assert(['market', 'hamlet', 'bridge', 'meadow', 'crystal'].every(id => places.includes(id)), 'the map lists the new Act I places');
  }
};
