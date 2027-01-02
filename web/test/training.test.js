'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const net=require('node:net');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
globalThis.VK??={};
require('../training.js');
const {KEY,address,meter,scenes,keep}=VK.trainingTools;

const temp=t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vankiem-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  return dir;
};
const freePort=()=>new Promise(resolve=>{
  const probe=net.createServer().listen(0,'127.0.0.1',()=>{
    const {port}=probe.address();probe.close(()=>resolve(port));
  });
});
// Minifiers may write Vietnamese letters as escapes.
const plain=text=>text.replace(/\\u([0-9a-fA-F]{4})|\\x([0-9a-fA-F]{2})/g,(_,a,b)=>String.fromCharCode(parseInt(a||b,16)));
// Text that only the training ground and the siege hold.
const marks=[KEY,'Sân Luyện','Training ground','tp-drawer','catalogTabs',
  // Ba Cửa: its map, rules, screens and styles.
  'Ba Cửa','Three Roads','Đường giữa','Đại Đường','Clan Hall','siegeTools','siegeArt=','siege:launch','sg-roads','widemap',
  // The build menu and what it sells.
  'buildScreen','buildTools','bd-card','siege:bd.','Xây thủ',
  // The screens of a stage and where they keep its results.
  'stageScreen=','stageTools','siege:st.','vankiem.siege.v1','Sơn Trại','st-boss','heavenly-dev','heavenly-wind','summonSound','heavenly.key'];

test('a production build holds the game and nothing of the training ground',{timeout:60000},async t=>{
  const out=temp(t);
  const {build}=await import('vite');
  await build({configFile:path.join(root,'vite.config.mjs'),logLevel:'silent',build:{outDir:out,emptyOutDir:true}});
  const files=fs.readdirSync(out,{recursive:true}).filter(f=>/\.(js|css|html)$/.test(f));
  assert.ok(!fs.readdirSync(out,{recursive:true}).some(f=>f.includes('heavenly-dev')||f.includes('heavenly-wind')||f.includes('storm.wav')));
  const all=plain(files.map(f=>fs.readFileSync(path.join(out,f),'utf8')).join('\n'));
  assert.ok(all.includes('vankiem.solo.v1')&&all.includes('Bến Hoa Đăng'),'the game itself is in the build');
  for(const mark of marks)assert.ok(!all.includes(mark),mark);
});

test('the dev server serves the training ground',{timeout:30000},async t=>{
  process.env.PORT=String(await freePort());
  delete process.env.HOST;
  const {createServer}=await import('vite');
  // Its own cache, so a dev server that is running is left alone.
  const vite=await createServer({configFile:path.join(root,'vite.dev.config.mjs'),mode:'dev',cacheDir:temp(t),logLevel:'silent'});
  await vite.listen();
  t.after(()=>vite.close());
  const get=async file=>{
    const res=await fetch('http://127.0.0.1:'+process.env.PORT+'/'+file);
    assert.equal(res.status,200,file);
    return plain(await res.text());
  };
  assert.match(await get('main.js'),/dev\.js/);
  assert.match(await get('dev.js'),/siege\/catalog\.js[\s\S]*training\.js[\s\S]*training\.css/);
  assert.ok((await get('training.js')).includes(KEY));
  assert.match(await get('siege.js'),/siegeScreen/);
  assert.match(await get('stage.js'),/stageScreen/);
  assert.match(await get('siege.css'),/sg-roads/);
  assert.match(await get('build.js'),/buildScreen/);
  for(const file of ['maps/training.js','maps/gates.js','siege/siege.js','siege/catalog.js','siege/training.js','siege/draw.js'])await get('@fs'+path.join(root,'offline/src',file));
});

test('the address is read, and values that make no sense are left out',()=>{
  assert.deepEqual(address(''),{map:'training',scene:undefined,school:undefined,level:undefined,seed:undefined});
  assert.deepEqual(address('?scene=duel&school=7&level=20&seed=42'),{map:'training',scene:'duel',school:7,level:20,seed:42});
  assert.equal(address('?map=ferry').map,'ferry');
  assert.equal(address('?map=moon').map,'training');
  assert.equal(address('?school=0&seed=0').school,0);
  assert.deepEqual(address('?map=gates&roads=2&level=30'),{map:'gates',scene:undefined,school:undefined,level:30,seed:undefined,roads:2});
  assert.equal(address('?map=gates&roads=3').roads,3);
  for(const bad of ['0','4','x','','1.5'])assert.ok(!('roads' in address('?map=gates&roads='+bad)),bad);
  for(const bad of ['11','-1','1.5','x','','1e1',' 3'])assert.equal(address('?school='+encodeURIComponent(bad)).school,undefined,bad);
  assert.equal(address('?level=0').level,undefined);
  assert.equal(address('?level=121').level,undefined);
  assert.equal(address('?seed=99999999999999999999').seed,undefined);
  assert.equal(address('?scene=%3Cscript%3E').scene,undefined);
});

test('damage is measured over the last five seconds of game time, by skill, per cast and to the kill',()=>{
  const m=meter();
  m.cast('0:1',['A','A']);
  m.hit({t:1,amount:100,key:'0:1',foe:1});
  m.hit({t:1,amount:50,key:'0:1',foe:2});
  m.hit({t:3,amount:200,key:'burn',name:['B','B'],foe:1,dead:true});
  // Whatever else strikes a dead foe in the same step counts as damage, not as a second kill.
  m.hit({t:3,amount:10,key:'burn',foe:1,dead:true});
  let r=m.report(3);
  assert.equal(r.total,360);assert.equal(r.hits,4);assert.equal(r.dps,72);
  assert.equal(r.kills,1);assert.equal(r.last,2);assert.equal(r.average,2);
  assert.deepEqual(r.rows.map(o=>[o.key,o.damage,o.hits,o.casts,o.perCast]),[['burn',210,2,0,null],['0:1',150,2,1,2]]);
  r=m.report(6);
  assert.equal(r.dps,42);assert.equal(r.total,360);
  assert.equal(m.report(8).dps,0);
  // A foe taken away by hand is forgotten.
  m.forget();
  m.hit({t:9,amount:5,key:'0:1',foe:2,dead:true});
  assert.equal(m.report(9).last,0);
  m.reset();
  assert.deepEqual(m.report(10),{dps:0,total:0,hits:0,kills:0,last:null,average:null,rows:[]});
  for(let i=0;i<5000;i++)m.hit({t:i*.01,amount:1,key:'x'});
  assert.ok(Math.abs(m.report(49.99).dps-100)<1);
});

test('saved scenes survive damaged storage, and a name is kept once',()=>{
  for(const text of [null,'','{','{}','7','[1,null,{"name":2}]'])assert.deepEqual(scenes(text),[],String(text));
  const list=keep(keep([],'a',{n:1}),'b',{n:2});
  assert.deepEqual(keep(list,'a',{n:3}).map(s=>[s.name,s.data.n]),[['b',2],['a',3]]);
  assert.deepEqual(scenes(JSON.stringify(list)),list);
});
