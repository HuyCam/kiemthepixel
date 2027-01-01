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
require('../src/siege/defense.js');
require('../src/siege/squads.js');
require('../src/siege/siege.js');
require('../src/siege/catalog.js');
require('../src/siege/training.js');

const {Game,maps,monsters,training,catalog,stats}=VK;
const Y=750,EAST=4650;
// A squad of the middle road held still with 1,000 health a man, and him 60 east of it, who strikes
// nobody: only his moves hurt. `x` is the post.
function field({hero=false,max=1e6,hp=max-1}={}) {
  const game=new Game(5,maps.gates,{roads:3}),p=game.add('solo',training.hero()),{siege}=game,{defense}=siege,seen=[];
  const advance=n=>{for(let i=0;i<n;i++){game.step();seen.push(...game.events);game.events.length=0}};
  const of=type=>seen.filter(e=>e.type===type);
  const x=defense.posts(0)[0],squad=defense.place('squad-infantry',0,0);
  const crew=defense.allies.filter(a=>a.squad===squad.id);
  for(const a of crew)Object.assign(a,{hp:1000,max:1000,x:x-60,y:Y,post_x:x-60,post_y:Y,stun:1e9});
  const boss=()=>siege.send('patriarch',0,{along:EAST-x,shift:0,gait:1,max,hp,cd:1e9});
  Object.assign(p,hero?{x,y:Y+40,immortal:false,hp:stats(p).hp,cd:p.cd.map(()=>1e9),auto:false}:{x:200,y:540});
  // Sets his clocks so that only move `name` comes, in the next step.
  const only=(m,name)=>{m.clock={rage:1e9,drain:1e9,pools:1e9,[name]:0};m.phase??=1};
  return {game,p,siege,defense,crew,boss,advance,of,only,x};
}
const lost=crew=>crew.map(a=>1000-a.hp);

test('he is in the panel, and his clocks start with his first fight',()=>{
  assert.ok(catalog.find(e=>e.id==='patriarch').ready);
  assert.deepEqual(monsters.patriarch.phases,[.3]);
  const b=field({hp:1e6}),m=b.boss();
  for(const a of b.crew)a.x=b.x-600;
  b.advance(40);assert.equal(m.clock,undefined);
  m.hp--;b.advance(1);
  assert.deepEqual([m.clock.drain,m.clock.pools,m.phase],[12,9,1]);
});

test('the drain ties six men within reach for 3 s, 25 a second each, and he heals what they lose',()=>{
  const b=field({hp:5e5}),m=b.boss();
  b.only(m,'drain');b.advance(15);
  assert.equal(b.of('drain').length,0,'announced first');
  assert.deepEqual(lost(b.crew),Array(10).fill(0));
  const was=m.hp;
  b.advance(65);
  assert.equal(b.of('drain').length,1);assert.equal(m.move,null);
  assert.deepEqual(lost(b.crew).sort((a,c)=>c-a),[75,75,75,75,75,75,0,0,0,0]);
  assert.equal(m.hp-was,450);
});

test('pools open under groups after a warning, wound a second at a time for 8 s, and dry when he dies',()=>{
  const b=field({hero:true}),m=b.boss();
  b.only(m,'pools');b.advance(10);
  assert.ok(m.move.spots.length>=1&&m.move.spots.length<=3);assert.equal(m.pools,undefined);
  const full=b.p.hp;
  b.advance(10);m.clock.pools=1e9;
  assert.equal(b.of('bloodpool').length,m.pools.length);
  assert.ok(lost(b.crew).every(n=>n===15));assert.ok(b.p.hp<full);
  b.advance(200);
  assert.deepEqual(lost(b.crew),Array(10).fill(120));assert.equal(m.pools.length,0);
  b.only(m,'pools');b.advance(25);
  const before=lost(b.crew);
  b.siege.smite(m,2e6);b.advance(100);
  // With the field empty the men only recover.
  assert.ok(lost(b.crew).every((n,i)=>n<=before[i]));
});

test('below 30% he changes once: half damage for 1.5 s, then harder, faster, draining every 7 s',()=>{
  const b=field({max:1000,hp:299}),m=b.boss();
  for(const a of b.crew)a.x=b.x-600;
  b.advance(1);
  assert.equal(m.move.kind,'rage');
  b.siege.smite(m,100);assert.equal(m.hp,249);
  b.advance(30);
  assert.deepEqual([m.phase,m.growth,m.haste,m.move],[2,1.3,1.5,null]);
  assert.equal(monsters.patriarch.drain.fast,7);assert.ok(m.clock.drain<=7);
  b.siege.smite(m,100);assert.equal(m.hp,149);
  const {x}=m;b.advance(20);
  assert.ok(Math.abs(x-m.x-57)<1,'marches at 1.5 x 38');
  m.hp=1000;b.advance(10);m.hp=100;b.advance(10);
  assert.deepEqual(b.of('phase').map(e=>[e.kind,e.n]),[['patriarch',2]]);
});

test('none or two of him run, and a restart leaves nothing',()=>{
  const b=field({hero:true});
  b.advance(20);
  const two=[b.boss(),b.boss()];
  for(const m of two)b.only(m,'pools');
  b.advance(30);
  assert.ok(two.every(m=>m.pools.length));
  b.siege.restart();
  b.p.immortal=false;b.advance(100);
  assert.equal(b.game.enemies.length,0);assert.equal(b.p.hp,stats(b.p).hp);
});
