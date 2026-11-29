# Expansion Plan: Adventures in Dreamland - Lost Crown

Status: approved. M0 Foundation built, awaiting review (see `.agents/tasks/expansion/m0-results.md`). M1 Completable game built (v0.9), awaiting review (see `.agents/tasks/expansion/m1-results.md`). M2 Candy Kingdom built, awaiting review (see `.agents/tasks/expansion/m2-results.md`). M3 Upside-Down Island built, awaiting review (see `.agents/tasks/expansion/m3-results.md`). M4 Wide Sea built, awaiting review (see `.agents/tasks/expansion/m4-results.md`). M5 Starfall and the Observatory built, awaiting review (see `.agents/tasks/expansion/m5-results.md`). M6 Everwinter built. M7 Tick-Tock Town built, awaiting review (see `.agents/tasks/expansion/m7-results.md`). M8 Storybook Wood built, awaiting review (see `.agents/tasks/expansion/m8-results.md`). M9 Emberhollow built, awaiting review (see `.agents/tasks/expansion/m9-results.md`). M10 Act IX built, awaiting review (see `.agents/tasks/expansion/m10-results.md`). M11 Act X, the Castle finale, built, awaiting review (see `.agents/tasks/expansion/m11-results.md`). M12 Polish and release built (see `.agents/tasks/expansion/m12-results.md`). All milestones M0 to M12 are done.

## 1. Where the game stands

- 88 passages, about 16,000 words. A first play takes roughly 1 to 1.5 hours.
- Reading level: Flesch-Kincaid grade 5.4 overall, average sentence 12 words. Most passages are 4th to 6th grade. The highest are Orange Forest, Pink Forest, SeaShore North, Mountain Road and Hidden Jungle Temple (grade 8 to 9). These need trimming.
- Existing world: Lollipop Forest, Cave and Sorrel, river, seashore, sailboat, Topsy Turvy Island (shore, jungle, temple, village, mountain), Open Sea, Tidon's belly, Island of Echoes (stub).
- Existing puzzles are mostly one-answer text puzzles (math gate, cog machine, dials, riddles, barnacles, stones, plankton colors). There is little for a 7th grader to chew on, and no way to ask for help.
- Missing: the ending (`Castle` is empty), the crown recovery, and an on-screen record of what the player has learned.

## 2. Goals

1. **Length:** 9 to 11 hours of play, split across many sittings (a long summer, or a school-year series). Target about 105,000 words (roughly six times today). The game is built as ten acts, so players always have a clear next chapter and a safe place to stop.
2. **Readability for 4th grade:** short sentences, one idea each, passages about 150 words or fewer, and Read Aloud on every passage. Narrative text should stay at grade 4 to 5. Dialogue can be a little richer.
3. **Fun for 7th grade:** optional "Master Challenges" on top of the core puzzles. They are never required to finish the game, but they unlock the best ending, bonus scenes and Dream Stars.
4. **Gentle tone:** no death, no gore, no real menace. Villains are lonely or lost, and they are won over, not destroyed.

## 3. Themes

| Theme | Where it lives |
|---|---|
| **Promises and friends who stay** (Sorrel, Carvello) | Sorrel's arc, the Castle farewell, the cave drawing at the end |
| **Lost is not the same as unhappy** (Carvello's carving) | Whale belly, Island of Echoes, the villain's redemption |
| **Echoes: what you send out comes back** | Island of Echoes, the final scene with the villain |
| **Brave means trying while scared** | Nightmares, the mountain, the Castle |
| **Kindness is a skill** | Trading, helping NPCs, the deeds system |

### The villain, proposed
The Nightmares are made of **forgotten dreams**: dreams nobody finished or remembered. Their leader, **Grimble, Keeper of Forgotten Dreams**, is small, lonely and grumpy. He took over the Castle because no one ever visited him. The finale is solved by giving him a dream and an echo of kindness, not by fighting. This mirrors Sorrel's loneliness. (Open decision A.)

## 4. Story structure (ten acts)

The spine is a **Lantern Quest**. Grimble's fog has put out the four **Dream Lanterns** that keep the Castle's protective magic alive. Starfall's Star Keeper re-lights the crown (Act IV) and shows the player the Dreamway Observatory, a hub with four doors. Acts V to VIII are four realms the player can visit **in any order**. Act IX is the capstone. Act X is the finale.

| Act | Setting | Status |
|---|---|---|
| I. The Lost Crown | Lollipop Forest, Cave, Sorrel, seashore, boat; plus the Candy Kingdom | Exists, then expand |
| II. The Upside-Down Island | Topsy Turvy Island | Exists, then expand |
| III. The Wide Sea and the Whale | Open Sea, Tidon, Island of Echoes, the crown | Sea expand; Island per existing spec |
| IV. Starfall Archipelago | Sky islands, Star Keeper, the Dreamway Observatory hub | New |
| **V. Everwinter** | A frozen northern realm of ice and aurora | **New** |
| **VI. Tick-Tock Town** | A clockwork city of brass and gears | **New** |
| **VII. The Storybook Wood** | A forest where fairy tales have lost their endings | **New** |
| **VIII. Emberhollow** | The dragon isles, Sorrel's birthplace | **New** |
| **IX. The Hollow of Forgotten Dreams** | A dreamscape, Grimble's home | **New** |
| X. Home | The Enchanted Castle, Grimble, Sorrel's farewell, epilogues | New (was Act V) |

**Why this shape.**
- Acts I to III are a straight line. Players build skills and meet the cast.
- Acts V to VIII are a **choice of order**. A 4th grader who is stuck in one realm can switch to another and come back. This is the best defense against a long game feeling like a wall.
- Each realm gives a Dream Lantern and shows the Nightmare fog pulling back. Four lantern icons on screen show progress at a glance.
- Act IX asks the player to use what they learned in all earlier acts, and Act X pays everything off.

**Pacing fix needed.** `Navigation` adds 1 to `$turnCount` on every passage, and Nightmare spread is set at turns 30, 60 and 90. In a game this long, the player reaches tier 3 in about 10 minutes. Drive spread by `$act` and by lanterns lit instead of turns.

**Stand-in endings.** Until Act X exists, the game ships with a short ending, so each release is completable. Each stand-in is replaced when the real finale is built.

## 5. New systems (build first)

These are small, reusable, and make everything after them cheaper.

1. **Answer-box widget.** One `<<answerbox>>` widget with a submit button, forgiving matching (capitals, spaces, "the", plural), attempt counter, and a three-step hint. All text puzzles use it, so each new puzzle is about five lines. It replaces the copy-pasted code in the belly puzzles and the Riddle.
2. **Hints.** Three tiers: nudge, clue, answer. Sorrel or the Echo Spirit gives them, depending on where you are. Hints never lose items or points the player cares about.
3. **Dreamer's Journal.** Opens from the story menu. It lists current goals, clues found (codes, riddle answers, map notes) and the "where was I?" reminder. With a longer game, this matters most for 4th graders.
4. **Map.** A simple clickable map that shows visited places. Fast travel is the Magic Whistle and the boat, not a free teleport.
5. **Two play styles, chosen anywhere in the menu:**
   - *Cozy:* fewer steps, hints appear sooner, smaller numbers.
   - *Brave:* default numbers and step counts.
   Puzzles read `$mode` to choose their size. This is the main lever for 4th vs 7th grade.
6. **Dream Stars and Deeds** (todo #6 and #1). Stars come from kind choices, first-try solves and Master Challenges. They feed the ending, the Hall of Deeds screen and replay.
7. **Item combining and decoys** (todo #2). Add a combine screen. Items can have two uses. Some items are decoys that teach critical thinking.
8. **Saving.** The Title Screen hides the UI bar. Make sure players can save and load from the menu at any time in a game this long.

## 6. Puzzle ladder (core vs Master)

The same scene supports both. The core solution is always enough to move on.

| Puzzle type | Core (grade 4) | Master Challenge (grade 7) |
|---|---|---|
| Math | Add two numbers (Village Gate) | Multi-step word problem, fractions, or a balance scale |
| Logic | Match a clue to one suspect | A clue grid with 4 suspects and 4 clues |
| Patterns | Repeat a color sequence (barnacles) | Predict the next item in a growing pattern |
| Codes | Shift-by-one letter cipher with the key given | Shift cipher with no key, solved from a hint |
| Words | Riddles with a picture hint | Anagrams, word ladders, or riddles with no hints |
| Maps and directions | Follow N/S/E/W steps | Chart with grid coordinates (A3, C5) |
| Light and mirrors | Turn one mirror to hit a target | Two or three mirrors in order |
| Music | Repeat a 3-note tune | Complete a melody, or play it backwards |
| Machines | One cog (existing temple) | A chain of gears with wheel-turn counting |
| Measuring | Fill a jar to a line | Measure 4 cups with a 3-cup and a 5-cup jar |
| Memory | Remember 3 things the NPC said | Use clues collected across several areas |
| Sliding and paths | Slide a block one square at a time to a goal | Plan a multi-turn ice slide with obstacles |
| Sequencing | Put 3 story events in order | Find the contradiction in a retelling |
| Simple programming | Give a robot 4 arrow steps | Use a loop or repeat block to save steps |
| Binary and codes | Light panels on and off to match a picture | Read a binary lamp row as a number |
| Science | Heat melts ice, cold freezes water | Control temperature so ice melts without flooding |
| Memory callbacks | Recall one friend's help | Match each friend to the gift or clue they gave |

## 7. New substories (the big content list)

Names are original. Homage sources are named for inspiration only.

### Act I: Candy Kingdom (mainland)
- **Sugarplum Market** on Candy Cane Lane. A hub with a shopkeeper, **Madam Marzipan**, a trading system (items for items), and the first Journal tutorial. *Homage: Candyland.*
- **The Gingerbread Hamlet Mystery.** Someone is taking the village's cookies. Follow the crumb trail, interview three villagers, find the culprit (a hungry, shy giant squirrel). *Homage: Hansel and Gretel.* Master: a clue grid.
- **Licorice Bridge.** A bridge troll wants three tolls, each one a riddle or a math problem. Befriending him later gives a shortcut. *Homage: Three Billy Goats Gruff.*
- **Marshmallow Meadow.** A bouncy cloud field with timing puzzles and a hidden hot-air-balloon repair quest.
- **Cave expansion.** Crystal Tunnel lore about Sorrel's old friend, and a tune puzzle that wakes a singing crystal.

### Act II: Topsy Turvy expansion
- **Upside-Down Orchard.** Gravity-flip puzzles: fruit falls up. Use it to reach the Gumdrop Tree.
- **The Backwards Library.** Books are written in mirror text. The librarian bat can only be understood by reading backwards. Master: a cipher shelf. *Homage: Rumpelstiltskin's name guessing.*
- **The Clock Tower of Tuesday.** A tower that runs on the wrong day of the week. Fix it by putting events in order. *Homage: Cinderella's midnight.*
- **The Weathervane Festival.** A village event with mini-games that earn the Chief's trust, then more of his story.
- **Right-side-up house and forest** (from your old notes). The player makes one part of the island "right side up", which opens a path.

### Act III: Sea and the Whale
- **Sea Charts.** Navigate by grid coordinates. A fog bank removes the compass, and the player uses stars and landmarks. Master: plot a course through hazards.
- **Lighthouse Isle.** A keeper who has lost his lamp oil. Solve a mirror puzzle to relight the lamp. This gives the ship a spyglass.
- **Choir Reef.** A school of singing sea creatures needs a missing voice. A music puzzle. *Homage: the Little Mermaid, in spirit.*
- **Pirate Cove.** Expand the comic pirates into a short saga: a map, a treasure, a rescue, and a twist where the pirates become friends.
- **Tidon's riddles.** Keep the three riddles but make them draw on what the player has seen, so the answers feel earned.

### Act III: Island of Echoes (follow the existing spec)
Whispering Garden, Mirrorwood, Forgotten Tower, Lost Cove, Thorn Thicket, Shimmer Path, Crown Vault, Echo Gate. See `.kiro/specs/island-of-echoes/requirements.md`. The spec already has the homages (Alice, Peter Pan, Sleeping Beauty, Oz, King's Quest III style), so this plan does not rewrite it. One change: the Echo Gate leads to Starfall as a real act, not a stub.

### Act IV: Starfall Archipelago
- **Arrival by shoe-boat.** A small boat shaped like a shoe sails the sky, a nod to *Wynken, Blynken, and Nod* (public domain).
- **Four sky islands,** each with one star-lighting puzzle: Moon Island (phases and the Moonpetal), Cloud Island (wind and weights), Lullaby Island (music), Comet Island (timing).
- **Star Keeper,** an old lamplighter who re-lights the crown once all four stars are lit, and explains that the Castle's magic also needs the four Dream Lanterns.
- **The Dreamway Observatory.** After the stars are lit, the Star Keeper shows the player the four Dream Lanterns, all dark, and four doors (Acts V to VIII). This is the hub for the Lantern Quest.
- **Sorrel's flight.** Sorrel carries the player between realms and, at the end, home. This sets up his last scene.

### Realm template (Acts V to IX)

Every realm is built the same way, so each one costs about the same.

| Part | Passages | What it holds |
|---|---|---|
| Arrival and hub | 2 | Landing scene, a small map, the realm's tone |
| Three substories | 12 to 15 | Each with a core puzzle, a small cast and a mood |
| Master Challenge | 2 to 3 | The 7th grade puzzle that earns Stars |
| Lantern scene | 3 | Combines the substories into one finish |
| Friend scene | 1 to 2 | A character moment for Sorrel, Carvello or a new friend |
| Departure | 1 | Fog pulls back, a lantern lights, a new Journal page |

About 25 passages and 7,000 to 9,000 words per realm. Each realm's lantern has a different feel and a different way to light it, but none requires fighting.

### Act V: Everwinter
**Mood:** quiet, shining, a little lonely. Aurora lights, snow that squeaks, warm lamps in small windows.
**Theme:** a cold heart can warm. **Homage:** *The Snow Queen* (public domain), in spirit only.
**Cast (original):** Warden Hoarfrost, the formal ice ruler who has forgotten how to laugh. Mitten, a talkative snow fox. The Snowglobe Shopkeeper, who keeps tiny worlds under glass.
**Substories:**
- **The Snowglobe Shop.** Each globe holds a tiny scene with one clue. Match the globes to places the player has been.
- **The Frozen Lake.** Slide-block ice puzzles: reach the exit one square at a time. Master: plan a path with obstacles.
- **Aurora Code.** The northern lights flash in colors that spell a message (a simple color-to-letter key).
**Lantern:** Sorrel's fire is needed to light the Winter Lantern, but too much heat floods the village. The player learns to measure and control it. Warden Hoarfrost laughs for the first time. **Sorrel's role:** his fire is used here carefully, which sets up Emberhollow and the Castle.

### Act VI: Tick-Tock Town
**Mood:** bright brass, gentle ticking, chimes on the hour.
**Theme:** things made with love last. **Homage:** Pinocchio and wind-up toys, in spirit only.
**Cast (original):** Mayor Tuppence Gearwhistle. Cogsby, a small clockwork helper who can be taught commands. **Marco**, Carvello's son, now the town's clockmaker. He kept a wooden toy his father carved.
**Substories:**
- **Teach Cogsby.** Give a robot arrow steps to carry parts across the town. Master: use repeat steps to save moves.
- **The Gear Gallery.** Connect gears so the clock tower turns (the gear train puzzle from the temple, scaled up).
- **Lamp Street.** Lamps on a row of poles show a number in binary. Master: read the lamps as a number to open a door.
**Lantern:** the Brass Lantern needs a clock to keep time so the flame stays lit. **Friend scene:** the reunion with Marco. This pays off Carvello's story and `todo.md` item #3. If Carvello came along, he is there; if not, the player carries a letter.

### Act VII: The Storybook Wood
**Mood:** warm, bookish, a little silly. Trees shaped like open books, paths that follow the plot.
**Theme:** stories need endings, and you can help write them. **Homages:** old folk tales and nursery stories (three builders, a hooded girl, a giant beanstalk, a clock at midnight). Characters are original archetypes, not named copies.
**Cast (original):** Bartholomew Bookworm, the narrator, who has lost his place. The Three Builders. The Hooded Girl. The Beanstalk Gardener.
**Substories:**
- **The Three Builders.** Their story loops forever. Put the events in order to break the loop.
- **The Stuck Beanstalk.** The plant grows past the clouds. Use cause and effect to choose how to stop it.
- **The Wrong Retelling.** A gossip tells a tale with mistakes. Master: spot the contradictions.
**Lantern:** the Storyteller's Lantern is lit when the player finishes a story and writes a short ending from a list of choices (none are wrong, each changes a small epilogue). A 7th grader can write a free-form ending that the game saves in the Journal.

### Act VIII: Emberhollow
**Mood:** warm stone, glowing rivers, steam, big skies. Sorrel's birthplace.
**Theme:** home is where friends are. **Homage:** friendly dragons of classic songs and stories, in spirit only.
**Cast (original):** Elder Cinderwing, an old dragon who is kind and very sleepy. Sorrel's cousins, who tease him. A young hatchling, Pip, who follows the player.
**Substories:**
- **The Four Trials: Fire, Wing, Scale, Heart.** Fire: arrange tinder so a flame catches. Wing: plan a flight path using the wind arrows. Scale: match a scale pattern to open a lock. Heart: a kindness choice, with no wrong door.
- **The Egg Shelf.** Warm the eggs to the right level. The player must read a temperature gauge. Master: use ranges and averages.
- **Sorrel's Story.** Sorrel tells how he met the boy who grew up. The player decides how to answer, which affects Sorrel's farewell.
**Lantern:** the Dragonfire Lantern is lit by Sorrel himself. He is offered a place to stay with his family, but chooses to continue with the player. **Foreshadow:** dragons sleep for a long time when they have spent their fire. This sets up the sacrifice and the farewell in Act X.

### Act IX: The Hollow of Forgotten Dreams
**Mood:** a soft, strange dreamscape: staircases to nowhere, half-built houses that float, a library of unfinished dreams. Never scary.
**Theme:** nothing is truly forgotten if someone remembers it. **Homage:** Alice's dream logic, in spirit only.
**Cast (original):** Gentle Nightmares who turn out to be shy. Grimble's helper, **Wisp**, who talks about Grimble with love. Grimble himself appears at the very end.
**Substories:**
- **The Library of Unfinished Dreams.** Finish three small dreams with items the player carries. Each choice shows who the player has been.
- **The Memory Maze.** Rooms are built from earlier acts, with doors opened by remembering who gave you what. Master: match every friend to their gift.
- **The Staircase to Nowhere.** A staircase puzzle where rooms rearrange (a mirror and direction puzzle).
**Dream Seeds:** the player gathers Dream Seeds from kindness choices made across the game. They are the final gift to Grimble in Act X.
**Friend scene:** Sorrel and Wisp share a quiet moment about being lonely.

### Act X: The Enchanted Castle
- **Castle grounds and gate.** The gate opens with the lit crown.
- **Interior (4 to 6 rooms),** each using knowledge from earlier acts: the Great Hall, Library of Dreams, Kitchens, Clock Gallery, Throne Room.
- **Friends return.** Carvello, Marco, Flip-Flop, the Chief, the Shaman, Madam Marzipan, the troll, Warden Hoarfrost, Mayor Gearwhistle, Bartholomew and Elder Cinderwing each help once, based on how the player treated them. Each lit lantern also sends a small light into the Castle.
- **Grimble.** The final scene is a conversation and a gift of a dream, not a fight. The player gives the Dream Seeds from Act IX. Master Challenge: use clues from every act to make the right dream.
- **Sorrel's sacrifice and farewell.** Sorrel uses his fire to break the Nightmare seal on the gate and has to go back to the cave to sleep. The player promises to visit, and keeps the promise.
- **Epilogues** vary by Dream Stars, Deeds and choices (Carvello helped, Sorrel befriended, bridge troll befriended, etc.).
- **Post-credits:** the cave drawing now shows the player and Sorrel together.

## 8. Timeline

Assumes about 6 to 8 hours a week of building with AI help. Faster if we run substories in parallel with workflows. Word counts are targets for new text.

| Milestone | Weeks | What ships | New words | Playable result |
|---|---|---|---|---|
| **M0. Foundation (built, in review)** | 1-3 | Answer-box widget, hints, Journal, map, Cozy/Brave mode, Dream Stars, save access, act-based Nightmare spread, readability pass on the 10 hardest passages | 2,000 | Existing game, better, with no new world |
| **M1. Completable game (v0.9, built, in review)** | 4-9 | Island of Echoes per spec, crown recovery, stand-in Castle ending | 9,000 | **A full start-to-finish game, about 2 hours** |
| **M2. Candy Kingdom (built, in review)** | 10-13 | Sugarplum Market, Gingerbread Mystery, Licorice Bridge, Marshmallow Meadow, cave expansion | 8,000 | About 3 hours |
| **M3. Upside-Down Island (built, in review)** | 14-17 | Orchard, Backwards Library, Clock Tower, Festival, right-side-up path | 7,000 | About 4 hours |
| **M4. Wide Sea (built, in review)** | 18-21 | Sea Charts, Lighthouse, Choir Reef, Pirate saga, ship upgrades | 6,000 | About 4.5 hours |
| **M5. Starfall (Act IV) and the Observatory hub (built, in review)** | 22-27 | Four sky islands, Star Keeper, the four-door Observatory, lantern icons on screen | 9,000 | About 5.5 hours. **Candidate v1.0** |
| **M6. Act V: Everwinter (built, in review)** | 28-32 | Realm per template, Winter Lantern | 8,000 | About 6.5 hours |
| **M7. Act VI: Tick-Tock Town (built)** | 33-37 | Realm per template, Marco's reunion, Brass Lantern | 8,500 | About 7.5 hours |
| **M8. Act VII: The Storybook Wood (built)** | 38-42 | Realm per template, Storyteller's Lantern | 8,000 | About 8.5 hours |
| **M9. Act VIII: Emberhollow (built)** | 43-47 | Realm per template, Sorrel's story, Dragonfire Lantern | 8,500 | About 9.5 hours |
| **M10. Act IX: The Hollow of Forgotten Dreams (built, in review)** | 48-52 | Library, Memory Maze, Staircase, Dream Seeds | 8,000 | About 10 hours |
| **M11. Act X: The Castle (built, in review)** | 53-58 | Castle rooms, friends return, Grimble, Sorrel farewell, epilogues, post-credits; replaces the stand-in ending | 10,000 | About 10.5 hours. **Complete story** |
| **M12. Polish and release (v2.0) (built)** | 59-62 | Full playtest, balance, audio, accessibility, bug bash, cleanup | 2,000 | **Release** |

About 62 weeks (14 to 15 months) in total, and about 94,000 new words. This brings the story to roughly 110,000 words.

**Release train (so there is always something to play):**
- **v0.9** at M1: a complete short game.
- **v1.0** at M5: a complete 5 to 6 hour game, ending in a stand-in finale.
- **v1.1 to v1.4** at M6 to M9: one realm per release. Each release can be played in any order from the Observatory.
- **v2.0** at M12: the full ten-act story with the real finale.

**Rules that keep the plan safe:**
- After every milestone the game is completable, with all links valid (`validate_story`, `find_broken_links`, `analyze_story`).
- Each milestone gets a playtest with one 4th grader and one 7th grader. Watch where they get stuck and where they get bored. Adjust Cozy/Brave numbers from what you see.
- Acts V to VIII can be built in any order, and can be built in parallel if we use workflows. They share the same template and the same systems from M0.
- Cut line: if the schedule slips, drop Act VII or Act VIII and require three lanterns instead of four, or ship v1.0 and keep adding realms as updates.
- File size: the story is already 800 KB. At 110,000 words it will pass 1 MB. Split the story into one `.twee` file per act under `src/` so the Twine tools stay fast and edits stay small.

## 9. Decisions (confirmed)

- **Villain:** Grimble, the lonely Keeper of Forgotten Dreams. Won over, never destroyed.
- **Starfall (Act IV):** required.
- **Realms:** Acts V to VIII (Everwinter, Tick-Tock Town, Storybook Wood, Emberhollow) can be played in any order from the Dreamway Observatory. All other acts are sequential.
- **Lanterns:** all four are required for the Castle.
- **Length:** about 10 hours and 110,000 words is right.
- **Realm choices:** confirmed.
- **Marco:** Carvello's son is found in Tick-Tock Town.
- **Whale video:** the Google Drive embed in `Dialog - Whale Approaches` stays.
- **Copyright:** see the Copyright and originality section in `AGENTS.md`. It applies to every new passage.
- **Open:** playtesters. Kid playtests are done by the project owner after each milestone. Automated checks run in between.
