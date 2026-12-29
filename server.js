// Optional small-party host. Only public game files are served.
// Sessions stay in memory and multiplayer progress is never imported from solo saves.
'use strict';
const {createServer}=require('node:http');
const {readFile}=require('node:fs/promises');
const {join}=require('node:path');
const {randomUUID}=require('node:crypto');
// The Vite edition loads its own world first. Alone, this hosts the original one.
if(!globalThis.VK){
  require('./src/world.js');
  require('./src/game.js');
}

const files=new Map([['/','index.html'],['/index.html','index.html'],['/style.css','style.css']]);
for(const module of ['world','game','paint','actors','icons','scenery','terrain','view','client']){
  const file='src/'+module+'.js';
  files.set('/'+file,file);
}
const mime={html:'text/html',js:'text/javascript',css:'text/css'};
const maxOnline=8;
const sleepAfter=15000;
const expireAfter=4*3600000;

function host() {
  // Only `npm run dev` sets this; it lets players give themselves points and levels.
  const cheats=process.env.VAN_KIEM_DEV==='1';
  if(cheats)VK.toughen();
  const rooms=Array.from({length:3},()=>Object.assign(new VK.Game(),{cheats}));
  const sessions=new Map();
  function remove(s) {
    s.room.players=s.room.players.filter(p=>p!==s.player);
    s.buffer=[];s.active=false;
    s.room.command(s.player,{type:'stop'});
  }
  function update() {
    const now=Date.now();
    for(const [token,s] of sessions) {
      const age=now-s.last;
      if(age>sleepAfter&&s.active)remove(s);
      if(age>expireAfter)sessions.delete(token);
    }
    for(const room of rooms) {
      if(room.players.length===0)continue;
      room.step();
      for(const s of sessions.values()) {
        if(!s.active||s.room!==room)continue;
        for(const e of room.events)if(e.to===null||e.to===s.player.id)s.buffer.push(e);
        if(s.buffer.length>100)s.buffer.splice(0,s.buffer.length-100);
      }
      room.events=[];
    }
  }
  const server=createServer(async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'");
    function send(status,obj){
      res.writeHead(status,{'Content-Type':'application/json'});
      res.end(JSON.stringify(obj));
    }
    const path=req.url.split('?')[0];
    if(req.method==='GET' && files.has(path)){
      const file=files.get(path);
      try {
        const content=await readFile(join(__dirname,file));
        res.writeHead(200,{'Content-Type':mime[file.split('.').pop()]+'; charset=utf-8'});
        res.end(content);
      } catch {send(404,{error:'missing'})}
      return;
    }
    if(req.method!=='POST'||!['/party/join','/party/leave','/party/sync'].includes(path))return send(404,{error:'route'});
    if(req.headers['content-type']!=='application/json'||req.headers['sec-fetch-site']==='cross-site')return send(403,{error:'origin'});
    let data;
    try {
      let raw='';
      req.setEncoding('utf8');
      for await(const chunk of req){
        raw+=chunk;
        if(raw.length>4096)return send(413,{error:'size'});
      }
      data=JSON.parse(raw);
      if(!data||typeof data!=='object')throw new Error();
    } catch {return send(400,{error:'json'})}
    const token=req.headers.authorization?.replace(/^Bearer /,'');
    let s=sessions.get(token);
    const now=Date.now();
    if(path==='/party/join') {
      if(!Number.isInteger(data.channel)||!rooms[data.channel])return send(400,{error:'channel'});
      const room=rooms[data.channel];
      if(s&&s.room!==room)s=null;
      if(!s?.active && room.players.length>=maxOnline)return send(409,{error:'full'});
      if(!s){
        if(sessions.size>=512)return send(503,{error:'full'});
        const player=room.add(randomUUID(),VK.newHero(data.name));
        s={room,player,token:randomUUID(),buffer:[]};
        sessions.set(s.token,s);
      } else if(!s.active)room.players.push(s.player);
      s.active=true;s.last=now;s.lastSync=0;
      return send(200,{token:s.token,id:s.player.id});
    }
    if(!s?.active)return send(401,{error:'offline'});
    if(path==='/party/leave'){remove(s);return send(200,{ok:true})}
    if(now-s.lastSync<20)return send(429,{error:'busy'});
    s.lastSync=s.last=now;
    if(Array.isArray(data.actions)){
      for(const action of data.actions.slice(0,12)){
        if(typeof action?.type==='string')s.room.command(s.player,action);
      }
    }
    const players=s.room.players.map(p=>{
      if(p===s.player)return p;
      // `march` lets everyone see whom the bell of Hoành Hành Vô Kỵ protects.
      const {id,name,x,y,hp,face,moving,hit,attack,level,gear,school,heaven,march}=p;
      return {id,name,x,y,hp,face,moving,hit,attack,level,gear,school,heaven,march};
    });
    send(200,{players,enemies:s.room.enemies,events:s.buffer.splice(0)});
  });
  let timer;
  server.on('listening',()=>{timer=setInterval(update,1000*VK.dt)});
  server.on('close',()=>clearInterval(timer));
  return server;
}
if(require.main===module) {
  const port=Number(process.env.PORT||8080),address=process.env.HOST||'127.0.0.1';
  host().listen(port,address,()=>console.log('Vân Kiếm • http://'+address+':'+port));
}
module.exports={host};
