# Assets

[Back to the index](README.md)

All sheets are PNG files in `offline/assets/`. Exact cell sizes, foot positions and animation speeds are in the [main README](../README.md#pixel-configuration). Siege skill clips are mono WAV files in `offline/assets/sfx/heaven/` (Thương Thiên Vương), `offline/assets/sfx/nhan/` (Thương Thiên Nhẫn), `offline/assets/sfx/monk/` (Thiếu Lâm) and `offline/assets/sfx/venom/` (Ngũ Độc), each with `SOURCES.txt` naming the Pixabay recordings. `web/sfx.js` plays them in dev mode; `effect` in `web/client.js` still makes the beeps. A production build holds none of the clips. `docs/` holds pictures for the README only. `cursor-arrow.png` and `cursor-sword.png` (32×32, tip at (1,1), with `-2x` copies) are the mouse pointers, not sheets: `offline/style.css` names them, and `aim` in `web/client.js` puts the sword on over a foe.

## How a sheet reaches the screen

1. `web/sheets.js` imports the PNG and adds it to `VK.sheets`.
2. `regions` in `offline/src/atlas.js` registers it. The outer key is the sheet id. Each inner key names a rectangle as `[left, top, right, bottom, anchor x]`.
3. `loadArt` loads every sheet in `regions` before the game starts. One missing file stops the start with an error.
4. Drawing code calls `VK.art`:

| Call | For |
| --- | --- |
| `art.stamp(g, sheet, sx, sy, w, h, u, v, x, y, flip)` | One cell of a pixel sheet. The pivot (`u`, `v`) lands on (`x`, `y`). One sprite pixel is 0.75 world units |
| `art.figure(...)` | A hero, villager or enemy with its animation |
| `art.object(...)` | A map prop |
| `art.paint(...)` | A named rectangle, scaled smoothly to a height |
| `art.fire(...)` | One flame of `fire.png` |
| `art.heading(angle, previous)` | Direction 0 to 7, clockwise from east |

## Two kinds of art

- **Pixel sheets** have a fixed cell grid and hard edges, and are drawn with `stamp`. Every pixel is fully opaque or fully transparent in the hero sheets; keep new art that way.
- **Illustrated sheets** (`cast`, `places`, `garden`, `moves`, `extras`) are large pictures scaled down smoothly when first used, with a dark rim added. Their cells are uneven rectangles listed in `regions`.

## Hero sheets

Five drawn rows; the other three directions are mirrored. The row order differs per sheet: `ways` in `lancers` (`atlas.js`) maps headings to `[row, mirror]`.

| Sheet | Size | Hero | Columns |
| --- | --- | --- | --- |
| `general.png` | 1720×515 | Thương Thiên Vương | 8 standing, 6 running, 6 thrust |
| `ember.png` | 1848×545 | Thương Thiên Nhẫn | 8 standing, 8 running, 6 thrust |
| `palm.png` | 1342×465 | Cái Bang | 8 standing, 8 running, 6 strike |
| `sage.png` | 1716×535 | Võ Đang | 8 standing, 8 running, 6 slash |

Each also holds the 100×100 HUD portrait below the rows. `run` in `lancers` gives the true length of each running loop, because some rows repeat frames.

## Effect sheets

| Sheet | Size | Content | Used by |
| --- | --- | --- | --- |
| `kingfx.png` | 896×644 | Icons; thunder dragon ring, bolts, spear of light, star flash | `king.js`, `icons.js` |
| `heaven.png` | 1152×488 | War spirit, trigram ring, light pillar, sparks, star streak | `king.js` |
| `guard.png` | 912×268 | Dragon ring and bell | `king.js` |
| `army.png` | 1152×640 | Golden horsemen and foot soldiers in three views | `king.js` |
| `flamefx.png` | 1760×404 | Icons; thrust, lotus explosion, small flames, lightning | `flame.js`, `aura.js`, `icons.js` |
| `aura.png` | 1512×268 | Fire, halo, lotus circle | `aura.js`, and `skyspear` in `view.js` |
| `fire.png` | 832×64 | One flame, 13 frames | `art.fire` |
| `demon.png` | 1336×320 | Fire demon and crater | `view.js` |
| `skyspear.png` | 1280×352 | Falling spear and blast | `view.js` |
| `skystake.png` | 180×206 | Planted dragon lance, head buried, two crescents showing, pivot (123,201) (dev mode only). Raw art in `../reference/r-spear/planted/` | `siege/kits/flame-art.js`, loaded by `web/sheets.js` |
| `palmfx.png` | 1440×532 | Icons; palm wind, bolts, circles, torn ground, shock rings | `dragon.js`, `icons.js` |
| `dragon.png` | 1792×976 | Emerald dragons: flying, rising, diving, leaving, coiling | `dragon.js` |
| `swordfx.png` | 1584×892 | Icons; yin-yang disc, circles, swords, waves, shield, bursts | `sword.js`, `icons.js` |
| `qiwave.png` | 1280×768 | Battle ground wave, 4×4 cells of 320×192, pivot (12,96), last cell blank | `sword.js`, registered in `siege/storm.js` |
| `mist.png` | 1856×1224 | Độc Vụ Trận: cells of 232, circle radius 113. Row 0: the pool, 8 frames. Rows 1–4: the rim, 32 turns of one seventh of a circle. Below: the icon, 64 px. Raw art and `pack.py` in `../reference/ngu-doc-mist/` | `siege/kits/venom-art.js` |
| `avatar.png` | 2560×1136 | Giant spirit, crescent, lightning for Nhân Kiếm Hợp Nhất | `sword.js` |
| `monkroar.png` | 1024×944 | Sư Tử Hống (dev mode only): 8 burst and 7 breaking-up frames of the golden dome (256×192), ground ring, cracked ground, flash, two stones, 8 dust frames, 16 small waves. Raw art and pack script in `../reference/monk-roar/` | `siege/kits/monk-art.js`, loaded by `web/sheets.js` |
| `monkpalm.png` | 768×384 | Như Lai Thần Chưởng (dev mode only): the Buddha 256×256 at (0,0), the golden palm with its lotus 192×240 at (256,0), the icon 64 px at (448,0), four 192×128 frames of the impact burst at y 256. Its dust, stones and cracked ground are cut from `monkroar.png`. Without either sheet the older palm made in code is drawn. Raw art, prompts and pack script in `../reference/nhu-lai/` | `siege/kits/monk-art.js`, loaded by `web/sheets.js` |
| `monkspin.png` | 1120×168 | Twenty PixelLab actor poses for Thất Tinh La Sát Côn at 112×84, foot (56,79). The skill effects continue to use `monkfx.png`. Sources and pose packing script are in `../reference/monk-staff-sweep/`. | `sects/monk.js` |
| `monkstance.png` | 600×325 | The Thiếu Lâm hero's stances when he casts a skill (dev mode only): cells of 60×65, foot (30,62), rows as `monk.png`; columns are three wind-up frames, the stance and its second frame, first for the palm stance, then for the roar. Raw art and pack script in `../reference/monk-stance/` | `sects/monk.js` (`VK.monkStance`), loaded by `web/sheets.js` |
| `monkrun.png` | 624×335 | The Thiếu Lâm hero's run (dev mode only; without it he runs as in `monk.png`): leaning forward, the staff low in both hands. Cells of 78×67, foot (39,62), rows as `monk.png`, 8 frames. Standing, attacks and stances are unchanged. Clips and pack script in `../reference/monk-run/` | `sects/monk.js` (`VK.monkRun`), loaded by `web/sheets.js` |

Cell positions are in the code: `parts` and `kinds` in `dragon.js`, `parts` in `sword.js`, and the `stamp` calls elsewhere.

## Sheets of the later sects

`monk`, `duke`, `lotus`, `venom` and `frost` each have `<key>.png` (hero) and `<key>fx.png` (icons in the top row, then effect cells). Their sizes and layout are declared only in `offline/src/sects/<key>.js`, which registers them with `art.register`; the hero rectangle is named `hero_<key>` so it cannot clash with a prop.

| Sect | Hero sheet | Size | Effect sheet | Size | Effects |
| --- | --- | --- | --- | --- | --- |
| Thiếu Lâm | `monk.png` | 1628×420 | `monkfx.png` | 1200×1497 | star ring, staff light, great staff, shock rings, torn ground, ginkgo leaves |
| Đoàn Thị | `duke.png` | 1254×450 | `dukefx.png` | 1200×798 | sword beams, great sword, camellias, shadow twin |
| Nga Mi | `lotus.png` | 1738×450 | `lotusfx.png` | 1872×712 | lotus, crystal bursts, falling swords, halo |
| Ngũ Độc | `venom.png` | 1210×440 | `venomfx.png` | 1248×816 | poison wind, snakes, ghost palm and its print, straw effigy, moths |
| Thúy Yên | `frost.png` | 1716×445 | `frostfx.png` | 1024×656 | ice crane, ice spikes, block of ice, snow, butterflies |

In a siege battle (dev mode only) Ngũ Độc's R, Ngũ Độc Triều Tông, has a sheet of its own, `ngudoc.png` (2048×1285): the five creatures (cobra and its bite, scorpion, centipede, toad, gecko), their venom, vapour, splashes, dust, ground ring and shadow, and the skill's icon. `siege/kits/venom-art.js` holds the cells and only moves, scales, fades and layers them; `web/sheets.js` loads it. Its raw art and pack script are in `../reference/ngu-doc/`.

Ba Cửa loads `clan-hall.png` only in dev mode. The intact and fallen sprites share their 324×227 canvas and stair anchor. `siege/hall-art.js` draws each pixel at 0.75 world units, the scale of most raiders. Eight guards use staggered PixelLab idle clips with stationary boots and spears. The guard, caped guard, courtyard banner and roof pennant each have 16 frames in the dev-only `clan-hall-idle.png` atlas. PixelLab charged four, four, three and three generations respectively. The raw frames, job IDs and packing script are in `../reference/hall-redesign/idle-sprites/`. The red maple and twisted pine use 20-frame PixelLab clips in the dev-only `clan-hall-wind.png` atlas. A short gust travels from southeast to northwest, then the trees return to their resting art. The roots keep their world anchors. The two calls cost five generations each. Source frames, job IDs and the packing script are in `../reference/hall-redesign/tree-wind/`. The base atlas contains teal banners, stone lanterns, a drum, weapon rack, crates, the paving emblem, red maples and a twisted pine. PixelLab charged 100 generations for the set and revisions. Raw art, prompts, receipts and packing scripts live in `../reference/hall-redesign/`.

The dev-only bandit sheet `raider-bandit.png` (576×96, GPT Image, sources in `../reference/bandit-frames/`) uses two costume rows and 48×48 cells facing left, anchor (24,46). Columns 1–6 run every 8.5 world units, 7 is ready, 8 warns, 9–10 split the existing blow and 11–12 show knockback then prone.

The breaker uses `raider-breaker.png` (192×96): cells of 48, feet anchor (24,46), facing left; columns are two runs, the blow and the fall, rows are two costumes. `raider-runner.png` is the exception at 288×96: four runs (from the user's `Phi-Tac-48.png`, shifted 4 pixels down to the same ground), then the blow and the fall, and its frames change every 13 world units covered rather than by the clock. The breaker uses row 0 only, because row 1 wears horns. `siege/draw-raiders.js` draws them (the breaker at 1 world unit a pixel, the others at 0.75) and keeps the tinted brigand where the sheets are absent; `web/sheets.js` loads them. The art is the owner's, from `../user-instruction-n-reference/Van-Kiem-Raiders/`. `raider-shield-guard.png`, `raider-archer-raider.png` and `raider-drummer.png` have the same layout (bash, shot and beat in the third column), two costumes each, all at 0.75. Arrows, the drum's ring and the gold marks on the drummed are code (`draw.js`).

## Illustrated sheets

| Sheet | Size | Content |
| --- | --- | --- |
| `cast.png` | 1254×1254 | Standing sword and staff heroes, villagers, enemies, two portraits |
| `moves.png` | 1536×1024 | Four moving poses each for the sword and staff heroes |
| `places.png` | 1262×1246 | Buildings, trees, rock, stone lantern, well |
| `garden.png` | 1254×1254 | Willow, cedar, lamp, tea table, cart and other props |
| `extras.png` | 1254×1254 | Gate, tent, sign, icons `s0`–`s3`, potion and auto |

Heights are in `pose` (characters) and `sizes` (props) in `atlas.js`.

## Icons

`icon(id)` in `icons.js` returns a canvas, and `iconURL` caches it as an image address.

| Id | Source |
| --- | --- |
| `k0`, `f1`, `p4`, `w5`… | Skill k in the top row of `kingfx`, `flamefx`, `palmfx`, `swordfx`: 64×64 px at x = 64 × k |
| `kb`, `pb`, `wb` | Basic attack, cell 8. The flame spear's basic attack is `f0` |
| `s0`–`s3`, `potion`, `auto` | `extras.png` |
| `elixir` | The potion with its reds turned blue in code |
| `portrait`, `portrait1`… | `face…` rectangle of the discipline |
| `a:key:k`, `a:key:b` | Icon of a later sect's skill, or its basic attack, from `<key>fx.png` |
| `w:key` | Weapon icon, drawn by the sect's file |
| Others (`bag`, `coin`, `spear`…) | Drawn in code |

`flamefx` cells 0–2 are the three skills, 3 and 4 the two forms, 5 `bloom`, 6 `reaver`.

## Raw art and prompts

Raw frames, prompts, PixelLab job ids and the scripts that pack sheets are kept **outside this repository**, in the owner's `../reference/` folder beside it. It may be missing on another machine; the game does not need it.

| Folder in `../reference/` | Made |
| --- | --- |
| `spear-general-64`, `spear-general-run`, `spear-general-test` | `general.png` |
| `ember-spear-warrior` | `ember.png` |
| `cai-bang` (with `dragons`) | `palm.png`, `dragon.png` |
| `vo-dang` (with `icons`, `effects`, `avatar`) | `sage.png`, `swordfx.png`, `avatar.png` |
| `r-warspirit`, `e-warcry`, `e-startrail` | `heaven.png` |
| `r-march` | `guard.png` |
| `e-army` | `army.png` |
| `ngu-doc` | `ngudoc.png` |
| `skill-art` (`king`, `flame`, `palm`) | `kingfx.png`, `flamefx.png`, `palmfx.png` |
| `e-aura`, `q-fire`, `r-inferno`, `r-spear` | `aura.png`, `fire.png`, `demon.png`, `skyspear.png` |
| `sects/<key>` (with `effects`) | `<key>.png`, `<key>fx.png` of the later sects |

Start with `notes.txt`, `prompts.txt` or `hero-notes.txt` in a folder. To change a sheet, change the raw art or its packing script and pack again; do not edit the packed PNG by hand. `vo-dang/storm` holds approved art for a planned skill, Kiếm Khí Tung Hoành, which is not in the game.

Ba Cửa’s middle road uses the dev-only `road-curbs.png` atlas for both edges. It packs 23 GPT-generated stones, grass tufts, white flower clusters and fallen leaves at two pixels per world unit. Originals, prompts and the packing script are in `../reference/road-curbs-gpt/`. The five curb tufts also have an 8-frame wind loop in the dev-only `grass-wind.png` atlas, 64×64 cells. They lean left with the same southeast gusts as the trees and are never mirrored. Ground pieces stay cached, so the tufts are drawn live. If the wind sheet is missing, the still tufts stay in the curb paint. Raw frames, prompts, job IDs and the packing script are in `../reference/curb-grass-wind/`.

Ba Cửa’s middle-road banks use the dev-only `field-grass.png` and `field-grass-wind.png` atlases. Six kinds, three clumps each, cover about 30% of the land on both banks for the full lane. The still sheet uses 48×48 cells; the wind sheet uses 64×64 cells and 8 frames, drawn at 0.5. The quiet tint is baked into the sheets. Gusts share the trees’ 7.5 s timing and southeast phase. The clumps are never mirrored. If a sheet is missing, today’s ground appears. Raw frames, prompts, job IDs and the packing scripts are in `../reference/field-grass/`.

Ba Cửa pines and willows use the dev-only `pine-wind.png` and `willow-wind.png` atlases. Each holds two kinds: a 16-frame steady loop and a 24-frame gust, 224×192 cells, drawn at 0.75. Gusts share the cedars’ 7.5 s timing and southeast-to-northwest phase. The trees are never mirrored. If a sheet is missing, the old pine and willow appear. Raw frames, prompts, job IDs and the packing script are in `../reference/pine-willow-wind/`.

The hidden Heavenly King skill uses the dev-only `heavenly-wind.png` atlas (1536×456): three gust loops, three gray cloud loops, and leaf and petal pieces. `siege/heavenly-wind.js` draws it. The storm clip is `offline/assets/sfx/heaven/storm.wav`. Raw frames, prompts, job IDs and `pack.py` are in `../reference/hidden-skill/wind/`.
