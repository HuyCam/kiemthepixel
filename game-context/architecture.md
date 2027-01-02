# Architecture

[Back to the index](README.md)

## Files of the current game

| File | Role |
| --- | --- |
| `web/index.html` | The page: canvases `world`, `labels`, `trim`, `radar`, and HUD buttons |
| `web/main.js` | Imports everything in the required order; in dev mode also `web/dev.js` |
| `web/dev.js`, `web/training.js`, `web/training.css` | Dev mode only: loads the training ground and Ba Cửa, and the training panel |
| `web/siege.js`, `web/siege.css` | Dev mode only: battle bar, map strip, overview, panels, messages and camera panning of a siege |
| `web/sheets.js` | Imports the PNG files and sets `VK.sheets` (id → URL) |
| `web/client.js` | Start-up, main loop, input, HTML panels, translation, sound, local storage |
| `web/sfx.js` | Dev mode only: siege skill and hit sounds. `PACKS` is by school (Thương Thiên Vương, Thương Thiên Nhẫn, Thiếu Lâm and Ngũ Độc). Clips load without holding up the start; a missing file is silence |
| `web/hold.js` | `VK.walkHold`: holding the left mouse button on the ground keeps the hero walking to the pointer (walk commands only, never an attack) |
| `offline/style.css` | All styles |
| `offline/src/world.js` | Map shape, roads, water, props, villagers, spawn points, walkability, `path`, `visible`. Creates the global `VK` |
| `offline/src/game.js` | All rules and numbers: skills, combat, enemies, quests, gear, saves. No DOM |
| `offline/src/maps/training.js` | Dev mode only: the map and ground of Sân Luyện |
| `offline/src/maps/gates.js` | Dev mode only: Ba Cửa, the map with one road. Its ground is painted in pieces. Pines and willows are the grand wind trees; other scenery stays put |
| `offline/src/siege/siege.js` | Dev mode only: `VK.Siege`, the rules of roads, marching, waves, the Hall, winning and losing |
| `offline/src/siege/hall-art.js` | Dev mode only. Draws the Ba Cửa Hall and courtyard, with the original Hall as fallback if the atlas fails to load. |
| `offline/src/siege/draw.js` | Dev mode only: `VK.siegeArt`, the stand-in art of the bandit, Hall and entries, and what a siege adds to the maps |
| `offline/src/siege/heroes.js` | Dev mode only: `VK.battle`, the heroes of a battle: sets of skills, levels 1 to 20, points |
| `offline/src/siege/spells.js`, `kits/` | Dev mode only: what battle skills with files of their own share, with the list of reserved ids; for each such hero (Thương Thiên Nhẫn `flame`, Cái Bang `beggar`, Nga Mi `emei`, Đoàn Thị `duan`, Ngũ Độc `venom`, Thiếu Lâm `monk`, Thúy Yên `frost`) the set and new skills, and `-art` for their pictures and icons |
| `offline/src/siege/draw-raiders.js` | Dev mode only: the own art of the bandit, runner, gate breaker, shield guard, archer and drummer, over `draw.js` |
| `offline/src/siege/hits.js` | Dev mode only: the burst on every foe a blow of Thương Thiên Vương, Thương Thiên Nhẫn, Thiếu Lâm or Ngũ Độc strikes, read from the `damage` events (`foe`, `via`). `looks` holds size, length and art by discipline and skill id; existing sheets only |
| `offline/src/siege/draw-stage.js`, `storm.js`, `blaze.js` | Dev mode only: elite and boss, Kiếm Khí Tung Hoành, the coat of fire |
| `offline/src/siege/heavenly.js`, `heavenly-art.js`, `heavenly-wind.js` | Dev mode only: the hidden Heavenly King skill, its pictures, and the wind storm |
| `web/stage.js` | Dev mode only: start, pause and result screens, the battle hero's skills panel, boss bar, saved results |
| `offline/src/siege/catalog.js`, `training.js` | Dev mode only: everything that can be spawned; the commands and scenes of the training ground |
| `offline/src/paint.js` | `surface` (new canvas) and `pen` (`box`, `line`, `oval`, `poly`, `glow`…) |
| `offline/src/terrain.js` | Paints the ground once |
| `offline/src/scenery.js` | `propSprite`: walls and camp fires, the props without sheet art |
| `offline/src/atlas.js` | Sheet registry (`regions`), hero animation (`lancers`, `figure`), `stamp`, prop sizes |
| `offline/src/aura.js` | Flame spear: E aura and lotus circle |
| `offline/src/flame.js` | Flame spear: basic thrust, lotus explosion, burning foes |
| `offline/src/king.js` | Heavenly spear effects |
| `offline/src/dragon.js` | Cái Bang palm effects, and the paralysis mark on any stunned foe |
| `offline/src/sword.js` | Võ Đang effects |
| `offline/src/sects/registry.js` | `VK.addSect`, `VK.sectArt`, the shared strike pose and drawing helpers |
| `offline/src/sects/monk.js`, `duke.js`, `lotus.js`, `venom.js`, `frost.js` | One per later sect: sheets, weapon, panel words, effects |
| `offline/src/icons.js` | `icon`, `iconURL`, `skillIcon` |
| `offline/src/view.js` | `View`: camera, depth sorting, units, effects, names, mini-map. Also draws the flame spear's W and R |
| `offline/src/hud.js` | Desktop HUD positions (`layout`) and painting (`hud`) |
| `vite.config.mjs`, `vite.dev.config.mjs` | Servers and build. Root is `web/`, output is `dist/` (not committed) |

## The global `VK` and load order

Each file is a closure that adds its exports to one global, `VK`. Most files read what they need from `VK` when they load, so the import order in `web/main.js` matters:

`world → game → paint → terrain → scenery → atlas → aura → flame → king → dragon → sword → sects/registry → sects/* → sheets → icons → view → hud → (dev mode: maps/training → the files `web/dev.js` imports, in its order: maps, siege rules, siege pictures, screens, `sfx.js`) → client`

A new drawing file goes after `atlas.js` and before `view.js`. Tests load the same files with `require`, in the same order.

## Main loop

`frame` in `web/client.js` runs on every animation frame:

1. Run `Game.step()` as often as needed at a fixed 20 steps per second (`VK.dt` is 0.05 s). No steps run while a panel is open, so the game pauses.
2. Pass each event from the step to `handle`, which calls `view.event` and shows messages or plays a sound.
3. Refresh the HTML HUD at most every 90 ms.
4. Call `view.draw` with the real time.

So rules use game time in 0.05 s steps, while pictures use real time from the moment their event arrived. A blow can land up to one step after its nominal time.

`Game.step()` runs `playerStep`, then `enemyStep`, then `lotusStep`. Randomness comes from `game.random`, which is seeded, so tests can repeat a fight.

## Commands and events

**Commands go in** through `game.command(player, {type, …})`: `walk`, `keys`, `target`, `guide`, `auto`, `stop`, `school`, `form`, `bind`, `skill`, `potion`, `elixir`, `home`, `buy`, `forge`, `equip`, `sell`, `rank`, `rename`, `dev`. The client never edits the hero directly.

**Events come out** through `game.event(type, info, to)`:

| Kind | Events |
| --- | --- |
| Drawn by the view | `cast`, `launch`, `slash`, `damage`, `dodge`, `repel`, `lotus`, `burst`, `strike`, `heal`, `level` |
| Messages and panels | `talk`, `reward`, `quest`, `drop`, `death`, `locked`, `unlearned`, `mana`, `buy`, `forge` |

The five later sects add `blow`, `pull`, `effigy`, `shatter`, `charge` (all with `sect`), and the messages `uncharged` and `aimless`. `damage` may carry `kind` (`venom`, `mark`, `echo`). `View.event` hands every event with `sect` to that sect's file.

`cast` carries `i` (skill id), `school`, `x`, `y`, `angle`, and for most aimed skills `tx`, `ty`. `launch` is the dragon leaving the hero after its coil. `slash` tells the picture whom one slash of Nhân Kiếm Hợp Nhất struck. An event draws only if it has a duration in `View.event`; `slash` instead adds marks to its running `cast` effect. The client also sends the view a `walk` event of its own for the ring under a click.

## Drawing order

`View.draw` paints, from back to front:

1. The ground.
2. `drawEffects(t, true)`: effects lying on the ground.
3. Everything that stands, sorted by its `y`: props, villagers, enemies, the hero, and effect pieces with a depth of their own. Add such a piece with `layer(y, draw)`; a larger `y` is nearer to the viewer.
4. Lamp glows, then `drawEffects(t, false)`: effects above everybody.
5. Names and damage numbers, on the separate `labels` canvas so that text stays sharp.

One world unit is 2 canvas pixels. Hero and effect sheets draw one sprite pixel as 0.75 world units.

## Combat

- **Safe zone:** west of `x = 270` is the village. No blow lands from there, enemies ignore heroes there, and disciplines can only be changed there.
- **Damage dealt** (`strike`): `attack × buffs × skill power × (1.8 if critical) × 0.9…1.1`. All damage by a hero ends in `hurt`.
- **Damage taken** (`wound`): dodge, then Hoành Hành Vô Kỵ, then the 80% cut during Bôn Lôi, then mana pays its share under Thuần Dương Vô Cực.
- **Rank bonus:** the four shared skills gain 18% per rank after the first. Path skills (heaven, palms, swords, sects) gain 5%.
- **Stuns:** the Oni King is immune. A stunned foe cannot be stunned again for some seconds (`dazed`).
- **Targeting:** the focused enemy if it is in reach and visible, otherwise the nearest. With no enemy, the skill goes where the hero faces and still costs mana.
- **Death:** the hero returns to the village at full health and loses nothing.
- **Timing of input:** a skill pressed during a swing waits in `queued`. One pressed out of range waits in `pending` while the hero runs there.
- **Speed:** all heroes run at 168 world units per second.

## Progress

| Topic | Where | Notes |
| --- | --- | --- |
| Levels | `need`, `grant`, `cap` | Top level 120, one skill point each |
| Stats | `stats` | From level, gear and passive skills |
| Gear | `item`, `cost`, `sale`, `gearValue` | 3 slots (weapon, robe, charm), tiers 1 to 5, refined to +5, bag of 24 |
| Quests | `quests`, `progress`, `objective` | 6 story steps, then endless bounties. Texts are `chapters` and `tasks` in `web/client.js` |
| Enemies | `monsters`, `enemyStep` | `fox`, `rogue`, `boss`. They return 12 s after death, the boss 30 s. Every third boss attack is a large one |

## Saves

The hero is stored in the browser as JSON every 4 seconds, when a panel closes and when the page is hidden.

| Key in local storage | Content |
| --- | --- |
| `vankiem.solo.v1` | The hero, as written by `VK.save` |
| `vankiem.lang`, `vankiem.sfx` | Language, sound |

Storage belongs to one address, so ports 8080 and 8081 have separate heroes. The original edition uses the same key on the same port.

- `newHero` lists the required fields. `load` returns a **new hero** if a save lacks one or has an impossible value.
- Optional fields are written only when they are not at their default: `form`, `elixirs`, `heaven`, `palms`, `swords`, `arts`, `binds`. If one is damaged, only that field is dropped. `arts` holds the ranks of the later sects by key (`{monk:[...]}`); a damaged list is dropped alone, and a short one is filled with zeros.
- `refit` upgrades older saves. A rank list must have exactly the length of its skill list, so a longer list needs a line in `refit` that pads old saves with 0.
- `binds` maps a discipline to its four skill ids, for the keys Q, W, E and R.

## Map

`VK.makeMap(def)` builds a map object of any size with `bounds`, `start`, `props`, `spawns`, `npcs`, `open`, `visible`, `path`, `zone` and two questions: `peaceful(x, y)` (no fighting, discipline may change) and `heals(x, y)`. `new Game(seed, map)` and `new View(…, map)` take one; the default is `VK.maps.ferry`. The rules never read a map from a global. `VK.open`, `VK.path` and the like still exist and mean the ferry. The rest of this section describes the ferry.

Enemies are found by id with `game.foe(id)`, never by their place in the list. `game.spawn(kind, {x, y}, extra)` adds one and `game.remove(id)` takes one away. Reach is measured to a foe's edge with `VK.gap(a, m)`, by the `body` radius of its type. The flags `immune` and `large` in `monsters` replace checks for the boss.

The playable area is x −416 to 1120, y −352 to 352. y grows downwards. `zone(x, y)` returns `town`, `grove`, `camp` or `shrine`. `open` says whether a point can be walked on, `visible` whether a straight line is free, and `path` finds a route on an 8-unit grid. Props with a width block both movement and attacks. Placement uses seeded random numbers: adding a prop early in `world.js` can change the seeds, and so the look, of all later ones.

## Siege

Dev mode only so far. A map with a `siege` entry (`hall`, `roads`, `waves`) makes `Game` create `game.siege`, a `VK.Siege`. Without one, no rule of the siege runs, and the ferry plays exactly as before.

- **Clan Hall and courtyard.** Ba Cửa defines its scenery in `maps/gates.js` under `courtyard`. The emblem draws on the ground, and the Hall and standing props share the usual depth sorting. The courtyard list contains no units. The Hall renderer plays PixelLab sprite sheets for the guard variants, banners and roof pennant. World coordinates stagger the loops. Guards, stone lanterns and banner poles have base footprints in the separate `heroWalk` map. Keyboard and click-to-walk use it, while raiders and line of sight use the main map. The Hall meter sits above the roof. The camera leaves space below the HUD when following the hero near the Hall or focusing it.
- **Roads.** Each has an `entry` and eight tracks, `track(0…7)`: points from the entry to the edge of the Hall. `half` is half its width (80), and gates, towers and squads scale with it. Towers stand at the two edges and are drawn faint while one of ours is behind them. The siege decides which are `open`: on a three-road map, one road is the middle one, two are the upper and lower, three are all. Ba Cửa has only the middle road. `alive` and `near` count its raiders.
- **Marching.** An enemy type with `behavior: 'march'` follows its track, turns on a hero who is close, returns to its road afterwards, and strikes the Hall when it arrives. The flag `crowd` means no name, and a health bar only when hurt.
- **Phases.** `ready` → `fight` → `ready` … → `won` or `lost`. Who comes in each wave is `waveList` in `siege.js`, a draft.
- **Crowd limit.** At most `CROWD` (500) foes stand on the field, all roads together. The rest of a wave waits and comes in as others fall.
- **Growth.** Raiders of a wave have `growth` times the health and attack of the first wave's: `GROWTH` (10%) more with every wave. A foe that has none counts as 1. `raze` in `monsters` is a raider's blow against anything built, `atk` the one against heroes and soldiers.
- **Raiders.** The siege's own types are in `siege/units.js`. `heedless` turns on nobody (runner), `stubborn` only on those within its `sight` (gate breaker). At most `MOB` (10) raiders fight one hero; the rest march on. The shield guard's `soften` cuts the arrows of towers and archer soldiers. The archer's `act` shoots into `siege.bolts` (a standing gate takes them; he does not count toward `MOB`). The drummer's `act` sets `m.drum` on his road's raiders, which `muster` spends to shorten `m.cd`; `harmless` keeps him from striking a gate or the Hall.
- **Defense.** `siege.defense`, a `VK.Defense` (`siege/defense.js`): `silver`, `structures`, `squads`, `allies` and `shots`. Prices and strengths are in `VK.arsenal`. Everything is bought for a post, `roads[i].posts`; there is no free placement. `defense.why(item, road, post)` says why something cannot be bought.
- **Elites.** Types in `units.js`, `elites.js` and `casters.js`. A type may carry `act(siege, m)`, run once a step before the raider moves (true: he does nothing else), and `soften(siege, m, amount)`, what gets through of a wound. `siege.cast(m, {time, guard, name, done})` starts a move that wounds, a stun, ice or a hold break (event `broken`); its bar is drawn for any raider, bosses too. `siege.surge(kinds)` sends raiders outside the numbered waves, as the six `VK.wavePatterns` do. Pictures in `draw-stage.js`, `draw-elites.js` and `draw-casters.js`.
- **Bosses.** The first is in `units.js`, each later one in `offline/src/siege/bosses/<id>.js` with its picture in `<id>-art.js`; `patriarch.js` and `patriarch-art.js` also hold `VK.bossKit` and `VK.bossArt`, which others share, so they load first. A boss sets `m.phase` and sends `phase {id, kind, n}`; `phases` on his type puts marks on the boss bar (`web/stage.js`, names and tips in `BOSSES`). The big move he is busy with is `m.move` or a cast. All he makes ends with him or with the battle.
- **Adding to the defense.** `defense.js` is the core; `works.js`, `squads.js`, `generals.js` and `supplies.js` add to it, and `draw-<same name>.js` adds the pictures. `VK.arm(id, def)` adds an entry. Fields of an entry the core reads: `guard` (share of a wound turned away: gates, soldiers, generals), `aura: {radius, more, guard, …}` (generals), `lookout: {radius, more}` (range), `land` (what its shot does, in `VK.defenseLandings`), `act(defense, squad, def, crew, list)` (a squad that does not fight like infantry or archers), `hit(defense, man, def, foe, list)` (a blow by hand) and `lead(defense, man, squad, def, list)` (a general's turn). `VK.defenseTicks` run once a step, `VK.defenseOrders[what]` are further commands. `scorch`, `chill`, `freeze`, `daze` and `shove` act on a raider without a hero. Pictures are put into `VK.defenseArt.looks`.
- **Gates.** `siege.hold` keeps every raider before the next standing gate of its road, however it was moved. Heroes and soldiers pass. Raiders ask the defense through `gateBefore`, `prey`, `struck` and `batter`; soldiers and towers wound through `siege.smite`.
- **Battle heroes.** `{what: 'begin', school, set, roads}` gives the hero `p.kit` and starts a new battle at level 1. `VK.battle.kits` lists the disciplines: a new one is data there. Only a hero with `p.kit` follows these rules; `p.kit`, `p.edge` and `p.coat` are never saved. Battle ranks 1 to 5 are written into the ordinary rank lists. `VK.openLevel(p, i)` says when a skill opens.
- **Battle-only skills** are in `VK.arcane` (`game.js`), by id: 35 and 36 the fire spear's inner art, 37 Liệt Hỏa Phần Tâm, 38 Xích Diễm Hộ Thể, 39 Kiếm Khí Tung Hoành. Those of `siege/kits/` add their own; 96 is Thương Thiên Kiếm Vũ, which takes the place of Ma Diễm Phá Không in a battle. The free ids are listed in `siege/spells.js`. An entry of `VK.worn` may have `hold(t, p)`: a pose for the hero, `up` off the ground, and `draw(g, x, y)` when he has pictures of his own for it.
- **Elite and boss.** Phản Tướng strengthens raiders near him (`led`). Thiết Giáp Bá Vương (`siege.boss`) breaks gates, hardens (`iron`) and stomps (`stomp`), only while he marches (`behavior: 'march'`).
- **Countdown.** `siege.prep` seconds after a wave the next one starts by itself; `launch` calls it early. `siege.result` tells the end. `web/stage.js` keeps the best in `localStorage['vankiem.siege.v1']`.
- **A fallen hero** has `down` > 0 for 5 seconds, then rises at the start with `guard` > 0 for 2. Neither is saved. Level and gear stay.
- **Commands:** `{type: 'siege', what: 'launch'}` and `{type: 'siege', what: 'restart', roads}`, `{…, what: 'build', item, road, post}` and `{…, what: 'repair', road, post}`; of the battle hero `begin`, `rank`, `autorank` and `edge` (weapon improvement). **Events:** `begun`, `prep`, `boss`, `bossfall`, `iron`, `stomping`, `stomp`, `crush`, `edged`, `wave`, `cleared`, `hall` (a blow on it), `risen`, `won`, `lost`; of the defense `built`, `repaired`, `gate` (a blow), `gatelow`, `gatefall`, `towerfall`, `squadfall`, `allyfall`, `general-down`, `general-up`, `sweep`, `silver`.
- **Large maps.** A map may give `pieces` and `atlas()` instead of `ground()`: `Ground` in `view.js` then paints only what is near the camera. The middle road in Ba Cửa adds its curb sprites at twice the terrain resolution. When the dev-only sheet arrives, the ground cache drops the older tiles. Curb grass then draws live so it can move with the wind. Field grass on the middle-road banks also draws live, after the ground and before the curbs, so stones and curb tufts stay visible. `wide` turns the round mini-map into a strip.
- **Camera.** `view.pan`, `view.look` and `view.follow`. `view.free` is set while the camera is away from the hero. The rules know nothing of it.
- **Stand-in art.** `art.skin(key, from, make)` draws a key from another sheet until it has its own.

## Dev mode

`npm run dev` sets `game.cheats` and opens the training ground, which neither reads nor writes `vankiem.solo.v1`; saved scenes are in `vankiem.dev.scenes`. Dev commands that `game.js` does not know go to `VK.training.command`. **A new unit appears in the panel by being added to `catalog.js`.** `?map=gates` opens Ba Cửa. `&roads=2` or `3` still open the one road. With `?map=ferry` the present game opens, and the Oni King has 52,500 health there. The skills panel (**K**) gains buttons for points, levels, a reset and no cooldowns. `npm start` and builds refuse these commands.
