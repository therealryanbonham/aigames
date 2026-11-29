// M12 suite: the whole game, twice, from a fresh Title Screen start to the real Castle ending (Acts IV to X).
// Acts I to III are set by state (m1 and earlier suites play them for real). Acts V to VIII are played in two different
// orders: Everwinter, Tick-Tock, Storybook, Emberhollow; then Tick-Tock, Emberhollow, Everwinter, Storybook.
// Each run uses real links for the Echo Gate, Starfall, the Observatory doors, the Hollow, the Seal and the finale.
module.exports = {
  name: 'm12',
  async run(t) {
    const { page } = t;
    const V = () => t.vars();
    const here = () => page.evaluate(() => SugarCube.State.passage);
    async function go(name) {
      await page.click('#passages a[data-passage="' + name + '"]');
      await page.waitForFunction(n => SugarCube.State.passage === n, name, { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(50);
      await t.checkErrors('passage "' + name + '"');
      t.assert((await here()) === name, 'moved to ' + name + ' (now at ' + (await here()) + ')');
    }
    const realms = {
      winter: ['Everwinter - Arrival', 'Everwinter - Lantern Lit', 'Everwinter - Departure', 'Winter Lantern', 'Snowflake Door'],
      gear: ['Tick-Tock Town - Arrival', 'Tick-Tock Town - Lantern Lit', 'Tick-Tock Town - Departure', 'Brass Lantern', 'Gear Door'],
      book: ['Storybook Wood - Arrival', 'Storybook Wood - Lantern Lit', 'Storybook Wood - Departure', 'Storyteller\u2019s Lantern', 'Book Door'],
      flame: ['Emberhollow - Arrival', 'Emberhollow - Lantern Lit', 'Emberhollow - Departure', 'Dragonfire Lantern', 'Flame Door']
    };
    const orders = [['winter', 'gear', 'book', 'flame'], ['gear', 'flame', 'winter', 'book']];
    for (const [run, order] of orders.entries()) {
      const tag = 'run ' + (run + 1) + ': ';
      await page.evaluate(() => { sessionStorage.clear(); });
      await page.reload();
      await page.waitForSelector('#passages', { timeout: 15000 });
      await page.waitForTimeout(300);
      await t.checkErrors('reload');
      t.assert((await here()) === 'Title Screen', tag + 'starts on the Title Screen');
      await page.evaluate(() => document.querySelector('#start-button').click());
      await page.waitForTimeout(150);
      await page.locator('input[type=text]').first().fill('Robin');
      await page.locator('select').nth(1).selectOption({ label: run ? 'Cozy: fewer steps, hints sooner' : 'Brave: full puzzles' });
      await page.click('a:has-text("Start Game")');
      await page.waitForTimeout(150);
      t.assert((await here()) === 'Lollipop Forest - Cave Entrance', tag + 'the forest opens');
      // Acts I to III by state
      await t.set({ sailboatLinesCut: 1, sorrelFriendship: 1, sorrelSleeping: 0, unlockHiddenTemple: 1, villageChiefInCage: 0, villageChiefToldStory: 1, villageGateUnlocked: 1, shipwrightTalked: 1, sorrelIslandReunion: 1, crownFound: 1, echoGateOpen: 1, sorrelStoryAnswer: 'promise', sorrelChoseYou: 1, dreamSeeds: 10 });
      await t.play('Topsy Turvy Shore');
      t.assert((await V()).act === 2, tag + 'act 2');
      await t.play('Open Sea');
      t.assert((await V()).act === 3, tag + 'act 3');
      // Act IV
      await t.play('Echo Gate');
      await go('Voyage - Shoe-Boat 1');
      await go('Voyage - Shoe-Boat Landing');
      await go('Starfall Archipelago');
      t.assert((await V()).act === 4, tag + 'act 4');
      for (const k of ['moon', 'cloud', 'lullaby', 'comet']) { await page.evaluate(key => SugarCube.setup.lightStar(key), k); }
      await t.set({ crownRelit: 1 });
      await t.play('Dreamway Observatory');
      // Acts V to VIII in this order, entered by the Observatory doors
      let n = 0;
      for (const key of order) {
        const [arrival, lit, departure, lantern, door] = realms[key];
        await t.play('Dreamway Observatory');
        t.assert((await t.text('#passages')).includes(door), tag + door + ' is offered');
        if (key === 'winter') { await go('Voyage - Snow Slide 1'); await go('Voyage - Snow Slide Landing'); }
        if (key === 'gear') { await go('Voyage - Cog Rail 1'); await go('Voyage - Cog Rail Landing'); }
        if (key === 'book') { await go('Voyage - Page Boat 1'); await go('Voyage - Page Boat Landing'); }
        if (key === 'flame') { await go('Voyage - Ember Wind 1'); await go('Voyage - Ember Wind Landing'); }
        await go(arrival);
        await t.play(lit);
        n++;
        const lanterns = (await V()).lanterns;
        t.assert(lanterns.includes(lantern) && lanterns.length === n, tag + lantern + ' lit, ' + n + ' of 4');
        await t.play(departure);
        t.assert((await V()).act === 4, tag + 'the realm does not raise the act');
      }
      // Act IX
      await t.play('Dreamway Observatory');
      await go('Voyage - Silver Stair 1');
      await go('Voyage - Silver Stair Landing');
      await go('Forgotten Hollow - Arrival');
      t.assert((await V()).act === 9, tag + 'act 9');
      await t.set({ hollowDone: 1, grimbleGlimpsed: 1 });
      // Act X
      await t.play('Castle Gate');
      await go('Castle Gate - Seal');
      await go("Castle Gate - Sorrel's Fire");
      await go('Castle');
      t.assert((await V()).act === 10, tag + 'act 10');
      await t.set({ castleHallSolved: 1, castleLibrarySolved: 1, castleKitchenSolved: 1, castleClockSolved: 1 });
      await go('Castle - Great Hall');
      await go('Castle - Throne Room');
      await go('Castle - Grimble Talks');
      await go("Castle - Grimble's Gift");
      await page.click('#passages a:has-text("A little house with a lamp")');
      await page.waitForTimeout(80);
      await t.checkErrors('gift');
      await go('Castle - Grimble Stays');
      await go('Castle - Crown Ceremony');
      await go('Castle - Feast');
      await go("Castle - Sorrel's Farewell");
      await go('Castle - Epilogue Friends');
      await go('Castle - Epilogue Stars');
      await go('Castle - Epilogue Choose');
      await page.click('#passages a:has-text("Read your ending")');
      await page.waitForTimeout(100);
      await go('Castle - The End');
      const v = await V();
      t.assert(v.endingReached === 1 && v.lanterns.length === 4, tag + 'the real ending is reached with four lanterns');
    }
  }
};
