# Adventures in Dreamland - TODO

Remaining improvements inspired by classic interactive fiction (Zork, Planetfall, King's Quest).

---

## 1. Consequences and Alternate Paths
- [ ] Track player choices throughout the game (helped Carvello vs. rushed past, solved gate on first try, etc.)
- [ ] Create a "good ending" vs. "best ending" based on accumulated choices
- [ ] If the player didn't help Carvello escape, he's not on the Island of Echoes to give a final hint about the crown's location
- [ ] If the player didn't befriend Sorrel (skipped the Strings and Sealing Wax), the Castle Gate finale is harder
- [ ] Village Gate first-try solve should unlock a bonus item or dialogue later
- [x] Add a $karma or $deeds counter that quietly tracks good actions

## 2. Inventory Puzzles with Non-Obvious Combinations
- [ ] Add an item that has multiple possible uses (e.g., the Lantern oil could also fuel something else)
- [x] Create a puzzle where the player must combine two inventory items to make a new one (balloon repair: Sugar Silk, Peppermint Rope and Glow Candle, M2)
- [ ] Add a decoy item that looks useful but isn't (teaches the player to think critically)
- [x] Island of Echoes should require creative item use — not just "have crown, win" (bell, mirror, stone and a memory challenge, M1)
- [ ] Consider a puzzle where using the wrong item doesn't fail but changes the outcome

## 3. Carvello's Story Intersects the Ending
- [x] Carvello introduced in whale belly (done)
- [ ] If Carvello comes to the Island of Echoes, he recognizes carvings in a temple — his son was here
- [ ] Carvello's puppet-carving skill becomes useful (a wooden key? a decoy?)
- [x] Carvello's son Marco is found in Tick-Tock Town; Carvello's letter reaches him (M7). Marco plans to sail to the island.
- [x] D5: Carvello's second letter can be handed to Marco in person; Marco writes back by Moon-Post and decides to visit the island.
- [ ] Optional: Carvello's son left a message on the island, giving Carvello closure
- [ ] Carvello's farewell should echo Sorrel's theme — friends who stay vs. friends who leave

## 4. Environmental Hazards and Urgency
- [x] Add a "Nightmare Spread" mechanic — passages get darker descriptions over time (3 tiers, now driven by $act and lanterns lit instead of turns)
- [x] Lollipop Forest colors start fading as nightmare spreads (Yellow Lollipop Forest)
- [x] The Frozen River starts thawing, ice gets thinner (East River Bank)
- [x] Turn counter in Navigation passage drives nightmare spread silently
- [x] Nightmare scouts appear in Candy Cane Lane at tier 3
- [x] Dark wisps appear at Cave Entrance at tier 2
- [x] Keep it light — no death, just increased urgency and darker descriptions

## 5. Exploration Rewards (Flavor, Not Just Items)
- [x] Add lore fragments to the Hidden Jungle Temple walls (history of Dreamland)
- [x] Orange Lollipop Forest — a hidden message in the sticky puddles
- [x] SeaShore — shells that whisper fragments of old songs when held to your ear
- [x] Topsy Turvy Village — upside-down graffiti from previous visitors with funny messages
- [x] Cave — deeper drawings showing Sorrel alone long before the boy ever came (unlocked after befriending Sorrel)
- [x] Whale Belly — Carvello's carvings cover the walls with tiny stories; "Not all who are lost are unhappy"
- [x] Mountain Road — ancient trail markers with riddles or proverbs

## 6. Scoring / Achievement System
- [x] Add a "Deeds of Courage" list accessible from the StoryMenu
- [ ] Track achievements: "Friend of Dragons" (befriended Sorrel), "Puzzle Master" (first-try solves), "Explorer" (visited all optional areas), "Storyteller" (found all lore fragments)
- [ ] Display a score at the end based on deeds collected
- [x] Add a $achievements array in StoryInit (named $deeds)
- [x] Create a <<addDeed>> macro that logs achievements with timestamps
- [ ] End screen shows which deeds were earned and which were missed (encourages replay)

## 7. Red Herrings and Optional Content
- [x] Add 2-3 items that seem important but have no critical use (Shiny Pebble in Orange Lollipop Forest)
- [x] A mysterious locked door in the temple that can never be opened (Sealed Temple Door)
- [x] An NPC on Topsy Turvy Island who gives cryptic nonsense advice (Flip-Flop the crab with a top hat)
- [x] A "secret" passage in the cave that loops back to the entrance (Crystal Tunnel with rainbows)
- [x] Optional flavor content: mysterious bottle on SeaShore with a sailor's note
- [x] Optional side area: tiny island visible from SeaShore — a rowboat trip to find a note that says "there is nothing here" (but the view is lovely)

## 8. Meaningful NPC Interactions
- [x] Madam Marzipan, Baker Pim, Mr. Wafer, Little Jelly, Mayor Fudge, Tuft the squirrel and Thistlebump the troll (M2 Candy Kingdom)
- [x] Village Shaman — speaks in rhymes, quirky personality with humor
- [x] Village Elders — Elder Mako (decisive) and Elder Tavi (anxious) disagree about everything
- [x] Village Chief — added warmth and humor to his celebration speech (breaks from "official voice")
- [x] Carvello — three dialogue options in whale belly (ask about his son Marco, the whale, his carvings)
- [x] Add a new NPC on the Island of Echoes — the Echo Spirit (memory guardian who foreshadows the endgame)
- [x] Pirates — taunting dialogue with a comedic captain when no dragon present
- [x] Flip-Flop the crab — comedic NPC on Topsy Turvy Shore with nonsense wisdom

## 9. Castle and Endgame
- [x] Build out the Castle passage — this should be the final area (M11: real finale in `src/castle.twee`)
- [x] Nightmares have taken the castle while the player was away
- [x] Multi-room castle interior with puzzles using knowledge gained throughout the game
- [x] Sorrel's sacrifice moment — he uses his fire to break the Nightmare seal on the gates, draining his magic
- [x] A farewell scene with Sorrel — he must return to the cave to sleep and recover
- [x] The player promises to come back (mirrors the cave drawings — but this time the friend keeps the promise)
- [x] Final throne room scene — player places the crown, Dreamland is restored
- [x] Epilogue varies based on deeds/choices made throughout the game
- [x] Post-credits: a drawing on the cave wall showing a new picture — the player and Sorrel, together

---

## 10. Expansion milestones
- [x] M2 Candy Kingdom: Sugarplum Market with trades and Journal lesson, Gingerbread Hamlet mystery, Licorice Bridge tolls and Troll Tunnel, Marshmallow Meadow timing puzzles and balloon repair, Crystal Hall tune puzzle (`src/candy.twee`)
- [x] Cave — Crystal Hall carvings about Sorrel's old friend (M2)
- [x] M3 Upside-Down Island: Crossroads, Upside-Down Orchard and Gumdrop Tree, Right-Side-Up Path and House, Backwards Library with Quill, Clock Tower of Tuesday, Weathervane Festival with the Chief's secret (`src/upside.twee`)

- [x] M4 Wide Sea: Sea Chart (grid coordinates, Master course), Fog Bank (steer by the North Star), Lighthouse Isle (mirror puzzle, spyglass), Choir Reef (music puzzle, reef chime), Pirate Cove saga (rescue, joined map, treasure, friends, pennant), Tidon riddles drawn from the journey, ship upgrades
- [x] M5 Starfall Archipelago (Act IV): shoe-boat arrival, four sky islands (Moon, Cloud, Lullaby, Comet) with star puzzles and Master Challenges, Star Keeper relights the crown, Dreamway Observatory with four doors (stubs until M6 to M9) and four Dream Lantern icons, Sorrel's flight, stand-in ending reachable from the Observatory (`src/starfall.twee`)
- [x] M6 Everwinter (Act V): Warden Hoarfrost, Mitten, the Snowglobe Shopkeeper; Snowglobe Shop, Frozen Lake and Aurora Code substories with Master Challenges, Warden's Hall, Sorrel's careful fire, Winter Lantern lit and Departure (`src/everwinter.twee`)
- [x] M7 Tick-Tock Town (Act VI): Mayor Gearwhistle, Cogsby, Marco; Teach Cogsby, Gear Gallery and Lamp Street substories with Master Challenges, Marco's reunion, Brass Lantern lit and Departure (`src/ticktock.twee`)
- [x] M8 The Storybook Wood (Act VII): Bartholomew Bookworm, Three Builders, Beanstalk Gardener, Hooded Girl; ordering, cause and effect and spot-the-mistake substories with Master Challenges, epilogue choices, free-form ending in the Journal, Storyteller's Lantern (`src/storybook.twee`)
- [x] M9 Emberhollow (Act VIII): Elder Cinderwing, Sorrel's cousins, hatchling Pip; Four Trials (Fire, Wing, Scale, Heart with no wrong door), Egg Shelf with Master averages, Sorrel's Story (answer saved in `$sorrelStoryAnswer`), Dragonfire Lantern lit by Sorrel, who chooses to go on (`src/emberhollow.twee`)
- [x] M10 The Hollow of Forgotten Dreams (Act IX): Wisp and the shy Nightmares, Library of Unfinished Dreams (three dreams, shelf-count Master), Memory Maze (who gave what, friends-and-gifts Master), Staircase to Nowhere (mirror, turning rooms, walk Master), Sorrel and Wisp bench scene, Dream Seeds from kind choices across the game, Grimble glimpsed at the end (`src/hollow.twee`)
- [x] M11 The Enchanted Castle (Act X): sealed gate and Sorrel's fire, four rooms with friends who return and help once, Throne Room, Grimble's dream gift with Master recipe, crown ceremony, feast, Sorrel's farewell, epilogues, promise kept and cave drawing (`src/castle.twee`)
- [x] M12 Polish and release (v2.0): full two-order playthrough smoke suite, accessibility CSS (focus, reduced motion), name scan (renamed Cogsby and Captain Crumpet), docs. See `.agents/tasks/expansion/m12-results.md`.
## 11. Deepening milestones (docs/deepening-plan.md)
- [x] D0 Plumbing: compact flags (`$bits`), traits (`$kind`, `$curious`, `$brave`), `<<choose>>` choices, `<<look>>` collections and Forgotten Dreams, companion moments, voyage and errand helpers, Moon-Post, nearby links and extra actions in Navigation, arcade engine with High Scores on the device only, tabbed Journal (Forgotten Dreams, Collections, Errands, Friends, Deeds), the Observatory Treehouse (15 rooms and 5 dialogs plus one moment), `tools/check-names.js`, smoke suite `tools/smoke/d0.js`. See `.agents/tasks/deepening/d0-result.md`.
- [x] D1 Act I base game and Candy Kingdom (90 passages): 36 places, 4 Forgotten Dreams, 2 shells, 3 wall drawings, 4 recipe cards, 3 companion moments, 6 choices, 10 return visits, 8 errands (20 passages), Cloud Hop arcade game. Smoke suite `tools/smoke/d1.js`. See `.agents/tasks/deepening/d1-result.md`. Open for later milestones: finish `bookOak` (Quill, D2), `hollisLens` (Hollis, D3), `mittenThread` (Mitten, D5), `trollSeeds` (all seeds, D7).
- [x] D2 Upside-Down Island (71 passages): 28 places, 3 Forgotten Dreams, 2 shells, 2 lost things, 2 story pages, 4 choices, 8 return visits, 5 puzzles plus a Master box, 8 errands, a Barrier voyage and the Ring Toss arcade game. Smoke suite `tools/smoke/d2.js`. See `.agents/tasks/deepening/d2-result.md`. Open for later milestones: `hollisLens` now also has the Mirror Lens (flag `mirrorLens`, Hollis in D3), the hammock seed (flag `hammockSeed`) waits for Thistlebump's later seeds (D7).
- [x] D3 Sea and Island of Echoes (81 passages): 17 places (11 sea, 6 island), 5 Forgotten Dreams, 3 shells, 4 lost things, 1 story page, 2 chart pieces, 5 choices, 9 companion moments, 9 return visits, 6 errands (three lenses, the Echo's word, Crumpet's poem, Tamsin's note, two overdue books, a second letter for Marco), the Tidon's Wake voyage and the Tune Match game. Report: `.agents/tasks/deepening/d3-result.md`.
- [x] D4 Starfall and voyages (71 passages): 18 places (Cloud Dock, Sky Market with Tea Stall and Map Seller, Star Keeper's Library and Lamp Attic, Moon Pool, Silver Steps, Kite Garden, Rain Cellar, Lullaby Meadow with Pillow Hill and Quiet Pond, Comet Slide, Starting Gate, Dust Workshop, Observatory Roof Deck and Dome Library), 3 Forgotten Dreams, 4 chart pieces (all six now open the Telescope and the Secret Island), 1 shell, 1 lost thing, 2 story pages, 5 choices, 7 companion moments, 5 return visits, 6 errands (pie, kite tail, race ribbon, lullaby, and a seed and a star wheel by Moon-Post), the Shoe-Boat and Sky Flight voyages, 4 puzzles plus a Master box. Report: `.agents/tasks/deepening/d4-result.md`.
- [x] D5 Everwinter and Tick-Tock Town (76)
- [x] D6 Storybook Wood and Emberhollow (75 passages): 20 places (11 Storybook, 9 Emberhollow), 6 Forgotten Dreams, 1 shell, 1 lost thing, 2 story pages (all nine pages and all ten lost things now exist), 5 choices, 7 companion moments (`momOverlook` choice), 9 return visits, 17 errand passages (missing chapter, secret, fourth house, Pip's first flame, wood book, two seeds), 7 puzzles plus a Master box, Page Boat and Ember Wind voyages, and Pip as a friend (`$pipFriend`, Treehouse basket). Smoke suite `tools/smoke/d6.js`.
- [x] D7 The Hollow and the Castle (72 passages, about 4,500 words): 10 places (4 Hollow, 6 Castle) plus Grimble's Fragments, the Keeper's Name and a Hall of Deeds with three walls, 6 Forgotten Dreams (all 30 now exist, with the few/some/many/all band for Wisp and Grimble), 5 wall drawings (all 8 now exist), 1 shell (all 12), 3 recipes (all 7), 7 companion moments, 4 return visits (Wisp 2 and 3, Bellwick 2 and 3), 6 errands (Wisp's words, Bellwick's keys, a meal for a friend, Quill's thanks, the Troll's Garden, the courtyard parade), 8 epilogues (7 picked by traits and Forgotten Dreams, plus Garden Day), the Silver Stair and Home Wind voyages, the Treehouse bedtime reader and the shell song. Smoke suite `tools/smoke/d7.js`.
- [x] D8 Balance and polish (25 passages): 6 postcards and 8 late replies on the Errand Board after the ending, 4 Treehouse rooms (Map Room, Lost and Found Box, Reading Hammock, Starlight Roof), 2 choices (Treehouse Wish, Postcard Reply), 5 help dialogs (Credits, Grown-Ups Notes, Difficulty Notes, Read Aloud Help, Where Was I), a Journal Help section, a focus fix for text boxes, and the final tally. See `.agents/tasks/deepening/d8-result.md`.
## Priority Order
Castle and Endgame is done (v2.0). The list below is future work after release.
1. **Castle and Endgame** (#9) — the game needs a real ending
2. **Consequences and Alternate Paths** (#1) — makes choices matter
3. **Carvello's Story** (#3) — emotional depth
4. **Scoring System** (#6) — replay value
5. **Exploration Rewards** (#5) — world-building
6. **Environmental Hazards** (#4) — tension
7. **NPC Interactions** (#8) — personality
8. **Inventory Puzzles** (#2) — depth
9. **Red Herrings** (#7) — polish

---
## Developer notes (moved from the removed `Notes` passage)
- Should char be able to die force restart?
- Harder puzzles?
- [x] Upside Down House (M3, Right-Side-Up House)
- [x] Upside Down forest (M3, Right-Side-Up Path)
- [x] Find something to make it right side up (M3, Gumdrop Seed)
- Lock Sailboat? so you can not leave without sword?
- Fix the red temple, before you have cog
- Check puzzle, cogs did not lock
- more exploring
- passages are too long. text-to-speech
