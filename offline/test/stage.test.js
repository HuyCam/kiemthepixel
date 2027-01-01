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
require('../src/siege/siege.js');
require('../src/siege/catalog.js');

const {Game,maps,monsters,newHero,catalog,stats,dist}=VK;
// The battle heroes are not loaded: a fake stands in, and a hero with any `kit` counts as one.
const asked=[];
VK.battle={renew(){},earn(){},command:(game,p,a)=>{asked.push(a.what);return true}};

function battle({roads=1,hero=newHero(),kit=false}={}) {
  const game=new Game(5,maps.gates,{roads}),p=hero&&game.add('solo',hero),{siege}=game,seen=[];
  if(kit)p.kit={};
  const order=(what,more={})=>game.command(p,{type:'siege',what,...more});
  const collect=()=>{seen.push(...game.events);game.events.length=0};
  const advance=n=>{for(let i=0;i<n;i++){game.step();collect()}};
  const until=(done,most=6000)=>{for(let i=0;i<most;i++){if(done())return i;advance(1)}assert.fail('never happened')};
  const of=type=>{collect();return seen.filter(e=>e.type===type)};
  const why=()=>of('refused').at(-1)?.why[1];
  return {game,p,siege,defense:siege.defense,order,advance,until,of,why,seen};
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<.001,a+' is not '+b);

test('stage 1: elites never lead a wave, the boss comes last of its first third',()=>{
  for(const roads of [1,2,3])for(const n of [5,9,10]) {
    const {siege,order}=battle({roads,hero:null});
    siege.wave=n-1;siege.launch(null);
    const kind=n===10?'overlord':'war-general',q=siege.queue.find(q=>q.includes(kind)),at=q.indexOf(kind)/q.length;
    assert.equal(siege.queue.flat().filter(k=>k===kind).length,1);
    assert.ok(n===10?at>.25&&at<.4:at>.1&&at<.3,`wave ${n}, ${roads} roads: ${at}`);
  }
});

test('elites grow with the waves, the boss does not; each raider has its battle experience',()=>{
  const {game,siege,advance}=battle({hero:null});
  siege.waveList=[{'war-general':1,overlord:1}];siege.wave=4;
  siege.launch(null);advance(1);
  assert.deepEqual(game.enemies.map(m=>[m.kind,m.max,m.growth]).sort(),[['overlord',960000,undefined],['war-general',105000,1.4]]);
  assert.deepEqual(['bandit','runner','breaker','war-general','overlord'].map(k=>monsters[k].exp),[10,8,60,150,500]);
  for(const [id,kind] of [['war-general','war-general'],['overlord','overlord']])
    assert.ok(catalog.find(e=>e.id===id).ready&&catalog.find(e=>e.id===id).kind===kind);
  assert.ok(catalog.filter(e=>e.id.startsWith('stage1-')).every(e=>!e.ready));
});

test('a countdown between waves, only in a battle against the clock',()=>{
  const clear=b=>{b.until(()=>!b.siege.left);for(const m of b.game.enemies)m.hp=0;b.advance(1)};
  const plain=battle();
  plain.siege.waveList=[{bandit:1}];plain.order('launch');clear(plain);
  assert.deepEqual([plain.siege.phase,plain.siege.prep,plain.of('prep').length],['ready',0,0]);
  const b=battle({kit:true}),{game,siege,order,advance,of}=b;
  siege.waveList=[{bandit:1}];
  order('restart');assert.ok(siege.timed);
  advance(700);assert.deepEqual([siege.wave,siege.prep],[0,0]);
  order('launch');clear(b);
  assert.equal(siege.prep,30);assert.deepEqual(of('prep').map(e=>[e.n,e.time]),[[2,30]]);
  advance(100);near(siege.prep,25);
  game.frozen=true;advance(100);near(siege.prep,25);game.frozen=false;
  advance(499);assert.equal(siege.wave,1);
  advance(1);assert.deepEqual([siege.wave,siege.phase,siege.prep],[2,'fight',0]);
  // Called early.
  clear(b);assert.equal(siege.prep,30);order('launch');assert.deepEqual([siege.wave,siege.prep],[3,0]);
  clear(b);order('restart');assert.deepEqual([siege.prep,siege.wave],[0,0]);
});

test('under a war general raiders strike harder and take less, but not he himself',()=>{
  const {game,p,siege,defense,order,advance,of}=battle();
  const head=siege.send('war-general',0,{along:2000,shift:0}),m=siege.send('bandit',0,{along:2000,track:head.track,shift:0});
  siege.muster();
  assert.deepEqual([m.led,head.led],[true,false]);
  assert.deepEqual([siege.soften(m,100),siege.fury(m),siege.soften(head,100),siege.fury(head)],[80,1.25,100,1]);
  // Against heroes, the Hall, towers and gates.
  Object.assign(p,{x:m.x-15,y:m.y});p.attack=99;
  advance(20);
  const wounds=new Set(of('damage').filter(e=>e.player).map(e=>e.amount)),{def}=stats(p);
  assert.ok(wounds.has(Math.round(16*1.25-def))&&wounds.has(30-def),[...wounds]+'');
  siege.batter(m);assert.equal(of('hall').at(-1).amount,15);
  const tower=defense.place('arrow-tower',0,0);
  Object.assign(tower,{x:m.x,y:m.y});defense.struck(m,32,16);assert.equal(tower.hp,1185);
  defense.reset();p.x=4700;
  const gate=defense.place('wood-gate',0,0);
  for(const [o,i] of [[head,0],[m,1]])Object.assign(o,{x:gate.x+14+i*9,y:750,fence:gate,aggro:null,charge:0,cd:0});
  advance(60);
  const blows=new Set(of('gate').map(e=>e.amount));
  assert.deepEqual([...blows].sort((a,b)=>a-b),[15,40]);
  // He falls, and it is over.
  head.hp=0;siege.muster();assert.ok(!m.led);
  head.hp=1;m.x=head.x+151;m.y=head.y;siege.muster();assert.ok(!m.led);
});

test('the iron body comes ten seconds into his first fight, then every 25 for 7',()=>{
  const {siege,advance,of}=battle({hero:null}),m=siege.send('overlord',0,{along:200});
  advance(400);assert.equal(of('iron').length,0);
  m.hp-=1;
  advance(199);assert.equal(of('iron').length,0);
  advance(1);assert.deepEqual(of('iron').map(e=>[e.id,e.time]),[[m.id,7]]);
  assert.equal(siege.soften(m,100),30);
  const x=m.x;advance(139);assert.ok(m.iron>0&&m.x<x,'he walks on');
  advance(1);assert.equal(m.iron,0);assert.equal(siege.soften(m,100),100);
  advance(359);assert.equal(of('iron').length,1);
  advance(1);assert.equal(of('iron').length,2);
});

test('the stomp is announced, then wounds all around and stuns the men, never a hero',()=>{
  const {game,p,siege,defense,of}=battle(),m=siege.send('overlord',0,{along:2000,shift:0});
  const run=n=>{let busy=0;for(let i=0;i<n;i++)busy+=siege.special(m);return busy};
  p.x=4700;assert.equal(run(5),0);assert.equal(of('stomping').length,0);
  Object.assign(p,{x:m.x-100,y:m.y});
  defense.place('squad-infantry',0,0);defense.place('trieu-phong',0,1);
  const tower=defense.place('arrow-tower',0,0);
  for(const o of [...defense.allies,tower])Object.assign(o,{x:m.x-50,y:m.y});
  const far=defense.allies[0];far.x=m.x-200;
  const hp=p.hp;
  assert.equal(run(22),22);
  assert.deepEqual(of('stomping').map(e=>[e.id,e.radius,e.time,e.x,e.y]),[[m.id,110,1.1,m.x,m.y]]);
  assert.deepEqual([of('stomp').length,m.stompAll,p.hp],[0,1.1,hp]);near(m.stomp,.05);
  assert.equal(run(1),1);
  assert.deepEqual(of('stomp').map(e=>[e.x,e.y,e.radius]),[[m.x,m.y,110]]);
  assert.equal(p.hp,hp-(60-stats(p).def));assert.ok(!p.stun);
  assert.deepEqual([far.hp,far.stun],[120,undefined]);
  assert.ok(defense.allies.slice(1,10).every(a=>a.hp===60&&a.stun===2));
  const general=defense.allies.at(-1);assert.deepEqual([general.hp,general.stun],[1440,2]);
  assert.equal(tower.hp,1200-75);
  // Twelve seconds from the start of one stomp to the start of the next.
  assert.equal(run(240-23),0);assert.equal(run(1),1);assert.equal(of('stomping').length,2);
});

test('a stunned man does not move, strike or shoot for two seconds',()=>{
  const {game,siege,defense,of}=battle({hero:null});
  defense.place('squad-infantry',0,0);defense.place('squad-archers',0,0);defense.place('trieu-phong',0,0);
  const m=game.spawn('bandit',{x:maps.gates.siege.roads[0].posts[0]-10,y:750},{road:0,behavior:'march',max:1e6});
  for(const a of defense.allies){a.stun=2;a.attack=0}
  const where=()=>JSON.stringify(defense.allies.map(a=>[a.x,a.y])),was=where();
  for(let i=0;i<39;i++)defense.step();
  assert.deepEqual([where(),defense.shots.length,m.hp,of('sweep').length],[was,0,1e6,0]);
  for(let i=0;i<40;i++)defense.step();
  assert.ok(where()!==was&&m.hp<1e6);
});

test('the boss is announced, crushes gates, and his fall is told',()=>{
  const {game,p,siege,defense,advance,until,of}=battle();
  const gate=defense.place('wood-gate',0,0),m=siege.send('overlord',0,{along:4650-gate.x-60,shift:0});
  p.x=4700;
  advance(1);
  assert.equal(siege.boss,m);assert.deepEqual(of('boss').map(e=>[e.id,e.kind]),[[m.id,'overlord']]);
  until(()=>of('crush').length);
  assert.deepEqual([gate.hp,of('crush')[0].x,of('crush')[0].y,of('gate')[0].amount],[1850,gate.x,m.y,150]);
  advance(40);assert.equal(of('boss').length,1);
  const silver=defense.silver;
  game.hurt(p,m,1e9);
  assert.equal(siege.boss,null);assert.equal(defense.silver,silver+300);
  assert.deepEqual(of('bossfall').map(e=>[e.id,e.kind,e.x,e.y]),[[m.id,'overlord',m.x,m.y]]);
  advance(1);assert.equal(siege.boss,null);assert.equal(siege.kills,1);
});

test('a better weapon is bought with silver, in five steps',()=>{
  const {p,siege,defense,order,why,of}=battle({kit:true});
  assert.deepEqual(VK.edgePrices,[200,300,400,500,600]);
  defense.silver=1000;
  for(let i=0;i<3;i++)order('edge');
  assert.deepEqual([p.edge,defense.silver],[3,100]);
  order('edge');assert.equal(why(),'Not enough silver');
  defense.silver=2000;order('edge');order('edge');
  assert.deepEqual([p.edge,defense.silver,of('edged').map(e=>e.n)],[5,900,[1,2,3,4,5]]);
  order('edge');assert.equal(why(),'The weapon is fully improved');
  p.edge=0;siege.phase='lost';order('edge');assert.equal(why(),'The battle is over');
  siege.phase='ready';delete p.kit;order('edge');
  assert.equal(why(),'Only a battle hero can improve a weapon');
  assert.equal(defense.silver,900);
});

test('rank commands go to the battle heroes',()=>{
  const {order}=battle({kit:true});
  asked.length=0;order('rank',{place:'main1'});order('autorank',{on:true});
  assert.deepEqual(asked,['rank','autorank']);
});

test('the result of a battle won or lost',()=>{
  const b=battle(),{game,p,siege,order,advance}=b;
  siege.waveList=[{bandit:2}];siege.wave=9;
  advance(100);assert.equal(siege.result,null);
  order('launch');advance(40);
  for(const m of game.enemies)game.hurt(p,m,1e9);
  advance(1);
  assert.deepEqual(siege.result,{won:true,wave:10,waves:10,time:2.05,kills:2,hall:1});
  advance(40);assert.equal(siege.result.time,2.05);
  order('restart');assert.deepEqual([siege.result,siege.kills,siege.time],[null,0,null]);
  order('launch');advance(2);siege.hall.hp=1;siege.batter(game.enemies[0]);
  assert.deepEqual(siege.result,{won:false,wave:1,waves:10,time:.1,kills:0,hall:0});
  siege.mend();assert.equal(siege.result,null);
});
