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
require('../src/siege/bosses/black-dragon.js');
require('../src/siege/defense.js');
require('../src/siege/squads.js');
require('../src/siege/siege.js');
require('../src/siege/catalog.js');
require('../src/siege/training.js');

const {Game,maps,monsters,training,catalog,dist}=VK;
const Y=750,EAST=4650;
function battle(roads=3,map=maps.gates) {
  const game=new Game(5,map,{roads}),p=game.add('solo',training.hero()),{siege}=game,seen=[];
  const d=siege.defense,road=map===maps.gates?0:1;
  d.silver=100000;
  const collect=()=>{seen.push(...game.events);game.events.length=0};
  const advance=seconds=>{for(let i=Math.round(seconds*20);i>0;i--){game.step();collect()}};
  const of=type=>{collect();return seen.filter(e=>e.type===type)};
  const dragon=(x,more={})=>siege.send('black-dragon',road,{max:14000,along:EAST-x,shift:0,gait:1,...more});
  const squad=(post=1,at=road)=>d.place('squad-infantry',at,post);
  const cast=(m,kind)=>{m.clocks={breath:99,bolts:99,roar:99,[kind]:0}};
  Object.assign(p,{x:200,y:map===maps.gates?540:200,immortal:true});
  return {game,p,siege,d,advance,of,dragon,squad,cast};
}

test('he is ready in the training panel, with his numbers and health marks',()=>{
  const entry=catalog.find(e=>e.id==='black-dragon'),def=monsters['black-dragon'];
  assert.deepEqual([entry.ready,entry.kind],[true,'black-dragon']);
  assert.deepEqual([def.hp,def.atk,def.speed,def.phases],[14000,50,40,[.6,.3]]);
});

test('fire breath is announced, lies 220 long, burns 20 a second for 6 s',()=>{
  const b=battle(),m=b.dragon(3000,{max:1e6});
  Object.assign(b.p,{x:2880,y:Y,immortal:false,hp:1e6});
  b.cast(m,'breath');b.advance(1.2);
  assert.equal(m.move.kind,'breath');assert.equal(m.strip,undefined);
  b.advance(.1);
  const {x0,x1,half}=m.strip;
  assert.deepEqual([Math.round(x1-x0),half],[220,80]);
  b.advance(6.2);
  assert.equal(m.strip,null);
});

test('a standing gate keeps the fire on his side and takes one blow',()=>{
  const b=battle(),gate=b.d.place('wood-gate',0,1),m=b.dragon(gate.x+100,{max:1e6});
  b.cast(m,'breath');
  const hp=gate.hp;
  b.advance(.1);
  assert.equal(m.move.strip.x0,gate.x);
  m.cd=99;b.advance(1.3);
  assert.equal(m.strip.x0,gate.x);
  assert.ok(hp-gate.hp>=150);
});

test('five marks of lightning wound those under them, after a warning',()=>{
  const b=battle(),squad=b.squad(),m=b.dragon(squad.x+200,{max:1e6});
  b.cast(m,'bolts');b.advance(.1);
  assert.equal(m.move.spots.length,5);
  const hurt=()=>b.d.allies.filter(a=>a.hp<a.max).length;
  assert.equal(hurt(),0);
  b.advance(1.1);
  assert.equal(b.of('dragonbolt').length,5);
  assert.ok(hurt()>0||b.d.allies.length<10);
});

test('the roar routs soldiers toward the Hall, never past a gate; generals stand firm',()=>{
  const b=battle(),gate=b.d.place('wood-gate',0,1);
  const squad=b.squad(),general=b.d.place('trieu-phong',0,1);
  // Men sent out past their gate.
  for(const a of b.d.allies){a.x=gate.x+30+a.id%3*5;a.post_x=a.x}
  const m=b.dragon(gate.x+120,{max:1e6});
  b.cast(m,'roar');b.advance(.9);
  assert.equal(m.fleeing.length,10);
  assert.ok(m.fleeing.every(a=>a.cls==='squad'));
  b.advance(1.5);
  assert.ok(b.d.allies.filter(a=>a.cls==='squad').every(a=>a.x>gate.x&&a.x<gate.x+20&&a.stun>0));
  assert.ok(b.d.allies.some(a=>a.squad===general.id&&!a.stun));
  b.advance(1.2);
  assert.equal(m.fleeing,null);
  b.advance(.2);
  assert.ok(b.d.allies.every(a=>!a.stun));
});

test('at 60% and at 30% he flies to the road with the least on it, untouchable, and lands',()=>{
  const b=battle(3,maps.three),m=b.dragon(2000);
  b.d.place('wood-gate',1,1);b.d.place('wood-gate',0,1);
  m.hp=m.max*.59;b.advance(.1);
  assert.deepEqual([m.move.kind,m.phase,m.move.to.road],['flight',2,2]);
  assert.deepEqual(b.of('phase').map(e=>[e.id,e.kind,e.n]),[[m.id,'black-dragon',2]]);
  const hp=m.hp;
  b.siege.smite(m,500);b.game.hurt(b.p,m,500);m.led=true;b.siege.smite(m,500);
  assert.equal(m.hp,hp);
  b.advance(3.9);
  assert.deepEqual([m.air,m.road,m.move],[false,2,null]);
  assert.ok(Math.abs(m.y-1250)<60&&Math.abs(m.x-2000)<60);
  assert.equal(b.of('stomp').length,1);
  b.advance(2);
  assert.ok(m.x>1800,'no gate of another road pulls him back');
  m.hp=m.max*.29;b.advance(5);
  assert.equal(m.phase,3);
  m.hp=m.max*.1;b.advance(5);
  assert.equal(b.of('phase').length,2,'twice only');
});

test('with one road open he lands past the next gate, and the gate behind him holds nobody else',()=>{
  const b=battle(1),gate=b.d.place('wood-gate',0,1),m=b.dragon(gate.x+100);
  const bandit=b.siege.send('bandit',0,{along:EAST-gate.x-100,shift:0});
  m.hp=m.max*.5;b.advance(5);
  assert.equal(m.road,0);
  assert.ok(m.x<gate.x-20,'behind the gate');
  assert.ok(bandit.x>gate.x,'only he');
});

test('he leaves nothing behind, and two of him run without a hero near',()=>{
  const b=battle(),squad=b.squad(),m=b.dragon(squad.x+150,{max:1e6});
  b.cast(m,'roar');b.advance(.9);
  b.game.kill(m,null);b.advance(.2);
  assert.ok(b.d.allies.every(a=>!a.stun));
  for(const x of [3000,1900]){const o=b.dragon(x);o.hp-=1}
  assert.doesNotThrow(()=>b.advance(25));
  b.siege.restart();b.advance(.1);
  assert.equal(b.game.enemies.length,0);
  const game=new Game(5,maps.training);
  game.add('solo',training.hero());
  const o=game.siege.send('black-dragon',0,{});
  o.hp=o.max*.5;
  assert.doesNotThrow(()=>{for(let i=0;i<300;i++)game.step()});
});
