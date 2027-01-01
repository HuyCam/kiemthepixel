'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../src/world.js');
require('../src/game.js');
require('../src/paint.js');
require('../src/maps/gates.js');
require('./three-roads.js');
require('../src/siege/units.js');
require('../src/siege/elites.js');
require('../src/siege/defense.js');
require('../src/siege/squads.js');
require('../src/siege/siege.js');
require('../src/siege/catalog.js');

const {Game,maps,monsters,arsenal,catalog,newHero,stats,dist,dt}=VK;
// The first post of the middle road on the Ba Cửa map.
const X=1000,Y=750;

function field() {
  const game=new Game(5,maps.gates,{roads:3}),p=game.add('solo',newHero()),{siege}=game,d=siege.defense,seen=[];
  d.silver=100000;
  const collect=()=>{seen.push(...game.events);game.events.length=0};
  const build=(item,post=0)=>{assert.ok(siege.command(p,{what:'build',item,road:0,post}),item);collect()};
  const advance=(seconds,each)=>{for(let i=Math.round(seconds/dt);i>0;i--){game.step();each?.();collect()}};
  const raider=(kind,x,extra={})=>game.spawn(kind,{x,y:Y},{behavior:'march',road:0,track:3,shift:0,...extra});
  const men=item=>d.allies.filter(a=>a.item===item);
  const events=type=>{collect();return seen.filter(e=>e.type===type)};
  // The hero is put far from everything unless a test brings him.
  p.x=200;p.y=540;
  return {game,p,siege,d,build,advance,raider,men,events};
}

test('the three are elites of their own, and can be spawned from the panel',()=>{
  for(const [kind,hp,atk,speed] of [['assassin',400,40,110],['poison-master',600,12,60],['demon-healer',500,10,60]]) {
    const def=monsters[kind];
    assert.deepEqual([def.hp,def.atk,def.speed,def.elite,def.crowd,def.behavior,def.silver,def.exp,!!def.immune],[hp,atk,speed,true,false,'march',60,100,false]);
    assert.deepEqual(catalog.filter(e=>e.id===kind).map(e=>[e.tab,e.ready,e.kind]),[['elites',true,kind]]);
  }
});

test('an assassin crouches before a gate, leaps over it once, and nobody else gets through',()=>{
  const {build,d,advance,raider,events}=field();
  build('wood-gate');
  const gate=d.structures[0],m=raider('assassin',X+30,{max:1e6}),other=raider('bandit',X+30,{max:1e6});
  advance(.5);
  assert.ok(m.crouch>0&&m.x>X,'crouching');assert.equal(events('leap').length,0);
  advance(.3);
  assert.equal(events('leap').length,1);
  assert.ok(m.x<=X-40,String(m.x));assert.ok(!m.fence);
  advance(3);
  assert.ok(m.x<X-100,'on his way to the Hall');
  assert.ok(other.x>X,'the bandit is held');assert.equal(gate.id,other.fence.id);
  // Thrown back behind the same gate, he has had his leap.
  m.x=X+30;advance(3);
  assert.ok(m.x>X);assert.equal(events('leap').length,1);
});

test('a stunned assassin does not leap, and each further gate gets one leap',()=>{
  const {build,d,advance,raider,events}=field();
  build('wood-gate',1);build('wood-gate',0);
  const outer=Math.max(...d.structures.map(o=>o.x)),m=raider('assassin',outer+30,{max:1e6});
  m.stun=2;advance(1.5);
  assert.ok(m.x>outer);assert.equal(events('leap').length,0);
  advance(12);
  assert.equal(events('leap').length,2);assert.ok(m.x<Math.min(...d.structures.map(o=>o.x)));
});

test('an assassin goes for the archers before the infantry',()=>{
  const {build,d,advance,raider,men}=field();
  build('squad-infantry');build('squad-archers');
  // No arrows and no spears: only his choice is looked at.
  for(const a of d.allies)a.stun=60;
  const front=Math.max(...men('squad-infantry').map(a=>a.x)),m=raider('assassin',front+60,{max:1e6});
  advance(.1);
  assert.equal(d.allies.find(a=>a.id===m.prey).unit,'archer');
  advance(3);
  assert.ok(men('squad-archers').some(a=>a.hp<a.max)||men('squad-archers').length<10);
  assert.ok(men('squad-infantry').every(a=>a.hp===a.max));
});

test('a flask is announced, flies over a gate, and its cloud hurts soldiers and heroes for six seconds',()=>{
  const {game,p,siege,build,advance,raider,men,events}=field();
  build('wood-gate');build('squad-infantry');
  const [a]=men('squad-infantry');
  for(const o of men('squad-infantry'))o.stun=60;
  const m=raider('poison-master',X+30,{max:1e6});
  advance(dt);
  assert.equal(siege.clouds.length,1);
  const [c]=siege.clouds;
  assert.equal(events('flask')[0].radius,50);assert.ok(c.x<X&&c.warn>0);
  const inside=men('squad-infantry').filter(o=>dist(o,c)<=50);
  assert.ok(inside.length>1&&inside.every(o=>o.hp===o.max),'nothing before it lands');
  p.x=c.x;p.y=c.y;p.hp=stats(p).hp;
  const harm=[],wound=game.wound;
  game.wound=(o,n,by)=>{harm.push(n);wound.call(game,o,n,by)};
  // The master is gone; his cloud stays. Another raider far off keeps the men from resting.
  m.hp=0;game.sweep();
  raider('bandit',1900,{max:1e6,stun:60});
  advance(.8+6+.2);
  assert.equal(events('cloud').length,1);assert.equal(siege.clouds.length,0);
  for(const o of inside)assert.equal(o.max-o.hp,72);
  assert.equal(harm.length,6);assert.ok(harm.every(n=>n===Math.max(2,12-stats(p).def)));
  assert.ok(a.stun>0&&!p.stun);
});

test('there are six clouds at most, and a new battle has none',()=>{
  const {siege,build,advance,raider,men}=field();
  build('squad-infantry');
  for(const o of men('squad-infantry')){o.stun=60;o.hp=o.max=1e6}
  const x=men('squad-infantry')[0].x+120;
  for(let i=0;i<8;i++)raider('poison-master',x,{max:1e6});
  advance(.5);
  assert.equal(siege.clouds.length,6);
  siege.restart();
  assert.equal(siege.clouds.length,0);
});

test('a healer mends the most hurt raider near him, never himself or one far away',()=>{
  const {advance,raider,events}=field();
  const m=raider('demon-healer',1500,{max:1e6,held:0});
  const hurt=raider('bandit',1560,{max:1000,hp:100}),less=raider('breaker',1440,{max:600,hp:500}),far=raider('bandit',1900,{max:1000,hp:10});
  m.hp=1000;
  const at=()=>{for(const o of [m,hurt,less,far]){o.x=o===m?1500:o===hurt?1560:o===less?1440:1900;o.y=Y}};
  advance(1.7,at);
  assert.equal(m.mending,hurt.id,'seen to gather it before it lands');assert.equal(hurt.hp,100);
  advance(.4,at);
  assert.deepEqual([hurt.hp,less.hp,far.hp,m.hp],[160,500,10,1000]);
  assert.deepEqual(events('petals').map(e=>[e.foe,e.n]),[[hurt.id,60]]);
  advance(2,at);
  assert.equal(hurt.hp,220);
});

test('a healer stops well before a gate while others are there, and comes on when alone',()=>{
  const {build,advance,raider,game}=field();
  build('wood-gate');
  const m=raider('demon-healer',X+200,{max:1e6}),b=raider('bandit',X+30,{max:1e6});
  advance(6);
  assert.ok(m.x>X+100&&m.x<=X+121,String(m.x));
  b.hp=0;game.sweep();
  advance(4);
  assert.ok(m.x<X+60,String(m.x));
});
