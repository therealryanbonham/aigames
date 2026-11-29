// M4 suite: the Wide Sea (Act III expansion).
// Plays the Sea Chart, Fog Bank, Lighthouse Isle, Choir Reef, the Pirate Cove saga and the reworked Tidon riddles.
// Each puzzle is typed in through its answer box (core, then Master Challenge).
module.exports = {
  name: 'm4',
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
    // ----- setup: act 3 sailor, brave style, fresh answers
    await t.set({ mode: 'brave', act: 3, answerState: {}, shipUpgrades: [], whaleFound: false, randomRiddles: [], sailingEvents: [] });
    await t.play('Open Sea');
    t.assert(await hasLink('Sea Chart'), 'the Open Sea links to the Sea Chart');
    await go('Sea Chart');
    t.assert(!(await hasLink('Lighthouse Isle')) && !(await hasLink('Pirate Cove')), 'places stay hidden until the chart is read');
    // ----- Sea Chart
    await solve('Read the Chart', 'chartroute', 'east, north', 'east, east, east, north, north, north', 'Sea Chart');
    t.assert((await V()).chartRead === 1, 'the chart is read');
    t.assert(await hasLink('Lighthouse Isle') && await hasLink('Pirate Cove') && await hasLink('Fog Bank'), 'the chart links to the lighthouse, cove and fog');
    await solve('Plot a Hard Course', 'chartplot', '8', '10', 'Sea Chart');
    t.assert((await V()).chartPlotted === 1, 'the Master course is plotted');
    await t.clickAction('Check the Ship');
    await leaveDialog('Sea Chart');
    // ----- Fog Bank
    await go('Fog Bank');
    t.assert(!(await hasLink('Choir Reef')), 'the reef stays hidden inside the fog');
    await solve('Steer by the Star', 'fogstar', 'west', 'east', 'Fog Bank');
    t.assert((await V()).fogCleared === 1 && await hasLink('Choir Reef'), 'the fog clears and the reef link appears');
    await solve('Try the Backward Star Test', 'fogback', 'in front', 'behind you', 'Fog Bank');
    // ----- Choir Reef
    await go('Choir Reef');
    t.assert(!(await hasAction('Sing the Missing Part')), 'the tune waits for Conductor Tamsin');
    await t.clickAction('Talk to Conductor Tamsin');
    await leaveDialog('Choir Reef');
    await solve('Sing the Missing Part', 'reeftune', 'red, red, red, red', 'blue, yellow, red, green', 'Choir Reef');
    t.assert((await V()).reefTuneSolved === 1 && (await V()).shipUpgrades.includes('chime'), 'the reef gives the chime');
    await solve('Sing the Big Song Backwards', 'reefback', 'red, green, green, blue, yellow', 'yellow, blue, green, green, red', 'Choir Reef');
    // ----- Lighthouse
    await go('Sea Chart');
    await go('Lighthouse Isle');
    await t.clickAction('Talk to the Keeper');
    await leaveDialog('Lighthouse Isle');
    await go('Lighthouse - Lamp Room');
    t.assert(!(await hasAction('Try the Three Mirrors')), 'the three mirrors wait for the lamp');
    await solve('Turn the Mirror', 'lampmirror', 'left', 'leaning right', 'Lighthouse - Lamp Room');
    let v = await V();
    t.assert(v.lampLit === 1 && v.shipUpgrades.includes('spyglass') && v.inventory.includes('Spyglass') && v.inventory.includes('Map Half B'), 'the lamp is lit; spyglass and map half given');
    await solve('Try the Three Mirrors', 'threemirrors', 'left, left, left', 'right, left, left', 'Lighthouse - Lamp Room');
    // ----- Pirate Cove
    await go('Lighthouse Isle');
    await go('Sea Chart');
    await t.clickAction('Use the Spyglass');
    await leaveDialog('Sea Chart');
    await go('Pirate Cove');
    t.assert(!(await hasAction('Work Out the Tide')), 'the tide waits for the Captain');
    await t.clickAction('Talk to Captain Crumpet');
    await leaveDialog('Pirate Cove');
    await solve('Work Out the Tide', 'tiderescue', '4', '3', 'Pirate Cove');
    t.assert((await V()).nibRescued === 1, 'Nib is rescued');
    await solve('Help the Little Dinghy', 'tidemaster', '3', '5', 'Pirate Cove');
    t.assert(!(await hasLink('Pirate Cove - Palm Beach')), 'the palm beach waits for the joined map');
    await t.clickAction('Join the Torn Maps');
    t.assert((await V()).mapJoined === 1 && (await V()).inventory.includes('Treasure Map') && !(await V()).inventory.includes('Map Half B'), 'the maps join');
    await leaveDialog('Pirate Cove');
    await go('Pirate Cove - Palm Beach');
    await solve('Dig for Treasure', 'digtreasure', 'b2', 'D3', 'Pirate Cove - Palm Beach');
    t.assert((await V()).treasureFound === 1, 'the chest is found');
    await solve('Open the Secret Drawer', 'chestlock', '20', '21', 'Pirate Cove - Palm Beach');
    await t.clickAction('Share the Chest');
    await leaveDialog('Pirate Cove - Palm Beach');
    v = await V();
    t.assert(v.piratesFriends === 1 && v.shipUpgrades.length === 3 && (v.deeds || []).some(d => d.key === 'shipshape'), 'the pirates are friends and the ship is shipshape');
    // ----- Sea Pirates after friendship
    await t.set({ dragonOnBoat: 0, sailboatLinesCut: 1 });
    await t.play('Sea Pirates');
    t.assert(await hasLink('Magical Barrier'), 'friendly pirates let the ship pass');
    // ----- Tidon riddles draw on what the player has seen
    await t.set({ randomRiddles: [], answerState: {}, correctAnswers: 0, currentRiddleIndex: 0 });
    await t.play('Riddle');
    v = await V();
    t.assert(v.randomRiddles.length === 3 && v.randomRiddles.every(r => r.story), 'all three Brave riddles come from the journey');
    for (let i = 0; i < 3; i++) {
      const r = (await V()).randomRiddles[i];
      await t.type('riddle-' + i, 'zzzz');
      await t.type('riddle-' + i, r.answer);
      await page.click('#passages a:has-text("Go on")').catch(() => {});
      await page.waitForTimeout(80);
    }
    t.assert((await V()).correctAnswers === 3, 'the three journey riddles are answered');
    await solve("Try Tidon's Hard Riddle", 'tidonmaster', 'tree', 'footsteps', 'Riddle');
    // ----- Cozy sizes
    await t.set({ mode: 'cozy', answerState: {}, randomRiddles: [], correctAnswers: 0, currentRiddleIndex: 0 });
    await t.play('Riddle');
    t.assert((await V()).randomRiddles.length === 2, 'Cozy asks two riddles');
    await t.set({ chartRead: 0 });
    await t.play('Sea Chart');
    await solve('Read the Chart', 'chartroute', null, 'east, north', 'Sea Chart');
    await t.set({ nibRescued: 0 });
    await t.play('Pirate Cove');
    await solve('Work Out the Tide', 'tiderescue', null, '2', 'Pirate Cove');
    await t.set({ treasureFound: 0 });
    await t.play('Pirate Cove - Palm Beach');
    await solve('Dig for Treasure', 'digtreasure', null, 'D2', 'Pirate Cove - Palm Beach');
    await t.set({ reefTuneSolved: 0 });
    await t.play('Choir Reef');
    await solve('Sing the Missing Part', 'reeftune', null, 'blue, yellow, red', 'Choir Reef');
    // ----- map
    const ids = await page.evaluate(() => SugarCube.setup.mapPlaces.map(p => p.id));
    t.assert(['chart', 'lighthouse', 'reef', 'cove'].every(i => ids.includes(i)), 'the map lists the four new places');
  }
};
