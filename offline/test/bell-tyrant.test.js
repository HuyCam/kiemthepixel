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
require('../src/siege/bosses/bell-tyrant.js');
require('../src/siege/defense.js');
require('../src/siege/squads.js');
require('../src/siege/siege.js');
require('../src/siege/catalog.js');
require('../src/siege/training.js');

const {Game,maps,training,catalog,stats}=VK;
const Y=750,EAST=4650;
// A squad of the middle road held still with 1,000 health a man, and him 60 east of it, who strikes
// nobody.
function field({hero=false,at=60}={}) {
  const game=new Game(5,maps.gates,{roads:3}),p=game.add('solo',training.hero()),{siege}=game,{defense}=siege,seen=[];
  const advance=n=>{for(let i=0;i<n;i++){game.step();seen.push(...game.events);game.events.length=0}};
  const of=type=>seen.filter(e=>e.type===type);
  const x=defense.posts(0)[0],squad=defense.place('squad-infantry',0,0);
  const crew=defense.allies.filter(a=>a.squad===squad.id);
  for(const a of crew)Object.assign(a,{hp:1000,max:1000,x:x-60,y:Y,post_x:x-60,post_y:Y,stun:1e9});
  const boss=()=>siege.send('bell-tyrant',0,{along:EAST-(x-60+at),shift:0,gait:1,max:1e6,hp:1e6-1,cd:1e9});
  Object.assign(p,hero?{x:x-60,y:Y+40,immortal:false,hp:stats(p).hp,cd:p.cd.map(()=>1e9),auto:false}:{x:200,y:540});
  const only=(m,name)=>{m.clock={bell:1e9,toll:1e9,charge:1e9,[name]:0};m.phase??=1};
  return {game,p,siege,defense,crew,boss,advance,of,only,x};
}

test('the bell turns blows from afar back on the hero and the soldier, not on towers, and lets near ones through',()=>{
  assert.ok(catalog.find(e=>e.id==='bell-tyrant').ready);
  const b=field({hero:true}),m=b.boss();
  b.only(m,'bell');b.advance(15);
  assert.ok(!(m.bell>0),'announced first');
  b.advance(5);
  assert.ok(m.bell>4.8);
  const {p,siege,defense,game}=b,man=b.crew[0];
  // Near: in full.
  Object.assign(p,{x:m.x-60,y:m.y});
  let was=m.hp;game.hurt(p,m,500);
  assert.equal(was-m.hp,500);
  siege.smite(m,100,'infantry',man);
  assert.equal(was-m.hp,600);assert.equal(man.hp,1000);
  // Far: nothing, and a fifth comes back.
  Object.assign(p,{x:m.x-300,y:m.y,hp:stats(p).hp,mp:0});
  was=m.hp;const mine=p.hp;
  game.hurt(p,m,500);
  assert.equal(m.hp,was);assert.ok(p.hp<mine&&mine-p.hp<=100);
  man.x=m.x-200;
  siege.smite(m,100,'archer',man);
  assert.equal(m.hp,was);assert.equal(man.hp,980);
  const tower=defense.place('arrow-tower',0,0);tower.x=m.x-190;
  siege.smite(m,100,'tower',tower);
  assert.equal(m.hp,was);assert.equal(tower.hp,tower.max);
  // Never below 1 health by his own blow.
  p.hp=10;game.hurt(p,m,100000);
  assert.ok(p.hp>=1);
  b.only(m,'none');b.advance(110);
  assert.ok(!m.bell);
  Object.assign(p,{x:m.x-300,y:m.y});was=m.hp;game.hurt(p,m,500);
  assert.equal(was-m.hp,500);
});

test('an arrow knows who loosed it',()=>{
  const b=field({at:200}),m=b.boss(),man=b.crew[0];
  m.bell=5;
  b.defense.shoot('archer',man,m,100);
  b.advance(12);
  assert.equal(man.hp,980);
});

test('the toll runs out through gates, once over everyone: 45 and a stun to the men, 35 to a hero',()=>{
  const b=field({hero:true,at:150}),m=b.boss();
  const gate=b.defense.place('wood-gate',0,0);gate.x=m.x-60;
  for(const a of b.crew)a.stun=0;
  b.only(m,'toll');b.advance(18);
  assert.equal(b.of('belltoll').length,0,'announced first');
  const full=b.p.hp;
  b.advance(25);
  assert.ok(b.crew.every(a=>a.hp===955));
  assert.ok(b.p.hp<full&&full-b.p.hp<=35);
  assert.equal(gate.hp,gate.max);assert.equal(m.move,null);
});

test('the charge goes 160 forward; a standing gate stops it and takes two blows',()=>{
  const b=field({at:600}),m=b.boss(),from=m.x;
  b.only(m,'charge');b.advance(14);
  assert.ok(from-m.x<30,'announced first');
  b.advance(12);
  assert.ok(Math.abs(from-m.x-160)<30);
  const c=field({at:600}),gate=c.defense.place('wood-gate',0,0),o=c.boss();
  o.x=gate.x+100;o.fence=gate;c.only(o,'charge');c.advance(26);
  assert.ok(o.x>=gate.x+11&&o.x<gate.x+20);
  assert.equal(gate.max-gate.hp,320);
  assert.equal(c.of('crush').length,1);
});

test('dead or restarted, nothing of his is left',()=>{
  const b=field(),m=b.boss();
  b.only(m,'toll');b.advance(25);
  m.hp=0;b.advance(2);
  assert.equal(b.game.enemies.length,0);
  b.only(b.boss(),'bell');b.advance(20);
  b.siege.restart();
  assert.equal(b.game.enemies.length,0);
});
