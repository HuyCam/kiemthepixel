'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {host}=require('../server.js');

test('host serves exactly the client bundle and refuses server files',async t=>{
  const s=host();
  await new Promise(resolve=>s.listen(0,'127.0.0.1',resolve));
  t.after(()=>s.close());
  const base='http://127.0.0.1:'+s.address().port;
  const page=await (await fetch(base)).text();
  const files=Array.from(page.matchAll(/(?:src|href)="([^"]+)"/g),m=>m[1]);
  assert.ok(files.includes('src/client.js'));
  for(const file of files)assert.equal((await fetch(base+'/'+file)).status,200);
  for(const hidden of ['.git/config','server.js','.env','test/game.test.js','party/join'])
    assert.equal((await fetch(base+'/'+hidden)).status,404);
  assert.equal((await fetch(base,{method:'POST'})).status,404);
});
