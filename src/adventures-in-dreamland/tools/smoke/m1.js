// M1 suite: plays the game from the Title Screen to the Castle Gate (the real finale is in m11).
// Real play: title, character selection, the sea riddles, the whale-belly puzzles, and the whole Island of Echoes
// (every puzzle typed or clicked), the crown, the Echo Gate, the voyage home and the Castle.
// Shortcut: Acts I and II (forest, cave, Topsy Turvy Island) are not replayed. Their state is set directly.
module.exports = {
  name: 'm1',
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
    async function dialogButton(label) {
      await page.click('#ui-dialog-body button:has-text("' + label + '")');
      await page.waitForTimeout(60);
    }
    async function leaveDialog(expected) {
      await t.closeDialog();
      await page.waitForTimeout(120);
      if (expected) { t.assert((await here()) === expected, 'dialog closed back to ' + expected); }
    }
    // ----- fresh start from the Title Screen
    await page.evaluate(() => { sessionStorage.clear(); });
    await page.reload();
    await page.waitForSelector('#passages', { timeout: 15000 });
    await page.waitForTimeout(300);
    await t.checkErrors('reload');
    t.assert((await here()) === 'Title Screen', 'game starts on the Title Screen');
    await page.evaluate(() => document.querySelector('#start-button').click());
    await page.waitForTimeout(150);
    t.assert((await here()) === 'Character Selection', 'Start Game opens Character Selection');
    await page.locator('input[type=text]').first().fill('Robin');
    await page.locator('select').nth(0).selectOption({ label: 'Prince' });
    await page.locator('select').nth(1).selectOption({ label: 'Brave: full puzzles' });
    await page.click('a:has-text("Start Game")');
    await page.waitForTimeout(150);
    let v = await V();
    t.assert((await here()) === 'Lollipop Forest - Cave Entrance', 'Start Game opens the forest');
    t.assert(v.name === 'Robin' && v.charType === 'Prince' && v.mode === 'brave', 'name, character and play style are saved');
    // ----- Acts I and II by state, then Act III for real
    await t.set({ sailboatLinesCut: 1, sorrelFriendship: 1, sorrelSleeping: 0, unlockHiddenTemple: 1, villageChiefInCage: 0, villageChiefToldStory: 1, villageGateUnlocked: 1, shipwrightTalked: 1, sorrelSearching: 1, dragonOnBoat: 0 });
    await t.play('Topsy Turvy Shore');
    t.assert((await V()).act === 2, 'Topsy Turvy Shore is act 2');
    await t.set({ whaleFound: false, randomRiddles: [], correctAnswers: 0, currentRiddleIndex: 0, answerState: {} });
    await t.play('Open Sea');
    t.assert((await V()).act === 3, 'Open Sea is act 3');
    await t.play('Riddle');
    for (let i = 0; i < 3; i++) {
      v = await V();
      await t.type('riddle-' + i, v.randomRiddles[v.currentRiddleIndex].answer);
      await page.click('a:has-text("Go on"), .macro-link:has-text("Go on")');
      await page.waitForTimeout(80);
    }
    t.assert((await V()).correctAnswers === 3, 'all three sea riddles solved');
    await t.play('Whale Passage');
    await t.play('Whale Belly - North');
    await t.clickAction('Touch the Barnacles');
    await t.type('barnacles', 'blue green blue green blue');
    await t.closeDialog();
    await t.play('Whale Belly - South');
    await t.clickAction('Place the Stepping Stones');
    await t.type('stones', '1 2 3 4 5');
    await t.closeDialog();
    await t.addItem('Driftwood Bundle'); await t.addItem('Whale Oil Flask');
    await t.play('Whale Belly - Workshop');
    await t.clickAction('Build the Fire');
    await t.type('escapefire', 'red and yellow');
    await t.closeDialog();
    await page.waitForTimeout(150);
    t.assert((await here()) === 'Whale Belly - Escape', 'the escape fire leads to the island shore scene');
    async function walkTo(link, expected) {
      await page.click('#passages a[data-passage="' + link + '"]');
      await page.waitForFunction(n => SugarCube.State.passage === n, expected, { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(60);
      await t.checkErrors('passage "' + expected + '"');
      t.assert((await here()) === expected, 'reached ' + expected + ' (now at ' + (await here()) + ')');
    }
    await walkTo("Voyage - Tidon's Wake 1", "Voyage - Tidon's Wake 1");
    await walkTo("Voyage - Tidon's Wake Landing", "Voyage - Tidon's Wake Landing");
    await walkTo('Island of Echoes', 'Island of Echoes - Sorrel Reunion');
    await walkTo('Island of Echoes', 'Island of Echoes - Echo Spirit');
    await walkTo('Island of Echoes', 'Island of Echoes');

    v = await V();
    t.assert(v.sorrelIslandReunion === 1 && v.metEchoSpirit === 1, 'Sorrel reunion and Echo Spirit play on the first visit');
    t.assert((await t.text('#passages')).includes('Carvello'), 'Carvello is on the beach');
    t.assert(!(await hasLink('Voyage Home')), 'no way home before the crown');
    await t.clickAction('Talk to Carvello');
    t.assert((await t.text('#ui-dialog-body')).includes('vault'), 'Carvello hints about the vault');
    await leaveDialog('Island of Echoes');
    await t.clickAction('Talk to Sorrel');
    await leaveDialog('Island of Echoes');
    // ----- Whispering Garden
    await go('Whispering Garden');
    t.assert(!(await hasLink('Mirrorwood')), 'the garden path north is closed before the riddle');
    await t.clickAction('Pick the Glowing Flower');
    t.assert((await V()).inventory.includes('Moonpetal Flower'), 'Moonpetal Flower collected');
    await leaveDialog('Whispering Garden');
    await t.clickAction('Listen to the Flowers');
    await leaveDialog('Whispering Garden');
    await t.clickAction('Talk to the Riddle Keeper');
    await t.type('gardenriddle', 'a mountain');
    t.assert((await V()).gardenRiddleSolved !== 1, 'wrong garden riddle answer is rejected');
    await t.type('gardenriddle', 'The Echo!');
    t.assert((await V()).gardenRiddleSolved === 1, 'garden riddle solved');
    await leaveDialog('Whispering Garden');
    t.assert(await hasLink('Mirrorwood'), 'the path north opens after the riddle');
    // ----- Mirrorwood
    await go('Mirrorwood');
    await t.clickAction('Look in the Roots');
    t.assert((await V()).inventory.includes('Silver Mirror'), 'Silver Mirror collected');
    await leaveDialog('Mirrorwood');
    await t.clickAction('Look in the Silver Mirror');
    t.assert((await t.text('#ui-dialog-body')).includes('Royal Crown'), 'the mirror shows you with your crown');
    await leaveDialog('Mirrorwood');
    await t.clickAction('Read the Silver Bark');
    t.assert((await V()).barkRead === 1, 'the bark clue is read');
    await leaveDialog('Mirrorwood');
    await t.clickAction('Read the Backward Sign');
    await t.type('backwardsign', 'welcome');
    t.assert((await V()).starLog.includes('master:backwardsign'), 'Master Challenge earns a star');
    await leaveDialog('Mirrorwood');
    // ----- Thorn Thicket, too early
    await go('Thorn Thicket');
    await t.clickAction('Push Through the Thorns');
    t.assert((await t.text('#ui-dialog-body')).includes('Not that way'), 'pushing through the thorns redirects gently');
    await leaveDialog('Thorn Thicket');
    await t.clickAction('Hold Up the Silver Mirror');
    await leaveDialog('Thorn Thicket');
    t.assert((await V()).thornThicketSolved !== 1 && !(await hasLink('Shimmer Path')), 'the mirror alone does not open the thicket');
    // ----- Forgotten Tower
    await go('Mirrorwood'); await go('Whispering Garden'); await go('Island of Echoes');
    await go('Forgotten Tower');
    t.assert(!(await hasLink('Forgotten Tower - Inside')), 'the tower door is shut');
    await t.clickAction('Try the Door Lock');
    await t.type('towerlock', 'sun, moon, star, cloud');
    t.assert((await V()).towerUnlocked !== 1, 'wrong lock order rejected');
    await t.type('towerlock', 'moon, star, cloud, sun');
    t.assert((await V()).towerUnlocked === 1, 'tower lock solved');
    await leaveDialog('Forgotten Tower');
    await go('Forgotten Tower - Inside');
    await t.clickAction('Read the Spell Book');
    await leaveDialog('Forgotten Tower - Inside');
    await t.clickAction('Take the Glowing Stone');
    t.assert((await V()).inventory.includes('Shimmer Stone'), 'Shimmer Stone collected');
    await leaveDialog('Forgotten Tower - Inside');
    // ----- Lost Cove
    await go('Forgotten Tower'); await go('Island of Echoes'); await go('Lost Cove');
    await t.clickAction('Talk to Tansy');
    t.assert(!(await t.text('#ui-dialog-body')).includes('Your Shiny Pebble'), 'Tansy hints when you have no pebble');
    await leaveDialog('Lost Cove');
    await t.clickAction('Look Through the Lost Things');
    await leaveDialog('Lost Cove');
    await t.clickAction('Pick Up Shiny Pebble');
    t.assert((await V()).inventory.includes('Shiny Pebble'), 'the cove gives a Shiny Pebble when you missed it earlier');
    await leaveDialog('Lost Cove');
    await t.clickAction('Talk to Tansy');
    await dialogButton('Give the Shiny Pebble');
    v = await V();
    t.assert(v.inventory.includes('Tidal Bell') && !v.inventory.includes('Shiny Pebble'), 'pebble traded for the Tidal Bell');
    await leaveDialog('Lost Cove');
    // ----- Thorn Thicket, solved
    await go('Island of Echoes'); await go('Whispering Garden'); await go('Mirrorwood'); await go('Thorn Thicket');
    await page.evaluate(() => { SugarCube.State.variables.thicketMirrorUsed = 0; });
    await page.evaluate(() => SugarCube.Engine.play('Thorn Thicket'));
    await page.waitForTimeout(100);
    await t.clickAction('Ring the Tidal Bell');
    t.assert((await V()).thornThicketSolved !== 1, 'the bell alone does not open the thicket');
    await leaveDialog('Thorn Thicket');
    await t.clickAction('Hold Up the Silver Mirror');
    await leaveDialog('Thorn Thicket');
    t.assert((await V()).thornThicketSolved === 1, 'bell and mirror open the thicket');
    t.assert((await t.text('#passages')).includes('promise, not a possession'), 'the guardian speaks his line');
    // ----- vault locked, then Shimmer Path
    await t.play('Crown Vault');
    t.assert((await t.text('#passages')).includes('closed'), 'the Crown Vault is closed before the path is fixed');
    await t.play('Thorn Thicket');
    await go('Shimmer Path');
    await t.clickAction('Place the Shimmer Stone');
    await t.type('shimmer', 'red');
    t.assert((await V()).shimmerPathSolved !== 1, 'wrong stone color rejected');
    await t.type('shimmer', 'blue');
    t.assert((await V()).shimmerPathSolved === 1, 'Shimmer Path solved');
    await leaveDialog('Shimmer Path');
    // ----- Crown Vault memory challenge
    await go('Crown Vault');
    const right = 'You crossed the Magical Barrier.';
    for (const wrong of ['You escaped from inside the Great Whale.', 'You sailed the open sea and met the riddles.']) {
      await page.click('#passages button:has-text("' + wrong + '")');
      await page.waitForTimeout(60);
      t.assert((await V()).crownFound !== 1 && (await here()) === 'Crown Vault', 'a wrong memory answer is gentle and can be retried');
    }
    await page.click('#passages button:has-text("' + right + '")');
    await page.waitForFunction(() => SugarCube.State.passage === 'Crown Vault - Crown Found', null, { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(80);
    await t.checkErrors('Crown Vault - Crown Found');
    v = await V();
    t.assert(v.crownFound === 1 && v.inventory.includes('Royal Crown'), 'the Royal Crown is recovered');
    t.assert((await t.text('#passages')).includes('Sorrel'), 'Sorrel cheers in the vault');
    // ----- Echo Gate and the way home
    await go('Echo Gate');
    t.assert((await V()).echoGateOpen === 1, 'the Echo Gate is open');
    t.assert(await hasLink('Voyage - Shoe-Boat 1') && await hasLink('Voyage Home'), 'Echo Gate offers the Starfall voyage and home');
    await go('Voyage Home');
    await go('Castle Gate');
    t.assert((await t.text('#passages')).includes('Nightmare seal'), 'the Castle Gate is held shut by the Nightmare seal');
    t.assert(!(await hasLink('Castle')), 'the Castle stays closed until the lanterns are lit (the real finale is the m11 suite)');
    await t.play('Castle');
    t.assert((await here()) === 'Castle Gate' && (await V()).endingReached !== 1, 'the Castle sends you back to the gate');
    // ----- the other branch: Starfall hand-off
    await t.play('Echo Gate');
    await go('Voyage - Shoe-Boat 1');
    await go('Voyage - Shoe-Boat Landing');
    await go('Starfall Archipelago');
    t.assert((await V()).act === 4, 'Starfall sets act 4');
    t.assert((await t.text('#passages')).includes('Star Keeper'), 'Starfall hand-off mentions the Star Keeper');
    // ----- the beach after the crown, and the journal goal
    await t.play('Island of Echoes');
    t.assert(await hasLink('Voyage Home'), 'the beach shows the way home after the crown');
    // ----- cozy sizes of the island puzzles
    await t.set({ mode: 'cozy', towerUnlocked: 0, shimmerPathSolved: 0, answerState: {} });
    await t.play('Forgotten Tower');
    await t.clickAction('Try the Door Lock');
    await t.type('towerlock', 'moon star sun');
    t.assert((await V()).towerUnlocked === 1, 'cozy tower lock has three pictures');
    await t.closeDialog();
    await t.play('Shimmer Path');
    await t.clickAction('Place the Shimmer Stone');
    await t.type('shimmer', 'yellow');
    t.assert((await V()).shimmerPathSolved === 1, 'cozy Shimmer Path gap is yellow');
    await t.closeDialog();
    // ----- the memory challenge never repeats the same first answer wrongly: all three shuffles contain the right one
    t.assert((await V()).memoryChoices.length === 3 && (await V()).memoryChoices.includes('barrier'), 'memory choices hold the right answer');
  }
};
