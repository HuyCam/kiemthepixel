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
require('../src/siege/siege.js');
require('../src/siege/catalog.js');
require('../src/siege/training.js');

const {Game,maps,monsters,stats,save,newHero,training,catalog,dist}=VK;
const {gates}=maps,yard=maps.training;
// A battle that keeps every event. Without `hero` nobody stands on the field.
function battle({map=gates,roads=3,seed=5,hero=training.hero()}={}) {
  const game=new Game(seed,map,{roads}),p=hero&&game.add('solo',hero),{siege}=game,seen=[];
  const tell=(type,more={})=>game.command(p,{type,...more});
  const order=(what,more={})=>tell('siege',{what,...more});
  const dev=(what,more={})=>{game.cheats=true;tell('dev',{what,...more});game.cheats=false};
  const collect=()=>{seen.push(...game.events);game.events.length=0};
  const advance=(n,each)=>{for(let i=0;i<n;i++){each?.(i);game.step();collect()}};
  const until=(done,most=6000)=>{for(let i=0;i<most;i++){if(done())return i;game.step();collect()}assert.fail('never happened')};
  const count=type=>{collect();return seen.filter(e=>e.type===type).length};
  return {game,p,siege,seen,tell,order,dev,advance,until,count,hall:siege?.hall};
}
const refusals=(b,run)=>{const n=b.count('refused');run();return b.count('refused')-n};
// How far a foe stands from the Hall's edge.
const from=(hall,m)=>Math.hypot(Math.max(0,Math.abs(m.x-hall.x)-hall.rx),Math.max(0,Math.abs(m.y-hall.y)-hall.ry));
const rng=seed=>VK.rng(seed);

test('every track is open ground from its entry to the Hall, and so is every place there',()=>{
  for(const map of [gates,yard]) {
    const {siege,hall}=battle({map,hero:null});
    siege.roads.forEach((r,road)=>{
      if(!r.open)return;
      for(let k=0;k<8;k++) {
        const points=r.track(k).map(([x,y])=>({x,y}));
        for(let i=1;i<points.length;i++)assert.ok(map.visible(points[i-1],points[i]),map.id+r.id+k);
        for(let n=0;n<8;n++) {
          const m=siege.send('bandit',road,{track:k,shift:n%2?6:-6});
          assert.ok(map.open(m.spot.x,m.spot.y)&&map.visible(points.at(-2),m.spot),map.id+r.id+k);
          assert.ok(from(hall,m.spot)<=monsters.bandit.blow,'in reach '+from(hall,m.spot));
          assert.ok(dist(m,points[0])<8);
        }
      }
    });
  }
});

test('one, two or three entries, and only those ever send anybody',()=>{
  for(const [roads,open] of [[1,[1]],[2,[0,2]],[3,[0,1,2]]]) {
    const {siege,game,until,count,seen}=battle({map:maps.three,roads,hero:null});
    assert.equal(siege.entries,roads);assert.deepEqual(siege.roads.flatMap((r,i)=>r.open?[i]:[]),open);
    for(let i=0;i<3;i++)if(!open.includes(i))assert.equal(siege.send('bandit',i),null);
    assert.equal(game.enemies.length,0);
    const met=new Set();
    // Ten waves, each struck down a while after its last raider came in.
    while(siege.phase!=='won') {
      siege.launch(null);
      let wait=300;
      until(()=>{
        for(const m of game.enemies) {
          met.add(m.road);
          assert.ok(m.x<=640||Math.abs(m.y-siege.roads[m.road].y)<=160);
          // Runners would be at the Hall before a long wave is all in.
          if(m.x<1000)m.hp=0;
        }
        if(!siege.left&&!wait--)for(const m of game.enemies)m.hp=0;
        return siege.phase!=='fight';
      });
    }
    assert.deepEqual([...met].sort(),open);assert.equal(count('hall'),0);
    assert.deepEqual(seen.filter(e=>e.type==='wave').map(e=>e.count),[20,35,45,60,61,72,60,67,145,65]);
    assert.equal(count('cleared'),10);assert.equal(count('won'),1);assert.equal(count('lost'),0);
  }
  assert.equal(new Game(1,maps.three).siege.entries,3);
  assert.equal(new Game(1,maps.three,{roads:9}).siege.entries,3);
  assert.equal(new Game(1,gates).siege.entries,1);
  assert.equal(new Game(1,gates,{roads:2}).siege.entries,1);
  assert.equal(new Game(1,gates,{roads:3}).siege.entries,1);
});

test('a wave comes in ranks, shared over the open roads',()=>{
  const {siege,game,advance,order}=battle({map:maps.three});
  siege.waveList=[{bandit:10}];
  order('launch');assert.equal(siege.left,10);assert.equal(game.enemies.length,0);
  advance(1);assert.equal(game.enemies.length,9);assert.deepEqual([siege.left,siege.alive],[1,9]);
  advance(40);assert.equal(siege.left,0);
  assert.deepEqual(siege.roads.map(r=>r.alive),[4,3,3]);
  assert.ok(game.enemies.every(m=>m.once&&m.behavior==='march'&&m.track>=0&&m.track<8&&Math.abs(m.shift)<=6&&m.gait>=.95&&m.gait<=1.05));
});

test('raiders of every open road reach the Hall and wear it down on their rhythm',()=>{
  for(const roads of [1,2,3]) {
    const {siege,hall,game,advance,until,seen}=battle({roads,hero:null});
    siege.waveList=[{bandit:10}];
    siege.launch(null);
    until(()=>game.enemies.length===10&&game.enemies.every(m=>m.sieging),2000);
    assert.deepEqual([...new Set(seen.filter(e=>e.type==='hall').map(e=>e.road))].sort(),siege.roads.flatMap((r,i)=>r.open?[i]:[]));
    for(const m of game.enemies)assert.ok(from(hall,m)<=32);
    assert.ok(siege.roads.every(r=>r.near===r.alive));
    const hp=hall.hp;seen.length=0;advance(280);
    // Fourteen seconds: ten blows each.
    const blows=seen.filter(e=>e.type==='hall');
    assert.ok(Math.abs(blows.length-100)<=5,'blows '+blows.length);
    assert.equal(hp-hall.hp,blows.length*12);assert.equal(blows.at(-1).hp,hall.hp);
    for(const e of blows){assert.equal(e.amount,12);assert.ok(Math.abs(e.x-hall.x)===hall.rx||Math.abs(e.y-hall.y)===hall.ry)}
  }
});

test('nobody defends: the Hall falls once, and everything stops',()=>{
  const run=()=>{
    const b=battle({hero:newHero()});
    b.p.immortal=true;b.order('launch');
    b.until(()=>b.siege.phase==='lost');
    return b;
  };
  const {siege,hall,game,p,order,advance,count,seen,...b}=run();
  assert.equal(hall.hp,0);assert.deepEqual(seen.filter(e=>e.type==='lost').map(e=>e.n),[1]);
  const where=JSON.stringify(game.enemies.map(m=>[m.x,m.y])),blows=count('hall'),strikes=count('strike');
  siege.left=5;siege.due[0]=5;
  advance(200);
  assert.equal(JSON.stringify(game.enemies.map(m=>[m.x,m.y])),where);
  assert.deepEqual([count('hall'),count('strike'),count('lost'),siege.left],[blows,strikes,1,5]);
  assert.equal(refusals({count,...b},()=>order('launch')),1);
  const again=run();
  again.advance(200);
  assert.equal(JSON.stringify([again.game.tick,again.game.enemies]),JSON.stringify([game.tick,game.enemies]));
});

test('a strong hero wins the whole battle on one road, the same way twice',()=>{
  const run=()=>{
    const b=battle({roads:1}),{siege,p,tell,order,until}=b;
    b.dev('school',{i:1});b.dev('endless');b.dev('stout');
    Object.assign(p,{x:500,y:750});
    while(siege.phase!=='won') {
      order('launch');
      if(!p.auto)tell('auto');
      until(()=>siege.phase!=='fight',12000);
      assert.notEqual(siege.phase,'lost');
    }
    return b;
  };
  const a=run(),b=run();
  assert.equal(a.count('won'),1);assert.equal(a.count('cleared'),10);assert.ok(a.hall.hp>0);
  assert.equal(refusals(a,()=>a.order('launch')),1);
  assert.equal(JSON.stringify([a.game.tick,a.p,a.hall,a.game.random()]),JSON.stringify([b.game.tick,b.p,b.hall,b.game.random()]));
});

test('no second wave during a fight, and none where there are no waves',()=>{
  const b=battle();
  b.order('launch');assert.equal(refusals(b,()=>b.order('launch')),1);assert.equal(b.siege.wave,1);
  assert.equal(refusals(b,()=>{b.order('nonsense');b.order('restart',{roads:4});b.order('restart',{roads:'2'})}),3);
  assert.equal(b.siege.wave,1);
  const y=battle({map:yard});
  assert.equal(y.siege.waves,0);assert.equal(refusals(y,()=>y.order('launch')),1);
  // It can still be lost.
  y.p.immortal=true;y.p.y=650;
  for(let i=0;i<40;i++)y.siege.send('bandit',0);
  y.until(()=>y.siege.phase==='lost');assert.equal(y.count('cleared'),0);
});

test('a battle starts again from every phase, with other roads if asked',()=>{
  const b=battle({map:maps.three}),{siege,hall,game,p,order,advance}=b;
  const phases={
    ready(){},
    fight(){order('launch');advance(60)},
    lost(){order('launch');advance(1);hall.hp=1;siege.batter(game.enemies[0]);assert.equal(siege.phase,'lost')},
    won(){siege.wave=siege.waves;siege.phase='fight';advance(1);assert.equal(siege.phase,'won')},
    down(){order('launch');advance(5);game.wound(p,1e6);assert.ok(p.down>0)}
  };
  for(const [name,reach] of Object.entries(phases))for(const roads of [undefined,1,2,3]) {
    const before=siege.entries,level=p.level,gear=JSON.stringify(p.gear);
    reach();Object.assign(p,{x:2000,y:750,mp:0});p.cd[1]=9;game.drop({x:900,y:750,give:'coins',n:5});
    order('restart',roads&&{roads});
    assert.deepEqual([siege.phase,siege.wave,siege.left,siege.alive,hall.hp,game.enemies.length,game.loot.length,siege.entries],
      ['ready',0,0,0,hall.max,0,0,roads??before],name+roads);
    assert.deepEqual([p.x,p.y,p.hp,p.mp,p.level,JSON.stringify(p.gear)],[maps.three.start.x,maps.three.start.y,stats(p).hp,stats(p).mp,level,gear]);
    assert.ok(!p.down&&!p.guard&&!p.cd[1]);
    order('launch');advance(5);assert.equal(siege.phase,'fight');assert.ok(siege.alive>0);
    order('restart');
  }
});

test('raiders moved anywhere, stunned or pulled all arrive',()=>{
  for(const map of [gates,maps.three,yard])for(const roads of map===maps.three?[1,2,3]:[1]) {
    const {siege,hall,game,advance,until}=battle({map,roads,hero:null}),random=rng(roads+40),{left,right,top,bottom}=map.bounds;
    hall.endless=true;
    const anywhere=()=>{
      for(;;){const x=left+random()*(right-left),y=top+random()*(bottom-top);if(map.open(x,y))return {x,y}}
    };
    const open=siege.roads.flatMap((r,i)=>r.open?[i]:[]);
    for(let i=0;i<60;i++)siege.send('bandit',open[i%open.length]);
    advance(400);
    // Half anywhere on the map, half close around the Hall.
    game.enemies.forEach((m,i)=>{
      let at=anywhere();
      if(i%2)while(from(hall,at)>150)at=anywhere();
      Object.assign(m,at,i%3?{}:{stun:3});
    });
    // Nobody jumps: each step is no longer than a stride.
    const was=new Map();
    let steps=0;
    until(()=>{
      for(const m of game.enemies) {
        const old=was.get(m.id);
        if(old)assert.ok(dist(m,old)<=monsters.bandit.speed*1.05*.05+.01);
        assert.ok(map.open(m.x,m.y));was.set(m.id,{x:m.x,y:m.y});
      }
      return ++steps>70&&game.enemies.every(m=>m.sieging);
    },4000);
    // From each side of the Hall and from its corners.
    for(const [i,m] of game.enemies.entries()) {
      const a=i/60*Math.PI*2;
      let at;
      for(let r=1;!at||!map.open(at.x,at.y);r++)at={x:hall.x+Math.cos(a)*r,y:hall.y+Math.sin(a)*r};
      Object.assign(m,at);
    }
    // The Hall itself is walked round without a search.
    const {path}=map;let searches=0;
    map.path=(...at)=>{searches++;return path(...at)};
    try{advance(1);until(()=>game.enemies.every(m=>m.sieging),400)}finally{map.path=path}
    assert.equal(searches,0);
    // Also from right beside its edge, a hair above or below its corners.
    for(const [i,m] of game.enemies.entries()) {
      const [u,v]=[[1,1],[1,-1],[-1,1],[-1,-1]][i%4],inch=(i>>2)/10;
      const at={x:hall.x+u*(hall.rx+1.2),y:hall.y+v*(hall.ry-inch)};
      if(map.open(at.x,at.y))Object.assign(m,at);
    }
    advance(1);until(()=>game.enemies.every(m=>m.sieging),400);
    // Everybody at once in a corner of the field, behind whatever stands there.
    for(const m of game.enemies)Object.assign(m,{x:map===yard?m.id%2?140:905:610,y:map===yard?20:map===gates?1000:1300});
    advance(1);until(()=>game.enemies.every(m=>m.sieging),1200);
  }
});

test('a raider pushed off its track walks back to it and goes on',()=>{
  const {siege,game,advance}=battle({hero:null}),m=siege.send('bandit',0,{track:4,shift:0,gait:1});
  advance(200);
  assert.ok(Math.abs(m.y-760)<1);const x=m.x;
  m.y=680;advance(60);assert.ok(Math.abs(m.y-760)<5,'y '+m.y);assert.ok(m.x<x);
  m.x+=200;const back=m.x;advance(20);assert.ok(Math.abs(back-m.x-75)<2);
});

test('close to the hero raiders fight, and march on when out of the leash',()=>{
  const {siege,game,p,advance,until,count}=battle({roads:1});
  p.immortal=true;p.attack=99;
  const m=siege.send('bandit',0,{track:3,gait:1});
  Object.assign(p,{x:3000,y:750});
  until(()=>dist(m,p)<=21);advance(40);
  assert.ok(count('strike')>0);assert.equal(m.aggro,p.id);
  const left={...m.home};assert.ok(dist(left,p)<=70);
  // Led back along the road: it follows as far as the leash and then goes on to the Hall.
  let far=0;
  for(let i=0;i<200;i++){p.x+=3;p.attack=99;advance(1);far=Math.max(far,m.x-left.x);assert.ok(dist(m.home,left)<1||m.x<left.x)}
  assert.ok(far>60&&far<=177,'led '+far);
  assert.equal(m.aggro,null);
  p.attack=99;until(()=>m.x<left.x-100);assert.equal(m.hp,300);
  // Wounds stay as they are.
  m.hp=40;p.x=4000;advance(200);assert.equal(m.hp,40);
});

test('raiders at the Hall turn on a hero who comes near',()=>{
  const {siege,game,p,advance,until}=battle({roads:1});
  Object.assign(p,{x:4000,y:750,immortal:true});
  const m=siege.send('bandit',0,{along:4000});
  until(()=>m.sieging);
  Object.assign(p,{x:m.x+40,y:m.y});p.attack=99;advance(10);
  assert.ok(!m.sieging);assert.equal(m.aggro,p.id);
  p.x=4000;until(()=>m.sieging,200);
});

test('a hero who falls lies there for five seconds and rises guarded at the start',()=>{
  const b=battle({roads:1}),{game,siege,p,tell,dev,advance,seen,until,count}=b;
  Object.assign(p,{x:1500,y:750,school:3,mp:900});
  const m=game.spawn('rogue',{x:1520,y:750},{behavior:'fight',max:1e6});
  game.lotuses.push({owner:p.id,x:1500,y:750,r:90,left:1,harm:{[m.id]:500}});
  Object.assign(p,{halo:20,haloRank:20,haloNext:1,acts:[],hosts:[],auto:true});
  Object.assign(m,{burn:4,burnNext:1,burnBy:p.id,burnHarm:50,venom:4,venomNext:1,venomBy:p.id,venomHarm:50});
  game.wound(p,1e6);game.wound(p,1e6);
  assert.deepEqual([p.hp,p.down,p.x,p.y],[0,5,1500,750]);
  const life=m.hp,coins=p.coins=50,potions=p.potions;
  for(const [type,more] of [['walk',{x:1700,y:750}],['skill',{i:0}],['potion'],['elixir'],['home'],['auto'],['target',{i:m.id}],['stop'],['guide'],['school',{i:1}],['sell',{i:0}],['form',{i:1}]])tell(type,more);
  p.bag=[{slot:1,tier:5,plus:5}];p.points=1;p.ranks[1]=1;
  tell('equip',{i:0});tell('rank',{i:1});tell('rename',{name:'Tỉnh'});tell('keys',{x:1,y:0});
  assert.deepEqual([p.gear[1].tier,p.ranks[1],p.name,p.school],[5,2,'Tỉnh',3]);
  dev('refill');dev('setlevel',{n:120});game.grant(p,1e6,0);
  assert.equal(p.hp,0);
  let steps=0;
  until(()=>{if(p.down>0){steps++;assert.equal(p.hp,0);assert.deepEqual([p.x,p.y],[1500,750]);assert.equal(m.aggro??null,null)}return !p.down});
  assert.equal(steps,100);
  assert.equal(m.hp,life);assert.equal(p.potions,Math.max(potions,50));assert.equal(coins,p.coins);
  assert.equal(count('strike'),0);assert.equal(count('burst'),0);assert.equal(count('cast'),0);
  assert.deepEqual(seen.filter(e=>e.type==='death'),[{type:'death',wait:5,to:p.id}]);
  assert.deepEqual(seen.filter(e=>e.type==='risen').map(e=>[e.id,e.x,e.y]),[[p.id,gates.start.x,gates.start.y]]);
  assert.equal(p.hp,stats(p).hp);assert.ok(Math.abs(p.mp-stats(p).mp)<1);
  // The direction held meanwhile is taken up at once.
  assert.ok(p.x>gates.start.x);tell('keys',{x:0,y:0});
  const hp=p.hp;
  assert.equal(p.guard,2);game.wound(p,1e6);assert.equal(p.hp,hp);
  advance(39);assert.ok(p.guard>0);game.wound(p,1e6);assert.equal(p.down,0);
  advance(1);assert.equal(p.guard,0);game.wound(p,1e6);assert.equal(p.down,5);
  assert.equal(count('death'),2);
  assert.ok(!Object.keys(save(p)).some(k=>k==='down'||k==='guard'));
});

test('the fallen are neither healed by friends nor fought by raiders',()=>{
  const {game,siege,p,advance}=battle({roads:1}),friend=game.add('friend',{...training.hero(),school:2});
  Object.assign(p,{x:2000,y:750});Object.assign(friend,{x:2010,y:750,mp:900,cd:friend.cd.map(()=>0)});
  game.wound(p,1e6);
  game.use(friend,2);assert.equal(p.hp,0);assert.ok(friend.hp>0);
  friend.x=4600;
  const m=siege.send('bandit',0,{along:2600});
  advance(60);assert.equal(m.aggro,null);assert.ok(m.x<1900);
});

test('a frozen field holds marching, blows and sending',()=>{
  const {game,siege,hall,advance,until}=battle({roads:1,hero:null});
  const at=siege.send('bandit',0,{along:4100});until(()=>at.sieging);
  siege.launch(null);advance(1);
  const [left,hp]=[siege.left,hall.hp],where=JSON.stringify(game.enemies.map(m=>[m.x,m.y]));
  game.frozen=true;advance(200);
  assert.deepEqual([siege.left,hall.hp,JSON.stringify(game.enemies.map(m=>[m.x,m.y]))],[left,hp,where]);
  game.frozen=false;advance(60);assert.ok(siege.left<left&&hall.hp<hp);
});

test('a raider placed by hand goes to the nearest open road',()=>{
  const b=battle({map:maps.three,roads:2}),{game,siege,dev,until,hall}=b;
  hall.endless=true;b.p.veil=1e9;
  dev('spawn',{entry:'bandit',x:2000,y:300,behavior:'march',count:5});
  dev('spawn',{entry:'fox',x:2000,y:1200,behavior:'march'});
  // On the closed middle road, with no way across.
  dev('spawn',{entry:'bandit',x:2500,y:800,behavior:'march',count:20});
  assert.deepEqual(siege.roads.map(r=>r.alive>0),[true,false,true]);assert.equal(siege.alive,26);
  assert.ok(game.enemies.every(m=>m.behavior==='march'&&siege.roads[m.road].open));
  until(()=>game.enemies.every(m=>m.sieging),4000);
  // The command's own default is to fight, as a brigand would.
  dev('clear');dev('spawn',{entry:'bandit',x:2000,y:250});
  const [m]=game.enemies;b.advance(100);
  assert.deepEqual([m.behavior,m.road,m.x,siege.alive],['fight',undefined,2000,0]);
});

test('dev commands for the Hall, the entries and the waves',()=>{
  const b=battle({map:maps.three,roads:2}),{game,siege,hall,p,dev,order,advance,until,seen}=b;
  dev('send',{entry:'bandit',road:0,count:50,tough:2});
  assert.equal(siege.roads[0].alive,50);assert.ok(game.enemies.every(m=>m.max===600&&m.hp===600&&maps.three.open(m.x,m.y)));
  assert.equal(refusals(b,()=>{
    dev('send',{entry:'bandit',road:1});
    for(const more of [{entry:'nobody'},{entry:'dummy'},{entry:'return-charm'},{road:3},{road:'0'},{count:0},{count:501},{tough:0}])dev('send',{entry:'bandit',road:0,...more});
    dev('spawn',{entry:'clan-hall',x:900,y:750});dev('spawn',{entry:'entry-gate',x:900,y:750});
    dev('scene',{id:'march'});for(const n of [0,11,1.5,'2'])dev('wave',{n});
  }),16);
  assert.equal(game.enemies.length,50);
  assert.ok(seen.at(-1)&&catalog.filter(e=>e.fixed).every(e=>!e.ready));
  // An unbreakable Hall, then one that falls and is mended in the middle of its wave.
  dev('stout');assert.ok(hall.endless);
  const m=game.enemies[0];hall.hp=5;siege.batter(m);assert.equal(hall.hp,hall.max);assert.equal(siege.phase,'ready');
  dev('stout');dev('clear');assert.equal(siege.alive,0);
  order('launch');advance(3);hall.hp=5;siege.batter(game.enemies[0]);assert.equal(siege.phase,'lost');
  dev('mend');assert.deepEqual([siege.phase,hall.hp],['fight',hall.max]);
  // Killing those on the field leaves the rest of the wave to come; clearing calls it off.
  dev('kill');assert.ok(siege.left>0);advance(40);assert.ok(siege.alive>0);
  dev('clear');advance(1);assert.deepEqual([siege.phase,siege.alive,siege.left],['ready',0,0]);
  dev('wave',{n:10});assert.equal(siege.phase,'ready');order('launch');assert.deepEqual([siege.wave,siege.left],[10,65]);
  dev('wave',{n:3});assert.deepEqual([siege.phase,siege.left],['ready',0]);order('launch');assert.equal(siege.wave,3);
  advance(5);dev('restart');assert.deepEqual([siege.phase,siege.wave,siege.left,siege.alive,siege.entries],['ready',0,0,0,2]);
  // Down when restarted: up again at once.
  game.wound(p,1e6);dev('restart');assert.ok(!p.down&&p.hp===stats(p).hp);
  const y=battle({map:yard});assert.equal(refusals(y,()=>y.dev('wave',{n:1})),1);
  const f=battle({map:maps.ferry});
  assert.equal(refusals(f,()=>{for(const what of ['send','mend','stout','wave'])f.dev(what,{entry:'bandit',n:1});f.dev('spawn',{entry:'bandit',x:400,y:0,behavior:'march'})}),5);
});

test('none of it works without cheats',()=>{
  const {game,siege,p,tell,hall}=battle();
  siege.send('bandit',0);hall.hp=100;game.events.length=0;
  const state=()=>JSON.stringify([game.enemies,p,hall,siege.phase,siege.wave,siege.left]),was=state();
  for(const what of ['send','mend','stout','wave','spawn','clear','kill','restart']) {
    tell('dev',{what,entry:'bandit',road:0,n:2,x:900,y:750,behavior:'march'});
    assert.equal(training.command(game,p,{what}),false);
  }
  assert.equal(state(),was);assert.equal(game.events.length,0);
});

test('the march scene plays the same twice, and only on the training ground',()=>{
  const run=seed=>{
    const b=battle({map:yard,seed});
    b.dev('scene',{id:'march',seed:9});
    assert.equal(b.siege.alive,50);assert.ok(b.game.enemies.every(m=>yard.open(m.x,m.y)&&m.road===0));
    Object.assign(b.p,{x:800,y:650});b.until(()=>b.siege.phase==='lost',3000);
    return JSON.stringify([b.game.tick,b.game.enemies.map(m=>[m.x,m.y,m.hp]),b.game.random()]);
  };
  assert.equal(run(1),run(2));
});

test('a saved scene keeps its raiders marching',()=>{
  const b=battle({map:maps.three,roads:2}),{game,siege,dev,order,advance,until,hall}=b;
  b.p.veil=1e9;
  order('launch');advance(400);
  const saved=training.snapshot(game),text=JSON.stringify(saved),raider=saved.enemies[0];
  assert.equal(raider.behavior,'march');
  dev('clear');hall.hp=5;
  dev('restore',{data:JSON.parse(text)});
  assert.equal(JSON.stringify(training.snapshot(game)),text);
  assert.deepEqual([siege.phase,siege.wave,siege.alive,hall.hp],['ready',0,saved.enemies.length,hall.max]);
  until(()=>game.enemies.every(m=>m.sieging),2000);
  assert.equal(refusals(b,()=>{
    for(const more of [{road:-1},{track:8},{shift:7},{gait:2},{shift:'1'},{behavior:'hold'}])dev('restore',{data:{...saved,enemies:[{...raider,...more}]}});
  }),6);
  // Saved with other roads open: it takes the nearest one there is.
  const other=battle({map:maps.three,roads:1});
  other.dev('restore',{data:JSON.parse(text)});
  assert.ok(other.game.enemies.every(m=>m.road===1));
  const one=battle({roads:1});
  one.dev('restore',{data:JSON.parse(text)});
  assert.ok(one.game.enemies.every(m=>m.road===0));
});

test('the training hero stands at the start of either map',()=>{
  for(const map of [gates,yard]) {
    const {p}=battle({map});
    assert.deepEqual([p.x,p.y,p.level],[map.start.x,map.start.y,120]);
  }
});

test('the ferry has no siege, and death there is as it was',()=>{
  const game=new Game(1),p=game.add('solo');
  assert.equal(game.siege,null);
  game.command(p,{type:'siege',what:'launch'});game.command(p,{type:'siege',what:'restart'});
  assert.equal(game.events.length,0);
  p.x=400;game.wound(p,1e6);
  assert.deepEqual([p.x,p.y,p.hp],[maps.ferry.start.x,maps.ferry.start.y,stats(p).hp]);
  assert.deepEqual(game.events.at(-1),{type:'death',to:'solo'});
  assert.ok(!('down' in p)&&!('guard' in p));
  // A bandit there is an ordinary foe.
  const m=game.spawn('bandit',{x:420,y:0});game.step();assert.equal(m.road,undefined);
});

test('at most 500 foes stand on the field; the rest of the wave comes as they fall, on every road alike',()=>{
  const {game,siege,order,advance,dev}=battle({map:maps.three});
  siege.hall.endless=true;siege.waveList=[{bandit:82}];
  for(const m of [0,1,2])dev('send',{entry:'bandit',road:m,count:160});
  dev('send',{entry:'bandit',road:0,count:10});
  assert.equal(game.enemies.length,490);
  assert.equal(refusals({count:()=>game.events.filter(e=>e.type==='refused').length},()=>dev('send',{entry:'bandit',road:0,count:11})),1);
  dev('wave',{n:10});
  for(let i=0;i<490;i++)siege.send('bandit',i%3);
  order('launch');assert.equal(siege.left,82);
  advance(200);
  assert.equal(game.enemies.filter(m=>m.hp>0).length,500);assert.equal(siege.left,72);assert.equal(siege.phase,'fight');
  // Places that open are shared: no road waits for another to run dry.
  const before=[...siege.due];
  for(const m of game.enemies.slice(0,6))m.hp=0;
  advance(120);
  assert.equal(siege.left,66);assert.ok(Math.max(...siege.due)-Math.min(...siege.due)<=1,siege.due+' from '+before);
  assert.ok(game.enemies.filter(m=>m.hp>0).length<=500);
});

test('raiders grow by a tenth of the first wave with every wave, and scenes keep that',()=>{
  for(const [n,hp,blow] of [[1,300,12],[2,330,13],[10,570,23]]) {
    const {game,siege,order,dev,advance,until,hall}=battle({roads:1});
    // Bandits only, so that every blow on the Hall is theirs.
    siege.waveList=[{bandit:10}];
    dev('immortal');dev('wave',{n});order('launch');advance(2);
    const m=game.enemies[0];
    assert.deepEqual([m.hp,VK.topOf(m)],[hp,hp]);
    const data=JSON.parse(JSON.stringify(training.snapshot(game)));
    dev('restore',{data});
    assert.equal(game.enemies[0].growth,n>1?1+.1*(n-1):undefined);
    until(()=>hall.hp<hall.max);assert.equal((hall.max-hall.hp)%blow,0);
  }
  // A damaged value is refused.
  const {game,dev,siege,count}=battle();siege.send('bandit',0);
  const data=training.snapshot(game);data.enemies[0].growth=99;
  const n=count('refused');dev('restore',{data});assert.equal(count('refused')-n,1);
});

test('ten bandits bring down a level 1 hero who stands still in about ten seconds; two are slow',()=>{
  const last=(n,growth,level)=>{
    const h=training.hero();h.level=level;h.school=0;
    const {game,p,advance}=battle({seed:3,hero:h});
    p.x=2000;p.y=750;p.hp=stats(p).hp;
    for(let i=0;i<n;i++){const a=i*Math.PI*2/n;game.spawn('bandit',{x:2000+60*Math.cos(a),y:750+60*Math.sin(a)},{behavior:'march',...(growth>1&&{growth})})}
    let t=0;
    while(!(p.down>0)&&t<2000){advance(1);t++}
    return t/20;
  };
  const ten=last(10,1,1);assert.ok(ten>7&&ten<13,ten);
  assert.ok(last(2,1,1)>30);
  // A grown wave is still a danger to a grown hero, and a weak one no longer is.
  const late=last(10,1.9,20);assert.ok(late>8&&late<20,late);assert.ok(last(10,1,20)>2*late);
});
