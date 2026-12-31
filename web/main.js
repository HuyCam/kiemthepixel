// The Vite edition. World, rules and drawing code come straight from offline/,
// so new artwork or map edits there show up here without copying anything.
// Import order matters: each file extends the shared global VK object.
import '../offline/style.css';
import '../offline/src/world.js';
import '../offline/src/game.js';
import '../offline/src/paint.js';
import '../offline/src/terrain.js';
import '../offline/src/scenery.js';
import '../offline/src/atlas.js';
import '../offline/src/aura.js';
import '../offline/src/flame.js';
import '../offline/src/king.js';
import '../offline/src/dragon.js';
import '../offline/src/sword.js';
import '../offline/src/sects/registry.js';
import '../offline/src/sects/monk.js';
import '../offline/src/sects/duke.js';
import '../offline/src/sects/lotus.js';
import '../offline/src/sects/venom.js';
import '../offline/src/sects/frost.js';
import './sheets.js';
import '../offline/src/icons.js';
import '../offline/src/view.js';
import '../offline/src/hud.js';
import './hold.js';
// The training ground is for `npm run dev` alone: a build holds none of it.
if(import.meta.env.MODE==='dev')await import('./dev.js');
await import('./client.js');
