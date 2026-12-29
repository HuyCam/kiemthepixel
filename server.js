// Serves the original edition without any packages. Only public game files are served.
'use strict';
const {createServer}=require('node:http');
const {readFile}=require('node:fs/promises');
const {join}=require('node:path');

const files=new Map([['/','index.html'],['/index.html','index.html'],['/style.css','style.css']]);
for(const module of ['world','game','paint','actors','icons','scenery','terrain','view','client']){
  const file='src/'+module+'.js';
  files.set('/'+file,file);
}
const mime={html:'text/html',js:'text/javascript',css:'text/css'};

function host() {
  return createServer(async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'");
    const file=req.method==='GET'&&files.get(req.url.split('?')[0]);
    try {
      if(!file)throw new Error('missing');
      const content=await readFile(join(__dirname,file));
      res.writeHead(200,{'Content-Type':mime[file.split('.').pop()]+'; charset=utf-8'});
      res.end(content);
    } catch {
      res.writeHead(404,{'Content-Type':'text/plain'});
      res.end('Not found');
    }
  });
}
if(require.main===module) {
  const port=Number(process.env.PORT||8080),address=process.env.HOST||'127.0.0.1';
  host().listen(port,address,()=>console.log('Vân Kiếm • http://'+address+':'+port));
}
module.exports={host};
