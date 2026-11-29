// M7 suite: Tick-Tock Town (Act VI). Plays Teach Cogsby, the Gear Gallery, Lamp Street (core and Master), Marco's reunion, the Brass Lantern and the Departure.
module.exports = {
  name: 'm7',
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
    // ----- Brave run: arrival and hub
    await t.set({ mode: 'brave', act: 4, answerState: {}, lanterns: [], sorrelIslandReunion: 1, observatoryOpen: 1, carvelloLetter: 1 });
    await t.play('Dreamway Observatory');
    await go('Voyage - Cog Rail 1');
    await go('Voyage - Cog Rail Landing');
    await go('Tick-Tock Town - Arrival');
    t.assert((await V()).tickMet === 1, 'Tick-Tock arrival is seen');
    await go('Tick-Tock Town Square');
    t.assert(await hasLink("Cogsby's Workshop") && await hasLink('Gear Gallery') && await hasLink('Lamp Street') && await hasLink('Dreamway Observatory'), 'the hub links to three substories and the Observatory');
    await talk('Talk to Cogsby', 'Tick-Tock Town Square');
    t.assert((await V()).clankMet === 1, 'Cogsby is met');
    await go("Tick-Tock Town - Mayor's Hall");
    t.assert(!(await hasLink("Marco's Clock Shop")), "Marco's shop waits for the three substories");
    await talk('Talk to the Mayor', "Tick-Tock Town - Mayor's Hall");
    // ----- Teach Cogsby
    await t.play("Cogsby's Workshop");
    await talk('Ask About Commands', "Cogsby's Workshop");
    await go("Cogsby's Workshop - Parts Bench");
    t.assert(!(await hasAction('Teach Cogsby to Repeat')), 'the Master repeat waits for the core puzzle');
    await solve('Teach Cogsby', 'teachclank', 'right right down down', 'right, down, down, right, right, down', "Cogsby's Workshop - Parts Bench");
    t.assert((await V()).teachSolved === 1, 'Cogsby is taught');
    await solve('Teach Cogsby to Repeat', 'clankrepeat', '8', '10', "Cogsby's Workshop - Parts Bench");
    t.assert((await V()).teachMasterSolved === 1, 'the Master repeat is solved');
    // ----- Gear Gallery
    await t.play('Gear Gallery');
    await talk('Read the Gear Rules', 'Gear Gallery');
    await go('Gear Gallery - Great Wheel Room');
    t.assert(!(await hasAction('Study the Double Chain')), 'the Master gears wait for the core puzzle');
    await solve('Study the Gear Chain', 'geartrain', '3', '1', 'Gear Gallery - Great Wheel Room');
    t.assert((await V()).gearsSolved === 1, 'the gear chain is solved');
    await solve('Study the Double Chain', 'gearmaster', '15', '5', 'Gear Gallery - Great Wheel Room');
    t.assert((await V()).gearMasterSolved === 1, 'the Master gears are solved');
    // ----- Lamp Street
    await t.play('Lamp Street');
    await talk('Read the Lamp Rules', 'Lamp Street');
    await go('Lamp Street - Lamp Door');
    t.assert(!(await hasAction('Read the Door Lamps')), 'the Master lamps wait for the core puzzle');
    await solve('Set the Lamps', 'lamppanels', '1101', '1 0 1 1', 'Lamp Street - Lamp Door');
    t.assert((await V()).lampsSolved === 1, 'the lamps are set');
    await solve('Read the Door Lamps', 'lampdoor', '23', '22', 'Lamp Street - Lamp Door');
    t.assert((await V()).lampMasterSolved === 1, 'the Master lamps are solved');
    // ----- Mayor opens the way, Marco
    await t.play("Tick-Tock Town - Mayor's Hall");
    await go("Marco's Clock Shop");
    t.assert(!(await hasLink('Tick-Tock Town - Clock Tower')), 'the tower waits for the reunion');
    await talk('Talk to Marco', "Marco's Clock Shop");
    t.assert((await V()).marcoReunion === 1, 'Marco is met');
    await talk("Share Carvello's News", "Marco's Clock Shop");
    t.assert((await V()).marcoLetterRead === 1 && (await V()).deeds.some(d => d.key === 'marcosFriend'), "Marco hears his father's news");
    await go('Tick-Tock Town - Clock Tower');
    t.assert(!(await hasLink('Tick-Tock Town - Lantern Lit')), 'the lantern waits for the clock');
    await solve('Set the Clock', 'brasstime', '9', '1', 'Tick-Tock Town - Clock Tower');
    t.assert((await V()).clockSet === 1, 'the clock is set');
    await go('Tick-Tock Town - Lantern Lit');
    const v = await V();
    t.assert(v.lanterns.includes('Brass Lantern') && v.tickTockDone === 1, 'the Brass Lantern is lit');
    t.assert(v.deeds.some(d => d.key === 'brassLantern') && v.deeds.some(d => d.key === 'gearMaster') && v.deeds.some(d => d.key === 'lampReader') && v.deeds.some(d => d.key === 'clankTeacher'), 'deeds are earned');
    t.assert((await page.locator('.caption-lanterns .lantern.lit').count()) === 1, 'one lantern icon is lit');
    await go('Tick-Tock Town - Departure');
    await go('Dreamway Observatory');
    t.assert((await t.text('#passages')).includes('Gear Door (lantern lit)'), 'the gear door is marked lit');
    await t.play('Tick-Tock Town - Lantern Lit');
    t.assert((await V()).lanterns.filter(l => l === 'Brass Lantern').length === 1, 'the lantern lights once');
    // ----- Cozy sizes, and Marco without the letter
    await t.set({ mode: 'cozy', answerState: {}, teachSolved: 0, gearsSolved: 0, lampsSolved: 0, clockSet: 0, marcoReunion: 0, marcoLetterRead: 0, carvelloLetter: 0 });
    await t.play("Cogsby's Workshop - Parts Bench");
    await solve('Teach Cogsby', 'teachclank', null, 'right right down down', "Cogsby's Workshop - Parts Bench");
    await t.play('Gear Gallery - Great Wheel Room');
    await solve('Study the Gear Chain', 'geartrain', 'clockwise', 'counterclockwise', 'Gear Gallery - Great Wheel Room');
    await t.play('Lamp Street - Lamp Door');
    await solve('Set the Lamps', 'lamppanels', null, '101', 'Lamp Street - Lamp Door');
    await t.play('Tick-Tock Town - Clock Tower');
    await solve('Set the Clock', 'brasstime', null, '6', 'Tick-Tock Town - Clock Tower');
    await t.play("Marco's Clock Shop");
    await talk('Talk to Marco', "Marco's Clock Shop");
    await talk("Share Carvello's News", "Marco's Clock Shop");
    t.assert((await V()).marcoLetterRead === 1, 'Marco hears the news even without the letter');
    // ----- map
    const ids = await page.evaluate(() => SugarCube.setup.mapPlaces.map(p => p.id));
    t.assert(ids.includes('ticktock'), 'the map lists Tick-Tock Town');
  }
};
