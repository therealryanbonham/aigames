// M10 suite: The Hollow of Forgotten Dreams (Act IX). Needs all four lanterns, plays the Library (three dreams and the Master shelf count),
// the Memory Maze (core doors and the Master match), the Staircase (mirror, turning rooms, Master walk), the shy Nightmares, the Sorrel and
// Wisp bench scene, Dream Seeds (hooks in earlier acts and the Hollow), the Dream Heart and Grimble's glimpse, then the Cozy sizes.
module.exports = {
  name: 'm10',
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
    async function talk(label, back) { await t.clickAction(label); await leaveDialog(back); }
    async function choose(text, expected) {
      await page.click('#passages a:has-text("' + text + '")');
      await page.waitForFunction(n => SugarCube.State.passage === n, expected, { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(80);
      await t.checkErrors('choice "' + text + '"');
      t.assert((await here()) === expected, 'choice "' + text + '" led to ' + expected + ' (now at ' + (await here()) + ')');
    }
    const L4 = ['Winter Lantern', 'Brass Lantern', 'Storyteller\u2019s Lantern', 'Dragonfire Lantern'];
    // ----- the door needs four lanterns
    await t.set({ mode: 'brave', act: 4, answerState: {}, lanterns: L4.slice(0, 3), sorrelIslandReunion: 1, observatoryOpen: 1, hollowDone: 0, dreamSeeds: 0, seedLog: [] });
    await t.play('Dreamway Observatory');
    t.assert(!(await hasLink('Voyage - Silver Stair 1')), 'the Silver Door waits for four lanterns');
    await t.play('Forgotten Hollow - Arrival');
    t.assert((await here()) === 'Dreamway Observatory', 'the arrival sends you back with only three lanterns');
    await t.set({ lanterns: L4 });
    await t.play('Dreamway Observatory');
    t.assert(await hasLink('Voyage - Silver Stair 1'), 'the Silver Door appears with four lanterns');
    t.assert(await hasAction('Fly Home to the Castle'), 'the way home is still offered');
    await go('Voyage - Silver Stair 1');
    await go('Voyage - Silver Stair Landing');
    await go('Forgotten Hollow - Arrival');
    let v = await V();
    t.assert(v.hollowMet === 1 && v.act === 9, 'the Hollow is entered and Act IX starts');
    await go('Forgotten Hollow');
    t.assert(await hasLink('Dream Library') && await hasLink('Memory Maze') && await hasLink('Staircase to Nowhere') && await hasLink('Dreamway Observatory'), 'the hub links to the three substories and the Observatory');
    t.assert(!(await hasLink('Forgotten Hollow - Dream Heart')), 'the Dream Heart waits for the substories');
    t.assert(!(await hasLink("Forgotten Hollow - Wisp's Bench")), 'the bench waits for Wisp\u2019s talk');
    await talk('Talk to Wisp', 'Forgotten Hollow');
    t.assert((await V()).wispTalked === 1, 'Wisp is met');
    // ----- seeds
    await t.set({ dreamSeeds: 0, seedLog: [] });
    await talk('Look in the Seed Pouch', 'Forgotten Hollow');
    await page.evaluate(() => { SugarCube.setup.addSeed('testkey'); SugarCube.setup.addSeed('testkey'); });
    v = await V();
    t.assert(v.dreamSeeds === 1 && v.seedLog.length === 1, 'a Dream Seed counts only once per key');
    await t.set({ dreamSeeds: 0, seedLog: [], heartTrialDone: 0, heartChoice: 'warm' });
    await t.play('Emberhollow - Heart Door');
    t.assert((await V()).seedLog.includes('heart'), 'an earlier kindness choice (Emberhollow heart door) gives a seed');
    await t.set({ dreamSeeds: 0, seedLog: [], everwinterDone: 0 });
    await t.play('Everwinter - Lantern Lit');
    t.assert((await V()).seedLog.includes('warden'), 'Warden Hoarfrost\u2019s laugh gives a seed');
    await t.set({ dreamSeeds: 0, seedLog: [] });
    await t.play('Forgotten Hollow');
    // ----- shy Nightmares
    await go('Forgotten Hollow - Shy Nightmares');
    await choose('Hum a soft lullaby', 'Forgotten Hollow - Shy Nightmares');
    v = await V();
    t.assert(v.nightmareKind === 'hum' && v.seedLog.includes('nightmares'), 'the Nightmares are comforted and a seed grows');
    t.assert((await t.text('#passages')).includes('never scary'), 'Wisp says they were never scary');
    // ----- Library
    await t.play('Forgotten Hollow');
    await go('Dream Library');
    t.assert(!(await hasAction('Count the Shelves')), 'the Master shelf count waits for three dreams');
    await page.evaluate(() => { SugarCube.State.variables.inventory.delete('Moonpetal Flower'); });
    await t.addItem('Lantern');
    await t.addItem('Friendly Pennant');
    await go('Dream Library - Window Dream');
    t.assert((await page.locator('#passages a:has-text("Hang your Lantern")').count()) === 1, 'the Lantern choice shows when carried');
    t.assert((await page.locator('#passages a:has-text("Moonpetal")').count()) === 0, 'an item not carried is not offered');
    await choose('Hang your Lantern', 'Dream Library - Window Dream');
    t.assert((await V()).dreamWindow === 'lantern', 'the window dream is finished with the Lantern');
    await go('Dream Library');
    await go('Dream Library - Bell Dream');
    await choose('Hum a little tune', 'Dream Library - Bell Dream');
    t.assert((await V()).dreamBell === 'hum', 'the bell dream can finish with no item');
    await go('Dream Library');
    await go('Dream Library - Boat Dream');
    await choose('Tie your Friendly Pennant', 'Dream Library - Boat Dream');
    t.assert((await V()).dreamBoat === 'pennant', 'the boat dream is finished with the Pennant');
    await go('Dream Library');
    t.assert(await hasAction('Count the Shelves'), 'the Master shelf count opens');
    await solve('Count the Shelves', 'shelfcount', '18', '24', 'Dream Library');
    t.assert((await V()).libraryMasterSolved === 1, 'the shelf count is solved');
    t.assert((await V()).seedLog.includes('dreamWindow') && (await V()).seedLog.includes('library'), 'library seeds are gathered');
    // ----- Maze (Brave: three doors)
    await t.play('Forgotten Hollow');
    await go('Memory Maze');
    t.assert(!(await hasLink('Memory Maze - Heart Room')), 'the Heart Room waits for the doors');
    await go('Memory Maze - Candy Room');
    await solve('Answer the Candy Door', 'mazecandy', 'marzipan', 'Sorrel', 'Memory Maze - Candy Room');
    await go('Memory Maze');
    await go('Memory Maze - Island Room');
    await solve('Answer the Rooster Door', 'mazeisland', 'sorrel', 'the Village Chief', 'Memory Maze - Island Room');
    await go('Memory Maze');
    t.assert(!(await hasLink('Memory Maze - Heart Room')), 'Brave needs the Sea Room too');
    await go('Memory Maze - Sea Room');
    await solve('Answer the Ship Door', 'mazesea', 'sorrel', 'Keeper Hollis', 'Memory Maze - Sea Room');
    await go('Memory Maze');
    await go('Memory Maze - Heart Room');
    t.assert((await here()) === 'Memory Maze - Heart Room', 'the Heart Room opens');
    await solve('Match Friends and Gifts', 'mazemaster', 'whistle charm spyglass chime cookie pennant', 'whistle, charm, spyglass, chime, pennant, cookie', 'Memory Maze - Heart Room');
    t.assert((await V()).mazeMasterSolved === 1, 'the friends and gifts are matched');
    // ----- Staircase
    await t.play('Forgotten Hollow');
    await go('Staircase to Nowhere');
    t.assert(!(await hasAction('Walk the Stairs')), 'the Master walk waits for the core puzzles');
    await go('Staircase - Mirror Landing');
    await solve('Read the Mirror', 'stairmirror', 'left up left left', 'right up right right', 'Staircase - Mirror Landing');
    await go('Staircase to Nowhere');
    await go('Staircase - Turning Rooms');
    await solve('Turn the Rooms', 'stairturn', 'north', 'west', 'Staircase - Turning Rooms');
    await go('Staircase to Nowhere');
    t.assert(await hasAction('Walk the Stairs'), 'the Master walk opens');
    await solve('Walk the Stairs', 'stairmaster', '2 3', '2 2', 'Staircase to Nowhere');
    t.assert((await V()).stairMasterSolved === 1, 'the Master walk is solved');
    // ----- Bench and the Dream Heart
    await t.play('Forgotten Hollow');
    t.assert(!(await hasLink('Forgotten Hollow - Dream Heart')), 'the Dream Heart still waits for the bench');
    await go("Forgotten Hollow - Wisp's Bench");
    t.assert((await t.text('#passages')).includes('Do you ever feel lonely, Wisp'), 'Sorrel talks with Wisp about loneliness');
    await choose('Sit between them', "Forgotten Hollow - Wisp's Bench");
    t.assert((await V()).wispBench === 1 && (await V()).seedLog.includes('wispBench'), 'the bench scene finishes with a seed');
    await go('Forgotten Hollow');
    t.assert(await hasLink('Forgotten Hollow - Dream Heart'), 'the Dream Heart opens');
    t.assert(!(await t.text('#passages')).includes('Grimble'), 'Grimble is not shown before the end');
    await go('Forgotten Hollow - Dream Heart');
    v = await V();
    t.assert(v.seedLog.includes('wispGift') && v.dreamSeeds >= 9, 'Seeds are counted (' + v.dreamSeeds + ')');
    t.assert(!v.grimbleGlimpsed, 'Grimble has not appeared yet');
    await go("Forgotten Hollow - Grimble's Glimpse");
    v = await V();
    t.assert(v.grimbleGlimpsed === 1 && v.deeds.some(d => d.key === 'grimbleGlimpse'), 'Grimble is glimpsed at the very end');
    await go('Forgotten Hollow - Departure');
    t.assert((await V()).hollowDone === 1, 'the Hollow is done');
    await go('Dreamway Observatory');
    t.assert(await hasLink('Voyage - Silver Stair 1') && (await t.text('#passages')).includes('Silver Door stands open'), 'the Silver Door is marked open');
    t.assert(await hasAction('Fly Home to the Castle'), 'the way home is offered');
    const seedsAfter = (await V()).dreamSeeds;
    await t.play('Forgotten Hollow - Dream Heart');
    t.assert((await V()).dreamSeeds === seedsAfter, 'revisiting does not give seeds twice');
    // ----- Cozy sizes
    await t.set({ mode: 'cozy', answerState: {}, mazeCandySolved: 0, mazeIslandSolved: 0, mazeSeaSolved: 0, stairMirrorSolved: 0, stairTurnSolved: 0 });
    await t.play('Memory Maze - Candy Room');
    await solve('Answer the Candy Door', 'mazecandy', null, 'dragon', 'Memory Maze - Candy Room');
    await t.play('Memory Maze - Island Room');
    await solve('Answer the Rooster Door', 'mazeisland', null, 'chief', 'Memory Maze - Island Room');
    await t.play('Memory Maze');
    t.assert(await hasLink('Memory Maze - Heart Room') && !(await hasLink('Memory Maze - Sea Room')), 'Cozy needs two doors and hides the Sea Room');
    await t.play('Staircase - Mirror Landing');
    await solve('Read the Mirror', 'stairmirror', null, 'right up', 'Staircase - Mirror Landing');
    await t.play('Staircase - Turning Rooms');
    await solve('Turn the Rooms', 'stairturn', 'north', 'south', 'Staircase - Turning Rooms');
    // ----- map and hint giver
    const ids = await page.evaluate(() => SugarCube.setup.mapPlaces.map(p => p.id));
    t.assert(ids.includes('hollow'), 'the map lists the Hollow');
    await t.play('Dream Library');
    t.assert((await page.evaluate(() => SugarCube.setup.hintGiver())) === 'Wisp', 'Wisp gives hints in the Hollow');
  }
};
