import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vite';

const require=createRequire(import.meta.url);
const here=path=>fileURLToPath(new URL(path,import.meta.url));

// The co-op host runs on a private loopback port and Vite forwards /party to it.
// Loading the offline world first makes the host use the same map as the client.
async function partyHost() {
  require('./offline/src/world.js');
  require('./offline/src/game.js');
  const server=require('./server.js').host();
  await new Promise((resolve,reject)=>{
    server.once('error',reject);
    server.listen(0,'127.0.0.1',resolve);
  });
  return server;
}

export default defineConfig(async({command,isPreview})=>{
  const serving=command==='serve'||isPreview;
  const party=serving?await partyHost():null;
  // Stop the host with Vite, so a config reload does not leave an old one running.
  // Braces matter: Vite would call a returned value as a hook.
  const stopWith=server=>{
    server.httpServer?.once('close',()=>{party.close();party.closeAllConnections()});
  };
  const network={
    host:process.env.HOST||'127.0.0.1',
    port:Number(process.env.PORT||8080),
    // Browser saves belong to one address, so never move silently to another port.
    strictPort:true,
    ...(party&&{proxy:{'/party/':'http://127.0.0.1:'+party.address().port}})
  };
  return {
    root:here('./web'),
    base:'./',
    plugins:[{name:'party-host',configureServer:stopWith,configurePreviewServer:stopWith}],
    server:{...network,fs:{allow:['./web','./offline','./node_modules'].map(here)}},
    preview:network,
    build:{outDir:here('./dist'),emptyOutDir:true}
  };
});
