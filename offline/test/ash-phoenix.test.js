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
require('../src/siege/bosses/patriarch.js');
require('../src/siege/bosses/ash-phoenix.js');
require('../src/siege/defense.js');
require('../src/siege/siege.js');
require('../src/siege/catalog.js');
require('../src/siege/training.js');

const {Game,maps,monsters,training,catalog,stats}=VK;
const Y=750,EAST=4650;
function battle() {
  const game=new Game(5,maps.gates,{roads:3}),p=game.add('solo',training.hero()),{siege}=game,seen=[];
  const d=siege.defense;
  d.silver=100000;
  const collect=()=>{seen.push(...game.events);game.events.length=0};
  const advance=seconds=>{for(let i=Math.round(seconds*20);i>0;i--){game.step();collect()}};
  const of=type=>{collect();return seen.filter(e=>e.type===type)};
  const bird=(x,more={})=>siege.send('ash-phoenix',0,{max:10000,along:EAST-x,shift:0,gait:1,...more});
  const cast=(m,kind)=>{m.clock={burn:99,fall:99,...(kind&&{[kind]:0})};m.phase=1;m.posted=true};
  Object.assign(p,{x:200,y:540,immortal:true});
  const stand=(x,y)=>Object.assign(p,{x,y,immortal:false,hp:stats(p).hp});
  // What the hero has lost, blow by blow.
  const lost=()=>of('damage').filter(e=>e.player).map(e=>e.amount);
  return {game,p,siege,d,advance,of,lost,bird,cast,stand};
}

test('she is ready in the training panel, with her numbers',()=>{
  const entry=catalog.find(e=>e.id==='ash-phoenix'),def=monsters['ash-phoenix'];
  assert.deepEqual([entry.ready,entry.kind],[true,'ash-phoenix']);
  assert.deepEqual([def.hp,def.atk,def.speed,def.egg.health,def.egg.time],[10000,45,55,2500,15]);
});

test('burning road is warned, burns 18 a second for 6 s and a gate takes one blow',()=>{
  const b=battle(),gate=b.d.place('wood-gate',0,1),m=b.bird(gate.x+120,{max:1e6});
  b.stand(gate.x+60,Y);
  b.cast(m,'burn');m.cd=99;
  const hp=gate.hp;
  b.advance(1.15);
  assert.equal(m.move.strip.x0,gate.x);assert.deepEqual(b.lost(),[]);
  b.advance(.2);
  assert.equal(gate.hp,hp-150);
  assert.deepEqual([m.strip.x0,Math.round(m.strip.x1-m.strip.x0),m.strip.half],[gate.x,220,80]);
  b.advance(6.1);
  assert.equal(m.strip,null);
  assert.deepEqual(b.lost(),Array(6).fill(Math.max(2,18-stats(b.p).def)));
});

test('falling fire warns 6 spots and takes half raze from a tower',()=>{
  const b=battle(),tower=b.d.place('arrow-tower',0,1),m=b.bird(tower.x+200,{max:1e6});
  tower.cd=999;
  b.cast(m,'fall');m.cd=99;
  b.advance(.1);
  assert.equal(m.move.spots.length,6);
  b.advance(1);
  assert.equal(tower.max-tower.hp,75);
});

test('she leaves an egg the first time, rises with half health if it is let be',()=>{
  const b=battle(),m=b.bird(3000),silver=b.d.silver;
  b.siege.smite(m,20000,'t');
  assert.deepEqual([m.hp,m.max,m.egg.left],[2500,2500,15]);
  assert.equal(b.d.silver,silver);
  b.d.daze(m,5);
  const x=m.x;
  b.advance(14.8);
  assert.ok(m.egg);assert.equal(m.x,x);assert.ok(!m.stun);
  b.advance(.3);
  assert.deepEqual([!!m.egg,m.max,m.hp,m.phase,m.growth],[false,10000,5000,2,1.25]);
  assert.equal(b.of('phase').length,1);
  b.siege.smite(m,20000,'t');b.advance(.1);
  assert.equal(b.game.enemies.length,0);
  assert.equal(b.d.silver,silver+300);
});

test('a broken egg is the end of her; the wave waits for the egg',()=>{
  const b=battle(),silver=b.d.silver,m=b.bird(3000);
  b.siege.phase='fight';b.siege.wave=1;
  b.siege.smite(m,20000,'t');b.advance(1);
  assert.equal(b.siege.phase,'fight');assert.equal(b.of('bossfall').length,0);
  b.game.hurt(b.p,m,5000);b.advance(.1);
  assert.equal(b.game.enemies.length,0);
  assert.equal(b.of('bossfall').length,1);
  assert.ok(b.d.silver>=silver+300);
  assert.notEqual(b.siege.phase,'fight');
});

test('two of them run, and nothing is left when the battle restarts',()=>{
  const b=battle(),m=b.bird(3000),n=b.bird(3150);
  b.d.place('squad-infantry',0,2);b.stand(2500,Y);b.p.immortal=true;
  b.advance(25);
  assert.ok(m.clock&&n.clock);
  b.siege.smite(m,1e6,'t');
  b.siege.restart();b.advance(1);
  assert.equal(b.game.enemies.length,0);
});
