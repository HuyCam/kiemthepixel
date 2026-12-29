import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vite';

const here=path=>fileURLToPath(new URL(path,import.meta.url));

const network={
  host:process.env.HOST||'127.0.0.1',
  port:Number(process.env.PORT||8080),
  // Browser saves belong to one address, so never move silently to another port.
  strictPort:true
};

export default defineConfig({
  root:here('./web'),
  base:'./',
  server:{...network,fs:{allow:['./web','./offline','./node_modules'].map(here)}},
  preview:network,
  build:{outDir:here('./dist'),emptyOutDir:true}
});
