// `npm run dev`: the same game with free skill points and levels, for testing.
// It has its own port and cache, so it can run beside the real game.
import {fileURLToPath} from 'node:url';
import config from './vite.config.mjs';

process.env.PORT||='8081';
process.env.VAN_KIEM_DEV='1';
const cacheDir=fileURLToPath(new URL('./node_modules/.vite-dev',import.meta.url));
export default async env=>({...await config(env),cacheDir});
