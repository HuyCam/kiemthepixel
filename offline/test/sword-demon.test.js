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
require('../src/siege/bosses/patriarch.js');
require('../src/siege/bosses/sword-demon.js');
require('../src/siege/defense.js');
require('../src/siege/squads.js');
require('../src/siege/siege.js');
require('../src/siege/catalog.js');
require('../src/siege/training.js');

const {Game,maps,monsters,training,catalog,stats}=VK;
const Y=750,EAST=4650;
// Him on the middle road 100 east of its first post, striking nobody, and a squad held still
// `ahead` of him with 1,000 health a man.
function field({ahead=150,move}={}) {
  const game=new Game(5,maps.gates,{roads:3}),p=game.add('solo',training.hero()),{siege}=game,{defense}=siege,seen=[];
  const advance=n=>{for(let i=0;i<n;i++){game.step();seen.push(...game.events);game.events.length=0}};
  const of=type=>seen.filter(e=>e.type===type);
  const post=defense.posts(0)[0],from=post+100;
  Object.assign(p,{x:200,y:540});
  const squad=defense.place('squad-infantry',0,0),crew=defense.allies.filter(a=>a.squad===squad.id);
  for(const a of crew)Object.assign(a,{hp:1000,max:1000,x:from-ahead,y:Y,post_x:from-ahead,post_y:Y,stun:1e9});
  const m=siege.send('sword-demon',0,{along:EAST-from,track:3,shift:0,gait:1,max:1e6,hp:1e6-1,cd:1e9});
  if(move){m.clock={sweep:1e9,rain:1e9,flight:1e9,[move]:0};m.phase=1}
  return {game,p,siege,defense,crew,m,advance,of,post,from};
}
const lost=crew=>crew.map(a=>1000-a.hp);
const gate=b=>b.defense.place('wood-gate',0,0);
const hero=(b,x,y=Y)=>Object.assign(b.p,{x,y,immortal:false,hp:stats(b.p).hp,auto:false,cd:b.p.cd.map(()=>1e9)});

test('he is in the panel, and makes one move at a time',()=>{
  assert.ok(catalog.find(e=>e.id==='sword-demon').ready);
  const b=field();
  b.advance(1);
  assert.deepEqual([b.m.clock.sweep,b.m.clock.rain,b.m.clock.flight],[18,11,16]);
  b.m.clock={sweep:0,rain:0,flight:0};
  b.advance(2);
  assert.equal(b.m.move.kind,'sweep');assert.equal(b.m.clock.rain,0);
});

test('eight marked blades fall one after another: 80 to men, 50 to heroes, half a blow to towers',()=>{
  const b=field({move:'rain'});
  const tower=b.defense.place('arrow-tower',0,0);
  hero(b,b.from-150,Y+10);
  b.advance(16);
  assert.equal(b.m.move.spots.length,8);assert.equal(b.of('bladefall').length,0,'warned first');
  const full=b.p.hp,x=b.m.x;
  b.advance(8);
  const early=b.of('bladefall').length;
  assert.ok(early>0&&early<8);
  assert.equal(b.m.x,x,'he stands while they fall');
  b.advance(27);
  assert.equal(b.of('bladefall').length,8);assert.equal(b.m.move,null);
  assert.ok(lost(b.crew).every(n=>n>0&&n%80===0));
  assert.ok(b.p.hp<full);
  assert.ok(tower.hp<1200&&(1200-tower.hp)%75===0);
});

test('blades still in the air vanish with him',()=>{
  const b=field({move:'rain'});
  b.advance(10);b.siege.smite(b.m,2e6);b.advance(60);
  assert.deepEqual(lost(b.crew),Array(10).fill(0));assert.equal(b.of('bladefall').length,0);
});

test('the sweep cuts 300 of the road before him after 1.4 s',()=>{
  const b=field({move:'sweep',ahead:250});
  b.crew[0].y=Y+75;b.crew[1].x=b.from-330;
  hero(b,b.from-200,Y-60);
  b.advance(27);assert.deepEqual(lost(b.crew),Array(10).fill(0));
  const full=b.p.hp;
  b.advance(3);
  assert.deepEqual(lost(b.crew),[100,0,100,100,100,100,100,100,100,100]);
  assert.ok(b.p.hp<full);assert.equal(b.of('roadcut').length,1);
});

test('a standing gate stops the sweep and takes one blow',()=>{
  const b=field({move:'sweep'}),o=gate(b);
  b.crew[0].x=b.post+40;
  b.advance(30);
  assert.equal(o.hp,2000-150);
  assert.deepEqual(lost(b.crew),[100,0,0,0,0,0,0,0,0,0]);
});

test('the sword flight pierces 260 forward, 70 to all he passes, and never past a gate',()=>{
  const b=field({move:'flight'});
  b.crew[0].y=Y+75;
  b.advance(17);assert.deepEqual(lost(b.crew),Array(10).fill(0));
  b.advance(8);
  assert.ok(Math.abs(b.from-260-b.m.x)<3,'landed 260 on');assert.equal(b.m.move,null);
  assert.deepEqual(lost(b.crew),[0,70,70,70,70,70,70,70,70,70]);
  for(const a of b.crew)a.x=b.from+600;
  const landed=b.m.x;b.advance(10);assert.ok(b.m.x<landed,'and marches on');

  const c=field({move:'flight'});
  gate(c);
  c.advance(30);
  assert.ok(Math.abs(c.m.x-c.post-12)<1);
  assert.deepEqual(lost(c.crew),Array(10).fill(0),'the men behind the gate are safe');
  c.m.clock.flight=0;c.advance(2);
  assert.equal(c.m.move,null,'at the gate there is no room to fly');
});

test('several of him run and a restart leaves nothing',()=>{
  const b=field({move:'rain'});
  b.siege.send('sword-demon',0,{along:EAST-b.from,max:1e6,hp:1});
  b.advance(500);
  b.siege.restart();b.advance(10);
  assert.equal(b.game.enemies.length,0);
});
