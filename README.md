# Vân Kiếm

A small, original wuxia adventure in Vietnamese and English. Meet Elder Trúc at Lantern Ferry, follow the stolen letters across the red bridge, and challenge the Oni King at the Hollow Shrine.

![The offline edition of Vân Kiếm at Lantern Ferry](docs/lantern-ferry.png)

## Play offline with the updated artwork

After pulling the repository, double-click **Van-Kiem.html** in the repository root. All five sprite sheets, the interface and the game code are embedded. You can copy just that file to another computer and play without a server, internet connection or package installation.

On macOS, run these commands from your existing checkout.

```sh
git pull --ff-only origin main
open Van-Kiem.html
```

Press **J** to follow the first quest or **Esc → English** to switch languages. Use **Esc → Xuất tiến trình** to export a save before moving the file. The [offline guide](offline/README.md) covers controls, importing saves and editing the art.

The editable source lives in `offline/`. After editing it, run `npm run build:offline` from the repository root with Node.js 20 or newer. Commit the rebuilt HTML with the changes.

## Original edition with optional co-op

![The original edition at the village hall and river bridge](docs/village.webp)

[Download the source ZIP](https://github.com/HuyCam/kiemthepixel/archive/refs/heads/main.zip), extract it, and open **index.html** in a modern browser. Keep the src directory and stylesheet next to it. There are no packages or assets to install.

- Press **J** or tap the quest card to approach Elder Trúc. Once the conversation opens, choose the next objective to follow it, or leave to explore on your own.
- Press **Esc** or choose **Cài đặt** in the bottom right, then **English** to switch languages.
- Press **K** in the village to try the sword, spear or staff. Each changes your basic attack. The spear can strike several foes at once. The staff turns Lotus into a team heal as well as an attack.
- Step out of red circles before enemies strike. After the final story objective you can hunt repeatable bounties and improve your equipment at the forge.

Solo progress saves locally every four seconds and when the page is hidden or closed. Browser storage for local files varies. For a consistent save location, use the same browser and server address below each time. Moving between a local file and a hosted page starts a separate save.

## Run the optional co-op host

With Node.js 20 or newer, run the following in the repository directory.

```sh
npm start
```

Open [http://127.0.0.1:8080](http://127.0.0.1:8080) in two tabs. Choose **Cài đặt → Tổ đội** or **Menu → Co-op** in each tab and join the same room. Move one character to see the other. Use **Enter** to open room chat. Solo remains available on the same page.

The host binds to loopback by default. To play on a trusted home network, bind to the host computer's LAN interface with the HOST environment variable. Other players should open that computer's LAN address on port 8080. PORT can override the default.

- Three independent rooms support up to eight players each. Players near a defeated enemy receive experience, silver and their own loot rolls.
- Room characters start fresh. Rejoin the same room in the same open tab to resume. Reloading the tab loses its session key. The host forgets inactive sessions after four hours and all characters at shutdown.
- Solo pauses while a panel is open. Co-op continues to run. After 15 seconds without updates the server removes an idle client from the room.
- This is a trusted-network prototype. It has no accounts, durable multiplayer database, public matchmaking, trading, guilds or PvP. Keep it off the public internet.

## Controls

| Input | Action |
| --- | --- |
| Click or tap | Walk, talk to an NPC or engage a target |
| WASD or arrow keys | Move manually and cancel guided movement |
| F | Approach the nearest NPC or enemy |
| J | Follow or stop the current quest objective |
| 1 or Space | Basic attack |
| Q / E / R | Piercing wave, Lotus, Dragon call |
| H | Use a healing potion |
| Z | Toggle auto-training or stop guided combat |
| B / C | Inspect stats, equip or sell gear |
| K | Change discipline in town and spend skill points |
| M | Open the world map and select a destination |
| T | Recall to the village |
| Enter | Journal and room chat |
| Esc | Close a panel or open settings |

## Original edition architecture

The client uses classic JavaScript files and the Canvas 2D API. The game draws the scenery, character frames, items and skill effects in code. The WebP above is an illustration rendered by the game code and is never loaded during play.

| Source | Responsibility |
| --- | --- |
| src/world.js | Terrain geometry, static obstacles and navigation graph |
| src/game.js | Shared fixed-step simulation, combat, rewards, quests and saves |
| src/paint.js, src/terrain.js, src/scenery.js | Pixel drawing primitives, cached terrain and props |
| src/actors.js, src/icons.js | Character animation frames and interface art |
| src/view.js | Camera, depth ordering, effects, maps and hit testing |
| src/client.js, index.html, style.css | HUD, input, translation, local storage and party client |
| server.js | Static file allowlist, room sessions and authoritative co-op simulation |

The simulation advances at 20 ticks per second. In co-op, the client sends batches of commands over same-origin HTTP and receives snapshots and events. Movement, damage, cooldowns and item transactions are computed by the host.

## Tests

Run both editions' dependency-free test suites with Node.js 20 or newer.

```sh
npm test
```

The tests exercise reachability, campaigns for all three disciplines, respawns, inventory, shared rewards, save restoration and real HTTP room sessions. They also rebuild the offline HTML, check its embedded artwork and compare it with the checked-in game.
