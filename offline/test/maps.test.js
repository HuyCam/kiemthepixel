'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../src/world.js');
require('../src/game.js');

const {Game,makeMap,monsters,save,stats,gap,topOf,newHero,objective}=VK;
// A small map of its own: negative and far corners, a pool in the middle, a safe strip on the left.
const yard=(more={})=>makeMap({id:'yard',bounds:{left:-200,right:4800,top:-800,bottom:800},start:{x:-120,y:40},
  land:(x,y)=>Math.hypot(x-100,y-40)>30,
  props:[{type:'rock',x:4700,y:-700,w:11,h:6},{type:'rock',x:-150,y:-700,w:11,h:6}],
  peaceful:x=>x<-60,heals:x=>x<-60,...more});
function field(more,seed=5) {
  const map=yard(more),game=new Game(seed,map),p=game.add('solo');
  const send=(type,fields={})=>game.command(p,{type,...fields});
  const advance=n=>{for(let i=0;i<n;i++)game.step()};
  Object.assign(p,{x:400,y:0});
  // Stunned foes stay where they are put.
  const put=(kind,dx,dy=0,extra={})=>game.spawn(kind,{x:p.x+dx,y:p.y+dy},{stun:99,...extra});
  return {map,game,p,send,advance,put};
}
// Swings once and says which foes were wounded.
function swing(game,p,i=0) {
  p.cd[i]=0;p.attack=0;p.mp=1000;game.events=[];
  const before=game.enemies.map(m=>[m,m.hp]);
  game.use(p,i);
  return before.filter(([m,hp])=>m.hp<hp).map(([m])=>m);
}
const withType=(def,run)=>{
  monsters.brute={name:['Lực Sĩ','Brute'],hp:5000,atk:5,speed:40,xp:1,coins:1,level:1,drop:1,...def};
  try{run()}finally{delete monsters.brute}
};

test('a second map has its own bounds, ground, safety and start, and needs no npcs',()=>{
  const {map,game,p,send,advance}=field();
  assert.equal(game.map,map);assert.equal(game.enemies.length,0);
  assert.ok(map.open(4800,800));assert.ok(!map.open(4801,0));assert.ok(!map.open(100,40));
  assert.ok(!map.open(4700,-700));assert.ok(!map.open(-150,-700));assert.ok(map.open(4700,-660));
  let pos={x:0,y:40};
  const way=map.path(pos,{x:200,y:40});
  assert.ok(way.length>1);
  for(const next of way){assert.ok(map.visible(pos,next));pos=next}
  assert.equal(pos.x,200);
  // A hero whose saved place is closed on this map starts at its start.
  assert.deepEqual([game.add('new').x,game.add('new2').y],[-120,40]);
  assert.equal(game.add('wet',{...newHero(),x:100,y:40}).x,-120);
  assert.equal(game.add('dry',{...newHero(),x:300,y:9}).x,300);
  send('walk',{x:9999,y:0});assert.ok(p.route.length);
  assert.equal(objective(p,game.enemies,map),null);
  send('guide');assert.equal(p.seeking,false);
  p.coins=500;const gear=p.gear[0].plus;
  send('buy',{i:0});send('forge',{i:0});send('target',{i:'elder'});advance(5);
  assert.equal(p.coins,500);assert.equal(p.gear[0].plus,gear);
  send('home');assert.deepEqual([p.x,p.y],[-120,40]);
  // Discipline changes only where it is peaceful, unless the map is free.
  send('school',{i:2});assert.equal(p.school,2);
  p.x=400;send('school',{i:1});assert.equal(p.school,2);
  p.hp=1;advance(20);const slow=p.hp-1;p.x=-100;p.hp=1;advance(20);assert.ok(p.hp-1>slow*4);
  p.x=400;p.hp=1;game.wound(p,50);assert.deepEqual([p.x,p.y],[-120,40]);
  const free=field({free:true});free.send('school',{i:3});free.send('form',{i:1});
  assert.deepEqual([free.p.school,free.p.form],[3,1]);
});

test('no fighting where it is peaceful, and kills need not count for quests',()=>{
  const {game,p,put}=field({quests:false});
  const m=put('fox',20);
  p.x=-100;m.x=-80;assert.deepEqual(swing(game,p),[]);
  p.x=400;m.x=420;m.hp=1;p.quest=1;swing(game,p);
  assert.equal(p.kills,1);assert.equal(p.count,0);
});

test('ids stay right when foes are taken away',()=>{
  const {game,p,send,advance,put}=field();
  const list=game.enemies,[a,b,c]=[put('fox',30),put('fox',-30),put('rogue',0,30)];
  send('target',{i:b.id});game.remove(a.id);
  assert.equal(game.enemies,list);assert.deepEqual(list,[b,c]);
  assert.equal(game.foe(a.id),undefined);assert.equal(game.foe(c.id),c);assert.equal(p.focus,b.id);
  const d=put('fox',60);assert.ok(d.id>c.id);
  game.remove(b.id);assert.equal(p.focus,null);assert.equal(p.route.length,0);
  // A focus whose foe has left the list by other means is dropped too.
  p.focus=999;advance(1);assert.equal(p.focus,null);
  // Removing during a step leaves the list alone until its end.
  const hurt=game.hurt;let inside=0;
  game.hurt=function(...args){hurt.apply(this,args);game.remove(c.id);inside=list.length};
  Object.assign(c,{burn:2,burnNext:.01,burnBy:p.id,burnHarm:1});
  advance(1);assert.equal(inside,2);assert.deepEqual(list,[d]);
});

test('once foes vanish and stay away, while the ferry\'s rise again',()=>{
  const {game,advance,put}=field(),m=put('fox',20,0,{once:true}),other=put('fox',40);
  game.hurt(game.players[0],m,999);assert.ok(game.enemies.includes(m));
  advance(400);assert.deepEqual(game.enemies,[other]);
  const ferry=new Game(1),p=ferry.add('solo'),fox=ferry.enemies[0];
  ferry.hurt(p,fox,999);for(let i=0;i<250;i++)ferry.step();
  assert.equal(ferry.foe(0),fox);assert.equal(fox.hp,80);assert.equal(ferry.enemies.length,17);
});

test('a holding foe strikes without walking, a dummy does neither',()=>{
  const {game,p,advance}=field();
  const far=game.spawn('rogue',{x:450,y:0},{behavior:'hold'}),near=game.spawn('fox',{x:380,y:0},{behavior:'hold'});
  const doll=game.spawn('rogue',{x:400,y:18},{behavior:'dummy'}),straw=game.spawn('dummy',{x:400,y:-18});
  game.events=[];
  for(let i=0;i<60;i++){p.hp=999;p.attack=1;advance(1)}
  assert.deepEqual([far.x,near.x,doll.x,straw.x],[450,380,400,400]);
  const blows=game.events.filter(e=>e.type==='strike');
  assert.ok(blows.length);assert.ok(blows.every(e=>e.x===380));
  game.hurt(p,doll,1);game.hurt(p,straw,1);advance(1);
  assert.equal(doll.aggro,null);assert.equal(straw.aggro,null);
});

test('an endless dummy reports every wound in full and never dies, and a dummy gives nothing',()=>{
  const {game,p,put}=field(),m=put('dummy',20,0,{endless:true,once:true});
  p.quest=6;game.events=[];
  game.hurt(p,m,5000);
  assert.equal(m.hp,1000);assert.equal(game.events[0].amount,5000);
  game.step();assert.equal(game.foe(m.id),m);
  const plain=put('dummy',30,0,{once:true}),coins=p.coins;
  game.events=[];game.random=()=>0;game.hurt(p,plain,5000);
  assert.deepEqual([p.coins,p.kills,p.count,p.potions],[coins,0,0,5]);
  assert.deepEqual(game.events.map(e=>e.type),['damage']);
});

test('a foe may have full health of its own',()=>{
  const {game,advance,put}=field(),m=put('fox',600,0,{max:300,stun:0}),plain=put('fox',700);
  assert.equal(m.hp,300);assert.equal(topOf(m),300);assert.equal(topOf(plain),80);
  m.hp=299;advance(40);assert.equal(m.hp,300);
});

test('a large body is reached from farther by exactly its radius, and may be immune',()=>withType({body:30,immune:true,large:true},()=>{
  const {game,p,put}=field();
  p.school=0;
  const m=put('brute',100),fox=put('fox',-500),reach=39;
  assert.equal(gap(p,m),70);
  for(const [foe,edge] of [[fox,reach],[m,reach+30]]) {
    Object.assign(foe,{x:p.x+edge-.01,y:p.y});assert.deepEqual(swing(game,p),[foe]);
    foe.x=p.x+edge+.01;assert.deepEqual(swing(game,p),[]);
    foe.x=p.x-500;
  }
  // The line of the second skill is as much wider.
  Object.assign(fox,{x:p.x+40,y:p.y});Object.assign(m,{x:p.x+60,y:p.y+19+29});
  assert.ok(swing(game,p,1).includes(m));
  m.y=p.y+19+31;assert.ok(!swing(game,p,1).includes(m));
  // Neither stunned, pushed nor pulled.
  Object.assign(m,{x:p.x+60,y:p.y,stun:0,dazed:0});
  const skill={stun:2,push:40,slow:.5,slowFor:3};
  game.afflict(p,m,skill,0);
  game.tell=()=>{};p.school=6;game.pull(p,42,2,{pull:24},[m,fox]);
  assert.equal(m.x,p.x+60);assert.ok(!m.stun&&!m.slow);assert.ok(fox.x<p.x+40);
  p.school=3;swing(game,p,1);assert.equal(m.x,p.x+60);
}));

test('a pulled large body stops with its edge where a small one stops',()=>withType({body:30},()=>{
  const {game,p,put}=field(),m=put('brute',150);
  game.tell=()=>{};p.school=6;game.pull(p,42,2,{pull:24},[m]);
  assert.ok(Math.abs(m.x-p.x-54)<.01);
}));

test('a frozen field: foes do not act, while wounds and timers run',()=>{
  const {game,p,advance}=field(),m=game.spawn('rogue',{x:450,y:0});
  game.frozen=true;game.events=[];
  Object.assign(m,{burn:2,burnNext:.01,burnBy:p.id,burnHarm:7,slow:1});
  p.attack=99;advance(60);
  assert.equal(m.x,450);assert.equal(m.hp,170-14);assert.equal(m.slow,0);
  assert.ok(!game.events.some(e=>e.type==='strike'));
  game.frozen=false;advance(10);assert.ok(m.x<450);
});

test('things on the ground are picked up, and gear waits for room in the bag',()=>{
  const {game,p,advance}=field(),loot=game.loot;
  const gear=game.drop({x:p.x+10,y:p.y,slot:1,tier:3,plus:2}),coins=game.drop({x:p.x,y:p.y,give:'coins',n:25});
  game.drop({x:p.x,y:p.y+4,give:'elixirs',n:2});const far=game.drop({x:p.x+40,y:p.y,give:'potions',n:1});
  assert.notEqual(gear.id,coins.id);
  p.bag=Array(24).fill({slot:0,tier:1,plus:0});game.events=[];const had=p.coins;
  advance(1);
  assert.deepEqual(loot,[gear,far]);assert.equal(p.coins,had+25);assert.equal(p.elixirs,2);
  assert.deepEqual(game.events.find(e=>e.type==='loot'),{type:'loot',x:400,y:0,give:'coins',n:25,to:'solo'});
  p.bag.pop();game.events=[];advance(1);
  assert.equal(game.loot,loot);assert.deepEqual(loot,[far]);
  assert.deepEqual(p.bag.at(-1),{slot:1,tier:3,plus:2});
  assert.deepEqual(game.events[0],{type:'loot',x:410,y:0,slot:1,tier:3,plus:2,to:'solo'});
});

test('an immortal hero takes no wounds, and endless mana stays full',()=>{
  const {game,p,put}=field();
  p.immortal=true;p.endless=true;p.level=10;p.mp=1;put('fox',20);
  const hp=p.hp;game.wound(p,9999);assert.equal(p.hp,hp);
  game.step();assert.equal(p.mp,stats(p).mp);
  p.attack=0;p.cd[1]=0;game.command(p,{type:'skill',i:1});assert.ok(p.cd[1]>0);
  game.step();assert.equal(p.mp,stats(p).mp);
});

test('training commands and wound sources exist only under cheats',()=>{
  const {game,p,send,put}=field(),seen=[];
  VK.training={command:(g,who,a)=>seen.push(a.what)};
  try {
    for(const what of ['spawn','freeze','points'])send('dev',{what});
    assert.deepEqual(seen,[]);assert.equal(p.points,0);
    const m=put('fox',20,0,{hp:1e6}),harm=()=>game.events.filter(e=>e.type==='damage');
    swing(game,p);assert.ok(harm().length);assert.ok(harm().every(e=>!('foe' in e)&&!('via' in e)));
    game.cheats=true;
    for(const what of ['spawn','freeze','points','eager','level','reset'])send('dev',{what});
    assert.deepEqual(seen,['spawn','freeze']);
    swing(game,p);assert.equal(harm()[0].foe,m.id);assert.equal(harm()[0].via,0);
    const via=()=>harm().map(e=>e.via);
    for(const [field,name] of [['burn','burn'],['venom','venom']]) {
      game.events=[];Object.assign(m,{[field]:1,[field+'Next']:.01,[field+'By']:p.id,[field+'Harm']:3});
      p.attack=99;game.step();assert.deepEqual(via(),[name]);m[field]=0;
    }
    game.events=[];p.effigy={x:m.x,y:m.y,target:m.id,left:5,share:.5,radius:100};
    game.hurt(p,m,10,false,undefined,'mark');assert.deepEqual(via(),['mark','echo']);
  } finally {delete VK.training}
});

test('a save holds none of the training fields',()=>{
  const {p}=field();
  Object.assign(p,{immortal:true,endless:true,eager:true});
  assert.deepEqual(Object.keys(save(p)).filter(k=>!(k in newHero())&&k!=='elixirs'),[]);
  const loaded=new Game(1).add('again',{...save(p),immortal:true,endless:true});
  assert.ok(!loaded.immortal&&!loaded.endless);
});
