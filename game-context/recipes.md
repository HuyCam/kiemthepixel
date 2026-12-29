# Recipes

[Back to the index](README.md)

Read [Rules that prevent damage](README.md#rules-that-prevent-damage) first.

## Try something without touching the running game

Copy the repository to a scratch folder and start it on a free port. The copy has its own address, so its save is separate.

```sh
PORT=8144 npx vite --config vite.dev.config.mjs --mode dev
```

Use the dev buttons in the skills panel (**K**) to reach level 120 and drop cooldowns. Copy back only finished files, and check `git status` first, since others may be editing. Leave out test pages and mock pictures.

## Change a skill's numbers

1. Edit the skill in its list in `offline/src/game.js`. Values that grow per rank are in `gift`.
2. If `delay`, `every` or `hits` changes, look at the picture. `sword.js` reads the times from `swords`. `king.js` and `dragon.js` contain some times of their own, so check those by eye.
3. Update the expected numbers in `offline/test/game.test.js`.
4. Update texts that name the number: `deeds`, `lore` or `verses` in `web/client.js`, and the table in the main README.

## Add a skill to a path

1. **Rules.** Add it at the **end** of `heaven`, `palms` or `swords`. Choose fields for an existing way to deliver blows ([list](skills.md#how-a-blow-is-delivered)) if one fits.
2. **Saves.** In `refit`, pad older rank lists with a 0. For `heaven` or `palms`, also convert the saved ids in `binds` of the later disciplines ([why](skills.md#ids)).
3. **Passive or buff.** Add its numbers to `gift` and read them where they matter. A new buff `state` also needs its two fields in `Game.add` and its name in the countdown list in `playerStep`.
4. **Text.** Add one entry at the same place in `deeds`, `lore` or `verses` in `web/client.js`, in both languages. A missing entry breaks the skills panel.
5. **Icon.** Put 64×64 px art in cell k of the sheet's top row.
6. **Picture.** Add a branch for k in the drawing file and a value in `lasts`. Cover the eight directions.
7. **View.** Check `View.event`: does the hero show the strike pose, and for how long?
8. **Tests.** See [which tests a skill needs](tests.md#which-tests-a-skill-needs). Update the tests that list all skills of the path.
9. **Docs.** Update the skill table in the main README and [skills.md](skills.md).

Default keys come from `layout` in `game.js`. Changing them changes the keys of every player who never chose their own, so leave a new skill off the keys.

## Add a sprite sheet

1. Save the PNG in `offline/assets/`. Use hard edges, and keep each side at 4096 px or less.
2. Import it in `web/sheets.js` and add it to `VK.sheets`.
3. Register it in `regions` in `offline/src/atlas.js` with its exact size.
4. Add its id to the list in `web/test/vite.test.js`.
5. Draw it with `art.stamp`.
6. Describe it in the main README and in [assets.md](assets.md).

If a sheet changes size, update `regions`, both documents and any size in the tests.

## Add a skill to a later sect

1. Add it at the **end** of the sect's list in `sects` (`game.js`). Old `arts` lists are filled with zeros on load, so `refit` needs nothing. Nine icons is the limit (`icons.js` reads one digit; cell 8 is the basic attack).
2. Passive numbers go in `gift`, returned as `{atk, hp, def, crit, cdr, span, venom}` through `gives`.
3. In `offline/src/sects/<key>.js` add its `words` entry, its `lasts` time, its picture, and its icon in `<key>fx.png`.
4. Add rule tests to `offline/test/sects.test.js`.

## Add a discipline

1. Add an entry at the **end** of `schools` and one in `sects` with a new block of ten ids. Ids, saves, ranks, keys and the panel follow from the table.
2. Add `offline/src/sects/<key>.js` (copy the closest one), its two PNG files, and its imports in `web/main.js` and `web/sheets.js`.
3. Add its sheet ids and key to the lists in `web/test/vite.test.js`.
4. Extend the tests that loop over all disciplines.

## Add an enemy

1. Add it to `monsters` in `game.js`, and its place to `spawns` in `world.js`. Add spawn points at the **end**: an enemy's id is its position, and the kind is chosen by index there. A new spawn point also keeps random trees and rocks away from it, which can change the scenery.
2. Add its picture to `regions` and its height to `pose` in `atlas.js`.
3. Give its type the numbers beside the others in `monsters` (`sight`, `stand`, `blow`, `respawn`, `drop`, `body`) and, if it needs them, the flags `immune` and `large`.
4. Add an entry to `offline/src/siege/catalog.js`, so it can be spawned in the training ground.
5. Run the reachability test.

## Add a saved value

1. Do **not** put it in `newHero`.
2. Give it a default in `Game.add`.
3. Write it in `save` only when it differs from the default.
4. In `load`, take it out of `rest`, check it, and drop only it if it is damaged.
5. Test a save without it, with it, and with a damaged value.

## Make art with PixelLab

1. Ask the owner first and give the cost. Every retry and animation counts.
2. Write your own prompt in the [art style](README.md#art-style). Never upload or trace pictures from other games.
3. Keep raw frames, prompts and job ids in `../reference/`, not in this repository.
4. Never commit or print a token.

Setup is in the [main README](../README.md#connecting-pixellab).

## Before you finish

- [ ] `npm test` and `npm run build` pass.
- [ ] The change was seen in the running game, in all eight directions if it has any.
- [ ] Both languages have their text.
- [ ] The main README and this folder match the change.
- [ ] No scratch pages, mock pictures or tokens in `git status`.
- [ ] The owner asked for the commit.
