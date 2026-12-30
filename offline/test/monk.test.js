'use strict';
// Thiếu Lâm in battle: its set, the skills it already had, Kim Chung Tráo, Sư Tử Hống and
// Như Lai Thần Chưởng.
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
require('../src/siege/kits/monk.js');
require('../src/siege/defense.js');
require('../src/siege/siege.js');
require('../src/siege/catalog.js');
require('../src/siege/training.js');

const {Game,maps,monsters,training,battle,arcane,sects,gift,openLevel,stats,save,skillOf,rankOf,bindsOf,dist,gap,dt}=VK;
monsters.bandit.exp??=10;

function ground({seed=5}={}) {
  const game=new Game(seed,maps.gates,{roads:1}),p=game.add('solo',training.hero()),seen=[];
  const collect=()=>{seen.push(...game.events);game.events.length=0};
  const order=(what,more={})=>game.command(p,{type:'siege',what,...more});
  const begin=()=>order('begin',{school:6,set:'bell',roads:1});
  begin();
  const advance=(n,each)=>{for(let i=0;i<n;i++){game.step();collect();each?.(i)}};
  const of=type=>{collect();return seen.filter(e=>e.type===type)};
  const forget=()=>{game.events.length=0;seen.length=0};
  // A foe that stands where it is put and does nothing.
  const foe=(dx,dy=0,hp=1e6,kind='bandit')=>{
    game.frozen=true;
    return game.spawn(kind,{x:p.x+dx,y:p.y+dy},{behavior:'hold',max:hp,once:true});
  };
  const ready=()=>{p.cd=p.cd.map(()=>0);p.attack=0;p.mp=stats(p).mp};
  const cast=slot=>{ready();game.command(p,{type:'skill',i:slot})};
  // Soldiers bought for the post nearest the Hall.
  const soldiers=()=>{
    game.siege.defense.silver=1e5;
    order('build',{item:'squad-infantry',road:game.siege.roads.findIndex(r=>r.open),post:0});
    return game.siege.defense.allies;
  };
  return {game,p,order,begin,advance,of,forget,foe,cast,ready,soldiers};
}
// No chance in the damage: no critical hit and a middle roll.
const steady=game=>{game.random=()=>.5};
const near=(a,b,slack=1e-9)=>assert.ok(Math.abs(a-b)<=slack,a+' is not '+b);
// The level at which a skill that takes points can reach battle rank 1 or 5.
const atRank=(b,rank)=>rank===1?battle.setLevel(b.p,12):battle.master(b.p);

test('the set: five keys, opening levels, and both passives follow the rank of the inner art',()=>{
  const b=ground(),{p}=b;
  const [kit]=battle.kits[6];
  assert.equal(battle.kits[6].length,1);
  assert.deepEqual([kit.id,kit.name,kit.main,kit.inner,kit.extra],['bell',['Kim Chung','Golden bell'],[40,90,42,92],[41,43],91]);
  assert.equal(kit.line.length,2);
  assert.deepEqual(bindsOf(p),[40,90,42,92,91]);
  assert.deepEqual([40,90,42,92,41,43,91].map(i=>openLevel(p,i)),[1,4,8,12,6,6,10]);
  assert.deepEqual([40,90,42,92,41,43,91].map(i=>rankOf(p,i)),[1,0,0,0,0,0,0]);
  battle.setLevel(p,6);
  for(let rank=1;rank<=5;rank++) {
    p.kit.ranks.inner=rank;
    battle.setPoints(p,0);
    const real=[1,3,5,8,10][rank-1];
    assert.deepEqual([rankOf(p,41),rankOf(p,43)],[real,real]);
    const bare={...p,arts:{...p.arts,monk:[1,0,0,0]}},more=gift.formless(real);
    near(stats(p).atk,stats(bare).atk*(1+more.atk),2);
    near(stats(p).hp,stats(bare).hp*(1+more.hp),2);
    assert.equal(stats(p).def,stats(bare).def+more.def);
    near(stats(p).crit,stats(bare).crit+gift.madDemon(real).crit);
    // Every skill of the five keys comes back sooner, the three of the battle's own too.
    battle.setLevel(p,20);p.kit.ranks={main1:1,main2:1,main3:1,main4:1,inner:rank};battle.setPoints(p,0);
    const short=1-gift.madDemon(real).cdr;
    for(const [slot,i] of [[0,40],[1,90],[2,42],[3,92],[4,91]]) {
      b.cast(slot);
      near(p.cd[i],skillOf(p,i).cd*short);
    }
    battle.setLevel(p,6);
  }
  battle.master(p);
  assert.deepEqual(p.arts.monk,[20,10,10,10]);
  assert.deepEqual([90,91,92].map(i=>rankOf(p,i)),[10,10,10]);
  for(const i of [90,91,92])assert.equal(skillOf(p,i),arcane[i]);
  for(const i of [40,42])assert.equal(skillOf(p,i),sects[6].skills[i-40]);
});

test('without the inner art nothing shortens the three new skills',()=>{
  const b=ground(),{p}=b;
  battle.setLevel(p,4);
  b.cast(1);
  assert.equal(p.cd[90],30);
});

test('Q and E of the discipline cast in battle and work on raiders',()=>{
  const b=ground(),{p,game,cast,advance,foe,of}=b;
  battle.master(p);
  const m=foe(70);
  b.forget();cast(0);
  assert.equal(p.mp,stats(p).mp-40);
  advance(20);
  assert.equal(of('blow').filter(e=>e.i===40).length,5);
  assert.ok(m.hp<1e6);
  m.x=p.x+130;m.hp=1e6;b.forget();
  cast(2);
  assert.equal(p.mp,stats(p).mp-60);
  advance(20);
  assert.equal(of('pull').length,1);
  assert.ok(dist(p,m)<40,'dragged to him');
  assert.ok(m.hp<1e6&&m.stun>0);
});

test('Kim Chung Tráo takes 24 to 40% off every wound for ten seconds',()=>{
  for(const [rank,real,share] of [[1,1,.24],[3,5,.24+.16*4/9],[5,10,.4]]) {
    const b=ground(),{p,game,cast,advance,of}=b;
    battle.setLevel(p,20);p.kit.ranks={main1:1,main2:rank,main3:1,main4:1,inner:1};battle.setPoints(p,0);
    assert.equal(rankOf(p,90),real);
    b.forget();cast(1);
    assert.equal(p.mp,stats(p).mp-45);
    assert.equal(p.aegis,10);
    near(p.aegisBy,share);
    const [event]=of('cast');
    assert.deepEqual([event.i,event.spell,event.sect,event.k,event.follow],[90,90,'monk',3,true]);
    p.hp=stats(p).hp;
    game.wound(p,100);
    assert.equal(stats(p).hp-p.hp,Math.round(100*(1-share)));
    advance(199);
    assert.ok(p.aegis>0);
    advance(1);
    assert.equal(p.aegis,0);
    p.hp=stats(p).hp;
    game.wound(p,100);
    assert.equal(stats(p).hp-p.hp,100);
    // Not without its price.
    b.ready();p.mp=44;b.forget();
    game.command(p,{type:'skill',i:1});
    assert.equal(of('cast').length,0);
  }
  const b=ground(),{p,cast,of}=b;
  battle.setLevel(p,3);p.mp=1e3;
  cast(1);
  assert.equal(of('cast').length,0);
  assert.equal(of('locked').length,1);
});

test('Sư Tử Hống stuns those around him by rank, sparing the immune and the lately stunned',()=>{
  for(const [rank,time] of [[1,.9],[10,1.5]]) {
    const b=ground(),{p,cast,foe,of}=b;
    if(rank===1)battle.setLevel(p,10);else battle.master(p);
    assert.equal(rankOf(p,91),rank);
    const m=foe(100),elite=foe(0,60,1e6,'war-general'),far=foe(-160),boss=foe(0,-80,1e6,'overlord'),dazed=foe(-50);
    dazed.dazed=3;
    assert.ok(gap(p,far)>120);
    b.forget();cast(4);
    assert.equal(p.mp,stats(p).mp-40);
    near(m.stun,time);near(elite.stun,time);
    for(const o of [far,boss,dazed])assert.ok(!(o.stun>0));
    for(const o of [m,elite,far,boss,dazed])assert.equal(o.hp,1e6);
    const [event]=of('cast');
    assert.deepEqual([event.radius,event.far,event.cx,event.cy,event.stunned.length],[120,160,p.x,p.y,2]);
    assert.ok(!p.spells?.length);
  }
});

test('the soldiers within 160 strike 9 to 15% harder for eight seconds, with or without foes',()=>{
  for(const [rank,share] of [[1,.09],[10,.15]]) {
    const b=ground(),{p,game,cast,of,advance,soldiers}=b;
    if(rank===1)battle.setLevel(p,10);else battle.master(p);
    const men=soldiers(),[a,out,dead]=men;
    game.frozen=true;
    for(const o of men){o.x=p.x+40;o.y=p.y}
    out.x=p.x+161;dead.hp=0;
    const usual=game.siege.defense.banner(a);
    b.forget();cast(4);
    assert.equal(a.rally,8);near(a.rallyBy,share);
    near(game.siege.defense.banner(a),usual*(1+share));
    assert.ok(!out.rally&&!dead.rally);
    assert.equal(of('cast')[0].roused.length,men.length-2);
    advance(161);
    assert.ok(!(a.rally>0));
  }
});

test('auto mode keeps the roar for three foes, or one that is no common raider',()=>{
  const b=ground(),{p,game,advance,of,foe}=b;
  battle.master(p);
  const wanted=()=>arcane[91].wanted(game,p);
  assert.equal(wanted(),false);
  foe(60);foe(-60);
  assert.equal(wanted(),false);
  const third=foe(0,60);
  assert.equal(wanted(),true);
  third.x=p.x+300;third.y=p.y;
  assert.equal(wanted(),false);
  game.enemies.length=0;
  const elite=foe(60,0,1e6,'war-general');
  assert.equal(wanted(),true);
  elite.x=p.x+300;
  assert.equal(wanted(),false);
  // One common raider: everything else is cast by itself, the roar is not.
  game.enemies.length=0;
  foe(30);b.forget();
  game.command(p,{type:'auto'});
  advance(200);
  const cast=()=>new Set(of('cast').map(e=>e.i));
  for(const i of [92,42,90,40])assert.ok(cast().has(i),'casts '+i);
  assert.ok(!cast().has(91));
  foe(40,30);foe(40,-30);p.cd=p.cd.map(()=>0);p.mp=stats(p).mp;
  advance(40);
  assert.ok(cast().has(91));
  // The bell is not renewed while it stands.
  assert.ok(of('cast').filter(e=>e.i===90).length<=2);
});

test('Như Lai Thần Chưởng falls after 0.7 s on a fixed place and throws everyone in it outward',()=>{
  for(const [rank,power] of [[1,8],[10,8*1.45]]) {
    const b=ground(),{p,game,cast,advance,foe,of}=b;
    atRank(b,rank);
    assert.equal(rankOf(p,92),rank);
    const m=foe(120),side=foe(190),boss=foe(120,-40,1e6,'overlord'),out=foe(-130);
    steady(game);b.forget();
    cast(3);
    assert.equal(p.mp,stats(p).mp-80);
    near(p.cd[92],25*(1-gift.madDemon(rankOf(p,43)).cdr));
    const [event]=of('cast'),spot={x:m.x,y:m.y};
    assert.deepEqual([event.tx,event.ty,event.radius,event.sect,event.k],[spot.x,spot.y,110,'monk',3]);
    // The foe steps aside, the place stays.
    m.x+=30;
    const at={side:{x:side.x,y:side.y},m:{x:m.x,y:m.y}};
    advance(13);
    assert.equal(of('blow').length,0);
    assert.equal(side.hp,1e6);
    advance(1);
    const [blow]=of('blow');
    assert.deepEqual([blow.i,blow.x,blow.y,blow.radius],[92,spot.x,spot.y,110]);
    for(const o of [m,side,boss])near(1e6-o.hp,stats(p).atk*power*(boss===o?1-(monsters.overlord.armor||0):1),stats(p).atk*power*.01+2);
    assert.equal(out.hp,1e6);
    // Pushed about 20 px straight away from the middle.
    near(m.x-at.m.x,20,1);near(side.x-at.side.x,20,1);
    assert.deepEqual([boss.x,boss.y],[p.x+120,p.y-40]);
    assert.equal(p.spells.length,0);
  }
});

test('the palm is aimed within 150, else falls a little ahead, and a chosen foe is walked to',()=>{
  const b=ground(),{p,cast,foe,of,advance}=b;
  battle.master(p);
  const m=foe(148);
  b.forget();cast(3);
  assert.deepEqual(of('cast').map(e=>[e.tx,e.ty]),[[m.x,m.y]]);
  advance(20);
  m.x=p.x+170;m.y=p.y;b.forget();p.focus=null;p.face=1;
  cast(3);
  assert.deepEqual(of('cast').map(e=>[e.tx,e.ty]),[[p.x+90,p.y]]);
  advance(20);
  m.x=p.x+320;b.forget();
  b.game.command(p,{type:'target',i:m.id});
  cast(3);
  assert.equal(p.pending,92);
  advance(80);
  assert.ok(of('cast').some(e=>e.i===92));
});

test('falling, a new battle and the village end the bell and the palm, and nothing is saved',()=>{
  for(const end of ['fall','new','village']) {
    const b=ground(),{p,game,cast,advance,foe,of}=b;
    battle.master(p);
    const m=foe(100);
    b.forget();cast(1);advance(8);cast(3);advance(2);
    assert.equal(p.spells.length,1);
    assert.ok(p.aegis>0);
    assert.doesNotMatch(JSON.stringify(save(p)),/spells|radius|aegis|rally|"9[012]"/);
    const hp=m.hp,was=game.map.peaceful;
    if(end==='fall')game.wound(p,1e9);
    else if(end==='new')b.begin();
    else game.map.peaceful=()=>true;
    try{advance(30)}finally{game.map.peaceful=was}
    assert.equal(p.spells.length,0,end);
    assert.equal(of('blow').filter(e=>e.i===92).length,0);
    if(end!=='village')assert.equal(p.aegis,0);
    if(end!=='new')assert.equal(m.hp,hp);
  }
});

test('the panel words name the numbers of each rank',()=>{
  assert.match(arcane[90].words(1)[0],/bớt 24% /);
  assert.match(arcane[90].words(10)[1],/40% fewer/);
  assert.match(arcane[91].words(1)[0],/choáng 0\.9 giây.*thêm 9% /);
  assert.match(arcane[91].words(10)[1],/for 1\.5 seconds.*strike 15% harder/);
  assert.match(arcane[92].words(1)[0],/800% công/);
  assert.match(arcane[92].words(10)[1],/1160% attack/);
});
