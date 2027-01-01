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
require('../src/siege/bosses/frost-weaver.js');
require('../src/siege/defense.js');
require('../src/siege/squads.js');
require('../src/siege/siege.js');
require('../src/siege/catalog.js');
require('../src/siege/training.js');

const {Game,maps,monsters,training,catalog,stats}=VK;
const Y=750,EAST=4650;
// Ten soldiers of the middle road held still with 1,000 health a man, and her 60 east of them.
function field({hero=false}={}) {
  const game=new Game(5,maps.gates,{roads:3}),p=game.add('solo',training.hero()),{siege}=game,{defense}=siege,seen=[];
  const advance=n=>{for(let i=0;i<n;i++){game.step();seen.push(...game.events);game.events.length=0}};
  const of=type=>seen.filter(e=>e.type===type);
  const x=defense.posts(0)[0],squad=defense.place('squad-infantry',0,0);
  const crew=defense.allies.filter(a=>a.squad===squad.id);
  for(const a of crew)Object.assign(a,{hp:1000,max:1000,x:x-60,y:Y,post_x:x-60,post_y:Y});
  const boss=()=>siege.send('frost-weaver',0,{along:EAST-x,shift:0,gait:1,max:1e6,hp:1e6-1,cd:1e9});
  Object.assign(p,hero?{x:x-20,y:Y+40,immortal:false,hp:stats(p).hp,cd:p.cd.map(()=>1e9),auto:false}:{x:200,y:540});
  // Sets her clocks so that only move `name` comes, in the next step.
  const only=(m,name)=>{m.clock={prison:1e9,road:1e9,flowers:1e9,[name]:0};m.phase??=1};
  return {game,p,siege,defense,crew,boss,advance,of,only,x};
}
const flowersOf=game=>game.enemies.filter(m=>m.kind==='ice-flower'&&m.hp>0);

test('she is in the panel, and her clocks start with her first fight',()=>{
  assert.ok(catalog.find(e=>e.id==='frost-weaver').ready);
  assert.equal(monsters['frost-weaver'].hp,9500);
  const b=field(),m=b.boss();
  m.hp=1e6;for(const a of b.crew)a.x=a.post_x=b.x-600;
  b.advance(20);assert.equal(m.clock,undefined);
  m.hp--;b.advance(1);
  assert.deepEqual([m.clock.road,m.clock.prison,m.clock.flowers],[18,22,10]);
});

test('the frozen road holds soldiers past a gate for 3 s, slows towers, and one blow of 40 frees a man',()=>{
  const b=field(),m=b.boss();
  b.defense.silver=1e6;
  b.defense.place('wood-gate',0,0);
  const tower=b.defense.place('arrow-tower',0,0);
  b.only(m,'road');b.advance(20);
  assert.equal(b.of('frostroad').length,0,'announced first');
  b.advance(4);m.clock.road=1e9;
  assert.equal(b.of('frostroad').length,1);
  assert.ok(b.crew.every(a=>a.iced&&a.stun>0),'all ten, beyond the gate');
  // One blow of 40 frees, a lighter one does not.
  b.defense.wound(b.crew[0],40);b.defense.wound(b.crew[1],39);
  assert.equal(b.crew[0].iced,false);assert.equal(b.crew[1].iced,true);
  tower.cd=1e3;
  b.advance(20);
  assert.ok(Math.abs(tower.cd-(1e3-.5))<.06,'half as fast');
  assert.ok(!(b.crew[0].stun>0));assert.ok(b.crew[1].stun>0);
  b.advance(45);
  assert.ok(b.crew.every(a=>!a.iced&&!(a.stun>0)));assert.equal(m.frost.length,0);
});

test('a hero walks at 60% while in the strip',()=>{
  const walk=frozen=>{
    const b=field({hero:true}),m=b.boss();
    if(frozen){b.only(m,'road');b.advance(24);assert.equal(m.frost.length,1)}else{b.only(m,'none');b.advance(24)}
    const x=b.p.x;b.p.manual={x:-1,y:0};b.advance(10);
    return x-b.p.x;
  };
  const free=walk(false);
  assert.ok(free>50);
  assert.ok(Math.abs(walk(true)-free*.6)<1);
});

test('the ice prison: step out of the mark, or be held until three skills or 4 s',()=>{
  const b=field({hero:true}),m=b.boss();
  for(const a of b.crew)a.x=a.post_x=b.x-600;
  b.only(m,'prison');b.advance(2);
  assert.equal(m.move.id,'solo');
  b.p.x-=60;b.advance(22);m.clock.prison=1e9;
  assert.equal(b.of('iceshell').length,0,'he stepped out');
  b.only(m,'prison');b.advance(24);m.clock.prison=1e9;
  assert.equal(m.prisons.length,1);
  const {x,y,hp}=b.p;
  b.p.manual={x:1,y:0};b.advance(5);
  assert.deepEqual([b.p.x,b.p.y],[x,y],'he cannot walk');assert.equal(b.p.hp>=hp,true,'the ice does not hurt');
  b.p.manual=null;
  for(let i=0;i<2;i++){b.p.attack=.32;b.advance(8)}
  assert.equal(m.prisons[0].hp,40);
  b.p.attack=.32;b.advance(1);
  assert.equal(m.prisons.length,0);
  // Left alone it lasts 4 s.
  b.only(m,'prison');b.advance(24);m.clock.prison=1e9;
  b.advance(70);assert.equal(m.prisons.length,1);
  b.advance(20);assert.equal(m.prisons.length,0);
});

test('ice flowers burst after 3 s on those near; broken ones do nothing and pay nothing',()=>{
  const b=field(),m=b.boss();
  b.only(m,'flowers');b.advance(10);
  assert.equal(flowersOf(b.game).length,0,'announced first');
  b.advance(8);m.clock.flowers=1e9;
  const flowers=flowersOf(b.game);
  assert.equal(flowers.length,4);assert.equal(flowers[0].hp,60);
  assert.ok(!b.siege.defense.prey(m,0));
  const silver=b.defense.silver,kills=b.siege.kills;
  for(const f of flowers.slice(1))b.game.hurt(b.p,f,60);
  assert.deepEqual([b.defense.silver,b.siege.kills],[silver,kills]);
  const [f]=flowers;
  for(const a of b.crew)Object.assign(a,{x:f.x,y:f.y,post_x:f.x,post_y:f.y,hp:1000,stun:1e9});
  b.advance(50);assert.equal(b.of('iceburst').length,0);
  b.advance(15);
  assert.equal(b.of('iceburst').length,1);
  assert.ok(b.crew.every(a=>a.hp===930));
  assert.equal(flowersOf(b.game).length,0);
});

test('when she falls or the battle restarts, the ice, the shells and the flowers are gone',()=>{
  for(const how of ['fall','restart']) {
    const b=field({hero:true}),m=b.boss();
    b.only(m,'road');b.advance(24);
    b.only(m,'prison');b.advance(24);
    b.only(m,'flowers');b.advance(18);
    assert.ok(m.ice.length&&m.prisons.length&&flowersOf(b.game).length);
    if(how==='fall')b.siege.smite(m,2e6);else b.siege.restart();
    b.advance(3);
    assert.equal(flowersOf(b.game).length,0);
    assert.ok(b.defense.allies.every(a=>!(a.stun>0)&&!a.iced));
    const x=b.p.x;b.p.manual={x:1,y:0};b.advance(5);assert.ok(b.p.x>x+20,'he walks freely');
  }
});

test('several of her and none of her heroes nearby run without trouble',()=>{
  const b=field();
  const one=b.boss(),two=b.boss();
  b.advance(700);
  assert.ok(one.hp>0&&two.hp>0);
});
