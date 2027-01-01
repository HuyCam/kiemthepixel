# Task: bosses drop gear, kept between stages

Status: put off until the user says so (31 December 2026). Read `CLAUDE.md` first and follow it.

## Goal

Beating a siege boss gives the hero a piece of gear, and the next battle starts with it on. Everything else still starts fresh each battle: level, skill points, Bạc, troops and buildings.

## Decided by the user

Bosses drop gear, and it is kept between stages.

## Draft rules: get the user's yes before building

1. Each boss gives one piece, once per battle.
2. It goes straight onto the hero's weakest slot. No bag, nothing to pick up.
3. Tier by stage: 1–3 Hàn Thiết, 4–6 Bích Thủy, 7–9 Tử Vân, 10–12 Thiên Long.
4. Once all slots have that tier, the weakest gains +1 instead, up to +5. A drop never makes gear worse.
5. All heroes share one set.
6. Gear is kept even if the battle is lost after the boss falls.

## Steps

1. Study how gear, boss deaths, battle starts and the siege save work today.
2. Confirm the draft rules with the user.
3. Add the drop, save it, and give it to the hero when a battle starts.
4. Tell the player what dropped, in Vietnamese and English. Use existing icons.
5. Test, then update the notes in `game-context/` and `target-game-info/`.

## Watch out

- Boss copies, summoned creatures and the Ash Phoenix's first fall give nothing.
- Bosses placed from the training panel must not change the player's save.
- Old saves must still load, and the old adventure stays as it is.
- Only stage 1 exists today.
- Don't change hero skills, stat formulas or boss strength.

## Animation: draft, show the user first

Existing art and simple code effects only; no PixelLab.

1. **Drop (0 to 0.4 s):** as the boss falls, the gear's icon pops out of his body in a small arc and lands with one bounce. A soft gold glow lies under it.
2. **Wait (0.4 to 0.9 s):** it hovers just above the ground, bobbing slightly, with a few gold sparks rising.
3. **Fly (0.9 to 1.3 s):** it speeds up toward the hero, leaving a short gold trail.
4. **Put on (1.3 to 1.8 s):** a ring of gold light runs up the hero from feet to head, and the message appears.

It must stay visible over the boss's own death effect and a crowd, and must not block the hero's movement or skills.

## Test

Automatic tests:

- **Drop:** one boss gives exactly one piece. A boss copy, a summoned creature and the phoenix's first fall give none. Her final fall gives one.
- **Rules:** the weakest slot is filled first, each group of stages gives the right tier, full slots gain +1, and gear at the top tier and +5 stays as it is.
- **Next battle:** it starts with the saved gear, at level 1 with fresh silver, points and troops. Restarting the battle keeps the gear too.
- **Losing:** gear won before the Hall falls is kept.
- **Saves:** a save without gear, an old save and a damaged one all load, and the stage records survive.
- **Test tools:** a boss placed from the training panel, and a skipped wave, leave the save alone.
- **Old adventure:** its drops, quests, smith and save behave as before.

By hand in the game:

- Beat Bá Vương, watch the drop, start a new battle and see the gear and higher stats in the bag.
- Reload the page and check that the gear is still there.
- Try it in Vietnamese and in English.

- All checks in `CLAUDE.md` pass: tests, build and golden check, before and after copying in.

## Done when

A boss win gives gear that the next battle starts with, all checks in `CLAUDE.md` pass, and the user has a short report. Don't commit unless the user asks.
