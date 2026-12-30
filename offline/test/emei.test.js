'use strict';
// Nga Mi in battle: her set, the skills she already had, Phổ Độ Chúng Sinh and Kim Đỉnh Phật Quang.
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
require('../src/siege/kits/emei.js');
require('../src/siege/defense.js');
require('../src/siege/siege.js');
require('../src/siege/catalog.js');
require('../src/siege/training.js');

const {Game,maps,monsters,training,battle,arcane,sects,gift,openLevel,stats,save,skillOf,rankOf,bindsOf,dist,dt}=VK;
monsters.bandit.exp??=10;

function ground({roads=1,seed=5}={}) {
  const game=new Game(seed,maps.gates,{roads}),p=game.add('solo',training.hero()),seen=[];
  const collect=()=>{seen.push(...game.events);game.events.length=0};
  const order=(what,more={})=>game.command(p,{type:'siege',what,...more});
  order('begin',{school:8,set:'lotus',roads});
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
const harm=(b,m)=>b.of('damage').filter(e=>e.x===m.x&&e.y===m.y&&!e.player);
// No chance in the damage: no critical hit and a middle roll.
const steady=game=>{game.random=()=>.5};
const near=(a,b,slack)=>assert.ok(Math.abs(a-b)<=slack,a+' is not '+b);

test('the set: five keys, opening levels, and the two passives follow the rank of the inner art',()=>{
  const b=ground(),{p}=b;
  const kit=battle.kits[8][0];
  assert.deepEqual([kit.id,kit.name,kit.main,kit.inner,kit.extra],['lotus',['Phật Quang','Buddha light'],[60,62,64,28],[61,63],27]);
  assert.equal(kit.line.length,2);
  assert.deepEqual(bindsOf(p),[60,62,64,28,27]);
  assert.deepEqual([60,62,64,28,61,63,27].map(i=>openLevel(p,i)),[1,4,8,12,6,6,10]);
  assert.deepEqual([60,62,64,28,61,63,27].map(i=>rankOf(p,i)),[1,0,0,0,0,0,0]);
  battle.setLevel(p,6);
  for(let rank=1;rank<=5;rank++) {
    p.kit.ranks.inner=rank;
    battle.setPoints(p,0);
    const real=[1,3,5,8,10][rank-1];
    assert.deepEqual([rankOf(p,61),rankOf(p,63)],[real,real]);
    const bare={...p,arts:{...p.arts,lotus:[1,0,0,0,0]}};
    assert.equal(stats(p).crit,stats(bare).crit+gift.allBuddhas(real).crit);
    near(stats(p).atk,stats(bare).atk*(1+gift.allBuddhas(real).atk),2);
  }
  battle.master(p);
  assert.deepEqual(p.arts.lotus,[20,10,10,10,10]);
  assert.deepEqual([rankOf(p,28),rankOf(p,27)],[10,10]);
  for(const i of [27,28])assert.equal(skillOf(p,i),arcane[i]);
});

test('the three skills of the discipline cast in battle, and Buddha light heals her each second',()=>{
  const b=ground(),{p,game,cast,advance,foe,of}=b;
  battle.master(p);
  const m=foe(70),mp=()=>stats(p).mp;
  for(const [slot,i] of [[0,60],[2,64]]) {
    b.forget();
    const hp=m.hp;
    cast(slot);
    assert.equal(p.mp,mp()-sects[8].skills[i-60].mp);
    advance(20);
    assert.ok(of('blow').some(e=>e.i===i),'blows of '+i);
    assert.ok(m.hp<hp);
  }
  m.hp=0;game.enemies.length=0;
  cast(1);
  assert.ok(p.halo>19&&p.haloRank===10);
  near(game.might(p),1+gift.halo(10),1e-9);
  // No other healing: she is not at the Hall, and rests from a wound.
  game.map={...game.map,heals:()=>false};
  p.hp=10;p.rest=1e9;
  advance(20);
  near(p.hp,10+stats(p).hp*gift.haloMend(10),1e-6);
  // Light lasts 20 seconds and then ends.
  advance(20*20);
  assert.deepEqual([p.halo,p.haloNext],[0,0]);
  // A new battle drops it.
  cast(1);
  battle.begin(game,p,{school:8,set:'lotus',roads:1});
  assert.deepEqual([p.halo,p.haloNext],[0,0]);
});

test('Phổ Độ Chúng Sinh gives back a share by rank to those within reach, never above the maximum',()=>{
  for(const [rank,real,part] of [[1,1,.15],[3,5,.15+.4/9],[5,10,.25]]) {
    const b=ground(),{p,game,cast,order,of,advance}=b;
    battle.setLevel(p,[0,10,12,15,18,20][rank]);
    assert.equal(rankOf(p,27),real);
    const other=game.add('two',training.hero());
    other.x=p.x+50;other.y=p.y;
    // Soldiers and the general, bought for the post nearest the Hall.
    game.siege.defense.silver=1e5;
    const road=game.siege.roads.findIndex(r=>r.open);
    for(const item of ['squad-infantry','trieu-phong','wood-gate','arrow-tower'])order('build',{item,road,post:0});
    const {allies,structures}=game.siege.defense,hall=game.siege.hall;
    assert.equal(allies.length,11);
    const [hurt,almost,far,dead]=allies,chief=allies.at(-1);
    for(const a of allies){a.x=p.x+30;a.y=p.y+20;a.hp=a.max}
    hurt.hp=10;almost.hp=almost.max-1;far.x=p.x+161;far.hp=10;dead.hp=0;
    Object.assign(chief,{hp:0,down:5});
    for(const o of structures){o.x=p.x+20;o.y=p.y;o.hp=1}
    hall.hp=5;
    p.hp=10;other.hp=10;b.forget();
    cast(4);
    assert.equal(p.mp,stats(p).mp-50);
    assert.equal(p.cd[27],30);
    near(p.hp,10+stats(p).hp*part,1e-9);
    near(other.hp,10+stats(other).hp*part,1e-9);
    near(hurt.hp,10+hurt.max*part,1e-9);
    assert.deepEqual([almost.hp,far.hp,dead.hp,chief.hp,chief.down],[almost.max,10,0,0,5]);
    assert.deepEqual(structures.map(o=>o.hp),[1,1]);
    assert.equal(hall.hp,5);
    const [event]=of('cast');
    assert.deepEqual([event.i,event.spell,event.sect,event.k,event.radius,event.cx,event.cy],[27,27,'lotus',-1,160,p.x,p.y]);
    assert.deepEqual(event.healed.map(f=>!!f.self),[true,false,false,false]);
    assert.ok(!p.spells?.length);
    // Everyone full: it is still cast, and heals nobody.
    advance(1);b.forget();p.hp=stats(p).hp;other.hp=stats(other).hp;
    for(const a of allies)if(a.hp>0)a.hp=a.max;
    cast(4);
    assert.deepEqual(of('cast')[0].healed,[]);
    // Not without its price, nor before its time.
    b.forget();p.attack=0;game.command(p,{type:'skill',i:4});
    assert.equal(of('cast').length,0);
  }
  const b=ground(),{p,cast,of}=b;
  battle.setLevel(p,9);p.mp=1e3;p.hp=1;
  cast(4);
  assert.equal(of('cast').length,0);
  assert.equal(of('locked').length,1);
  assert.equal(p.hp,1);
});

test('Kim Đỉnh Phật Quang opens at the foe and strikes eight times within its radius',()=>{
  for(const [level,rank,power,spent] of [[12,1,1.15,false],[20,10,1.15*1.45,true]]) {
    const b=ground(),{p,game,cast,advance,foe,of}=b;
    if(spent)battle.master(p);else battle.setLevel(p,level);
    assert.equal(rankOf(p,28),rank);
    const span=1+gift.underLeaves(p.arts.lotus[3]).span;
    const m=foe(150),beside=game.spawn('bandit',{x:m.x+100*span-1,y:m.y},{behavior:'hold',max:1e6,once:true}),
      out=game.spawn('bandit',{x:m.x,y:m.y+100*span+1},{behavior:'hold',max:1e6,once:true});
    // Far enough that the basic attack leaves them alone.
    assert.ok(dist(p,m)>VK.schools[8].range);
    steady(game);b.forget();
    cast(3);
    assert.equal(p.mp,stats(p).mp-80);
    assert.equal(p.cd[28],25);
    const [event]=of('cast');
    near(event.radius,100*span,1e-9);
    assert.deepEqual([event.tx,event.ty,event.sect,event.k],[m.x,m.y,'lotus',-1]);
    // It stays where it opened, whatever the foe does.
    const spot={x:m.x,y:m.y};
    const when=[];
    advance(50,n=>{if(game.events.length===0&&of('blow').length>when.length)when.push((n+1)*dt)});
    const blows=of('blow');
    assert.deepEqual(blows.map(e=>[e.n,e.x,e.y]),Array.from({length:8},(_,n)=>[n,spot.x,spot.y]));
    when.forEach((t,n)=>near(t,.5+.2*n,1e-9));
    assert.equal(when.length,8);
    const hits=harm(b,m);
    assert.equal(hits.length,8);
    for(const e of hits)near(e.amount,stats(p).atk*power,1);
    assert.equal(harm(b,beside).length,8);
    assert.equal(out.hp,1e6);
    assert.equal(p.spells.length,0);
  }
});

test('the reach grows with Diệp Để Tàng Hoa, once, and without a foe the lotus opens just ahead',()=>{
  const b=ground(),{p,cast,foe,of,advance}=b;
  battle.master(p);
  // 170 and the passive's fifth: 204.
  const m=foe(203);
  cast(3);
  assert.deepEqual(of('cast').map(e=>[e.tx,e.ty]),[[m.x,m.y]]);
  advance(50);
  assert.equal(of('blow').length,8);
  assert.ok(m.hp<1e6);
  m.x=p.x+206;b.forget();p.focus=null;p.face=1;
  cast(3);
  assert.deepEqual(of('cast').map(e=>[e.tx,e.ty]),[[p.x+90,p.y]]);
  advance(50);
  // A chosen foe out of reach is walked to first.
  m.x=p.x+300;b.forget();
  b.game.command(p,{type:'target',i:m.id});
  cast(3);
  assert.equal(p.pending,28);
  assert.equal(of('cast').length,0);
  advance(60);
  assert.equal(of('cast').filter(e=>e.i===28).length,1);
  assert.ok(dist(p,m)<=204+(monsters.bandit.body||0));
});

test('falling, a new battle and the village end the lotus, and nothing of it is saved',()=>{
  for(const end of ['fall','new','village']) {
    const b=ground(),{p,game,cast,advance,foe,of}=b;
    battle.master(p);
    const m=foe(150);
    cast(3);advance(12);
    assert.equal(p.spells.length,1);
    assert.doesNotMatch(JSON.stringify(save(p)),/spells|radius|halo|"28"/);
    const hp=m.hp;
    const was=game.map.peaceful;
    if(end==='fall')game.wound(p,1e9);
    else if(end==='new')battle.begin(game,p,{school:8,set:'lotus',roads:1});
    else game.map.peaceful=()=>true;
    try{advance(40)}finally{game.map.peaceful=was}
    assert.equal(p.spells.length,0,end);
    assert.ok(of('blow').length<8);
    // A new battle empties the field.
    if(end!=='new')assert.equal(m.hp,hp);
  }
});

test('auto mode saves the salvation for the wounded and casts the lotus by itself',()=>{
  const b=ground(),{p,game,order,advance,of,foe}=b;
  battle.master(p);
  game.siege.defense.silver=1e5;
  order('build',{item:'squad-infantry',road:game.siege.roads.findIndex(r=>r.open),post:0});
  const [a]=game.siege.defense.allies;
  for(const o of game.siege.defense.allies){o.x=p.x+400;o.hp=o.max}
  const wanted=()=>arcane[27].wanted(game,p);
  assert.equal(wanted(),false);
  p.hp=stats(p).hp*.69;assert.equal(wanted(),true);
  p.hp=stats(p).hp*.71;assert.equal(wanted(),false);
  p.hp=stats(p).hp;
  a.x=p.x+100;a.y=p.y;a.hp=a.max*.59;assert.equal(wanted(),true);
  a.hp=a.max*.61;assert.equal(wanted(),false);
  a.hp=a.max*.3;a.x=p.x+161;assert.equal(wanted(),false);
  a.hp=a.max;a.x=p.x+400;

  foe(70);
  game.command(p,{type:'auto'});
  const cast=()=>new Set(of('cast').map(e=>e.i));
  advance(200);
  for(const i of [28,64,62,60])assert.ok(cast().has(i),'casts '+i);
  assert.ok(!cast().has(27));
  p.cd=p.cd.map(()=>0);p.mp=stats(p).mp;p.hp=stats(p).hp*.5;p.rest=1e9;b.forget();
  advance(40);
  assert.ok(cast().has(27));
});

test('the panel words name the numbers of each rank',()=>{
  assert.match(arcane[27].words(1)[0],/15% /);
  assert.match(arcane[27].words(10)[1],/25% /);
  assert.match(arcane[28].words(1)[0],/8 lần.*115% công/);
  assert.match(arcane[28].words(10)[1],/8 times for 166\.\d% attack/);
});
