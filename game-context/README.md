# Game context

Start here if you are about to change Vân Kiếm. These notes say where things are and what breaks easily. The code is the source of truth: if a note disagrees with it, trust the code and fix the note.

| File | Read it when you need to know |
| --- | --- |
| [architecture.md](architecture.md) | How the game is put together: files, load order, game loop, events, combat, saves, map |
| [skills.md](skills.md) | Every discipline and skill, its id, the rule that runs it and the code that draws it |
| [assets.md](assets.md) | Every sprite sheet, its layout, who uses it and how art gets on screen |
| [tests.md](tests.md) | What each test file covers, its helpers, and which tests to change with what |
| [recipes.md](recipes.md) | Step-by-step checklists: add a skill, a sheet, a discipline, an enemy, a saved field |

Player instructions, exact sprite sizes and the full skill tables are in the [main README](../README.md).

## The game in one minute

A single-player wuxia action RPG on a 2D canvas, in Vietnamese and English. The hero walks out of a village, fights foxes, brigands and the Oni King (Quỷ Vương), levels to 120, and learns one of eleven disciplines. It is plain JavaScript with no framework. Vite serves and bundles it. All drawing is Canvas 2D; panels are HTML.

## There are two editions

This is the easiest mistake to make.

| | Current game | Original edition |
| --- | --- | --- |
| Code | `offline/src/` + `web/` | `src/` + root `index.html`, `style.css`, `server.js` |
| Run | `npm start` (8080), `npm run dev` (8081) | Open `index.html`, or `npm run start:classic` (8080) |
| Disciplines | 11 | 3 (sword, spear, staff) |
| Art | Sprite sheets in `offline/assets/` | Drawn in code |
| Tests | `offline/test/`, `web/test/` | `test/` |

**Work in `offline/` and `web/`** unless the task names the original edition. The folder name `offline` is historical. Files with the same name in `src/` and `offline/src/` are separate copies, and a change to one does not reach the other.

## Where to look

| To change | Go to |
| --- | --- |
| Damage, range, cooldown, mana, level, top rank | `skills`, `embers`, `forms`, `heaven`, `palms`, `swords`, `sects` at the top of `offline/src/game.js` |
| What each rank of a passive or buff gives | `gift` in `offline/src/game.js` |
| Who a skill hits, and when | `use`, `unleash`, `palm`, `dragonStep`, `chainStep`, `hostStep`, `sectSkill`, `actStep` in `offline/src/game.js` |
| How a skill looks | `king.js`, `dragon.js`, `sword.js`, `flame.js`, `aura.js` in `offline/src/`, and `view.js` for the flame spear's W and R. The five later sects: one file each in `offline/src/sects/` |
| Hero animation, facing, foot position | `lancers`, `figure`, `heading` in `offline/src/atlas.js` |
| Skill description text | `deeds`, `lore`, `verses` in `web/client.js` |
| Skill panel, bag, shop, settings, keys | `web/client.js` |
| Desktop HUD position and look | `offline/src/hud.js`; compact screens use `offline/style.css` |
| Icons | `offline/src/icons.js`, art in the top row of the `*fx.png` sheets |
| Enemies, quests, experience, gear | `monsters`, `quests`, `need`, `stats`, `kill`, `progress` in `offline/src/game.js` |
| Map, buildings, spawn points, villagers | `offline/src/world.js` |
| Ground painting | `offline/src/terrain.js` |
| The siege (dev mode): roads, waves, the Hall, winning and losing | `offline/src/siege/siege.js`; map in `offline/src/maps/gates.js`, pictures in `offline/src/siege/draw.js`, screens in `web/siege.js` |
| Gates, towers, soldiers and silver (dev mode) | `offline/src/siege/defense.js`, `works.js`, `squads.js`, `generals.js`, `supplies.js`; pictures in `draw-<same name>.js`, build menu in `web/build.js`, supplies in `web/supply.js` |
| Raider types, the elite and the boss | `offline/src/siege/units.js`, `elites.js`, `casters.js`, `bosses/<id>.js`; pictures in `draw-stage.js`, `draw-elites.js`, `draw-casters.js`, `bosses/<id>-art.js` |
| Heroes in a battle: skills, levels, points (dev mode) | `offline/src/siege/heroes.js`; a hero with files of its own: `offline/src/siege/kits/`, on the hooks of `siege/spells.js`; screens in `web/stage.js` |
| Saves | `newHero`, `save`, `refit`, `load` in `offline/src/game.js`; storage in `web/client.js` |

## Rules that prevent damage

1. **Never insert a skill in the middle of a list.** Ranks and keys are saved by position. Read [Ids](skills.md#ids) before adding one at the end, too.
2. **Never add a key to `newHero`.** `load` rejects any save that lacks one of its keys, and the player loses the hero. Use an optional field, as `elixirs` and `swords` do.
3. **Rules stay in `game.js`, pictures in the drawing files.** The simulation runs in Node without a screen, and the tests rely on that.
4. **A blow lands when the picture shows it.** Drawing code reads times from the skill's own numbers. Do not copy a time into both places.
5. **Do not change damage, range or cooldown** as a side effect of an art task.
6. **Run `npm test` and `npm run build`** before calling a change finished.
7. **Edits reload a running game.** The Vite servers watch `offline/` and `web/`. Try larger work in a copy of the repository on another port.
8. **Ask the owner first** before committing, pushing or spending PixelLab generations.

## Art style

Chunky hard-edged pixels, Chinese wuxia. No Western armour, helmets, devils or crosses. Original designs only. Prefer PixelLab art to effects drawn in code; code adds only soft glows. Heroes always run; there is no walk. Movement up or down never uses side-view art. The Võ Đang hero's blank face is intentional.

## Keeping these notes current

Update the matching file in the same change that adds or alters a skill, sheet, test file or saved field. Name functions and constants, not line numbers, because lines move.
