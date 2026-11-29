// M5 suite: Starfall Archipelago (Act IV) and the Dreamway Observatory.
// Plays the four sky islands (core and Master puzzles), the Star Keeper, the Observatory doors and the way home to the stand-in ending.
module.exports = {
  name: 'm5',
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
    const lanternIcons = () => page.locator('.caption-lanterns .lantern').count();
    // ----- setup: a player who has the crown and has come through the Echo Gate
    await t.set({ mode: 'brave', act: 3, crownFound: 1, answerState: {}, starsLit: [], lanterns: [], starKeeperMet: 0, starKeeperTalked: 0, crownRelit: 0, observatoryOpen: 0, sorrelIslandReunion: 1 });
    await t.play('Echo Gate');
    await go('Voyage - Shoe-Boat 1');
    await go('Voyage - Shoe-Boat Landing');
    await go('Starfall Archipelago');
    t.assert((await V()).act === 4, 'Starfall sets act 4');
    t.assert((await t.text('#passages')).includes('shoe'), 'the shoe-boat appears');
    t.assert((await lanternIcons()) === 4, 'four Dream Lantern icons show on screen in act 4');
    t.assert(await hasLink('Moon Island') && await hasLink('Cloud Island') && await hasLink('Lullaby Island') && await hasLink('Comet Island'), 'the archipelago links to four islands');
    await t.clickAction('Visit the Star Keeper');
    t.assert((await here()) === 'Star Keeper Lamp', 'the Star Keeper is visited');
    t.assert(!(await hasLink('Sorrel Flight - To the Observatory')), 'the Observatory waits for four stars');
    // ----- Moon Island
    await t.play('Moon Island');
    await t.clickAction('Talk to Pearl');
    await leaveDialog('Moon Island');
    await go('Moon Island - Moonpetal Glade');
    t.assert(!(await hasAction('Count the Slow Moon')), 'the Master moon waits for the core puzzle');
    await solve('Read the Moon Pool', 'moonphases', '3', '4', 'Moon Island - Moonpetal Glade');
    t.assert((await V()).moonPhasesSolved === 1 && (await V()).starsLit.includes('moon'), 'the Moon Star is lit');
    await solve('Count the Slow Moon', 'mooncycle', '3', '6', 'Moon Island - Moonpetal Glade');
    t.assert((await V()).moonMasterSolved === 1, 'the Master moon is solved');
    // ----- Cloud Island
    await t.play('Cloud Island');
    await t.clickAction('Talk to Fenn');
    await leaveDialog('Cloud Island');
    await go('Cloud Island - Weather Loft');
    await solve('Balance the Baskets', 'cloudbalance', '3', '4', 'Cloud Island - Weather Loft');
    t.assert((await V()).starsLit.includes('cloud'), 'the Cloud Star is lit');
    await solve('Weigh the Big Stones', 'cloudweights', '3', '4', 'Cloud Island - Weather Loft');
    // ----- Lullaby Island
    await t.play('Lullaby Island');
    await t.clickAction('Talk to Mistress Hush');
    await leaveDialog('Lullaby Island');
    await go('Lullaby Island - Harp Cave');
    await solve('Play the Tune Back', 'lullabytune', 'low, high, mid, low', 'mid, high, mid, low', 'Lullaby Island - Harp Cave');
    t.assert((await V()).starsLit.includes('lullaby'), 'the Lullaby Star is lit');
    await solve('Play It Backwards', 'lullabyback', 'low, mid, high, high', 'high, high, mid, low', 'Lullaby Island - Harp Cave');
    // ----- Keeper waits for the last star
    await t.play('Star Keeper Lamp');
    t.assert(!(await hasLink('Star Keeper - Crown Relit')), 'the crown stays dark with three stars lit');
    // ----- Comet Island
    await t.play('Comet Island');
    await t.clickAction('Talk to Zip');
    await leaveDialog('Comet Island');
    await go('Comet Island - Tail Track');
    await solve('Time the Comet', 'comettiming', '11', '3', 'Comet Island - Tail Track');
    t.assert((await V()).starsLit.length === 4, 'all four stars are lit');
    t.assert((await V()).deeds.some(d => d.key === 'starLighter'), 'the Star Lighter deed is earned');
    await solve('Watch Two Comets', 'cometmaster', '7', '12', 'Comet Island - Tail Track');
    // ----- Star Keeper relights the crown
    await t.play('Star Keeper Lamp');
    await go('Star Keeper - Crown Relit');
    t.assert((await V()).crownRelit === 1, 'the crown is relit');
    await go('Sorrel Flight - To the Observatory');
    await go('Voyage - Sky Flight 1');
    await go('Voyage - Sky Flight Landing');
    await go('Dreamway Observatory');
    t.assert((await V()).observatoryOpen === 1, 'the Observatory is open');
    t.assert(await hasLink('Voyage - Snow Slide 1') && await hasLink('Voyage - Cog Rail 1') && await hasLink('Voyage - Page Boat 1') && await hasLink('Voyage - Ember Wind 1'), 'four doors to Acts V to VIII');
    await t.clickAction('Look at the Lanterns');
    await leaveDialog('Dreamway Observatory');
    await t.clickAction('Talk to Sorrel');
    await leaveDialog('Dreamway Observatory');
    // ----- doors in any order, each with an arrival and a way back
    for (const [door, back] of [['Voyage - Ember Wind 1', 'Emberhollow - Arrival'], ['Voyage - Page Boat 1', 'Storybook Wood - Arrival'], ['Voyage - Cog Rail 1', 'Tick-Tock Town - Arrival'], ['Voyage - Snow Slide 1', 'Everwinter - Arrival']]) {
      await go(door);
      if (door.startsWith('Voyage')) { await go(door.replace(' 1', ' Landing')); await go(back); await go('Dreamway Observatory'); } else { await go(back); }
    }
    // ----- doors are marked when their lantern is lit, and the icons light up
    await t.set({ lanterns: ['Brass Lantern', 'Dragonfire Lantern'] });
    await t.play('Dreamway Observatory');
    t.assert((await t.text('#passages')).includes('Gear Door (lantern lit)') && (await t.text('#passages')).includes('Flame Door (lantern lit)'), 'lit doors are marked');
    t.assert(!(await t.text('#passages')).includes('Snowflake Door (lantern lit)'), 'dark doors are not marked');
    t.assert((await page.locator('.caption-lanterns .lantern.lit').count()) === 2, 'two lantern icons are lit');
    await page.waitForTimeout(100);
    // ----- the stand-in ending is reachable from the Observatory
    await t.clickAction('Fly Home to the Castle');
    t.assert((await here()) === 'Voyage Home - From the Sky', 'Fly Home leads to the voyage home');
    await go('Voyage - Home Wind 1');
    await go('Voyage - Home Wind Landing');
    await go('Castle Gate');
    t.assert((await t.text('#passages')).includes('Nightmare seal') && (await hasLink('Dreamway Observatory')), 'with unlit lanterns the Castle Gate stays sealed and offers the Observatory');
    await t.play('Castle');
    t.assert((await V()).endingReached !== 1, 'the finale waits for four lanterns and the Hollow');
    // ----- Cozy sizes
    await t.set({ mode: 'cozy', answerState: {}, moonPhasesSolved: 0, cloudWindSolved: 0, lullabySolved: 0, cometTimed: 0 });
    await t.play('Moon Island - Moonpetal Glade');
    await solve('Read the Moon Pool', 'moonphases', null, '2', 'Moon Island - Moonpetal Glade');
    await t.play('Cloud Island - Weather Loft');
    await solve('Balance the Baskets', 'cloudbalance', null, '2', 'Cloud Island - Weather Loft');
    await t.play('Lullaby Island - Harp Cave');
    await solve('Play the Tune Back', 'lullabytune', null, 'low high low', 'Lullaby Island - Harp Cave');
    await t.play('Comet Island - Tail Track');
    await solve('Time the Comet', 'comettiming', null, '5', 'Comet Island - Tail Track');
    // ----- map
    const ids = await page.evaluate(() => SugarCube.setup.mapPlaces.map(p => p.id));
    t.assert(['starfall', 'observatory'].every(i => ids.includes(i)), 'the map lists Starfall and the Observatory');
  }
};
