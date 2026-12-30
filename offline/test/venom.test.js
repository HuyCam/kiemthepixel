'use strict';
// Ngũ Độc in battle: its set, the skills it already had, Độc Vụ Trận and Ngũ Độc Triều Tông.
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
require('../src/siege/kits/venom.js');
require('../src/siege/defense.js');
require('../src/siege/siege.js');
require('../src/siege/catalog.js');
require('../src/siege/training.js');

const {Game,maps,monsters,training,battle,arcane,sects,gift,poison,openLevel,stats,save,skillOf,rankOf,bindsOf,dist,dt}=VK;
monsters.bandit.exp??=10;

function ground({roads=1,seed=5}={}) {
  const game=new Game(seed,maps.gates,{roads}),p=game.add('solo',training.hero()),seen=[];
  const collect=()=>{seen.push(...game.events);game.events.length=0};
  const order=(what,more={})=>game.command(p,{type:'siege',what,...more});
  order('begin',{school:9,set:'five',roads});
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
  return {game,p,order,advance,of,forget,foe,cast,ready};
}
// Harm of each blow on `m`, in the order they land.
const harm=(b,m,kind)=>b.of('damage').filter(e=>e.x===m.x&&e.y===m.y&&!e.player&&e.kind===kind);
// No chance in the damage: no critical hit and a middle roll.
const steady=game=>{game.random=()=>.5};
const near=(a,b,slack)=>assert.ok(Math.abs(a-b)<=slack,a+' is not '+b);
const tick=p=>Math.round(stats(p).atk*poison.share*(1+gift.sinews(p.arts.venom[1]).venom));
// Slots of the keys.
const Q=0,W=1,E=2,R=3,C=4;

test('the set: five keys, opening levels, and attack and poison follow the rank of the inner art',()=>{
  const b=ground(),{p,game,cast,advance,foe}=b;
  const kit=battle.kits[9][0];
  assert.deepEqual([kit.id,kit.name,kit.main,kit.inner,kit.extra],['five',['Vạn Độc','Myriad poisons'],[70,73,72,32],[71],31]);
  assert.equal(kit.line.length,2);
  assert.deepEqual(bindsOf(p),[70,73,72,32,31]);
  assert.deepEqual([70,73,72,32,71,31].map(i=>openLevel(p,i)),[1,4,8,12,6,10]);
  assert.deepEqual([70,73,72,32,71,31].map(i=>rankOf(p,i)),[1,0,0,0,0,0]);
  battle.setLevel(p,6);
  const m=foe(60);
  for(let rank=1;rank<=5;rank++) {
    p.kit.ranks.inner=rank;
    battle.setPoints(p,0);
    const real=[1,3,5,8,10][rank-1],v=gift.sinews(real);
    assert.equal(rankOf(p,71),real);
    const bare={...p,arts:{...p.arts,venom:[1,0,0,0]}};
    near(stats(p).atk,stats(bare).atk*(1+v.atk),1);
    Object.assign(m,{venom:0,venomHarm:0});
    cast(Q);advance(10);
    assert.equal(m.venomHarm,Math.round(stats(p).atk*poison.share*(1+v.venom)));
  }
  battle.master(p);
  assert.deepEqual(p.arts.venom,[20,10,10,10]);
  assert.deepEqual([rankOf(p,32),rankOf(p,31)],[10,10]);
  for(const i of [31,32])assert.equal(skillOf(p,i),arcane[i]);
  assert.ok(game.enemies.includes(m));
});

test('Âm Phong Thực Cốt strikes twice, and its poison bites once a second without stacking',()=>{
  const b=ground(),{p,cast,advance,foe,of}=b;
  battle.master(p);
  const m=foe(100);
  steady(b.game);
  cast(Q);
  assert.equal(p.mp,stats(p).mp-sects[9].skills[0].mp);
  advance(16);
  assert.equal(of('blow').filter(e=>e.i===70).length,2);
  assert.equal(harm(b,m).length,2);
  assert.ok(m.venom>0);
  b.forget();
  advance(20*6);
  const bites=harm(b,m,'venom');
  assert.equal(bites.length,4);
  for(const e of bites)assert.equal(e.amount,tick(p));
  assert.equal(m.venom,0);
});

test('Hóa Cốt Miên Chưởng marks, and marked raiders are hurt as they walk',()=>{
  const b=ground(),{p,game,cast,advance,of}=b;
  battle.master(p);
  // A raider on its way to the Hall, and kept from turning on the hero by his distance.
  game.frozen=false;
  const m=game.spawn('bandit',{x:p.x+120,y:p.y},{behavior:'march',max:1e6,once:true});
  steady(game);
  cast(E);
  advance(10);
  assert.ok(m.mark>0&&m.venom>0);
  const at={x:m.x,y:m.y};
  b.forget();
  advance(60);
  assert.ok(dist(at,m)>sects[9].skills[2].markStep,'the raider walks');
  const hurts=b.of('damage').filter(e=>e.kind==='mark');
  assert.ok(hurts.length>=2,hurts.length+' hurts');
  assert.ok(hurts.every(e=>e.amount===m.markHarm));
  assert.equal(of('blow').length,0);
});

test('Lý Đại Đào Cương holds a raider and passes on a share of the wounds dealt near the effigy',()=>{
  const b=ground(),{p,game,cast,advance,foe,of}=b;
  battle.master(p);
  const chosen=foe(120),beside=game.spawn('bandit',{x:chosen.x+40,y:chosen.y},{behavior:'hold',max:1e6,once:true});
  game.command(p,{type:'target',i:chosen.id});
  steady(game);
  cast(W);
  assert.equal(p.effigy.target,chosen.id);
  assert.equal(p.effigy.share,gift.echo(10));
  assert.ok(chosen.held>0);
  assert.equal(of('effigy').length,1);
  b.forget();
  game.strike(p,beside,1);
  advance(1);
  const [wound]=harm(b,beside),[echo]=harm(b,chosen,'echo');
  assert.equal(echo.amount,Math.round(wound.amount*gift.echo(10)));
  advance(20*7);
  assert.equal(p.effigy,null);
});

test('Độc Vụ Trận lays a fog at the foe, poisons those inside by rank and slows them',()=>{
  for(const [level,rank,part] of [[10,1,.18],[15,5,.18+.12*4/9],[20,10,.3]]) {
    const b=ground(),{p,game,cast,advance,foe,of}=b;
    battle.setLevel(p,level);
    assert.equal(rankOf(p,31),rank);
    const m=foe(150),beside=game.spawn('bandit',{x:m.x+84,y:m.y},{behavior:'hold',max:1e6,once:true}),
      out=game.spawn('bandit',{x:m.x+87,y:m.y},{behavior:'hold',max:1e6,once:true});
    b.forget();
    cast(C);
    assert.equal(p.mp,stats(p).mp-45);
    assert.equal(p.cd[31],28);
    const [event]=of('cast');
    assert.deepEqual([event.i,event.spell,event.sect,event.k,event.tx,event.ty,event.radius],[31,31,'venom',-1,m.x,m.y,85]);
    advance(2);
    for(const o of [m,beside]) {
      near(o.slowBy,part,1e-9);
      assert.ok(o.slow>0&&o.venom>0);
      assert.equal(o.venomHarm,tick(p));
      // No damage of its own.
      assert.equal(harm(b,o).length,0);
    }
    assert.deepEqual([out.slow||0,out.venom||0,out.hp],[0,0,1e6]);
    // Eight seconds of fog, one bite a second however often it is refreshed.
    b.forget();
    advance(20*3);
    assert.equal(harm(b,m,'venom').length,3);
  }
});

test('the fog stays where it was laid for 8 s, and the slow ends about a second after one leaves',()=>{
  const b=ground(),{p,game,cast,advance,foe}=b;
  battle.master(p);
  const m=foe(150),spot={x:m.x,y:m.y};
  cast(C);
  const [act]=p.spells;
  assert.deepEqual([act.i,act.x,act.y,act.radius],[31,spot.x,spot.y,85]);
  // She walks away: the fog does not follow.
  p.x-=300;p.focus=null;
  advance(20);
  assert.deepEqual([act.x,act.y],[spot.x,spot.y]);
  assert.ok(m.slow>0);
  // Whoever walks in is caught at once.
  const late=game.spawn('bandit',{x:spot.x+200,y:spot.y},{behavior:'hold',max:1e6,once:true});
  advance(5);
  assert.equal(late.venom||0,0);
  late.x=spot.x+40;
  advance(1);
  assert.ok(late.slow>0&&late.venom>0);
  m.x=spot.x+300;
  let gone=0;
  advance(30,n=>{if(!gone&&!(m.slow>0))gone=(n+1)*dt});
  near(gone,1,.3);
  assert.ok(m.venom>0,'the poison outlasts the slow');
  // 1 + 0.3 + 1.5 = 2.8 s so far.
  advance(20*5-1);
  assert.equal(p.spells.length,1);
  advance(20);
  assert.equal(p.spells.length,0);
  advance(25);
  assert.equal(late.slow,0);
});

test('a raider walks slower in the fog, and the Overlord is poisoned but not slowed',()=>{
  const walked=fogged=>{
    const b=ground(),{p,game,cast,advance}=b;
    battle.master(p);
    game.frozen=false;
    const m=game.spawn('bandit',{x:p.x+130,y:p.y},{behavior:'march',max:1e6,once:true});
    if(fogged)cast(C);
    advance(1);
    const at={x:m.x,y:m.y};
    advance(20);
    return dist(at,m);
  };
  near(walked(true)/walked(false),.7,.05);
  const b=ground(),{p,cast,advance,foe}=b;
  battle.master(p);
  const m=foe(120,0,1e6,'overlord');
  assert.ok(monsters.overlord.immune);
  cast(C);advance(10);
  assert.ok(m.venom>0);
  assert.equal(m.slow||0,0);
});

test('without a foe the fog lies just ahead, and there is only one at a time',()=>{
  const b=ground(),{p,cast,of,foe,game}=b;
  battle.master(p);
  p.face=1;
  cast(C);
  assert.deepEqual(of('cast').map(e=>[e.tx,e.ty]),[[p.x+90,p.y]]);
  const m=foe(100,50);
  cast(C);
  assert.deepEqual(p.spells.map(a=>[a.x,a.y]),[[m.x,m.y]]);
  // Not without its price, nor before its time, nor before level 10.
  b.forget();p.attack=0;game.command(p,{type:'skill',i:C});
  assert.equal(of('cast').length,0);
  const young=ground();
  battle.setLevel(young.p,9);young.p.mp=1e3;
  young.cast(C);
  assert.equal(young.of('cast').length,0);
  assert.equal(young.of('locked').length,1);
});

test('Ngũ Độc Triều Tông strikes five times at the spot aimed at and poisons all there',()=>{
  for(const [level,rank,power,spent] of [[12,1,1.5,false],[20,10,1.5*1.45,true]]) {
    const b=ground(),{p,game,cast,advance,foe,of}=b;
    if(spent)battle.master(p);else battle.setLevel(p,level);
    assert.equal(rankOf(p,32),rank);
    const m=foe(150),beside=game.spawn('bandit',{x:m.x+99,y:m.y},{behavior:'hold',max:1e6,once:true}),
      out=game.spawn('bandit',{x:m.x+101,y:m.y},{behavior:'hold',max:1e6,once:true});
    steady(game);b.forget();
    cast(R);
    assert.equal(p.mp,stats(p).mp-80);
    assert.equal(p.cd[32],25);
    const [event]=of('cast');
    assert.deepEqual([event.tx,event.ty,event.radius,event.sect,event.k,event.follow],[m.x,m.y,100,'venom',-1,true]);
    // It stays at the spot, whatever the foe does.
    const spot={x:m.x,y:m.y},when=[];
    advance(40,n=>{if(of('blow').length>when.length)when.push((n+1)*dt)});
    assert.deepEqual(of('blow').map(e=>[e.n,e.x,e.y]),Array.from({length:5},(_,n)=>[n,spot.x,spot.y]));
    assert.equal(when.length,5);
    when.forEach((t,n)=>near(t,.5+.25*n,1e-9));
    for(const o of [m,beside]) {
      const hits=harm(b,o);
      assert.equal(hits.length,5);
      for(const e of hits)near(e.amount,stats(p).atk*power,1);
      assert.ok(o.venom>0);
      assert.equal(o.venomHarm,tick(p));
      assert.equal(o.slow||0,0);
    }
    assert.deepEqual([out.hp,out.venom||0],[1e6,0]);
    assert.equal(p.spells.length,0);
  }
});

test('its reach is 170, and a chosen foe farther off is walked to first',()=>{
  const b=ground(),{p,game,cast,foe,of,advance}=b;
  battle.master(p);
  const m=foe(169);
  cast(R);
  assert.deepEqual(of('cast').map(e=>[e.tx,e.ty]),[[m.x,m.y]]);
  advance(40);
  m.x=p.x+172;b.forget();p.focus=null;p.face=1;
  cast(R);
  assert.deepEqual(of('cast').map(e=>[e.tx,e.ty]),[[p.x+90,p.y]]);
  advance(40);
  m.x=p.x+300;b.forget();
  game.command(p,{type:'target',i:m.id});
  cast(R);
  assert.equal(p.pending,32);
  assert.equal(of('cast').length,0);
  advance(60);
  assert.equal(of('cast').filter(e=>e.i===32).length,1);
  assert.ok(dist(p,m)<=170+(monsters.bandit.body||0));
});

test('falling, a new battle and the village end both, and nothing of them is saved',()=>{
  for(const end of ['fall','new','village']) {
    const b=ground(),{p,game,cast,advance,foe,of}=b;
    battle.master(p);
    foe(150);
    cast(C);advance(2);cast(R);advance(12);
    assert.equal(p.spells.length,2);
    assert.doesNotMatch(JSON.stringify(save(p)),/spells|radius|touch|"3[12]"/);
    const was=game.map.peaceful,blows=of('blow').length;
    if(end==='fall')game.wound(p,1e9);
    else if(end==='new')battle.begin(game,p,{school:9,set:'five',roads:1});
    else game.map.peaceful=()=>true;
    try{advance(40)}finally{game.map.peaceful=was}
    assert.equal(p.spells.length,0,end);
    assert.equal(of('blow').length,blows,end);
  }
});

test('auto mode lays the fog only with a foe in reach, and uses every skill by itself',()=>{
  const b=ground(),{p,game,advance,of,foe}=b;
  battle.master(p);
  assert.equal(arcane[31].wanted(game,p),false);
  const far=foe(200);
  assert.equal(arcane[31].wanted(game,p),false);
  far.x=p.x+159;
  assert.equal(arcane[31].wanted(game,p),true);
  far.hp=0;
  foe(80);
  game.command(p,{type:'auto'});
  advance(300);
  const cast=new Set(of('cast').map(e=>e.i));
  for(const i of [32,31,72,73,70])assert.ok(cast.has(i),'casts '+i);
});

test('the panel words name the numbers of each rank',()=>{
  assert.match(arcane[31].words(1)[0],/đi chậm 18%\./);
  assert.match(arcane[31].words(10)[1],/30% slower/);
  assert.match(arcane[32].words(1)[0],/150% công/);
  assert.match(arcane[32].words(10)[1],/217\.5% attack/);
});
