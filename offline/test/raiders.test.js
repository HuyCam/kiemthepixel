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
require('../src/siege/squads.js');
require('../src/siege/siege.js');
require('../src/siege/catalog.js');
require('../src/siege/training.js');

const {Game,maps,monsters,training,catalog,arsenal,dist}=VK;
const {gates}=maps,yard=maps.training;
// The middle road of Ba Cửa runs straight west along y = 750, from x = 4650; its posts are at 1000, 1700 and 2400.
const Y=750,EAST=4650;
function battle({map=gates,roads=3,seed=5}={}) {
  const game=new Game(seed,map,{roads}),p=game.add('solo',training.hero()),{siege}=game,seen=[];
  const {defense}=siege;
  const order=(what,more={})=>game.command(p,{type:'siege',what,...more});
  const dev=(what,more={})=>{game.cheats=true;game.command(p,{type:'dev',what,...more});game.cheats=false};
  const advance=(n,each)=>{for(let i=0;i<n;i++){game.step();seen.push(...game.events);game.events.length=0;each?.(i)}};
  const until=(done,most=4000)=>{for(let i=0;i<most;i++){if(done())return i;advance(1)}assert.fail('never happened')};
  const of=type=>{seen.push(...game.events);game.events.length=0;return seen.filter(e=>e.type===type)};
  // A raider of the middle road, at x.
  const raider=(kind,x,more={})=>siege.send(kind,map===maps.three?1:0,{along:EAST-x,shift:0,gait:1,...more});
  // The hero out of the way until a test brings him in.
  if(map===gates)Object.assign(p,{x:200,y:540});
  if(map===maps.three)Object.assign(p,{x:4600,y:250});
  return {game,p,siege,defense,order,dev,advance,until,of,raider,hall:siege.hall};
}
const fighting=(game,p)=>game.enemies.filter(m=>m.hp>0&&(m.aggro===p.id||m.charge>0&&m.prey==null));
// A gate that nothing brings down.
function wall(defense,road=0,post=0) {
  const gate=defense.place('wood-gate',road,post);
  gate.hp=gate.max=1e9;
  return gate;
}

test('the runner minds nobody, even when struck, and runs for the Hall',()=>{
  const {game,p,advance,until,of,raider,hall}=battle();
  p.immortal=true;
  const m=raider('runner',2000,{max:1e6});
  Object.assign(p,{x:1990,y:m.y});
  game.hurt(p,m,5);
  advance(20,()=>assert.equal(m.aggro,null));
  assert.ok(Math.abs(m.x-(2000-monsters.runner.speed))<2,'x '+m.x);
  assert.equal(of('strike').length,0);
  p.x=4600;until(()=>m.sieging);
  advance(30);assert.ok(hall.hp<hall.max);
});

test('at most ten raiders fight one hero; the rest march on, and others take a freed place',()=>{
  const {game,p,advance,raider}=battle();
  p.immortal=true;Object.assign(p,{x:2000,y:Y});
  for(let i=0;i<30;i++)raider('bandit',2000+i%10*5,{track:i%8});
  // All of them struck at once, as by a sweeping skill.
  for(const m of game.enemies)game.hurt(p,m,1);
  let most=0;
  advance(60,()=>{const n=fighting(game,p).length;most=Math.max(most,n);assert.ok(n<=10,'fighting '+n)});
  assert.equal(most,10);assert.equal(fighting(game,p).length,10);
  const rest=game.enemies.filter(m=>m.aggro==null),was=rest.map(m=>m.x);
  assert.equal(rest.length,20);
  advance(20);
  assert.ok(rest.every((m,i)=>m.x<was[i]));
  // Two places open, and raiders still coming take them.
  const held=fighting(game,p);
  held[0].hp=held[1].hp=0;
  for(let i=0;i<5;i++)raider('bandit',2040,{track:3});
  advance(3);assert.equal(fighting(game,p).length,10);
});

test('the limit is for marching raiders: foxes are not held back',()=>{
  const {game,p,advance}=battle();
  p.immortal=true;Object.assign(p,{x:2000,y:Y});
  for(let i=0;i<20;i++)game.spawn('fox',{x:2030,y:Y},{max:1e6});
  advance(5);assert.equal(fighting(game,p).length,20);
});

test('raiders stop before a gate, in ranks on their own tracks, and strike it',()=>{
  const {game,siege,defense,until,advance,of,raider,hall}=battle();
  const gate=wall(defense);
  for(let i=0;i<32;i++)raider('bandit',1200,{track:i%8});
  until(()=>game.enemies.every(m=>m.sieging));
  for(const m of game.enemies) {
    assert.equal(m.at_gate,gate.id);assert.equal(m.face,-1);
    assert.ok([12,21,30,39].some(d=>Math.abs(m.x-gate.x-d)<.01),'x '+m.x);
    assert.ok(Math.abs(Math.abs(m.y-Y)-Math.abs((m.track-3.5)*20))<.01,'track');
  }
  assert.equal(new Set(game.enemies.map(m=>Math.round(m.x))).size,4);
  const before=of('gate').length,hp=gate.hp;
  advance(280);
  const blows=of('gate').slice(before);
  assert.ok(Math.abs(blows.length-320)<=4,'blows '+blows.length);
  assert.ok(blows.every(e=>e.amount===monsters.bandit.raze));
  assert.equal(hp-gate.hp,blows.length*12);
  assert.equal(siege.roads[0].alive,32);assert.equal(hall.hp,hall.max);
});

test('nobody passes a standing gate, however moved; a hero passes freely',()=>{
  const {game,p,defense,advance,until,raider}=battle();
  p.immortal=true;
  const gate=wall(defense),m=raider('bandit',1100,{max:1e6});
  until(()=>m.sieging);
  const stays=()=>assert.ok(m.x>=gate.x+12-.01,'passed: '+m.x);
  // Pushed or pulled across it, also while stunned, frozen or held.
  for(const state of [{},{stun:1},{frozen:1},{held:1}]) {
    Object.assign(m,{x:gate.x-60},state);
    advance(1);stays();
  }
  game.frozen=true;m.x=gate.x-60;advance(1);stays();game.frozen=false;
  // It does not turn on a hero on the far side, even when struck from there.
  Object.assign(p,{x:gate.x-8,y:m.y});
  until(()=>m.sieging,100);
  game.hurt(p,m,5);
  advance(40,()=>{stays();assert.equal(m.aggro,null)});
  // A hero on its own side is fought, and it cannot follow him through.
  Object.assign(p,{x:m.x+25,y:m.y});
  advance(10);assert.equal(m.aggro,p.id);
  for(let i=0;i<60;i++){p.x-=4;advance(1);stays()}
  assert.ok(p.x<gate.x);
  p.x=4600;until(()=>m.sieging,200);
});

test('a gate that falls lets everyone march on; one built again leaves those past it alone',()=>{
  const {game,defense,advance,until,of,raider,hall}=battle();
  let gate=defense.place('wood-gate',0,0);gate.hp=30;
  for(let i=0;i<8;i++)raider('bandit',1060,{track:i});
  until(()=>gate.hp===0);
  assert.equal(of('gatefall').length,1);
  advance(60);
  assert.ok(game.enemies.every(m=>m.x<gate.x-50&&!m.sieging&&m.at_gate===null));
  // They are past it, and a newcomer is not.
  gate=defense.place('wood-gate',0,0);
  const late=raider('bandit',1050),early=game.enemies.filter(m=>m!==late),was=early.map(m=>m.x);
  advance(20);
  assert.ok(early.every((m,i)=>m.x<was[i]));
  until(()=>late.sieging);assert.ok(late.x>gate.x);
  late.hp=0;until(()=>hall.hp<hall.max);
});

test('the gate breaker strikes five times as hard, and turns only on one close by',()=>{
  const {game,p,defense,advance,until,of,raider}=battle();
  p.immortal=true;
  const gate=defense.place('wood-gate',0,0);
  const m=raider('breaker',1080,{growth:1.5});
  until(()=>m.sieging);advance(40);
  assert.ok(of('gate').length>0&&of('gate').every(e=>e.amount===90));
  assert.equal(gate.max-gate.hp,of('gate').length*90);
  Object.assign(p,{x:m.x+90,y:m.y});game.hurt(p,m,5);
  advance(10,()=>assert.equal(m.aggro,null));
  p.x=m.x+30;advance(3);assert.equal(m.aggro,p.id);
  p.x=m.x+90;advance(40);assert.equal(m.aggro,null);
});

test('a raider turns on what the defense shows it, and its blows are passed on',()=>{
  const {game,p,defense,advance,until,raider}=battle();
  p.immortal=true;
  const soldier={id:901,x:1980,y:Y-4,hp:100},asked=[],struck=[];
  defense.prey=(m,sight)=>{asked.push([m.kind,sight]);return soldier.hp>0&&dist(m,soldier)<=sight?soldier:null};
  defense.struck=(m,radius,amount)=>struck.push([m.kind,radius,amount]);
  const m=raider('bandit',2030,{growth:2,track:3});
  advance(2);
  assert.equal(m.prey,901);assert.equal(m.aggro,null);
  until(()=>struck.length>0,100);
  assert.deepEqual(struck[0],['bandit',32,32]);
  assert.deepEqual(asked[0],['bandit',66]);
  assert.ok(dist(m,soldier)<=21.01);
  // Gone: it walks on.
  soldier.hp=0;advance(30);assert.equal(m.prey,null);assert.ok(m.x<soldier.x);
  // A hero nearer than the soldier is preferred, and the other way round.
  Object.assign(soldier,{hp:100,x:m.x-50,y:m.y});
  Object.assign(p,{x:m.x+25,y:m.y});advance(1);assert.equal(m.aggro,p.id);assert.equal(m.prey,null);
  soldier.x=m.x-10;advance(1);assert.equal(m.prey,901);assert.equal(m.aggro,null);
  // The runner never asks.
  asked.length=0;m.hp=0;p.x=4600;
  raider('runner',2000);advance(5);assert.equal(asked.length,0);
  assert.equal(game.enemies.length,1);
});

test('a tower is reached at its edge; what stands behind a gate is left alone',()=>{
  const {defense,advance,until,raider}=battle();
  const tower=defense.place('arrow-tower',0,0),m=raider('bandit',tower.x+80,{track:4,max:1e6});
  m.y=tower.y;
  until(()=>tower.hp<tower.max,200);
  const off=dist(m,tower);
  assert.ok(off>21&&off<=21+tower.body+.01,'at '+off);
  const b=battle(),gate=wall(b.defense);
  b.defense.place('squad-infantry',0,0);
  // No step of the soldiers: they would strike through it.
  b.defense.step=()=>{};
  const foe=b.raider('bandit',gate.x+40,{track:5});
  b.advance(100);
  assert.equal(foe.prey??null,null);assert.ok(foe.sieging);
  assert.equal(b.defense.allies.length,10);
});

test('against the real defense: a gate with infantry and archers behind it holds and kills',()=>{
  const {siege,defense,advance,of,raider}=battle();
  const gate=defense.place('wood-gate',0,0);gate.hp=gate.max=20000;
  for(const item of ['squad-infantry','squad-archers','arrow-tower'])defense.place(item,0,0);
  const silver=defense.silver;
  for(let i=0;i<60;i++)raider(['bandit','bandit','bandit','runner','breaker'][i%5],1200+Math.floor(i/8)*16,{track:i%8});
  advance(600);
  assert.ok(gate.hp<gate.max,'gate '+gate.hp);
  assert.ok(siege.alive<60,'alive '+siege.alive);
  assert.ok(of('silver').length>0&&defense.silver>silver);
});

test('a wave names its kinds, deals each over the open roads and mixes them from front to back',()=>{
  for(const roads of [1,2,3]) {
    const {game,siege,order,advance,of}=battle({roads});
    siege.hall.endless=true;
    assert.equal(siege.waveList.length,10);
    siege.wave=8;order('launch');
    const [wave]=of('wave');
    assert.deepEqual(wave.kinds,{bandit:96,runner:30,breaker:4,'war-general':1,'shield-guard':6,'archer-raider':6,drummer:2});assert.equal(wave.count,145);assert.equal(siege.left,145);
    const open=siege.roads.flatMap((r,i)=>r.open?[i]:[]);
    for(const kind of ['bandit','runner','breaker']) {
      const per=open.map(i=>siege.queue[i].filter(k=>k===kind).length);
      assert.ok(Math.max(...per)-Math.min(...per)<=1,kind+' '+per);
    }
    for(const i of open) {
      const q=siege.queue[i],front=q.slice(0,q.length/2).filter(k=>k==='runner').length,all=q.filter(k=>k==='runner').length;
      assert.ok(Math.abs(front-all/2)<=1,'runners '+front+' of '+all);
    }
    // Those that come in are of those kinds, each with its own health; closed roads stay empty.
    const came=new Map();
    advance(1600,()=>{for(const m of game.enemies) {
      assert.ok(open.includes(m.road));
      if(!came.has(m.id)){came.set(m.id,m.kind);assert.equal(VK.topOf(m),Math.round(monsters[m.kind].hp*1.8))}
      m.hp=0;
    }});
    assert.equal(came.size,145);
    assert.equal([...came.values()].filter(k=>k==='runner').length,30);
    assert.equal(siege.phase,'ready');
  }
});

test('a kill pays silver once, whoever did it; dev clearing pays nothing',()=>{
  const {game,p,siege,defense,dev,raider}=battle();
  const start=defense.silver;
  const [a,b,c]=['bandit','runner','breaker'].map(kind=>raider(kind,2000));
  game.hurt(p,a,1e6);assert.equal(defense.silver,start+5);
  game.kill(a,p);assert.equal(defense.silver,start+5);
  const xp=[p.xp,p.coins,p.kills];
  Object.assign(p,{x:2000,y:Y});
  siege.smite(b,1e6,'tower');assert.equal(defense.silver,start+13);
  siege.smite(b,1e6,'tower');assert.equal(defense.silver,start+13);
  game.kill(c,null);assert.equal(defense.silver,start+43);
  assert.deepEqual([p.xp,p.coins,p.kills],xp);
  for(let i=0;i<5;i++)raider('bandit',2000);
  dev('kill');assert.equal(defense.silver,start+43);
  raider('bandit',2000);dev('clear');assert.equal(defense.silver,start+43);
});

test('a wave ended by dev commands pays no bonus; one beaten after it does',()=>{
  const {game,siege,defense,dev,order,advance}=battle();
  const start=defense.silver;
  order('launch');advance(3);dev('clear');advance(2);
  assert.deepEqual([siege.phase,defense.silver],['ready',start]);
  order('launch');
  for(let i=0;i<20&&siege.phase==='fight';i++){advance(40);dev('kill')}
  advance(1);
  assert.deepEqual([siege.phase,defense.silver],['ready',start]);
  order('launch');
  advance(1200,()=>{for(const m of game.enemies)m.hp=0});
  assert.deepEqual([siege.phase,siege.wave,defense.silver],['ready',3,start+175]);
});

test('the three raiders and the first defenses are in the catalog',()=>{
  const entry=id=>catalog.find(e=>e.id===id);
  for(const id of ['bandit','runner','breaker'])assert.ok(entry(id).ready&&entry(id).kind===id);
  for(const id of ['wood-gate','arrow-tower','squad-infantry','squad-archers','trieu-phong'])
    assert.ok(entry(id).ready&&arsenal[entry(id).defense],id);
  assert.ok(entry('silver').ready&&entry('silver').silver===1000);
  for(const id of ['soldier-infantry','soldier-archers'])assert.ok(entry(id).ready&&arsenal[entry(id).defense].hidden,id);
  assert.deepEqual(training.scenes.filter(s=>s.ready).map(s=>s.id),['skills','duel','march','crowd','pileup','gate','boss-1']);
});

test('dev spawns build at the nearest post for free; silver and rebuild',()=>{
  const {game,defense,dev,of}=battle({map:maps.three});
  const start=defense.silver;
  dev('spawn',{entry:'wood-gate',x:1650,y:700});
  dev('spawn',{entry:'arrow-tower',x:2600,y:300,count:2});
  dev('spawn',{entry:'squad-infantry',x:900,y:1300});
  dev('spawn',{entry:'trieu-phong',x:1700,y:750});
  assert.deepEqual(defense.structures.map(o=>[o.item,o.road,o.post]),[['wood-gate',1,1],['arrow-tower',0,2],['arrow-tower',0,2]]);
  assert.deepEqual(defense.squads.map(o=>[o.item,o.road,o.post]),[['squad-infantry',2,0],['trieu-phong',1,1]]);
  assert.equal(defense.silver,start);assert.equal(of('built').length,5);assert.equal(of('refused').length,0);
  dev('spawn',{entry:'wood-gate',x:1650,y:700});
  assert.equal(of('refused').length,1);assert.equal(defense.structures.length,3);
  dev('spawn',{entry:'silver',x:0,y:0,count:2});assert.equal(defense.silver,start+2000);
  dev('silver',{n:500});assert.equal(defense.silver,start+2500);assert.equal(game.loot.length,0);
  dev('silver',{n:-5});dev('silver',{});assert.equal(of('refused').length,3);
  const [gate,tower]=defense.structures;gate.hp=0;tower.hp=1;
  dev('rebuild');assert.ok(defense.structures.every(o=>o.hp===o.max));
  // A closed road gets nothing: the nearest open one does.
  const two=battle({map:maps.three,roads:2});
  two.dev('spawn',{entry:'wood-gate',x:1000,y:700});
  assert.notEqual(two.defense.structures[0].road,1);
});

test('clearing keeps the defense; restart and restore begin it anew',()=>{
  const {game,defense,dev,raider}=battle();
  const build=()=>{defense.place('wood-gate',0,0);defense.silver=7};
  const state=()=>[game.enemies.length,defense.structures.length,defense.silver];
  build();raider('bandit',1500);
  dev('clear');assert.deepEqual(state(),[0,1,7]);
  raider('bandit',1500);
  const data=training.snapshot(game);
  assert.ok(!JSON.stringify(data).includes('fence'));
  dev('restore',{data});assert.deepEqual(state(),[1,0,1500]);
  build();dev('restart');assert.deepEqual(state(),[0,0,1500]);
});

test('the crowd, pile-up and gate scenes, the same every time',()=>{
  const run=id=>{
    const b=battle({map:yard});
    b.dev('scene',{id,seed:3});
    return b;
  };
  const kinds=game=>new Set(game.enemies.map(m=>m.kind));
  for(const [id,n] of [['crowd',500],['pileup',300],['gate',60]]) {
    const a=run(id),b=run(id);
    assert.equal(a.game.enemies.length,n,id);assert.equal(kinds(a.game).size,3);
    assert.equal(a.siege.alive,n);
    assert.ok(a.game.enemies.every(m=>yard.open(m.x,m.y)&&m.behavior==='march'));
    a.advance(100);b.advance(100);
    assert.equal(JSON.stringify([a.game.enemies,a.p,a.game.random()]),JSON.stringify([b.game.enemies,b.p,b.game.random()]),id);
  }
  const crowd=run('crowd').game.enemies.map(m=>m.x);
  assert.ok(Math.min(...crowd)<500&&Math.max(...crowd)>1500);
  const pile=run('pileup'),[gate]=pile.defense.structures;
  assert.equal(gate.x,yard.siege.roads[0].posts.at(-1));
  pile.advance(300);
  assert.ok(gate.hp>0&&pile.game.enemies.every(m=>m.x>gate.x));
  assert.ok(pile.game.enemies.filter(m=>m.sieging).length>200);
  const held=run('gate');
  assert.deepEqual(held.defense.squads.map(s=>s.item).sort(),['squad-archers','squad-archers','squad-infantry','squad-infantry']);
  assert.equal(held.defense.allies.length,40);
  assert.ok(held.p.x<held.defense.structures[0].x);
});

test('500 raiders against a full defense cost a few milliseconds a step',()=>{
  const {game,p,siege,defense,advance}=battle({map:maps.three});
  p.immortal=true;siege.hall.endless=true;
  // Nine posts with a gate and two towers each, 150 soldiers and the general.
  for(let road=0;road<3;road++)for(let post=0;post<3;post++)
    for(const item of ['wood-gate','arrow-tower','arrow-tower']){const o=defense.place(item,road,post);o.hp=o.max=1e9}
  for(let i=0;i<15;i++)defense.place('squad-'+(i%2?'archers':'infantry'),i%3,Math.floor(i/3)%3);
  defense.place('trieu-phong',0,2);
  assert.equal(defense.allies.length,151);
  const kinds=['bandit','bandit','bandit','runner','breaker'];
  // Half of them piled at the outer gates, half still on the way; all too tough to thin out.
  for(let i=0;i<500;i++)siege.send(kinds[i%5],i%3,{along:i%2?EAST-2450-i%20*8:i*3,max:1e6});
  Object.assign(p,{x:2460,y:Y});
  for(const m of game.enemies.slice(0,100))game.hurt(p,m,1);
  advance(40);
  const from=process.hrtime.bigint();
  advance(200);
  const each=Number(process.hrtime.bigint()-from)/1e6/200;
  assert.equal(siege.alive,500);
  assert.ok(each<10,each.toFixed(2)+' ms a step');
  if(process.env.RAIDERS_TIME)console.log(each.toFixed(2)+' ms a step');
});

test('the shield guard takes less from arrows alone: towers and archer soldiers',()=>{
  const {game,p,siege,defense,dev,advance,raider}=battle();
  p.immortal=true;Object.assign(p,{x:200,y:540});
  const m=raider('shield-guard',2000,{max:1e6});
  const took=hit=>{const hp=m.hp;hit();return hp-m.hp};
  defense.place('arrow-tower',0,0);defense.place('squad-archers',0,1);
  const tower=defense.structures[0],archer=defense.allies[0];
  assert.equal(took(()=>siege.smite(m,30,'tower',tower)),12);
  assert.equal(took(()=>siege.smite(m,15,'archer',archer)),6);
  assert.equal(took(()=>siege.smite(m,1,'archer',archer)),1);
  // Blows, spells, fire and bolts pass the shield by.
  assert.equal(took(()=>siege.smite(m,30,'infantry',{unit:'infantry'})),30);
  assert.equal(took(()=>siege.smite(m,30,'crossbow',{unit:'crossbow'})),30);
  assert.equal(took(()=>siege.smite(m,30,'fire')),30);
  // A hero's wound, of whatever kind, comes to `soften` with nobody as its striker.
  assert.equal(siege.soften(m,30),30);
});

test('the archer stops in range, draws, and shoots every 1.6 s; when the mark is gone he marches',()=>{
  const {game,p,siege,defense,advance,until,raider}=battle();
  const {bow}=monsters['archer-raider'];
  p.immortal=false;const hp=p.hp;
  const m=raider('archer-raider',2200,{max:1e6});
  Object.assign(p,{x:1900,y:m.y});
  until(()=>m.aim);
  assert.equal(m.aim,p);assert.ok(dist(m,p)<=bow.range,'in range');
  const x=m.x,loosed=[];
  let flying=0;
  advance(200,i=>{if(siege.bolts.length>flying)loosed.push(i);flying=siege.bolts.length;p.hp=hp;assert.equal(m.charge,0)});
  assert.equal(m.x,x);
  assert.ok(loosed.length>=5&&loosed.slice(1).every((n,i)=>Math.abs(n-loosed[i]-32)<=1),'every 1.6 s: '+loosed);
  // Seven steps of drawing before the arrow is away.
  until(()=>m.nock===bow.draw);
  assert.equal(until(()=>siege.bolts.length>0),7);
  p.hp=hp;until(()=>p.hp<hp);
  p.x=4600;advance(10);
  assert.equal(m.aim,null);assert.ok(m.x<x);
});

test('the archer shoots men and towers of his own road, the nearest first',()=>{
  const {defense,until,advance,raider}=battle({map:maps.three});
  defense.step=()=>{};
  const m=raider('archer-raider',1500,{max:1e6});
  defense.place('squad-infantry',0,0);defense.place('squad-infantry',1,0);
  until(()=>m.aim);
  assert.equal(m.aim.road,1);
  const man=m.aim;until(()=>man.hp<man.max);
  assert.equal(man.max-man.hp,monsters['archer-raider'].atk);
});

test('an intact gate takes the archer\'s arrows, also one raised while they fly',()=>{
  const {p,siege,defense,advance,until,raider}=battle();
  p.immortal=true;
  const gate=defense.place('wood-gate',0,0),m=raider('archer-raider',1400,{max:1e6});
  // A hero behind it is nearer than nothing: the gate is what is shot.
  Object.assign(p,{x:gate.x-20,y:m.y});
  until(()=>gate.hp<gate.max);
  assert.equal(m.aim,gate);assert.equal(gate.max-gate.hp,monsters['archer-raider'].raze);
  assert.ok(m.x-gate.x>100&&m.x-gate.x<=160,'at '+(m.x-gate.x));
  const b=battle();b.p.immortal=false;
  const n=b.raider('archer-raider',1500,{max:1e6});
  Object.assign(b.p,{x:1360,y:n.y});const hp=b.p.hp;
  b.until(()=>b.siege.bolts.length>0);
  const wood=b.defense.place('wood-gate',0,1);
  // The post lies between them.
  Object.assign(wood,{x:1430});
  b.until(()=>b.siege.bolts.length===0);
  assert.equal(b.p.hp,hp);assert.ok(wood.hp<wood.max);
});

test('a stun breaks the archer\'s draw',()=>{
  const {p,siege,advance,until,raider}=battle();
  p.immortal=true;
  const m=raider('archer-raider',2000,{max:1e6});
  Object.assign(p,{x:1880,y:m.y});
  until(()=>m.nock>0);
  m.stun=1;advance(30);
  assert.equal(siege.bolts.length,0);assert.equal(m.nock,0);
});

test('the drummer beats every 2 s: raiders of his road in earshot strike a fifth faster for 2.5 s',()=>{
  const {game,siege,defense,advance,until,of,raider}=battle({map:maps.three});
  const {drum}=monsters.drummer;
  defense.step=()=>{};
  const d=raider('drummer',2000,{max:1e6}),near=raider('bandit',2050,{max:1e6}),out=raider('bandit',2400,{max:1e6});
  const other=siege.send('bandit',0,{along:EAST-2000,shift:0,gait:1,max:1e6});
  advance(39);assert.equal(near.drum,undefined);
  advance(1);
  assert.deepEqual([near.drum,near.drumBy,out.drum,other.drum,d.drum],[drum.time,drum.more,undefined,undefined,undefined]);
  // The wait for the next blow runs out a fifth faster.
  const cd=near.cd,plain=out.cd;advance(1);
  assert.ok(Math.abs((cd-near.cd)-1.2*(plain-out.cd))<1e-9);
  // Heard again it lasts anew and is no stronger.
  advance(39);assert.equal(near.drum,drum.time);assert.equal(near.drumBy,.2);
  advance(10);assert.ok(near.drum<drum.time);
  // The dead beat no more, and what was heard runs out.
  d.hp=0;advance(Math.round(near.drum/.05));assert.equal(near.drum,0);
  advance(60);assert.equal(near.drum,0);assert.equal(out.drum,undefined);
});

test('a drummed raider strikes a fifth more often; the drummer strikes nothing and marches on',()=>{
  const blows=drummed=>{
    const {p,defense,advance,until,of,raider,hall}=battle();
    p.immortal=true;
    const gate=wall(defense),a=raider('bandit',1040,{max:1e6,track:3});
    const d=drummed&&raider('drummer',1070,{max:1e6,track:4});
    until(()=>a.sieging);advance(80);
    const from=of('gate').length;advance(600);
    return {n:of('gate').length-from,d,gate,hall};
  };
  const plain=blows(false),quick=blows(true);
  // 1.4 s between blows becomes 1.17 s, in whole steps of .05 s.
  assert.ok(quick.n/plain.n>1.1&&quick.n/plain.n<1.25,plain.n+' '+quick.n);
  // Every blow is the bandit's: the drummer only stands and beats.
  assert.ok(quick.d.sieging);
  assert.equal(quick.gate.max-quick.gate.hp,(quick.gate.max-quick.gate.hp)/monsters.bandit.raze*12);
  const b=battle(),m=b.raider('drummer',2000,{max:1e6});
  b.p.immortal=true;Object.assign(b.p,{x:1980,y:m.y});
  b.advance(40,()=>assert.equal(m.aggro,null));
  assert.ok(Math.abs(m.x-(2000-2*monsters.drummer.speed))<2,'x '+m.x);
});

test('the new raiders are in the catalog, pay like the rest and keep 500 cheap',()=>{
  const {game,p,siege,defense,dev,advance,raider}=battle({map:maps.three});
  for(const id of ['shield-guard','archer-raider','drummer'])assert.ok(catalog.find(e=>e.id===id&&e.ready&&e.kind===id),id);
  let silver=defense.silver;
  for(const [kind,n] of [['shield-guard',12],['archer-raider',6],['drummer',10]]) {
    game.kill(raider(kind,2000),null);assert.equal(defense.silver,silver+=n,kind);
  }
  // No wave has more raiders than before.
  assert.deepEqual(siege.waveList.map(w=>Object.values(w).reduce((a,b)=>a+b)),[20,35,45,60,61,72,60,67,145,65]);
  p.immortal=true;siege.hall.endless=true;dev('clear');
  for(let road=0;road<3;road++)for(let post=0;post<3;post++)
    for(const item of ['wood-gate','arrow-tower','squad-archers']){const o=defense.place(item,road,post);if(o.hp)o.hp=o.max=1e9}
  const kinds=['shield-guard','archer-raider','drummer','bandit','bandit'];
  for(let i=0;i<500;i++)siege.send(kinds[i%5],i%3,{along:i%2?EAST-2450-i%20*8:i*3,max:1e6});
  advance(40);
  const from=process.hrtime.bigint();
  advance(200);
  const each=Number(process.hrtime.bigint()-from)/1e6/200;
  assert.equal(siege.alive,500);
  assert.ok(each<10,each.toFixed(2)+' ms a step');
  if(process.env.RAIDERS_TIME)console.log('new raiders '+each.toFixed(2)+' ms a step');
});
