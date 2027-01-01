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
require('../src/siege/supplies.js');
require('../src/siege/siege.js');
require('../src/siege/catalog.js');
require('../src/siege/training.js');

const {Game,maps,supplies,catalog,newHero,save,dt}=VK;
// The middle road of Ba Cửa: its first post, and the line it runs on.
const X=1000,Y=750;

function field({seed=5,roads=1,silver=10000}={}) {
  const game=new Game(seed,maps.gates,{roads:roads===1?1:3}),p=game.add('solo',newHero()),{siege}=game,d=siege.defense,seen=[];
  d.silver=silver;game.frozen=true;
  const collect=()=>{seen.push(...game.events);game.events.length=0};
  const use=(item,x,y)=>{const done=siege.command(p,{what:'supply',item,x,y});collect();return done};
  const advance=seconds=>{for(let i=Math.round(seconds/dt);i>0;i--){game.step();collect()}};
  const foe=(x,y,kind='bandit')=>game.spawn(kind,{x,y},{max:1e6});
  const events=type=>{collect();return seen.filter(e=>e.type===type)};
  const why=(item,x,y,hero=p)=>d.supplyWhy(item,x,y,hero)?.[1]??null;
  return {game,p,siege,d,use,advance,foe,events,why};
}
const lost=m=>m.max-m.hp;

test('seven supplies with a price, a name, a purpose and what to aim at',()=>{
  assert.deepEqual(Object.entries(supplies).map(([id,s])=>[id,s.price,s.aim]),[['mine',100,'ground'],['fire-powder',150,'ground'],
    ['ice-charm',200,'ground'],['thunder-charm',250,'ground'],['repair-order',150,'gate'],['reinforce-order',300,'ground'],['haste-charm',75,'hero']]);
  for(const s of Object.values(supplies))assert.ok(s.name.length===2&&s.purpose.length===2&&Number.isFinite(s.radius));
  for(const id of Object.keys(supplies))assert.equal(catalog.find(e=>e.id===id)?.supply,id);
  assert.equal(catalog.find(e=>e.id==='return-charm').ready,false);
});

test('a supply that cannot work is refused and costs nothing',()=>{
  const b=field({silver:5000}),{d,use,why,events}=b;
  for(const [item,x,y,reason] of [
    ['mine',300,300,'Only on an open road'],['mine',2000,250,'Only on an open road'],['reinforce-order',300,Y,null],
    ['ice-charm',X,Y,'No raider in reach'],['thunder-charm',X,Y,'No raider in reach'],['repair-order',X,Y,'No gate needs repair'],
    ['return-charm',X,Y,'Invalid command'],['toString',X,Y,'Invalid command'],['mine',NaN,Y,'Invalid command'],['mine',undefined,undefined,'Invalid command']
  ]) {
    if(reason===null)continue;
    assert.equal(use(item,x,y),false,item);
    assert.equal(events('refused').at(-1).why[1],reason,item);
  }
  assert.equal(d.silver,5000);assert.equal(d.fields.length,0);
  d.silver=10;
  assert.equal(why('mine'),'Not enough silver');assert.equal(use('mine',X,Y),false);assert.equal(d.silver,10);
  d.silver=5000;b.siege.phase='won';
  assert.equal(why('mine',X,Y),'The battle is over');assert.equal(use('mine',X,Y),false);
});

test('a mine waits on the road, bursts when a raider is near, and no more than twelve lie',()=>{
  const b=field(),{d,use,advance,foe,why,events}=b;
  assert.ok(use('mine',X,Y));assert.equal(d.silver,9900);
  const far=foe(X+90,Y),near=foe(X+50,Y);
  advance(1);
  assert.equal(d.fields.length,1,'nobody is on it');assert.equal(lost(near),0);
  near.x=X+20;advance(dt);
  assert.equal(lost(near),250);assert.equal(lost(far),0);
  assert.equal(d.fields.length,0);assert.equal(events('mine-burst').length,1);
  b.game.enemies.length=0;
  for(let i=0;i<12;i++)assert.ok(use('mine',X+i*10,Y));
  assert.equal(why('mine',X,Y),'At most 12 mines');assert.equal(use('mine',X,Y),false);
});

test('fire powder burns for ten seconds, 30 a second, and dummies are left alone',()=>{
  const {d,use,advance,foe}=field();
  const m=foe(X+30,Y),out=foe(X+80,Y),straw=foe(X,Y,'dummy');
  assert.ok(use('fire-powder',X,Y));
  advance(1);assert.equal(lost(m),30);
  advance(14);assert.equal(lost(m),300);assert.equal(lost(out),0);assert.equal(lost(straw),0);
  assert.equal(d.fields.length,0);
});

test('the two charms freeze, strike and daze',()=>{
  const {d,use,foe,why}=field();
  const m=foe(X,Y),out=foe(X+200,Y);
  assert.ok(use('ice-charm',X+70,Y));
  assert.equal(m.frozen,5);assert.ok(!out.frozen);
  assert.ok(use('thunder-charm',X+40,Y));
  assert.equal(lost(m),400);assert.equal(m.stun,1);assert.equal(lost(out),0);
  const boss=foe(X+600,Y,'boss');
  assert.equal(why('ice-charm',boss.x,boss.y),'A boss cannot be frozen');
  assert.equal(why('thunder-charm',boss.x,boss.y),null);
  assert.equal(d.silver,10000-200-250);
});

test('the repair order gives the nearest hurt gate half its health back',()=>{
  const {d,use,events}=field();
  const near=d.place('wood-gate',0,0),far=d.place('wood-gate',0,2);
  near.hp=200;far.hp=1500;
  assert.ok(use('repair-order',X+100,Y));
  assert.equal(near.hp,1200);assert.equal(far.hp,1500);
  assert.ok(use('repair-order',X,Y));assert.equal(near.hp,2000,'never more than whole');
  assert.ok(use('repair-order',X,Y));assert.equal(far.hp,2000);
  assert.equal(use('repair-order',X,Y),false);
  assert.equal(events('repaired').length,3);
  near.hp=0;assert.equal(use('repair-order',X,Y),false,'a fallen gate is not repaired');
});

test('reinforcements fight for thirty seconds, hold no post and count toward 150',()=>{
  const {game,d,use,advance,why,events}=field({silver:1e5});
  for(let i=0;i<4;i++)d.place('squad-infantry',0,0);
  assert.ok(use('reinforce-order',1300,Y));
  assert.equal(d.allies.length,50);assert.equal(d.at(0,0).squads.length,4);
  assert.ok(d.allies.slice(-10).every(a=>a.item==='squad-infantry'&&a.post===null&&game.map.open(a.x,a.y)&&Math.abs(a.x-1300)<=8));
  // By a standing gate they all land on one side of it.
  const gate=d.place('wood-gate',0,1);
  assert.ok(use('reinforce-order',gate.x+2,Y));
  assert.ok(d.allies.slice(-10).every(a=>a.x>gate.x));
  for(let i=0;i<9;i++)assert.ok(use('reinforce-order',1300,Y));
  assert.equal(d.allies.length,150);assert.equal(why('reinforce-order',1300,Y),'At most 150 soldiers in the field');
  advance(29);assert.equal(d.allies.length,150);
  advance(1.1);
  assert.equal(d.allies.length,40);assert.equal(d.squads.length,4);assert.equal(d.fields.length,0);
  assert.equal(events('relief-left').length,11);
});

test('a haste charm quickens the hero for ten seconds and leaves nothing in the save',()=>{
  const {game,p,d,use,why}=field();
  p.x=1200;p.y=Y;
  const run=()=>{const from=p.x;game.command(p.id,{type:'move',x:1,y:0});game.step();return p.x-from};
  const plain=run();
  assert.ok(!('haste' in p));
  assert.ok(use('haste-charm'));assert.equal(d.silver,9925);assert.equal(p.haste,10);
  const quick=run();
  assert.ok(Math.abs(quick-plain*1.4)<1e-6,plain+' '+quick);
  assert.ok(!('haste' in save(p)));
  for(let i=0;i<Math.round(10/dt);i++)game.step();
  assert.ok(!('haste' in p));
  assert.equal(why('haste-charm',undefined,undefined,{down:3}),'You have fallen');
});

test('the training panel uses a supply free at the clicked point',()=>{
  const game=new Game(1,maps.training);game.cheats=true;
  const p=game.add('solo',VK.training.hero()),d=game.siege.defense;
  d.silver=0;
  const spawn=entry=>VK.training.command(game,p,{what:'spawn',entry,x:700,y:220});
  assert.ok(spawn('mine'));assert.equal(d.fields.length,1);assert.equal(d.silver,0);
  assert.equal(spawn('thunder-charm'),false,'nobody to strike');
  assert.ok(spawn('haste-charm'));assert.equal(p.haste,10);
});
