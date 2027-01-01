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

const {Game,maps,monsters,arsenal,newHero,dist,dt}=VK;
const {three:gates,training:yard}=maps;

// A field that keeps every event. `frozen` holds the raiders where they are put and leaves the men free.
function field({map=maps.three,seed=5,roads=3,silver=100000,frozen=true}={}) {
  const game=new Game(seed,map,{roads}),p=game.add('solo',newHero()),{siege}=game,d=siege.defense,seen=[];
  d.silver=silver;game.frozen=frozen;
  const collect=()=>{seen.push(...game.events);game.events.length=0};
  // What `game.command` hands to the siege, with its answer.
  const order=(what,more={})=>{const done=siege.command(p,{what,...more});collect();return done};
  const build=(item,post=0,road=1)=>order('build',{item,road,post});
  const advance=(seconds,each)=>{for(let i=Math.round(seconds/dt);i>0;i--){each?.();game.step();collect()}};
  // A raider at exactly this place. It is too tough to die unless told otherwise.
  const foe=(x,y,{kind='bandit',...extra}={})=>game.spawn(kind,{x,y},{max:1e6,...extra});
  const events=type=>{collect();return seen.filter(e=>e.type===type)};
  return {game,p,siege,d,order,build,advance,foe,events};
}
// The middle road's first post, on the Ba Cửa map.
const X=1000,Y=750;
const lost=m=>m.max-m.hp;
const why=(d,...a)=>d.why(...a)?.[1]??null;

test('everything is paid in silver, and refusals say why',()=>{
  const b=field({silver:1500}),{d,siege,build,events}=b;
  assert.ok(build('wood-gate'));assert.ok(build('squad-archers'));assert.ok(build('arrow-tower'));
  assert.equal(d.silver,1500-100-250-400);
  assert.deepEqual(events('built').map(e=>[e.item,e.road,e.post,e.x,e.y]),
    [['wood-gate',1,0,X,Y],['squad-archers',1,0,X,Y],['arrow-tower',1,0,X,Y]]);
  assert.equal(build('trieu-phong'),false);assert.equal(why(d,'trieu-phong',1,0),'Not enough silver');
  assert.equal(d.silver,750);assert.equal(events('refused').length,1);
  // A free placement asks everything but the price.
  assert.equal(d.why('trieu-phong',1,0,true),null);
  d.silver=1e6;
  assert.equal(why(d,'wood-gate',1,0),'A gate stands here already');
  assert.ok(build('arrow-tower'));assert.equal(why(d,'arrow-tower',1,0),'No room left at this post');
  assert.deepEqual(d.at(1,0).towers.map(t=>[t.x,t.y,t.side]),[[X-40,Y-80,-1],[X-40,Y+80,1]]);
  for(let i=0;i<3;i++)assert.ok(build('squad-infantry'));
  assert.equal(why(d,'squad-infantry',1,0),'No room left at this post');
  assert.deepEqual(d.at(1,0).squads.map(s=>s.spot),[0,1,2,3]);
  assert.ok(build('trieu-phong'));assert.equal(why(d,'trieu-phong',1,0),'No room left at this post');
  assert.equal(why(d,'trieu-phong',1,1),'Trieu Phong is already in the field');
  // No more than 150 soldiers; the general is not one of them.
  for(let i=0;i<4;i++){assert.ok(build('squad-archers',1));assert.ok(build('squad-archers',2))}
  for(let i=0;i<3;i++)assert.ok(build('squad-infantry',0,0));
  assert.equal(d.allies.filter(a=>a.cls==='squad').length,150);
  assert.equal(why(d,'squad-infantry',0,0),'At most 150 soldiers in the field');
  for(const [item,road,post] of [['toString',1,0],['wood-gate',9,0],['wood-gate',1,7],['wood-gate',1,'length'],['wood-gate','1',0],[undefined]])
    assert.equal(why(d,item,road,post),'Invalid command');
  assert.equal(b.order('repair',{road:9,post:0}),false);assert.equal(b.order('sell'),false);
  const one=field({roads:1});
  assert.equal(why(one.d,'wood-gate',0,0),'This road is closed');
  for(const phase of ['won','lost']) {
    siege.phase=phase;
    assert.equal(why(d,'wood-gate',2,0),'The battle is over');assert.equal(build('wood-gate',0,2),false);
  }
});

test('every place a man or a tower takes is open ground, behind the gate line',()=>{
  for(const map of [maps.gates,gates,yard]) {
    const {d,siege}=field({map});
    siege.roads.forEach((r,road)=>r.posts.forEach((x,post)=>{
      d.reset();d.silver=1e6;
      for(const item of ['arrow-tower','arrow-tower','squad-infantry','squad-archers','squad-infantry','squad-archers','trieu-phong'])d.place(item,road,post);
      for(const o of [...d.allies,...d.structures]) {
        assert.ok(map.open(o.x,o.y),map.id+' '+o.x+','+o.y);
        assert.ok(o.x<x&&Math.abs(o.y-r.y)<=(r.half??160));
      }
    }));
  }
});

test('a hurt gate is repaired for part of its price, a fallen one rebuilt for all of it',()=>{
  const {d,build,order,foe,events,game}=field({silver:1000});
  build('wood-gate');
  const gate=d.at(1,0).gate;
  assert.equal(order('repair',{road:1,post:0}),false);
  d.batter(gate,{y:Y},1000);
  assert.equal(d.repairCost(gate),25);assert.ok(order('repair',{road:1,post:0}));
  assert.deepEqual([gate.hp,d.silver,events('repaired').length],[2000,875,1]);
  d.batter(gate,{y:Y},5000);
  assert.equal(gate.hp,0);assert.equal(d.at(1,0).gate,gate);assert.equal(order('repair',{road:1,post:0}),false);
  const m=foe(X+29,Y+100);
  assert.equal(why(d,'wood-gate',1,0),'Raiders stand where the gate goes');
  assert.equal(build('wood-gate'),false);
  m.x=X-31;
  assert.ok(build('wood-gate'));assert.equal(d.silver,775);
  assert.equal(d.structures.filter(o=>o.cls==='gate').length,1);assert.equal(d.at(1,0).gate.hp,2000);
  assert.ok(game.enemies.includes(m));
});

test('a gate takes blows, warns once at 30% and falls once',()=>{
  const {d,build,order,foe,events}=field();
  build('wood-gate');build('wood-gate',1);
  const gate=d.at(1,0).gate,far=d.at(1,1).gate,m={y:Y+300,road:1,x:X+12};
  for(let i=0;i<3;i++)foe(X+12+i*9,Y);
  foe(X+600,Y);foe(X+12,250);
  assert.equal(d.gateBefore({road:1,x:2000}),far);assert.equal(d.gateBefore({road:1,x:X+12}),gate);
  assert.equal(d.gateBefore({road:1,x:X-1}),null);assert.equal(d.gateBefore({road:0,x:2000}),null);
  d.batter(gate,m,1000);
  assert.deepEqual(events('gate')[0],{type:'gate',id:gate.id,road:1,post:0,x:X,y:Y+80,amount:1000,hp:1000,to:null});
  assert.equal(events('gatelow').length,0);
  d.batter(gate,m,400);d.batter(gate,m,100);
  assert.deepEqual(events('gatelow'),[{type:'gatelow',road:1,post:0,hp:600,max:2000,near:3,to:null}]);
  // Repaired, it can warn again.
  order('repair',{road:1,post:0});d.batter(gate,m,1500);assert.equal(events('gatelow').length,2);
  d.batter(gate,m,600);d.batter(gate,m,600);
  assert.equal(events('gatefall').length,1);assert.equal(d.gateBefore({road:1,x:X+12}),null);
});

test('a raider turns on the nearest man or tower in sight, never across a standing gate',()=>{
  const {d,build}=field();
  build('squad-infantry');build('wood-gate');
  const gate=d.at(1,0).gate,man=d.allies[0];
  const at=(x,y,more={})=>({kind:'bandit',road:1,x,y,...more});
  assert.equal(d.prey(at(man.x+10,man.y),66),man);
  assert.equal(d.prey(at(man.x+10,man.y,{road:0}),66),null);
  assert.equal(d.prey(at(X+12,man.y),66),null);
  // A tower is measured to its edge. This one stands on the far side of the road from that man.
  build('arrow-tower');build('arrow-tower');
  const tower=d.at(1,0).towers[1];
  assert.equal(tower.body,12);
  assert.equal(d.prey(at(tower.x-50,tower.y),40),tower);
  assert.equal(d.prey(at(tower.x-55,tower.y),40),null);
  gate.hp=0;
  assert.ok(d.prey(at(X+12,man.y),66));
});

test('a blow wounds all within its reach; the dead are gone for good',()=>{
  const {d,build,events,advance}=field();
  build('squad-infantry');
  const squad=d.squads[0],man=d.allies[0];
  const m={kind:'bandit',road:1,x:man.x,y:man.y,growth:1.5},near=d.allies.filter(a=>dist(a,m)<=32);
  assert.ok(near.length>1&&near.length<10);
  d.struck(m,32,24);
  assert.ok(near.every(a=>a.hp===96&&a.hit>0));
  assert.ok(d.allies.every(a=>near.includes(a)||a.hp===120));
  d.struck({...m,road:0},32,24);assert.equal(man.hp,96);
  // Towers take what the raider does to anything built.
  build('arrow-tower');
  const tower=d.at(1,0).towers[0];
  d.struck({kind:'breaker',road:1,x:tower.x+30,y:tower.y,growth:1.5},34,36);
  assert.equal(tower.hp,1200-90);
  for(let i=0;i<20;i++)d.struck({kind:'breaker',road:1,x:tower.x,y:tower.y},34,24);
  assert.equal(d.at(1,0).towers.length,0);assert.equal(events('towerfall').length,1);
  d.struck(m,32,200);
  assert.equal(d.allies.length,10-near.length);assert.equal(squad.left,10-near.length);
  assert.equal(events('allyfall').length,near.length);
  advance(20);
  assert.equal(d.allies.length,10-near.length);
  d.struck(m,500,200);
  assert.deepEqual([d.allies.length,d.squads.length],[0,0]);
  assert.deepEqual(events('squadfall'),[{type:'squadfall',item:'squad-infantry',road:1,post:0,to:null}]);
});

test('a gate between shields the men from blows',()=>{
  const {d,build}=field();
  build('squad-infantry');build('wood-gate');
  const man=d.allies[0];man.x=X-8;man.y=Y;
  const m={kind:'bandit',road:1,x:X+12,y:Y};
  d.struck(m,32,24);assert.equal(man.hp,120);
  d.at(1,0).gate.hp=0;
  d.struck(m,32,24);assert.equal(man.hp,96);
});

test('the general falls and is back at his post after 30 seconds',()=>{
  const {d,build,events,advance}=field();
  build('trieu-phong');
  const g=d.allies[0];g.x+=50;
  d.struck({kind:'bandit',road:1,x:g.x,y:g.y},32,2000);
  assert.equal(events('general-down').length,1);
  assert.deepEqual([g.hp,g.down,d.allies.length,d.squads.length],[0,30,1,1]);
  assert.equal(d.prey({kind:'bandit',road:1,x:g.x,y:g.y},66),null);
  assert.equal(why(d,'trieu-phong',1,1),'Trieu Phong is already in the field');
  advance(29.9);assert.equal(g.hp,0);
  advance(.2);
  assert.deepEqual([g.hp,g.down,g.x,g.y],[1500,0,g.post_x,g.post_y]);
  assert.equal(events('general-up').length,1);
});

test('between waves the living mend a tenth a second',()=>{
  const {d,siege,build,advance,foe}=field();
  build('squad-infantry');
  const man=d.allies[0];man.hp=20;
  const m=foe(3000,Y);
  advance(1);assert.equal(man.hp,20);
  m.hp=0;m.once=true;
  siege.phase='fight';siege.left=1;advance(1);assert.equal(man.hp,20);
  siege.phase='ready';siege.left=0;advance(1);
  assert.ok(Math.abs(man.hp-32)<.001);
  advance(20);assert.equal(man.hp,120);
});

test('silver for every raider felled, and for every wave finished',()=>{
  const {d,siege,foe,events,game}=field({silver:0});
  for(const [kind,pays] of [['bandit',5],['runner',8],['breaker',30]]) {
    const before=d.silver,m=foe(2000,Y,{kind,max:1});
    siege.smite(m,10,'archer');
    assert.equal(d.silver-before,pays);assert.equal(m.hp,0);
  }
  assert.deepEqual(events('silver').map(e=>[e.n,e.x,e.y]),[[5,2000,Y],[8,2000,Y],[30,2000,Y]]);
  d.cleared(3);assert.equal(d.silver,43+175);
  siege.smite(foe(2000,Y,{kind:'fox',max:1}),10,'tower');
  assert.equal(d.silver,218);assert.equal(events('silver').length,3);
  game.step();
});

test('infantry go out against raiders near their station, and come back',()=>{
  const {d,build,foe,advance}=field();
  build('squad-infantry');
  const s=d.squads[0],far=foe(s.x+125,s.y);
  advance(1);assert.ok(d.allies.every(a=>!a.moving&&a.x===a.post_x&&a.y===a.post_y));
  far.x=s.x+100;
  advance(3);
  assert.ok(d.allies.some(a=>a.x!==a.post_x));assert.ok(lost(far)>0);
  assert.ok(d.allies.every(a=>dist(a,far)<=27));
  far.hp=0;far.once=true;
  advance(3);assert.ok(d.allies.every(a=>dist(a,{x:a.post_x,y:a.post_y})<1&&!a.moving&&a.face===1));
});

test('no more than three set on one raider while others are free',()=>{
  const {d,build,foe,advance}=field();
  build('squad-infantry');
  const s=d.squads[0],raiders=[0,1,2,3].map(i=>foe(s.x+70,s.y-45+i*30));
  const on=()=>raiders.map(m=>d.allies.filter(a=>a.foe===m.id).length);
  advance(.05);
  assert.equal(on().reduce((a,b)=>a+b),10);assert.ok(on().every(n=>n>=1&&n<=3),on().join());
  advance(3);assert.ok(on().every(n=>n<=3),on().join());
  // With one left everybody helps.
  for(const m of raiders.slice(1)){m.hp=0;m.once=true}
  advance(.1);assert.equal(on()[0],10);
});

test('infantry never pass a standing gate, but strike through it to all four ranks',()=>{
  for(let rank=0;rank<4;rank++) {
    const {d,build,foe,advance}=field();
    build('squad-infantry');build('wood-gate');
    const m=foe(X+12+rank*9,Y-80);
    advance(4,()=>assert.ok(d.allies.every(a=>a.x<X)));
    assert.ok(lost(m)>0,'rank '+rank);
  }
  const {d,build,foe,advance}=field();
  build('squad-infantry');build('wood-gate');
  const m=foe(X+60,Y-80);
  advance(3);assert.equal(lost(m),0);assert.ok(d.allies.every(a=>a.x===a.post_x));
});

test('archers stay where they are and spread their volleys, also over the gate',()=>{
  const {d,build,foe,advance,events}=field();
  build('squad-archers');build('wood-gate');
  const s=d.squads[0],raiders=[0,1,2,3,4].map(i=>foe(X+12,s.y-40+i*20));
  advance(dt);
  assert.equal(d.shots.length,10);
  assert.deepEqual(raiders.map(m=>d.shots.filter(o=>o.foe===m.id).length),[2,2,2,2,2]);
  const shot=d.shots[0];
  assert.equal(shot.unit,'archer');assert.equal(shot.t,0);assert.ok(shot.life>0&&shot.tx===X+12);
  assert.ok(d.allies.every(a=>a.attack>0));assert.ok(raiders.every(m=>lost(m)===0));
  advance(.6);
  assert.equal(d.shots.length,0);assert.ok(raiders.every(m=>lost(m)===30));
  assert.equal(events('damage').length,10);assert.ok(events('damage').every(e=>e.ally));
  advance(1.6);assert.ok(raiders.every(m=>lost(m)===60));
  assert.ok(d.allies.every(a=>a.x===a.post_x&&a.y===a.post_y));
  // An arrow for a raider who has fallen wounds nobody.
  advance(1.6,()=>{if(d.shots.length)for(const m of raiders){m.hp=0;m.once=true}});
  assert.equal(d.shots.length,0);
});

test('a tower looses one arrow a second at the nearest raider in range',()=>{
  const {d,build,foe,advance}=field();
  build('arrow-tower');build('wood-gate');
  const t=d.at(1,0).towers[0],out=foe(t.x+205,t.y);
  advance(2);assert.equal(lost(out),0);
  const near=foe(t.x+60,t.y),beyond=foe(t.x+150,t.y);
  advance(3);assert.equal(lost(near),90);assert.equal(lost(beyond),0);
  near.hp=0;near.once=true;
  advance(2);assert.equal(lost(beyond),60);assert.ok(beyond.x>X);
});

test('the general pierces up to four in a line',()=>{
  const {d,build,foe,advance}=field();
  build('trieu-phong');
  const g=d.allies[0],line=[20,30,40,50,58].map(x=>foe(g.x+x,g.y)),aside=foe(g.x+30,g.y+45);
  // The sweep is not ready.
  g.sweep=100;
  advance(dt);
  assert.deepEqual(line.map(lost),[45,45,45,45,0]);assert.equal(lost(aside),0);
  advance(1.2);assert.deepEqual(line.map(lost),[90,90,90,90,0]);
});

test('soldiers near the general strike harder',()=>{
  const {d,build,foe,advance}=field();
  build('squad-archers');build('trieu-phong');
  const s=d.squads[0],g=d.allies.at(-1);
  g.sweep=100;g.cd=100; // Isolate the archers from the general’s own attack.
  const m=foe(s.x+130,s.y);
  advance(1);assert.equal(lost(m),10*17);
  d.squads[1].x=g.post_x=g.x=s.x-200;
  advance(1.6);assert.equal(lost(m),10*17+10*15);
});

test('a hero\'s call makes soldiers strike harder for as long as it lasts',()=>{
  const {d}=field(),a={x:X,y:Y,rally:1,rallyBy:.15};
  assert.ok(Math.abs(d.banner(a)-1.15)<1e-9);
  assert.equal(d.banner({...a,rally:0}),1);
});

test('crowded by three he sweeps, at most every 18 seconds',()=>{
  const {d,build,foe,advance,events}=field();
  build('trieu-phong');
  // All within reach of his spear, so he stays at his post.
  const g=d.allies[0],two=[foe(g.x,g.y+50),foe(g.x,g.y-50)];
  advance(1);assert.equal(events('sweep').length,0);
  const third=foe(g.x-50,g.y);
  advance(dt);
  assert.deepEqual(events('sweep').map(e=>[e.radius,e.to]),[[80,null]]);
  assert.ok([...two,third].every(m=>lost(m)>=150));
  advance(17.9);assert.equal(events('sweep').length,1);
  advance(.2);assert.equal(events('sweep').length,2);
});

test('a frozen field holds only the raiders; a lost Hall stops everyone',()=>{
  const {d,siege,build,foe,advance}=field();
  build('squad-infantry');build('squad-archers');build('arrow-tower');
  const m=foe(d.squads[0].x+90,d.squads[0].y);
  advance(.5);assert.ok(d.shots.length||lost(m)>0);
  siege.phase='lost';
  const before=lost(m),places=JSON.stringify(d.allies.map(a=>[a.x,a.y]));
  advance(3);
  assert.equal(lost(m),before);assert.equal(d.shots.length,0);
  assert.equal(JSON.stringify(d.allies.map(a=>[a.x,a.y])),places);assert.ok(d.allies.every(a=>!a.moving&&!a.attack));
});

test('restart gives back the silver and takes everything away',()=>{
  const {d,build,order}=field({silver:1500});
  build('squad-infantry');build('wood-gate');
  order('restart');
  assert.deepEqual([d.silver,d.structures,d.squads,d.allies,d.shots],[1500,[],[],[],[]]);
});

test('the same seed gives the same fight',()=>{
  const run=()=>{
    const {game,d,siege,build,advance,events}=field({seed:9,frozen:false});
    for(const item of ['wood-gate','arrow-tower','squad-infantry','squad-archers','trieu-phong'])build(item);
    for(let n=0;n<60;n++)siege.send(n%9?'bandit':'runner',1,{along:3400-(n>>3)*16,track:n%8});
    advance(12);
    return {fallen:events('silver').length,end:JSON.stringify([d.silver,d.structures,d.squads,d.allies,d.shots,game.enemies,events('damage')])};
  };
  const a=run(),b=run();
  assert.ok(a.fallen>0);assert.equal(a.end,b.end);
});

test('a step with 500 raiders and 150 soldiers stays quick',()=>{
  const {game,d,siege,build,foe}=field();
  for(const road of [0,1,2])for(const post of [0,1,2]){build('wood-gate',post,road);build('arrow-tower',post,road)}
  // 150 soldiers over the nine posts, and the general.
  for(let n=0;n<15;n++)build(n%2?'squad-archers':'squad-infantry',Math.floor(n/3)%3,n%3);
  build('trieu-phong');
  assert.equal(d.allies.length,151);
  // All at the gates, four ranks deep, where the most of them are in somebody's reach.
  const raiders=[];
  for(let n=0;n<500;n++) {
    const r=siege.roads[n%3];
    raiders.push(foe(r.posts[Math.floor(n/3)%3]+12+(n%4)*9,r.y-140+(n*37)%280));
  }
  for(let i=0;i<20;i++)game.step();
  const steps=200,start=performance.now();
  for(let i=0;i<steps;i++) {
    for(const m of raiders)d.prey(m,monsters[m.kind].sight);
    game.step();game.events.length=0;
  }
  const each=(performance.now()-start)/steps;
  assert.ok(each<10,each.toFixed(2)+' ms a step');
  assert.equal(siege.alive,500);
});
