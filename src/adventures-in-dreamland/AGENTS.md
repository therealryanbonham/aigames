# Adventures in Dreamland - Lost Crown

A Twine 2.x interactive fiction game for ages 8-14, written in the SugarCube 2.37.3 story format. A Princess or Prince loses their Royal Crown and must recover it to return to the Enchanted Castle of Dreamland. Content must stay gentle: whimsical, nothing scary or violent, puzzles solvable by the age group.

Story IFID: `5A379F19-E135-44CA-AFE5-D05F1CDA2534`. Start passage: `Title Screen`.

This game lives in the AI Games repo at `src/adventures-in-dreamland/`. The published copy is `docs/adventures-in-dreamland/` (GitHub Pages). Never hand-edit the published copy: change the source here and run `./publish.sh`. The repo-wide rules in the root `AGENTS.md` (privacy, kids' audience, CSP, changelog) also apply.

Detailed design notes, key items, characters, and state variables are in `.kiro/steering/agent.md`. Read it before changing story content. The roadmap is `todo.md`.

## Where things are

| Path | Purpose |
|------|---------|
| `src/Adventures in Dreamland - Lost Crown.twee` | The story source. The only file to edit for story content. |
| `audio/` | Music and sound files, cached in `StoryInit`. |
| `publish.sh` | Builds the game into `../../docs/adventures-in-dreamland/` with the site footer and Content Security Policy (via `tools/aigames-wrap.js`). `./publish.sh --zip` makes a stand-alone copy in `dist/`. |
| `serve.sh` | Compiles with Tweego into `build/` and serves it locally for quick testing. |
| `media/` | Locally hosted pictures (`whale.webp`). `serve.sh` links it into `build/`. |
| `fonts/` | Self-hosted web fonts (Cinzel, Lora, Font Awesome Free) and their licenses in `fonts/LICENSES/`. Loaded by `src/fonts.css`. `serve.sh` links it into `build/`. |
| `src/deep-polish.twee` | Deepening D8: postcards and late replies on the Errand Board, four last Treehouse rooms, two choices, five help dialogs (Credits, Grown-Ups Notes, Difficulty Notes, Read Aloud Help, Where Was I) and a Journal Help section. See agent.md, D8. |
| `src/deep-hollow.twee`, `src/deep-castle.twee` | Deepening D7: new Hollow and Castle places, the Forgotten Dream bands for Wisp and Grimble, errands, eight epilogues, the Hall of Deeds, the Silver Stair and Home Wind voyages. The Treehouse bedtime reader is in `src/treehouse.twee`. See agent.md, D7. |
| `src/deep-storybook.twee`, `src/deep-ember.twee` | Deepening D6: new Storybook Wood and Emberhollow places, fragments, pages, errands, choices, moments, return visits, the Page Boat and Ember Wind voyages and Pip as a mini-companion. See agent.md, D6. |
| `src/deep-everwinter.twee`, `src/deep-ticktock.twee` | Deepening D5: new Everwinter and Tick-Tock places, fragments, errands, choices, moments, return visits, the Snow Slide and Cog Rail voyages and the Sliding Blocks and Lamp Panels games. See agent.md, D5. |
| `src/deep-starfall.twee` | Deepening D4: new Starfall Archipelago and Observatory places, fragments, chart pieces, errands, choices, moments, return visits, the Shoe-Boat and Sky Flight voyages and the Treehouse Secret Island. See agent.md, D4. |
| `src/deep-sea.twee`, `src/deep-echoes.twee` | Deepening D3: new sea places, the Island of Echoes places and Carvello's camp, fragments, shells, lost things, errands, choices, moments, return visits, the Tidon's Wake voyage and the Tune Match game. See agent.md, D3. |
| `src/deep-upside.twee` | Deepening D2: new Upside-Down Island places, fragments, shells, lost things, pages, errands, choices, return visits, the Barrier voyage and the Ring Toss game. See agent.md, D2. |
| `src/deep-act1.twee`, `src/deep-candy.twee` | Deepening D1: new Act I and Candy Kingdom places, Forgotten Dreams, shells, drawings, recipes, return visits, errands, choices and the Cloud Hop game. See agent.md, D1. |
| `src/deep-core.twee`, `src/treehouse.twee` | Deepening plumbing (flags, traits, choices, collections, errands, Journal tabs, High Scores) and the Observatory Treehouse. See agent.md, D0. |
| `src/zz-theme.twee` | The kid-friendly accessible theme: three color themes, text size, letters, spacing and calm mode (SugarCube Settings), plus their CSS. Loads last so it wins. |
| `src/fonts.css` | `@font-face` rules and Font Awesome Free CSS. Tweego bundles it into the story's stylesheet. |
| `tools/tweego/` | Tweego compiler and story formats (git-ignored). |
| `build/` | Compiled output (git-ignored). |
| `todo.md` | Remaining work, with Castle and Endgame as top priority. |
| `.kiro/specs/` | Feature specs, such as `island-of-echoes`. |

Stylesheet (`StoryStylesheet`) and script (`StoryScript`) live inside the `.twee` file as passages. The stylesheet is about 687 KB, so never print or dump it.

## Use the Twine MCP tools

The `twine` MCP server (`twine-mcp`) is configured with `TWINE_PROJECT` set to this game's folder (`aigames/src/adventures-in-dreamland`). It reads `src/**/*.twee`, so story files must stay under `src/`. The story name for every tool call is `Adventures in Dreamland - Lost Crown`.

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

## Privacy and security (children's game)

This game is for children, so privacy and security come first. No third party may track, identify, or profile players.

- **No third-party requests.** Do not add CDNs, hosted fonts, analytics, ads, tracking pixels, social widgets, embedded players, remote images, remote scripts, or kit loaders. Every font, icon, image, sound, and script must be a file in this project, served from the game's own site.
- **No iframes or embeds** from other sites. The whale scene shows a locally hosted picture, `media/whale.webp`, with alt text. If the file is missing, the box hides itself. Do not add videos or pictures that load from outside the project.
- **No cookies and no accounts.** Saves use the browser's local storage on the player's own device. Nothing is sent anywhere.
- **No personal data collection.** The player's name is typed into a text box and stays on their device. Do not add forms, sign-ins, or anything that sends data out. If the game is hosted, do not log or store player data on the server.
- **Read Aloud uses only voices installed on the device** (`voice.localService === true`). Browser network voices, such as "Google UK English", send text to a third party and must never be selected.
- **Fonts and icons.** Only use self-hosted web fonts with a license that allows hosting (for example SIL OFL). System fonts such as Georgia cannot be hosted, so do not rely on them. Icons must be Font Awesome Free solid or regular only. Do not use Pro-only names such as `fa-sword`, `fa-lantern`, `fa-ball-pile`, or the `fal` style. Check any new icon name exists in Free before using it.
- **External links.** Do not add links that leave the game. If one is ever needed, it needs an explicit decision from the project owner.
- **Hosting.** The game is published on the AI Games GitHub Pages site. `tools/aigames-wrap.js` adds its Content Security Policy: `default-src 'none'`, scripts only from the site plus SugarCube's two engine scripts by hash, and `'unsafe-eval'` (SugarCube runs story code with eval; this cannot be avoided). Fonts, pictures and audio must come from the site itself. Never add inline event handlers (`onclick=`, `onerror=` and so on), because the policy blocks them; attach handlers in a script passage instead (see `src/zz-theme.twee`). (Not legal advice. If real players under 13 use a hosted version, check COPPA obligations.)
- **Check before release.** Load the compiled game in a browser and list every network request. All of them must go to the game's own origin.
- **Assets.** Any new audio, image, or font needs a row in the table above before it ships.

## Accessibility and the theme (ages 8 to 14)

The look lives in `src/zz-theme.twee`. Players open **Text and Colors** from the Title Screen or the side menu.

- **Color themes:** Storybook Day (light), Starry Night (dark), Super Clear (high contrast), or Match my device (follows the device's dark mode and high-contrast settings). All three meet WCAG 2.2 AA: text 4.5:1 or more, buttons and borders 3:1 or more.
- **Use the theme variables** (`--text`, `--muted`, `--heading`, `--link`, `--btn`, `--surface-2`, `--warm-bg`, `--good` and so on) for any new style. Never hard-code a text color in a passage. For puzzle colors use the classes `c-red`, `c-blue`, `c-green`, `c-yellow`, `c-orange`, `c-purple`, `c-indigo`, and always write the color word too. Never use `<font>` or `style="color:..."`.
- **Text:** 20px by default (Big 23px, Extra big 26px), Andika by default, lines about 70 characters wide, line height 1.6 (Roomy 1.95 with extra letter and word spacing).
- **Links are underlined.** Buttons are at least 44px tall with a clear border. Every focusable thing shows a thick focus ring.
- **Calm mode** (and the device's reduce-motion setting) turns off shaking and animation.
- **Screen readers:** the page language is English, decorative icons are hidden from screen readers automatically, movement arrows are decorative (the text link next to them moves you), and every picture needs alt text.
- **Check:** `node tools/smoke-test.js` (suite d10 covers the theme). For a full audit run `npm install --no-save axe-core` once, build with `./serve.sh`, then `node tools/a11y-check.js build/index.html`. It must report no problems.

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

## Asset sources and licenses

Keep this table current. Add a row for every audio, image, font, or code asset before using it. Do not ship an asset with an unknown source or license.

| Asset | Used in | Source and license | Status |
|---|---|---|---|
| `audio/2016-10-30_-_Tiny_Kingdom_-_David_Fesliyan.mp3` | Title Screen music | David Fesliyan, [Fesliyan Studios](https://www.fesliyanstudios.com/policy). Free for non-commercial use, donation and license needed for commercial use. Credit required unless donated. | Author confirmed by web search. Original download and license receipt not on file. |
| `audio/2017-08-20_-_Pirate_Dance_-_David_Fesliyan.mp3` | Open Sea, Sea Pirates music | Same as above. | Author confirmed by web search. Original download and license receipt not on file. |
| `audio/2018-04-02_-_Beautiful_Village_-_David_Fesliyan.mp3` | Village music | Same as above. | **Not confirmed.** The title was not found in any source listing. Check the Fesliyan Studios site or replace the track. |
| Background image (base64 JPEG in `StoryStylesheet`, `body.title`) | Title Screen background | AI-generated by the project owner with Google Gemini or OpenAI (which one is not recorded). | Provider terms generally let the user use outputs, but the exact terms are not on file. Purely AI-generated images are not protected by US copyright, so others may copy it. Record the provider if it is found. Never prompt for protected characters or styles. |
| Font Awesome Free 7.3.1 (solid and regular), `fonts/fontawesome/` and `src/fonts.css` | Inventory and action icons | Self-hosted. Icons CC BY 4.0, fonts SIL OFL 1.1, code MIT. License text in `fonts/LICENSES/FontAwesome-Free-LICENSE.txt`. The license header stays at the top of `src/fonts.css`. | OK. **Free icons only.** Pro-only icons, the `fal` style, and brands do not exist here. No Font Awesome kit or CDN. |
| Cinzel (headings), `fonts/Cinzel-latin.woff2` | `h1` to `h3` | Self-hosted. SIL OFL 1.1. License in `fonts/LICENSES/Cinzel-OFL.txt`. | OK |
| Lora (body text), `fonts/Lora-latin.woff2`, `fonts/Lora-italic-latin.woff2` | Body text | Self-hosted. SIL OFL 1.1. License in `fonts/LICENSES/Lora-OFL.txt`. | OK. Replaced Georgia, which cannot be hosted. |
| Andika (default reading font), `fonts/Andika-*.woff2` | Story text ("Easy Read") | Self-hosted. SIL OFL 1.1, by SIL International, made for beginning readers. License in `fonts/LICENSES/Andika-OFL.txt`. | OK |
| Atkinson Hyperlegible, `fonts/AtkinsonHyperlegible-*.woff2` | Story text ("Extra Clear") | Self-hosted. SIL OFL 1.1, by the Braille Institute. License in `fonts/LICENSES/AtkinsonHyperlegible-OFL.txt`. | OK |
| Inventory macros in `StoryScript` | Inventory | "Original by F2Andy, adapted". | License not checked. |
| `<<first>>` macro | One-time text | [ChapelR custom macros](https://github.com/ChapelR/custom-macros-for-sugarcube-2), Unlicense (public domain). | OK |
| SugarCube 2.37.3 and Twine | Story format and editor | Open source (BSD and GPL licenses). SugarCube's notice is kept in the compiled HTML. | OK |
| `media/whale.webp` (whale picture) | `Dialog - Whale Approaches` | AI-generated by the project owner (tool and terms not recorded). Hosted locally. Purely AI-generated images are not protected by US copyright. | In place. **Content note:** it shows a large toothy whale with a glowing eye swallowing a ship. Check it suits the "nothing scary" rule for ages 8 to 14. |

**Credits.** Music credit lines are in the `StoryAuthor` passage and in a footer on the `Title Screen`. Keep them if the music stays. If the game is ever sold or monetized, donate to Fesliyan Studios first to get the commercial license.

## Placeholders still open

None. The real Act X finale lives in `src/castle.twee` (M11).
