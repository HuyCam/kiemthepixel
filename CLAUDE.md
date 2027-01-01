When ever I ask you to spawn an agent use Sonnet 5.6 Medium unless I mention High or a specific model. Check other agent work and ensure there is no conflicts. If there is, find a way to coordinate agents. Otherwise, stop and warn me if the work may conflict with other working agents.

# Development rules

These apply to this project only. Current status: `../user-instruction-n-reference/target-game-info/HANDOFF.md`. Game design decisions: `decisions.md` in the same folder. How the code works: `game-context/README.md`.

## Building and testing

- Build in a scratch copy: edits in the real folder reload the user's game on port 8081. Run `npm test` and `npm run build` before and after copying finished files in.
- Optional when the user says they will test it themselves: then skip the tests, build, golden check and checks by hand, also where a task file asks for them. Say in the report what was not run, and list what the user should try.
- Also run the golden check from this folder. Silence means hero rules are unchanged:
  `G=../reference/siege-tools; node $G/golden.js "$PWD" | cmp - $G/golden-base.json`
- Testing means the game tests pass. No simulated battles or stat tuning until the user says animations and logic are finished. Level design comes later.
- Never add a key to `newHero`; new save fields must be optional. Never insert a skill in the middle of a list.

## PixelLab and art

- An animation that costs under 12 generations needs no permission; report the cost afterwards. Ask before anything else, naming the art and the cost. Use stand-in art until the user says yes.
- Art style: hard-edged pixels, Chinese wuxia. No horned helmets, full plate, Western devils or dragons, or crosses. Enemies red, our side teal.

## Git and files

- Commit and push only when the user asks.
- Never stash, reset, discard work or switch branches. Stop only programs you started.
- `../reference` and `../user-instruction-n-reference` are outside git and exist only on this Mac. Never delete anything from `reference` or `target-game-info` unless the user approves the exact files; then move them to the Trash.
- Asset files the user puts in `user-instruction-n-reference`: copy them to `reference/user-assets/`, and move the originals to the Trash only after the user approves the work that used them.
- When every required task in an `agent-task/*.md` file is done, remove that task from the md file. If the file then has no remaining tasks, move it to the Trash.

## Agents

- Start agents only when the user asks. Check usage before each new phase, plan within what is left, and stop at 8% left.

## Working with the user

- Hero sprites, skills, damage, range and cooldowns change only with the user's OK.
- Keep the game simple: at most 500 enemies. Keep answers short.
