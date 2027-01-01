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

const {Game,maps,arsenal,catalog,newHero,dist,dt}=VK;
const FAMILIES=['infantry','shields','spears','archers','crossbows','cavalry','healers'];
// The middle road's first post, on the Ba Cửa map.
const X=1000,Y=750;

// `frozen` holds the raiders where they are put and leaves the men free.
function field({frozen=true}={}) {
  const game=new Game(5,maps.gates,{roads:3}),p=game.add('solo',newHero()),{siege}=game,d=siege.defense,seen=[];
  d.silver=1e6;game.frozen=frozen;
  const collect=()=>{seen.push(...game.events);game.events.length=0};
  const build=(item,post=0,road=0)=>{const ok=siege.command(p,{what:'build',item,road,post});collect();return ok};
  const advance=(seconds,each)=>{for(let i=Math.round(seconds/dt);i>0;i--){game.step();collect();each?.()}};
  const foe=(x,y,extra={})=>game.spawn('bandit',{x,y},{max:1e6,...extra});
  const events=type=>{collect();return seen.filter(e=>e.type===type)};
  return {game,p,d,build,advance,foe,events};
}
const lost=m=>m.max-m.hp;
const men=(d,item)=>d.allies.filter(a=>a.item===item);

test('seven families in three tiers, at their prices, and one man of each for training',()=>{
  const prices={infantry:[100,300,800],shields:[150,450,1200],spears:[200,600,1600],archers:[250,750,2000],
    crossbows:[300,900,2400],cavalry:[400,1200,3200],healers:[350,1050,2800]};
  for(const id of FAMILIES) {
    const family='squad-'+id,three=[family,family+'-2',family+'-3'].map(k=>arsenal[k]);
    assert.deepEqual(three.map(o=>o.price),prices[id],id);
    assert.deepEqual(three.map(o=>[o.cls,o.family,o.tier]),[1,2,3].map(t=>['squad',family,t]),id);
    assert.equal(new Set(three.map(o=>o.name[0])).size,3);
    assert.ok(three[2].hp>three[1].hp&&three[1].hp>three[0].hp);
    const one=arsenal['soldier-'+id];
    assert.deepEqual([one.men,one.hidden,one.hp,one.unit],[1,true,three[0].hp,three[0].unit]);
  }
  const of=(id,keys)=>keys.map(k=>arsenal[id][k]);
  assert.deepEqual(of('squad-infantry',['price','men','hp','atk']),[100,10,120,14]);
  assert.deepEqual(of('squad-infantry-2',['hp','atk','range']),[300,38,26]);
  assert.deepEqual(of('squad-archers-3',['hp','atk','range']),[600,100,200]);
  assert.deepEqual(arsenal['squad-infantry-3'].name,['Bộ Binh · Kim Giáp','Infantry · gold']);
  assert.equal(arsenal['squad-healers-2'].mend,45);assert.equal(arsenal['squad-cavalry-3'].charge.harm,402);
  // Every one can be bought.
  for(const id of FAMILIES)for(const end of ['','-2','-3']){const b=field();assert.ok(b.build('squad-'+id+end),id+end)}
});

test('the training panel spawns every squad and single soldier for nothing',()=>{
  const list=catalog.filter(e=>e.tab==='squads'||e.tab==='troops');
  assert.equal(list.length,28);
  for(const e of list) {
    const b=field(),{game,p,d}=b;
    game.cheats=true;d.silver=0;
    assert.ok(e.ready,e.id);
    game.command(p.id,{type:'dev',what:'spawn',entry:e.id,x:X,y:Y});
    assert.equal(d.allies.length,arsenal[e.defense].men,e.id);assert.equal(d.silver,0);
    b.advance(.2);
  }
});

test('shields stand in front of the others and turn away part of each blow, healers at the back',()=>{
  const b=field(),{d,build}=b;
  for(const id of ['infantry','shields','archers','healers'])build('squad-'+id);
  const [infantry,shields,archers,healers]=['infantry','shields','archers','healers'].map(id=>d.squads.find(s=>s.item==='squad-'+id).x);
  assert.ok(shields>infantry&&infantry>archers&&archers>healers);
  const [man]=men(d,'squad-shields');
  d.wound(man,100);
  assert.equal(man.hp,300-65);
});

test('a spear goes through up to three in a line',()=>{
  const b=field(),{d,build,foe,advance}=b;
  build('soldier-spears');
  const [a]=d.allies,line=[0,1,2,3].map(i=>foe(a.x+30+i*6,a.y)),aside=foe(a.x+30,a.y+60);
  advance(dt);
  assert.deepEqual(line.map(lost),[16,16,16,0]);assert.equal(lost(aside),0);
});

test('a crossbow bolt goes through up to three in a line',()=>{
  const b=field(),{d,build,foe,advance}=b;
  build('soldier-crossbows');
  const [a]=d.allies,line=[0,1,2,3].map(i=>foe(a.x+120+i*20,a.y));
  advance(dt);
  assert.equal(d.shots.length,1);
  advance(.5);
  assert.deepEqual(line.map(lost),[40,40,40,0]);
});

test('cavalry charge far, throw a raider back, ride home and wait for the next charge',()=>{
  const b=field(),{d,build,foe,advance}=b;
  build('squad-cavalry');
  const s=d.squads[0],m=foe(s.x+180,Y),from=m.x;
  let far=0;
  const track=()=>{for(const a of d.allies)far=Math.max(far,a.x-a.post_x)};
  advance(2,track);
  assert.ok(far>90);assert.equal(m.x,from+40);assert.equal(lost(m),5*60);
  advance(3,track);
  assert.ok(d.allies.every(a=>dist(a,{x:a.post_x,y:a.post_y})<=5));
  // Back in reach: nothing until the riders are rested.
  m.x=from;
  advance(2);
  assert.equal(lost(m),300);
  advance(4);
  assert.equal(lost(m),600);
});

test('cavalry never charge past a standing gate',()=>{
  const b=field(),{d,build,foe,advance}=b;
  build('wood-gate');build('squad-cavalry');
  const m=foe(X+90,Y);
  advance(3,()=>assert.ok(d.allies.every(a=>a.x<X)));
  assert.equal(lost(m),0);
});

test('healers mend the most hurt first, each at his own pace, and strike nobody',()=>{
  const b=field(),{d,build,advance,events}=b;
  build('squad-infantry');build('soldier-healers');
  const healer=men(d,'soldier-healers')[0],[first,second]=men(d,'squad-infantry').slice(5);
  first.hp=20;second.hp=60;
  // Without the rest between waves, which would mend them too.
  d.rest=()=>{};
  advance(dt);
  assert.equal(first.hp,38);assert.equal(second.hp,60);
  // 38 and then 56 of 120 are still worse than 60.
  advance(3);
  assert.equal(first.hp,74);assert.equal(second.hp,60);
  advance(1.5);
  assert.equal(second.hp,78);
  assert.equal(events('mend').length,4);
  assert.equal(healer.moving,false);
});
