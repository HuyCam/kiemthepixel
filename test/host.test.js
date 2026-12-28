'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {host}=require('../server.js');

async function start(t) {
  const s=host();
  await new Promise(resolve=>s.listen(0,'127.0.0.1',resolve));
  t.after(()=>s.close());
  const base='http://127.0.0.1:'+s.address().port;
  async function api(path,data={},token='',expected=200) {
    const r=await fetch(base+'/party/'+path,{method:'POST',headers:{
      'Content-Type':'application/json',Authorization:'Bearer '+token
    },body:JSON.stringify(data)});
    assert.equal(r.status,expected);
    return r.json();
  }
  return {api,base};
}

test('host serves exactly the client bundle and refuses server files',async t=>{
  const {base}=await start(t);
  const page=await (await fetch(base)).text();
  const files=Array.from(page.matchAll(/(?:src|href)="([^"]+)"/g),m=>m[1]);
  assert.ok(files.includes('src/client.js'));
  for(const file of files)assert.equal((await fetch(base+'/'+file)).status,200);
  for(const hidden of ['.git/config','server.js','.env','test/game.test.js'])
    assert.equal((await fetch(base+'/'+hidden)).status,404);
});

test('separate channels, server movement, filtered chat, leave and resume',async t=>{
  const {api}=await start(t);
  const a=await api('join',{channel:0,name:'First',coins:1e6});
  const b=await api('join',{channel:0,name:'Second'});
  const c=await api('join',{channel:1,name:'Third'});
  await api('sync',{actions:[{type:'chat',text:'<hello>'},{type:'walk',x:64,y:0}]},a.token);
  await new Promise(resolve=>setTimeout(resolve,180));
  const other=await api('sync',{},b.token);
  assert.equal(other.players.length,2);
  const first=other.players.find(p=>p.id===a.id);
  assert.ok(first.x>0);assert.equal(first.bag,undefined);
  assert.ok(other.events.some(e=>e.type==='chat'&&e.text==='hello'));
  assert.equal(JSON.stringify(other).includes(a.token),false);
  const alone=await api('sync',{},c.token);
  assert.equal(alone.players.length,1);assert.equal(alone.events.length,0);
  await api('leave',{},a.token);await api('sync',{},a.token,401);
  const back=await api('join',{channel:0},a.token);
  assert.equal(back.id,a.id);
  const resumed=await api('sync',{},a.token);
  assert.equal(resumed.players.find(p=>p.id===a.id).coins,60);
});

test('invalid sessions and malformed commands do not mutate the game',async t=>{
  const {api}=await start(t);
  await api('join',{channel:-1},'',400);
  await api('sync',{},'fake',401);
  const user=await api('join',{channel:2});
  const bad=[{type:'walk',x:'not a number',y:9},{type:'buy'},{type:'skill',i:99},{type:'equip',i:-1},{type:'rank',i:'map'},null];
  const {players}=await api('sync',{actions:bad},user.token);
  assert.equal(players[0].x,0);assert.equal(players[0].coins,60);
});
