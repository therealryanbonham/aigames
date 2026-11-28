# Adventures in Dreamland - TODO

Remaining improvements inspired by classic interactive fiction (Zork, Planetfall, King's Quest).

---

## 1. Consequences and Alternate Paths
- [ ] Track player choices throughout the game (helped Carvello vs. rushed past, solved gate on first try, etc.)
- [ ] Create a "good ending" vs. "best ending" based on accumulated choices
- [ ] If the player didn't help Carvello escape, he's not on the Island of Echoes to give a final hint about the crown's location
- [ ] If the player didn't befriend Puff (skipped the Strings and Sealing Wax), the Castle Gate finale is harder
- [ ] Village Gate first-try solve should unlock a bonus item or dialogue later
- [ ] Add a $karma or $deeds counter that quietly tracks good actions

## 2. Inventory Puzzles with Non-Obvious Combinations
- [ ] Add an item that has multiple possible uses (e.g., the Lantern oil could also fuel something else)
- [ ] Create a puzzle where the player must combine two inventory items to make a new one
- [ ] Add a decoy item that looks useful but isn't (teaches the player to think critically)
- [ ] Island of Echoes should require creative item use — not just "have crown, win"
- [ ] Consider a puzzle where using the wrong item doesn't fail but changes the outcome

## 3. Carvello's Story Intersects the Ending
- [x] Carvello introduced in whale belly (done)
- [ ] If Carvello comes to the Island of Echoes, he recognizes carvings in a temple — his son was here
- [ ] Carvello's puppet-carving skill becomes useful (a wooden key? a decoy?)
- [ ] Optional: Carvello's son left a message on the island, giving Carvello closure
- [ ] Carvello's farewell should echo Puff's theme — friends who stay vs. friends who leave

## 4. Environmental Hazards and Urgency
- [x] Add a "Nightmare Spread" mechanic — passages get darker descriptions over time (3 tiers at 30/60/90 turns)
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
- [x] Cave — deeper drawings showing Puff alone long before the boy ever came (unlocked after befriending Puff)
- [x] Whale Belly — Carvello's carvings cover the walls with tiny stories; "Not all who are lost are unhappy"
- [x] Mountain Road — ancient trail markers with riddles or proverbs

## 6. Scoring / Achievement System
- [ ] Add a "Deeds of Courage" list accessible from the StoryMenu
- [ ] Track achievements: "Friend of Dragons" (befriended Puff), "Puzzle Master" (first-try solves), "Explorer" (visited all optional areas), "Storyteller" (found all lore fragments)
- [ ] Display a score at the end based on deeds collected
- [ ] Add a $achievements array in StoryInit
- [ ] Create a <<addDeed>> macro that logs achievements with timestamps
- [ ] End screen shows which deeds were earned and which were missed (encourages replay)

## 7. Red Herrings and Optional Content
- [x] Add 2-3 items that seem important but have no critical use (Shiny Pebble in Orange Lollipop Forest)
- [x] A mysterious locked door in the temple that can never be opened (Sealed Temple Door)
- [x] An NPC on Topsy Turvy Island who gives cryptic nonsense advice (Flip-Flop the crab with a top hat)
- [x] A "secret" passage in the cave that loops back to the entrance (Crystal Tunnel with rainbows)
- [x] Optional flavor content: mysterious bottle on SeaShore with a sailor's note
- [x] Optional side area: tiny island visible from SeaShore — a rowboat trip to find a note that says "there is nothing here" (but the view is lovely)

## 8. Meaningful NPC Interactions
- [x] Village Shaman — speaks in rhymes, quirky personality with humor
- [x] Village Elders — Elder Mako (decisive) and Elder Tavi (anxious) disagree about everything
- [x] Village Chief — added warmth and humor to his celebration speech (breaks from "official voice")
- [x] Carvello — three dialogue options in whale belly (ask about his son Marco, the whale, his carvings)
- [x] Add a new NPC on the Island of Echoes — the Echo Spirit (memory guardian who foreshadows the endgame)
- [x] Pirates — taunting dialogue with a comedic captain when no dragon present
- [x] Flip-Flop the crab — comedic NPC on Topsy Turvy Shore with nonsense wisdom

## 9. Castle and Endgame
- [ ] Build out the Castle passage — this should be the final area
- [ ] Nightmares have taken the castle while the player was away
- [ ] Multi-room castle interior with puzzles using knowledge gained throughout the game
- [ ] Puff's sacrifice moment — he uses his fire to break the Nightmare seal on the gates, draining his magic
- [ ] A farewell scene with Puff — he must return to the cave to sleep and recover
- [ ] The player promises to come back (mirrors the cave drawings — but this time the friend keeps the promise)
- [ ] Final throne room scene — player places the crown, Dreamland is restored
- [ ] Epilogue varies based on deeds/choices made throughout the game
- [ ] Post-credits: a drawing on the cave wall showing a new picture — the player and Puff, together

---

## Priority Order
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
- Upside Down House
- Upside Down forest
- Find something to make it right side up
- Lock Sailboat? so you can not leave without sword?
- Fix the red temple, before you have cog
- Check puzzle, cogs did not lock
- more exploring
- passages are too long. text-to-speech
