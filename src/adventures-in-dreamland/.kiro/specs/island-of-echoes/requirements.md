# Requirements Document

## Introduction

The Island of Echoes is the climactic adventure zone of "Adventures in Dreamland - Lost Crown." The player arrives on the island's shore after being sneezed out of the Great Whale Tidon, reunites with Sorrel the Dragon, and meets the Echo Spirit. The island is a multi-area magical location where the player must explore, solve puzzles, collect new inventory items, and ultimately recover the Royal Crown through meaningful challenge. Upon recovering the crown, a magical gateway opens to the next realm — the island is a major story milestone, not the ending.

The island draws creative inspiration from:
- **King's Quest III** (Manannan's tower, magical transformation, a witch's spell components, a mirror of truth)
- **Alice in Wonderland** (a talking creature giving cryptic directions, a garden of impossible flowers, a riddle-based door)
- **Peter Pan** (a place where lost things go, a character who refuses to grow up, a ticking/chiming element)
- **Sleeping Beauty** (an enchanted sleep, a thorned barrier, a figure waiting to be awakened)
- **The Wizard of Oz** (a path of colored stones, a gatekeeper, "there's no place like home" emotional resonance)

---

## Glossary

- **Island_of_Echoes**: The magical island where the Royal Crown is hidden; every sound made here returns as a soft echo
- **Echo_Spirit**: The shimmering guardian of the island, made of light and memory; already introduced in the stub
- **Sorrel**: The player's dragon companion who reunites with the player on the island's shore
- **Carvello**: The old shipwright (inspired by Geppetto) who stays on the island after the whale escape
- **Crown_Vault**: The sealed chamber at the island's heart where the Royal Crown rests
- **Mirrorwood**: A grove of silver-barked trees whose leaves reflect memories; inspired by King's Quest III's mirror of truth
- **Whispering_Garden**: A garden of impossible, oversized flowers with talking inhabitants; inspired by Alice in Wonderland
- **Thorn_Thicket**: A wall of enchanted thorns blocking the path to the Crown Vault; inspired by Sleeping Beauty
- **Forgotten_Tower**: A crumbling stone tower on the island's eastern cliff; inspired by King's Quest III's Manannan tower
- **Shimmer_Path**: A path of colored stepping stones leading to the Crown Vault; inspired by The Wizard of Oz's yellow brick road
- **Lost_Cove**: A hidden cove on the island's western shore where lost things wash ashore; inspired by Peter Pan's "lost things"
- **Echo_Gate**: The magical portal that opens after the crown is recovered, leading to the next realm
- **Moonpetal_Flower**: A glowing flower found in the Whispering Garden; a key puzzle ingredient
- **Silver_Mirror**: An artifact found in the Forgotten Tower that reveals hidden truths; inspired by King's Quest III
- **Tidal_Bell**: A bell found in Lost Cove whose chime can wake enchanted sleepers; inspired by Peter Pan's ticking clock motif
- **Shimmer_Stone**: A colored stone found on the island used to unlock the Shimmer Path puzzle
- **Echo_Key**: An item crafted or earned through puzzle completion that opens the Crown Vault
- **Sleeping_Guardian**: An enchanted figure blocking the Crown Vault entrance, under a sleeping spell; inspired by Sleeping Beauty
- **Player**: The Princess or Prince of Dreamland ($name, $charType)
- **Royal_Crown**: The player's lost crown, the primary quest objective, resting inside the Crown Vault

---

## Requirements

### Requirement 1: Island Shore — Arrival and Reunion

**User Story:** As a player, I want to arrive on the Island of Echoes and reunite with Sorrel, so that I feel the emotional payoff of the journey and understand where I am.

#### Acceptance Criteria

1. WHEN the player arrives at the Island of Echoes passage for the first time, THE Island_of_Echoes SHALL display the existing Sorrel reunion scene (controlled by `$sorrelIslandReunion`) before any new content
2. WHEN the player arrives for the first time, THE Island_of_Echoes SHALL display the existing Echo Spirit introduction scene (controlled by `$metEchoSpirit`) after the Sorrel reunion
3. AFTER both reunion scenes have played, THE Island_of_Echoes SHALL present the player with navigation options to explore at least three distinct island areas
4. THE Island_of_Echoes shore passage SHALL show Carvello settled on the beach with his carving tools, available to talk to
5. WHEN the player talks to Carvello on the island, THE Carvello_Dialog SHALL provide a hint about the island's layout and the crown's location without solving any puzzle directly
6. THE Island_of_Echoes shore passage SHALL serve as the central hub, with paths leading north (inland toward the Whispering Garden), east (toward the Forgotten Tower), and west (toward Lost Cove)

---

### Requirement 2: Whispering Garden — Alice in Wonderland Homage

**User Story:** As a player, I want to explore a magical garden full of talking flowers and a riddle-based gate, so that I experience a whimsical puzzle area inspired by Alice in Wonderland.

#### Acceptance Criteria

1. THE Whispering_Garden passage SHALL describe oversized, impossible flowers in vivid colors that speak to the player in short, cryptic sentences
2. WHEN the player enters the Whispering Garden for the first time, THE Whispering_Garden SHALL introduce a talking caterpillar-like creature (the Riddle Keeper) sitting on a large mushroom who guards the path deeper into the garden
3. THE Riddle_Keeper SHALL present the player with a riddle whose answer is "echo" — consistent with the island's theme and the existing riddle list in the game
4. WHEN the player answers the riddle correctly, THE Whispering_Garden SHALL allow passage north toward the Mirrorwood
5. IF the player answers the riddle incorrectly, THEN THE Riddle_Keeper SHALL offer a gentle hint on the second wrong attempt and allow unlimited retries
6. THE Whispering_Garden SHALL contain the Moonpetal_Flower, which the player can pick up as an inventory item
7. WHEN the player picks up the Moonpetal_Flower, THE Inventory_System SHALL add it with an appropriate Font Awesome icon display name

---

### Requirement 3: Mirrorwood — King's Quest III Homage

**User Story:** As a player, I want to explore a grove of silver-barked trees with a magical mirror, so that I experience a puzzle inspired by King's Quest III's mirror of truth mechanic.

#### Acceptance Criteria

1. THE Mirrorwood passage SHALL describe silver-barked trees whose leaves shimmer like mirrors, reflecting distorted or reversed images of the player
2. THE Mirrorwood SHALL contain the Silver_Mirror as a discoverable inventory item, found at the base of the oldest tree
3. WHEN the player picks up the Silver_Mirror, THE Inventory_System SHALL add it with an appropriate Font Awesome icon display name
4. THE Silver_Mirror SHALL be required to reveal the hidden entrance to the Crown Vault when used at the Thorn Thicket
5. WHEN the player uses the Silver_Mirror in the Mirrorwood before finding the Thorn Thicket, THE Mirror_Dialog SHALL show the player a reflection of themselves wearing the crown — a vision of what they are fighting for
6. THE Mirrorwood SHALL provide a path south back to the Whispering Garden and a path north toward the Thorn Thicket

---

### Requirement 4: Forgotten Tower — King's Quest III Homage

**User Story:** As a player, I want to explore a crumbling tower on the eastern cliff, so that I encounter a King's Quest III-inspired puzzle involving spell components and a transformation challenge.

#### Acceptance Criteria

1. THE Forgotten_Tower passage SHALL describe a crumbling stone tower on the eastern cliff, its door sealed by a magical combination lock with symbols
2. THE Forgotten_Tower exterior SHALL contain a clue carved into the stone — a sequence of three symbols — that the player must match on the door's lock to enter
3. WHEN the player correctly enters the symbol sequence, THE Forgotten_Tower_Interior SHALL become accessible
4. THE Forgotten_Tower_Interior SHALL contain a dusty spell book on a lectern, open to a page describing a "Transformation Reversal" — a nod to Manannan's magic in King's Quest III
5. THE Forgotten_Tower_Interior SHALL contain the Shimmer_Stone as a discoverable inventory item
6. WHEN the player picks up the Shimmer_Stone, THE Inventory_System SHALL add it with an appropriate Font Awesome icon display name
7. THE Forgotten_Tower_Interior SHALL provide flavor text referencing a long-gone sorcerer who once used the tower to watch over the island, connecting thematically to Manannan's role as a watcher
8. IF the player attempts to enter the tower without solving the symbol lock, THEN THE Forgotten_Tower SHALL display a message that the door will not open

---

### Requirement 5: Lost Cove — Peter Pan Homage

**User Story:** As a player, I want to explore a hidden cove where lost things wash ashore, so that I find a key item and experience a Peter Pan-inspired moment about things that are lost and found.

#### Acceptance Criteria

1. THE Lost_Cove passage SHALL describe a sheltered cove where the tide has deposited a collection of lost objects from across the world — toys, hats, maps, and other forgotten things
2. THE Lost_Cove SHALL contain a small, ageless figure (the Keeper of Lost Things) who has been collecting lost items since before anyone can remember and refuses to grow old — a nod to Peter Pan's eternal youth theme
3. WHEN the player speaks to the Keeper_of_Lost_Things, THE Keeper_Dialog SHALL explain that the Tidal_Bell washed ashore long ago and offer to trade it for something the player no longer needs
4. THE trade puzzle SHALL require the player to give the Keeper_of_Lost_Things the Shiny_Pebble (already in the player's inventory from the Orange Lollipop Forest) in exchange for the Tidal_Bell
5. IF the player does not have the Shiny_Pebble, THEN THE Keeper_Dialog SHALL hint that the Keeper wants something small, smooth, and shiny that has no other use
6. WHEN the player completes the trade, THE Inventory_System SHALL remove the Shiny_Pebble and add the Tidal_Bell with an appropriate Font Awesome icon display name
7. THE Lost_Cove SHALL provide a path east back to the Island of Echoes shore

---

### Requirement 6: Thorn Thicket — Sleeping Beauty Homage

**User Story:** As a player, I want to encounter an enchanted thorn barrier and a sleeping guardian, so that I experience a Sleeping Beauty-inspired puzzle that requires combining items to proceed.

#### Acceptance Criteria

1. THE Thorn_Thicket passage SHALL describe a wall of dense, magical thorns blocking the path to the Crown Vault, with a sleeping armored figure slumped against the thorns
2. THE Thorn_Thicket SHALL be accessible from the north end of the Mirrorwood
3. WHEN the player uses the Tidal_Bell at the Thorn Thicket, THE Bell_Dialog SHALL describe the bell's chime ringing out and the Sleeping_Guardian stirring but not fully waking
4. WHEN the player uses the Silver_Mirror at the Thorn Thicket, THE Mirror_Dialog SHALL reveal a hidden gap in the thorns that was invisible without the mirror's reflection
5. WHEN the player has both used the Tidal_Bell AND used the Silver_Mirror at the Thorn Thicket, THE Thorn_Thicket SHALL set a state variable `$thornThicketSolved` to 1 and reveal the path north to the Crown Vault
6. IF the player attempts to push through the thorns without the required items, THEN THE Thorn_Thicket SHALL describe the thorns closing tighter and gently redirect the player
7. WHEN the Sleeping_Guardian fully wakes after the thicket is solved, THE Guardian_Dialog SHALL speak a single cryptic line about the crown being "a promise, not a possession" before stepping aside

---

### Requirement 7: Shimmer Path — Wizard of Oz Homage

**User Story:** As a player, I want to solve a colored stepping-stone puzzle on the path to the Crown Vault, so that I experience a Wizard of Oz-inspired challenge before reaching the crown.

#### Acceptance Criteria

1. THE Shimmer_Path passage SHALL describe a path of colored stepping stones leading to the Crown Vault door, with gaps where stones are missing
2. THE Shimmer_Path SHALL be accessible from the north side of the Thorn Thicket after `$thornThicketSolved` equals 1
3. THE Shimmer_Path puzzle SHALL require the player to place the Shimmer_Stone (from the Forgotten Tower) in the correct position among the colored stones
4. THE correct position SHALL be indicated by a clue visible in the Mirrorwood — a pattern of colors etched into the silver bark of the oldest tree
5. WHEN the player places the Shimmer_Stone in the correct position, THE Shimmer_Path SHALL set `$shimmerPathSolved` to 1 and open the path north to the Crown Vault
6. IF the player places the Shimmer_Stone in the wrong position, THEN THE Shimmer_Path SHALL describe the stones flashing and the stone returning to the player's hand, allowing unlimited retries
7. THE Shimmer_Path passage SHALL contain a visual description evoking the yellow brick road — a winding, colorful path stretching toward a destination that feels both close and impossibly far

---

### Requirement 8: Crown Vault — Recovering the Royal Crown

**User Story:** As a player, I want to recover the Royal Crown through a meaningful final challenge on the island, so that the crown's recovery feels earned and emotionally satisfying.

#### Acceptance Criteria

1. THE Crown_Vault passage SHALL be accessible only after both `$thornThicketSolved` equals 1 and `$shimmerPathSolved` equals 1
2. WHEN the player enters the Crown Vault for the first time, THE Crown_Vault SHALL display the Echo Spirit waiting inside, acknowledging the player's journey
3. THE Echo_Spirit SHALL present the player with a final memory challenge — repeating back three things the player has done on their journey (drawn from state variables set earlier in the game), and asking the player to confirm which one happened first
4. THE memory challenge SHALL use verifiable state from the game (e.g., meeting Sorrel, escaping the whale, freeing the Village Chief) and present the choices as buttons, not a text box
5. WHEN the player answers the memory challenge correctly, THE Crown_Vault SHALL add the Royal_Crown to the player's inventory using `<<addToInv 'Royal Crown' '...'>>` with an appropriate Font Awesome icon
6. WHEN the Royal_Crown is added to inventory, THE Crown_Vault SHALL set `$crownFound` to 1
7. IF the player answers the memory challenge incorrectly, THEN THE Echo_Spirit SHALL gently correct them and allow a retry without penalty
8. WHEN the crown is recovered, THE Crown_Vault SHALL display an emotionally resonant scene where Sorrel reacts with joy and the Echo Spirit bids the player farewell

---

### Requirement 9: Echo Gate — Portal to the Next Realm

**User Story:** As a player, I want the Island of Echoes to lead to a new realm after I recover the crown, so that the story continues beyond the island.

#### Acceptance Criteria

1. WHEN `$crownFound` equals 1, THE Crown_Vault SHALL reveal the Echo_Gate — a shimmering portal of light described as a doorway between worlds
2. THE Echo_Gate SHALL lead to a new passage named "Starfall Archipelago" (a new realm of floating sky-islands), establishing the next chapter of the adventure
3. THE Echo_Gate passage description SHALL make clear that the player can return home to the Enchanted Castle of Dreamland OR continue to the new realm, presenting both as valid choices
4. THE Island_of_Echoes shore passage SHALL update after `$crownFound` equals 1 to show a path south back toward the open sea (for players who wish to sail home)
5. WHEN the player chooses to go through the Echo_Gate, THE Starfall_Archipelago passage SHALL display a brief arrival scene establishing the new realm's visual identity
6. THE Starfall_Archipelago SHALL be a stub passage sufficient to establish the next realm's existence, with a path back to the Island of Echoes shore for players who are not ready to continue

---

### Requirement 10: New Inventory Items

**User Story:** As a player, I want to find and use new inventory items on the Island of Echoes, so that the island feels rewarding to explore and the puzzles have satisfying solutions.

#### Acceptance Criteria

1. THE Island_of_Echoes feature SHALL introduce exactly four new inventory items: Moonpetal_Flower, Silver_Mirror, Tidal_Bell, and Shimmer_Stone
2. THE Moonpetal_Flower SHALL be obtainable in the Whispering Garden without requiring any other item
3. THE Silver_Mirror SHALL be obtainable in the Mirrorwood without requiring any other item
4. THE Shimmer_Stone SHALL be obtainable inside the Forgotten Tower after solving the symbol lock puzzle
5. THE Tidal_Bell SHALL be obtainable in Lost Cove by trading the Shiny_Pebble to the Keeper of Lost Things
6. WHEN any new item is added to inventory, THE Inventory_System SHALL display a toast notification using `setup.notify`
7. THE Moonpetal_Flower SHALL not be required for any puzzle on the island — it is a collectible that foreshadows a use in the next realm (Starfall Archipelago)

---

### Requirement 11: State Variable Initialization

**User Story:** As a developer, I want all new Island of Echoes state variables initialized in StoryInit, so that the game does not break if passages are visited out of order.

#### Acceptance Criteria

1. THE StoryInit passage SHALL initialize `$crownFound` to 0
2. THE StoryInit passage SHALL initialize `$thornThicketSolved` to 0
3. THE StoryInit passage SHALL initialize `$shimmerPathSolved` to 0
4. THE StoryInit passage SHALL initialize `$towerUnlocked` to 0
5. THE StoryInit passage SHALL initialize `$towerSymbolAttempts` to 0
6. THE StoryInit passage SHALL initialize `$echoGateOpen` to 0
7. WHEN the debug mode is active (`Config.debug`), THE StoryInit SHALL set `$crownFound` to 0 so the island puzzles can be tested from the start

---

### Requirement 12: Navigation Consistency

**User Story:** As a player, I want all Island of Echoes passages to use the standard navigation system, so that movement feels consistent with the rest of the game.

#### Acceptance Criteria

1. THE Island_of_Echoes feature SHALL implement all passages using `<<nobr>>` blocks for navigation sections
2. THE Island_of_Echoes feature SHALL use `<<set $north to "PassageName">>` pattern for all directional navigation
3. THE Island_of_Echoes feature SHALL use `<<set $action to [...]>>` pattern for all interactive actions
4. THE Island_of_Echoes feature SHALL use `<<include Navigation>>` at the end of every navigable passage
5. ALL dialog interactions on the island SHALL use the `dialog` / `goto` action pattern consistent with existing game dialogs
6. THE Island_of_Echoes feature SHALL use `<<first>>..<<then>>..<<finally>><</first>>` for content that should only appear on the first visit to a passage
