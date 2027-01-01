'use strict';
// Siege skill sounds for Thương Thiên Nhẫn, with a fake audio player.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');

for(const file of ['world','game','maps/gates','siege/units','siege/heroes','siege/spells',
  'siege/kits/flame','siege/defense','siege/siege','siege/catalog','siege/training'])
  require('../../offline/src/'+file+'.js');
require('../sfx.js');
const {VK}=globalThis;

function wavStart(file) {
  const buf=fs.readFileSync(file);
  const sr=buf.readUInt32LE(24),ch=buf.readUInt16LE(22),bits=buf.readUInt16LE(34);
  assert.equal(bits,16);
  let off=12;
  while(off+8<=buf.length) {
    const id=buf.toString('ascii',off,off+4),size=buf.readUInt32LE(off+4);
    if(id==='data') {
      const n=Math.floor(size/(bits/8)/ch);
      for(let i=0;i<n;i++) {
        let peak=0;
        for(let c=0;c<ch;c++)peak=Math.max(peak,Math.abs(buf.readInt16LE(off+8+(i*ch+c)*2))/32768);
        if(peak>=0.02)return i/sr;
      }
      return null;
    }
    off+=8+size+(size&1);
  }
  return null;
}

test('finished flame clips start within 10 ms',()=>{
  const dir=path.join(root,'offline/assets/sfx/nhan');
  let total=0;
  for(const name of VK.nhanSfx.names) {
    const file=path.join(dir,name+'.wav');
    total+=fs.statSync(file).size;
    const start=wavStart(file);
    assert.ok(start!==null&&start<=0.01,name+' start '+start);
  }
  assert.ok(total<1.5e6,'total '+total);
  assert.match(fs.readFileSync(path.join(dir,'SOURCES.txt'),'utf8'),/fire whoosh/);
});

function player() {
  const played=[],live=[];
  let t=0,n=0;
  const sfx=VK.makeSfx({
    now:()=>t,
    random:()=>((n=n*16807%2147483647)/2147483647),
    play(buf,rate,loop) {
      const voice={buf,rate,loop:!!loop,stop(){voice.stopped=true;const i=live.indexOf(voice);if(i>=0)live.splice(i,1)}};
      played.push(voice);live.push(voice);
      return voice;
    }
  });
  for(const name of VK.heavenSfx.names)sfx.put(name,{name});
  for(const name of VK.nhanSfx.names)sfx.put('nhan-'+name,{name:'nhan-'+name});
  sfx.setOn(true);sfx.allow();
  const state={siege:true,school:3,id:'solo',sound:true,running:true,x:0,y:0,down:0,coat:0};
  const hear=(e,over={})=>sfx.hear(e,{...state,...over});
  const tick=(dt=0,over={})=>{t+=dt;sfx.tick({...state,paused:false,...over})};
  return {sfx,played,live,hear,state,tick,names:()=>played.map(v=>v.buf.name)};
}

function battle({foes=[40],inner}={}) {
  const game=new VK.Game(5,VK.maps.gates,{roads:1}),p=game.add('solo',VK.training.hero());
  game.cheats=true;
  game.command(p,{type:'siege',what:'begin',school:3,set:'fire',roads:1});
  VK.battle.master(p);
  if(inner!==undefined)p.kit.ranks.inner=inner;
  game.events.length=0;
  for(const dx of foes)game.spawn('bandit',{x:p.x+dx,y:p.y},{behavior:'hold',max:1e6,once:true});
  const cast=i=>{p.cd=p.cd.map(()=>0);p.attack=0;p.chain=null;p.mp=VK.stats(p).mp;game.command(p,{type:'skill',i})};
  return {game,p,cast};
}

function feed(game,hear,p,over={}) {
  const events=game.events.splice(0);
  for(const e of events)hear({...e,id:e.id??p.id},over);
  return events;
}

test('casts play their own sound once, including a miss; E is never R',()=>{
  const miss=battle({foes:[]});
  const p=player();
  miss.game.command(miss.p,{type:'skill',i:0});
  const ev=feed(miss.game,p.hear,miss.p);
  assert.ok(ev.some(e=>e.type==='cast'&&e.i===1));
  assert.deepEqual(p.names(),['nhan-q']);

  for(const [slot,clip,id] of [[1,'nhan-w',2],[2,'nhan-e',3],[3,'nhan-r',96],[4,'nhan-c',38]]) {
    const b=battle({foes:[]});
    const q=player();
    b.game.command(b.p,{type:'skill',i:slot});
    const got=feed(b.game,q.hear,b.p);
    assert.ok(got.some(e=>e.type==='cast'&&e.i===id),clip+' id '+id);
    assert.deepEqual(q.names(),[clip],clip);
  }
});

test('basic attack plays a basic clip, and the hit waits for the spear',()=>{
  const b=battle({foes:[40]});
  const p=player();
  p.state.x=b.p.x;p.state.y=b.p.y;
  b.p.attack=0;b.p.cd[0]=0;
  b.game.use(b.p,0);
  feed(b.game,p.hear,b.p,{x:b.p.x,y:b.p.y});
  assert.ok(p.names().some(n=>n.startsWith('nhan-basic-')));
  assert.equal(p.names().filter(n=>n.startsWith('nhan-hit-')).length,0);
  p.tick(0.13,{x:b.p.x,y:b.p.y});
  assert.ok(p.names().some(n=>n.startsWith('nhan-hit-')));
});

test('refused casts play nothing',()=>{
  const b=battle();
  const p=player();
  b.cast(0);
  feed(b.game,p.hear,b.p);
  p.played.length=0;
  b.game.command(b.p,{type:'skill',i:0});
  feed(b.game,p.hear,b.p);
  assert.deepEqual(p.names(),[]);
  b.p.cd=b.p.cd.map(()=>0);b.p.attack=0;b.p.chain=null;b.p.mp=0;
  b.game.command(b.p,{type:'skill',i:0});
  feed(b.game,p.hear,b.p);
  assert.deepEqual(p.names(),[]);
});

test('lotus bursts only from inner rank 3, once',()=>{
  const low=battle({foes:[40],inner:2});
  const p=player();
  low.cast(1);
  feed(low.game,p.hear,low.p);
  assert.equal(p.names()[0],'nhan-w');
  for(let i=0;i<90;i++){low.game.step();feed(low.game,p.hear,low.p);p.tick(0.05)}
  assert.equal(p.names().filter(n=>n==='nhan-lotus').length,0);

  const high=battle({foes:[40],inner:3});
  const q=player();
  high.cast(1);
  feed(high.game,q.hear,high.p);
  let burstHits=0;
  for(let i=0;i<90;i++) {
    high.game.step();
    const ev=feed(high.game,q.hear,high.p);q.tick(0.05);
    if(ev.some(e=>e.type==='burst'))burstHits=q.names().filter(n=>n.startsWith('nhan-hit-')).length;
  }
  assert.equal(q.names().filter(n=>n==='nhan-lotus').length,1);
  assert.equal(q.names().filter(n=>n.startsWith('nhan-hit-')).length,burstHits);
});

test('the lance lands once, even with no foe, and stays silent if he falls first',()=>{
  const empty=battle({foes:[]});
  const p=player();
  empty.cast(3);
  feed(empty.game,p.hear,empty.p);
  assert.deepEqual(p.names(),['nhan-r']);
  for(let i=0;i<50;i++){empty.game.step();feed(empty.game,p.hear,empty.p);p.tick(0.05)}
  assert.equal(p.names().filter(n=>n==='nhan-land').length,1);

  const fallen=battle({foes:[]});
  const q=player();
  fallen.cast(3);
  feed(fallen.game,q.hear,fallen.p);
  fallen.game.siege.fall(fallen.p);
  feed(fallen.game,q.hear,fallen.p,{down:fallen.p.down});
  for(let i=0;i<50;i++){fallen.game.step();feed(fallen.game,q.hear,fallen.p,{down:fallen.p.down});q.tick(0.05,{down:fallen.p.down})}
  assert.equal(q.names().filter(n=>n==='nhan-land').length,0);
});

test('the coat loop starts once, lasts with the coat, and stops when it ends or sound goes off',()=>{
  const b=battle({foes:[]});
  const p=player();
  b.cast(4);
  feed(b.game,p.hear,b.p,{coat:b.p.coat});
  assert.deepEqual(p.names(),['nhan-c']);
  p.tick(0,{coat:b.p.coat});
  assert.equal(p.names().filter(n=>n==='nhan-coat').length,1);
  p.tick(0,{coat:b.p.coat});
  assert.equal(p.names().filter(n=>n==='nhan-coat').length,1);
  b.cast(4);
  feed(b.game,p.hear,b.p,{coat:b.p.coat});
  p.tick(0,{coat:b.p.coat});
  assert.equal(p.live.filter(v=>v.buf.name==='nhan-coat'&&!v.stopped).length,1);

  p.sfx.setOn(false);
  assert.ok(p.played.find(v=>v.buf.name==='nhan-coat').stopped);

  const q=player();
  b.p.coat=8;
  q.tick(0,{coat:8});
  q.sfx.hush();
  assert.ok(q.played.find(v=>v.buf.name==='nhan-coat')?.stopped);
  q.tick(0,{coat:8,paused:true});
  assert.equal(q.live.filter(v=>v.buf.name==='nhan-coat'&&!v.stopped).length,0);
  q.tick(0,{coat:0});
  assert.equal(q.live.filter(v=>v.buf.name==='nhan-coat'&&!v.stopped).length,0);
});

test('Q hits wait, burning ticks do not, and a miss has no hit',()=>{
  const miss=battle({foes:[]});
  const p=player();
  miss.cast(0);
  feed(miss.game,p.hear,miss.p);
  p.tick(0.3);
  assert.deepEqual(p.names(),['nhan-q']);

  const b=battle({foes:[40]});
  const q=player();
  q.state.x=b.p.x;q.state.y=b.p.y;
  b.cast(0);
  feed(b.game,q.hear,b.p,{x:b.p.x,y:b.p.y});
  assert.equal(q.names().filter(n=>n.startsWith('nhan-hit-')).length,0);
  q.tick(0.2,{x:b.p.x,y:b.p.y});
  assert.ok(q.names().some(n=>n.startsWith('nhan-hit-')));

  const coat=battle({foes:[30]});
  const r=player();
  coat.cast(4);
  feed(coat.game,r.hear,coat.p);
  r.played.length=0;
  for(let i=0;i<25;i++){coat.game.step();feed(coat.game,r.hear,coat.p,{coat:coat.p.coat});r.tick(0.05,{coat:coat.p.coat})}
  assert.equal(r.names().filter(n=>n.startsWith('nhan-hit-')).length,0);
});

test('one blow on a crowd plays one hit, and R stays under the limit',()=>{
  const foes=Array.from({length:60},(_,i)=>36+(i%10)*3);
  const b=battle({foes});
  b.game.enemies.forEach((m,i)=>{m.x=b.p.x+30+(i%8)*6;m.y=b.p.y+((i%5)-2)*8});
  const p=player();
  p.state.x=b.p.x;p.state.y=b.p.y;
  b.game.use(b.p,0);
  const first=feed(b.game,p.hear,b.p,{x:b.p.x,y:b.p.y});
  assert.ok(first.filter(e=>e.type==='damage'&&e.foe).length>1);
  p.tick(0.2,{x:b.p.x,y:b.p.y});
  assert.equal(p.names().filter(n=>n.startsWith('nhan-hit-')).length,1);

  const r=battle({foes});
  r.game.enemies.forEach((m,i)=>{m.x=r.p.x+40+(i%8)*8;m.y=r.p.y+((i%5)-2)*8});
  const q=player();
  r.cast(3);
  feed(r.game,q.hear,r.p);
  let most=0;
  for(let i=0;i<50;i++) {
    r.game.step();q.tick(0.05);
    feed(r.game,q.hear,r.p);
    most=Math.max(most,q.live.filter(v=>v.hit&&!v.stopped).length);
  }
  assert.ok(most<=3,'most '+most);
  assert.equal(q.names().filter(n=>n==='nhan-land').length,1);
});

test('sound off plays nothing, and turning it off stops R and the coat',()=>{
  const b=battle({foes:[]});
  const p=player();
  p.sfx.setOn(false);
  b.cast(1);
  feed(b.game,e=>p.hear(e,{sound:false}),b.p);
  assert.deepEqual(p.names(),[]);

  const q=player();
  q.hear({type:'cast',id:'solo',i:96,school:3});
  q.tick(0,{coat:8});
  q.sfx.setOn(false);
  assert.ok(q.played.every(v=>v.stopped));
});

test('changing hero plays only that hero, and heaven clips stay the same',()=>{
  const p=player();
  p.hear({type:'cast',id:'solo',i:6,school:1},{school:1});
  assert.deepEqual(p.names(),['q']);
  p.hear({type:'cast',id:'solo',i:1,school:3},{school:3});
  assert.deepEqual(p.names(),['q','nhan-q']);
  assert.equal(p.hear({type:'cast',id:'solo',i:6,school:1},{school:3}),false);
});

test('a fight with sound on and off ends the same',()=>{
  const run=sound=>{
    const b=battle({foes:[40,55]});
    const p=player();
    if(!sound)p.sfx.setOn(false);
    b.cast(0);
    feed(b.game,e=>p.hear(e,{sound}),b.p);
    for(let i=0;i<20;i++){b.game.step();p.tick(0.05);feed(b.game,e=>p.hear(e,{sound}),b.p)}
    return {hp:b.p.hp,x:b.p.x,y:b.p.y,foes:b.game.enemies.map(m=>[m.hp,m.x,m.y])};
  };
  assert.deepEqual(run(true),run(false));
});

test('the client ticks the coat and loads both clip folders only in dev',()=>{
  const client=fs.readFileSync(path.join(root,'web/client.js'),'utf8');
  const dev=fs.readFileSync(path.join(root,'web/dev.js'),'utf8');
  const main=fs.readFileSync(path.join(root,'web/main.js'),'utf8');
  assert.match(client,/VK\.sfx\?\.tick/);
  assert.match(client,/clock\.paused\|\|!!screen/);
  assert.match(dev,/bootNhanSfx/);
  assert.match(dev,/sfx\/nhan/);
  assert.doesNotMatch(main,/sfx\.js/);
});
