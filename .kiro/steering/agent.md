# Adventures in Dreamland - Lost Crown

## Project Overview

This is a Twine 2.x interactive fiction game using the SugarCube 2.37.3 story format. The game follows a Princess/Prince who has lost their Royal Crown and must recover it to return home to the Enchanted Castle of Dreamland.

## Target Audience

Children ages 8-14. Content should be age-appropriate, whimsical, and avoid anything scary or violent. Puzzles should be challenging but solvable for this age group.

## Creative Direction

The story should incorporate homages and references to classic children's stories, songs, and fairy tales (e.g., the dragon character is inspired by "Puff the Magic Dragon," the candy-themed locations evoke Candyland). These should be loving tributes that capture the spirit and nostalgia of the originals without directly copying protected content.

Guidelines:
- Create original characters inspired by archetypes (friendly dragons, magical creatures, wise elders)
- Reference themes and feelings from classics, not specific copyrighted text or lyrics
- Use generic fairy tale elements (enchanted castles, magical forests, talking animals)
- Avoid using trademarked names, direct quotes, or distinctive copyrighted elements
- When in doubt, make it more original rather than risk infringement

## Story File

The main game file is `src/Adventures in Dreamland - Lost Crown.twee`.

## Game Structure

### Story Format
- **Format**: SugarCube 2.37.3
- **IFID**: 5A379F19-E135-44CA-AFE5-D05F1CDA2534
- **Start Passage**: "Title Screen"

### Key Locations
- **Lollipop Forest**: Starting area with colored sections (Yellow, Orange, Pink, Purple)
- **Cave System**: Contains the dragon Puff and the Sword of Dreams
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
- **Puff the Dragon**: Friendly dragon in the cave, the player's primary companion. Lost his previous friend (a boy who grew up and stopped visiting). The player becomes his new friend. Helps with pirates, separated at the Magical Barrier (Topsy Turvy magic hurts dragons), reunites when player returns, separated again when Tidon swallows the ship (Puff flies free), reunites on the Island of Echoes after searching the entire ocean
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
- `$puffSleeping` - Dragon sleep state (1=sleeping, 0=awake)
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
- `$puffFriendship` - Player has befriended Puff (gave Strings and Sealing Wax)
- `$puffBoatTalk1` - Puff has shared his first boat memory
- `$puffBarrierGoodbye` - Puff said goodbye at the Magical Barrier
- `$puffGuardingBoat` - Puff is waiting at the barrier guarding the boat
- `$puffReunion` - Puff reunited with player after Topsy Turvy
- `$puffSearching` - Puff is searching for the player after whale separation
- `$puffIslandReunion` - Puff found the player on the Island of Echoes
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
- Castle (empty)
- Island of Echoes (stub - needs full implementation for crown recovery)
