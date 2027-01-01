'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../src/world.js');
require('../src/game.js');
require('../src/paint.js');
require('../src/maps/training.js');
require('../src/maps/gates.js');
require('./three-roads.js');
require('../src/siege/units.js');
require('../src/siege/casters.js');
require('../src/siege/defense.js');
require('../src/siege/squads.js');
require('../src/siege/siege.js');
require('../src/siege/catalog.js');
require('../src/siege/training.js');

const {Game,maps,monsters,training,catalog,wavePatterns,stats}=VK;
// The middle road of Ba Cửa runs straight west along y = 750, from x = 4650.
const Y=750,EAST=4650;
function battle(map=maps.gates) {
  const game=new Game(5,map,{roads:3}),p=game.add('solo',training.hero()),{siege}=game,seen=[];
  const dev=(what,more={})=>{game.cheats=true;game.command(p,{type:'dev',what,...more});game.cheats=false};
  const advance=n=>{for(let i=0;i<n;i++){game.step();seen.push(...game.events);game.events.length=0}};
  const of=type=>{seen.push(...game.events);game.events.length=0;return seen.filter(e=>e.type===type)};
  const raider=(kind,x,more={})=>siege.send(kind,map===maps.gates?0:1,{along:EAST-x,shift:0,gait:1,...more});
  Object.assign(p,{x:map===maps.gates?200:4600,y:map===maps.gates?540:250});
  return {game,p,siege,defense:siege.defense,dev,advance,of,raider};
}
// A cast of 1 s that 100 wounds break, on a bandit; `done` counts how often it came through.
function casting(b,kind='bandit') {
  const m=b.raider(kind,2000,{max:1e6}),out={m,done:0};
  assert.ok(b.siege.cast(m,{time:1,guard:100,name:['Thử','Try'],done:()=>out.done++}));
  return out;
}

test('a caster stands still, and the move comes when the time is up',()=>{
  const b=battle(),c=casting(b),{x}=c.m;
  b.advance(19);
  assert.deepEqual([c.m.x,c.done,!!c.m.casting],[x,0,true]);
  assert.equal(b.siege.cast(c.m,{time:1,guard:1}),false,'one cast at a time');
  b.advance(1);
  assert.deepEqual([c.done,c.m.casting],[1,null]);
  b.advance(10);assert.ok(c.m.x<x);
});

test('enough wounds break a cast and he reels for 2 s; a stun, a freeze or a hold ends it too',()=>{
  const b=battle(),c=casting(b);
  b.siege.smite(c.m,60);
  assert.equal(c.m.casting.guard,40);
  b.game.hurt(b.p,c.m,40);
  assert.deepEqual([c.m.casting,c.m.stun,b.of('broken').map(e=>e.id)],[null,2,[c.m.id]]);
  b.advance(60);assert.equal(c.done,0);
  for(const state of ['stun','frozen','held']) {
    const d=casting(b);
    d.m[state]=1;b.advance(1);
    assert.equal(d.m.casting,null,state);assert.equal(d.done,0);
  }
  assert.equal(b.of('broken').length,4);
});

test('the dark monk\'s bell lets a tenth of a wound through for 5 s, every 14 s once he fights',()=>{
  const b=battle(),m=b.raider('dark-monk',3000,{max:1e6});
  const blow=()=>{const was=m.hp;b.siege.smite(m,100);return was-m.hp};
  b.advance(100);
  assert.equal(b.of('bell').length,0,'he has not fought yet');
  assert.equal(blow(),100);
  b.advance(25);
  assert.equal(b.of('bell').length,1);assert.equal(blow(),10);
  b.advance(90);assert.equal(blow(),10);
  b.advance(10);assert.equal(blow(),100);assert.equal(b.of('bellend').length,1);
  b.advance(180);assert.equal(b.of('bell').length,2);
});

// A sorcerer with a squad beside him, a hero too, and a tower among them; a gate stands apart.
function storm() {
  const b=battle(),{defense,p,game}=b;
  const x=defense.posts(0)[0];
  const squad=defense.place('squad-infantry',0,0);
  const crew=defense.allies.filter(a=>a.squad===squad.id);
  // Men who can take it, held where they stand.
  for(const a of crew)Object.assign(a,{hp:1000,max:1000,x:x-60,y:Y,post_x:x-60,post_y:Y,stun:99});
  const m=b.raider('sorcerer',x+100,{max:1e6});
  Object.assign(m,{y:Y,held:0});
  p.immortal=false;p.hp=stats(p).hp;
  return {...b,m,crew,x};
}
test('the sorcerer marks the thickest groups, and lightning falls on them unless the cast is broken',()=>{
  const b=storm(),{m,crew,p,game,x}=b;
  Object.assign(p,{x:x+100,y:Y+90});
  b.advance(1);
  const {casting}=m;
  assert.ok(casting,'he casts with soldiers within 200');
  assert.equal(casting.spots.length,2);
  assert.ok(Math.abs(casting.spots[0].x-(x-60))<1,'the squad is the thickest');
  b.advance(40);assert.equal(b.of('lightning').length,0);
  const hp=p.hp;
  for(const a of crew)a.stun=0;
  b.advance(12);
  assert.equal(b.of('lightning').length,2);
  assert.ok(crew.every(a=>a.hp<=1000-90),'soldiers take 90');
  assert.ok(crew.some(a=>a.stun>0),'and are stunned');
  assert.ok(p.hp<hp,'the hero in his spot is hit');
  assert.ok(!(p.stun>0));
  // 12 s from cast to cast.
  b.advance(150);assert.equal(m.casting,null);
  Object.assign(p,{immortal:true});
  for(const a of crew)Object.assign(a,{x:x-60,y:Y,stun:99});
  Object.assign(m,{x:x+100,y:Y,stun:0});
  b.advance(60);
  assert.ok(m.casting);
  b.siege.smite(m,150);
  assert.equal(m.casting,null);
  b.advance(60);assert.equal(b.of('lightning').length,2);
});

test('lightning takes half from a tower and leaves gates alone',()=>{
  const b=storm(),{m,defense,crew,x}=b;
  const tower=defense.place('arrow-tower',0,0),gate=defense.place('wood-gate',0,0);
  b.advance(1);
  const cast=m.casting,was=[tower.hp,gate.hp];
  cast.spots=[{x:tower.x,y:tower.y},{x:gate.x,y:gate.y}];
  cast.done(b.siege,m,cast);
  assert.deepEqual([was[0]-tower.hp,was[1]-gate.hp],[45,0]);
});

test('the six patterns come through the open entries like a wave, count as none and pay no bonus',()=>{
  assert.deepEqual(Object.keys(wavePatterns),['human-wave','lightning-raid','iron-wall','siege','ambush','grand-invasion']);
  for(const id of Object.keys(wavePatterns)) {
    const entry=catalog.find(e=>e.id===id);
    assert.ok(entry.ready&&entry.pattern===id&&entry.tab==='waves',id);
  }
  const b=battle(maps.three),{siege,defense,game}=b,silver=defense.silver;
  b.dev('spawn',{entry:'iron-wall',x:0,y:0});
  assert.deepEqual(b.of('surge').map(e=>[e.count,e.kinds]),[[37,wavePatterns['iron-wall'].kinds]]);
  b.advance(1);
  assert.equal(game.enemies.length,9,'three a road at first');
  assert.deepEqual([...new Set(game.enemies.map(m=>m.road))].sort(),[0,1,2]);
  b.advance(300);
  assert.equal(game.enemies.filter(m=>m.kind==='dark-monk').length,3);
  assert.equal(game.enemies.length,37);
  assert.deepEqual([siege.wave,siege.phase,siege.extras.length],[0,'ready',0]);
  for(const m of game.enemies)siege.smite(m,1e9);
  b.advance(2);
  assert.equal(game.enemies.length,0);
  assert.equal(b.of('cleared').length,0);
  assert.equal(defense.silver-silver,30*5+3*60+4*30,'the dead pay, nothing else does');
});

test('a pattern keeps the crowd limit, skips unknown kinds, and clearing calls it off',()=>{
  const b=battle(),{siege,game}=b;
  assert.ok(siege.surge({bandit:600,'no-such-raider':3}));
  assert.equal(b.of('surge')[0].count,600);
  b.advance(2000);
  assert.ok(game.enemies.length<=500&&siege.extras[0].left>0,''+game.enemies.length);
  b.dev('clear');
  assert.deepEqual(siege.extras,[]);
  b.advance(40);assert.equal(game.enemies.length,0);
  assert.equal(siege.surge({'no-such-raider':3}),false);
});

test('both elites are in the catalog and are elites',()=>{
  for(const id of ['dark-monk','sorcerer']) {
    const e=catalog.find(o=>o.id===id),def=monsters[id];
    assert.ok(e.ready&&e.kind===id&&e.tab==='elites');
    assert.ok(def.elite&&!def.crowd&&!def.immune&&def.silver===60&&def.exp===100&&def.speed===60);
  }
});
