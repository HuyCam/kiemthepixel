# Task: skill sounds for Ngũ Độc

Status: ready (31 December 2026), **but start only after `sound-thuong-thien-nhan.md` and `sound-thieu-lam.md` are finished**: all three change the same sound files. If either is still in this folder or half copied in, stop and tell the user. Read `CLAUDE.md` first and follow it.

## Goal

In a siege battle, each skill of this poison heroine has its own sound, and enemies she strikes make a hit sound. Extend the sound system the earlier heroes already use; don't start a second one.

## The recordings

The user's files are in `../user-instruction-n-reference/sound-effects/Ngu-Doc/`. Never change, rename or move them. Work on copies.

| File | Measured |
| --- | --- |
| `…eerie-wind…` | 12.6 s of moaning wind. Strongest gust 2.7 to 4.3 s, a second one 9.0 to 9.7 s, calm in between |
| `…gas-flow…` | 8.7 s of steady, high hissing gas. Swells over the first 0.6 s, fades from 7.9 s |
| `…snake-hiss…` | One long hiss, 0.5 to 2.6 s, strongest 2.1 to 2.5 s. **Very quiet**, peak −22 dB: raise it, and check that background noise doesn't come up with it |
| `…croak…` | One croak, about 0.97 to 1.25 s. Only faint noise before it. Quiet, peak −12 dB |
| `…giant-spider-walking…` | 4.1 s of many small, dry leg taps, clearest around 0.1, 0.7, 1.45, 1.85, 2.3 and 3.3 s |
| `…cartoon-wet-splat…` | One wet splat, 0.25 to 0.53 s, a small drip at 0.65 s |
| `…banging-slamming-metal-cupboard…` | 28 s of slams with echo. Two with a clean start: 0.28 s and 5.15 s |
| `…evil-macumba…` | 27 s of dense, loud, low sound, nearly constant from 0.75 to 25.7 s, with no clean single hit. Peak at the limit: turn it down before mixing |

The times come from the waveforms. Nobody has judged the files by ear, so what "macumba" contains is a guess from its name: ritual music, perhaps with voices. Use it only as the faint, dark layer described below, filtered low, so that no word or tune can be made out. If that isn't possible, leave it out and say so.

## Steps

1. Study the finished sound work of the earlier heroes: the game code, its tests, and the mixing scripts, checks and listening pages in `../reference/sound-…/`.
2. Cut and mix the clips below, in a new folder beside those.
3. Make a listening page, outside the repo, with every clip by name, the whole R played with its real timing, and the earlier heroes' clips beside them to compare. **Stop here until the user has listened and said yes.** You can't hear the clips, so say that and don't claim they sound good.
4. Add the approved clips to the game.
5. Test, copy in, and update `game-context/` and `target-game-info/refine/sound.md`.

This Mac has `afconvert`, `afinfo`, `afplay`, Node and Python, but no `ffmpeg` or `sox`. Ask before installing anything.

## The sounds

**Feeling:** wet, whispering and crawling. Poison that creeps, not explodes: breath, hiss, drips, tiny legs. Sinister but elegant, never comical. The splat comes from a cartoon, so pitch it down and cut its bright edge until it is thick and sticky. The cupboard must never be recognised as metal: keep only its low thump, with the ringing filtered out and a short tail.

**For every clip:** it starts at once, with short fades so nothing clicks, and doesn't clip. Loudness matches the earlier heroes: the basic attack quietest, R strongest. Hiss tires the ear quickly, so soften the sharpest highs in the gas and snake.

| Skill | Length | How to make it |
| --- | --- | --- |
| **Basic attack** | about 0.25 s | A flick of poisoned sand: a short puff of gas, quick and quiet, because it is heard most. No splat in it, because the hit sound brings that. 3 versions, slightly different in pitch |
| **Q** Âm Phong Thực Cốt | about 1.3 s | Two gusts of foul wind. Each swells for about 0.2 s and is strongest as its blow lands, at 0.25 s and 0.60 s. Eerie wind, with thin gas over it. The second is lower and a little stronger, then sighs away |
| **W** Lý Đại Đào Cương | about 1.2 s | A curse binding a victim to a straw doll: a few quick, dry leg taps like straw being twisted, a low thump as the doll stands up at about 0.15 s, then a thin moan of wind that sinks in pitch. A faint touch of the macumba under it |
| **E** Hóa Cốt Miên Chưởng, the palm falling | about 0.4 s | A soft palm, so no sharp whoosh: a low breath of wind with a rising hiss, cut off just before the blow |
| **E**, the palm landing | about 0.9 s | A separate clip: the splat pitched well down, a soft low thump with it, then gas sizzling away like acid for half a second |
| **R** Ngũ Độc Triều Tông, the charge | about 1.5 s | The creatures come running: leg taps from the very start, growing denser and louder, with the macumba low and dark under them. From about 1.05 s the snake's hiss rises out of it and stops short at 1.45 s, just before the cobra strikes |
| **R**, blow 1, scorpion | about 0.3 s | One hard, dry leg tap as the sting, and a small wet prick |
| **R**, blow 2, centipede | about 0.35 s | A very fast ripple of taps running past |
| **R**, blow 3, toad | about 0.45 s | The croak, pitched down so that it sounds big and heavy, with a soft thud |
| **R**, blow 4, gecko | about 0.3 s | The croak pitched far up and cut very short, like a chirp, with a light wet slap |
| **R**, blow 5, giant cobra | about 1.5 s | The strongest of all: a sharp burst of hiss, the deep thump and a heavy splat in the same moment, then dripping and a long, fading hiss |
| **C** Độc Vụ Trận | about 3 s | A fog rolling out over the road: gas swelling fast in the first 0.3 s, slowed wind under it, two or three low bubbles cut from the splat, then a slow fade. It plays once, not for the 8 seconds the fog lies there |
| **Hit on an enemy** | about 0.2 s | The splat, short and small, like a drop of acid, with a tiny sizzle. 3 versions |

In the game:

- **Landings:** E's second clip and R's five blows play when each blow really lands. By today's rules that is 0.35 s after the cast for E, and 0.5, 0.75, 1.0, 1.25 and 1.5 s for R. Take the moment and the number of the blow from the battle, not from a timer of your own.
- **The five creatures must be told apart** with eyes closed, and the cobra must clearly end the row.
- **Casting and hitting are separate.** A cast that misses still sounds. A hit sound needs a struck enemy.
- **Hit sounds** belong to the basic attack and Q's two gusts. Her basic attack throws a ball that takes about 0.12 s to arrive, so its hit sound waits as long. E's and R's landings have their own sounds: no hit sounds on top.
- **Slow poison is silent.** Poison ticks, the mark that hurts walking enemies, the fog's touch and wounds passed on by the doll make no sound. With a poisoned crowd this matters most.
- **Crowds and repeats:** the same limits, random pitch and "never the same version twice" as for the earlier heroes.
- **The old beep** no longer plays for this heroine's casts in battle. All other beeps stay.

## Watch out

- The earlier heroes must sound exactly as before.
- Damage, blows, range, cooldowns and pictures stay exactly as they are.
- Siege battles exist only in dev mode. The old adventure and the normal build must sound and behave as before.
- A missing or broken file means silence, never an error, and loading must not hold up the start.
- R's seven sounds overlap each other, and a fog or a Q may still be fading. Together they must not clip or cut off the cobra.
- Put only finished clips in the repo, about 1 MB in all, with a note of their sources like the earlier sets have. Originals stay out of git.
- Check `git status` before copying in, and leave others' uncommitted work alone.

## Test

The clips, by script (extend the earlier checks):

- Each starts within 10 ms, has about the length above and doesn't clip.
- Q has two swells, strongest within 50 ms of 0.25 s and 0.60 s, the second the stronger.
- R mixed with its real timing doesn't clip, and the cobra is its loudest moment.
- Loudness is in line with the earlier heroes' matching clips.
- The user's recordings are unchanged.

Automatic tests, with the fake audio player already there:

- **Casts:** basic attack, Q, W, E, R and C each play their own sound, once per cast.
- **Landings:** E's second clip plays once. R's five play once each, in the right order, at the moment of each blow, also when nobody is struck.
- **The heroine falls in the middle of E or R:** the sound stops and the remaining landings stay silent.
- **Refused casts:** nothing plays when the skill is cooling down, there is too little mana, or W has no target.
- **Misses:** the skill's sound, and no hit sound.
- **Hits:** Q gives at most one hit sound per gust. E, R, W and C give none.
- **Poison:** 60 poisoned enemies losing health for 10 seconds make no sound. The same for marked enemies walking and for the doll's echo.
- **Crowds:** one blow on 60 enemies plays one hit sound.
- **Setting:** nothing plays with sound off, and turning it off in the middle of R or C stops it at once.
- **Pause, defeat, restart, changing hero:** long sounds stop and don't carry over.
- **Earlier heroes:** all existing sound tests pass unchanged, and each hero plays only their own sounds.
- **Other heroes and the old adventure:** the same beeps as before.
- **Same rules:** a fight with sound on and off ends with the same health and positions.

By hand in the game: cast each skill alone, against a packed crowd and against a boss, then R straight after C. No errors in the browser console. Then ask the user to listen in the game too.

All checks in `CLAUDE.md` pass: tests, build and golden check, before and after copying in.

## Done when

The user has listened to the clips and approved them, they play in the game, and all checks pass. Give a short report: what each clip is made from, its length, the total size, and what was not checked. Don't commit unless the user asks.
