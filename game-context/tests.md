# Tests

[Back to the index](README.md)

```sh
npm install     # once
npm test        # everything
npm run build   # catches import errors that the tests do not
```

The tests use Node's own runner, without a test library or a browser. To run part of them:

```sh
node --test offline/test/game.test.js
node --test --test-name-pattern="golden army" offline/test/game.test.js
```

## Files

| File | Covers | Loads |
| --- | --- | --- |
| `offline/test/game.test.js` | Rules of the current game | `offline/src/world.js`, `game.js`, `hud.js` |
| `offline/test/sects.test.js` | Rules of the five later sects and their saves | `offline/src/world.js`, `game.js` |
| `offline/test/maps.test.js` | Any map, enemies that come and go, bodies, loot | `offline/src/world.js`, `game.js` |
| `offline/test/training.test.js` | Catalog, spawning, scenes, the training hero | The same, and the three training files |
| `offline/test/gates.test.js` | The one-road map: tracks, walkable ground, hero routes around prop bases, painted pieces | `offline/src/world.js`, `maps/gates.js` |
| `offline/test/three-roads.js` | A small three-road map for tests that share raiders, defenses or bosses across roads | Loaded by those tests |
| `web/test/hall-art.test.js` | Clan Hall damage art, fallback, guard and flag playback, and southeast tree gusts | Dev-only Hall renderer |
| `web/test/road-curbs.test.js` | Middle-road curb grass: still paint without the wind sheet, live wind frames, southeast gust order, no mirroring | Dev-only curb renderer |
| `offline/test/siege.test.js` | Marching, waves, closed roads, the Hall, winning, losing, the fallen hero | The rules, both siege maps and `offline/src/siege/` |
| `web/test/runner-run.test.js` | Bandit and runner strides, attack and death frames, costumes, mirroring and fallback | `siege/draw-raiders.js` |
| `offline/test/raiders.test.js` | Runner, gate breaker, shield guard, archer, drummer, the limit around a hero, gates, mixed waves, new scenes | The rules and `offline/src/siege/` |
| `web/test/hits-view.test.js` | Bursts on struck foes of the first two heroes, Thiếu Lâm and Ngũ Độc: which skills, how many, that they end and change no rule | `offline/src/siege/hits.js` |
| `web/test/sfx.test.js` | Siege skill sounds for Thương Thiên Vương: casts, misses, crowds, the Sound setting, broken files, the hidden skill storm clip, and that a fight is unchanged | `web/sfx.js` |
| `offline/test/heavenly-wind.test.js` | Hidden skill: King and guards further left, storm direction, bend off without the skill | `siege/heavenly.js`, `heavenly-art.js`, `heavenly-wind.js` |
| `web/test/sfx-nhan.test.js` | Siege skill sounds for Thương Thiên Nhẫn: casts, lotus, lance, coat loop, delayed hits, crowds, and that a fight is unchanged | `web/sfx.js` |
| `web/test/sfx-monk.test.js` | Siege skill sounds for Thiếu Lâm: casts, E and R landings, delayed basic hits, crowds, recast without stacking, and that a fight is unchanged | `web/sfx.js` |
| `web/test/sfx-venom.test.js` | Siege skill sounds for Ngũ Độc: casts, E landing, five R blows, delayed basic hits, silent poison, crowds, and that a fight is unchanged | `web/sfx.js` |
| `offline/test/defense.test.js` | Building, repair, soldiers, tower, the general, silver | `offline/src/siege/defense.js` |
| `offline/test/works.test.js` | Better gates, fire, frost and watch towers | `offline/src/siege/works.js` |
| `offline/test/squads.test.js` | Five more squads, tiers, single soldiers | `offline/src/siege/squads.js` |
| `offline/test/generals.test.js` | Six more generals, orders | `offline/src/siege/generals.js` |
| `offline/test/supplies.test.js` | The seven supplies | `offline/src/siege/supplies.js` |
| `offline/test/elites.test.js` | Assassin, poison master, demonic healer | `offline/src/siege/elites.js` |
| `offline/test/casters.test.js` | Dark monk, sorcerer, broken casts, wave patterns | `offline/src/siege/casters.js` |
| `offline/test/<boss id>.test.js` | One boss each | `offline/src/siege/bosses/` |
| `offline/test/heroes.test.js` | Battle heroes: sets, levels, points, battle-only skills, directional Qi hits and travel | `offline/src/siege/heroes.js` and the rules |
| `offline/test/spells.test.js`, `beggar.test.js`, `emei.test.js`, `duan.test.js`, `venom.test.js`, `monk.test.js`, `frost.test.js` | Battle skills with files of their own, and the heroes that have them, in battle | `offline/src/siege/spells.js`, `kits/` |
| `web/test/flame-view.test.js`, `beggar-view.test.js`, `emei-view.test.js`, `duan-view.test.js`, `venom-view.test.js`, `monk-view.test.js`, `frost-view.test.js` | Their pictures, drawn from real casts | `offline/src/siege/kits/*-art.js` |
| `offline/test/stage.test.js` | Stage 1: waves, countdown, elite, boss, weapon improvement, result | `offline/src/siege/` |
| `web/test/defense-view.test.js` | Drawing the defense and crowds | The drawing files with a fake canvas |
| `web/test/build.test.js` | Helpers of the build menu | `web/build.js` |
| `web/test/hold.test.js` | Held left button: plain click, following, rate, release, no attack on a foe passed over | `web/hold.js` |
| `web/test/siege-view.test.js` | Drawing the siege, pieces of ground, camera, map strip | The drawing files with a fake canvas |
| `web/test/siege.test.js` | Helpers of the siege screens: wheel, dragging, warnings, status | `web/siege.js` |
| `web/test/stage.test.js` | Start, pause and result screens, saved results, skills panel, boss bar | `web/stage.js` |
| `web/test/stage-view.test.js`, `nhan.test.js` | Drawing elite, boss, sword storm, ground Qi waves and coat of fire | The drawing files with a fake canvas |
| `web/test/view.test.js` | Drawing other maps, dummies, loot, overlays | The drawing files with a fake canvas |
| `web/test/training.test.js` | Panel helpers; builds contain no training code | Vite |
| `web/test/vite.test.js` | The Vite server, sheets, hero directions, effects, skill cards | A real Vite server on a free port, and the drawing files with a fake canvas |
| `test/game.test.js` | Rules of the original edition | `src/world.js`, `src/game.js` |
| `test/host.test.js` | `server.js` serves only its public files | `server.js` |

## `offline/test/game.test.js`

| Group | Look for test names about |
| --- | --- |
| World and movement | reachable ground, walking to water, one speed |
| Core loop | story objectives, locks and cooldowns, potions, bag, shared kills, death, campaigns |
| Flame spear | levels and forms, waiting for the swing, five lines |
| Dev mode and HUD | free points, dropped cooldowns, HUD regions |
| Heavenly spear | seven skills, flurries, golden army, passives, party buffs |
| Keys and saves | any key, empty keys, damaged lists, removed skills, six heavenly ranks |
| Palms | eight skills, dragons, paralysis, passives |
| Võ Đang | six skills, swords on time, pure yang, nine suns, Man and sword as one |

Helpers:

| Helper | Gives |
| --- | --- |
| `setup(seed)` | A new game: `{game, p, send, advance}` |
| `king(learned)` | A level 120 heavenly spear at (320, −8) with four foes in reach, unlimited mana for the test and `random` fixed at 0.5. `learned` is by **id**: `{6: 1}` |
| `beggar(learned)`, `sage(learned)` | The same with palms or Võ Đang. `learned` is by **place in the list**: `{5: 20}` |
| `oneness(rank)` | A `sage` with five placed foes and a record of every blow |
| `seconds(advance, n)` | Advances n seconds |

Things that surprise:

- `advance(1)` is one step of 0.05 s.
- Trees and buildings block attacks. South of (320, −8) the view ends about 60 units away. Check with `VK.visible` if a blow does not land.
- `p.x < 270` is the village, where nothing can be struck.
- `game.random` is a function that a test may replace to force or prevent a chance.

## `web/test/vite.test.js`

| Test | Update it when |
| --- | --- |
| Vite serves every sprite sheet | A sheet is added or removed: the list of ids is in the test |
| Every discipline has a sprite | A discipline is added |
| Heroes turn to all eight directions | `lancers`, a cell size or a row order changes |
| Palm, heavenly, fire and Wudang effects draw at every age | A drawing function gets a new name or argument |
| Every Wudang blow is still on screen when it lands | Usually never: it reads times from `swords` and fails if the picture does not match |
| The giant spirit has its own picture for every direction | `avatar.png` or its cells change |
| Wudang cards go by level | A Võ Đang skill is added: it lists names and levels |
| Each sect file declares its sheets | Usually never: sizes and columns are read from the sect file |
| Every sect effect draws from real casts | A sect gets a new event or drawing function |
| Every sect hero shows the landing frame | Usually never: fails if `lasts` is shorter than the blows |

`brush()` is a fake canvas that counts drawing calls and fails on a number that is not finite or a negative radius. It cannot tell whether a picture looks right. Always look at new art in the running game, in all eight directions.

## Which tests a skill needs

1. **Rules:** level, ranks, cost, cooldown, who is hit and who is not, every blow at its time, nothing from the village, nothing after death or a change of discipline.
2. **Saves:** a save written before the skill existed loads with its ranks and keys unchanged.
3. **Picture:** draws at every age and angle without an error, stays inside its sheet, and shows something new when each blow lands.

Then break the code on purpose once, for example by moving a blow, and check that a test fails.
