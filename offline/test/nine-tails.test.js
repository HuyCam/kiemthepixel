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
require('../src/siege/elites.js');
require('../src/siege/casters.js');
require('../src/siege/bosses/nine-tails.js');
require('../src/siege/defense.js');
require('../src/siege/squads.js');
require('../src/siege/siege.js');
require('../src/siege/catalog.js');
require('../src/siege/training.js');

const {Game,maps,monsters,training,catalog,dist,stats}=VK;
const Y=750,EAST=4650;
function battle(map=maps.gates) {
  const game=new Game(5,map,{roads:3}),p=game.add('solo',training.hero()),{siege}=game,seen=[];
  const d=siege.defense,road=map===maps.gates?0:1;
  d.silver=100000;
  const collect=()=>{seen.push(...game.events);game.events.length=0};
  const advance=seconds=>{for(let i=Math.round(seconds*20);i>0;i--){game.step();collect()}};
  const of=type=>{collect();return seen.filter(e=>e.type===type)};
  const dev=(what,more={})=>{game.cheats=true;game.command(p,{type:'dev',what,...more});game.cheats=false;collect()};
  const fox=(x,more={})=>siege.send('nine-tails',road,{along:EAST-x,shift:0,gait:1,...more});
  const squad=(item='squad-infantry',post=1)=>d.place(item,road,post);
  // Starts a move at once, with every other clock far off.
  const cast=(m,kind)=>{m.clocks={charm:99,doubles:99,flames:99,[kind]:0}};
  Object.assign(p,{x:200,y:map===maps.gates?540:200,immortal:true});
  return {game,p,siege,d,advance,of,dev,fox,squad,cast};
}

test('she is ready in the training panel, a boss with the numbers of her kind',()=>{
  const entry=catalog.find(e=>e.id==='nine-tails'),def=monsters['nine-tails'];
  assert.deepEqual([entry.ready,entry.kind],[true,'nine-tails']);
  assert.deepEqual([def.hp,def.atk,def.speed,def.boss,def.immune,def.silver],[9000,35,50,true,true,300]);
});

test('the clocks start with her first fight',()=>{
  const b=battle(),m=b.fox(3000);
  b.advance(3);
  assert.equal(m.clocks,undefined);
  m.hp-=1;b.advance(.05);
  assert.ok(m.clocks);
});

test('charm takes up to 5 soldiers, never a general; they fight ours and return',()=>{
  const b=battle(),squad=b.squad(),general=b.d.place('trieu-phong',0,1);
  const x=squad.x+100,m=b.fox(x,{max:1e7});
  b.cast(m,'charm');b.advance(.1);
  assert.equal(m.move.kind,'charm');
  assert.equal(b.siege.thralls.length,0,'announced first');
  const all=b.d.allies.length;
  b.advance(1);
  const thralls=b.siege.thralls;
  assert.equal(thralls.length,5);
  assert.ok(thralls.every(t=>t.a.cls==='squad'&&!b.d.allies.includes(t.a)));
  assert.equal(b.d.allies.length,all-5);
  assert.equal(squad.left,10,'still of their squad');
  assert.ok(b.d.allies.some(a=>a.squad===general.id));
  // She is kept from the fight, so that only the charmed wound ours.
  b.game.remove(m.id);
  b.siege.thralls.forEach(t=>t.owner={hp:1,x:m.x,y:m.y});
  const hurt=()=>b.d.allies.filter(a=>a.cls==='squad'&&a.hp<a.max).length;
  b.advance(2);
  assert.ok(hurt()>0,'the charmed strike ours');
  assert.ok(b.siege.thralls.some(t=>t.a.hp<t.a.max),'and are struck');
  b.advance(6.5);
  assert.equal(b.siege.thralls.length,0);
  assert.equal(b.d.allies.filter(a=>a.cls==='squad').length,squad.left);
});

test('the charmed come back when she falls, and a restart leaves none behind',()=>{
  const b=battle(),squad=b.squad(),m=b.fox(squad.x+100);
  b.cast(m,'charm');b.advance(1.2);
  assert.equal(b.siege.thralls.length,5);
  b.game.kill(m,null);b.advance(.1);
  assert.equal(b.siege.thralls.length,0);
  assert.equal(b.d.allies.length,10);
  const next=b.fox(squad.x+100);
  b.cast(next,'charm');b.advance(1.2);
  b.siege.restart();b.advance(.5);
  assert.deepEqual([b.siege.thralls.length,b.d.allies.length,b.game.enemies.length],[0,0,0]);
});

test('a charmed man who dies is counted off his squad',()=>{
  const b=battle(),squad=b.squad(),m=b.fox(squad.x+100);
  b.cast(m,'charm');b.advance(1.2);
  b.siege.thralls[0].a.hp=0;b.advance(.05);
  assert.equal(squad.left,9);
  assert.equal(b.siege.thralls.length,4);
});

test('one double on each other open road, one set only, no bar, no silver; they go with her',()=>{
  const b=battle(maps.three),m=b.fox(3000,{max:1e6});
  b.cast(m,'doubles');b.advance(1.2);
  const doubles=()=>b.game.enemies.filter(o=>o.double&&o.hp>0);
  assert.deepEqual(doubles().map(o=>o.road).sort(),[0,2]);
  assert.ok(doubles().every(o=>o.max===400&&Math.abs(o.x-m.x)<60));
  assert.equal(b.siege.boss,m);
  b.cast(m,'doubles');b.advance(1.2);
  assert.equal(doubles().length,2,'at most one set');
  const silver=b.d.silver,falls=b.of('bossfall').length;
  b.siege.smite(doubles()[0],1000);
  assert.deepEqual([b.d.silver,b.of('bossfall').length,doubles().length],[silver,falls,1]);
  b.game.kill(m,null);b.advance(.1);
  assert.equal(doubles().length,0);
  assert.equal(b.d.silver,silver+300);
});

test('five fox fires follow, burn for 40 each, and burn out after 5 s',()=>{
  const b=battle(),m=b.fox(3000,{max:1e6});
  Object.assign(b.p,{x:3200,y:Y,immortal:false,hp:1e6});
  const hp=b.p.hp;
  b.cast(m,'flames');b.advance(.8);
  assert.equal(b.of('foxflames').length,0,'announced first');
  b.advance(.1);
  assert.equal(m.foxfires.length,5);
  Object.assign(b.p,{x:3150,y:Y});
  b.advance(5.1);
  assert.equal(m.foxfires.length,0);
  assert.ok(b.of('foxburn').length>0&&b.p.hp<hp);
  // With nobody to reach she does not call them.
  b.p.x=200;b.cast(m,'flames');b.advance(.2);
  assert.equal(m.move,null);
});

test('two of her, and one on the training ground, run without a hero near',()=>{
  const b=battle();
  for(const x of [3000,2000]){const m=b.fox(x);m.hp-=1}
  b.squad();
  assert.doesNotThrow(()=>b.advance(20));
  const game=new Game(5,maps.training),p=game.add('solo',training.hero());
  const m=game.siege.send('nine-tails',0,{});
  m.hp-=1;
  assert.doesNotThrow(()=>{for(let i=0;i<300;i++)game.step()});
  assert.ok(m.clocks&&p);
});
