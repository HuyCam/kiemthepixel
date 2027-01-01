'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../src/world.js');
require('../src/game.js');
require('../src/paint.js');
require('../src/maps/training.js');
require('../src/maps/gates.js');
require('../src/siege/units.js');
require('../src/siege/heroes.js');
require('../src/siege/spells.js');
require('../src/siege/kits/flame.js');
require('../src/siege/defense.js');
require('../src/siege/siege.js');
require('../src/siege/catalog.js');
require('../src/siege/training.js');

const {Game,maps,monsters,training,catalog,battle,arcane,openLevel,stats,save,newHero,skillOf,rankOf,topRank,bindsOf,heaven,swords,dt}=VK;
// Experience of each raider, where units.js does not say it yet.
const EXP={bandit:10,runner:8,breaker:60,'war-general':150,overlord:500,'shield-guard':18,'archer-raider':10,drummer:12};
for(const [kind,exp] of Object.entries(EXP))if(monsters[kind])monsters[kind].exp??=exp;

const SETS=Object.entries(battle.kits).flatMap(([school,sets])=>sets.map(s=>[Number(school),s.id]));
const PLACES=['main1','main2','main3','main4','inner'];

function ground({school=1,set='spear',roads=1,map=maps.gates,seed=5}={}) {
  const game=new Game(seed,map,{roads}),p=game.add('solo',training.hero()),seen=[];
  const collect=()=>{seen.push(...game.events);game.events.length=0};
  const order=(what,more={})=>game.command(p,{type:'siege',what,...more});
  if(school!==null)order('begin',{school,set,roads});
  const advance=(n,each)=>{for(let i=0;i<n;i++){game.step();collect();each?.(i)}};
  const of=type=>{collect();return seen.filter(e=>e.type===type)};
  const forget=()=>{game.events.length=0;seen.length=0};
  // A foe that stands where it is put and does nothing.
  const foe=(dx,dy=0,hp=1e6,kind='bandit')=>{
    game.frozen=true;
    return game.spawn(kind,{x:p.x+dx,y:p.y+dy},{behavior:'hold',max:hp,once:true});
  };
  const rank=place=>battle.command(game,p,{what:'rank',place});
  const auto=on=>battle.command(game,p,{what:'autorank',on});
  // Raiders felled far away, by nobody in particular, until the hero is at `level`.
  const grow=level=>{while(p.level<level)battle.earn(game,{kind:'bandit'})};
  return {game,p,order,advance,of,forget,foe,rank,auto,grow};
}
const real=p=>({basic:p.ranks[0],heaven:[...p.heaven],swords:[...p.swords]});

test('begin makes a fresh battle hero of the chosen discipline, and refuses what it does not know',()=>{
  for(const [school,set] of SETS) {
    const {game,p,of}=ground({school,set});
    const kit=battle.kits[school].find(k=>k.id===set);
    assert.deepEqual(of('begun').map(e=>[e.school,e.set]),[[school,set]]);
    assert.deepEqual([p.school,p.level,p.xp,p.points,p.edge,p.potions,p.elixirs,p.coins,p.bag.length],[school,1,0,1,0,5,5,newHero().coins,0]);
    assert.deepEqual(p.gear,newHero().gear);
    assert.deepEqual(p.kit,{school,set,ranks:{main1:1,main2:0,main3:0,main4:0,inner:0},points:1,auto:false});
    assert.deepEqual([p.hp,p.mp],[stats(p).hp,stats(p).mp]);
    assert.deepEqual(bindsOf(p),[...kit.main,kit.extra]);
    assert.deepEqual(kit.main.map(i=>rankOf(p,i)),[1,0,0,0]);
    assert.deepEqual([...kit.inner,kit.extra].map(i=>rankOf(p,i)),[...kit.inner,kit.extra].map(()=>0));
    // main1 sits in a list of its own, unless it is one of the four shared skills.
    assert.equal([...p.heaven,...p.palms,...p.swords,...Object.values(p.arts).flat()].filter(r=>r).length,kit.main[0]>3?1:0);
    assert.deepEqual(kit.main.map(i=>openLevel(p,i)),[1,4,8,12]);
    assert.deepEqual([...kit.inner.map(i=>openLevel(p,i)),openLevel(p,kit.extra),openLevel(p,0)],[...kit.inner.map(()=>6),10,1]);
    assert.ok(game.siege.entries===1);
  }
  const {game,p,order,of}=ground({school:null});
  const was=JSON.stringify(p);
  for(const more of [{},{school:1},{school:1,set:'one'},{school:2,set:'spear'},{school:'1',set:'spear'},{school:'toString',set:'spear'},{school:1,set:'spear',roads:4}])
    order('begin',more);
  assert.equal(JSON.stringify(p),was);
  assert.equal(of('refused').length,7);
  assert.ok(!p.kit&&game.siege.entries===1);
  // Without a kit a skill opens at its own level.
  assert.equal(openLevel({...p,school:1},6),90);
});

test('places open at their levels, ranks follow the steps, and the two free skills grow by themselves',()=>{
  const b=ground({school:1,set:'spear'}),{p,grow,of}=b;
  for(let level=1;level<=20;level++) {
    grow(level);
    const open=PLACES.filter(k=>p.kit.ranks[k]>0),want=PLACES.filter(k=>battle.opens[k]<=level);
    assert.deepEqual(open,want,'level '+level);
    assert.deepEqual([p.points,p.kit.points],[level,level]);
    assert.equal(p.ranks[0],[1,5,10,15,20].filter(l=>l<=level).length,'basic at '+level);
    assert.equal(rankOf(p,9),[0,1,3,5,8,10][[10,12,15,18,20].filter(l=>l<=level).length],'extra at '+level);
    // Thiên Vương Chiến Ý has 20 ranks, Huyết Chiến has 10.
    assert.deepEqual([rankOf(p,4),rankOf(p,7)],[level>=4?1:0,level>=6?1:0]);
    assert.equal(rankOf(p,5),level>=6?1:0);
  }
  assert.deepEqual(of('level').map(e=>[e.id,e.level,e.points]),Array.from({length:19},(_,k)=>['solo',k+2,1]));
  // Nineteen levels and one point more fill all five places.
  for(const place of PLACES)for(let n=1;n<battle.RANKS;n++)assert.ok(b.rank(place),place+n);
  assert.deepEqual([p.points,p.kit.points],[0,0]);
  for(const i of [6,4,8,10,5,7,9])assert.equal(rankOf(p,i),topRank(i),'skill '+i);
});

test('a point is spent only on an open place with room, and a higher maximum adds its difference',()=>{
  const {p,rank,grow,of,forget}=ground({school:1,set:'spear'});
  assert.ok(rank('main1'));
  assert.deepEqual([p.kit.ranks.main1,p.points,rankOf(p,6),p.heaven[2]],[2,0,5,5]);
  forget();
  for(const place of ['main1','main2','nothing','toString',undefined])assert.equal(rank(place),false,String(place));
  assert.equal(of('refused').length,5);
  assert.deepEqual([p.kit.ranks.main1,p.points],[2,0]);
  grow(6);
  p.hp=10;p.mp=10;
  const was=stats(p);
  assert.ok(rank('inner'));
  const now=stats(p);
  assert.ok(now.hp>was.hp);
  assert.deepEqual([p.hp,p.mp],[10+now.hp-was.hp,10+now.mp-was.mp]);
  // A level refills nothing either, and one who is down stays at no health.
  p.hp=10;
  const before=stats(p).hp;
  grow(7);
  assert.equal(p.hp,10+stats(p).hp-before);
  p.hp=0;p.down=3;grow(8);
  assert.equal(p.hp,0);
});

test('spending by itself fills main1 first, then main3, main4, inner and main2',()=>{
  const {p,auto,grow}=ground({school:5,set:'one'});
  assert.ok(auto(true));
  assert.deepEqual([p.kit.auto,p.kit.ranks.main1,p.points],[true,2,0]);
  const at=level=>{grow(level);return PLACES.map(k=>p.kit.ranks[k])};
  // In the order main1, main2, main3, main4, inner.
  assert.deepEqual(at(4),[5,1,0,0,0]);
  assert.deepEqual(at(5),[5,2,0,0,0]);
  assert.deepEqual(at(8),[5,2,2,0,3]);
  assert.deepEqual(at(12),[5,2,5,2,3]);
  assert.deepEqual(at(17),[5,2,5,5,5]);
  assert.deepEqual(at(20),[5,5,5,5,5]);
  assert.deepEqual([p.points,p.kit.points],[0,0]);
  const other=ground({school:5,set:'one'});
  other.grow(9);
  assert.deepEqual([other.p.points,other.p.kit.ranks.main1],[9,1]);
  assert.ok(other.auto());
  assert.deepEqual([...PLACES.map(k=>other.p.kit.ranks[k]),other.p.points],[5,1,5,0,2,0]);
  assert.ok(other.auto(false));
  other.grow(10);
  assert.equal(other.p.points,1);
  // The spear raises the inner art right after main1.
  const spear=ground();
  spear.auto(true);spear.grow(8);
  assert.deepEqual(PLACES.map(k=>spear.p.kit.ranks[k]),[5,2,1,0,4]);
  // Without a kit there is nothing to spend on.
  const plain=ground({school:null});
  assert.equal(plain.auto(true),false);
  assert.equal(plain.rank('main1'),false);
});

test('one road of waves 1 to 9 gives enough for level 20 with about 15% to spare',()=>{
  const waves=[{bandit:20},{bandit:35},{bandit:35,runner:10},{bandit:50,runner:10},{bandit:46,runner:10,'war-general':1,'shield-guard':4},
    {bandit:44,runner:20,breaker:2,'shield-guard':4,'archer-raider':2},{runner:60},{bandit:48,breaker:7,'shield-guard':6,'archer-raider':4,drummer:2},
    {bandit:96,runner:30,breaker:4,'war-general':1,'shield-guard':6,'archer-raider':6,drummer:2}];
  const all=waves.flatMap(w=>Object.entries(w)).reduce((n,[kind,count])=>n+count*EXP[kind],0);
  const used=Array.from({length:19},(_,k)=>battle.need(k+1)).reduce((a,b)=>a+b,0);
  assert.ok(used<=all&&(all-used)/all>.1&&(all-used)/all<.2,all+' '+used);
  const {p,game,grow}=ground();
  assert.deepEqual(battle.next(p),{xp:0,need:battle.need(1)});
  grow(20);
  for(let n=0;n<100;n++)battle.earn(game,{kind:'breaker'});
  assert.deepEqual([p.level,p.xp,p.points],[20,0,20]);
  assert.deepEqual(battle.next(p),{xp:battle.need(19),need:battle.need(19)});
});

test('every raider that falls pays every battle hero, whoever felled it',()=>{
  const {game,p,foe}=ground();
  const other=game.add('two',training.hero()),third=game.add('three',training.hero());
  battle.begin(game,third,{school:5,set:'rain'});
  const [xp,level]=[other.xp,other.level];
  // By a soldier or a tower, far from every hero.
  game.siege.smite(foe(900,0,5),50,'tower');
  assert.deepEqual([p.xp,third.xp,other.xp,other.level],[monsters.bandit.exp,monsters.bandit.exp,xp,level]);
  const m=foe(20,0,5);
  game.hurt(p,m,50);game.hurt(p,m,50);
  assert.deepEqual([p.xp,third.xp],[2*monsters.bandit.exp,2*monsters.bandit.exp]);
  // The adventure's experience is not the battle's, even for a beast of the adventure.
  const coins=p.coins;
  game.hurt(p,foe(20,0,5,'fox'),50);
  assert.deepEqual([p.level,p.xp,p.points,p.coins],[1,2*monsters.bandit.exp,1,coins+monsters.fox.coins]);
});

test('a battle hero keeps discipline, keys and levels, and C is the fifth key',()=>{
  const {game,p,forget,of}=ground({school:1,set:'spear'});
  const was=JSON.stringify([p.school,p.form,p.binds,p.heaven,p.points]);
  game.cheats=true;forget();
  for(const a of [{type:'school',i:5},{type:'form',i:1},{type:'bind',i:0,slot:1},{type:'rank',i:6}])game.command(p,a);
  assert.equal(of('refused').length,4);
  for(const what of ['points','level','max','reset'])game.command(p,{type:'dev',what});
  assert.equal(JSON.stringify([p.school,p.form,p.binds,p.heaven,p.points]),was);
  assert.equal(p.level,1);
  forget();
  for(const i of [1,2,3,4])game.command(p,{type:'skill',i});
  assert.deepEqual(of('locked').map(e=>e.level),[4,8,12,10]);
});

test('by itself only the basic attack goes; the keys cast, and training starts with R',()=>{
  const {game,p,foe,advance,of,forget,grow}=ground({school:5,set:'one'});
  const m=foe(60);
  game.command(p,{type:'target',i:m.id});
  advance(60);
  assert.deepEqual([...new Set(of('cast').map(e=>e.i))],[0]);
  forget();advance(10);
  game.command(p,{type:'skill',i:0});
  advance(20);
  assert.ok(of('cast').some(e=>e.i===19));
  grow(20);
  p.attack=0;p.cd=p.cd.map(()=>0);p.mp=stats(p).mp;
  forget();
  game.command(p,{type:'auto'});
  advance(1);
  assert.deepEqual(of('cast').map(e=>e.i),[24]);
  advance(10);
  assert.equal(of('cast')[1].i,39);
});

function storm(level=10) {
  const b=ground({school:5,set:'rain'});
  b.grow(level);
  b.p.mp=stats(b.p).mp;
  return b;
}
// Casts it, and tells the steps on which its strikes came.
function cast(b,steps=40,each) {
  const at=[];
  b.forget();
  b.game.command(b.p,{type:'skill',i:4});
  let n=0;
  b.advance(steps,i=>{
    for(const e of b.of('storm').slice(n)){at.push(i+1);n++}
    each?.(i);
  });
  return at;
}

test('Kiếm Khí Tung Hoành strikes one foe eight times and then once hard',()=>{
  const skill=arcane[39];
  assert.ok(Math.abs(skill.strikes*skill.power+skill.last-9)<1e-9);
  assert.deepEqual([skill.max,skill.cd,skill.mp,skill.reach],[10,14,50,150]);
  const b=storm(),{p,foe,of}=b;
  assert.equal(skillOf(p,39),skill);
  assert.deepEqual([rankOf(p,39),topRank(39),openLevel(p,39)],[1,10,10]);
  const far=foe(130),near=foe(60),other=foe(70,20);
  p.focus=far.id;
  const mp=p.mp;
  const at=cast(b);
  const [told]=of('cast');
  assert.deepEqual([told.i,told.school,told.target,told.tx,told.ty],[39,5,far.id,far.x,far.y]);
  assert.ok(p.cd[39]>11&&p.mp<mp);
  // At .3 + .13n seconds and at 1.7, in steps of a twentieth.
  const times=[...Array.from({length:8},(_,n)=>.3+.13*n),1.7].map(t=>Math.ceil((t-.001)/dt));
  assert.deepEqual(at,times);
  assert.deepEqual(of('storm').map(e=>[e.id,e.n,e.target,e.last]),Array.from({length:9},(_,n)=>['solo',n,far.id,n===8]));
  assert.ok(far.hp<far.max&&near.hp===near.max&&other.hp===other.max);
  assert.deepEqual(p.dragons,[]);
  // With nobody chosen it takes the nearest.
  p.cd[39]=0;p.mp=stats(p).mp;p.focus=null;
  cast(b,1);
  assert.equal(of('cast')[0].target,near.id);
});

test('the strikes follow the foe, go on to one close by where it fell, or are lost',()=>{
  let b=storm();
  const moved=b.foe(100);
  cast(b,40,i=>{if(i===10){moved.x+=90;moved.y+=30}});
  const last=b.of('storm').at(-1);
  assert.deepEqual([b.of('storm').length,last.x,last.y],[9,moved.x,moved.y]);

  b=storm();
  const first=b.foe(100,0,1),close=b.foe(150,0),farther=b.foe(175,0);
  cast(b);
  assert.deepEqual(b.of('storm').map(e=>e.target),[first.id,...Array(8).fill(close.id)]);
  assert.ok(close.hp<close.max&&farther.hp===farther.max);

  b=storm();
  b.foe(100,0,1);
  const away=b.foe(170);
  cast(b);
  assert.equal(b.of('storm').length,1);
  assert.equal(away.hp,away.max);
  assert.deepEqual(b.p.dragons,[]);

  // A fall ends it.
  b=storm();
  const m=b.foe(100);
  cast(b,8,i=>{if(i===6)b.game.wound(b.p,1e9)});
  b.advance(30);
  assert.equal(b.of('storm').length,1);
  assert.ok(m.hp>0);
});

test('nobody but a battle hero of Võ Đang has the skill, and it needs a foe in reach',()=>{
  const b=storm(),{game,p,of,forget,foe}=b;
  foe(400);
  const mp=p.mp;
  forget();
  game.command(p,{type:'skill',i:4});
  assert.equal(of('aimless').length,1);
  assert.deepEqual([p.mp,p.cd[39]],[mp,0]);
  const plain=ground({school:null}).p;
  plain.school=5;
  assert.equal(skillOf(plain,39),undefined);
  assert.equal(rankOf(plain,39),0);
  assert.ok(!bindsOf(plain).includes(39));
  const spear=ground({school:1,set:'spear'}).p;
  assert.notEqual(skillOf(spear,39),arcane[39]);
  assert.ok(!swords.includes(arcane[39])&&!heaven.includes(arcane[39]));
});

test('the weapon improvement raises attack, and neither it nor the kit is ever saved',()=>{
  const {game,p,order,grow}=ground({school:5,set:'one'});
  const bare=stats(p).atk;
  for(const edge of [1,3,5]) {
    p.edge=edge;
    assert.ok(Math.abs(stats(p).atk-bare*(1+.1*edge))<1.5,'edge '+edge);
  }
  p.edge=0;
  assert.equal(stats(p).atk,bare);
  p.edge=2;grow(12);
  const kept=save(p);
  assert.ok(!('kit' in kept)&&!('edge' in kept));
  const back=new Game(1,maps.ferry).add('again',kept);
  assert.ok(!back.kit&&!back.edge&&back.school===5);
  // Restarting the battle brings him back to level 1 with the same set.
  p.potions=0;p.coins=900;p.hp=1;
  order('restart');
  assert.deepEqual([p.level,p.points,p.edge,p.potions,p.coins,p.hp],[1,1,0,5,newHero().coins,stats(p).hp]);
  assert.deepEqual([p.kit.set,p.kit.ranks.main1,rankOf(p,24),game.siege.phase],['one',1,0,'ready']);
});

test('the training ground sets a battle hero by the battle rules',()=>{
  const {game,p,of,forget}=ground({school:1,set:'spear',map:maps.training});
  game.cheats=true;
  const dev=(what,more={})=>game.command(p,{type:'dev',what,...more});
  dev('setlevel',{n:12});
  assert.deepEqual([p.level,p.points,...PLACES.map(k=>p.kit.ranks[k])],[12,12,1,1,1,1,1]);
  assert.deepEqual([p.hp,p.mp],[stats(p).hp,stats(p).mp]);
  dev('setlevel',{n:3});
  assert.deepEqual([p.level,p.points,...PLACES.map(k=>p.kit.ranks[k])],[3,3,1,0,0,0,0]);
  forget();
  dev('setlevel',{n:21});dev('school',{i:5});
  assert.equal(of('refused').length,2);
  assert.deepEqual([p.level,p.school],[3,1]);
  dev('setpoints',{n:2});
  assert.deepEqual([p.points,p.kit.points],[2,2]);
  dev('master');
  assert.deepEqual([p.level,p.points,...PLACES.map(k=>p.kit.ranks[k])],[20,0,5,5,5,5,5]);
  assert.equal(rankOf(p,9),10);
});

test('the boss scene puts the hero before the overlord and twelve bandits',()=>{
  // Until units.js and the catalog have him.
  monsters.overlord??={name:['Thiết Giáp Bá Vương','Ironclad Overlord'],hp:960000,atk:45,speed:34,level:1,body:14,sight:120,stand:40,blow:56,
    large:true,immune:true,behavior:'march'};
  Object.assign(catalog.find(e=>e.id==='overlord'),{ready:true,kind:'overlord'});
  assert.ok(training.scenes.find(s=>s.id==='boss-1').ready);
  assert.ok(!training.scenes.find(s=>s.id==='boss-2').ready);
  const {game,p}=ground({school:null,map:maps.training});
  game.cheats=true;
  game.command(p,{type:'dev',what:'scene',id:'boss-1'});
  assert.deepEqual(game.enemies.map(m=>m.kind),['overlord',...Array(12).fill('bandit')]);
  assert.ok(game.enemies.every(m=>m.behavior==='march'&&maps.training.open(m.x,m.y)));
  assert.ok(maps.training.open(p.x,p.y));
});

// Thương Thiên Nhẫn. With every draw at one half a blow is never critical and never varies.
function flameSpear(level=20,auto=true) {
  const b=ground({school:3,set:'fire'});
  b.grow(level);
  b.auto(auto);
  b.p.mp=stats(b.p).mp;
  b.game.random=()=>.5;
  b.ready=()=>{b.p.cd=b.p.cd.map(()=>0);b.p.attack=0;b.p.mp=stats(b.p).mp;b.p.hp=stats(b.p).hp};
  b.key=slot=>b.game.command(b.p,{type:'skill',i:slot});
  return b;
}

test('the flame spear has one set: opening levels and five keys',()=>{
  const {p,grow}=ground({school:3,set:'fire'});
  assert.deepEqual(battle.kits[3].map(k=>k.id),['fire']);
  assert.deepEqual(bindsOf(p),[1,2,37,96,38]);
  assert.deepEqual([...bindsOf(p),35,36].map(i=>openLevel(p,i)),[1,4,8,12,10,6,6]);
  assert.deepEqual(bindsOf(p).map(i=>skillOf(p,i).name[0]),['Thôi Sơn Điền Hải','Hỏa Liên Phần Hoa','Liệt Hỏa Phần Tâm','Thương Thiên Kiếm Vũ','Xích Diễm Hộ Thể']);
  for(let level=1;level<=20;level++) {
    grow(level);
    const open=[1,2,37,96,38,35,36].filter(i=>rankOf(p,i)>0);
    assert.deepEqual(open,[1,2,37,96,38,35,36].filter(i=>openLevel(p,i)<=level),'level '+level);
    assert.equal(rankOf(p,38),[0,1,3,5,8,10][[10,12,15,18,20].filter(l=>l<=level).length],'coat at '+level);
  }
});

test('points go main1, main3, main4, inner, main2, and the five ranks are used as they are',()=>{
  const {p,auto,grow,rank}=ground({school:3,set:'fire'});
  auto(true);
  const at=level=>{grow(level);return PLACES.map(k=>p.kit.ranks[k])};
  // In the order main1, main2, main3, main4, inner.
  assert.deepEqual(at(8),[5,2,2,0,3]);
  assert.deepEqual(at(12),[5,2,5,2,3]);
  assert.deepEqual(at(20),[5,5,5,5,5]);
  assert.deepEqual([1,2,37,96,35,36].map(i=>rankOf(p,i)),[5,5,5,5,5,5]);
  assert.equal(rank('inner'),false);
  const other=ground({school:3,set:'fire'});
  other.grow(4);
  assert.ok(other.rank('main2')&&other.rank('main1'));
  assert.deepEqual([1,2,37,96].map(i=>rankOf(other.p,i)),[2,2,0,0]);
  assert.deepEqual(other.p.ranks.slice(1),[2,2,1]);
});

test('E and R are cast in one battle, each with its own cooldown, mana and damage',()=>{
  const b=flameSpear(20,false),{p,foe,of,forget,key,advance,rank}=b,{forms}=VK;
  const spear=foe(100),beside=foe(130);
  p.focus=spear.id;
  assert.ok(rank('main3')&&rank('main4')&&rank('main4')&&rank('main4'));
  assert.deepEqual([rankOf(p,37),rankOf(p,96)],[2,4]);
  const harm=Math.round(stats(p).atk*forms[1].power*1.18);
  p.mp=190;forget();
  // E: Liệt Hỏa Phần Tâm on one foe.
  key(2);
  assert.deepEqual([p.mp,p.cd[37],p.cd[96]],[100,14,0]);
  assert.equal(spear.max-spear.hp,harm);
  assert.equal(beside.hp,beside.max);
  assert.deepEqual([spear.sear,spear.searBy,spear.burn,spear.burnHarm],[4,forms[1].sear,4,Math.round(stats(p).atk*.3)]);
  assert.deepEqual(of('cast').map(e=>[e.i,e.form,e.school,e.tx]),[[3,1,3,spear.x]]);
  advance(5);forget();
  key(3);
  assert.deepEqual([p.cd[96],Math.round(p.cd[37]*100)/100,Math.round(p.mp)],[15,13.75,1]);
  assert.deepEqual(of('cast').map(e=>[e.i,e.spell]),[[96,96]]);
  // Too little mana for either now.
  advance(5);p.cd[96]=p.cd[37]=0;forget();
  advance(40);key(2);key(3);
  assert.deepEqual([p.cd[96],p.cd[37]],[0,0]);
});

// Thương Thiên Kiếm Vũ, which has the place of Ma Diễm Phá Không in a battle.
const blows=(b,m,steps=40)=>{
  const out=[];let hp=m.hp;
  b.advance(steps,i=>{if(m.hp<hp)out.push([i+1,hp-m.hp]);hp=m.hp});
  return out;
};
test('the lance storm strikes with five ranks and a dragon lance, for what Ma Diễm Phá Không dealt',()=>{
  const {volley}=VK,b=flameSpear(20),{p,foe,key,of}=b,skill=arcane[96],atk=stats(p).atk;
  const m=foe(120),beside=foe(150,40),wide=foe(120,110),behind=foe(-60),far=foe(300);
  p.focus=m.id;b.ready();key(3);
  const seen=blows(b,m);
  assert.equal(seen.length,volley.waves+1);
  assert.deepEqual(seen.map(([,n])=>n),[...Array(5).fill(Math.round(atk*skill.power*1.72)),Math.round(atk*skill.last*1.72)]);
  // Every blow falls on the step at which its lances get there.
  for(let n=0;n<volley.waves;n++) {
    const at=seen[n][0]*dt;
    assert.ok(volley.front(n,at)>=119&&volley.front(n,at-dt)<120,'rank '+n);
  }
  assert.ok(Math.abs(seen[5][0]*dt-volley.lands)<1e-6);
  const total=seen.reduce((n,[,h])=>n+h,0),was=atk*VK.forms[0].power*1.72;
  assert.ok(Math.abs(total-was)<=6,total+' '+was);
  assert.equal(m.max-m.hp-total,0);
  assert.ok(beside.hp<beside.max&&beside.sear>0);
  assert.deepEqual([wide,behind,far].map(o=>o.hp),[1e6,1e6,1e6]);
  assert.deepEqual(['cast','loose','lance','blow'].map(k=>of(k).filter(e=>e.spell===96).length),[1,1,1,1]);
  assert.deepEqual(p.spells,[]);
});

test('the dragon lance sears and burns, and goes on to another when its foe has fallen',()=>{
  const b=flameSpear(20),{p,foe,key,of,advance}=b,first=foe(60),next=foe(190);
  first.hp=first.max=1;first.once=false;
  p.focus=first.id;b.ready();key(3);
  advance(37);
  assert.ok(!(first.hp>0));
  const [lance]=of('lance');
  assert.deepEqual([lance.tx,lance.ty],[next.x,next.y]);
  assert.ok(next.sear>3.8&&next.burn>3.8&&next.burnBy===p.id);
  assert.equal(next.searBy,arcane[96].sear);
});

test('the lance storm ends with a fall, holds other blows back and tells a crowd in one event',()=>{
  const b=flameSpear(20),{p,game,foe,key,of,advance,forget}=b;
  for(let i=0;i<60;i++)foe(70+i%10*12,-50+Math.floor(i/10)*20);
  b.ready();key(3);advance(12);
  key(0);advance(8);
  assert.equal(of('cast').filter(e=>e.i===1).length,0);
  assert.ok(of('pierce').length>0&&of('pierce').every(e=>e.hits.length<=15));
  forget();game.wound(p,1e9);
  assert.deepEqual(p.spells,[]);
  advance(30);
  assert.equal(of('blow').length+of('lance').length,0);
});

test('Soul reaver drinks by the rank of the inner art, not by the level',()=>{
  const b=flameSpear(5),{p,foe,game,grow}=b,m=foe(60);
  const drunk=()=>{p.hp=10;game.hurt(p,m,1000);return p.hp-10};
  assert.deepEqual([p.kit.ranks.inner,drunk()],[0,0]);
  grow(20);
  for(const [rank,share] of [[1,.02],[2,.025],[3,.03],[4,.035],[5,.04]]) {
    p.kit.ranks.inner=rank;
    assert.ok(Math.abs(drunk()-1000*share)<1e-9,'rank '+rank);
  }
});

test('the lotus stays, bursts and stuns only from the third rank of the inner art',()=>{
  const {bloom}=VK,cast=rank=>{
    const b=flameSpear(20),{p,game,foe,advance,of,key}=b,m=foe(50);
    p.kit.ranks.inner=rank;b.ready();
    key(1);
    const stays=game.lotuses.length;
    advance(bloom.time/dt+1);
    return [stays,of('lotus').length,of('burst').length,m.stun>0];
  };
  for(const rank of [0,1,2])assert.deepEqual(cast(rank),[0,0,0,false],'rank '+rank);
  for(const rank of [3,5])assert.deepEqual(cast(rank),[1,1,1,true],'rank '+rank);
});

test('the coat of fire takes a share of every wound, the stomp among them, by its rank',()=>{
  const b=flameSpear(20),{p,game,foe,key,advance}=b;
  const share=VK.gift.coat;
  assert.deepEqual([1,10].map(r=>Math.round(share(r)*100)),[18,30]);
  const skill=arcane[38];
  assert.deepEqual([skill.mp,skill.cd,skill.time,skill.max,skill.reach],[45,30,8,10,60]);
  const taken=hit=>{p.hp=stats(p).hp;const was=p.hp;hit();return was-p.hp};
  const plain=()=>taken(()=>game.wound(p,200));
  assert.equal(plain(),200);
  const mp=p.mp;
  key(4);
  assert.deepEqual([p.coat,p.cd[38],p.mp],[8,30,mp-45]);
  assert.equal(plain(),Math.round(200*.7));
  // A raider's blow and the boss's stomp come the same way.
  const boss=foe(50,0,1e6,'overlord');
  const stomp=()=>taken(()=>game.siege.quake(boss,monsters.overlord.stomp));
  const covered=stomp(),full=monsters.overlord.stomp.harm-stats(p).def;
  assert.equal(covered,Math.round(full*.7));
  game.frozen=false;
  const bandit=game.spawn('bandit',{x:p.x+20,y:p.y},{behavior:'march'});
  bandit.charge=.05;game.enemyStep(bandit);
  assert.ok(p.hp<stats(p).hp);
  p.coat=0;
  assert.equal(stomp(),full);
  // At the battle's first rank of the extra skill it takes 18%.
  const young=flameSpear(10);
  young.key(4);
  assert.equal(young.p.coatRank,1);
  young.p.hp=200;young.game.wound(young.p,100);
  assert.equal(young.p.hp,118);
  advance(1);
});

test('the coat burns those close by once a second, and ends with its time',()=>{
  const b=flameSpear(20),{p,foe,key,advance,of,forget}=b,skill=arcane[38];
  const near=foe(50),far=foe(skill.reach+12);
  forget();
  // Nothing to aim at is needed.
  key(4);
  assert.deepEqual(of('cast').map(e=>[e.i,e.school]),[[38,3]]);
  // Keep him from swinging, so that only the coat hurts.
  const still=steps=>advance(steps,()=>{p.attack=1});
  p.attack=1;forget();
  still(19);
  assert.equal(near.hp,near.max);
  still(1);
  const tick=Math.round(stats(p).atk*skill.burn);
  assert.equal(near.max-near.hp,tick);
  still(skill.time/dt-20);
  assert.equal(near.max-near.hp,8*tick);
  assert.equal(far.hp,far.max);
  assert.equal(p.coat,0);
  still(40);
  assert.equal(near.max-near.hp,8*tick);
  // The inner art drinks from the burning too.
  b.ready();p.hp=10;key(4);still(20);
  assert.ok(p.hp>10+tick*.04);
  assert.equal(of('mana').length,0);
});

test('the coat ends with a fall and a new battle, and is never saved',()=>{
  const b=flameSpear(20),{p,game,key,order,foe,advance}=b;
  assert.ok(!('coat' in newHero()));
  key(4);
  for(const k of ['coat','coatRank','coatNext'])assert.ok(!(k in save(p)),k);
  assert.ok(!('kit' in save(p)));
  // A blow that fells him ends it at once.
  game.wound(p,1e9);
  assert.deepEqual([p.coat,p.down>0],[0,true]);
  const m=foe(30);
  advance(200);
  assert.equal(m.hp,m.max);
  b.ready();key(4);
  assert.ok(p.coat>0);
  order('restart');
  assert.deepEqual([p.coat,p.cd[38],p.level],[0,0,1]);
  assert.equal(order('begin',{school:3,set:'fire',roads:1}),undefined);
  assert.equal(p.coat,0);
  // Without the level it is not there yet.
  b.forget();key(4);
  assert.deepEqual([b.of('locked').map(e=>e.level),p.coat],[[10],0]);
});

test('by training the flame spear starts with R, C and E',()=>{
  const b=flameSpear(20),{p,game,foe,advance,of,forget}=b,m=foe(50);
  p.focus=null;p.endless=true;forget();
  game.command(p,{type:'auto'});
  // The storm holds the others back until its dragon lance is let go.
  advance(46);
  assert.deepEqual(of('cast').slice(0,3).map(e=>[e.i,e.form]),[[96,undefined],[38,undefined],[3,1]]);
  assert.ok(m.hp<m.max&&p.coat>0&&p.cd[37]>0);
});

test('the adventure keeps its flame spear: drain at 3, the lotus at 12, a chosen form and its save',()=>{
  const game=new Game(5,maps.training),p=game.add('a',{...newHero(),school:3,level:15,hp:100,mp:300});
  game.frozen=true;game.random=()=>.5;
  const m=game.spawn('bandit',{x:p.x+60,y:p.y},{behavior:'hold',max:1e6,once:true});
  const drunk=()=>{p.hp=10;game.hurt(p,m,100);return p.hp-10};
  assert.equal(drunk(),4);
  p.level=2;assert.equal(drunk(),0);
  p.level=15;
  assert.deepEqual(bindsOf(p),[0,1,2,3]);
  for(const i of [35,36,37,38,96])assert.deepEqual([skillOf(p,i),rankOf(p,i)],[undefined,0],'skill '+i);
  assert.equal(openLevel(p,3),15);
  for(const [level,lotuses] of [[11,0],[12,1]]) {
    p.level=level;p.cd=p.cd.map(()=>0);p.attack=0;p.mp=stats(p).mp;game.lotuses=[];
    game.command(p,{type:'skill',i:2});
    assert.equal(game.lotuses.length,lotuses,'level '+level);
  }
  p.level=15;p.form=1;p.cd=p.cd.map(()=>0);p.attack=0;p.mp=300;game.events.length=0;m.hp=m.max;m.sear=0;
  game.command(p,{type:'skill',i:3});
  assert.deepEqual(game.events.filter(e=>e.type==='cast').map(e=>[e.i,e.form]),[[3,1]]);
  assert.equal(p.cd[3],14);
  const kept=save(p);
  assert.equal(kept.form,1);
  assert.ok(!('coat' in kept)&&!('coat' in p));
  game.wound(p,1e9);
  assert.ok(!('coat' in p));
});

test('Nhân Kiếm ground waves travel, widen and share one hit per swing with the close crescent',()=>{
  const {p,game,grow,foe,advance,of}=ground({school:5,set:'one'});
  grow(20);
  p.y=820;
  const near=foe(105),middle=foe(210),edge=foe(360),wide=foe(210,-120),behind=foe(-180),far=foe(380);
  const count=m=>of('slash').filter(e=>e.marks.some(f=>f.id===m.id)).length;
  p.focus=edge.id;
  game.command(p,{type:'skill',i:3});
  assert.equal(of('cast')[0].i,24);
  advance(16);
  assert.equal(count(near),1);
  assert.equal(count(middle),0);
  advance(7);
  assert.equal(count(middle),1);
  advance(35);
  assert.deepEqual([near,middle,edge,wide,behind,far].map(count),[3,3,1,0,0,0]);
  assert.equal(of('slash').filter(e=>e.wave).length,3);
  assert.equal(p.dragons.length,0);
  assert.ok(edge.hp<1e6);
  assert.equal(wide.hp,1e6);
});

test('a released Qi wave keeps its origin and diagonal aim when the hero moves',()=>{
  const {p,game,grow,foe,advance,of}=ground({school:5,set:'one'});
  grow(20);
  p.y=825;
  const target=foe(150,-150),other=foe(200);
  p.focus=target.id;
  game.command(p,{type:'skill',i:3});
  assert.equal(of('cast')[0].angle,-Math.PI/4);
  advance(16);
  p.y-=170;
  advance(8);
  assert.ok(target.hp<1e6);
  assert.equal(other.hp,1e6);
});

test('a distant hero kill pays both purses once, while a tower pays only the defense fund',()=>{
  const {game,p,foe}=ground({school:5,set:'one'});
  const {defense}=game.siege,coins=p.coins,silver=defense.silver;
  const m=foe(250,0,1,'runner');
  game.hurt(p,m,100);
  game.kill(m,p);
  assert.deepEqual([p.coins,defense.silver],[coins+8,silver+8]);
  game.siege.smite(foe(30,0,1),100,'tower');
  assert.deepEqual([p.coins,defense.silver],[coins+8,silver+13]);
});
