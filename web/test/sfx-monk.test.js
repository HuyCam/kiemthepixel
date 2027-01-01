'use strict';
// Siege skill sounds for Thiếu Lâm, with a fake audio player.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');

for(const file of ['world','game','maps/gates','siege/units','siege/heroes','siege/spells',
    'siege/kits/monk','siege/defense','siege/siege','siege/catalog','siege/training'])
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

test('finished monk clips start within 10 ms',()=>{
  const dir=path.join(root,'offline/assets/sfx/monk');
  let total=0;
  for(const name of VK.monkSfx.names) {
    const file=path.join(dir,name+'.wav');
    total+=fs.statSync(file).size;
    const start=wavStart(file);
    assert.ok(start!==null&&start<=0.01,name+' start '+start);
  }
  assert.ok(total<1.3e6,'total '+total);
  assert.match(fs.readFileSync(path.join(dir,'SOURCES.txt'),'utf8'),/staff swing/);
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
  for(const name of VK.monkSfx.names)sfx.put('monk-'+name,{name:'monk-'+name});
  sfx.setOn(true);sfx.allow();
  const state={siege:true,school:6,id:'solo',sound:true,running:true,x:0,y:0,down:0};
  const hear=(e,over={})=>sfx.hear(e,{...state,...over});
  const tick=(dt=0,over={})=>{t+=dt;sfx.tick({...state,paused:false,...over})};
  return {sfx,played,live,hear,state,tick,names:()=>played.map(v=>v.buf.name)};
}

function battle({foes=[40]}={}) {
  const game=new VK.Game(5,VK.maps.gates,{roads:1}),p=game.add('solo',VK.training.hero());
  game.cheats=true;
  game.command(p,{type:'siege',what:'begin',school:6,set:'bell',roads:1});
  VK.battle.master(p);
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

test('casts play their own sound once, including a miss',()=>{
  const miss=battle({foes:[]});
  const p=player();
  miss.game.command(miss.p,{type:'skill',i:0});
  const ev=feed(miss.game,p.hear,miss.p);
  assert.ok(ev.some(e=>e.type==='cast'&&e.i===40));
  assert.deepEqual(p.names(),['monk-q']);

  for(const [slot,clip,id] of [[1,'monk-w',90],[2,'monk-e',42],[3,'monk-r',92],[4,'monk-c',91]]) {
    const b=battle({foes:[]});
    const q=player();
    b.game.command(b.p,{type:'skill',i:slot});
    const got=feed(b.game,q.hear,b.p);
    assert.ok(got.some(e=>e.type==='cast'&&e.i===id),clip+' id '+id);
    assert.deepEqual(q.names(),[clip],clip);
  }
});

test('basic attack plays a basic clip, and the hit waits for the staff',()=>{
  const b=battle({foes:[40]});
  const p=player();
  p.state.x=b.p.x;p.state.y=b.p.y;
  b.p.attack=0;b.p.cd[0]=0;
  b.game.use(b.p,0);
  feed(b.game,p.hear,b.p,{x:b.p.x,y:b.p.y});
  assert.ok(p.names().some(n=>n.startsWith('monk-basic-')));
  assert.equal(p.names().filter(n=>n.startsWith('monk-hit-')).length,0);
  p.tick(0.11,{x:b.p.x,y:b.p.y});
  assert.ok(p.names().some(n=>n.startsWith('monk-hit-')));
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

test('E and R land once, even with no foe, and stay silent if he falls first',()=>{
  for(const [slot,castClip,landClip,steps] of [[2,'monk-e','monk-eland',20],[3,'monk-r','monk-land',25]]) {
    const empty=battle({foes:[]});
    const p=player();
    empty.cast(slot);
    feed(empty.game,p.hear,empty.p);
    assert.deepEqual(p.names(),[castClip],castClip);
    for(let i=0;i<steps;i++){empty.game.step();feed(empty.game,p.hear,empty.p);p.tick(0.05)}
    assert.equal(p.names().filter(n=>n===landClip).length,1,landClip);

    const fallen=battle({foes:[]});
    const q=player();
    fallen.cast(slot);
    feed(fallen.game,q.hear,fallen.p);
    fallen.game.siege.fall(fallen.p);
    feed(fallen.game,q.hear,fallen.p,{down:fallen.p.down});
    for(let i=0;i<steps;i++){fallen.game.step();feed(fallen.game,q.hear,fallen.p,{down:fallen.p.down});q.tick(0.05,{down:fallen.p.down})}
    assert.equal(q.names().filter(n=>n===landClip).length,0,landClip+' fallen');
  }
});

test('Q hits wait for each blow, a miss has no hit, and roar pull and landings add none',()=>{
  const miss=battle({foes:[]});
  const p=player();
  miss.cast(0);
  feed(miss.game,p.hear,miss.p);
  p.tick(0.8);
  assert.deepEqual(p.names(),['monk-q']);

  const b=battle({foes:[40]});
  const q=player();
  q.state.x=b.p.x;q.state.y=b.p.y;
  b.cast(0);
  feed(b.game,q.hear,b.p,{x:b.p.x,y:b.p.y});
  let hits=0,blows=0;
  for(let i=0;i<20;i++) {
    b.game.step();
    const ev=feed(b.game,q.hear,b.p,{x:b.p.x,y:b.p.y});
    q.tick(0.05,{x:b.p.x,y:b.p.y});
    if(ev.some(e=>e.type==='blow'&&e.i===40)) {
      blows++;
      const now=q.names().filter(n=>n.startsWith('monk-hit-')).length;
      assert.ok(now-hits<=1,'blow '+blows+' hits '+(now-hits));
      hits=now;
    }
  }
  assert.equal(blows,5);
  assert.ok(hits>=1&&hits<=5,'hits '+hits);

  for(const slot of [2,3,4]) {
    const c=battle({foes:[40]});
    const r=player();
    c.cast(slot);
    feed(c.game,r.hear,c.p);
    r.played.length=0;
    for(let i=0;i<25;i++){c.game.step();feed(c.game,r.hear,c.p);r.tick(0.05)}
    assert.equal(r.names().filter(n=>n.startsWith('monk-hit-')).length,0,'slot '+slot);
  }
});

test('one blow on a crowd plays one hit, and Q stays under the limit',()=>{
  const foes=Array.from({length:60},(_,i)=>36+(i%10)*3);
  const b=battle({foes});
  b.game.enemies.forEach((m,i)=>{m.x=b.p.x+30+(i%8)*6;m.y=b.p.y+((i%5)-2)*8});
  const p=player();
  p.state.x=b.p.x;p.state.y=b.p.y;
  b.game.use(b.p,0);
  const first=feed(b.game,p.hear,b.p,{x:b.p.x,y:b.p.y});
  assert.ok(first.filter(e=>e.type==='damage'&&e.foe).length>1);
  p.tick(0.2,{x:b.p.x,y:b.p.y});
  assert.equal(p.names().filter(n=>n.startsWith('monk-hit-')).length,1);

  const qbattle=battle({foes});
  qbattle.game.enemies.forEach((m,i)=>{m.x=qbattle.p.x+30+(i%8)*6;m.y=qbattle.p.y+((i%5)-2)*8});
  const q=player();
  qbattle.cast(0);
  feed(qbattle.game,q.hear,qbattle.p);
  let most=0;
  for(let i=0;i<25;i++) {
    qbattle.game.step();q.tick(0.05);
    feed(qbattle.game,q.hear,qbattle.p);
    most=Math.max(most,q.live.filter(v=>v.hit&&!v.stopped).length);
  }
  assert.ok(most<=3,'most '+most);
});

test('sound off plays nothing, and turning it off stops W and R',()=>{
  const b=battle({foes:[]});
  const p=player();
  p.sfx.setOn(false);
  b.cast(1);
  feed(b.game,e=>p.hear(e,{sound:false}),b.p);
  assert.deepEqual(p.names(),[]);

  const q=player();
  q.hear({type:'cast',id:'solo',i:90,school:6});
  q.hear({type:'cast',id:'solo',i:92,school:6});
  q.sfx.setOn(false);
  assert.ok(q.played.every(v=>v.stopped));
});

test('pause, defeat and recast stop long sounds, and a recast does not stack',()=>{
  const p=player();
  p.hear({type:'cast',id:'solo',i:90,school:6});
  p.sfx.hush();
  assert.ok(p.played[0].stopped);

  const q=player();
  q.hear({type:'cast',id:'solo',i:92,school:6});
  q.hear({type:'lost'});
  assert.ok(q.played[0].stopped);

  const r=player();
  r.hear({type:'cast',id:'solo',i:90,school:6});
  r.hear({type:'cast',id:'solo',i:90,school:6});
  assert.equal(r.live.filter(v=>v.buf.name==='monk-w'&&!v.stopped).length,1);
});

test('changing hero plays only that hero, and earlier clips stay the same',()=>{
  const p=player();
  p.hear({type:'cast',id:'solo',i:6,school:1},{school:1});
  assert.deepEqual(p.names(),['q']);
  p.hear({type:'cast',id:'solo',i:1,school:3},{school:3});
  assert.deepEqual(p.names(),['q','nhan-q']);
  p.hear({type:'cast',id:'solo',i:40,school:6},{school:6});
  assert.deepEqual(p.names(),['q','nhan-q','monk-q']);
  assert.equal(p.hear({type:'cast',id:'solo',i:6,school:1},{school:6}),false);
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

test('the same version never plays twice in a row',()=>{
  const p=player();
  const seen=[];
  for(let i=0;i<8;i++) {
    p.hear({type:'cast',id:'solo',i:0,school:6});
    seen.push(p.names().at(-1));
    p.tick(0.4);
  }
  for(let i=1;i<seen.length;i++)assert.notEqual(seen[i],seen[i-1]);
});

test('the client loads monk clips only in dev',()=>{
  const client=fs.readFileSync(path.join(root,'web/client.js'),'utf8');
  const dev=fs.readFileSync(path.join(root,'web/dev.js'),'utf8');
  const main=fs.readFileSync(path.join(root,'web/main.js'),'utf8');
  assert.match(client,/VK\.sfx\?\.hear/);
  assert.match(dev,/bootMonkSfx/);
  assert.match(dev,/sfx\/monk/);
  assert.doesNotMatch(main,/sfx\.js/);
});
