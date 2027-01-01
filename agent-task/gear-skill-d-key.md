# Task: gear skills on the D key

Status: not started (31 December 2026). Do `boss-gear-drops.md` first. Read `CLAUDE.md` first and follow it.

## Goal

New gear gives more than stats: it unlocks a skill with its own animation, cast with D.

## Decided by the user

- The skills are shared by all heroes.
- As players earn more gear, they pick which one to bring to the next battle.

## Draft design: get the user's yes before building

One skill per gear slot, unlocked by the first Hàn Thiết or better piece in that slot. Better gear makes it stronger.

| Slot | Skill idea |
| --- | --- |
| Robe | A golden shield that absorbs damage and pushes raiders back |
| Weapon | A wave of sword energy down the road |
| Charm | A burst that heals the hero and nearby soldiers |

The choice is made on the hero screen, stays fixed during the battle and is remembered.

## Steps

1. Study how battle skills, the skill bar and the hero screen work today.
2. Confirm the design with the user.
3. Add the D slot, the choice and the shield skill, with stand-in art. **Stop here so the user can try it.**
4. After their yes, add the weapon and charm skills.
5. Propose the final art. The estimate is about 75 PixelLab generations in all, not approved yet.
6. Test, then update the notes in `game-context/` and `target-game-info/`.

## Animation: draft, show the user first

**For all three:** chunky pixels with hard edges, Chinese wuxia. No Western shields, crosses or armour. The hero is about 31 units tall; sizes below are against him. Each effect must read in a crowd, work for all nine heroes and look right in every direction. The hero uses his own existing casting pose. Damage and healing land at the moment the picture shows them. With reduced motion on, drop the sparks and shaking.

### Robe: golden shield

Feeling: heavy, calm, protective, like a temple bell.

1. **Gather (0 to 0.2 s):** gold specks are drawn in from around the hero to his chest.
2. **Burst (0.2 to 0.45 s):** a half-dome of see-through gold light snaps open, about twice his height. A flat gold ring races along the ground to about four times his height. Raiders are pushed as the ring reaches them, kicking up dust at their feet.
3. **Hold (while the shield lasts):** the dome is faint so the hero stays clear. Ancient cloud patterns drift slowly around it, and a glint passes over it about once a second.
4. **Struck:** a small bright ripple where the blow lands. As the shield weakens, cracks of light spread and the gold dims.
5. **End (0.3 s):** it breaks into flat golden shards that fall and fade. If time runs out, it thins into rising specks instead.

Colours: deep gold edge, warm yellow body, near-white glints.

### Weapon: wave of sword energy

Feeling: fast and sharp, one clean cut.

1. **Wind-up (0 to 0.2 s):** thin streaks of pale light gather along the hero's weapon side, and the ground glows at his feet.
2. **Release (0.2 s):** a white flash, and a crescent of energy leaves him, curved side forward and about as tall as he is.
3. **Travel (0.2 to 0.8 s):** it races along the ground and grows to about twice his height. It leaves a scored line of light and thrown dust, with two fainter copies trailing behind.
4. **Hit:** each raider gets a small white slash and sparks flying the way the wave goes, at the moment it passes. It cuts through and carries on.
5. **End (0.25 s):** the crescent thins, splits into streaks and vanishes; the scored line fades last.

Colours: white core, pale jade body, teal edge.

### Charm: healing burst

Feeling: gentle and alive, the opposite of the wave.

1. **Rise (0 to 0.3 s):** a round jade charm appears above the hero's head and turns once, glowing brighter.
2. **Burst (0.3 to 0.6 s):** it opens like a lotus. A soft ring of jade light spreads along the ground to about five times his height.
3. **Heal (as the ring reaches each one):** petals and small lights rise around the hero and each soldier for about half a second, with a brief glow at their feet. Raiders get no effect.
4. **End (0.4 s):** the last petals drift up and fade. No smoke, no flash.

Colours: jade green, pale mint, a little gold in the middle of the lotus.

### Icons

One 64 × 64 icon each, in the style of the existing skill icons: a golden dome, a jade crescent, an open lotus around a round charm.

## Watch out

- Several places assume exactly five battle skills. C must keep working as it does now, also on small screens.
- Every battle skill belongs to one hero's set today; these belong to gear.
- Old saves must still load.
- With no skill unlocked, the bar looks as it does today.
- Don't change the heroes' existing skills, damage, range, cooldowns or keys.

## Test

Automatic tests:

- **Existing keys:** Q, W, E, R and C do the same as before for all nine heroes, with and without a D skill. The bag still opens with B.
- **D key:** it casts the chosen skill for all nine heroes. It does nothing with no skill unlocked, too little mana or while cooling down.
- **Unlocking:** each slot unlocks only its own skill, plain gear unlocks none, and a higher tier makes the skill stronger.
- **Choice:** it survives a reload and can't change during a battle. A saved choice that isn't unlocked is ignored.
- **Shield:** it absorbs the stated amount, then breaks. It pushes raiders but not bosses, and never into walls.
- **Wave:** it hits each raider once, only on its path, at the time the picture reaches it.
- **Healing:** it heals the hero and nearby soldiers, never above full health, and never raiders.
- **Ending:** every effect stops when the hero falls, the battle restarts or the hero changes.
- **Saves:** old and damaged saves load, and the old adventure's keys and save are unchanged.
- **Crowd:** 500 raiders on screen stay within the existing speed test.

By hand in the game:

- Cast each skill left, right, up and down, against one raider, a packed crowd and a boss.
- Check the skill bar on a wide screen and a phone-sized one, and tap D by touch.
- Film each skill frame by frame and send the user the picture before asking for approval.

- All checks in `CLAUDE.md` pass: tests, build and golden check, before and after copying in.

## Done when

The user has tried and approved all three skills, all checks in `CLAUDE.md` pass, and the user has a short report with the cost. Don't commit unless the user asks.
