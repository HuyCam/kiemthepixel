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
require('../src/siege/bosses/demon-emperor.js');
require('../src/siege/defense.js');
require('../src/siege/squads.js');
require('../src/siege/siege.js');
require('../src/siege/catalog.js');
require('../src/siege/training.js');

const {Game,maps,monsters,training,catalog,dist,stats}=VK;
// The black dragon is another file's work: a small fake stands in where one is needed.
delete monsters['black-dragon'];
const DRAGON={name:['Hắc Long Vương','Black Dragon King'],hp:14000,atk:50,speed:40,xp:0,coins:0,level:1,body:14,sight:100,stand:40,blow:50,
  respawn:12,boss:true,large:true,immune:true,crowd:false,behavior:'march',silver:300,exp:500};
const def=monsters['demon-emperor'];
const Y=750,EAST=4650;
function battle(map=maps.gates) {
  const game=new Game(5,map,{roads:3}),p=game.add('solo',training.hero()),{siege}=game,seen=[];
  const road=map===maps.gates?0:1;
  const dev=(what,more={})=>{game.cheats=true;game.command(p,{type:'dev',what,...more});game.cheats=false};
  const drain=()=>{seen.push(...game.events);game.events.length=0};
  const advance=seconds=>{for(let i=Math.round(seconds*20);i>0;i--){game.step();drain()}};
  const of=type=>{drain();return seen.filter(e=>e.type===type)};
  const raider=(kind,x,more={})=>siege.send(kind,road,{along:EAST-x,shift:0,gait:1,...more});
  Object.assign(p,{x:map===maps.gates?200:4600,y:map===maps.gates?540:250});
  dev('silver',{entry:'silver',n:1e6});
  return {game,p,siege,defense:siege.defense,dev,advance,of,raider};
}
// The emperor far up the middle road, in a fight by a wound of 1; `share` of his health is left.
function emperor(b,x=3000,share=1) {
  const m=b.raider('demon-emperor',x);
  m.hp=Math.round(m.hp*share)-(share===1?1:0);
  return m;
}
// Those he called are put out of the way: they would strike our men and shield him.
function alone(b,m){for(const f of b.game.enemies)if(f!==m)f.hp=0;b.advance(.05)}
const count=(b,kind)=>b.game.enemies.filter(m=>m.kind===kind&&m.hp>0).length;
// A man of ours who neither moves on nor dies.
function soldier(b,x,y=Y,hp=1e5) {
  const road=b.siege.roads.length===1?0:1;
  const a={id:9000+b.defense.allies.length,cls:'squad',item:'squad-infantry',unit:'infantry',squad:-1,road,x,y,hp,max:hp,body:0,
    home:{x,y},cd:1e9,hit:0,attack:0,face:1,stun:1e9};
  if(!b.defense.squads.length)b.defense.squads.push({id:-1,item:'squad-infantry',cls:'squad',road,post:0,left:99,men:99,x,y});
  b.defense.allies.push(a);
  return a;
}
const gate=(b,road,x)=>{const o={id:8000+road,cls:'gate',item:'wood-gate',road,post:0,x,y:b.siege.roads[road].y,half:80,hp:1e6,max:1e6,hit:0,cd:0};b.defense.structures.push(o);return o};
const tower=(b,road,x)=>{const o={id:8100+road,cls:'tower',item:'arrow-tower',road,post:0,x,y:b.siege.roads[road].y-80,half:0,side:-1,body:12,hp:5000,max:5000,hit:0,cd:1e9};b.defense.structures.push(o);return o};

test('he is ready in the catalog with the numbers of the contract',()=>{
  assert.deepEqual([def.hp,def.atk,def.speed,def.raze,def.silver,def.exp,def.boss,def.immune,def.phases],[20000,55,32,150,300,500,true,true,[.7,.3]]);
  assert.equal(catalog.find(e=>e.id==='demon-emperor').ready,true);
});

test('nothing runs before his first fight; then two generals and ten bandits come, once, after a warning',()=>{
  const b=battle(),m=b.raider('demon-emperor',3000);
  b.advance(3);
  assert.deepEqual([m.phase,m.wind,count(b,'bandit')],[undefined,undefined,0]);
  m.hp--;b.advance(.1);
  assert.equal(m.wind.move,'summon');
  b.advance(.8);assert.equal(count(b,'war-general'),0);
  b.advance(.3);
  assert.deepEqual([count(b,'war-general'),count(b,'bandit')],[2,10]);
  b.advance(12);
  assert.deepEqual([count(b,'war-general'),count(b,'bandit')],[2,10]);
});

test('the palm wave is warned a second, strikes its cone and not behind him',()=>{
  const b=battle(),m=emperor(b);
  b.advance(1.2);alone(b,m);
  const front=soldier(b,m.x-80),back=soldier(b,m.x+100),far=soldier(b,m.x-200);
  Object.assign(b.p,{x:m.x-90,y:Y+10,immortal:false,hp:1e6});
  m.clock.palm=0;b.advance(.05);
  assert.equal(m.wind.move,'palm');
  const {x}=m;
  b.advance(.85);
  assert.deepEqual([front.hp,m.x],[1e5,x]);
  b.advance(.25);
  assert.deepEqual([front.hp,back.hp,far.hp],[1e5-80,1e5,1e5]);
  assert.equal(b.of('ma-palm').length,1);
  assert.ok(b.of('damage').some(e=>e.player&&e.amount===Math.max(2,50-stats(b.p).def)));
});

test('a change takes 1.5 s in which he takes half; phases are told once and never go back',()=>{
  const b=battle(),m=emperor(b);
  b.advance(2);
  m.hp=13000;b.advance(.05);
  assert.deepEqual([m.phase,b.of('phase').map(e=>[e.id,e.kind,e.n])],[2,[[m.id,'demon-emperor',2]]]);
  alone(b,m);
  const {hp,x}=m;
  b.siege.smite(m,100);assert.equal(hp-m.hp,50);
  b.advance(1.3);assert.equal(m.x,x);
  b.advance(.3);
  b.siege.smite(m,100);assert.equal(hp-m.hp,150);
  m.hp=20000;b.advance(2);
  assert.equal(m.phase,2);
  // Far down in one blow: the second phase has its full change before the third.
  const c=battle(),n=emperor(c,3000,.1);
  c.advance(.1);assert.equal(n.phase,2);
  c.advance(1.3);assert.equal(n.phase,2);
  c.advance(4);
  assert.deepEqual([n.phase,c.of('phase').map(e=>e.n),count(c,'war-general')],[3,[2,3],0]);
});

test('spectral weapons strike four warned spots of each road where ours stand, towers half',()=>{
  const run=()=>{
    const b=battle(maps.three),m=emperor(b,3000,.6);
    b.advance(2);
    const man=soldier(b,1500),t=tower(b,0,1700);
    m.clock.weapons=0;m.clock.portals=99;b.advance(.05);
    return {b,m,man,t};
  };
  const {b,m,man,t}=run();
  assert.equal(m.wind.move,'weapons');
  assert.equal(m.wind.spots.length,8,'four on each of the two roads');
  assert.deepEqual(run().m.wind.spots,m.wind.spots,'the same game gives the same spots');
  // One spot on each, so that the numbers are certain.
  m.wind.spots=[{x:man.x,y:man.y},{x:man.x,y:man.y},{x:t.x,y:t.y}];
  b.advance(1.1);assert.deepEqual([man.hp,t.hp],[1e5,5000]);
  b.advance(.2);
  assert.deepEqual([man.hp,t.hp],[1e5-90,5000-75]);
  assert.equal(b.of('ma-blade').length,3);
});

test('portals open behind standing gates, two at once, let out four bandits each with the right fence',()=>{
  const b=battle(maps.three),m=emperor(b,3000,.6);
  b.advance(2);
  const near=gate(b,0,1700),next=gate(b,0,1000),other=gate(b,1,2400);
  m.clock.portals=0;m.clock.weapons=99;b.advance(.05);
  assert.equal(m.wind.move,'portals');
  assert.deepEqual(m.wind.spots.map(s=>s.road).sort(),[0,1]);
  const before=new Set(b.game.enemies);
  b.advance(1);
  assert.equal(m.portals.length,2);
  b.advance(5.9);
  const out=b.game.enemies.filter(f=>!before.has(f));
  assert.equal(out.length,8);
  for(const f of out) {
    const g=f.road===1?other:f.x<next.x+20?next:near;
    assert.ok(f.x<g.x,'behind the gate');
    assert.equal(f.fence?.id??null,f.road===1||g===next?null:next.id);
  }
  b.advance(.3);assert.equal(m.portals,null);
});

test('portals close when he falls, and a restart leaves nothing of him',()=>{
  const b=battle(maps.three),m=emperor(b,3000,.6);
  b.advance(2);
  gate(b,1,2400);
  m.clock.portals=0;m.clock.weapons=99;b.advance(1.2);
  assert.ok(m.portals);
  b.game.kill(m,null);
  const n=count(b,'bandit');
  b.advance(5);
  assert.equal(count(b,'bandit'),n);
  b.siege.restart();b.advance(.1);
  assert.equal(b.game.enemies.length,0);
});

test('the last phase calls the dragon once with a third of its health, or skips it',()=>{
  const skip=battle(),a=emperor(skip,3000,.2);
  skip.advance(6);
  assert.deepEqual([a.phase,a.clock.dragon,count(skip,'black-dragon')],[3,undefined,0]);
  monsters['black-dragon']=DRAGON;
  try {
    const b=battle();
    emperor(b,3000,.2);
    b.advance(12);
    const [d,...more]=b.game.enemies.filter(f=>f.kind==='black-dragon');
    assert.deepEqual([d.max,d.hp,more.length,b.siege.boss.kind],[4667,4667,0,'demon-emperor']);
  } finally{delete monsters['black-dragon']}
});

// Brought to the last phase with the end of the world about to start.
function doomed(b) {
  const m=emperor(b,3000,.2);
  b.advance(3.2);
  assert.equal(m.phase,3);
  m.clock.doom=0;b.advance(.05);
  assert.deepEqual([m.casting.time,m.casting.guard,m.casting.name[0]],[8,1500,'Thiên Địa Diệt Tuyệt']);
  return m;
}
test('Thiên Địa Diệt Tuyệt takes 60% of the full health of the Hall, unless wounds break it',()=>{
  const b=battle(),m=doomed(b),{hall}=b.siege;
  b.advance(7.9);assert.equal(hall.hp,hall.max);
  b.advance(.2);
  assert.equal(hall.hp,hall.max-Math.round(hall.max*.6));
  assert.equal(m.clock.doom>21,true);
  // The second one brings a Hall of 40% down.
  m.clock.doom=0;b.advance(8.2);
  assert.deepEqual([hall.hp,b.siege.phase],[0,'lost']);

  const c=battle(),n=doomed(c);
  c.siege.smite(n,1500);
  assert.deepEqual([n.casting,c.of('broken').length],[null,1]);
  c.advance(10);assert.equal(c.siege.hall.hp,c.siege.hall.max);

  const d=battle();
  d.siege.hall.endless=true;d.siege.hall.hp=10;
  doomed(d);d.advance(8.2);
  assert.deepEqual([d.siege.hall.hp,d.siege.phase==='lost'],[d.siege.hall.max,false]);
});

test('several of him run each their own, with no hero and nobody of ours about',()=>{
  const b=battle();
  b.p.down=1e6;
  const both=[emperor(b,3000),emperor(b,3200,.5)];
  b.advance(20);
  assert.deepEqual(both.map(m=>m.phase),[1,2]);
  for(const m of both){assert.ok(!m.wind);assert.ok(dist(m,{x:3000,y:Y})<800)}
});

test('the training panel spawns him as a marching raider, and clearing the field leaves nothing',()=>{
  const b=battle();
  b.dev('spawn',{entry:'demon-emperor',x:3000,y:Y,behavior:'march'});
  const m=b.game.enemies.find(f=>f.kind==='demon-emperor');
  assert.deepEqual([m.behavior,m.road],['march',0]);
  m.hp--;b.advance(2);
  assert.ok(b.game.enemies.length>1);
  b.siege.restart();b.advance(1);
  assert.deepEqual([b.game.enemies.length,b.siege.boss],[0,null]);
});
