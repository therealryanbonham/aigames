// M6 suite: Everwinter (Act V). Plays the three substories (core and Master), the Warden, Sorrel's fire, the Winter Lantern and the Departure.
module.exports = {
  name: 'm6',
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
    await t.set({ mode: 'brave', act: 4, answerState: {}, lanterns: [], sorrelIslandReunion: 1, observatoryOpen: 1 });
    await t.play('Dreamway Observatory');
    await go('Voyage - Snow Slide 1');
    await go('Voyage - Snow Slide Landing');
    await go('Everwinter - Arrival');
    t.assert((await V()).everwinterMet === 1, 'Everwinter arrival is seen');
    await go('Everwinter Village');
    t.assert(await hasLink('Snowglobe Shop') && await hasLink('Frozen Lake') && await hasLink('Aurora Hill') && await hasLink('Dreamway Observatory'), 'the hub links to three substories and the Observatory');
    await talk('Talk to Mitten', 'Everwinter Village');
    t.assert((await V()).mittenMet === 1, 'Mitten is met');
    // The Warden's Hall is open but the lantern way is closed
    await go("Everwinter - Warden's Hall");
    t.assert(!(await hasLink("Everwinter - Sorrel's Careful Fire")), 'the lantern way waits for the three substories');
    await talk('Talk to the Warden', "Everwinter - Warden's Hall");
    // ----- Snowglobe Shop
    await t.play('Everwinter Village');
    await go('Snowglobe Shop');
    await talk('Talk to the Shopkeeper', 'Snowglobe Shop');
    await go('Snowglobe Shop - Back Shelf');
    t.assert(!(await hasAction('Turn the Shelf')), 'the Master shelf waits for the core puzzle');
    await solve('Match the Globes', 'globematch', '1234', '4213', 'Snowglobe Shop - Back Shelf');
    t.assert((await V()).globesSolved === 1, 'the globes are matched');
    await solve('Turn the Shelf', 'globeturn', 'cave', 'the shoe boat', 'Snowglobe Shop - Back Shelf');
    t.assert((await V()).globeMasterSolved === 1, 'the Master shelf is solved');
    // ----- Frozen Lake
    await t.play('Frozen Lake');
    await talk('Ask Mitten About Ice', 'Frozen Lake');
    await go('Frozen Lake - Slide Rink');
    t.assert(!(await hasAction('Slide the Big Block')), 'the Master slide waits for the core puzzle');
    await solve('Push the Block', 'slideblock', 'right right right', 'right, down, down, right, right, down, right', 'Frozen Lake - Slide Rink');
    t.assert((await V()).slideSolved === 1, 'the slide block is solved');
    await solve('Slide the Big Block', 'slidemaster', 'down right down right', 'Right, down, right, down', 'Frozen Lake - Slide Rink');
    t.assert((await V()).slideMasterSolved === 1, 'the Master slide is solved');
    // ----- Aurora
    await t.play('Aurora Hill');
    await talk('Read the Aurora Key', 'Aurora Hill');
    await go('Aurora Hill - Watching Place');
    t.assert(!(await hasAction('Read the Rainbow Lights')), 'the Master aurora waits for the core puzzle');
    await solve('Read the Lights', 'auroramsg', 'snow', 'Warm Tea', 'Aurora Hill - Watching Place');
    t.assert((await V()).auroraSolved === 1, 'the aurora message is solved');
    await solve('Read the Rainbow Lights', 'auroramaster', 'bead', 'beaded', 'Aurora Hill - Watching Place');
    t.assert((await V()).auroraMasterSolved === 1, 'the Master aurora is solved');
    // ----- Warden, Sorrel, lantern
    await t.play("Everwinter - Warden's Hall");
    await go("Everwinter - Sorrel's Careful Fire");
    await go('Everwinter - Lantern Square');
    t.assert(!(await hasLink('Everwinter - Lantern Lit')), 'the lantern waits for the measuring');
    await solve('Measure the Fire', 'heatgauge', '3', '2', 'Everwinter - Lantern Square');
    t.assert((await V()).heatSolved === 1, 'the heat is measured');
    await go('Everwinter - Lantern Lit');
    const v = await V();
    t.assert(v.lanterns.includes('Winter Lantern') && v.everwinterDone === 1 && v.wardenLaughed === 1, 'the Winter Lantern is lit and the Warden laughs');
    t.assert(v.deeds.some(d => d.key === 'winterLantern') && v.deeds.some(d => d.key === 'icePlanner'), 'deeds are earned');
    t.assert((await page.locator('.caption-lanterns .lantern.lit').count()) === 1, 'one lantern icon is lit');
    await go('Everwinter - Departure');
    await go('Dreamway Observatory');
    t.assert((await t.text('#passages')).includes('Snowflake Door (lantern lit)'), 'the snowflake door is marked lit');
    // ----- the lantern does not light twice
    await t.play('Everwinter - Lantern Lit');
    t.assert((await V()).lanterns.filter(l => l === 'Winter Lantern').length === 1, 'the lantern lights once');
    // ----- Cozy sizes
    await t.set({ mode: 'cozy', answerState: {}, globesSolved: 0, slideSolved: 0, auroraSolved: 0, heatSolved: 0 });
    await t.play('Snowglobe Shop - Back Shelf');
    await solve('Match the Globes', 'globematch', null, '312', 'Snowglobe Shop - Back Shelf');
    await t.play('Frozen Lake - Slide Rink');
    await solve('Push the Block', 'slideblock', null, 'right right down down right', 'Frozen Lake - Slide Rink');
    await t.play('Aurora Hill - Watching Place');
    await solve('Read the Lights', 'auroramsg', null, 'SNOW', 'Aurora Hill - Watching Place');
    await t.play('Everwinter - Lantern Square');
    await solve('Measure the Fire', 'heatgauge', null, '3', 'Everwinter - Lantern Square');
    // ----- map and hint giver
    const ids = await page.evaluate(() => SugarCube.setup.mapPlaces.map(p => p.id));
    t.assert(ids.includes('everwinter'), 'the map lists Everwinter');
  }
};
