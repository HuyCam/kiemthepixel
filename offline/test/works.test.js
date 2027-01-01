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
require('../src/siege/defense.js');
require('../src/siege/works.js');
require('../src/siege/siege.js');
require('../src/siege/catalog.js');
require('../src/siege/training.js');

const {Game,maps,arsenal,newHero,dt}=VK;

// The raiders are held where they are put; the towers stay free.
function field(silver=100000) {
  const game=new Game(5,maps.gates,{roads:3}),p=game.add('solo',newHero()),{siege}=game,d=siege.defense,seen=[];
  d.silver=silver;game.frozen=true;
  const collect=()=>{seen.push(...game.events);game.events.length=0};
  const order=(what,more={})=>{const done=siege.command(p,{what,...more});collect();return done};
  const build=(item,post=0,road=0)=>order('build',{item,road,post});
  const advance=seconds=>{for(let i=Math.round(seconds/dt);i>0;i--){game.step();collect()}};
  const foe=(x,y,extra)=>game.spawn('bandit',{x,y},{max:1e6,...extra});
  const events=type=>{collect();return seen.filter(e=>e.type===type)};
  return {game,p,siege,d,order,build,advance,foe,events};
}
// The middle road's first post, on the Ba Cửa map.
const X=1000,Y=750;
const lost=m=>m.max-m.hp;
const why=(d,item)=>d.why(item,0,0)?.[1]??null;

test('a better gate goes up over a weaker one for its full price, and no other way',()=>{
  const {d,build,events}=field(2000);
  assert.ok(build('wood-gate'));
  const gate=d.at(0,0).gate;gate.hp=40;
  assert.equal(why(d,'wood-gate'),'A gate stands here already');
  assert.ok(build('iron-gate'));
  assert.equal(d.at(0,0).gate,gate);
  assert.deepEqual([gate.item,gate.hp,gate.max,d.structures.length],['iron-gate',12000,12000,1]);
  assert.equal(d.silver,2000-100-300);
  assert.equal(events('built').at(-1).id,gate.id);
  assert.equal(why(d,'iron-gate'),'A gate stands here already');
  assert.equal(why(d,'wood-gate'),'A better gate stands here');
  assert.ok(build('vajra-gate'));
  assert.equal(gate.max,25000);assert.equal(why(d,'iron-gate'),'A better gate stands here');
  // A fallen gate of any kind makes room for any other.
  gate.hp=0;assert.equal(why(d,'wood-gate'),null);
});

test('raiders cannot stop an upgrade, and the new gate turns blows away and is mended by its price',()=>{
  const {d,build,foe,order}=field();
  build('wood-gate');foe(X+25,Y,{road:0,track:0,shift:0,gait:1});
  assert.equal(why(d,'iron-gate'),null);
  build('iron-gate');
  const gate=d.at(0,0).gate;
  d.batter(gate,{y:Y},100);assert.equal(gate.hp,12000-80);
  gate.hp=6000;assert.equal(d.repairCost(gate),75);
  build('vajra-gate');d.batter(gate,{y:Y},100);assert.equal(gate.hp,25000-70);
  gate.hp=12500;const silver=d.silver;assert.ok(order('repair',{road:0,post:0}));
  assert.equal(d.silver,silver-200);assert.equal(gate.hp,25000);
});

test('a fire pot harms all near where it lands and sets them alight',()=>{
  const {d,build,advance,foe,events}=field();
  build('fire-tower');
  const tower=d.structures[0],a=foe(tower.x+100,tower.y),b=foe(tower.x+130,tower.y),far=foe(tower.x+100+80,tower.y);
  advance(.5);
  assert.equal(lost(a),40);assert.equal(lost(b),40);assert.equal(lost(far),0);
  assert.equal(events('firepot').length,1);
  tower.cd=1e9;advance(3.5);
  assert.equal(lost(a),70);assert.equal(lost(b),70);assert.equal(d.fires.size,0);
});

test('an ice shard harms a knot of raiders and slows them for a while',()=>{
  const {d,build,advance,foe}=field();
  build('frost-tower');
  const tower=d.structures[0],a=foe(tower.x+100,tower.y),b=foe(tower.x+135,tower.y),far=foe(tower.x+185,tower.y);
  advance(.5);
  assert.deepEqual([lost(a),lost(b),lost(far)],[15,15,0]);
  assert.deepEqual([a.slowBy,b.slowBy,!far.slow],[.4,.4,true]);
  assert.ok(a.slow>1.5&&a.slow<=2);
  tower.cd=1e9;advance(2);assert.equal(a.slow,0);
});

test('a watchtower never shoots and lets those near it reach a quarter farther, once',()=>{
  const {d,build,advance,foe}=field();
  build('watchtower');
  const watch=d.structures[0],m=foe(watch.x+100,watch.y);
  advance(2);assert.equal(lost(m),0);
  assert.equal(d.sight(watch,200),250);
  assert.equal(d.sight({x:watch.x+230,y:watch.y},200),200);
  build('arrow-tower');
  const tower=d.structures[1];m.x=tower.x+240;m.y=tower.y;
  advance(2);assert.ok(lost(m)>0);
  d.place('watchtower',0,1);d.step();
  assert.equal(d.sight(watch,200),250);
});

test('all five are bought, and spawned free from the training panel',()=>{
  const {d,game,p,siege}=field();
  game.cheats=true;
  const items=['iron-gate','vajra-gate','fire-tower','frost-tower','watchtower'];
  for(const id of items) {
    const entry=VK.catalog.find(e=>e.id===id),def=arsenal[id];
    assert.deepEqual([entry.ready,entry.defense,def.purpose.length],[true,id,2]);
    d.reset();d.silver=0;
    assert.ok(VK.training.command(game,p,{what:'spawn',entry:id,x:siege.roads[0].posts[0],y:siege.roads[0].y}));
    assert.equal(d.structures[0].item,id);
  }
  assert.deepEqual(items.map(id=>arsenal[id].price),[300,800,600,600,200]);
});
