// M11 suite: Act X, the Enchanted Castle finale. Runs after the m1 to m10 suites in the same page, so the story has already been
// played to the crown (m1) and through the realms (m5 to m10). Here the game state is set to "all realms done, Hollow done" and the
// real finale is played with clicks: the gate and the Nightmare seal, Sorrel's fire, the four rooms (wrong and right answers, friends),
// the Throne Room, Grimble (talk, gift, Master dream), the crown, the feast, Sorrel's farewell, the epilogues, the real end, the
// promise kept in the cave and the new cave drawing. Then the Cozy sizes and the early-arrival checks.
module.exports = {
  name: 'm11',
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
    async function choose(text, expected) {
      await page.click('#passages a:has-text("' + text + '")');
      await page.waitForFunction(n => SugarCube.State.passage === n, expected, { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(80);
      await t.checkErrors('choice "' + text + '"');
      t.assert((await here()) === expected, 'choice "' + text + '" led to ' + expected + ' (now at ' + (await here()) + ')');
    }
    const greet = async (label, expectText) => {
      await page.click('.castle-friend button:has-text("Greet ' + label + '")');
      await page.waitForTimeout(40);
      t.assert((await t.text('.castle-friend')).includes(expectText), label + ' helps (' + expectText + ')');
    };
    const L4 = ['Winter Lantern', 'Brass Lantern', 'Storyteller\u2019s Lantern', 'Dragonfire Lantern'];
    const base = {
      mode: 'brave', act: 9, answerState: {}, lanterns: L4, hollowDone: 1, crownFound: 1, sorrelIslandReunion: 1, sorrelStoryAnswer: 'promise', sorrelChoseYou: 1,
      dreamSeeds: 14, seedLog: ['a', 'b'], sealBroken: 0, castleMet: 0, friendsHelped: [], friendsWarm: [], castleHallSolved: 0, castleLibrarySolved: 0,
      castleKitchenSolved: 0, castleClockSolved: 0, grimbleDream: '', grimbleMasterSolved: 0, grimbleStays: 0, endingReached: 0, promiseKept: 0, caveDrawingNew: 0,
      carvelloLetter: 1, villageChiefInCage: 0, flipFlopSecondVisit: 0, bookwormTalked: 1, wardenLaughed: 1, unlockHiddenTemple: 1, journalTutorial: 1,
      trades: ['silk'], trollFriend: 1, cinderwingTalked: 0, marcoReunion: 1, mayorTalked: 0, storyEnding: 'sail', stars: 30
    };
    // ----- early arrival: the gate stays sealed and points the way
    await t.set(Object.assign({}, base, { lanterns: ['Winter Lantern'], act: 4, hollowDone: 0 }));
    await t.play('Castle Gate');
    t.assert((await t.text('#passages')).includes('Nightmare seal') && !(await hasLink('Castle')), 'with one lantern the gate stays sealed');
    t.assert(await hasLink('Dreamway Observatory'), 'the sealed gate offers the Observatory');
    await t.play('Castle Gate - Seal');
    t.assert((await here()) === 'Castle Gate', 'the seal scene sends you back before the lanterns are ready');
    await t.set({ lanterns: L4 });
    await t.play('Castle Gate');
    t.assert(await hasLink('Dreamway Observatory') && (await t.text('#passages')).includes('silver door'), 'four lanterns without the Hollow point to the silver door');
    await t.play('Castle');
    t.assert((await here()) === 'Castle Gate', 'the Castle is closed until the Hollow is done');
    // ----- the gate and the seal
    await t.set(Object.assign({}, base));
    await t.play('Castle Gate');
    t.assert(await hasLink('Castle Gate - Seal'), 'with four lanterns and the Hollow the seal can be faced');
    await go('Castle Gate - Seal');
    const sealText = await t.text('#passages');
    t.assert(sealText.includes('pale blue') && sealText.includes('gold light') && sealText.includes('violet') && sealText.includes('orange light'), 'each lit lantern sends a light through the gate');
    await go("Castle Gate - Sorrel's Fire");
    let v = await V();
    t.assert(v.sealBroken === 1 && v.sorrelDrained === 1, 'Sorrel breaks the seal and is drained');
    await go('Castle');
    v = await V();
    t.assert(v.act === 10 && v.castleMet === 1, 'Act X starts in the courtyard');
    t.assert((await t.text('#passages')).includes('Steward Bellwick'), 'the Steward greets you');
    t.assert(!(await hasLink('Castle - Throne Room')), 'the Throne Room is not linked from the courtyard');
    t.assert((await page.evaluate(() => SugarCube.setup.hintGiver())) === 'Steward Bellwick', 'the Steward gives hints in the Castle');
    // ----- Great Hall
    await go('Castle - Great Hall');
    t.assert(!(await hasLink('Castle - Throne Room')), 'the Throne Room waits for four rooms');
    await greet('Carvello', 'Start with the forest');
    await greet('the Village Chief', 'set me free');
    await greet('Flip-Flop', 'I know nothing');
    t.assert((await V()).friendsHelped.length === 3 && (await V()).friendsWarm.length === 2, 'friends are warm or cool by how you treated them');
    await solve('Hang the Banners', 'hallbanners', 'hollow sea forest stars upside', 'forest upside sea stars hollow', 'Castle - Great Hall');
    t.assert((await V()).castleHallSolved === 1, 'the Great Hall is solved');
    t.assert((await t.text('.castle-friend')).includes('Start with the forest'), 'a friend who helped is remembered on a return visit');
    await go('Castle - Clock Gallery');
    await greet('Marco', 'Add the hours');
    await greet('Mayor Gearwhistle', 'Time is a gift');
    await solve('Set the Great Clock', 'clockgallery', '10', '2', 'Castle - Clock Gallery');
    await go('Castle - Great Hall');
    await go('Castle');
    // ----- Library
    await go('Castle - Library of Dreams');
    await greet('Bartholomew Bookworm', 'snowflake in the north');
    await greet('Warden Hoarfrost', 'pale blue');
    await greet('the Village Shaman', 'Gold for gears');
    await solve('Light the Windows', 'libcolors', 'blue gold violet orange', 'blue gold orange violet', 'Castle - Library of Dreams');
    await go('Castle');
    // ----- Kitchens
    await go('Castle - Kitchens');
    await greet('Madam Marzipan', 'never frost a hot cake');
    await greet('Thistlebump the troll', 'sat with me');
    await greet('Elder Cinderwing', 'Gentle heat only');
    await solve('Bake the Feast Cake', 'kitchenrecipe', 'bake mix cool frost share', 'mix bake cool frost share', 'Castle - Kitchens');
    await go('Castle');
    t.assert((await t.text('#passages')).includes('mist is gone from every room'), 'the courtyard notes the rooms are clear');
    await t.set({ friendsHelped: (await V()).friendsHelped });
    // ----- Throne Room, Grimble
    await go('Castle - Great Hall');
    t.assert(await hasLink('Castle - Throne Room'), 'the Throne Room opens after the four rooms');
    await go('Castle - Throne Room');
    t.assert((await t.text('#passages')).includes('Grimble'), 'Grimble waits in the Throne Room');
    await go('Castle - Grimble Talks');
    await page.click('#passages a:has-text("Why did the lanterns go out")');
    await page.waitForTimeout(40);
    t.assert((await t.text('#grimble-says')).includes('lonely'), 'Grimble explains he was lonely');
    t.assert(!(await t.text('#passages')).match(/\bfight|attack|battle\b/i), 'the Grimble scene has no fight');
    await go("Castle - Grimble's Gift");
    t.assert((await t.text('#passages')).includes('14'), 'the gift shows the Dream Seed count');
    await choose('A little house with a lamp', "Castle - Grimble's Dream");
    t.assert((await V()).grimbleDream === 'home' && (await V()).dreamGiven === 1, 'the dream of a home is given');
    t.assert(await hasAction("Make the Dream Just Right"), 'the Master dream is offered');
    await solve('Make the Dream Just Right', 'grimbledream', 'cookie seed lamp star fire crown', 'cookie seed lamp star fire friend', "Castle - Grimble's Dream");
    t.assert((await V()).grimbleMasterSolved === 1 && (await V()).deeds.some(d => d.key === 'dreamMaker'), 'the Master dream is solved and earns a deed');
    await t.play("Castle - Grimble's Dream");
    t.assert((await t.text('#passages')).includes('best dream there ever was'), 'the perfect dream is shown');
    await go('Castle - Grimble Stays');
    v = await V();
    t.assert(v.grimbleStays === 1 && v.deeds.some(d => d.key === 'dreamGiver'), 'Grimble stays at the Castle');
    await go('Castle - Crown Ceremony');
    t.assert((await V()).crownPlaced === 1, 'the crown is placed');
    await go('Castle - Feast');
    await go("Castle - Sorrel's Farewell");
    t.assert((await t.text('#passages')).includes('promised never to forget me') || (await t.text('#passages')).includes('promise'), 'Sorrel\u2019s farewell uses his earlier answer (promise)');
    t.assert((await t.text('#passages')).includes('I chose you'), 'Sorrel\u2019s farewell mentions he chose you');
    await page.click('#passages a:has-text("I promise I will visit")');
    await page.waitForTimeout(40);
    t.assert((await t.text('#sorrel-says')).includes('I will wait'), 'the player promises to visit');
    await go('Castle - Epilogue Friends');
    t.assert((await t.text('#passages')).includes('Carvello and Marco') && (await t.text('#passages')).includes('Thistlebump'), 'the epilogue reflects who you befriended');
    await go('Castle - Epilogue Stars');
    t.assert((await t.text('#passages')).includes('sail'), 'the epilogue reflects the Storyteller\u2019s ending');
    await go('Castle - Epilogue Choose');
    await page.click('#passages a:has-text("Read your ending")');
    await page.waitForTimeout(100);
    t.assert((await here()).startsWith('Castle - Epilogue ') && (await V()).epilogue !== '', 'the chooser leads to an epilogue');
    await go('Castle - The End');
    v = await V();
    t.assert(v.endingReached === 1 && v.deeds.some(d => d.key === 'homeAgain'), 'the real ending is reached');
    t.assert(await page.locator('#passages button:has-text("Play Again")').count() === 1, 'Play Again is offered');
    await go('Castle - Promise Kept');
    t.assert((await V()).promiseKept === 1 && (await V()).deeds.some(d => d.key === 'promiseKeeper'), 'the promise is kept');
    await go('Cave Drawing - Together');
    t.assert((await t.text('#passages')).includes('fifth picture'), 'the cave wall shows the player and Sorrel together');
    await t.play('Dialog - Cave Drawings');
    t.assert((await t.text('#passages')).includes('fifth picture glows'), 'the cave drawings dialog shows the new picture');
    // ----- friend help is once only
    const n = (await V()).friendsHelped.length;
    await t.play('Castle - Great Hall');
    t.assert((await V()).friendsHelped.length === n && (await page.locator('.castle-friend button').count()) === 0, 'friends help only once');
    // ----- Cozy sizes and other farewell answers
    await t.set({ mode: 'cozy', answerState: {}, castleHallSolved: 0, castleLibrarySolved: 0, castleKitchenSolved: 0, castleClockSolved: 0, grimbleMasterSolved: 0, sorrelStoryAnswer: 'kept', sorrelChoseYou: 0, friendsHelped: [], friendsWarm: [], carvelloLetter: 0 });
    await t.play('Castle - Great Hall');
    await greet('Carvello', 'I cannot say much');
    await solve('Hang the Banners', 'hallbanners', null, 'forest sea stars', 'Castle - Great Hall');
    await t.play('Castle - Library of Dreams');
    await solve('Light the Windows', 'libcolors', null, 'blue orange', 'Castle - Library of Dreams');
    await t.play('Castle - Kitchens');
    await solve('Bake the Feast Cake', 'kitchenrecipe', null, 'mix bake frost', 'Castle - Kitchens');
    await t.play('Castle - Clock Gallery');
    await solve('Set the Great Clock', 'clockgallery', null, '7', 'Castle - Clock Gallery');
    await t.play("Castle - Grimble's Dream");
    await solve('Make the Dream Just Right', 'grimbledream', null, 'cookie, seed, friend', "Castle - Grimble's Dream");
    await t.play("Castle - Sorrel's Farewell");
    t.assert((await t.text('#passages')).includes('keep you in mine'), 'the farewell changes with the \u201ckept\u201d answer');
    t.assert(!(await t.text('#passages')).includes('I chose you'), 'the farewell skips the choice line when Sorrel did not choose');
    // ----- map
    const places = await page.evaluate(() => SugarCube.setup.mapPlaces.find(p => p.id === 'castlegate').p);
    t.assert(places.includes('Castle - Throne Room') && places.includes('Cave Drawing - Together'), 'the map lists the Castle passages');
  }
};
