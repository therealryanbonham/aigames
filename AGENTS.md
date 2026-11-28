# Adventures in Dreamland - Lost Crown

A Twine 2.x interactive fiction game for ages 8-14, written in the SugarCube 2.37.3 story format. A Princess or Prince loses their Royal Crown and must recover it to return to the Enchanted Castle of Dreamland. Content must stay gentle: whimsical, nothing scary or violent, puzzles solvable by the age group.

Story IFID: `5A379F19-E135-44CA-AFE5-D05F1CDA2534`. Start passage: `Title Screen`.

Detailed design notes, key items, characters, and state variables are in `.kiro/steering/agent.md`. Read it before changing story content. The roadmap is `todo.md`.

## Where things are

| Path | Purpose |
|------|---------|
| `src/Adventures in Dreamland - Lost Crown.twee` | The story source. The only file to edit for story content. |
| `audio/` | Music and sound files, cached in `StoryInit`. |
| `serve.sh` | Compiles with Tweego into `build/` and serves it locally. |
| `tools/tweego/` | Tweego compiler and story formats (git-ignored). |
| `build/` | Compiled output (git-ignored). |
| `todo.md` | Remaining work, with Castle and Endgame as top priority. |
| `.kiro/specs/` | Feature specs, such as `island-of-echoes`. |

Stylesheet (`StoryStylesheet`) and script (`StoryScript`) live inside the `.twee` file as passages. The stylesheet is about 687 KB, so never print or dump it.

## Use the Twine MCP tools

The `twine` MCP server (`twine-mcp`) is configured with `TWINE_PROJECT` set to this repository. It reads `src/**/*.twee`, so story files must stay under `src/`. The story name for every tool call is `Adventures in Dreamland - Lost Crown`.

Prefer these tools over reading or grepping the 800 KB `.twee` file:

1. **Orient first:** `summarize_story`, then `get_story_context` for detail. After a break, use `get_story_delta`.
2. **Read one passage:** `get_passage`. Use `list_passages` or `search_passages` to find names. Do not dump the whole story or request `export_twee`.
3. **Edit:** `patch_passage` for local edits, `update_passage` only to replace a whole passage, `create_passage` for new ones, `rename_passage` to rename (it updates links), `batch_update` for several edits.
4. **Trace state:** `find_variable_usage` shows where each `$variable` is set and read. Use `get_passage_context` and `get_link_graph` for neighbors.
5. **Verify after every change:** `validate_story`, `find_broken_links`, then `analyze_story`.
6. **Build:** `build_story` (only when `validate_story` returns valid), or run `./serve.sh`.

### Known limits of the graph tools

The tools see only `[[links]]`. This story also navigates with `Engine.play()`, `<<goto>>`, `<<include>>`, `<<dialog>>`, and `$north`/`$south`/`$east`/`$west` strings set before `<<include Navigation>>`. As a result:

- `find_orphans`, `find_dead_ends`, `get_reachable_passages`, and `get_all_endings` report most passages as unreachable or dead ends. `Title Screen` reaches `Character Selection` through a JavaScript `onclick`, so the reachability walk stops at the first passage. Treat those results as noise, especially for `Dialog - *` passages.
- `find_variable_usage` does not see assignments written as `<<set $x = 0>>` (with `=`), or variables set by `<<textbox>>`. A variable listed with no setter may still be set.
- `find_broken_links` is reliable for `[[links]]`. It does not check passage names inside macros, so grep for the name after renaming a passage.

When a tool result looks surprising, confirm with `get_passage` before acting.

### Twine pitfalls

- `Navigation` writes the link brackets as `'[' + '['` and `']' + ']'` so Twine does not create phantom passages from them. Keep it that way.
- Keep `<<textbox>>` puzzle checks behind a submit `<<button>>`, as `Riddle` does. A bare textbox is evaluated only when the passage is drawn.
- Do not leave passages as "Double-click this passage to edit it." Fill them or delete them.

## Conventions

Follow the patterns in `.kiro/steering/agent.md`: `<<nobr>>` around navigation, direction variables set before `<<include Navigation>>`, `Dialog - ...` passages for item interactions, `<<addToInv>>` for items, `<<first>>` for one-time content, and `$inventory.has("Key") != false` for checks.

Story themes are loving homages to classic children's stories. Create original characters. Do not copy trademarked names or protected text.

## Copyright and originality (US law)

Take inspiration from classic stories, songs, and fairy tales, but never infringe copyright or trademark.

- Use only **public-domain works and general folk-tale archetypes** as direct sources, and retell them in new words. Examples: Grimm, Andersen, Aesop, *Wynken, Blynken, and Nod*, and folk tales such as the three builders, the beanstalk, and the midnight clock.
- For protected works (songs, films, recent books, game franchises, and so on), borrow **only ideas and feelings**, not specifics. Do not copy plot sequences, character names, distinctive designs, catchphrases, lyrics, or dialogue. Do not use trademarked names, places, or logos.
- Every character, place, item, puzzle, and line of text must be **original**. When a new element sounds too close to something protected, change it or drop it.
- Do not paste or paraphrase closely from any source. Write new text.
- Do not name a protected work, character, or franchise in player-facing text. Credit and homage notes belong in planning documents only, and even there they describe inspiration, not copying.
- Check new names before using them. If a name is recognizably someone else's character, replace it.
- The existing guidance in `.kiro/steering/agent.md` (Creative Direction) also applies. If anything is unclear, choose the more original option.
- Audio, images, and fonts must be licensed for this use. Keep a note of each asset's source and license.

## Placeholders still open

`Castle` (empty) and `Island of Echoes` (no crown recovery or exits). There is no ending yet.
