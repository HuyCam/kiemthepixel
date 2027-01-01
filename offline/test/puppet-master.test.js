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
require('../src/siege/bosses/nine-tails.js');
require('../src/siege/bosses/puppet-master.js');
require('../src/siege/defense.js');
require('../src/siege/squads.js');
require('../src/siege/generals.js');
require('../src/siege/siege.js');
require('../src/siege/catalog.js');
require('../src/siege/training.js');

const {Game,maps,monsters,training,catalog}=VK;
const Y=750,EAST=4650;
// A squad of the middle road held still, and him 100 east of it, who strikes nobody.
function field({max=1e6,hp=max-1}={}) {
  const game=new Game(5,maps.gates,{roads:3}),p=game.add('solo',training.hero()),{siege}=game,{defense}=siege,seen=[];
  const advance=n=>{for(let i=0;i<n;i++){game.step();seen.push(...game.events);game.events.length=0}};
  const of=type=>seen.filter(e=>e.type===type);
  const x=defense.posts(0)[0],squad=defense.place('squad-infantry',0,0);
  const crew=defense.allies.filter(a=>a.squad===squad.id);
  for(const a of crew)Object.assign(a,{hp:1000,max:1000,x:x-60,y:Y,post_x:x-60,post_y:Y,stun:1e9});
  const boss=(at=x+40)=>siege.send('puppet-master',0,{along:EAST-at,shift:0,gait:1,max,hp,cd:1e9});
  Object.assign(p,{x:200,y:540});
  // Sets his clocks so that only move `name` comes, in the next step.
  const only=(m,name)=>{m.clock={call:1e9,threads:1e9,[name]:0};m.phase??=1};
  const puppets=()=>game.enemies.filter(o=>o.kind==='puppet'&&o.hp>0);
  return {game,p,siege,defense,squad,crew,boss,advance,of,only,x,puppets};
}

test('he is in the panel, and 25 wooden soldiers come 4 s after his first fight, then every 24 s',()=>{
  assert.ok(catalog.find(e=>e.id==='puppet-master').ready);
  const b=field({hp:1e6}),m=b.boss(b.x+900);
  b.advance(100);
  assert.equal(m.clock,undefined);assert.equal(b.puppets().length,0);
  m.hp--;b.advance(85);
  assert.equal(b.puppets().length,0,'announced first');
  assert.equal(m.move.spots.length,25);
  b.advance(20);
  const born=b.puppets();
  assert.equal(born.length,25);
  assert.ok(born.every(o=>o.road===m.road&&o.of===m.id&&o.hp===45));
  assert.equal(monsters.puppet.silver,0);assert.equal(monsters.puppet.exp,1);
  assert.ok(m.clock.call>20&&m.clock.call<=24);
});

test('never past a standing gate, never more than 100 of his, and never past a full field',()=>{
  const b=field(),gate=b.defense.place('wood-gate',0,0),m=b.boss(gate.x+40);
  gate.hp=gate.max=1e9;
  for(let i=0;i<6;i++){b.only(m,'call');b.advance(20)}
  assert.equal(b.puppets().length,100);
  assert.ok(b.puppets().every(o=>o.x>gate.x));
  const c=field(),boss=c.boss();
  for(let i=0;i<489;i++)c.game.spawn('dummy',{x:400,y:540},{max:10,once:true});
  c.only(boss,'call');c.advance(20);
  assert.equal(c.puppets().length,10);
});

test('the threads take one whole squad for 6 s, never a general, and only again after it is back',()=>{
  const b=field();
  b.defense.place('trieu-phong',0,0);
  const m=b.boss();
  b.only(m,'threads');b.advance(15);
  assert.equal(b.siege.thralls.length,0,'announced first');
  b.advance(10);
  assert.equal(b.siege.thralls.length,10);
  assert.ok(b.siege.thralls.every(t=>t.owner===m&&t.a.cls==='squad'&&!b.defense.allies.includes(t.a)));
  assert.ok(b.defense.allies.some(a=>a.cls==='general'));
  m.clock.threads=0;b.advance(2);
  assert.equal(m.move,null);
  b.advance(125);
  assert.equal(b.siege.thralls.length,0);
  assert.equal(b.defense.allies.filter(a=>a.squad===b.squad.id).length,10);
});

test('a wound that would fell him falls on the nearest puppet, at most once a second and 5 times',()=>{
  const b=field({max:1000,hp:500}),m=b.boss();
  b.only(m,'call');b.advance(20);m.clock={call:1e9,threads:1e9};
  const n=b.puppets().length;
  for(let i=1;i<=5;i++) {
    b.siege.smite(m,600);
    assert.equal(m.hp,500);
    assert.equal(b.puppets().length,n-i);
    b.advance(20);
  }
  assert.equal(b.of('substitute').length,5);
  b.siege.smite(m,600);
  assert.ok(m.hp<=0);
  // Twice within a second: the second one does not count, and costs no puppet.
  const c=field({max:1000,hp:500}),o=c.boss();
  c.only(o,'call');c.advance(20);
  const all=c.puppets().length;
  c.siege.smite(o,600);c.siege.smite(o,600);
  assert.equal(o.hp,500);assert.equal(c.puppets().length,all-1);
  // With no puppet near he falls at once.
  const d=field({max:1000,hp:500}),q=d.boss();
  d.siege.smite(q,600);
  assert.ok(q.hp<=0);
});

test('his fall and a new battle end all he made',()=>{
  const b=field(),m=b.boss();
  b.only(m,'call');b.advance(20);b.only(m,'threads');b.advance(25);
  assert.ok(b.puppets().length&&b.siege.thralls.length);
  m.hp=0;b.advance(2);
  assert.equal(b.puppets().length,0);assert.equal(b.siege.thralls.length,0);
  assert.equal(b.defense.allies.filter(a=>a.squad===b.squad.id).length,10);
  const c=field();c.only(c.boss(),'call');c.advance(20);
  c.siege.restart();
  assert.equal(c.game.enemies.length,0);
});
