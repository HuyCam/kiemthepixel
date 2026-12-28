# Vân Kiếm • Bến Hoa Đăng

Offline edition for a single player. The interface starts in Vietnamese. Press Esc and choose English to change the language.

## Run

Open **Van-Kiem.html** from the repository root in a desktop browser. It contains every image, style and game script. It works offline without a web server, a login or any installed packages.

## Build from this source folder

Node.js 20 or newer is needed only to rebuild the HTML or run the tests. Run these commands from the repository root, then open the resulting Van-Kiem.html. The file named offline/index.html is the build template.

```sh
npm run build:offline
npm test
```

## Controls

| Key | Action |
| --- | --- |
| Click or tap | Walk, interact, attack or track a quest |
| WASD or arrows | Move and cancel the current route |
| J | Follow the current quest objective |
| F | Approach the closest villager or enemy |
| 1 or Space | Basic attack |
| Q, E, R | Star pierce, Lotus wheel, Dragon call |
| H | Drink a healing potion |
| Z | Toggle auto-training |
| B or C | Manage equipment and inventory |
| K | Choose a weapon in town or upgrade your skills |
| M | Travel using the map |
| T | Recall to town |
| + and - | Zoom in and out |
| Esc | Open settings or close a panel |

## Save progress

Your character saves in your browser's local storage when available. Local-file storage can vary between browsers and file locations. Use **Esc → Xuất tiến trình** (Export save) to keep a separate JSON file before you move or rename the game. Use **Nhập tiến trình** (Import save) to resume. You will be asked before the existing character is replaced.

## Artwork and code

The five original PNG sheets are in assets. The source rectangles, drawing sizes and animation pivots live in src/atlas.js. Edit src/world.js to place objects and change their collision footprints. The terrain textures and bridge are drawn in src/terrain.js. The two-dimensional camera, layered sprites and combat effects live in src/view.js. The desktop control layout and art share one set of rectangles in src/hud.js. The client uses native HTML buttons at those positions and a compact CSS layout on smaller screens.

The fixed-step simulation in src/game.js runs locally at 20 updates per second. The offline build has no networking or multiplayer host. Its content security policy blocks network connections. The build script writes your editable scripts as plain text and embeds the art as data URLs.
