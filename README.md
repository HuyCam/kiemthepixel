# Vân Kiếm

A small, original wuxia adventure in Vietnamese and English. Meet Elder Trúc at Lantern Ferry, follow the stolen letters across the red bridge, and challenge the Oni King at the Hollow Shrine.

![Vân Kiếm at Lantern Ferry](docs/lantern-ferry.png)

## Working on the code

Developers and coding agents: start with [game-context/README.md](game-context/README.md). It explains the code structure, every skill, the sprite sheets and the tests, and has checklists for common changes.

## Run with Vite

With Node.js 20.19 or newer (or 22.12 or newer), run these commands in the repository directory.

```sh
npm install
npm start
```

Open [http://127.0.0.1:8080](http://127.0.0.1:8080). It has the illustrated sprites. The page reloads when you edit a source file.

- `web/` holds the page, the module entry and the client: input, menus and saves.
- `offline/` holds the world, rules, renderer, styles and sprite sheets that Vite loads. The folder name is historical, and the game needs it.
- Source rectangles, drawing sizes and foot positions for the sprites live in `offline/src/atlas.js`.
- Use **Esc → Xuất tiến trình** to export a save and **Nhập tiến trình** to import one.
- `npm run build` writes a production version to `dist/`. `npm run preview` serves it.

### Dev mode

```sh
npm run dev
```

Open [http://127.0.0.1:8081](http://127.0.0.1:8081). It starts in **Sân Luyện**, a training ground with a spare level 120 hero who is never saved. Press **N** for the training panel:

- **Tạo** places items, enemies, Quỷ Vương or dummies: choose one, then click the ground. Shift keeps it chosen, Esc or a right click cancels. Grey entries belong to later phases.
- **Điều khiển** pauses, steps or changes the speed, sets level, points and discipline, makes the hero immortal, freezes or removes enemies, and shows reach, bodies, targets and health numbers.
- **Cảnh** loads ready scenes or saves your own. **Đo** measures damage by skill and speed.

An address opens a scene directly: `?scene=skills&school=5&level=90&seed=42`.

#### Màn 1 · Sơn Trại: the first stage

The battlefield measures **4,800 × 600 world units** (y 450 to 1,050; 9,600 × 1,200 canvas pixels at the base scale). The minimap measures 1,200 × 150 pixels. The one road is **160 units wide** and carries eight enemy tracks spaced 20 units apart. It meets the courtyard at the Clan Hall.

[http://127.0.0.1:8081/?map=gates](http://127.0.0.1:8081/?map=gates) opens the first siege battle. Choose a hero (Thương Thiên Vương, Thương Thiên Nhẫn, Cái Bang, Nga Mi, Đoàn Thị, Ngũ Độc, Thiếu Lâm, Thúy Yên or Võ Đang, who has two sets of skills), then **Bắt đầu**. Bandits, runners and gate breakers march from the right and strike the Đại Đường (Clan Hall) on the left. Hold it through 10 waves to win; if its health runs out, you lose. Raiders gain 10% health and attack with every wave, and at most 500 enemies are on the field at once. The elite Phản Tướng comes in waves 5 and 9, the boss Thiết Giáp Bá Vương in wave 10. The art and all numbers are drafts.

- The hero begins every battle at level 1 and can reach 20. Skills open by level on **Q**, **W**, **E**, **R** and **C**. Each level gives a point to spend in **Võ học** (**K**), or let **Tự cộng** spend them.
- The next wave starts by itself 30 seconds after the last. **P** or the pause button stops the battle, and so does leaving the window. The best result is kept in the browser.
- The battle uses the middle road. An address such as `?map=gates&level=20&school=5` opens it; `&roads=2` or `3` still open the same one road.
- **V** opens the build menu and pauses the game. Pick one of the three posts, then buy with Bạc: gates, towers, seven kinds of squads in three tiers, or one of seven generals (at most three in the field), who also take their orders there. Hurt gates can be repaired there. The first row improves the hero's weapon, in five steps. All raider kills and completed waves pay the shared defense fund. When your hero lands the killing blow, you also earn the same bounty in personal coins. A bandit pays 5, a runner 8, a gate breaker 30, Phản Tướng 100 and Thiết Giáp Bá Vương 300. Only the defense fund pays for building, repairs and weapon upgrades.
- **X** opens the supplies. Pick one, then click the ground to use it at once: mines, fire, ice, thunder, gate repair, reinforcements or haste. Shift keeps it in hand, Esc cancels.
- **Enter** calls the next wave. **M** opens the overview, with the state of the road.
- Drag with the right button, use the wheel (with Shift for up and down) or drag with two fingers to look around. Click the small map to jump there, and the portrait to return to the hero.
- A fallen hero stands up in the courtyard after 5 seconds. Level and gear are kept.
- The training panel (**N**) can also send raiders from an entry, choose the next wave, and restore the Hall or make it unbreakable.

Sân Luyện has a small Hall and one road for the same tests: `?scene=march` sends 50 bandits, `?scene=crowd` 500 mixed raiders, `?scene=pileup` 300 of them against one gate, and `?scene=gate` a wave against a defended gate.

`?map=ferry` opens Bến Hoa Đăng in dev mode instead, with its own saved hero. There the **Võ học** panel gains five buttons: 5 free skill points, 5 levels, straight to level 120, a reset that refunds every rank, and a switch that drops every skill's cooldown until you turn it off or reload. Skills still cost mana. Quỷ Vương has 52,500 health instead of 1,050.

`npm start` and production builds have none of this. The port differs, so dev saves stay apart from your real hero and both servers can run together. PORT can override it.

## Pixel configuration

Reference sizes for the Vite edition. The code is the source of truth: characters and props are in `offline/src/atlas.js`, the camera is in `offline/src/view.js`, and the map is in `offline/src/world.js` and `offline/src/terrain.js`.

### Units and scale

| Item | Value |
| --- | --- |
| World canvas | 2 canvas px per world unit, enlarged with hard pixels (`image-rendering: pixelated`) |
| Screen scale | Fits the window: `min(width / 742, height / 439)`, kept between 1.45 and 2.6 screen px per world unit. Narrow, tall phone screens use 1.6 |
| Zoom levels | 85%, 100%, 125%, 150%, multiplied by the screen scale |
| Spear hero and flame spear pixel | 1 sprite px = 0.75 world units = 1.5 canvas px |

### Spear hero

The sheet is `offline/assets/general.png`.

| Item | Value |
| --- | --- |
| Original sprite frame | 64×64 px |
| Standing height | 60 to 62 px, about 46 world units |
| Standing width with spear and scarf | 33 px (side view) to 63 px (front view) |
| Largest pose | 80 px wide (side thrust), 78 px tall (downward thrust) |
| Sheet cell | 86×83 px, with room for the longest thrust |
| Foot position in a cell | x 43, y 73 |
| Sheet size | 1720×515 px: 20 columns × 5 rows, plus the portrait |
| HUD portrait | 100×100 px at x 0, y 415 (a 25×25 px crop enlarged 4 times) |
| Edges | Every pixel is fully opaque or fully transparent |

| Columns (from 0) | Animation | Speed |
| --- | --- | --- |
| 0–7 | Standing, 8 frames | 6 frames per second |
| 8–13 | Running, 6 frames | 13 frames per second |
| 14–19 | Spear thrust, 6 frames | 0.32 seconds in total, changing at 22, 30, 50, 76 and 90% |

| Row | Drawn direction | Mirrored for |
| --- | --- | --- |
| 0 | South (toward the viewer) | None |
| 1 | South-west | South-east |
| 2 | East | West |
| 3 | North (away from the viewer) | None |
| 4 | North-east | North-west |

### Flame spear warrior

Thương Thiên Nhẫn uses `offline/assets/ember.png`, at the same pixel scale as the spear hero.

| Item | Value |
| --- | --- |
| Original sprite frame | 64×64 px |
| Sheet cell | 84×89 px, foot position x 42, y 76 |
| Sheet size | 1848×545 px: 22 columns × 5 rows, plus the portrait |
| HUD portrait | 100×100 px at x 0, y 445 |
| Columns (from 0) | 0–7 standing, 8–15 running, 16–21 thrust, at the same speeds as the spear hero |
| Running loop | 8 frames in row 0, 6 frames in the other rows (their last two columns are repeats) |
| Drawn rows | South, south-east, west, north, north-west. The other three are mirrored |
| E aura | Only while Hỏa Liên Phần Hoa is active (6 s). `offline/assets/aura.png`, 1512×268 px: 8 looping fire frames of 96×112 at y 0, the 80×80 halo at x 768, and 7 lotus circle frames of 216×156 at y 112, from bud to full bloom. `offline/src/aura.js` places them and draws the lightning and embers; the glowing outline is in `offline/src/atlas.js` |
| R demon | Ma Diễm Phá Không only. `offline/assets/demon.png`, 1336×320 px: 14 demon frames of 160×160 in two rows of 7 (1 at rest, 8 roaring, 5 burning away) and the 216×156 crater at x 1120. `offline/src/view.js` times them over 2.3 s and rings them with the W flames |
| R spear | Liệt Hỏa Phần Tâm only. `offline/assets/skyspear.png`, 1280×352 px: 13 spear frames of 64×224 (1 falling, 7 with the dragon uncoiling, 5 burning away) and 8 blast frames of 160×128 at y 224. `offline/src/view.js` times them over 1.6 s and adds the E aura's fire and the W flames |
| Heavenly spear | `offline/assets/heaven.png`, 1152×488 px. Thiên Vương Chiến Ý: 9 spirit frames of 128×160 at y 0, the ring of eight trigrams dim and lit (216×136 each) at y 240, and at y 376 a 32×96 light pillar, then back sparks, front sparks and wisps of 96×112. Truy Tinh Trục Nguyệt: the 160×80 star streak at y 160, pointing right. `offline/src/king.js` places them, and scrolls the sparks |
| Golden army | Thiên Binh Vạn Mã only. `offline/assets/army.png`, 1152×640 px, 8 frames a row. Side view, facing right and flipped for left: horsemen 144×112 at y 0, foot soldiers 96×80 at y 112. Charging up (backs) and down (faces): horsemen 96×128 at y 192 and 320, foot soldiers 80×96 at y 448 and 544. The view nearest to the aim is used. `army` in `offline/src/game.js` holds the formation that both the rules and `offline/src/king.js` use |
| Dragon ring and bell | Hoành Hành Vô Kỵ only. `offline/assets/guard.png`, 912×268 px: 8 frames of 200×134 of a dragon circling a ring, in two rows of four, then the 112×144 see-through bell at x 800. `offline/src/king.js` drops the bell over every protected hero and keeps it faint for the 8 s |
| Skill icons and newer effects | One sheet per discipline: `offline/assets/kingfx.png` (896×644), `flamefx.png` (1760×404) and `palmfx.png` (1440×532). The top row of each holds the 64×64 px skill icons, cell n for skill n and cell 8 for a basic attack that is not itself a numbered skill. Below are the thrusts, the thunder dragon ring and lightning, the lotus burst, small flames, aura lightning, palm wind, magic circles and shock rings. `king.js`, `flame.js`, `aura.js` and `dragon.js` in `offline/src/` hold the cells |
| W fire | `offline/assets/fire.png`, 832×64 px: one row of 13 frames of 64×64, base of the flame at x 31, y 53. Frames 0–6 burst up, 7–12 die down. `wave` in `offline/src/view.js` places the flames: two widening rows, or five fanned lines at rank 5 |

### Cái Bang palm hero

Cái Bang Chưởng Pháp uses `offline/assets/palm.png`, at the same pixel scale as the spear heroes.

| Item | Value |
| --- | --- |
| Original sprite frame | 88×88 px (the figure is about 62 px tall) |
| Sheet cell | 61×73 px, foot position x 31, y 66 |
| Sheet size | 1342×465 px: 22 columns × 5 rows, plus the portrait |
| HUD portrait | 100×100 px at x 0, y 365 |
| Columns (from 0) | 0–7 standing, 8–15 running, 16–21 palm strike, at the same speeds as the spear heroes |
| Running loop | 8, 7, 5, 6 and 6 frames in rows 0 to 4 (the remaining columns are repeats) |
| Drawn rows | South, south-east, east, north, north-west. The other three are mirrored |
| Dragons | `offline/assets/dragon.png`, 1792×976 px, 8 looping frames a row: flying right 224×112 at y 0, rising 80×128 at y 112, diving with its face to the viewer 144×240 at y 240, flying away 144×240 at y 480. Then a dragon racing one lap around an empty ring, 12 frames of 176×128 in two rows of six at y 720. Kháng Long Hữu Hối plays that lap around the hero for 0.4 s, then lets go of the flying one, or the diving or leaving one when aimed down or up. `offline/src/dragon.js` places them and draws the golden glow, the bolts and the palm wind in code |

### Võ Đang sword hero

Võ Đang uses `offline/assets/sage.png`, at the same pixel scale as the spear heroes.

| Item | Value |
| --- | --- |
| Original sprite frame | 64×64 px. His face is left blank on purpose |
| Sheet cell | 78×87 px, foot position x 39, y 74 |
| Sheet size | 1716×535 px: 22 columns × 5 rows, plus the portrait |
| HUD portrait | 100×100 px at x 0, y 435 |
| Columns (from 0) | 0–7 standing, 8–15 running, 16–21 sword slash, at the same speeds as the spear heroes. The blade is fully out from column 18 |
| Running loop | 8, 6, 6, 8 and 6 frames in rows 0 to 4 (the remaining columns are repeats) |
| Drawn rows | South, south-east, east, north, north-west. The other three are mirrored |
| Icons and effects | `offline/assets/swordfx.png`, 1584×892 px. The top row holds the 64×64 px icons, cells 0 to 5 for the skills and 8 for the basic attack. Below are the yin-yang disc, the ground circle, the swords, sword waves, sparks, bursts and the shield. `offline/src/sword.js` holds the cells, places them, and reads the time of every blow from `swords` in `offline/src/game.js` |
| Giant spirit | `offline/assets/avatar.png`, 2560×1136 px, for Nhân Kiếm Hợp Nhất. Five rows of ten 256×176 px cells: south, south-east, east, north, north-east; the other three are mirrored. Columns from 0: calm, sword up, two wound up, letting go, the slash (5), four of follow-through. The feet stand on row 172. Below: the crescent, 9 cells of 176×256 at y 880; the lightning burst, 7 cells of 96×96 at x 1584, y 880; a fork of lightning, 160×48 at x 1584, y 976 |

There is no walking animation. All heroes run at 168 world units per second.

### The five later sects

Each has `offline/assets/<key>.png` (hero sheet with its HUD portrait) and `<key>fx.png` (icons in the top row) for the keys `monk`, `duke`, `lotus`, `venom` and `frost`. Every size, cell, foot position and time is declared in `offline/src/sects/<key>.js`. All of it is PixelLab art; code adds only soft glows, thin rings and the thread of the effigy.

| Sect | Hero sheet | Size | Effect sheet | Size | Effects |
| --- | --- | --- | --- | --- | --- |
| Thiếu Lâm | `monk.png` | 1628×420 | `monkfx.png` | 1200×1497 | star ring, staff light, great staff, shock rings, torn ground, ginkgo leaves |
| Đoàn Thị | `duke.png` | 1254×450 | `dukefx.png` | 1200×798 | sword beams, great sword, camellias, shadow twin |
| Nga Mi | `lotus.png` | 1738×450 | `lotusfx.png` | 1872×712 | lotus, crystal bursts, falling swords, halo |
| Ngũ Độc | `venom.png` | 1210×440 | `venomfx.png` | 1248×816 | poison wind, snakes, ghost palm and its print, straw effigy, moths |
| Thúy Yên | `frost.png` | 1716×445 | `frostfx.png` | 1024×656 | ice crane, ice spikes, block of ice, snow, butterflies |

### Other characters

These come from larger illustrated sheets that are smoothly scaled down when loaded, so they have no fixed pixel grid. Heights are in world units, and widths follow the source picture.

| Character | Height |
| --- | --- |
| Sword hero | 38 standing, 33 to 38 in motion |
| Staff hero | 39 standing, 34 to 39 in motion |
| Elder / Herbalist / Smith | 36 / 35 / 37 |
| Mist fox / Brigand / Oni King | 22 / 31 / 56 |

### World

The ground is painted pixel by pixel, not built from tiles. The 64×64 terrain tile in the original art brief is not used.

| Item | Value |
| --- | --- |
| Playable area | 1536×704 world units (x −416 to 1120, y −352 to 352) |
| Painted ground | 2600×1440 px at 1 px per world unit, starting at x −960, y −720 |
| Paving stones | 13×12 world units each, including the joint |
| Pathfinding grid | 8×8 world units |
| Bridge | 132×56 world units |

Prop sizes are height × width in world units.

| Group | Sizes |
| --- | --- |
| Buildings | Hall 91×121, stall 60×74, forge 65×79, gate 80×98, tent 67×76 |
| Trees | Bloom 79×89, pine 67×92, willow 86×76, cedar 61×39, bamboo 55×45 |
| Plants and rocks | Bush 17×24, lotus 15×20, rock 24×31 |
| Objects | Well 45×46, stone lantern 33×20, lamp 50×28, tea table 28×40, stele 37×34, cart 36×50, training dummy 38×30, sign 23×17 |

Bloom, pine, cedar, bamboo, bush, lotus and rock vary from 84% to 114% of the listed size unless the map sets a scale.

### Adding matching art

- Draw spear hero frames on a 64×64 canvas with hard edges, a dark outline and the feet near the bottom centre.
- Keep the 86×83 cell and the foot position at (43, 73). For the flame spear warrior the cell is 84×89 and the foot (42, 76). For the palm hero the cell is 61×73 and the foot (31, 66). For the Võ Đang hero the cell is 78×87 and the foot (39, 74). If either changes, update `lancers` and the sheet's regions in `offline/src/atlas.js`, and the numbers in `web/test/vite.test.js`.

### Connecting PixelLab

PixelLab can generate new character sprites from Claude Code through its MCP server. You only need it to make art, not to run the game. Run this in a terminal, replacing `YOUR_PIXELLAB_TOKEN` with the token from your [PixelLab](https://www.pixellab.ai) account.

```sh
claude mcp add --scope user --transport http pixellab https://api.pixellab.ai/mcp --header "Authorization: Bearer YOUR_PIXELLAB_TOKEN"
```

Run `claude mcp list` to check that `pixellab` is connected, then start a new Claude Code session to use its tools. Generating art spends PixelLab generations.

The token is saved in your own Claude Code settings, outside this repository. Never commit it.

## Original edition

![The original edition at the village hall and river bridge](docs/village.webp)

[Download the source ZIP](https://github.com/HuyCam/kiemthepixel/archive/refs/heads/main.zip), extract it, and open **index.html** in a modern browser. Keep the src directory and stylesheet next to it. There are no packages or assets to install.

- Press **J** or tap the quest card to approach Elder Trúc. Once the conversation opens, choose the next objective to follow it, or leave to explore on your own.
- Press **Esc** or choose **Cài đặt** in the bottom right, then **English** to switch languages.
- Press **K** in the village to try Thương Thiên Vương (heavenly spear), Thương Thiên Nhẫn (flame spear), Cái Bang Chưởng Pháp (dragon palms), Võ Đang (sword energy), or one of five later sects: Thiếu Lâm (Shaolin staff), Đoàn Thị (Dali finger swords), Nga Mi (Emei), Ngũ Độc (Five Poisons) or Thúy Yên (Emerald Smoke ice). Each changes your basic attack. The heavenly spear can strike several foes at once. The staff turns Lotus into a heal as well as an attack. The flame spear has its own skills: from level 12 its lotus stores damage and explodes, and at level 15 **R** has two forms to choose from in the village.
- In the same panel, press **Q**, **W**, **E** or **R** under a skill to put it on that key. Two skills trade places if the key is taken. Each discipline remembers its own layout. Attacks lead with the skill on **Q**, and auto-training uses all four.
- The highest level is 120. Thương Thiên Vương has only its basic attack until level 70, then learns 7 skills, one point per rank. Its other keys stay empty until you fill them:

| Level | Skill | Ranks | Kind | Effect |
| --- | --- | --- | --- | --- |
| 70 | Thiên Vương Chiến Ý | 20 | Buff | Attack and critical chance for 30 s |
| 80 | Thiên Canh Chiến Khí | 20 | Passive | Critical chance, and hits may restore 2% health |
| 90 | Truy Tinh Trục Nguyệt | 20 | Active | 5 rapid thrusts ahead |
| 100 | Huyết Chiến Bát Phương | 10 | Passive | Attack, critical chance and health |
| 110 | Bôn Lôi Toàn Long Thương | 10 | Active | 10 blows to all sides, 80% less damage taken meanwhile |
| 120 | Hoành Hành Vô Kỵ | 10 | Buff | Less damage taken for 8 s |
| 120 | Thiên Binh Vạn Mã | 10 | Active | 4 golden warriors and 4 iron horsemen charge ahead, each striking every foe in the lane |

The skills, their levels and top ranks follow the spear path of Kiếm Thế, except Thiên Binh Vạn Mã, which is this game's own; the numbers are this game's own and sit in `heaven` and `gift` in `offline/src/game.js`. `offline/src/king.js` draws their effects.
- Cái Bang Chưởng Pháp fights bare-handed. It learns 8 skills from level 20, one point per rank. The three active ones start on **W**, **E** and **R**:

| Level | Skill | Ranks | Kind | Effect |
| --- | --- | --- | --- | --- |
| 20 | Cái Bang Chưởng Pháp | 10 | Passive | Attack and critical chance |
| 50 | Kháng Long Hữu Hối | 20 | Active | A dragon coils around you for 0.4 s, then flies ahead and strikes every foe in its way as it reaches them |
| 60 | Thời Thừa Lục Long | 10 | Active | Six dragons strike and paralyse nearby foes. The Oni King is not paralysed |
| 80 | Tiềm Long Tại Uyên | 20 | Passive | Dodge, a chance to burn, and a faster basic attack |
| 90 | Phi Long Tại Thiên | 20 | Active | A dragon falls on the target and strikes the area 4 times |
| 100 | Giáng Long Chưởng | 10 | Passive | Attack, and health recovers sooner after a wound |
| 110 | Trảo Long Công | 10 | Passive | Longer paralysis, attack and defense |
| 120 | Triệt Y Thập Bát Điệp | 10 | Passive | May throw an attacker back. The Oni King stands firm |

These also follow Kiếm Thế in name, level and top rank; the numbers are this game's own and sit in `palms` and `gift` in `offline/src/game.js`.
- Võ Đang fights from afar with sword energy. It learns 6 skills from level 50, one point per rank. Vô Ngã Vô Kiếm, Thuần Dương Vô Cực and Thiên Địa Vô Cực start on **W**, **E** and **R**; put Nhân Kiếm Hợp Nhất and Vạn Kiếm Quy Tông on a key yourself:

| Level | Skill | Ranks | Kind | Effect |
| --- | --- | --- | --- | --- |
| 50 | Vô Ngã Vô Kiếm | 20 | Active | Two sword waves cross on the target and strike a small area twice |
| 60 | Thuần Dương Vô Cực | 10 | Buff | For 15 s mana pays 33% to 60% of the damage taken, as long as it lasts |
| 90 | Thiên Địa Vô Cực | 20 | Active | A yin-yang circle strikes a wide area at the target twice |
| 90 | Nhân Kiếm Hợp Nhất | 20 | Active | The sword becomes the swordsman: a giant spirit of the hero mirrors 3 crescent slashes with lightning, about half a second apart. Each strikes everyone within reach except those behind him |
| 110 | Võ Đang Cửu Dương | 10 | Passive | Hits may stun for 1 s, and attack grows with maximum mana. The Oni King is not stunned |
| 120 | Vạn Kiếm Quy Tông | 10 | Active | Swords rain on a wide area at the target, 10 hits |

These also follow Kiếm Thế in name, level and top rank; the numbers are this game's own and sit in `swords` and `gift` in `offline/src/game.js`.
- The five later sects have only their basic attack until level 90. Each skill is learned with 1 point, and each further rank adds 5% power. The names, levels and top ranks follow Kiếm Thế; the numbers are this game's own and sit in `sects` and `gift` in `offline/src/game.js`. Thiếu Lâm starts with **W** and **E** filled, Đoàn Thị, Nga Mi and Ngũ Độc with **W**, **E** and **R**, Thúy Yên with **W** and **E**. A boss is never stunned, frozen, pulled, pushed, slowed or held.

| Sect | Level | Skill | Ranks | Kind | Effect |
| --- | --- | --- | --- | --- | --- |
| Thiếu Lâm | 90 | Thất Tinh La Sát Côn | 20 | Active | Spins around you as you move, 5 blows |
| | 100 | Vô Tướng Thần Công | 10 | Passive | Attack, health and defense |
| | 110 | Túy Bát Tiên Côn | 10 | Active | Drags foes in reach to you, then one blow that stuns |
| | 120 | Phong Ma Côn Pháp | 10 | Passive | Shaolin skills recover sooner, critical chance |
| Đoàn Thị | 90 | Lục Mạch Thần Kiếm | 20 | Active | 6 piercing beams one after another. A hit stores a Sơ Ảnh |
| | 100 | Đoàn Gia Khí Kiếm | 10 | Passive | Attack and critical chance |
| | 110 | Kinh Thiên Nhất Kiếm | 10 | Active | One wide beam that pushes foes back. A hit stores a Sơ Ảnh |
| | 120 | Ám Hương | 1 | Passive | Basic attacks may store a Sơ Ảnh |
| | 120 | Sơ Ảnh | 9 | Active | Spends one of at most 3 stored charges: your shadow strikes the target |
| Nga Mi | 90 | Phong Sương Toái Ảnh | 20 | Active | 3 blows on the area at the target |
| | 100 | Vạn Phật Quy Tông | 10 | Passive | Attack and critical chance |
| | 110 | Phật Quang Chiến Khí | 10 | Buff | 20 s of attack and health recovery for you and allies nearby |
| | 110 | Kiếm Ảnh Phật Quang | 10 | Active | 4 blows around you; each that hits heals you |
| | 120 | Diệp Để Tàng Hoa | 10 | Passive | Wider reach and area for active Nga Mi skills |
| Ngũ Độc | 90 | Âm Phong Thực Cốt | 20 | Active | A gust ahead, 2 blows, poisons for 4 s |
| | 100 | Đoạn Cân Hủ Cốt | 10 | Passive | Attack and poison damage |
| | 110 | Hóa Cốt Miên Chưởng | 10 | Active | Poisons an area and marks: a marked foe is hurt as it moves |
| | 120 | Lý Đại Đào Cương | 10 | Active | Holds a foe and raises a straw effigy: part of each wound you deal near it is felt again by that foe |
| Thúy Yên | 90 | Băng Tâm Tiên Tử | 20 | Active | A wave of ice that pierces and slows |
| | 100 | Phù Vân Tán Tuyết | 10 | Passive | Attack and critical chance |
| | 110 | Thập Diện Mai Phục | 10 | Buff | Hides you and allies for 6 s with more attack; kills add time |
| | 120 | Băng Tâm Ngọc Lăng | 10 | Passive | A wound may burst into ice that freezes those around |

- Step out of red circles before enemies strike. After the final story objective you can hunt repeatable bounties and improve your equipment at the forge.

Progress saves locally every four seconds and when the page is hidden or closed. Browser storage for local files varies. For a consistent save location, use the same browser and server address each time. Moving between a local file and a hosted page starts a separate save.

To serve this edition from an address instead of opening the file, run `npm run start:classic`, which needs no packages. It uses port 8080, like `npm start`, so run one at a time or set PORT.

The game pauses while a panel is open.

## Controls

| Input | Action |
| --- | --- |
| Click or tap | Run, talk to an NPC or engage a target |
| Arrow keys | Run manually and cancel guided movement |
| F | Approach the nearest NPC or enemy |
| J | Follow or stop the current quest objective |
| Q or Space | Basic attack, or the skill you put on Q |
| W / E / R | Piercing wave, Lotus, Dragon call, or whatever you put there |
| H | Use a healing potion |
| G | Use a mana potion. A Liên in the village sells both kinds for 12 silver each |
| Z | Toggle auto-training or stop guided combat |
| B / C | Inspect stats, equip or sell gear |
| K | Change discipline in town, spend skill points and choose the key of each skill |
| M | Open the world map and select a destination |
| T | Recall to the village |
| Enter | Journal |
| Esc | Close a panel or open settings |

## Original edition architecture

The client uses classic JavaScript files and the Canvas 2D API. The game draws the scenery, character frames, items and skill effects in code. The WebP above is an illustration rendered by the game code and is never loaded during play.

| Source | Responsibility |
| --- | --- |
| src/world.js | Terrain geometry, static obstacles and navigation graph |
| src/game.js | Fixed-step simulation, combat, rewards, quests and saves |
| src/paint.js, src/terrain.js, src/scenery.js | Pixel drawing primitives, cached terrain and props |
| src/actors.js, src/icons.js | Character animation frames and interface art |
| src/view.js | Camera, depth ordering, effects, maps and hit testing |
| src/client.js, index.html, style.css | HUD, input, translation and local storage |
| server.js | Static server with a file allowlist |

The simulation advances at 20 ticks per second.

## Tests

Run `npm install` once, then run every edition's tests.

```sh
npm test
```

The tests exercise reachability, campaigns for every discipline, respawns, inventory, shared rewards, save restoration and the file server. They start the Vite edition and check its sprites. [game-context/tests.md](game-context/tests.md) says which file covers what.
