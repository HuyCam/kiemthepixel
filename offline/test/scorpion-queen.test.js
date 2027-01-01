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
require('../src/siege/bosses/scorpion-queen.js');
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
  for(const a of crew)Object.assign(a,{hp:1000,max:1000,x:x-60,y:Y,post_x:x-60,post_y:Y,stun:1e9});
  const boss=()=>siege.send('scorpion-queen',0,{along:EAST-x,shift:0,gait:1,max:1e6,hp:5e5,cd:1e9});
  Object.assign(p,hero?{x:x-20,y:Y+20,immortal:false,hp:stats(p).hp,cd:p.cd.map(()=>1e9),auto:false}:{x:200,y:540});
  const only=(m,name)=>{m.clock={execution:1e9,brood:1e9,spray:1e9,[name]:0};m.phase??=1};
  return {game,p,siege,defense,crew,boss,advance,of,only,x};
}
const scorpions=game=>game.enemies.filter(m=>m.kind==='scorpion'&&m.hp>0);

test('she is in the panel, and her clocks start with her first fight',()=>{
  assert.ok(catalog.find(e=>e.id==='scorpion-queen').ready);
  assert.equal(monsters['scorpion-queen'].hp,11000);
  const b=field(),m=b.boss();
  m.hp=1e6;for(const a of b.crew)a.x=a.post_x=b.x-600;
  b.advance(20);assert.equal(m.clock,undefined);
  m.hp--;b.advance(1);
  assert.deepEqual([m.clock.brood,m.clock.spray,m.clock.execution],[16,11,9]);
});

test('the brood is 20 weak scorpions, never more than 80 of hers, never past her gate',()=>{
  const b=field(),m=b.boss();
  b.defense.silver=1e6;
  const gate=b.defense.place('wood-gate',0,0);gate.hp=gate.max=1e9;
  b.only(m,'brood');b.advance(15);
  assert.equal(scorpions(b.game).length,0,'announced first');
  b.advance(10);m.clock.brood=1e9;
  const s=scorpions(b.game);
  assert.equal(s.length,20);
  assert.ok(s.every(o=>o.hp===30&&o.road===0&&o.x>gate.x));
  for(let i=0;i<5;i++){b.only(m,'brood');b.advance(22)}
  assert.equal(scorpions(b.game).length,80);
  const silver=b.defense.silver;
  b.siege.smite(s[0],100);assert.equal(b.defense.silver,silver);
});

test('the brood keeps to the limit of the field',()=>{
  const b=field(),m=b.boss();
  for(let i=0;i<494;i++)b.game.spawn('dummy',{x:400,y:540},{max:100});
  b.only(m,'brood');b.advance(25);
  assert.equal(scorpions(b.game).length,5);
});

test('her spray stacks poison up to five, 4 a stack a second for 6 s from the last one',()=>{
  const b=field(),m=b.boss();
  b.only(m,'spray');b.advance(15);
  assert.equal(b.of('stingspray').length,0,'announced first');
  b.advance(8);m.clock.spray=1e9;
  assert.equal(m.stings.length,10);assert.equal(m.stings[0].n,1);
  assert.ok(b.crew.every(a=>a.hp===980));
  b.advance(125);
  assert.ok(b.crew.every(a=>a.hp===980-24));assert.equal(m.stings.length,0);
  for(const a of b.crew)a.hp=1000;
  for(let i=0;i<7;i++){b.only(m,'spray');b.advance(22);m.clock.spray=1e9}
  assert.ok(m.stings.every(e=>e.n===5));
  const hp=b.crew[0].hp;
  b.advance(20);
  assert.equal(hp-b.crew[0].hp,20);
});

test('her own blows poison a soldier and a hero',()=>{
  const b=field({hero:true}),m=b.boss();
  m.cd=0;b.only(m,'none');
  for(const a of b.crew){a.x=m.x-20;a.y=m.y}
  b.p.x=m.x-25;b.p.y=m.y;
  b.advance(40);
  assert.ok(b.crew.some(a=>m.stings.some(e=>e.o===a)),'soldier');
  assert.ok(m.stings.some(e=>e.o===b.p),'hero');
  // Away from her: what still hurts him is the poison, 4 a stack less his defense, 2 at least.
  b.p.x=b.x-600;for(const a of b.crew)a.x=a.post_x=b.x-600;
  const hurt=()=>b.of('damage').filter(e=>e.player).length,was=hurt();
  b.advance(45);
  assert.equal(hurt()-was,2);
});

test('poison on a hero grows with its stacks, whatever his defense',()=>{
  const b=field({hero:true}),m=b.boss(),{p}=b;
  m.clock={execution:1e9,brood:1e9,spray:1e9};m.phase=1;
  const lost=n=>{p.hp=1000;p.rest=9;m.stings=[{o:p,n,next:.05,left:6}];b.advance(2);return 1000-p.hp};
  assert.deepEqual([lost(1),lost(5)],[2,10]);
});

test('the execution takes the weakest soldier below 35% within 160 and heals her 300',()=>{
  const b=field(),m=b.boss();
  b.only(m,'execution');b.advance(2);
  assert.ok(!m.move,'nobody is hurt enough');
  const [a,c]=b.crew;
  a.hp=340;c.hp=100;
  b.only(m,'execution');b.advance(10);
  assert.equal(m.move.a,c);assert.ok(c.hp>0,'announced first');
  const was=m.hp;
  b.advance(15);
  assert.ok(!b.defense.allies.includes(c));assert.ok(b.defense.allies.includes(a));
  assert.equal(m.hp,was+300);assert.equal(b.of('execute').length,1);
  assert.ok(Math.abs(m.x-c.x)<40,'she leapt to him');
});

test('when she falls or the battle restarts, her scorpions and her poison are gone',()=>{
  for(const how of ['fall','restart']) {
    const b=field({hero:true}),m=b.boss();
    b.only(m,'spray');b.advance(24);
    b.only(m,'brood');b.advance(24);
    assert.ok(m.stings.length&&scorpions(b.game).length);
    if(how==='fall')b.siege.smite(m,2e6);else b.siege.restart();
    b.advance(3);
    assert.equal(scorpions(b.game).length,0);
    const hp=b.p.hp,men=b.crew.map(a=>a.hp);
    b.advance(40);
    assert.ok(b.p.hp>=hp);
    assert.ok(b.crew.every((a,i)=>a.hp>=men[i]));
  }
});

test('several of her and none of her heroes nearby run without trouble',()=>{
  const b=field();
  const one=b.boss(),two=b.boss();
  b.advance(700);
  assert.ok(one.hp>0&&two.hp>0);
});
