# Task for ChatGPT: smoother frames for the gate breaker (Phá Thành Binh)

Status: ready to start (31 December 2026). Read `CLAUDE.md` in the project folder first and follow it. The rules below win where they are stricter.

## Goal

The gate breaker has two running frames, one for the blow and one lying down. Give him 16 frames with **real arm swing**, both when he runs and when he hammers, and put them in the game. The user approved the bandit's new frames, so work the same way: `../reference/bandit-frames/` has the images, prompts and packing script.

## Image rule from the user

**Every new picture must come from GPT image generation.** No PixelLab, no other generator, no frames drawn or moved about by code, no stretched or blended copies passed off as new frames.

Code may only prepare what GPT image made: cut out, remove the background, shrink, reduce colours, line up and pack. An arm or hammer in the wrong place is fixed by generating again, not by moving pixels.

If you can't generate images where you are running, stop and tell the user. Don't switch to another tool, and don't use a paid API key without asking first.

## Pictures in this folder

- `breaker-reference.png`: the original large art. **Use the top row only, and attach it to every generation.** The bottom row wears horns, which the art rules forbid; the game never shows it. Make no second costume.
- `breaker-now-enlarged.png`: what the game uses today, six times larger.

## What must be better than the bandit's run

In the bandit's run the legs move but the arms stay almost still from frame to frame. **Here the arms must visibly travel.** Laid over each other, the hand of the free arm should be in a clearly different place in every running frame.

To make room for that, he carries the hammer differently from the reference:

- **Far hand** (the arm away from us) grips the handle in front of his chest. The hammer rests over the far shoulder, with its head behind and above his back.
- **Near arm** (the arm closest to us) is free and swings in full view, from well in front of his chest to well behind his hip.
- When he strikes, **both hands** are on the handle.

## The 16 frames

He faces **left** in every frame. The game mirrors him for the right.

**Running, frames 1 to 8.** One full cycle, two steps, looping smoothly from 8 back to 1. A heavy man's charge: slow, wide, stamping, shoulders rolling. Not a sprint and not a stroll. The near arm always goes the opposite way to the near leg, elbow bent, fist closed.

| Frame | Legs | Near arm | Body and hammer |
| --- | --- | --- | --- |
| 1 Contact | Near leg forward, heel down; far leg behind on its toes | Farthest back: elbow high behind him, fist behind the hip | Leaning forward |
| 2 Down | Weight drops on the bent near leg | Starting forward, fist at the hip | Lowest point; the hammer sinks on the shoulder |
| 3 Passing | Far knee swings through under the body | Hanging beside the body, elbow bent | Rising |
| 4 Push | Near leg pushes off, far knee high in front | Swinging up, fist in front of the belly | Highest point; the hammer lifts a little off the shoulder |
| 5 Contact, other leg | Far leg forward, heel down; near leg behind | Farthest forward: fist in front of the chest, almost at chin height | Leaning forward |
| 6 Down, other leg | Weight drops on the bent far leg | Starting back, fist in front of the belly | Lowest point; the hammer sinks |
| 7 Passing, other leg | Near knee swings through | Hanging beside the body, elbow bent, slightly behind frame 3 | Rising |
| 8 Push, other leg | Far leg pushes off, near knee high | Swinging back, fist passing the hip | Highest point; the hammer lifts |

The head rises and falls by two pixels at most. The far elbow and the hammer rock slightly with each step, one beat late, so that the hammer feels heavy. Headband tails and sash trail behind. The far leg is a shade darker, so the swap can be seen.

**Hammering, frames 9 to 14.** A big overhead blow. The arms travel in a full arc over his head, and the hammer pulls his body along.

9. **Ready:** feet wide, both hands on the handle, hammer held low and slanting in front, head of it near the ground on the left. Also used when he stands still.
10. **Lift:** hips turn right, both arms swing the hammer back and up past his near side, elbows bent, weight on the back foot.
11. **Overhead:** arms fully stretched up, hammer high above and slightly behind his head, back arched, front foot light. The peak, and a clear warning to the player.
12. **Downswing:** arms sweeping forward and down, hammer in front at head height, body folding after it, front foot stamping.
13. **Impact:** arms straight, hammer head flat on the ground far to the left, knees deep, back bent. As the reference's third pose, but lower and heavier.
14. **Heave:** still bent, pulling the hammer up off the ground, elbows bending, about halfway back to ready.

**Falling, frames 15 and 16.**

15. **Knocked back:** hit in the chest, stumbling backward toward the right, arms thrown wide, the hammer falling from his hands.
16. **Down:** flat on his front, as in the reference's fourth pose. No blood.

## How to generate

- Make **two images**, each a grid of 4 across and 2 down: frames 1–8, then frames 9–16. Larger figures keep their arms readable.
- Get the running image right first. Then attach it together with the reference for the second, so that face, size and hammer match.
- If a frame is wrong, edit that image and name the frame, instead of starting over.
- Check each result at game size, not only large. Usual faults: arms in the same place in several frames, near and far arm mixed up, a third arm, legs not really swapping, the hammer changing size or shape, the hammer head cut off at the top.

Prompt for the running image, to start from:

> Pixel art sprite sheet of the exact same character as the TOP ROW of the attached reference: a big, broad, bald Chinese wuxia bandit strongman with a short beard, crimson headband with two tails, black sleeveless vest, crimson sash, black trousers, brown boots, studded leather wrist bands, and a huge iron war hammer with two brass bands. Keep his face, proportions, colours, dark plum outline and chunky hard-edged pixels identical in every frame. Side view, facing left. A grid of 4 columns and 2 rows, evenly spaced with wide empty margins, one full-body pose per cell, all at the same scale, feet on the same ground line in each row, nothing touching another cell.
> A heavy looping run in 8 frames. He carries the hammer over his FAR shoulder with his FAR hand, the hammer head behind his back. His NEAR arm, the one closest to the viewer, is EMPTY and swings widely, in a clearly different position in every frame, always opposite to his near leg.
> Top row: (1) near leg stretched forward, near fist far back behind the hip; (2) body low on the bent near leg, near fist at the hip; (3) far knee passing under, near arm hanging at his side; (4) pushing off, highest, near fist in front of the belly.
> Bottom row: (5) far leg stretched forward, near leg behind, near fist far forward at chest height; (6) body low on the bent far leg, near fist in front of the belly; (7) near knee passing under, near arm at his side; (8) pushing off, highest, near fist swinging back past the hip.
> Exactly two arms. Flat solid bright green background (#00FF00). No shadow, no ground, no text, no numbers, no grid lines, no motion blur, no speed lines, no glow, no soft or painted edges.

For the second image, keep the first and last paragraphs. Describe frames 9 to 16 as above, and say that **both hands grip the hammer** in 9 to 14 and that the whole hammer is visible above his head in frame 11.

Style limits: Chinese wuxia only, no Western armour, helmets, horns or crosses. The design is original; don't imitate any existing game.

## Preparing the sheet

- Today's cells of 48 × 48 are too small for a hammer raised overhead. Use larger cells, about 72 × 72 or whatever the poses need, for this raider only.
- **One scale for all 16 frames.** Never stretch or squash single frames to a chosen height, or he will swell and shrink as he moves. Lower poses must simply be lower.
- His body stays as tall and broad as today in the running pose, and his feet stay on the same spot in the world, so that he doesn't jump when he changes pose. Line up the hips and feet, not the edge of the picture.
- Shrink so that the pixels stay hard. No half-transparent edges, no green rim. Keep to the colours of today's sheet.
- Nothing cut off at a cell's edge, above all the hammer in frames 10 to 13.
- Keep the raw images, prompts and packing script in `../reference/breaker-frames/`.

## Putting it in the game

1. Study how the bandit's new frames work in the game, and do the same here.
2. **Run:** frames follow the ground covered, about 5 world units a frame to start with. Adjust until the feet don't slide, also when he is slowed. Neighbours must not run in step.
3. **Standing or waiting between blows:** frame 9.
4. **Blow at a hero, soldier or tower:** the game gives 0.4 seconds of warning. Lift for the first 0.15, overhead for 0.15, downswing for 0.1. Impact appears at the very moment the damage lands and holds 0.15, then heave for 0.15, then ready.
5. **Blow at a gate or the Hall:** there is no separate warning, so play the same lift, overhead and downswing in the last 0.4 seconds before the next blow. This is what players see most, so it matters most.
6. **Death:** frame 15 for about 0.15 seconds, then 16 for as long as he lies there today.

**Stop after the pictures are ready** and show the user the sheet, enlarged, with two moving previews at game speed: the run beside today's run, and the whole hammer blow. Put them in the game after their yes.

## Watch out

- Looks only. Health, damage, speed, reach, health bar height, clicking area and the time of the blow stay exactly as they are.
- The other raiders, including the bandit's new frames, look and behave as before.
- Keep one draw per raider and no new work per frame that grows with the crowd.
- If a test fixes the gate breaker's old sheet size or frames, update only that check, on purpose.
- Other uncommitted work is in this folder, including the bandit's frames in the same drawing file. Build on it, don't revert it, and check `git status` before copying in.

## Test

The pictures, by script:

- 16 filled cells, no half-transparent pixels, no green left, nothing touching a cell's edge.
- Feet on the same ground line in all standing frames, and the head moves by at most 2 pixels in the run.
- The hammer head keeps the same size, within a pixel or two, in frames 9 to 14.
- No two frames are the same. Frames 1 and 5, 2 and 6, 3 and 7, 4 and 8 differ in **both** arms and legs. Check this by eye, and list where the near fist is in each running frame.

Automatic tests:

- **Run:** all eight frames appear in order and start again; standing still never advances them; a sudden jump across the map isn't counted as running.
- **Slowed:** a slowed gate breaker steps slower.
- **Blow:** lift, overhead, downswing, impact, heave, ready, in that order and at the times above, with impact at the moment of damage. Against a hero, a soldier, a tower, a gate and the Hall.
- **First blow at a gate:** no impact is shown before the first damage.
- **Interrupted:** stunned, held or frozen during the lift or overhead, he shows no impact.
- **Death:** knocked back, then down, then fading, facing the same way as in life. Also when he dies in mid-swing.
- **Facing right:** the mirrored sheet shows the right frames, on the same spot of ground.
- **Costume:** the horned one never appears.
- **Others:** bandit, runner, shield guard, archer and drummer show the same frames, sizes and positions as before.
- **Missing sheet:** the game still falls back to the old look without an error.
- **Speed:** 500 raiders stay within the existing speed test. If it fails under load, run that file alone.

By eye in the game: one gate breaker running both ways, several hammering a gate until it falls, one fighting a hero, one slowed, and one in a packed wave. No sliding feet, no shaking, no jump in size between running and hammering, no errors in the browser console.

All checks in `CLAUDE.md` pass: tests, build and golden check, before and after copying in. Update `game-context/`.

## Done when

The user has approved the pictures, the gate breaker uses them in the game, and all checks pass. Give a short report: how many images were generated, which frames were redone, and what was not checked. Don't commit unless the user asks. The two pictures in this folder go to the Trash together with this file.
