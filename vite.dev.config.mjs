// `npm run dev`: the same game with free skill points and levels, for testing.
// It has its own port and cache, so it can run beside the real game.
import {fileURLToPath} from 'node:url';

// Set before the shared config reads it.
process.env.PORT||='8081';
const {default:config}=await import('./vite.config.mjs');
const cacheDir=fileURLToPath(new URL('./node_modules/.vite-dev',import.meta.url));
export default {...config,cacheDir};
