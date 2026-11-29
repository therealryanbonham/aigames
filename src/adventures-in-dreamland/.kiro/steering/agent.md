# Adventures in Dreamland - Lost Crown

## Project Overview

This is a Twine 2.x interactive fiction game using the SugarCube 2.37.3 story format. The game follows a Princess/Prince who has lost their Royal Crown and must recover it to return home to the Enchanted Castle of Dreamland.

## Target Audience

Children ages 8-14. Content should be age-appropriate, whimsical, and avoid anything scary or violent. Puzzles should be challenging but solvable for this age group.

## Creative Direction

The story should incorporate homages and references to classic children's stories, songs, and fairy tales (e.g., the dragon Sorrel is an original friendly-dragon archetype, the candy-themed locations evoke a generic candy-land). These should be loving tributes that capture the spirit and nostalgia of the originals without directly copying protected content.

Guidelines:
- Create original characters inspired by archetypes (friendly dragons, magical creatures, wise elders)
- Reference themes and feelings from classics, not specific copyrighted text or lyrics
- Use generic fairy tale elements (enchanted castles, magical forests, talking animals)
- Avoid using trademarked names, direct quotes, or distinctive copyrighted elements
- When in doubt, make it more original rather than risk infringement

## Story File

The game lives in the AI Games repo at `src/adventures-in-dreamland/`. The main story file is `src/adventures-in-dreamland/src/Adventures in Dreamland - Lost Crown.twee`; other `.twee` files in that `src/` folder hold the later acts and systems. Publish with `./publish.sh` (writes `docs/adventures-in-dreamland/`).

## Game Structure

### Story Format
- **Format**: SugarCube 2.37.3
- **IFID**: 5A379F19-E135-44CA-AFE5-D05F1CDA2534
- **Start Passage**: "Title Screen"

### Key Locations
- **Lollipop Forest**: Starting area with colored sections (Yellow, Orange, Pink, Purple)
- **Cave System**: Contains the dragon Sorrel and the Sword of Dreams
- **Frozen River**: Connects forest to seashore
- **SeaShore & Sailboat**: Travel to Topsy Turvy Island
- **Topsy Turvy Island**: Upside-down island with village, jungle, and mountain
- **Hidden Jungle Temple**: Puzzle area with cog machines
- **Mountain**: Where the Village Chief is held captive by a Nightmare
- **Open Sea**: Sailing area with random events (storms, sea serpent, lost compass, ghost ship) and riddles
- **Gumdrop Field**: Field with Topsy Turvy Gumdrops
- **Candy Cane Lane**: Path leading to Castle Gate
- **Whale Belly**: Inside the Great Whale Tidon; contains the old shipwright Carvello's workshop, northern folds (driftwood), and southern pools (whale oil)
- **Island of Echoes**: Distant magical island where the Royal Crown is located; reached via Tidon

### Key Items
- **Lantern**: Found on SeaShore, needed for cave exploration
- **Sword of Dreams**: Magical sword from the rock, cuts bow lines and defeats Nightmare
- **Blue/Red Cogs**: Temple puzzle items (can only carry one at a time)
- **Topsy Turvy Gumdrops**: Required to cross magical barrier to Topsy Turvy Island
- **Strings and Sealing Wax**: Found in Purple Lollipop Forest (pouch 6), given to dragon
- **Magic Whistle**: Gift from dragon, summons him to the boat
- **Royal Crown**: End goal item (located on Island of Echoes)
- **Driftwood Bundle**: Found in Tidon's belly, needed to build escape fire
- **Whale Oil Flask**: Found in Tidon's belly, needed to build escape fire

### Key Characters
- **Player**: Princess/Prince of Dreamland (name customizable)
- **Sorrel the Dragon**: Friendly dragon in the cave, the player's primary companion. Lost his previous friend (a boy who grew up and stopped visiting). The player becomes his new friend. Helps with pirates, separated at the Magical Barrier (Topsy Turvy magic hurts dragons), reunites when player returns, separated again when Tidon swallows the ship (Sorrel flies free), reunites on the Island of Echoes after searching the entire ocean
- **Village Chief**: Captured by Nightmare, needs rescue; tells story of the Island of Echoes
- **Village Elders**: Unlock mountain road gate, direct player to Shaman when path is blocked
- **Village Shaman**: Reveals hidden temple location
- **Nightmare**: Dark red creature guarding the Chief
- **Great Whale (Tidon)**: Legendary whale that can guide ships to the Island of Echoes; summoned by solving riddles; swallows the player's ship
- **Carvello**: Old shipwright living inside Tidon's belly (inspired by Geppetto); was swallowed while searching for his adventurous son; carves wooden puppets to pass the time; helps player escape by building a smoky fire

## Technical Patterns

### Navigation System
Each location uses a standard navigation pattern:
```twee
<<set $north to "PassageName">>
<<set $northText to "[[Display Text->PassageName]]">>
<<include Navigation>>
```

Always reset directions at end via the Navigation passage.

### Inventory System
Custom macro-based inventory using a Map:
- `<<initInv>>` - Initialize inventory
- `<<addToInv 'ItemKey' 'Display HTML'>>` - Add item
- `<<removeFromInv 'ItemKey'>>` - Remove item
- `$inventory.has("ItemKey")` - Check for item
- `<<invItem ItemKey>>` - Display item name

### Action Buttons
Actions are defined as arrays and rendered by Navigation:
```twee
<<set $action to [{text:"Button Text", dialog: "Dialog Passage", goto: "Return Passage"}]>>
```

Also supports `dialogText` for inline text instead of a dialog passage:
```twee
<<set $action to [{text:"Button Text", dialogText: "Text to show", goto: "Return Passage"}]>>
```

### Dialog System
Uses custom `<<dialog>>` macro with `<<onclose>>` for post-dialog actions.

### Audio System
Audio files are cached in StoryInit and played in passages:
- `<<cacheaudio "id" "path">>` - Cache audio file
- `<<audio "id" play volume 0.40>>` - Play audio
- `<<audio "id" loop play>>` - Loop audio

### Text-to-Speech
Custom `<<ReadPassage>>` macro reads visible passage text aloud using browser speech synthesis.

### State Variables
- `$sorrelSleeping` - Dragon sleep state (1=sleeping, 0=awake)
- `$dragonOnBoat` - Dragon on sailboat (1=yes, 0=no)
- `$sailboatLinesCut` - Boat freed (1=yes)
- `$BlueCogAttached` / `$RedCogAttached` - Cog machine states
- `$blueWheelTurns` / `$redWheelTurns` - Wheel turn counts
- `$redLocksInTemple` / `$blueLocksInTemple` - Lock counts (3 red, 4 blue)
- `$unlockHiddenTemple` - Temple discovered
- `$nightmareslain` - Nightmare defeated
- `$villageGateUnlocked` - Math puzzle solved
- `$villageChiefInCage` - Chief captivity state (1=captive, 0=freed)
- `$villageChiefToldStory` - Chief has told the Island of Echoes story
- `$mountainPassBlocked` - Rockslide blocks mountain path
- `$unlockMountainRoadGate` - Mountain road gate unlocked
- `$unlockShaman` - Shaman accessible
- `$allowFindTemple` - Player can search for hidden temple
- `$sorrelFriendship` - Player has befriended Sorrel (gave Strings and Sealing Wax)
- `$sorrelBoatTalk1` - Sorrel has shared his first boat memory
- `$sorrelBarrierGoodbye` - Sorrel said goodbye at the Magical Barrier
- `$sorrelGuardingBoat` - Sorrel is waiting at the barrier guarding the boat
- `$sorrelReunion` - Sorrel reunited with player after Topsy Turvy
- `$sorrelSearching` - Sorrel is searching for the player after whale separation
- `$sorrelIslandReunion` - Sorrel found the player on the Island of Echoes
- `$shipwrightTalked` - Player has spoken to Carvello in whale belly
- `$jellyfishAsleep` - Jellyfish lulled to sleep by barnacle puzzle (north passage)
- `$barnacleAttempts` - Number of attempts at the barnacle pattern puzzle
- `$poolCrossed` - Stepping stones placed correctly to cross pool (south passage)
- `$stoneAttempts` - Number of attempts at the stepping stone puzzle
- `$whaleFound` - Great Whale has been summoned
- `$sailingEvents` - Array of random sailing events
- `$riddles` - Array of riddle objects for sea challenges
- `$correctAnswers` - Count of correctly answered riddles
- `$colors` / `$numbers` - Arrays for cage puzzle dials
- `$dialColor` / `$dialNumber` - Current dial positions
- `$targetColor` / `$targetNumber` - Correct dial positions
- `$colorHint` / `$numberHint` - Hints for cage puzzle

### M1 Island of Echoes (src/island.twee)
Island of Echoes, Castle, Castle - The End, Voyage Home, Echo Gate and the Starfall stub live in `src/island.twee`. Island of Echoes redirects with `<<goto>>` to `Island of Echoes - Sorrel Reunion` and `Island of Echoes - Echo Spirit` on the first visit. Routes: beach hub (north Whispering Garden, east Forgotten Tower, west Lost Cove). Garden north to Mirrorwood, then Thorn Thicket, Shimmer Path, Crown Vault, Echo Gate. Echo Gate leads to Starfall Archipelago (sets act 4) or Voyage Home, then Castle Gate (opens with `$crownFound`), Castle, Castle - The End.
New items: Moonpetal Flower (keepsake for Starfall), Silver Mirror, Tidal Bell, Shimmer Stone, Royal Crown. The Lost Cove offers a Shiny Pebble if the player skipped the Orange Forest one.
New state variables (all set in `StoryInit` unless noted):
- `$crownFound`, `$echoGateOpen` - Crown recovered, Echo Gate open.
- `$gardenRiddleSolved` - Riddle Keeper answered ("echo").
- `$towerUnlocked`, `$towerSymbolAttempts` - Tower lock solved, wrong tries. Cozy has 3 pictures, Brave has 4 with number order.
- `$keeperTraded` - Pebble traded for the Tidal Bell.
- `$thicketBellRung`, `$thicketMirrorUsed`, `$thornThicketSolved` - Both items used wakes the knight and opens the path.
- `$shimmerPathSolved` - Gap color chosen (Cozy yellow, Brave blue; the rainbow order is on the Mirrorwood bark).
- `$memoryChoices` - Shuffled keys `barrier`, `sea`, `whale` for the Crown Vault memory challenge. `barrier` is the right (earliest) answer. Text comes from `setup.memoryText`.
- `$endingReached` - Castle - The End was shown.
- Set when found, not in StoryInit (checked with `ndef`): `$moonpetalFound`, `$mirrorFound`, `$shimmerStoneFound`, `$barkRead`.
Answer boxes: `gardenriddle`, `towerlock`, `shimmer`, `backwardsign` (Master Challenge). Smoke test suite `tools/smoke/m1.js` plays Title Screen to Castle - The End.

### M2 Candy Kingdom (src/candy.twee)
Act I expansion, all optional. Candy Cane Lane now links east to Sugarplum Market and west to Licorice Bridge. Cave Side Tunnel links north to Crystal Hall.
Places: Sugarplum Market (Madam Marzipan, Journal lesson, trades), Gingerbread Hamlet, Crumb Trail, Old Oak (mystery), Licorice Bridge (troll Thistlebump), Marshmallow Meadow, Marshmallow Meadow - Balloon Field, Crystal Hall. Troll Tunnel is a market link to the meadow once `$trollFriend` is 1.
Items: Cloud Fluff (meadow), Gingerbread Cookie (Baker Pim reward), Singing Crystal Shard (Crystal Hall). Madam Marzipan trades them for Sugar Silk, Peppermint Rope and Glow Candle. All three repair the balloon (Dream Star, deed, clue). No existing required item is ever traded away.
State variables (all set in `StoryInit`):
- `$journalTutorial` - Marzipan's Journal lesson was given. Trading opens after it.
- `$trades` - Array of finished trades: `"silk"`, `"rope"`, `"candle"`.
- `$hamletTalked` - Array of villagers interviewed: `"pim"`, `"wafer"`, `"jelly"`.
- `$cookieCulprit` - Culprit named (answer box `culprit`). `$cookieMysteryDone` - Tuft met. `$treatBasket` - Tuft returned the basket. `$cookieRewardGiven` - Pim gave the cookie. `$treatsReturned` - Master clue grid solved (box `treatgrid`).
- `$tollsPaid` - Toll count, 0 to 3 (boxes `toll1`, `toll2`, `toll3`). Cozy needs 2, Brave needs 3. Master toll box: `tollmaster`. `$trollFriend` - Sat with Thistlebump, Troll Tunnel open.
- `$meadowHop1`, `$meadowHop2` - Timing puzzles solved (boxes `hop1`, `hop2`). Cozy skips the second. Master box: `triplehop`.
- `$balloonSilk`, `$balloonRope`, `$balloonLight`, `$balloonRepaired` - Balloon repair progress.
- `$crystalLore`, `$crystalTuneSolved` - Wall carvings read, tune solved (box `crystaltune`). Master box: `crystalback`.
- Set when found, not in StoryInit (checked with `ndef`): `$fluffFound`.
Smoke suite: `tools/smoke/m2.js`.

### M3 Upside-Down Island (src/upside.twee)
Act II expansion, all optional. Topsy Turvy Shore links south to Topsy Turvy Crossroads (north back to the shore, east Orchard, west Library, south Festival).
Places: Upside-Down Orchard (north Orchard - Gumdrop Tree, east Right-Side-Up Path, then Right-Side-Up House), Backwards Library (north Library - Cipher Shelf, Quill the bat), Weathervane Festival (east Clock Tower of Tuesday, Pendle the keeper). Granny Tipple lives in the house.
Items: Gumdrop Seed (tree, planted on the path, then removed), Weathervane Charm (Chief's gift, keepsake).
Flow: the Chief must be freed (`$villageChiefInCage` is 0) and the clock fixed before the festival games open. The Gumdrop Tree needs the orchard shelf solved. The seed turns the path right side up and opens the house. The cipher shelf needs Quill's mirror book.
State variables (all set in `StoryInit`):
- `$orchardSolved` (box `orchardorder`: Cozy 3 fruits, Brave 4), `$orchardFlipSolved` (Master `orchardflip`), `$seedGiven`, `$seedPlanted`.
- `$houseRiddleSolved` (box `houseriddle`), `$houseCupsSolved` (Master `housecups`).
- `$quillMet`, `$mirrorBookSolved` (box `mirrorbook`: Cozy `NOOM`, Brave `EKAL EULB`), `$cipherSolved` (Master `ciphershelf`, shift by one).
- `$clockFixed` (box `towerorder`: Cozy 3 bells, Brave 4), `$towerLieSolved` (Master `towerlie`).
- `$festivalTrust` (0 to 3, one per game), `$paradeHeard` (Chief told the parade order), `$festWindDone` (`festwind`), `$festRingDone` (`festring`), `$festParadeDone` (`festparade`), `$festMasterDone` (Master `festmaster`), `$chiefSecretTold` (needs trust 3; foreshadows the Keeper of Forgotten Dreams).
Smoke suite: `tools/smoke/m3.js`.
### M4 Wide Sea (src/sea.twee)
Act III sea expansion, all optional. Open Sea links north to Sea Chart. Chart grid: columns A to E, rows 1 to 5, north at the top, ship at A5. Cove B1, Lighthouse D2, Reef E4.
Places: Sea Chart (north Lighthouse Isle, west Pirate Cove, east Fog Bank then Choir Reef), Lighthouse Isle and Lighthouse - Lamp Room (Keeper Hollis), Choir Reef (Conductor Tamsin), Pirate Cove and Pirate Cove - Palm Beach (Captain Crumpet, Pip).
Items: Spyglass and Map Half B (lamp relit), Reef Chime (tune solved), Treasure Map (maps joined, replaces Map Half B), Friendly Pennant (pirates befriended). The three upgrades are ship upgrades tracked by `setup.addUpgrade(key)` with keys `spyglass`, `chime`, `pennant`. All three earn the deed Shipshape.
Tidon's riddles: `setup.pickRiddles(count, generic)` fills the Riddle passage first with riddles that match what the player has seen (cave, Sorrel, barrier, upside-down island, chart, fog, lamp, reef, pirates), then with the generic ones. Riddle objects from the journey carry `story: true` and their own hints.
State variables (all set in `StoryInit`):
- `$shipUpgrades` - Array of upgrade keys.
- `$chartRead` (box `chartroute`: Cozy `east, north`, Brave three east and three north), `$chartPlotted` (Master `chartplot`, answer 10).
- `$fogCleared` (box `fogstar`, answer east), `$fogBackSolved` (Master `fogback`, answer behind).
- `$keeperMet`, `$lampLit` (box `lampmirror`, answer right; gives spyglass), `$bottleMapFound`, `$threeMirrorsSolved` (Master `threemirrors`: right, left, left).
- `$reefMet`, `$reefTuneSolved` (box `reeftune`: Cozy 3 notes, Brave 4; gives chime), `$reefBackSolved` (Master `reefback`).
- `$coveMet`, `$nibRescued` (box `tiderescue`: Cozy 2, Brave 3), `$tideMasterSolved` (Master `tidemaster`, answer 5), `$mapJoined` (needs the Lighthouse map half), `$treasureFound` (box `digtreasure`: Cozy D2, Brave D3), `$chestLockSolved` (Master `chestlock`, answer 21), `$piratesFriends` (also changes the Sea Pirates scene).
- `$tidonMasterSolved` - Master `tidonmaster` (footsteps), offered on the Riddle passage after the riddles.
Smoke suite: `tools/smoke/m4.js`. The map lists four new places (`chart`, `lighthouse`, `reef`, `cove`).
### M5 Starfall Archipelago and Dreamway Observatory (src/starfall.twee)
Act IV, required. The Echo Gate leads to Starfall Archipelago (sets act 4; arrival by shoe-boat). Hub links north Moon Island, east Cloud Island, west Lullaby Island, south Comet Island. Actions on the hub: Visit the Star Keeper (`Star Keeper Lamp`), Look Back at the Gate.
Places: each island has a main passage (friend, star state) and a sub-passage with the puzzle buttons: Moon Island and Moon Island - Moonpetal Glade (Pearl), Cloud Island and Cloud Island - Weather Loft (Fenn), Lullaby Island and Lullaby Island - Harp Cave (Mistress Hush), Comet Island and Comet Island - Tail Track (Zip). Star Keeper Lamp (Ambrose Glimmer), Star Keeper - Crown Relit, Sorrel Flight - To the Observatory, Dreamway Observatory (hub), Voyage Home - From the Sky (stand-in route home).
Observatory: four doors, north Snowflake (Everwinter - Arrival), east Gear (Tick-Tock Town - Arrival), west Book (Storybook Wood - Arrival), south Flame (Emberhollow - Arrival). Any order. The four arrival passages are stubs until M6 to M9; each links back to the Observatory. A door link reads "(lantern lit)" when its lantern is in `$lanterns`. "Fly Home to the Castle" is always offered, so the stand-in ending stays reachable. M11 should require four lit lanterns here.
Dream Lantern names (use exactly these in `<<lightLantern "...">>`): `Winter Lantern`, `Brass Lantern`, `Storyteller\u2019s Lantern` (curly apostrophe), `Dragonfire Lantern`. `setup.lanternNames`, `setup.lanternIsLit(name)`. `StoryCaption` shows four lantern icons (lit or dark) from act 4.
Stars: `setup.lightStar("moon"|"cloud"|"lullaby"|"comet")`, `setup.starIsLit(key)`, `setup.starCount()`. Four lit earns the deed Star Lighter. The hint giver in Starfall passages is the Star Keeper.
State variables (all set in `StoryInit`):
- `$starsLit` - Array of lit star keys. `$starKeeperMet` (arrival seen), `$starKeeperTalked` (met the Keeper), `$crownRelit` (crown awakened, opens the flight up), `$observatoryOpen` (Observatory visited).
- `$pearlMet`, `$moonPhasesSolved` (box `moonphases`: Cozy 2, Brave 4), `$moonMasterSolved` (Master `mooncycle`, answer 6).
- `$fennMet`, `$cloudWindSolved` (box `cloudbalance`: Cozy 2, Brave 4), `$cloudMasterSolved` (Master `cloudweights`, answer 4).
- `$hushMet`, `$lullabySolved` (box `lullabytune`: Cozy low, high, low; Brave mid, high, mid, low), `$lullabyMasterSolved` (Master `lullabyback`: high, high, mid, low).
- `$zipMet`, `$cometTimed` (box `comettiming`: Cozy 5, Brave 3), `$cometMasterSolved` (Master `cometmaster`, answer 12).
Navigation note: when an action list mixes dialog actions with different `goto` passages, closing any dialog goes to the last action's `goto`. Put dialog actions last, or give them the same `goto`.
Smoke suite: `tools/smoke/m5.js`. The map lists `starfall` and `observatory`.
### M6 Everwinter (src/everwinter.twee)
Act V, optional order. The Observatory snowflake door leads to Everwinter - Arrival, then Everwinter Village (north Snowglobe Shop, east Frozen Lake, west Aurora Hill, south Observatory; a text link Visit Hoarfrost Hall. A goto-only action button followed by a dialog button on the next passage makes the dialog close go to the wrong passage, so the hall is a link). The Mitten hint giver is set in `setup.hintGiver`.
Cast: Warden Hoarfrost, Mitten (snow fox), the Snowglobe Shopkeeper. Sub-passages: Snowglobe Shop - Back Shelf, Frozen Lake - Slide Rink, Aurora Hill - Watching Place. Finish: Everwinter - Warden's Hall (north link once the three core puzzles are solved), Everwinter - Sorrel's Careful Fire (friend scene), Everwinter - Lantern Square, Everwinter - Lantern Lit (calls `<<lightLantern "Winter Lantern">>`, Warden laughs), Everwinter - Departure. Act is not raised (stays 4).
State variables (all set in `StoryInit`):
- `$everwinterMet`, `$mittenMet`, `$shopMet`, `$lakeMet`, `$auroraKeySeen`, `$wardenMet`, `$wardenTalked`, `$sorrelEverwinter` - seen flags.
- `$globesSolved` (box `globematch`: Cozy `312`, Brave `4213`), `$globeMasterSolved` (Master `globeturn`, answer boat).
- `$slideSolved` (box `slideblock`, moves as words: Cozy right right down down right; Brave two paths), `$slideMasterSolved` (Master `slidemaster`: right, down, right, down).
- `$auroraSolved` (box `auroramsg`: Cozy snow, Brave warm tea), `$auroraMasterSolved` (Master `auroramaster`, answer beaded).
- `$heatSolved` (box `heatgauge`: Cozy 3, Brave 2), `$wardenLaughed`, `$everwinterDone` - lantern lit.
Smoke suite: `tools/smoke/m6.js`. The map lists `everwinter`.
### M7 Tick-Tock Town (src/ticktock.twee)
Act VI, optional order. The Observatory gear door leads to Tick-Tock Town - Arrival, then Tick-Tock Town Square (north Cogsby's Workshop, east Gear Gallery, west Lamp Street, south Observatory; text link Visit the Town Hall). The hint giver in these passages is Cogsby (`setup.hintGiver`).
Cast: Mayor Tuppence Gearwhistle, Cogsby (clockwork helper), Marco (Carvello's son, clockmaker). Sub-passages: Cogsby's Workshop - Parts Bench, Gear Gallery - Great Wheel Room, Lamp Street - Lamp Door. Finish: Mayor's Hall north link (after three core puzzles) to Marco's Clock Shop, then Tick-Tock Town - Clock Tower, Tick-Tock Town - Lantern Lit (calls `<<lightLantern "Brass Lantern">>`), Tick-Tock Town - Departure. Act is not raised (stays 4).
Carvello's letter: `Dialog - Carvello on the Island` (src/island.twee) hands over a letter the first time the player talks to him (`$carvelloLetter`). Marco's scene reads the letter, or the player tells his news if there is no letter. This pays off todo.md item 3.
State variables (all set in `StoryInit`):
- `$tickMet`, `$clankMet`, `$clankLessonSeen`, `$galleryMet`, `$lampMet`, `$mayorMet`, `$mayorTalked`, `$marcoMet` - seen flags.
- `$teachSolved` (box `teachclank`, arrow steps as words: Cozy right right down down; Brave two paths), `$teachMasterSolved` (Master `clankrepeat`, answer 10).
- `$gearsSolved` (box `geartrain`: Cozy counterclockwise, Brave 1), `$gearMasterSolved` (Master `gearmaster`, answer 5).
- `$lampsSolved` (box `lamppanels`: Cozy 101, Brave 1011), `$lampMasterSolved` (Master `lampdoor`, answer 22).
- `$marcoReunion` (Marco spoke), `$marcoLetterRead` (father's news shared, opens the tower), `$carvelloLetter` (Carvello gave the letter).
- `$clockSet` (box `brasstime`: Cozy 6, Brave 1), `$tickTockDone` - lantern lit.
Smoke suite: `tools/smoke/m7.js`. The map lists `ticktock`.
### M8 Storybook Wood (src/storybook.twee)
Act VII, optional order. The Observatory book door leads to Storybook Wood - Arrival, then Storybook Wood Clearing (north Builders' Meadow, east Beanstalk Garden, west Gossip Glade, south Observatory; text links to the Storyteller's Table once all three core puzzles are solved, and to Sorrel Reads when `$sorrelIslandReunion` is 1). The hint giver is Bartholomew (`setup.hintGiver`).
Cast: Bartholomew Bookworm, the Three Builders, the Beanstalk Gardener, Dame Chatterwing (magpie gossip), the Hooded Girl. Sub-passages: Builders' Meadow - Story Stones, Beanstalk Garden - Tall Roots, Gossip Glade - Hooded Girl's Path. Finish: Storybook Wood - Storyteller's Table (four epilogue choice links set `$storyEnding` to `picnic`, `sail`, `song` or `dream`), Storybook Wood - Lantern Lit (calls `<<lightLantern "Storyteller\u2019s Lantern">>`, shows the epilogue), Storybook Wood - Free Ending (Brave only, textarea and Save button, saved to `$freeEnding` and shown in the Journal), Storybook Wood - Sorrel Reads, Storybook Wood - Departure. Act is not raised.
State variables (all set in `StoryInit`):
- `$woodMet`, `$bookwormTalked`, `$buildersMet`, `$gardenerMet`, `$gossipMet`, `$girlMet`, `$tableMet`, `$woodSorrelRead` - seen flags.
- `$builderOrderSolved` (box `builderorder`: Cozy build wind hide, Brave plan build wind hide cheer), `$builderLoopSolved` (Master `builderloop`, answer 3).
- `$beanCauseSolved` (box `beancause`, answer 2), `$beanChainSolved` (Master `beanchain`, answer 34).
- `$retellSolved` (box `retellmistake`: Cozy 2, Brave 3), `$retellMasterSolved` (Master `retellmaster`: 3 5 6).
- `$storyEnding` - chosen epilogue key. `$freeEnding` - free-form ending text (max 300 chars, Journal). `$storybookDone` - lantern lit.
Smoke suite: `tools/smoke/m8.js`. The map lists `storybook`.
### M9 Emberhollow (src/emberhollow.twee)
Act VIII, optional order. The Observatory flame door leads to Emberhollow - Arrival, then Emberhollow Hollow (north Trial Grounds, east Egg Shelf, west Elder's Den, south Observatory; text links to Sorrel's Story and, once all substories are done, to the Lantern Hall). The hint giver is Pip (`setup.hintGiver`).
Cast: Elder Cinderwing, Green and Gold (Sorrel's cousins), Pip (hatchling). Passages: Trial Grounds with Trial of Fire, Wing, Scale, Heart (text links) and Heart Door; Egg Shelf and Egg Shelf - Warm Stones; Sorrel's Story, Sorrel's Answer, Sorrel's Choice (Lantern Hall), Lantern Lit (calls `<<lightLantern "Dragonfire Lantern">>`), Departure. Act is not raised.
Foreshadow: Cinderwing and Lantern Lit say a dragon who spends his fire sleeps a very long time. Act X should read `$sorrelStoryAnswer` and `$sorrelChoseYou` for Sorrel's farewell.
State variables (all set in `StoryInit`):
- `$emberMet`, `$pipMet`, `$cousinsMet`, `$cinderwingMet`, `$cinderwingTalked`, `$trialsMet`, `$eggsMet`, `$sorrelOffered` - seen flags.
- `$fireTrialSolved` (box `tindertrial`: Cozy grass stick log, Brave grass twig stick log), `$wingTrialSolved` (box `windtrial`: Cozy right right, Brave three rights and one down), `$scaleTrialSolved` (box `scalelock`: Cozy gold, Brave red red), `$heartTrialDone` (three doors, no wrong one), `$heartChoice` (`warm`, `listen`, `help`), `$trialsDone` (set on Trial Grounds when all four are done), `$trialMasterSolved` (Master `trialmaster`, answer 6).
- `$eggGaugeSolved` (box `egggauge`: Cozy 2, Brave 3), `$eggMasterSolved` (Master `eggaverage`, answer 38).
- `$sorrelStoryTold`, `$sorrelStoryAnswer` (`kept`, `honest`, `promise`; shapes Sorrel's lines), `$sorrelChoseYou` (Sorrel chose to go on), `$emberDone` - lantern lit.
Smoke suite: `tools/smoke/m9.js` (also checks all four realms in a different order show four lit lanterns). The map lists `emberhollow`.
### M10 The Hollow of Forgotten Dreams (src/hollow.twee)
Act IX, entered after all four lanterns are lit. The Observatory shows a text link to the Silver Door (`Forgotten Hollow - Arrival`, which sends you back if fewer than four lanterns are lit and calls `<<setAct 9>>`). "Fly Home to the Castle" stays on the Observatory. The hint giver is Wisp (`setup.hintGiver`, passage names start with `Forgotten Hollow`, `Dream Library`, `Memory Maze` or `Staircase`).
Cast: Wisp (Grimble's helper), the shy Nightmares, Sorrel. Grimble appears only in `Forgotten Hollow - Grimble's Glimpse`, a distant glimpse at the end.
Places: Forgotten Hollow (hub: north Dream Library, east Memory Maze, west Staircase to Nowhere, south Observatory; text links to Shy Nightmares, Wisp's Bench and Dream Heart), Dream Library with Window, Bell and Boat dreams, Memory Maze with Candy, Island, Sea (Brave only) and Heart rooms, Staircase to Nowhere with Mirror Landing and Turning Rooms, Dream Heart, Grimble's Glimpse, Departure. Helpers in `src/hollow.twee`: `setup.libraryDone()`, `setup.mazeDone()`, `setup.stairDone()`, `setup.hollowReady()`.
**Dream Seeds.** `setup.addSeed(key)` and `<<addSeed "key">>` (in `systems.twee`) add one seed per unique key to `$dreamSeeds` and log the key in `$seedLog`. The Journal shows the count. Act X reads `$dreamSeeds` for the gift to Grimble. Hooks in earlier acts (keys): `sorrel`, `chief`, `tuft`, `troll`, `balloon`, `garden` (seed planted), `quill`, `marco`, `pip`, `pirates`, `warden`, `heart`. In the Hollow: `nightmares`, `dreamWindow`, `dreamBell`, `dreamBoat`, `library`, `maze`, `stairs`, `wispBench`, `wispGift`.
State variables (all set in `StoryInit`):
- `$dreamSeeds`, `$seedLog` - seed count and unique keys.
- `$hollowMet`, `$wispMet`, `$wispTalked`, `$nightmaresMet`, `$libraryMet`, `$mazeMet`, `$stairMet` - seen flags.
- `$nightmareKind` (`wait`, `hum`, `wave`), `$wispBench` (bench scene done), `$benchChoice` (`words`, `sit`).
- `$dreamWindow` (`lantern`, `petal`, `wish`), `$dreamBell` (`tidal`, `chime`, `hum`), `$dreamBoat` (`pennant`, `spyglass`, `wave`). Empty string until finished. `$libraryMasterSolved` (Master `shelfcount`, answer 24).
- `$mazeCandySolved` (box `mazecandy`, Sorrel), `$mazeIslandSolved` (`mazeisland`, the Chief), `$mazeSeaSolved` (`mazesea`, Keeper Hollis; Brave only), `$mazeMasterSolved` (Master `mazemaster`: whistle charm spyglass chime pennant cookie).
- `$stairMirrorSolved` (box `stairmirror`: Cozy `right up`, Brave `right up right right`), `$stairTurnSolved` (`stairturn`: Cozy south, Brave west), `$stairMasterSolved` (Master `stairmaster`, answer 22).
- `$grimbleGlimpsed`, `$hollowDone` - the glimpse was shown, the Departure was reached. M11 should require `$hollowDone` and use `$dreamSeeds`.
Smoke suite: `tools/smoke/m10.js`. The map lists `hollow`.
### M11 The Enchanted Castle (src/castle.twee)
Act X, the real finale. It replaces the stand-in Castle and Castle - The End. `Castle Gate` has four states: no crown (sealed), crown but not ready (sealed, points to the Echo Gate or the Observatory), ready (`setup.castleReady()`: crown, four lanterns, `$hollowDone`) with the seal intact (link to `Castle Gate - Seal`), and `$sealBroken` (link into `Castle`). The hint giver is Steward Bellwick (passages starting `Castle` or `Cave Drawing`).
Flow: Castle Gate - Seal (each lit lantern sends a light) then Castle Gate - Sorrel's Fire (Sorrel breaks the seal, is drained) then Castle (courtyard hub, sets act 10; north Castle - Great Hall, east Castle - Library of Dreams, west Castle - Kitchens). Great Hall links east to Castle - Clock Gallery and north to Castle - Throne Room once `setup.castleRoomsDone()`. Throne Room, Grimble Talks, Grimble's Gift (three dream shapes), Grimble's Dream (optional Master recipe), Grimble Stays, Crown Ceremony, Feast, Sorrel's Farewell (reads `$sorrelStoryAnswer` and `$sorrelChoseYou`), Epilogue Friends, Epilogue Stars, Castle - The End (sets `$endingReached`, Play Again), Castle - Promise Kept, Cave Drawing - Together (post-credits). `Dialog - Cave Drawings` shows a fifth picture when `$caveDrawingNew` is 1. Grimble is never a fight.
Friends: `<<castlefriend "key">>` shows a Greet button. The friend helps once (`setup.helpFriend`), with a warm hint if the player was kind to them, or a gentle nudge if not. Keys and warm test: `carvello` (`$carvelloLetter`), `chief` (`$villageChiefInCage` is 0), `flipflop` (`$flipFlopSecondVisit`), `bartholomew` (`$bookwormTalked`), `hoarfrost` (`$wardenLaughed`), `shaman` (`$unlockHiddenTemple`), `marzipan` (`$journalTutorial` and a trade), `troll` (`$trollFriend`), `cinderwing` (`$cinderwingTalked`), `marco` (`$marcoReunion`), `mayor` (`$mayorTalked`). All eleven earn the deed A Castle Full of Friends.
State variables (all set in `StoryInit`):
- `$castleMet`, `$sealBroken`, `$sorrelDrained`, `$throneMet`, `$grimbleMet`, `$grimbleTalked`, `$feastHeld` - seen flags.
- `$friendsHelped`, `$friendsWarm` - friend keys who helped, and those who were warm.
- `$castleHallSolved` (box `hallbanners`: Cozy `forest sea stars`, Brave `forest upside sea stars hollow`), `$castleLibrarySolved` (`libcolors`: Cozy `blue orange`, Brave north, east, south, west `blue gold orange violet`), `$castleKitchenSolved` (`kitchenrecipe`: Cozy `mix bake frost`, Brave `mix bake cool frost share`), `$castleClockSolved` (`clockgallery`: Cozy 7, Brave 2).
- `$grimbleDream` (`visit`, `home`, `table`), `$dreamGiven`, `$grimbleMasterSolved` (Master `grimbledream`, a set: Cozy `cookie seed friend`, Brave `cookie seed lamp star fire friend`), `$grimbleStays`, `$crownPlaced`.
- `$sorrelFarewellDone`, `$promiseMade`, `$promiseKept` (Castle - Promise Kept), `$caveDrawingNew` (the new cave picture).
Deeds: Warm Fire, Dream Maker (Master), Dream Giver, Welcome Home, Promise Keeper, A Castle Full of Friends. Smoke suite: `tools/smoke/m11.js`. The `castlegate` map entry lists the Castle passages.
### M12 Polish and release (v2.0)
No new story state variables. Changes: the clockwork helper is now **Cogsby** (was too close to a protected character) and the pirate captain is **Captain Crumpet**; keyboard focus outlines and a reduced-motion rule in `M0 Systems Styles`; smoke suite `tools/smoke/m12.js` plays two full runs from the Title Screen to `Castle - The End` (Acts V to VIII in two different orders: winter, gear, book, flame; then gear, flame, winter, book; Brave and Cozy). Answer-box ids `teachclank` and `clankrepeat` and variable `$clankMet` keep their old names on purpose.
Known long passages (over 150 words by raw count, but the shown text is shorter because of branches): Starfall Archipelago, Star Keeper Lamp, Dreamway Observatory, Castle, Castle - Grimble's Dream, Castle - Sorrel's Farewell, Castle - Epilogue Stars.
### D0 Deepening plumbing (src/deep-core.twee, src/treehouse.twee)
No story content of its own. Plan: `docs/deepening-plan.md`, spec `.agents/tasks/deepening/plan-detail.md`. `D0 Core Script` runs **before** `M0 Systems Script` (file order), so it only touches `setup.mapPlaces` on `:storyready` and calls other `setup` helpers lazily.
- **Compact flags.** `setup.reg` lists every key per set (`frag`, `mom`, `shell`, `draw`, `lost`, `page`, `chart`, `recipe`, `trophy`, `book`, `seed`, `warm`, `flag`). The list order is the save format: **append only**, never reorder or delete. `$bits[set]` is an array of 31-bit words. API: `setup.bit.has/add/count/keys(set, key)`.
- **Traits.** `<<nudge "kind"|"curious"|"brave" n>>` (never negative, cap 40). `setup.trait(name)` gives `low` (0 to 5), `mid` (6 to 14), `high` (15+). Never shown as numbers.
- **Choices.** `<<choose "key">><<opt "a" "Button">>result<<opt "b" "...">>...<</choose>>` (named `choose` because `<<choice>>` is a SugarCube built-in). Stores the letter in `$choices[key]`, shows the result in place, no navigation. A revisit shows only the result and runs no `<<nudge>>`/`<<warm>>` again. `setup.chose(key)`. `<<warm "npcKey">>` marks a warm friend (keys in `setup.npcs`).
- **Collections.** `<<look "Button" "Passage">>` opens a passage in a dialog with no navigation; the button says "(found)" afterwards. The passage starts with `<<addFragment "key">>` or `<<addCollect "set" "key">>`. Prefixes: `Fragment - `, `Shell - `, `Drawing - `, `Lost - `, `Page - `, `Chart - `, `Recipe - `. A full set earns a deed (`collect-<set>`). The first fragment opens `Dialog - Journal Guide` once.
- **Companion moments.** `setup.companionHere()` is false before `$sorrelFriendship`, while `$sorrelGuardingBoat == 1` and `$sorrelReunion != 1`, while `$sorrelSearching == 1` and `$sorrelIslandReunion != 1`, while `$sorrelSleeping == 1`, and while `$sorrelDrained == 1` before `$sorrelFarewellDone`. Both away flags are reset to 0 at their reunions (checked in the source). `<<companion "key">>` includes `Moment - <key>` once; a moment with a `<<choose>>` is marked seen only when the choice is made.
- **Voyages.** `setup.voyage.define(key, {title, lines:{a,b,c}})`, `<<voyage "key">>` on leg 1, `<<voyageDone "key" "a">>` at the landing. The Window Seat logs finished voyages.
- **Errands.** `setup.errand.define(key, {title, steps:[...], moon: step, reply: 'Passage'})`. `<<errandStart>>`, `<<errandStage "key" n>>`, `<<errandDone>>` (finished is -1, earns a star). When the stage equals `moon`, the Journal says to send it from the Treehouse; `Treehouse - Moon-Post` sends it (stage + 1, key in `$moonPost`) and the reply shows on the next Treehouse visit (`key!`).
- **Nearby links and extra actions.** `setup.addNearby("From", "To", "Label", gate)` and `setup.addAction("From", {text, dialog, gate})`, called with string literals in a script passage. `Navigation` runs `setup.applyActions()` (appends to `$action`, `goto` is the current passage) and `<<nearbyRow>>` (a "Nearby" row above the game bar, because the bar is absolutely positioned). `setup.mapAdd(id, names)` adds passages to an existing map pin.
- **Arcade and High Scores.** `setup.arcade.register(id, {title, unlock(), start($box, mode)})`, `setup.arcade.report(id, score, lowerIsBetter)`, `best(id, mode)`, `clear()`. Scores live in `localStorage` key `dreamland.scores.v1` only, never in `State.variables`, never sent anywhere.
- **Journal.** `setup.openJournal(tab)` is tabbed: Goals (always), then Forgotten Dreams, Collections, Errands, Friends, Deeds, each only once it has an entry. Cozy shows found things only: no totals, no `?` slots, no step counts, no trait icons.
- **Treehouse.** `Treehouse` (hub, tag `treehouse`), reached by a Nearby link from `Dreamway Observatory` once `$observatoryOpen` is 1 and from `Castle - The End` once `$endingReached` is 1. First visit goes to `Treehouse - Welcome`. Rooms: Sorrel's Perch, Trophy Wall (action See My Deeds), Window Seat, Collection Shelf, Errand Board, Moon-Post, Story Nook, Arcade Corner, Garden Balcony, Kitchen Nook, Telescope, Lantern Deck, Rope Ladder. Panels are drawn by `<<tree "name">>` (`setup.treePanels`). Trophies: `<<addTrophy "key">>` (keys and text in `setup.trophyInfo`); lit lanterns add their trophy on each Treehouse visit. The hint giver is Sorrel (`/^Treehouse/`). On the map the Treehouse shares the Observatory pin. Moment: `Moment - Treehouse Perch` (choice `momTreePerch`).
- **Dream Seed key.** The first seed key is now `sorrel` (was the old dragon name).
New state variables (all set in `StoryInit`, and created lazily for older saves): `$bits`, `$rel` (visits per friend key), `$errands`, `$choices`, `$kind`, `$curious`, `$brave`, `$voyages`, `$moonPost`, `$treeMet`.
Tools: `node tools/check-names.js` (duplicates, banned protected names, the old dragon name, web addresses in new files). `tools/check-reachability.js` also follows `setup.addNearby`, `setup.addAction`, `<<look>>` and `<<companion>>`. `tools/readability.js` prints the five worst new passages. `tools/smoke-test.js` runs `m*` suites first, then `d*` suites, fails on any request to another origin, and offers `t.render(name, temps)`. Smoke suite `tools/smoke/d0.js`, manifest `tools/smoke/deepen-manifest.json` (every new passage must be listed), fixtures `tools/smoke/fixtures/v2-end-state.json` and `baseline-size.json`.
### D1 Act I base game and Candy Kingdom (src/deep-act1.twee, src/deep-candy.twee)
90 new passages, no edits to existing story passages. Everything is optional and hangs off existing places with `setup.addNearby` and `setup.addAction`, registered inside `$(document).one(':storyready', ...)` because `deep-act1/deep-candy` compile before `deep-core`. Script passages: `D1 Act I Script`, `D1 Candy Script`, style passage `D1 Styles`. Helpers: `setup.solved(boxId)` (answer box solved), `setup.d1Flag(key)` (a `flag` bit).
- **Places (36).** Act I: Sticky Puddle Glade, Lollipop Lookout Stump (Yellow), Sprinkle Clearing (Orange), Pink Picnic Rock, Purple Pouch Hollow, Cave Echo Pool (Cave Path, needs the Lantern), Glowworm Nook and Sorrel's Pantry (Large Cavern; the Pantry needs `$sorrelFriendship`), Cave Chimney Ledge (Side Tunnel), Icicle Chime Bank (West River Bank), Frozen Fishing Hole (East River Bank), Tide Pools (SeaShore - South), Driftwood Fort (SeaShore - North), Gumdrop Scarecrow, Gumdrop Orchard, Peppermint Pond (Gumdrop Field), Lollipop Lighthouse (from the Pond). Candy: Chocolate Cliffs with Hidden Cave and Toffee Tunnel, Candy Cane Stalls, Old Toll Booth, Scout Lookout (needs `$act` 2), Sugarplum Bakery - Back Room, Market Fountain, Marzipan's Rooftop Garden (needs `$journalTutorial`), Licorice Bridge - Underside, Hamlet Well, Hamlet Schoolhouse, Hamlet Rooftops, Jam Jar Cellar, Old Oak - Knothole, Crumb Trail - Sugar Ants, Meadow Cloud Swing, Balloon Field - Packing Shed, Crystal Hall - Whisper Alcove. Every place has its own way back. All are on the map through `setup.mapAdd`.
- **Forgotten Dreams (4).** `Fragment - Half a Lullaby` (Sticky Puddle Glade), `Unfinished Drawing` (Chimney Ledge), `Letter Never Sent` (Bakery Back Room), `Button in the Dark` (Licorice Underside). Shells: Cave Pool, Tide Pool. Drawings: Glowworm Ceiling, Pantry Wall, Crystal Whisper. Recipes: Sugar Bread (Marzipan visit 3), Crumb Cake (Pim's trail), Wafer Crisps (the wheel), Jelly Jam (Jam Jar Cellar, after the `jamjars` box).
- **Moments (3).** `Cave Echo Pool` (choice `momCave`: a tease, b cheer, c ask about the boy), `Glowworm Nook` (choice `momGlow`: a curious, b kind, c brave), `Pantry Shelf` (no choice, marked seen at once). `momCave` is the key the Sorrel farewell scene should read in D7.
- **Choices (6).** `shareSweet`, `pondWish` (Wisp can read it in Act IX), `shortcutScenic` (changes a Marzipan visit 2 line and opens the Toffee Tunnel exit to the market), `helpStranger`, `fixSign`, `keepSecret` (inside the hide and seek finish).
- **Return visits (10), flags appended to `setup.reg.flag`.** Each is an action added with `setup.addAction` and opens `Dialog - <Name> Visit n`. The first open adds one to `$rel[npc]`; later opens read differently and add nothing. Gates: Marzipan 2 (`$act` >= 2 and flag `scoutSeen`), Marzipan 3 (three trades), Thistlebump 2 (`$trollFriend`), Thistlebump 3 (`trollSeeds` stage 2+), Fudge 2 (two villagers talked to; the old Fudge dialog sets no flag), Fudge 3 (`float` stage 2), Pim 2 (`$cookieRewardGiven`), Wafer 2 and Jelly 2 (`$hamletTalked` has them), Tuft 2 (`$treatBasket`).
- **Errands** (`$errands`, 1+ is the step, -1 is finished). `pimTrail` (1 find the ants, 2 follow them, 3 sack found, finish at Pim), `wobblyWheel` (1 start, 2 spoke only, 3 oil only, 4 both, finish at Wafer), `hideSeek` (1 rooftops, 2 well, 3 schoolhouse, finish there, Dream Seed `jelly`), `float` (1, 2 wheel found, finish at Fudge). Cross-act, started but not finished in D1: `mittenThread` (stage 2 means "ask in a snowy place", D5), `hollisLens` (stage 1, Hollis in D3), `trollSeeds` (stage 3 means the candy seed is planted; D7 or the later milestones add the rest), `bookOak` (stage 2 means "take the blue book to Quill", D2). These four have no `moon` step yet.
- **Answer boxes.** `icicletune` (Cozy `mid high low`, Brave `low mid high mid`), `candypattern` (Cozy `red`, Brave `blue`; shows the candy seed), `jamjars` (Cozy `apricot strawberry`, Brave `apricot strawberry plum`; shows the Jelly Jam card).
- **Cloud Hop.** `setup.arcade` game id `cloudhop`; unlocked by flag `cloudSwing` (the Meadow Cloud Swing) or by having visited Marshmallow Meadow. Played in `Arcade - Cloud Hop`, in the Treehouse Arcade Corner, and in the High Scores list. Score is hops landed (Cozy 8 tries and a two-cloud goal, Brave 10 tries). Step mode needs no timing. `setup.cloudHop.stepOverride` speeds it for tests.
- **New flags** (appended to `setup.reg.flag`, bits only): `scoutSeen`, `cloudSwing`, `pondSeen`, `marz2`, `marz3`, `thistle2`, `thistle3`, `fudge2`, `fudge3`, `pim2`, `wafer2`, `jelly2`, `tuft2`. No new `$` story variables.
Smoke suite: `tools/smoke/d1.js`; the manifest lists all 90 passages.
### D2 Upside-Down Island (src/deep-upside.twee)
71 new passages (about 4,600 words). Script passage `D2 Upside Script`, style passage `D2 Styles`. Registrations sit in `:storyready`. Everything is optional. No new `$` story variables: only bits (`setup.reg.flag` grew by 18 keys: `flip3`, `mako2`, `tavi2`, `shaman2`, `shaman3`, `tipple2`, `quill2`, `pendle2`, `mirrorLens`, `hammockSeed`, `hourCellar`, `hourCeiling`, `qBookCellar`, `qBookHammock`, `qBookInk`, `qBookRoof`, `bmReturned`, `floatFlag`), `$errands`, `$choices`, `$voyages`.
- **Hook edits in the main file (two lines).** The Eat Topsy Turvy Gumdrops action in `Magical Barrier` now goes to `Voyage - Barrier Crossing 1`. `Topsy Turvy Shore` treats `previous() is "Voyage - Barrier Crossing Landing"` like coming from the Barrier, so its arrival text still shows.
- **Voyage `barrier`.** `Voyage - Barrier Crossing 1` (spot three odd things; "Skip the voyage" link), `... Event` (choice `barrierHum`: a hold the rail = brave, b sing back = curious, c close your eyes = kind), `... Landing` (`<<voyageDone "barrier">>`, link to the Shore). Skipped voyages log a plain entry.
- **Places (28).** Shore: Upside-Down Beach (box `tidemarks`: Cozy 10, Brave 16) with Beach - Rising Tide Pools; Flip-Flop's Hat Shop. Crossroads: Inverted Windmill (box `windmill`: Cozy `red blue green`, Brave `red blue green gold`; opens Windmill - Root Loft), Cloud Pond with Cloud Pond - Floating Dock, Crossroads Signpost Corner (box `signorder`: Cozy `orchard festival library`, Brave adds `shore` first). Village: Graffiti Alley, Hanging Bridge with Hanging Bridge - Middle Plank, Upside Well; Village Elders: Elders' Bench (box `benchfair`: Cozy 5, Brave 10); Village Shaman: Shaman's Garden with Shaman's Garden - Rhyme Stones (box `rhymestones`: Cozy `far coat`, Brave `far coat bee go`). Orchard: Orchard - Root Cellar, Orchard - Squirrel Hammocks; Gumdrop Tree - Hollow. Path and house: Puddle Mirror, Tipple's Kitchen with Tipple's Back Porch. Library: Library - Reading Ceiling, Library - Ink Cellar (needs `$quillMet`). Tower: Clock Tower - Gear Loft (needs `$clockFixed`; Master box `hourmath`, answer 12) with Clock Tower - Bell Roof. Festival (open festival only): Festival Stage with Festival Stage - Backstage, Festival Snack Tents. All are on the map.
- **Collections.** Fragments Backwards Bedtime Story (Reading Ceiling), Seed Packet Marked Someday (Root Cellar), Teacup with Two Names (Back Porch). Shells Rising Tide Shell (Tide Pools) and Pond Cloud Shell (Floating Dock, only after the hat errand). Lost things Tipple's Spoon (Upside Well, once the spoon hunt reaches stage 3) and Quill's Bookmark (Cloud Pond). Pages The Upside-Down Fox (Hammocks) and A Hat Full of Weather (Hat Shop).
- **Choices.** `graffiti`, `ceilingPath` (Hanging Bridge), `teacake` (Tipple's Kitchen, after Tipple visit 2; sharing makes Tipple warm), `stageFright` (Festival Stage), plus `barrierHum`.
- **Return visits (8).** Flip-Flop 3 (`$flipFlopSecondVisit` and `$orchardSolved`; starts the hat errand), Mako 2 and Tavi 2 (`$villageGateUnlocked`, both in Village Elders), Shaman 2 (`$unlockHiddenTemple`; rhyme about the silver door), Shaman 3 (Chief freed; names the Keeper), Tipple 2 (`$houseRiddleSolved`; teacake), Quill 2 (`$mirrorBookSolved`; returns the bookmark and starts the book errand), Pendle 2 (`$clockFixed`; starts the lost hour).
- **Errands.** `tippleSpoon` (1 jar, 2 clue, 3 hunt answered, finished by the action "Return the silver spoon"), `hourGone` (1 find two pieces in the Root Cellar and the Reading Ceiling in any order, 2 both found, finished in the Gear Loft), `hatGone` (1 started, 2 hammock sighting, 3 hat taken from the pond, finished at the Hat Shop; opens the Pond Cloud Shell), `quillBooks` (1 asking, 2 all four books taken: cellar, hammocks, ink cellar, bell roof; finished at Quill; also finishes `bookOak`), `floatFlag` (Moon-Post: moon step 1, reply `Errand - Float Flag Reply`). `hollisLens` gets the Mirror Lens (flag `mirrorLens`, no stage change; **D3 should read the flag** for Hollis). The hammock seed (`Errand - Upside Seed`) sets flag `hammockSeed` and a clue; it does not change `trollSeeds` (later seeds finish in D7).
- **Ring Toss.** `setup.ringToss`, arcade id `ringtoss`, `<<ringtoss>>`, passage `Arcade - Ring Toss` (from Festival Stage), `Dialog - Ring Toss Rules`. Unlocked once `Weathervane Festival` is visited. Two markers (aim over 5 lanes, then power over near, middle, far); Brave 8 posts exact, Cozy 6 posts and one lane off is fine; step mode needs no timing. `setup.ringToss.stepOverride` speeds it for tests. Scores in `localStorage` only.
- **Hint giver.** Act 2 stays "A little voice in your head" because Sorrel is away at the Barrier. No new regex rules.
Smoke suite: `tools/smoke/d2.js`; the manifest lists all 71 passages.
### D3 Sea and Island of Echoes (src/deep-sea.twee, src/deep-echoes.twee)
81 new passages (about 5,200 words). Script passages `D3 Sea Script` and `D3 Echoes Script`, style passage `D3 Styles`. Registrations sit in `:storyready`. Everything is optional. No new `$` story variables: only bits (`setup.reg.flag` grew by 28 keys: `crystalLens`, `lensPirate`, `lensGiven`, `wordWel`, `wordCo`, `wordMe`, `wordSaid`, `verseDock`, `verseShallows`, `verseBarrel`, `poemRead`, `noteMaze`, `noteGarden`, `notePlayed`, `bookReef`, `bookCamp`, `echoSeed`, `hollis2`, `hollis3`, `tamsin2`, `crumpet2`, `crumpet3`, `cabin2`, `echo2`, `carvello2`, `carvello3`, `tuneSecret`, `letter2`; `notePlayed` is reserved and unused), `$errands`, `$choices`, `$voyages`. Helpers in `setup.d3`: `syllable(key)`, `verse(key)`, `note(key)`, `book(key)`, `lensCount()`, `checkPoem/checkNote/checkLens()`. Finding an item in any order moves its errand forward.
- **Hook edits.** `Whale Belly - Escape` now links to `Voyage - Tidon's Wake 1` (the Landing links to `Island of Echoes`). `Crystal Lens` in `deep-candy.twee` sets flag `crystalLens`. `setup.hintGiver` (systems.twee) now gives the Echo Spirit for `Bell Meadow`, `Lantern Pond`, `Whisper Steps`, `Old Orchard` and `Carvello's Camp`. `tools/smoke/m1.js` follows the voyage.
- **Voyage `tidon`.** `Voyage - Tidon's Wake 1` (spot three things; Skip link), `... Event` (choice `wakeRide`: a ride = curious, b race = brave, c wave = kind), `... Landing` (`<<voyageDone "tidon">>`, link to the island).
- **Sea places (11), reached by the Nearby row.** From `Sea Chart` once `$chartRead` is 1: Fishing Dock, Message-in-a-Bottle Reef, Whale Song Shallows (box `shellrow`: Cozy 5, Brave 15), Seaweed Maze (box `seaweedmaze`, answer right), Sailors' Rest Island with Hammock Grove (box `hammockcount`: Cozy 6, Brave 18). Lighthouse Isle: Gallery Walk (Master `gallerymaster`, answer 12), Keeper's Garden. Pirate Cove: Crumpet's Galley (needs `$coveMet`), Lookout Barrel (from Palm Beach). Whale Belly: Carvings Corner (from the Workshop). `Choir Reef` gets a Nearby link to `Arcade - Tune Match` once `$reefTuneSolved` is 1.
- **Island places (6).** From Island of Echoes: Echo Beach, Bell Meadow (Master `bellmaster`, answer 24), Old Orchard, Carvello's Camp. Lantern Pond from Whispering Garden. Whisper Steps (box `whispersteps`: Cozy 10, Brave 32) from Mirrorwood.
- **Finds.** Fragments Message in a Bottle, Lighthouse Logbook, The Echo's Half Name, Bell That Rings for No One, Carved Keeper. Shells Dock, Whale Song, Echo Beach. Lost things Hollis's Lens Cap, Tamsin's Baton, Crumpet's Hat Feather, Carvello's Chisel. Page The Brave Little Buoy (page 3). Charts Seaweed Corner (maze) and Bottle Reef Scrap (Carvings Corner). Gated finds appear after their puzzle.
- **Choices.** `dockCatch`, `restBlanket`, `bottleReply`, `bellRing`, `carvelloAsk`, `wakeRide`. Moments (all `<<companion>>`, need Sorrel here): Sailboat Morning (Fishing Dock, choice `momSea`), Chart Table (Seaweed Maze), Fog Bank Song (Bottle Reef), Reef Lullaby (Shallows), Lighthouse Stairs (Gallery Walk), Echo Beach Greeting, Bell Meadow Nap, Lantern Pond Wish (choice `momPond`), Carvello's Camp Supper.
- **Return visits (9), added as actions.** Hollis 2 (`$lampLit`), Hollis 3 (lens errand done), Tamsin 2 (`$reefTuneSolved`, flag `tuneSecret`), Crumpet 2 (`$piratesFriends`), Crumpet 3 (a poem verse found), Cabin Boy 2 (`$nibRescued`), Echo Spirit 2 (`$crownFound`), Carvello 2 (`$carvelloLetter`), Carvello 3 (flag `carvello2` and the second letter answered, or more than five Forgotten Dreams).
- **Errands.** `hollisLens` (redefined with two steps: stage 2 when the crystal, mirror and pirate lenses are held; `Errand - Lens Delivered` is an action on Lighthouse Isle once `$lampLit` is 1; the delivery adds a line if the spyglass upgrade is owned). `echoWord` (three sounds, in any order; finding one starts it; at stage 2 the action "Say the three sounds aloud" on Island of Echoes finishes it, the word is "welcome"). `crumpetPoem` (verses at the Fishing Dock, the Shallows and the Lookout Barrel; read in the Galley; then the brass lens). `tamsinNote` (asked at Choir Reef through an action; halves in the Seaweed Maze and the Keeper's Garden; played at Choir Reef). `quillMail` (overdue books on the Bottle Reef and in the camp; `moon: 2`, reply `Errand - Books Mailed`). `carvelloLetter` (second letter from the camp; `moon: 1`, reply `Errand - Letter Waits` with Marco's note; a puppet keepsake `puppetGift` comes with the letter). The Old Orchard seed sets flag `echoSeed` and a clue; it does not change `trollSeeds`.
- **Tune Match.** `setup.tuneMatch`, arcade id `tunematch`, `<<tunematch>>`, passage `Arcade - Tune Match`, `Dialog - Tune Match Rules`. Unlocked when `reeftune` is solved. The reef plays a tune and the player copies it; each round adds a note. Cozy: three pads, tunes of 2 to 6 notes, one slip forgiven, the tune shown in words. Brave: four pads, tunes of 3 to 8 notes. Tones come from the browser's own sound engine (no sound files); with no sound engine it still works. Scores in `localStorage` only. `setup.tuneMatch.stepOverride` and `forceSeq` are for tests.
- **Map.** Pins `restisland` and `shallows` added; `chart`, `lighthouse`, `reef`, `cove`, `whale` and `echoes` extended.
Smoke suite: `tools/smoke/d3.js`; the manifest lists all 81 passages.
### D4 Starfall and voyages (src/deep-starfall.twee)
71 new passages (about 4,250 words). Script passage `D4 Starfall Script`. Registrations sit in `:storyready`. Everything is optional. One new `$` variable, `$secretIslandFound` (set in `StoryInit`); everything else is bits (`setup.reg.flag` grew by 9 keys: `starkeeper2`, `starkeeper3`, `pearl2`, `fenn2`, `hush2`, `windCharm`, `speedyJig`, `shellSong`, `moonBead`), `$errands`, `$choices`, `$voyages`. Helpers in `setup.d4`: `chartComplete()` (six chart pieces), `lanternCount()`.
- **Hook edits.** `Echo Gate` (`src/island.twee`) now links to `Voyage - Shoe-Boat 1`; the Landing links to `Starfall Archipelago`, whose first-visit text checks `previous() is "Voyage - Shoe-Boat Landing"` (arriving another way keeps the old text). `Sorrel Flight - To the Observatory` links to `Voyage - Sky Flight 1`; the Landing links to `Dreamway Observatory`. `Treehouse - Telescope` shows the clear-lens link to `Treehouse - Secret Island` when `setup.d4.chartComplete()`. `Treehouse - Garden Balcony` shows a silver plant once the star seed is sent. `setup.hintGiver` gives the Star Keeper for the new Starfall places and both voyages. `m1.js`, `m5.js` and `m12.js` follow the voyages.
- **Voyages.** `shoeboat`: `Voyage - Shoe-Boat 1` (Skip link), `... 2` (three blinking stars), `... Event` (choice `shoeSteer`: a steer = brave, b sing = kind, c let the stars steer = curious), `... Landing`. `skyflight`: `Voyage - Sky Flight 1` (Skip link), `... Event` (choice `skyLook`: a look down = brave, b look up = curious, c hold on tight = kind), `... Landing`. Log lines show in the Treehouse Window Seat.
- **Places (18), by the Nearby row.** From `Starfall Archipelago`: Cloud Dock, Sky Market (then Tea Stall and Map Seller). From `Star Keeper Lamp`: Star Keeper's Library, then Lamp Attic. Moon Island: Moon Pool, Silver Steps (box `silversteps`: Cozy 12, Brave 17). Cloud Island: Kite Garden; from the Weather Loft, Rain Cellar (box `raincount`: Cozy 12, Brave 22; opens the shell). Lullaby Island: Lullaby Meadow, then Pillow Hill and Quiet Pond. Comet Island: Comet Slide, Dust Workshop (box `dustsort`: Cozy blue, Brave red; opens the chart piece); from the Tail Track, Starting Gate. Observatory: Roof Deck, Dome Library (Master box `domemaster`, answer 33). Map Seller box `marketchange` (Cozy 2, Brave 6) opens the Market Corner chart piece. All are on the map (`starfall` and `observatory` pins extended, new pin `secretisland`).
- **Finds.** Fragments Library Card with No Name, Mended Dream, Moon Pool Reflection. Charts Moon Pool Edge, Kite Tail Scrap, Dust Workshop Map, Market Corner (with D3's two, six in all: the Telescope opens and the Secret Island gift adds the existing `secretCompass` trophy, no gameplay effect). Shell Rain Cellar Shell. Lost Ambrose's Spectacles. Pages The Sleepy Comet (4) and Lullaby for a Lamp (5).
- **Choices.** `lampAttic`, `marketSwap`, `moonDip`, `pillowSong`, `raceWait`. Moments (need Sorrel): Cloud Dock Landing, Moon Pool Reflection (choice `momStar`), Kite Garden, Pillow Hill (choice `momPillow`), Comet Slide, Observatory First Night, and Lantern Deck (hosted in `Treehouse - Lantern Deck`; its text depends on how many lanterns are lit).
- **Return visits (5), as actions.** Star Keeper 2 (two stars lit), Star Keeper 3 (Observatory open and any Forgotten Dream; foreshadows the Keeper and his lamp oil), Pearl 2 (`$moonPhasesSolved`; starts the pie errand), Fenn 2 (`$cloudWindSolved`; kite tail), Hush 2 (`$lullabySolved`; lullaby).
- **Errands.** `moonPie` (1 asked, 2 jam from the Tea Stall, finished by the action "Share the moon pie with Pearl"; moon-glass bead flag `moonBead`), `kiteTail` (1 asked, 2 ribbon in the Kite Garden, finished by "Fly Fenn's kite"; wind charm), `zipRibbon` (asked at the Starting Gate, 2 ribbon in the Dust Workshop, finished at the Gate; flag `speedyJig`), `hushLullaby` (1 asked, 2 found in the Quiet Pond, finished by "Sing the lost lullaby with Hush"; flag `shellSong`). By Moon-Post (`moon: 1`): `starSeed` (silver seed from the Kite Garden; reply `Errand - Star Seed Reply`, Thistlebump) and `starWheel` (silver wheel at the Sky Market, offered once `Gingerbread Hamlet` has been visited; reply `Errand - Star Wheel Reply`, Mayor Fudge). Neither changes `trollSeeds` or `float`.
Smoke suite: `tools/smoke/d4.js`; the manifest lists all 71 passages.
### D5 Everwinter and Tick-Tock Town (src/deep-everwinter.twee, src/deep-ticktock.twee)
76 new passages (about 5,000 words by estimate; the word count command could not be run, see d5-result.md). Script passages `D5 Everwinter Script` and `D5 Tick-Tock Script`, style passage `D5 Styles`. Registrations sit in `:storyready`. Everything is optional and works in any realm order. No new `$` story variables: only bits (`setup.reg.flag` grew by 15 keys: `mitten2`, `hoarfrost2`, `shopkeeper2`, `globeLake`, `globeHill`, `frostSeed`, `cogsby2`, `cogsby3`, `tuppence2`, `marco2`, `marco3`, `springFitted`, `paradeSet`, `gearSeed`, `letterDelivered`; `setup.reg.seed` gained `mitten`), `$errands`, `$choices`, `$voyages`.
- **Hook edits.** The Snowflake and Gear Door links in `Dreamway Observatory` (`starfall.twee`) now go to `Voyage - Snow Slide 1` and `Voyage - Cog Rail 1`; the Landings link to `Everwinter - Arrival` and `Tick-Tock Town - Arrival`, and each leg 1 has a Skip link. The "(lantern lit)" text is unchanged. `setup.hintGiver` (`systems.twee`) gives Mitten for `Hoarfrost`, `Mitten`, `Snowman`, `Hot Cocoa`, `Sliding Blocks`, `Snow Slide` and Cogsby for `Tick`, `Mayor's Hall`, `Clock Fountain`, `Pendulum`, `Lamp Panels`, `Cog Rail` (not `Clock Tower`, which belongs to the Upside-Down Island). `m5`, `m6`, `m7`, `m12` follow the voyages; `d4` checks its flags by position from `starkeeper2` to `moonBead`.
- **Voyages.** `snowslide` (choice `slideLean`: a left = curious, b right = brave, c sit still = kind), `cograil` (choice `railPull`: a lever = brave, b bell = kind, c count gears = curious).
- **Everwinter places (12).** From Everwinter Village: Mitten's Burrow, Snowman Row (choice `snowmanFace`, moment), Hot Cocoa Cart (choice `lastCocoa`; giving the cup to a snowman shows in Snowman Row), Everwinter - Hush of Snow (page, snow book). Snowglobe Shop - Workshop Window. Frozen Lake - Fishing Huts (box `hutcount`: Cozy 6, Brave 11; Tiny Key) and Skate Shed (to Arcade - Sliding Blocks). Aurora Hill - Sledding Ridge (moment) and Colour Cave (box `colourlight`: Cozy blue, Brave violet or purple; Frost Shell and Frost Seed). Hoarfrost Hall - Kitchen (moment, choice `momEmber`) and Weather Room (box `weatherdials`: Cozy snow, Brave sun). Everwinter - Lamplighter's Steps.
- **Tick-Tock places (11).** Cogsby's Workshop - Spare Parts Yard (box `partsort`: Cozy 15, Brave 19; Key Wheel; the spring; Gear Seed). Tick-Tock Clock Fountain (moment), Rooftop Walk (moment, Clockwork Bird page), Bakery (clue `bakeryHint`), Post Office. Mayor's Hall - Records Room (box `timetable`: Cozy 8, Brave 60; Master box `timetablemaster`, answer 24). Gear Gallery - Music Box Room (choice `musicTune`, moment). Lamp Street - Lamplighter's Shed (to Arcade - Lamp Panels), Ticking Park (box `parkclocks`: Cozy 6, Brave 36; Brass Shell). Marco's Clock Shop - Back Bench. Clock Tower - Pendulum Stair (choice `pendulumStair`).
- **Finds.** Fragments Empty Snowglobe House, Music Box Winding Down, Visiting Hours Watch. Shells Frost, Brass. Lost Shopkeeper's Tiny Key, Cogsby's Key Wheel. Pages The Clockwork Bird, Snow That Wanted to Stay. No new reg entries were needed except flags (the names were already reserved).
- **Return visits (8), as actions.** Mitten 2 (any other lantern lit), Hoarfrost 2 (`$everwinterDone`; gives trophy `warmScarf`), Shopkeeper 2 (`$globesSolved`; starts `globePlace`), Cogsby 2 (`$teachSolved`; starts `springFit`), Cogsby 3 (flag `springFitted`), Tuppence 2 (`$mayorTalked`; starts `paradeClocks`), Marco 2 (`$marcoReunion`), Marco 3 (`carvelloLetter` errand done).
- **Errands.** `mittenThread` (D1; D5 redefines it with a third step: stage 2 plus the burrow look gives 3, then the action "Give Mitten the red mitten" finishes it and adds Dream Seed `mitten`). `globePlace` (huts and ridge in any order, stage 2, finish in the Village). `springFit` (ask, find in the yard, fit). `paradeClocks` (ask, solve `parkclocks`, set the clocks). `carvelloLetter` can now be finished in person at Marco's shop (action needs flag `letter2` and stage 1); that starts `marcoNote` (`moon: 1`, reply `Errand - Marco's Reply`). `snowBook` (`moon: 1`, reply `Errand - Snow Book Returned`, Quill). Frost Seed and Gear Seed set flags and clues only; they do not change `trollSeeds`.
- **Sliding Blocks.** `setup.slideBlocks`, arcade id `slideblocks`, `<<slideblocks>>`, passage `Arcade - Sliding Blocks`. A 3x3 tile slider shuffled by legal moves (Cozy 8, Brave 28), so it is always solvable. Score is moves, lower is better. Unlocked once `Frozen Lake` is visited. `setup.slideBlocks.forceStart` is for tests.
- **Lamp Panels.** `setup.lampPanels`, arcade id `lamppanels`, `<<lamppanels>>`, passage `Arcade - Lamp Panels`. A 3x3 lights game: a press flips the panel and its orthogonal neighbours. Started from all lit by 2 (Cozy) or 4 (Brave) presses, so it is solvable. Score is presses, lower is better. Unlocked once `Lamp Street` is visited. Icons are Font Awesome Free `fa-lightbulb` solid and regular. `setup.lampPanels.forcePresses` is for tests. `Dialog - Arcade Tips` covers both.
Smoke suite: `tools/smoke/d5.js`; the manifest lists all 76 passages.
### D6 Storybook Wood and Emberhollow (src/deep-storybook.twee, src/deep-ember.twee)
75 new passages (about 5,000 words by raw count, puzzle text included). Script passages `D6 Storybook Script` and `D6 Ember Script`. Registrations sit in `:storyready`. Everything is optional. One new `$` variable, `$pipFriend` (set in `StoryInit`, set to 1 by `Errand - First Flame Lit`). Everything else is bits (`setup.reg.flag` grew by 15 keys: `bartholomew2`, `bartholomew3`, `builders2`, `gardener2`, `chatterwing2`, `girl2`, `pip2`, `cinderwing2`, `cousins2`, `chapterPond`, `chapterNook`, `whisperBench`, `pageSeed`, `emberSeed`, `woodBook`; `setup.reg.seed` gained `chapter`), `$errands`, `$choices`, `$voyages`. No edits to `storybook.twee` or `emberhollow.twee`; the Lantern Lit passages have no `<<trophy>>` line (the trophy list is fixed and lantern trophies are added by the Treehouse).
- **Hook edits.** The Book Door and Flame Door in `Dreamway Observatory` (`starfall.twee`) now lead to `Voyage - Page Boat 1` and `Voyage - Ember Wind 1`. Each leg 1 has a Skip link; the Landings link to `Storybook Wood - Arrival` and `Emberhollow - Arrival`. `setup.hintGiver` (`systems.twee`): Bartholomew also for `Page Boat`; Pip also for `Trial Grounds`, `Elder's Den` and `Ember Wind`. `m5`, `m8`, `m9`, `m12` follow the voyages. `d0` uses `Bell Rope Tag` (not yet written) for its placeholder dream check.
- **Voyages.** `pageboat` (choice `pageTurn`: a turn the page = curious, b fold a sail = brave, c draw a wave = kind), `emberwind` (choice `emberFollow`: a spark = brave, b bread = kind, c hum = curious).
- **Storybook places (11), by the Nearby row.** From the Clearing: Reading Nook (then Index Stairs, box `indexstairs`: Cozy `h`, Brave `p`; leaves the Journal clue `indexHint`), Bridge of Sentences, Chapter Pond (box `pondpages`: Cozy 12, Brave 20). Builders' Meadow: Tool Shed, then the Fourth Little House once the hammer is found. Beanstalk Garden: Seed Shed (box `seedwish`: Cozy 12, Brave 23); from Tall Roots, Top Leaf. Gossip Glade: Margin Path, Whisper Bench, Feather Post.
- **Ember places (9).** From the Hollow: Pip's Nest, Cinder Market (box `marketwarm`: Cozy 12, Brave 1; clue `cinderToken`), Ash Garden, Overlook. Trial Grounds: Singing Rocks (box `rockchord`, answer `high`; opens the Page Shell), Practice Ring. Elder's Den: Story Corner, then a link to the Warm Library (Master box `warmlibrary`, answer 6). Egg Shelf: Cradle Room (box `cradlerock`: Cozy 8, Brave 24; opens the Egg with No Name).
- **Finds.** Fragments Bookmark at To Be Continued (Reading Nook), Margin Note (Margin Path), Hooded Girl's Drawing (Chapter Pond), Ash Writing (Ash Garden), Warm Stone Handprint (Story Corner), Egg with No Name (Cradle Room). Shell Page Shell. Lost Chatterwing's Silver Button (the tenth, so the lost set is complete). Pages The Beanstalk Who Stayed Small (Top Leaf) and The Magpie's Secret (Feather Post, only after the secret errand). All nine pages now exist.
- **Choices.** `bridgeSentence`, `dragonPage` (reader flavour only), `stoneSwap`, `ashTruth` (a or b wakes the seed), `pipSpot`, `fourthDoor` (inside the errand), and the voyage choices. Moments (need Sorrel): Bridge of Sentences, Beanstalk Top Leaf, Margin Path, Singing Rocks, Pip's Nest, Cradle Room, Emberhollow Overlook. **`momOverlook`** is the Overlook choice (a ask him to say it = brave, b say it with him = kind, c wait = curious). The spec said `momEmber`, but D5 already uses `momEmber` for Hoarfrost Kitchen, so D7 should read both keys.
- **Return visits (9), as actions.** Bartholomew 2 (any epilogue chosen, starts the chapter errand), Bartholomew 3 (chapter returned, gives the `bookPlate` trophy), Builders 2 (`$builderOrderSolved`), Gardener 2 (`$beanCauseSolved`, seed bag clue), Chatterwing 2 (`$retellSolved`), Hooded Girl 2 (`$girlMet`; reads whether the drawing was found), Pip 2 (any lantern lit), Cinderwing 2 (`$sorrelStoryTold`; reads `$sorrelStoryAnswer`), Cousins 2 (`$cousinsMet`; teases Sorrel when `setup.companionHere()`).
- **Errands.** `chapterMissing` (1 look in the Pond and behind the Nook lamp in any order, 2 both pages, finished by the action "Read the chapter out loud": Dream Seed `chapter`, trophy `chapterReturned`), `secretSaid` (1 asked, 2 heard at the Whisper Bench, finished by "Tell the secret the right way"; opens the Magpie's Secret page), `fourthHouse` (1 asked, 2 hammer from the Tool Shed grass, then the door choice and "Hammer in the last nail"), `firstFlame` (1 asked, 2 practised, finished at the Practice Ring: `$pipFriend` is 1, Pip is warm), `woodBook` (Reading Nook; `moon: 1`, reply `Errand - Wood Book Returned`, Quill). The Page Seed and Ember Seed set flags and clues only. They do not change `trollSeeds`.
- **Pip as a friend.** `setup.pipHere()` is true when `$pipFriend` is 1. `Treehouse - Pip's Basket` is a Nearby link from `Treehouse - Sorrel's Perch` (gate `$pipFriend`). D7 passages should add one Pip line each in the Hollow, Castle Kitchens and Epilogue, using `setup.pipHere()` with a neutral fallback.
Smoke suite: `tools/smoke/d6.js`; the manifest lists all 75 passages.
### D7 The Hollow and the Castle (src/deep-hollow.twee, src/deep-castle.twee, src/treehouse.twee)
72 new passages (about 4,500 words by raw count). Script passages `D7 Hollow Script` and `D7 Castle Script`. Registrations sit in `:storyready`. Everything is optional. Three new `$` variables, all set in `StoryInit`: `$epilogue` (key picked by the chooser), `$fragBandSeen` (band last read by Wisp or Grimble), `$hallSeen` (Hall of Deeds opened by Bellwick). Everything else is bits (`setup.reg.flag` grew by 10 keys: `wisp2`, `wisp3`, `bellwick2`, `bellwick3`, `wordLampA`, `wordLampB`, `wordLampC`, `keyPantry`, `keyArmory`, `keyGarden`; `setup.reg.seed` gained `wisp` and `keeper`; the two reserved drawing slots were renamed in place to `Garden Wall` and `Tower Beam`), `$errands`, `$choices`, `$voyages`.
- **Hook edits.** `Dreamway Observatory` (`starfall.twee`): both Silver Door links go to `Voyage - Silver Stair 1`; its Landing links to `Forgotten Hollow - Arrival`. `Voyage Home - From the Sky`: the link goes to `Voyage - Home Wind 1`; its Landing links to `Castle Gate`. `Castle - Epilogue Stars` links to `Castle - Epilogue Choose`. `Castle - Grimble Talks`, `Castle - Sorrel's Farewell` and `Cave Drawing - Together` (`castle.twee`) got short added lines (a fragment line for Grimble, the `momCave`, `momStar` and `momSea` choices for Sorrel, a panel line for the wall drawings). `Treehouse` runs `setup.d7.quillThanks()`. `setup.hintGiver`: Bellwick for `Hall of Deeds` and `Home Wind`, Wisp for `Silver Stair`. `m10.js` and `d0.js` were edited for the new link and for the last Forgotten Dream passage now existing.
- **Fragment band.** `setup.fragBand()` returns `few` (0 to 9), `some` (10 to 19), `many` (20 to 29) or `all` (30). `Forgotten Hollow - Fragments Tally` (Nearby link from Wisp's Bench) and `Castle - Grimble's Fragments` (Nearby link from Grimble Talks) change their lines by band, and have a good scene at zero. At `all`, `Castle - The Keeper's Name` tells the whole story and gives the `keeper` Dream Seed.
- **Places (10).** Hollow: Dream Library - Lantern Shelf (choice `lanternTag`), Memory Maze - Sunny Corner, Staircase - Rest Landing, Forgotten Hollow - Dream Pond (box `pondripples`: Cozy 12, Brave 24; opens the Hollow Ceiling drawing). Castle: Gardens (Troll's Garden patch once a seed is shown to the garden), Armory of Toys (box `toyshelf`: Cozy `blue`, Brave 16; opens the Armory Wall drawing), Bell Tower, Pantry Below, Attic of Old Dreams, Secret Passage (links east to Forgotten Hollow). All are Nearby links, all are on the map, and each has its own way back. Castle places send you to `Castle Gate` until `$sealBroken` is 1.
- **Finds.** Fragments The Keeper's Stool, The Quiet Shelf, Chair Worn Smooth, Attic Crown Hole, Bell Rope Tag, The Keeper's Door (all 30 now exist). Drawings Staircase Wall, Hollow Ceiling, Garden Wall, Armory Wall, Tower Beam (all eight). Shell Castle Shell (all twelve; the Collection Shelf plays the shell song). Recipes Friendship Pie, Starlight Cocoa, Castle Soup (all seven).
- **Moments (7).** Dream Library Steps, Maze Turn, Staircase Landing, Courtyard Return, Kitchen Warmth (Pip line), Bell Tower Echo (choice `momBellTower`: a ring it = curious, b hold it still = kind, c ring louder = brave), Secret Passage Walk. Castle moments show only when `setup.companionHere()` is true, so in the finale itself (Sorrel drained) they wait for a visit after the farewell.
- **Return visits (4).** Wisp 2 (`$wispTalked` and a seed; reads `pondWish`; starts the words errand), Wisp 3 (the `wispGift` seed), Bellwick 2 (courtyard; starts the keys errand), Bellwick 3 (keys errand done; sets `$hallSeen`).
- **Errands.** `wispWords` (1 asked, 2 three word-lamps found at the Lantern Shelf, Sunny Corner and Rest Landing, finished by the action "Hear Wisp read the words" at Wisp's Bench; Dream Seed `wisp`). `bellwickKeys` (1 asked, 2 three keys in the Pantry, Armory and Gardens, finished by "Give Bellwick the keys"). `cookFriend` (needs three recipe cards; Kitchen Nook actions; choices `cookGuest` and `cookDish`; trophy `cookServed`). `quillThanks` (five Quill or woodBook flags; the Treehouse sends and delivers the note itself). `gardenGrows` (five garden seeds; look link on the Garden Balcony). `courtyardParade` (three of float, floatFlag, starWheel, paradeClocks; action on the Castle courtyard).
- **Epilogues.** `setup.pickEpilogue()`: `keeper` at all 30 dreams; else `quiet` if under 5 finds and no errands; else the trait with a lead of 3 or more (`kind`, `curious`, `brave`); else `even`. `Castle - Epilogue Choose` stores the key in `$epilogue`, links to the pick, and adds a Garden Day link with five garden seeds. `setup.epiloguePassage(key)` maps keys to passages. Every epilogue ends at `Castle - The End`. Pip has a line in Kind Hearth, Even Hearts and Quiet Morning when `setup.pipHere()`.
- **Hall of Deeds.** `Castle - Hall of Deeds` (Nearby from `Castle - The End`, from the Castle courtyard once `$hallSeen` is 1 or the ending is reached, and from `Treehouse - Trophy Wall` after the ending) with Journey, Friends and Secrets walls. Panels `hallfriends`, `hallsecrets`, `hallvoyages` are added to `setup.treePanels`. Cozy shows found things only. Brave shows counts. The hub lists the endings you can read again.
- **Bedtime reader.** `<<reader>>` (`D7 Castle Script`) shows the found Story Pages in order with Back and Next, a title button per page, and Goodnight on the last page. Opens from the Story Nook at 3 pages: `Treehouse - Reader Cover`, `Treehouse - Reader Goodnight`. Nothing is scored.
- **Voyages.** `silverstair` (choice `silverStep`: a count = curious, b hum = kind, c hello to the dark = brave) and `homewind` (choice `homeWave`: a lanterns = kind, b Hollow = curious, c Castle = brave).
Smoke suite: `tools/smoke/d7.js`; the manifest lists all 72 passages (epilogue passages have kind `epilogue`).
### D8 Balance and polish (src/deep-polish.twee, hub link in src/treehouse.twee)
25 new passages (about 1,500 words). Script passage `D8 Polish Script`, registrations in `:storyready`. No new `$` variables, no new flags. The deepening total is 573 new passages.
- **Postcards and replies.** After `$endingReached` is 1, `Treehouse - Errand Board` shows a Postcards list (`<<tree "postcards">>`, `setup.d8.cards`, `setup.d8.openCards()`, `setup.d8.cardCount()`). Six postcards open `Dialog - Postcard <Name>`: Marzipan (`$journalTutorial`), Thistlebump (`$trollFriend`; reads seed count), Hollis (`$lampLit`), Carvello (`$carvelloLetter`; reads errand `marcoNote`), Hoarfrost (`$wardenLaughed`), Quill (`$quillMet`; reads `setup.d7.books()`). Eight notes open `Errand - Reply <Name>` once the errand is finished: Pim `pimTrail`, Wafer `wobblyWheel`, Jelly `hideSeek`, Tipple `tippleSpoon`, Pendle `hourGone`, Flip-Flop `hatGone`, Crumpet `crumpetPoem`, Tamsin `tamsinNote`. These are plain dialogs and change no state. Each mentions a second character from another place (callbacks). `Choice - Postcard Reply` (`postcardReply`: a drawing = curious, a word = kind, a smile = brave) sits under the list.
- **Rooms (hub list in `Treehouse`).** Map Room (panel `maproom`, button opens `setup.openMap()`, Brave shows the pin total), Lost and Found Box (panel `lostbox`, lists found lost things, link to Moon-Post), Reading Hammock (panel `hammock`, link to `Treehouse - Reader Cover` at 3 pages, Read Aloud tip), Starlight Roof (includes `Choice - Treehouse Wish`, `treeWish`: lamp, bell or swing gives `wishLamp`, `wishBell` or `wishSwing`; a safe stopping place). Hint giver is Sorrel.
- **Help.** Actions on `Treehouse` open `Dialog - Where Was I`, `Difficulty Notes`, `Read Aloud Help`, `Grown-Ups Notes` and `Credits`. The Journal's Goals panel has a Help section with the same five buttons (added by wrapping `setup.openJournal`; a Help tab would break the rule that tabs appear only once they have an entry). Credits repeat the StoryAuthor lines without a web address. No new assets.
- **Fixes.** Text boxes keep a visible keyboard focus outline (`input[type="text"]:focus-visible` in `M0 Systems Styles`; the old `:focus` rule removed it). `Dialog - Hall of Deeds Preview` points to the Hall once the ending is reached. The old dragon name is built from pieces in `tools/check-names.js` and `tools/smoke/d6.js`, so a plain search finds it nowhere.
- **Difficulty lint (in `d8`).** Every `<<answerbox>>` in `deep-*.twee` has three hints and a Cozy size (`setup.isCozy()`) or is a Master box.
Smoke suite: `tools/smoke/d8.js`; the manifest lists all 25 passages.
### M0 Systems (src/systems.twee)
Script, styles and `StoryCaption` for the shared systems live in `src/systems.twee`. New state variables (all set in `StoryInit`):
- `$act` - Current act, 1 to 10. Raise it with `<<setAct n>>` (never lowers). Topsy Turvy Shore sets 2, Open Sea sets 3.
- `$mode` - `"cozy"` or `"brave"` (default). Chosen on Character Selection or in the Journal. Puzzles read it to choose size (riddles 2 vs 3, barnacles 3 vs 5, stones 3 vs 5). Cozy shows hints after 1 miss, Brave after 3.
- `$stars` / `$starLog` - Dream Star count and the unique keys already awarded. `<<addStar "key" "reason">>`.
- `$deeds` - Array of `{key, title, text, step}`. `<<addDeed "key" "Title" "text">>`.
- `$clues` - Array of `{key, text}` shown in the Journal. `<<addClue "key" "text">>`.
- `$lanterns` - Names of lit Dream Lanterns. `<<lightLantern "Name">>`.
- `$answerState` - Per-puzzle state `{tries, hint, solved}` keyed by answer box id.
- `$riddleCount` - Riddles chosen for this run (2 or 3).
- `$nightmareSpread` is now computed by `setup.updateSpread()` (called in Navigation) from `$act` and lanterns: act 1 = 0 (1 after befriending Sorrel), act 2 = 1, act 3 = 2, later acts 3, minus one per lit lantern (floor 0). Acts 9 and 10 stay at 3. `$turnCount` still counts passages but no longer drives spread.

`<<answerbox "id" `{answers:[...], type:"text|digits|seq|set", vocab:[...], hints:[nudge, clue, answer], star:true, master:false}`>>` prompt `<<onright>>` text and macros `<<onwrong>>` text `<</answerbox>>`. It adds a submit button, forgiving matching (case, spaces, "the", plurals, one-letter slips on long words, `digits` strips non-digits, `seq` and `set` pick words from `vocab`), a tries counter and a three-step hint (nudge, clue, answer). Default hints are built from the first answer. A first-try solve earns a star. Do not read `_temp` variables inside `<<onright>>` or `<<onwrong>>`.
Menu: `StoryMenu` has Inventory, Journal, Map, Save / Load, Speak. The Journal also switches play style. The map lists places in `setup.mapPlaces`; add a place there when a new area ships. `setup.openSaves()` opens save and load, also from the Title Screen.
Tools: `node tools/check-reachability.js`, `node tools/smoke-test.js` (suites in `tools/smoke/`), `node tools/readability.js`.

### Special Macros Used
- `<<first>>..<<then>>..<<finally>><</first>>` - First-visit content
- `<<nobr>>` - No line breaks
- `<<shakescreen 5s>>` - Screen shake effect
- `<<notify>>` - Toast notifications
- `<<shake>>` - Inline shake effect
- `<<textbox>>` - Text input for puzzles
- `<<link>>` - Inline links with actions

## Coding Guidelines

When adding new passages:
1. Use `<<nobr>>` for navigation sections
2. Set directional variables before `<<include Navigation>>`
3. Use dialog passages for item interactions
4. Check inventory with `$inventory.has("ItemName") != false`
5. Use `<<first>>` for one-time events or variable initialization

When adding new items:
1. Create a "Dialog - Get [Item]" passage
2. Use `<<addToInv 'Key' 'HTML Display'>>` with Font Awesome icons
3. Add inventory checks where item is used

## Incomplete/Placeholder Passages
None. Starfall Archipelago (M5) and the Castle finale (M11) are real. The only known loose end is the Fesliyan track `Beautiful Village`, whose title is not confirmed (see AGENTS.md asset table).

## D9 fixes
- **Cabin boy renamed to Nib** (was Pip, which clashed with Pip the Emberhollow hatchling). State variable `$pipRescued` is now `$nibRescued`, star key `nibRescue`, seed key `nib`. Pip is only the hatchling.
- **Map pins never overlap.** `setup.layoutMap($m)` in `systems.twee` pushes pins apart using their full-label size and grows the map taller if needed. Pins are measured the same whether found or hidden, so they do not move when a place is found. The map dialog is wider (`.mapview`). Add new pins with `x`/`y` percentages as before; the layout handles spacing.
- **Whale picture** is local: `media/whale.webp` (the Drive file was a still image, not a video).
- Smoke suite `tools/smoke/d9.js` checks all three.

## D10 theme and accessibility
- `src/zz-theme.twee` holds the theme script (SugarCube `Setting` list: `theme`, `textSize`, `letters`, `spacing`, toggle `calm`; saved on the device only) and the theme stylesheet. `setup.applyTheme()` re-applies settings; `setup.openTextSettings()` opens the dialog.
- The `<html>` element carries `data-theme` (day, night, contrast), `data-textsize`, `data-font`, `data-spacing`, and class `calm`.
- Puzzle colors use `c-*` classes. The cage dials now also print the current color and number in words.
- Stray `\:: ...` heading lines were removed from Mountain Peak and the Chief's story, and Character Selection now has a real heading.
- On narrow screens the side bar starts stowed.
- Smoke suite `tools/smoke/d10.js`; audit tool `tools/a11y-check.js` (needs axe-core as a dev install).
