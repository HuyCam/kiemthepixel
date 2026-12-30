'use strict';
// Thúy Yên in battle: the set, the two passives, what her present skills do to raiders, and the
// three new skills.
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
require('../src/siege/kits/frost.js');
require('../src/siege/defense.js');
require('../src/siege/siege.js');
require('../src/siege/catalog.js');
require('../src/siege/training.js');

const {Game,maps,monsters,training,battle,arcane,openLevel,stats,save,skillOf,rankOf,bindsOf,gap,gift,dt}=VK;
// Experience of each raider, where units.js does not say it yet.
const EXP={bandit:10,runner:8,breaker:60,'war-general':150,overlord:500};
for(const [kind,exp] of Object.entries(EXP))if(monsters[kind])monsters[kind].exp??=exp;

const REAL=[1,3,5,8,10];
const near=(a,b,slack=1)=>assert.ok(Math.abs(a-b)<=slack,a+' is not about '+b);
function ground({seed=5}={}) {
  const game=new Game(seed,maps.gates,{roads:1}),p=game.add('solo',training.hero()),seen=[];
  const collect=()=>{seen.push(...game.events);game.events.length=0};
  const order=(what,more={})=>game.command(p,{type:'siege',what,...more});
  order('begin',{school:10,set:'ice',roads:1});
  const advance=(n,each)=>{for(let i=0;i<n;i++){game.step();collect();each?.(i)}};
  const of=type=>{collect();return seen.filter(e=>e.type===type)};
  const forget=()=>{game.events.length=0;seen.length=0};
  // A foe that stands where it is put and does nothing.
  const foe=(dx,dy=0,hp=1e6,kind='bandit')=>{
    game.frozen=true;
    return game.spawn(kind,{x:p.x+dx,y:p.y+dy},{behavior:'hold',max:hp,once:true});
  };
  // A raider of the battle, which walks to the Hall and strikes whom it meets.
  const raider=(dx,dy=0,kind='bandit',hp=1e6)=>game.spawn(kind,{x:p.x+dx,y:p.y+dy},{behavior:'march',max:hp,once:true});
  const ready=()=>{p.cd=p.cd.map(()=>0);p.attack=0;p.mp=stats(p).mp};
  const cast=slot=>{ready();game.command(p,{type:'skill',i:slot})};
  return {game,p,order,advance,of,forget,foe,raider,ready,cast};
}
// Key slots of the three new skills: E, C, R.
const FAN=2,BREATH=4,STORM=3;
// Every wound is then exactly the share of attack: no critical hit and the middle of the spread.
const even=game=>{game.random=()=>.5};
const harm=(game,p,power)=>Math.round(stats(p).atk*game.might(p)*power);

test('the set: five keys, opening levels, and the words of each new skill at each rank',()=>{
  const b=ground(),{p}=b;
  const kit=battle.kits[10][0];
  assert.deepEqual([kit.id,kit.name,kit.main,kit.inner,kit.extra],['ice',['Băng Tuyết','Ice and snow'],[80,82,93,95],[81,83],94]);
  assert.equal(kit.line.length,2);
  assert.deepEqual(bindsOf(p),[80,82,93,95,94]);
  assert.deepEqual([80,82,93,95,81,83,94].map(i=>openLevel(p,i)),[1,4,8,12,6,6,10]);
  assert.deepEqual([80,82,93,95,81,83,94].map(i=>rankOf(p,i)),[1,0,0,0,0,0,0]);
  for(const [level,rank] of [[9,0],[10,1],[12,3],[15,5],[18,8],[20,10]]) {
    battle.setLevel(p,level);
    assert.equal(rankOf(p,94),rank,'level '+level);
  }
  battle.master(p);
  assert.deepEqual([93,94,95].map(i=>rankOf(p,i)),[10,10,10]);
  for(const i of [93,94,95]) {
    assert.equal(skillOf(p,i),arcane[i]);
    for(const r of REAL)for(const text of arcane[i].words(r))assert.doesNotMatch(text,/undefined|NaN/);
  }
  assert.match(arcane[93].words(1)[0],/4 lượt.*120%.*30%.*2 giây/);
  assert.match(arcane[93].words(10)[1],/174%/);
  assert.match(arcane[94].words(1)[1],/1\.2 seconds/);
  assert.match(arcane[94].words(10)[0],/ 2 giây/);
  assert.match(arcane[95].words(10)[0],/10 lần.*123\.3%.*35%/);
  assert.deepEqual([93,94,95].map(i=>[arcane[i].mp,arcane[i].cd,arcane[i].reach]),[[50,10,95],[45,28,130],[80,25,170]]);
});

test('both passives follow the rank of the inner art: attack, critical chance, the burst of ice',()=>{
  const b=ground(),{p,game,foe}=b;
  battle.setLevel(p,6);
  const m=foe(30);
  for(let rank=1;rank<=5;rank++) {
    p.kit.ranks.inner=rank;
    battle.setPoints(p,0);
    const real=REAL[rank-1];
    assert.deepEqual([rankOf(p,81),rankOf(p,83)],[real,real]);
    const bare={...p,arts:{...p.arts,frost:[1,0,0,0,0]}};
    assert.equal(stats(p).crit,stats(bare).crit+gift.clouds(real).crit);
    near(stats(p).atk,stats(bare).atk*(1+gift.clouds(real).atk),2);
    // Just under the chance the wound bursts, just over it does not.
    for(const [roll,bursts] of [[gift.shatter(real)-.001,1],[gift.shatter(real)+.001,0]]) {
      p.hp=stats(p).hp;p.iceCD=0;m.frozen=0;m.dazed=0;b.forget();
      game.random=()=>roll;
      game.wound(p,5);
      assert.equal(b.of('shatter').length,bursts,'rank '+rank);
      assert.equal(m.frozen>0,!!bursts);
    }
  }
});

test('Băng Tâm Tiên Tử slows raiders, and Thập Diện Mai Phục hides her from them',()=>{
  const b=ground(),{p,game,advance,raider,cast}=b;
  battle.master(p);
  even(game);
  const ahead=raider(90,0,'breaker');
  cast(0);advance(10);
  assert.ok(ahead.slow>0&&ahead.slowBy===.35&&ahead.hp<1e6,'slowed by the wave');

  game.enemies.length=0;p.hp=stats(p).hp;p.rest=1e9;
  const m=raider(20);
  advance(2);
  assert.equal(m.aggro,'solo');
  cast(1);
  assert.equal(p.veil,6);
  m.charge=.05;const hp=p.hp;
  advance(2);
  assert.equal(m.aggro,null);assert.equal(p.hp,hp);
  // A new skill does not end the hiding, and a kill by it makes it last a second longer.
  const weak=raider(40,0,'bandit',1);
  const before=p.veil;
  cast(FAN);
  assert.equal(p.veil,before);
  advance(6);
  assert.equal(weak.hp,0);
  near(p.veil,before-6*dt+1,1e-6);
  assert.equal(m.aggro,null);
});

test('Hàn Băng Phiến Vũ: four blows from where she stands by then, 1.2 attack and a slow',()=>{
  const b=ground(),{p,game,advance,foe,cast,of}=b;
  battle.setLevel(p,8);
  assert.deepEqual([rankOf(p,93),p.kit.ranks.main3],[1,1]);
  even(game);
  const m=foe(60),edge=foe(0,95+(monsters.bandit.body||0)-.01),out=foe(0,-(95+(monsters.bandit.body||0)+.5)),late=foe(200);
  cast(FAN);
  near(p.mp,stats(p).mp-50,1e-6);assert.equal(p.cd[93],10);
  const each=harm(game,p,1.2),times=[];
  advance(30,i=>{
    if(of('blow').length>times.length)times.push((i+1)*dt);
    // After the second blow she steps away: the next ones are measured from there.
    if(times.length===2&&late.x-p.x===200)late.x=p.x+80;
  });
  assert.equal(times.length,4);
  [.25,.45,.65,.85].forEach((t,n)=>near(times[n],t,.051));
  assert.equal(p.spells.length,0);
  assert.equal(1e6-m.hp,4*each);assert.equal(1e6-edge.hp,4*each);assert.equal(out.hp,1e6);
  assert.equal(1e6-late.hp,2*each);
  assert.equal(m.slowBy,.3);assert.ok(m.slow>1&&m.slow<=2);

  battle.master(p);even(game);
  const hp=m.hp;cast(FAN);advance(20);
  assert.equal(hp-m.hp,4*harm(game,p,1.2*1.45));
});

test('a chosen foe out of reach is walked to before the fan or the blizzard is cast',()=>{
  for(const [slot,i,far] of [[FAN,93,150],[STORM,95,230]]) {
    const b=ground(),{p,game,advance,foe,cast,of}=b;
    battle.master(p);
    const m=foe(far);
    p.focus=m.id;p.repath=0;
    cast(slot);
    assert.deepEqual([p.pending,of('cast').length],[i,0]);
    advance(80);
    assert.ok(of('cast').some(e=>e.i===i),'cast '+i);
    assert.ok(game.map.visible(p,m)&&m.hp<1e6);
  }
});

test('Băng Phong Ngưng Khí freezes those in reach, elites half as long, the bosses not at all',()=>{
  for(const [level,seconds] of [[10,1.2],[20,2]]) {
    const b=ground(),{p,foe,cast}=b;
    battle.setLevel(p,level);
    const common=foe(60),edge=foe(0,129),out=foe(0,-131),elite=foe(-70,0,1e6,'war-general'),boss=foe(70,40,1e6,'overlord'),rested=foe(-40,-40);
    rested.dazed=.5;common.charge=.3;
    cast(BREATH);
    near(p.mp,stats(p).mp-45,1e-6);assert.equal(p.cd[94],28);
    near(common.frozen,seconds,1e-9);near(edge.frozen,seconds,1e-9);near(elite.frozen,seconds/2,1e-9);
    assert.ok([out,boss,rested].every(m=>!(m.frozen>0)));
    assert.deepEqual([common.dazed,common.charge,rested.dazed],[8,0,.5]);
    for(const m of [common,edge,elite,boss])assert.equal(m.hp,1e6,'no damage');
    // Whoever thawed a moment ago is spared.
    common.frozen=0;cast(BREATH);assert.equal(common.frozen,0);
  }
  // Growing evenly with the rank.
  const b=ground(),{p,foe,cast}=b;
  battle.setLevel(p,15);
  const m=foe(60);cast(BREATH);
  near(m.frozen,1.2+.8*4/9,1e-9);
});

test('with nobody in reach the breath is kept, and nothing is paid',()=>{
  const b=ground(),{p,foe,cast,of}=b;
  battle.master(p);
  foe(200);
  cast(BREATH);
  assert.deepEqual([of('aimless').length,of('cast').length,p.cd[94],p.mp],[1,0,0,stats(p).mp]);
});

test('frozen raiders neither walk nor strike, also an elite in the middle of a blow',()=>{
  const b=ground(),{p,game,advance,raider,cast}=b;
  battle.master(p);
  even(game);p.rest=1e9;
  const walker=raider(110,0,'runner'),fighter=raider(20),elite=raider(-25,0,'war-general');
  advance(2);
  // Both are in mid-blow, the elite in a heavy one.
  fighter.charge=.2;elite.charge=.2;elite.burst=true;
  p.hp=stats(p).hp;
  const at=[walker,fighter,elite].map(m=>[m.x,m.y]),hp=p.hp;
  cast(BREATH);
  // Elites thaw after one second.
  advance(18,()=>{for(const [n,m] of [walker,fighter,elite].entries())assert.deepEqual([m.x,m.y,m.charge,m.moving],[...at[n],0,false])});
  assert.equal(p.hp,hp);
  advance(60);
  assert.ok(walker.x!==at[0][0]||walker.y!==at[0][1],'walks on after the thaw');
  assert.ok(p.hp<hp,'strikes again after the thaw');
});

test('Thiên Lý Băng Phong: ten blows that stay where the foe stood, 0.85 attack and a slow',()=>{
  const b=ground(),{p,game,advance,foe,cast,of}=b;
  battle.setLevel(p,12);
  assert.equal(rankOf(p,95),1);
  even(game);
  const body=monsters.bandit.body||0;
  const m=foe(150),beside=foe(150,110+body-.01),out=foe(150,-(110+body+.5)),boss=foe(150,10,1e6,'overlord');
  p.focus=m.id;p.repath=0;
  cast(STORM);
  near(p.mp,stats(p).mp-80,1e-6);assert.equal(p.cd[95],25);
  const [e]=of('cast').slice(-1);
  assert.deepEqual([e.tx,e.ty,e.radius],[m.x,m.y,110]);
  const each=harm(game,p,.85),times=[],x=m.x;
  // The place is fixed at the cast.
  // She lets the foe go, or she would walk after it.
  p.focus=null;p.x-=40;m.x+=300;
  advance(70,i=>{if(of('blow').length>times.length)times.push((i+1)*dt)});
  assert.equal(times.length,10);
  times.forEach((t,n)=>near(t,.5+.25*n,.051));
  assert.ok(of('blow').every(o=>o.x===x));
  assert.equal(p.spells.length,0);
  assert.equal(1e6-beside.hp,10*each);assert.equal(out.hp,1e6);assert.equal(m.hp,1e6);
  assert.equal(beside.slowBy,.35);assert.ok(beside.slow>0&&beside.slow<=1.5);
  assert.ok(boss.hp<1e6&&!(boss.slow>0),'a boss is struck, not slowed');

  battle.master(p);even(game);
  p.x+=40;m.x-=300;
  const hp=beside.hp;p.focus=m.id;cast(STORM);p.focus=null;advance(70);
  assert.equal(hp-beside.hp,10*harm(game,p,.85*1.45));
});

test('without a foe the blizzard rises a little ahead of her',()=>{
  const b=ground(),{p,cast,of}=b;
  battle.master(p);
  p.face=-1;
  cast(STORM);
  const [e]=of('cast');
  near(e.tx,p.x-90,1e-6);near(e.ty,p.y,1e-6);
});

test('falling, a new battle and the village end both lasting skills, and nothing is saved',()=>{
  for(const [slot,blows] of [[FAN,4],[STORM,10]])for(const end of ['fall','new','village']) {
    const b=ground(),{p,game,cast,advance,foe,of}=b;
    battle.master(p);
    const m=foe(80);
    cast(slot);advance(6);
    assert.equal(p.spells.length,1);
    assert.doesNotMatch(JSON.stringify(save(p)),/spells|radius|veil|frozen|"9[345]"/);
    const hp=m.hp,was=game.map.peaceful;
    if(end==='fall')game.wound(p,1e9);
    else if(end==='new')battle.begin(game,p,{school:10,set:'ice',roads:1});
    else game.map.peaceful=()=>true;
    try{advance(70)}finally{game.map.peaceful=was}
    assert.equal(p.spells.length,0,end);
    assert.ok(of('blow').length<blows);
    if(end!=='new')assert.equal(m.hp,hp);
  }
});

test('auto mode keeps the breath for three foes or one elite, and casts the others by itself',()=>{
  const b=ground(),{p,game,advance,of,foe}=b;
  battle.master(p);
  const wanted=()=>arcane[94].wanted(game,p);
  assert.equal(wanted(),false);
  const one=foe(60);foe(-60);assert.equal(wanted(),false);
  const three=foe(0,60);assert.equal(wanted(),true);
  three.dazed=1;assert.equal(wanted(),false,'one that rests cannot be frozen');
  game.enemies.length=0;
  const boss=foe(60,0,1e6,'overlord');assert.equal(wanted(),false);
  const elite=foe(-60,0,1e6,'war-general');assert.equal(wanted(),true);
  elite.x=p.x-140-(monsters['war-general'].body||0);assert.equal(wanted(),false);

  game.enemies.length=0;
  foe(70);foe(80,20);foe(80,-20);
  game.command(p,{type:'auto'});
  p.hp=stats(p).hp;
  advance(200);
  const cast=new Set(of('cast').map(e=>e.i));
  for(const i of [95,94,93,82,80])assert.ok(cast.has(i),'casts '+i);
});
