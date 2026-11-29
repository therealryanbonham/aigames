// M8 suite: The Storybook Wood (Act VII). Plays the three substories (core and Master), the Storyteller's Table, the epilogue choices, the Journal ending, the Storyteller's Lantern and the Departure.
module.exports = {
  name: 'm8',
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
    async function chooseEnding(text) {
      await page.click('#passages a:has-text("' + text + '")');
      await page.waitForFunction(() => SugarCube.State.passage === 'Storybook Wood - Lantern Lit', null, { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(80);
      await t.checkErrors('ending choice');
    }
    // ----- Brave run: arrival and hub
    await t.set({ mode: 'brave', act: 4, answerState: {}, lanterns: [], sorrelIslandReunion: 1, observatoryOpen: 1, freeEnding: '', storyEnding: '', storybookDone: 0 });
    await t.play('Dreamway Observatory');
    await go('Voyage - Page Boat 1');
    await go('Voyage - Page Boat Landing');
    await go('Storybook Wood - Arrival');
    t.assert((await V()).woodMet === 1, 'the wood is entered');
    await go('Storybook Wood Clearing');
    t.assert(await hasLink("Builders' Meadow") && await hasLink('Beanstalk Garden') && await hasLink('Gossip Glade') && await hasLink('Dreamway Observatory'), 'the clearing links to three substories and the Observatory');
    t.assert(!(await hasLink("Storybook Wood - Storyteller's Table")), 'the Table waits for the three stories');
    await talk('Talk to Bartholomew', 'Storybook Wood Clearing');
    t.assert((await V()).bookwormTalked === 1, 'Bartholomew is met');
    // ----- Three Builders
    await go("Builders' Meadow");
    await talk('Talk to the Builders', "Builders' Meadow");
    await go("Builders' Meadow - Story Stones");
    t.assert(!(await hasAction('Count the Loop')), 'the Master loop waits for the core puzzle');
    await solve('Order the Story Stones', 'builderorder', 'plan wind build hide cheer', 'Plan, build, wind, hide, cheer', "Builders' Meadow - Story Stones");
    t.assert((await V()).builderOrderSolved === 1, 'the builders tale is ordered');
    await solve('Count the Loop', 'builderloop', '4', '3', "Builders' Meadow - Story Stones");
    t.assert((await V()).builderLoopSolved === 1, 'the Master loop is solved');
    // ----- Beanstalk
    await t.play('Beanstalk Garden');
    await talk('Talk to the Gardener', 'Beanstalk Garden');
    await go('Beanstalk Garden - Tall Roots');
    t.assert(!(await hasAction('Measure the Stalk')), 'the Master stalk waits for the core puzzle');
    await solve('Read the Sign', 'beancause', '4', '2', 'Beanstalk Garden - Tall Roots');
    t.assert((await V()).beanCauseSolved === 1, 'the stalk is stopped');
    await solve('Measure the Stalk', 'beanchain', '24', '34', 'Beanstalk Garden - Tall Roots');
    t.assert((await V()).beanChainSolved === 1, 'the Master stalk is solved');
    // ----- Wrong Retelling
    await t.play('Gossip Glade');
    await talk('Talk to Dame Chatterwing', 'Gossip Glade');
    await go("Gossip Glade - Hooded Girl's Path");
    t.assert(!(await hasAction('Check the Long Retelling')), 'the Master retelling waits for the core puzzle');
    await solve('Compare the Tales', 'retellmistake', '2', '3', "Gossip Glade - Hooded Girl's Path");
    t.assert((await V()).retellSolved === 1, 'the retelling mistake is found');
    await solve('Check the Long Retelling', 'retellmaster', '3 5', '3, 5, 6', "Gossip Glade - Hooded Girl's Path");
    t.assert((await V()).retellMasterSolved === 1, 'the Master retelling is solved');
    // ----- Sorrel, then the Table
    await t.play('Storybook Wood Clearing');
    await go('Storybook Wood - Sorrel Reads');
    t.assert((await V()).woodSorrelRead === 1, 'the Sorrel scene plays');
    await go('Storybook Wood Clearing');
    await go("Storybook Wood - Storyteller's Table");
    t.assert(!((await V()).lanterns || []).includes('Storyteller\u2019s Lantern'), 'the lantern is dark before an ending');
    await chooseEnding('big picnic');
    let v = await V();
    t.assert(v.storyEnding === 'picnic' && v.storybookDone === 1 && v.lanterns.includes('Storyteller\u2019s Lantern'), 'the picnic ending lights the lantern');
    t.assert((await t.text('#passages')).includes('picnic'), 'the epilogue shows the picnic ending');
    t.assert(v.deeds.some(d => d.key === 'storytellerLantern') && v.deeds.some(d => d.key === 'loopBreaker') && v.deeds.some(d => d.key === 'stalkMeasurer') && v.deeds.some(d => d.key === 'truthSpotter'), 'deeds are earned');
    t.assert((await page.locator('.caption-lanterns .lantern.lit').count()) === 1, 'one lantern icon is lit');
    // ----- Free ending (Brave) and the Journal
    await go('Storybook Wood - Free Ending');
    await page.click('button:has-text("Save My Ending")');
    t.assert(((await V()).freeEnding || '') === '', 'an empty ending is not saved');
    await page.fill('#free-ending', 'They built a library of kind dreams.');
    await page.click('button:has-text("Save My Ending")');
    await page.waitForTimeout(100);
    t.assert((await V()).freeEnding === 'They built a library of kind dreams.', 'the free ending is saved');
    await page.evaluate(() => SugarCube.setup.openJournal());
    t.assert((await t.text('.journal')).includes('They built a library of kind dreams.'), 'the Journal shows the free ending');
    await t.closeDialog();
    await go('Storybook Wood - Lantern Lit');
    await go('Storybook Wood - Departure');
    await go('Dreamway Observatory');
    t.assert((await t.text('#passages')).includes('Book Door (lantern lit)'), 'the book door is marked lit');
    await t.play('Storybook Wood - Lantern Lit');
    t.assert((await V()).lanterns.filter(l => l === 'Storyteller\u2019s Lantern').length === 1, 'the lantern lights once');
    // ----- Cozy sizes and the other endings
    await t.set({ mode: 'cozy', answerState: {}, builderOrderSolved: 0, beanCauseSolved: 0, retellSolved: 0, storybookDone: 0, lanterns: [], freeEnding: '', storyEnding: '' });
    await t.play("Builders' Meadow - Story Stones");
    await solve('Order the Story Stones', 'builderorder', null, 'build wind hide', "Builders' Meadow - Story Stones");
    await t.play('Beanstalk Garden - Tall Roots');
    await solve('Read the Sign', 'beancause', null, '2', 'Beanstalk Garden - Tall Roots');
    await t.play("Gossip Glade - Hooded Girl's Path");
    await solve('Compare the Tales', 'retellmistake', '3', '2', "Gossip Glade - Hooded Girl's Path");
    await t.play("Storybook Wood - Storyteller's Table");
    await chooseEnding('set sail');
    t.assert((await V()).storyEnding === 'sail' && (await t.text('#passages')).includes('boat'), 'the sail ending changes the epilogue');
    t.assert(!(await hasLink('Storybook Wood - Free Ending')), 'the free ending is offered to Brave players only');
    await t.set({ storybookDone: 0, lanterns: [] });
    await t.play("Storybook Wood - Storyteller's Table");
    await chooseEnding('sing together');
    t.assert((await t.text('#passages')).includes('sang together'), 'the song ending changes the epilogue');
    await t.set({ storybookDone: 0, lanterns: [] });
    await t.play("Storybook Wood - Storyteller's Table");
    await chooseEnding('fall asleep');
    t.assert((await t.text('#passages')).includes('dreamed of tomorrow'), 'the dream ending changes the epilogue');
    // ----- map
    const ids = await page.evaluate(() => SugarCube.setup.mapPlaces.map(p => p.id));
    t.assert(ids.includes('storybook'), 'the map lists the Storybook Wood');
  }
};
