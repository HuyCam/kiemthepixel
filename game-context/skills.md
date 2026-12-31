# Skills

[Back to the index](README.md)

Player-facing tables with levels and effects are in the [main README](../README.md#original-edition). This file links each skill to its code. All numbers are at the top of `offline/src/game.js`.

## Disciplines

A discipline is `p.school`, the index in `schools`.

| School | Name | Costume and sheet | Own skill list | Effects drawn in | Icon letters |
| --- | --- | --- | --- | --- | --- |
| 0 | Kiếm (Sword) | `hero`: `cast.png`, `moves.png` | Shared four | `view.js` | `s` |
| 1 | Thương Thiên Vương (Heavenly King Spear) | `spear`: `general.png` | `heaven` | `king.js` | `k` |
| 2 | Trượng (Staff) | `staff`: `cast.png`, `moves.png` | Shared four | `view.js` | `s` |
| 3 | Thương Thiên Nhẫn (Flame Spear) | `flame`: `ember.png` | `embers`, `forms` | `view.js`, `flame.js`, `aura.js` | `f` |
| 4 | Cái Bang Chưởng Pháp (Beggars' Sect Palms) | `palm`: `palm.png` | `palms` | `dragon.js` | `p` |
| 5 | Võ Đang (Wudang) | `sage`: `sage.png` | `swords` | `sword.js` | `w` |
| 6 | Thiếu Lâm (Shaolin) | `monk`: `monk.png` | `sects[6]` | `sects/monk.js` | `a:monk:` |
| 7 | Đoàn Thị (Dali Duan) | `duke`: `duke.png` | `sects[7]` | `sects/duke.js` | `a:duke:` |
| 8 | Nga Mi (Emei) | `lotus`: `lotus.png` | `sects[8]` | `sects/lotus.js` | `a:lotus:` |
| 9 | Ngũ Độc (Five Poisons) | `venom`: `venom.png` | `sects[9]` | `sects/venom.js` | `a:venom:` |
| 10 | Thúy Yên (Emerald Smoke) | `frost`: `frost.png` | `sects[10]` | `sects/frost.js` | `a:frost:` |

## Ids

Every skill has one global id. Cooldowns (`p.cd`), key layouts (`binds`) and events (`i`) all use it.

| Ids | List | Ranks saved in |
| --- | --- | --- |
| 0–3 | `skills` (schools 0 and 2), or `embers` and `forms` (school 3). Id 0 is the basic attack of every school | `p.ranks` |
| 4–10 | `heaven`, from `first` = 4 | `p.heaven` |
| 11–18 | `palms`, from `VK.den` = 11 | `p.palms` |
| 19–24 | `swords`, from `VK.sworn` = 19 | `p.swords` |
| 40–49, 50–59, 60–69, 70–79, 80–89 | One block of ten for each later sect, from `sects[school].first` | `p.arts[key]` |

Ids 25–39 are free, so the older lists can grow. A later sect's list can grow to ten without moving another.

Write `VK.den + k` and `VK.sworn + k`, not the plain number. Some code for the heavenly spear does use plain ids (`e.i === 10`, `e.i - 4`).

**Adding to a list moves the ids behind it.** Saved keys hold global ids:

- A skill added at the end of `swords` moves nothing, since that list is last.
- A skill added at the end of `heaven` or `palms` raises `den` or `sworn`. The saved keys of the later disciplines would then point at the wrong skills, so `refit` must also convert `binds`.

**Icons hold eight path skills at most.** The icon name takes one digit, and cell 8 of the sheet is the basic attack. A ninth skill in one list needs a change in `icons.js`. `palms` already has eight.

## Kinds of skill

The fields of a skill decide what it is:

| Has | Kind | Runs through |
| --- | --- | --- |
| `power` | Active | See below |
| `time` and `state` | Buff for everyone near, stored in `p[state]` and `p[state + 'Rank']` | `unleash` |
| Neither | Passive. It cannot go on a key. Its effect is read from `gift` wherever it matters | `stats`, `strike`, `wound`… |

## How a blow is delivered

`press` checks and queues, `use` pays and dispatches, and then one of these lands the blows:

| Way | State | Used for |
| --- | --- | --- |
| At once | None | Basic attacks, shared skills, flame skills, Thời Thừa Lục Long |
| `chainStep` | `p.chain` | Rapid blows around or ahead of the hero: `hits`, `every`, `around` |
| `hostStep` | `p.hosts` | The golden army: `lane`, and the `army` formation |
| `dragonStep`, `sweep` | `p.dragons` | Slashes from wherever the hero stands: `delay`, `every`, `hits`. `sweep` is the least cosine to the aim, so −0.2 means all but those behind |
| `dragonStep`, `area` | `p.dragons` | Blows on the spot that was aimed at: `delay`, `every`, `hits`, `area` |
| `dragonStep`, otherwise | `p.dragons` | A dragon that coils for `wind` seconds, then flies down a `lane` at `pace` |
| `lotusStep` | `game.lotuses` | The flame lotus: stores damage, then explodes |

| `actStep` | `p.acts` | The later sects: `delay`, `every`, `hits`, and by shape `beam`, `area`, `cone`, `pace` or all round |

Death and a change of discipline clear `chain`, `hosts` and `dragons`, and for the later sects `acts`, `effigy` and stored shadows (`lapse`).

## Shared skills: Kiếm and Trượng

The Võ học panel (K) has no tabs for these two (`retired` in `web/client.js`), and they are not battle heroes: the user dropped them. A new hero starts as Thương Thiên Nhẫn, the only one there with skills from level 1. A hero who is Kiếm or Trượng still sees his own skills there.

| Id | Skill | Notes |
| --- | --- | --- |
| 0 | Basic attack | Name, range and damage come from `schools` |
| 1 | Lưu Tinh | Pierces along a line |
| 2 | Liên Hoa | Around the hero. The staff also heals 15% |
| 3 | Long Ngâm | Around the hero, larger |

## Thương Thiên Vương: `heaven`

| k | Id | Skill | Kind | Rule | Picture |
| --- | --- | --- | --- | --- | --- |
| – | 0 | Liệt Hỏa Thương | Basic | `use`, frontal arc | `king.thrust` |
| 0 | 4 | Thiên Vương Chiến Ý | Buff `zeal` | `unleash`, `might` | `king.ground`, `spirit`, `pillars`, `back` |
| 1 | 5 | Thiên Canh Chiến Khí | Passive | `gift.keen`, `gift.mend` in `hurt` | None |
| 2 | 6 | Truy Tinh Trục Nguyệt | Active | `chainStep`, ahead | `king.draw` |
| 3 | 7 | Huyết Chiến Bát Phương | Passive | `gift.war*` in `stats` | None |
| 4 | 8 | Bôn Lôi Toàn Long Thương | Active | `chainStep`, `around` | `king.ground`, `draw` |
| 5 | 9 | Hoành Hành Vô Kỵ | Buff `march` | `unleash`, `wound` | `king.ground`, `buffs` (the bell) |
| 6 | 10 | Thiên Binh Vạn Mã | Active | `hostStep`, `army`, `ranAt` | `king.host` |

Only the basic attack starts on a key. The other three keys are empty (`null`).

## Thương Thiên Nhẫn: `embers`, `forms`

| Id | Skill | Rule | Picture |
| --- | --- | --- | --- |
| 0 | Vân Long Kích | `use`, frontal arc | `flame.thrust` |
| 1 | Thôi Sơn Điền Hải | `use`, a line that pushes back; five lines at rank 5 (`fan`) | `wave` in `view.js` |
| 2 | Hỏa Liên Phần Hoa | `use`; attack buff `blaze`; a lotus from level 12 | `aura.js`; `flame.explode` for the explosion |
| 3, form 0 | Ma Diễm Phá Không | `use`, area at the target | `crater`, `demon`, `pyre` in `view.js` |
| 3, form 1 | Liệt Hỏa Phần Tâm | `use`, one target | `skyspear`, `scorch` in `view.js` |

In a siege battle R is Thương Thiên Kiếm Vũ (id 96, `siege/kits/flame.js` and `flame-art.js`; his own frames for it in `assets/emberstorm.png`) in place of Ma Diễm Phá Không. After the dragon lance lands it stays planted for 3 seconds (`assets/skystake.png`), tilted at the landing angle with a level dirt pile, then fades; the blow itself still ends with the rules.

`p.form` chooses the form of id 3. Two passives open by level alone, without ranks: `reaver` (Lệ Ma Đoạt Hồn, level 3) and `bloom` (Hỏa Liên Phần Thiên, level 12).

## Cái Bang Chưởng Pháp: `palms`

| k | Id | Skill | Kind | Rule | Picture |
| --- | --- | --- | --- | --- | --- |
| – | 0 | Khai Sơn Chưởng | Basic | `use`, frontal arc | `dragon.draw` |
| 0 | 11 | Cái Bang Chưởng Pháp | Passive | `gift.fist*` in `stats` | None |
| 1 | 12 | Kháng Long Hữu Hối | Active, key W | `dragonStep`, coil then lane | `dragon.coil`, `draw` |
| 2 | 13 | Thời Thừa Lục Long | Active, key E | `palm`, at once, stuns | `dragon.ground`, `draw` |
| 3 | 14 | Tiềm Long Tại Uyên | Passive | `gift.dodge`, `kindle`, `haste` | `dodge` text, `flame.burning` |
| 4 | 15 | Phi Long Tại Thiên | Active, key R | `dragonStep`, `area` | `dragon.ground`, `draw` |
| 5 | 16 | Giáng Long Chưởng | Passive | `gift.force`, `calm` | None |
| 6 | 17 | Trảo Long Công | Passive | `gift.claw`, `clawDef`, `grip` | None |
| 7 | 18 | Triệt Y Thập Bát Điệp | Passive | `gift.repel` in `wound` | `dragon.repel` |

## Võ Đang: `swords`

| k | Id | Skill | Kind | Rule | Picture in `sword.js` |
| --- | --- | --- | --- | --- | --- |
| – | 0 | Kiếm Khí | Basic, ranged | `use`, one target | `pieces`, `draw` |
| 0 | 19 | Vô Ngã Vô Kiếm | Active, key W | `dragonStep`, `area` | `pieces` |
| 1 | 20 | Thuần Dương Vô Cực | Buff `ward`, key E | `unleash`, `wound` | `shield` |
| 2 | 21 | Thiên Địa Vô Cực | Active, key R | `dragonStep`, `area` | `ground`, `pieces` |
| 3 | 22 | Võ Đang Cửu Dương | Passive | `gift.jolt` in `strike`, `gift.inner` in `stats` | `stunned` |
| 4 | 23 | Vạn Kiếm Quy Tông | Active | `dragonStep`, `area` | `ground`, `pieces` |
| 5 | 24 | Nhân Kiếm Hợp Nhất | Active | `dragonStep`, `sweep`; sends `slash` | `spirit`, `crescent`, `thunder`, `mirrored` |

In the Nhân Kiếm battle set, each slash also releases a ground wave from its own position after 0.09 seconds. The cast angle stays fixed. `battle.qi` in `siege/heroes.js` supplies the moving rim to `qiStep` and `sword.pieces`. The three waves reach about 327, 341 and 371 units. A foe struck by the original 120-unit sweep cannot take another hit from that same wave. Adventure keeps the original sweep alone.

Nhân Kiếm Hợp Nhất was added last, so its place in the list differs from its level. Panels sort by level, but ids do not. `mirrored` gives the hero his own strike pose for each slash. The spirit follows the hero, and `view.js` moves the lightning with the foes.

## The five later sects: `sects`

One table in `game.js`, keyed by school: `key`, `first`, `keys` (the default layout; `null` is empty, and these schools may leave any key empty), `arc` and `def` for the basic attack, and `skills`. The table in the [main README](../README.md#original-edition) gives each skill. The kind of a skill follows its fields: `power` or `effigy` is used, `time` is a buff, `gives` is a passive returning numbers from `gift`, and `chance` (Ám Hương) and `shatter` (Băng Tâm Ngọc Lăng) are read with `knows`.

| What | Where |
| --- | --- |
| Cast, buffs, effigy | `sectSkill` |
| Delayed and repeated blows | `actStep` |
| Poison, mark, stun, push, slow | `afflict`, then `enemyStep` |
| Echo from the effigy | `hurt` (never echoes an echo) |
| Stored shadows | `charge` |
| Ice burst | `shatter`, from `wound` |
| Hidden heroes | `enemyStep` leaves them out of its targets |

Foe states (`venom`, `slow`, `mark`, `held`, `frozen`) are cleared on respawn in `enemyStep`. Poison, like burn, keeps ticking after its hero goes home.

Their pictures live in `offline/src/sects/`, one file each, registered with `VK.addSect`. The top of that folder's `registry.js` and any sect file show the fields.

In a siege battle Ngũ Độc's R is Ngũ Độc Triều Tông (id 32, `siege/kits/venom.js` and `venom-art.js`): five blows from scorpion, centipede, toad, gecko and last a giant cobra, drawn from `assets/ngudoc.png`. All four charge one way, away from the hero; each arrives as its blow lands (`delay + every × n`).

## What a drawing file offers

`king`, `dragon` and `sword` share a pattern, which `view.js` calls:

| Function | Purpose |
| --- | --- |
| `ground(g, t, e)` | Marks under the characters |
| `draw(g, t, e)` | Light above the characters |
| `pieces(g, t, e)` (sword), `host`, `pillars` (king) | List of `{y, draw}` sorted among the characters |
| `lasts[k]` | Seconds the effect stays. It must outlast the last blow, or the picture vanishes too soon |

`e` is the `cast` event plus `start` and `duration`. The first frame can come slightly before `start`, so age must never go below 0. Shared behaviour to know in `View.event`: `spear` marks casts that show the strike pose, `pose` is how long it lasts, and `flurry` repeats it for each blow.
