'use strict';
// Siege skill sounds for Thương Thiên Vương, with a fake audio player.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');

for(const file of ['world','game','maps/gates','siege/units','siege/heroes','siege/spells',
  'siege/defense','siege/siege','siege/catalog','siege/training'])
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

test('finished clips start within 10 ms and stay near 1 MB',()=>{
  const dir=path.join(root,'offline/assets/sfx/heaven');
  let total=0;
  for(const name of VK.heavenSfx.names) {
    const file=path.join(dir,name+'.wav');
    total+=fs.statSync(file).size;
    const start=wavStart(file);
    assert.ok(start!==null&&start<=0.01,name+' start '+start);
  }
  assert.ok(total<1.2e6,'total '+total);
  assert.match(fs.readFileSync(path.join(dir,'SOURCES.txt'),'utf8'),/yodguard-spear_thrust/);
});

function player() {
  const played=[],live=[];
  let t=0,n=0;
  const sfx=VK.makeSfx({
    now:()=>t,
    random:()=>((n=n*16807%2147483647)/2147483647),
    play(buf,rate) {
      const voice={buf,rate,stop(){voice.stopped=true;const i=live.indexOf(voice);if(i>=0)live.splice(i,1)}};
      played.push(voice);live.push(voice);
      return voice;
    }
  });
  for(const name of VK.heavenSfx.names)sfx.put(name,{name});
  sfx.setOn(true);sfx.allow();
  const state={siege:true,school:1,id:'solo',sound:true,running:true};
  const hear=(e,over={})=>sfx.hear(e,{...state,...over});
  return {sfx,played,live,hear,state,tick(dt=0){t+=dt},names:()=>played.map(v=>v.buf.name)};
}

function battle({foes=[40],school=1,set='spear'}={}) {
  const game=new VK.Game(5,VK.maps.gates,{roads:1}),p=game.add('solo',VK.training.hero());
  game.cheats=true;
  game.command(p,{type:'siege',what:'begin',school,set,roads:1});
  VK.battle.master(p);
  game.events.length=0;
  for(const dx of foes)game.spawn('bandit',{x:p.x+dx,y:p.y},{behavior:'hold',max:1e6,once:true});
  const cast=i=>{p.cd=p.cd.map(()=>0);p.attack=0;p.chain=null;p.mp=VK.stats(p).mp;game.command(p,{type:'skill',i})};
  return {game,p,cast};
}

function feed(game,hear,p) {
  const events=game.events.splice(0);
  for(const e of events)hear({...e,id:e.id??p.id});
  return events;
}

const CAST={0:'basic',1:'w',2:'e',3:'r',4:'c'};
// Q is slot 0 in battle binds [6,4,8,10,9]: wait, slot 0 is Q id 6, not basic.
// Basic is skill command i:0? Battle binds: press uses slot. command skill i is the key slot.
// hits-view uses cast(slot) with slot 0 = Q. Basic is use of skill 0 via attack, or skill slot?
// client send('skill',{i:k}) with k 0..4. So slot 0 is Q (id 6), not basic.
// Basic attack is a separate path: auto or target. game.command skill with i? press(p, binds[slot]).
// For basic, command type skill i:0 casts Q in battle.
// Need the basic attack: look at how tests trigger it.

test('casts play their own sound once, including a miss',()=>{
  const {hear,names,played}=player();
  const miss=battle({foes:[]});
  miss.game.command(miss.p,{type:'skill',i:0});
  const ev=feed(miss.game,hear,miss.p);
  assert.ok(ev.some(e=>e.type==='cast'&&e.i===6));
  assert.deepEqual(names(),['q']);
  assert.equal(ev.filter(e=>e.type==='damage'&&e.foe).length,0);

  for(const [slot,clip] of [[1,'w'],[2,'e'],[3,'r'],[4,'c']]) {
    const b=battle({foes:[]});
    const p=player();
    b.game.command(b.p,{type:'skill',i:slot});
    feed(b.game,p.hear,b.p);
    assert.deepEqual(p.names(),[clip],clip);
  }
});

test('basic attack plays a basic clip',()=>{
  const b=battle({foes:[40]});
  const p=player();
  b.p.attack=0;b.p.cd[0]=0;
  b.game.use(b.p,0);
  feed(b.game,p.hear,b.p);
  assert.ok(p.names().some(n=>n.startsWith('basic-')));
  assert.ok(p.names().some(n=>n.startsWith('hit-')));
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

test('one blow on a crowd plays one hit, and E stays under the limit',()=>{
  const foes=Array.from({length:60},(_,i)=>36+(i%10)*3);
  const b=battle({foes});
  // Spread the crowd so they stay in reach of E.
  b.game.enemies.forEach((m,i)=>{m.x=b.p.x+30+(i%8)*6;m.y=b.p.y+((i%5)-2)*8});
  const p=player();
  b.game.use(b.p,0);
  const first=feed(b.game,p.hear,b.p);
  assert.ok(first.filter(e=>e.type==='damage'&&e.foe).length>1);
  assert.equal(p.names().filter(n=>n.startsWith('hit-')).length,1);

  const e=battle({foes});
  e.game.enemies.forEach((m,i)=>{m.x=e.p.x+30+(i%8)*6;m.y=e.p.y+((i%5)-2)*8});
  const q=player();
  e.cast(2);
  feed(e.game,q.hear,e.p);
  let most=q.live.filter(v=>v.hit).length;
  for(let i=0;i<30;i++) {
    e.game.step();q.tick(0.05);
    feed(e.game,q.hear,e.p);
    most=Math.max(most,q.live.filter(v=>v.hit&&!v.stopped).length);
  }
  assert.ok(q.names().filter(n=>n.startsWith('hit-')).length<=10);
  assert.ok(most<=3,'most '+most);
});

test('sound off, or no click yet, plays nothing and queues nothing',()=>{
  const b=battle({foes:[]});
  const p=player();
  p.sfx.setOn(false);
  b.cast(1);
  feed(b.game,e=>p.hear(e,{sound:false}),b.p);
  assert.deepEqual(p.names(),[]);
  p.sfx.setOn(true);
  assert.deepEqual(p.names(),[]);

  const q=player();
  q.sfx.setOn(true);
  const early=battle({foes:[]});
  early.cast(1);
  feed(early.game,e=>q.sfx.hear(e,{siege:true,school:1,id:'solo',sound:true,running:false}),early.p);
  assert.deepEqual(q.names(),[]);
  q.hear({type:'cast',id:'solo',i:4,school:1});
  assert.deepEqual(q.names(),['w']);
});

test('turning sound off stops R, and a missing clip is silence',()=>{
  const p=player();
  p.hear({type:'cast',id:'solo',i:10,school:1});
  assert.deepEqual(p.names(),['r']);
  p.sfx.setOn(false);
  assert.ok(p.played[0].stopped);

  const q=player();
  q.sfx.put('q',null);
  assert.equal(q.hear({type:'cast',id:'solo',i:6,school:1}),true);
  q.hear({type:'cast',id:'solo',i:4,school:1});
  assert.deepEqual(q.names(),['w']);
});

test('pause, defeat and a new hero stop long sounds',()=>{
  const p=player();
  p.hear({type:'cast',id:'solo',i:10,school:1});
  p.sfx.hush();
  assert.ok(p.played[0].stopped);
  const q=player();
  q.hear({type:'cast',id:'solo',i:10,school:1});
  q.hear({type:'lost'});
  assert.ok(q.played[0].stopped);
});

test('other heroes and fights without a siege keep the old path',()=>{
  const p=player();
  assert.equal(p.hear({type:'cast',id:'solo',i:0,school:8},{school:8}),false);
  assert.equal(p.hear({type:'cast',id:'solo',i:6,school:1},{siege:false}),false);
  assert.deepEqual(p.names(),[]);
});

test('the same version never plays twice in a row',()=>{
  const p=player();
  const seen=[];
  for(let i=0;i<8;i++) {
    p.hear({type:'cast',id:'solo',i:0,school:1});
    seen.push(p.names().at(-1));
    p.tick(0.4);
  }
  for(let i=1;i<seen.length;i++)assert.notEqual(seen[i],seen[i-1]);
});

test('a fight with sound on and off ends the same',()=>{
  const run=sound=>{
    const b=battle({foes:[40,55]});
    const p=player();
    if(!sound)p.sfx.setOn(false);
    b.cast(0);
    feed(b.game,e=>p.hear(e,{sound}),b.p);
    for(let i=0;i<20;i++){b.game.step();feed(b.game,e=>p.hear(e,{sound}),b.p)}
    return {hp:b.p.hp,x:b.p.x,y:b.p.y,foes:b.game.enemies.map(m=>[m.hp,m.x,m.y])};
  };
  assert.deepEqual(run(true),run(false));
});

test('the client skips the beep for this hero and loads clips only in dev',()=>{
  const client=fs.readFileSync(path.join(root,'web/client.js'),'utf8');
  const dev=fs.readFileSync(path.join(root,'web/dev.js'),'utf8');
  const main=fs.readFileSync(path.join(root,'web/main.js'),'utf8');
  assert.match(client,/VK\.sfx\?\.hear/);
  assert.match(client,/if\(!took&&\['cast'/);
  assert.match(dev,/bootHeavenSfx/);
  assert.doesNotMatch(main,/sfx\.js/);
});

test('the storm clip is mono, quieter than the impact, and listed with its source',()=>{
  const dir=path.join(root,'offline/assets/sfx/heaven');
  const file=path.join(dir,'storm.wav');
  const buf=fs.readFileSync(file);
  assert.equal(buf.readUInt16LE(22),1);
  assert.equal(buf.readUInt32LE(24),44100);
  const peak=b=>{
    let off=12,best=0;
    while(off+8<=b.length){
      const id=b.toString('ascii',off,off+4),size=b.readUInt32LE(off+4);
      if(id==='data'){
        for(let i=0;i<size;i+=2)best=Math.max(best,Math.abs(b.readInt16LE(off+8+i))/32768);
        return best;
      }
      off+=8+size+(size&1);
    }
    return best;
  };
  assert.ok(peak(buf)<peak(fs.readFileSync(path.join(dir,'r.wav'))));
  assert.ok(fs.statSync(file).size>500000);
  assert.match(fs.readFileSync(path.join(dir,'SOURCES.txt'),'utf8'),/wings_of_freedom-storm-417583/);
});

test('the storm starts once per cast, is not cut by other clips, and fades when stopped',()=>{
  const p=player();
  p.sfx.put('storm',{name:'storm'});
  p.hear({type:'summonSound',clip:'w'});
  assert.deepEqual(p.names(),['w','storm']);
  const storm=p.played.find(v=>v.buf.name==='storm');
  assert.equal(storm.rate,1);
  p.hear({type:'summonSound',clip:'q'});
  p.hear({type:'cast',id:'solo',i:6,school:1});
  p.hear({type:'damage',foe:1,via:6,x:0,y:0});
  assert.ok(!storm.stopped);
  assert.ok(p.live.includes(storm));
  p.hear({type:'summonSound',clip:'storm-stop'});
  assert.ok(storm.stopped);
  const q=player();
  q.sfx.put('storm',{name:'storm'});
  q.hear({type:'summonSound',clip:'w'});
  q.hear({type:'summonSound',clip:'w'});
  assert.equal(q.played.filter(v=>v.buf.name==='storm').length,2);
  const r=player();
  r.sfx.put('storm',{name:'storm'});
  r.hear({type:'summonSound',clip:'w'});
  r.sfx.setOn(false);
  assert.ok(r.played.find(v=>v.buf.name==='storm').stopped);
  const s=player();
  s.sfx.put('storm',{name:'storm'});
  s.hear({type:'summonSound',clip:'w'});
  s.sfx.hush();
  assert.ok(s.played.find(v=>v.buf.name==='storm').stopped);
});
