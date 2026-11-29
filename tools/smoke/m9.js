// M9 suite: Emberhollow (Act VIII). Plays the Four Trials, the Egg Shelf (core and Master), Sorrel's Story, the Dragonfire Lantern, and then
// completes all four realms in a different order to confirm the Observatory shows four lit lanterns.
module.exports = {
  name: 'm9',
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
    // ----- Brave run: arrival and hub
    await t.set({ mode: 'brave', act: 4, answerState: {}, lanterns: [], sorrelIslandReunion: 1, observatoryOpen: 1, emberDone: 0 });
    await t.play('Dreamway Observatory');
    t.assert((await t.text('#passages')).includes('Flame Door'), 'the flame door is offered');
    await go('Voyage - Ember Wind 1');
    await go('Voyage - Ember Wind Landing');
    await go('Emberhollow - Arrival');
    t.assert((await V()).emberMet === 1, 'Emberhollow is entered');
    await go('Emberhollow Hollow');
    t.assert(await hasLink('Emberhollow - Trial Grounds') && await hasLink("Emberhollow - Elder's Den") && await hasLink('Emberhollow - Egg Shelf') && await hasLink('Dreamway Observatory'), 'the hollow links to the three substories and the Observatory');
    t.assert(!(await hasLink("Emberhollow - Sorrel's Choice")), 'the Lantern Hall waits for the substories');
    await talk('Talk to Pip', 'Emberhollow Hollow');
    await talk('Talk to the Cousins', 'Emberhollow Hollow');
    t.assert((await V()).pipMet === 1 && (await V()).cousinsMet === 1, 'Pip and the cousins are met');
    // ----- Elder
    await go("Emberhollow - Elder's Den");
    await talk('Talk to Elder Cinderwing', "Emberhollow - Elder's Den");
    t.assert((await V()).cinderwingTalked === 1, 'Cinderwing is met');
    // ----- Four Trials
    await go('Emberhollow Hollow');
    await go('Emberhollow - Trial Grounds');
    t.assert(!(await hasAction('Read the Four Lights')), 'the Master lights wait for the four trials');
    await go('Emberhollow - Trial of Fire');
    await solve('Build the Fire', 'tindertrial', 'log stick twig grass', 'grass, twigs, sticks, log', 'Emberhollow - Trial of Fire');
    t.assert((await V()).fireTrialSolved === 1, 'the fire trial is solved');
    await go('Emberhollow - Trial Grounds');
    await go('Emberhollow - Trial of Wing');
    await solve('Plan the Flight', 'windtrial', 'right right right', 'right right right down', 'Emberhollow - Trial of Wing');
    t.assert((await V()).wingTrialSolved === 1, 'the wing trial is solved');
    await go('Emberhollow - Trial Grounds');
    await go('Emberhollow - Trial of Scale');
    await solve('Match the Scales', 'scalelock', 'red gold', 'red red', 'Emberhollow - Trial of Scale');
    t.assert((await V()).scaleTrialSolved === 1, 'the scale trial is solved');
    await go('Emberhollow - Trial Grounds');
    t.assert(!(await hasAction('Read the Four Lights')), 'the Master lights still wait for the heart');
    await go('Emberhollow - Trial of Heart');
    await choose('The quiet door', 'Emberhollow - Heart Door');
    let v = await V();
    t.assert(v.heartTrialDone === 1 && v.heartChoice === 'listen', 'the heart trial finishes with any door');
    await go('Emberhollow - Trial Grounds');
    t.assert((await V()).trialsDone === 1, 'the four trials are done');
    await solve('Read the Four Lights', 'trialmaster', '5', '6', 'Emberhollow - Trial Grounds');
    t.assert((await V()).trialMasterSolved === 1, 'the Master lights are solved');
    // ----- Egg Shelf
    await t.play('Emberhollow Hollow');
    await go('Emberhollow - Egg Shelf');
    await go('Egg Shelf - Warm Stones');
    t.assert(!(await hasAction('Average the Gauges')), 'the Master gauges wait for the core puzzle');
    await solve('Read the Gauge', 'egggauge', '2', '3', 'Egg Shelf - Warm Stones');
    t.assert((await V()).eggGaugeSolved === 1, 'the gauge is read');
    await solve('Average the Gauges', 'eggaverage', '37', '38', 'Egg Shelf - Warm Stones');
    t.assert((await V()).eggMasterSolved === 1, 'the Master average is solved');
    // ----- Sorrel's story
    await t.play('Emberhollow Hollow');
    t.assert(!(await hasLink("Emberhollow - Sorrel's Choice")), 'the Lantern Hall waits for Sorrel\u2019s story');
    await go("Emberhollow - Sorrel's Story");
    t.assert((await V()).sorrelStoryTold === 1, 'Sorrel tells his story');
    await choose('I will never forget you', "Emberhollow - Sorrel's Answer");
    t.assert((await V()).sorrelStoryAnswer === 'promise', 'the promise answer is saved');
    await go('Emberhollow Hollow');
    // ----- Lantern
    t.assert(!((await V()).lanterns || []).includes('Dragonfire Lantern'), 'the lantern is dark before Sorrel\u2019s choice');
    await go("Emberhollow - Sorrel's Choice");
    t.assert((await V()).sorrelChoseYou === 1, 'Sorrel chooses to go on');
    await go('Emberhollow - Lantern Lit');
    v = await V();
    t.assert(v.emberDone === 1 && v.lanterns.includes('Dragonfire Lantern'), 'the Dragonfire Lantern is lit');
    t.assert((await t.text('#passages')).includes('remember mine'), 'Sorrel\u2019s farewell line follows the promise answer');
    t.assert((await t.text('#passages')).includes('sleep'), 'dragons sleeping after spending fire is foreshadowed');
    t.assert(v.deeds.some(d => d.key === 'dragonfireLantern') && v.deeds.some(d => d.key === 'heartTrial') && v.deeds.some(d => d.key === 'trialLights') && v.deeds.some(d => d.key === 'eggAverage'), 'deeds are earned');
    t.assert((await page.locator('.caption-lanterns .lantern.lit').count()) === 1, 'one lantern icon is lit');
    await go('Emberhollow - Departure');
    await go('Dreamway Observatory');
    t.assert((await t.text('#passages')).includes('Flame Door (lantern lit)'), 'the flame door is marked lit');
    await t.play('Emberhollow - Lantern Lit');
    t.assert((await V()).lanterns.filter(l => l === 'Dragonfire Lantern').length === 1, 'the lantern lights once');
    // ----- Cozy sizes and the other Sorrel answers
    await t.set({ mode: 'cozy', answerState: {}, fireTrialSolved: 0, wingTrialSolved: 0, scaleTrialSolved: 0, eggGaugeSolved: 0, emberDone: 0, lanterns: [] });
    await t.play('Emberhollow - Trial of Fire');
    await solve('Build the Fire', 'tindertrial', null, 'grass stick log', 'Emberhollow - Trial of Fire');
    await t.play('Emberhollow - Trial of Wing');
    await solve('Plan the Flight', 'windtrial', null, 'right right', 'Emberhollow - Trial of Wing');
    await t.play('Emberhollow - Trial of Scale');
    await solve('Match the Scales', 'scalelock', 'red', 'gold', 'Emberhollow - Trial of Scale');
    await t.play('Egg Shelf - Warm Stones');
    await solve('Read the Gauge', 'egggauge', '3', '2', 'Egg Shelf - Warm Stones');
    await t.play("Emberhollow - Sorrel's Story");
    await choose('he kept you in his heart', "Emberhollow - Sorrel's Answer");
    t.assert((await V()).sorrelStoryAnswer === 'kept', 'the kept answer is saved');
    await t.play("Emberhollow - Sorrel's Story");
    await choose('Maybe', "Emberhollow - Sorrel's Answer");
    t.assert((await V()).sorrelStoryAnswer === 'honest', 'the honest answer is saved');
    await t.play('Emberhollow - Lantern Lit');
    t.assert((await t.text('#passages')).includes('telling me true'), 'Sorrel\u2019s farewell line follows the honest answer');
    await t.play('Emberhollow - Trial of Heart');
    await t.set({ heartTrialDone: 0 });
    await t.play('Emberhollow - Trial of Heart');
    await choose('The warm door', 'Emberhollow - Heart Door');
    t.assert((await V()).heartChoice === 'warm', 'the warm door works');
    // ----- map
    const ids = await page.evaluate(() => SugarCube.setup.mapPlaces.map(p => p.id));
    t.assert(ids.includes('emberhollow'), 'the map lists Emberhollow');
    // ----- all four realms in a different order: Emberhollow, Storybook, Tick-Tock, Everwinter
    await t.set({ mode: 'brave', act: 4, lanterns: [], emberDone: 0, storybookDone: 0, tickTockDone: 0, everwinterDone: 0 });
    await t.play('Dreamway Observatory');
    t.assert((await page.locator('.caption-lanterns .lantern.lit').count()) === 0, 'no lantern is lit at the start');
    const order = [
      ['Emberhollow - Lantern Lit', 'Dragonfire Lantern'],
      ['Storybook Wood - Lantern Lit', 'Storyteller\u2019s Lantern'],
      ['Tick-Tock Town - Lantern Lit', 'Brass Lantern'],
      ['Everwinter - Lantern Lit', 'Winter Lantern']
    ];
    let n = 0;
    for (const [passage, lantern] of order) {
      await t.play(passage);
      n++;
      const lit = (await V()).lanterns;
      t.assert(lit.includes(lantern) && lit.length === n, lantern + ' is lit (' + n + ' lit)');
    }
    await t.play('Dreamway Observatory');
    const text = await t.text('#passages');
    t.assert(['Snowflake Door (lantern lit)', 'Gear Door (lantern lit)', 'Book Door (lantern lit)', 'Flame Door (lantern lit)'].every(s => text.includes(s)), 'all four doors are marked lit');
    t.assert(text.includes('All four lanterns shine'), 'the Observatory says all four lanterns shine');
    t.assert((await page.locator('.caption-lanterns .lantern.lit').count()) === 4, 'four lantern icons are lit');
    t.assert(await hasAction('Fly Home to the Castle'), 'the way home is offered');
  }
};
