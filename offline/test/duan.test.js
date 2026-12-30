'use strict';
// Đoàn Thị in battle: its set, the two passives of the inner art, the old skills with their stored
// shadows, and the two new skills.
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
require('../src/siege/kits/duan.js');
require('../src/siege/defense.js');
require('../src/siege/siege.js');
require('../src/siege/catalog.js');
require('../src/siege/training.js');

const {Game,maps,monsters,training,battle,arcane,sixSwords:six,sects,gift,openLevel,rankOf,bindsOf,stats,save,skillOf,dt}=VK;
const near=(a,b,why)=>assert.ok(Math.abs(a-b)<1e-6,(why||'')+' '+a+' '+b);
const DEG=Math.PI/180;

function ground({level=1,map=maps.gates,seed=5}={}) {
  const game=new Game(seed,map,{roads:1}),p=game.add('solo',training.hero()),seen=[];
  const collect=()=>{seen.push(...game.events);game.events.length=0};
  const order=(what,more={})=>game.command(p,{type:'siege',what,...more});
  order('begin',{school:7,set:'six',roads:1});
  const advance=(n,each)=>{for(let i=0;i<n;i++){game.step();collect();each?.(i)}};
  const of=type=>{collect();return seen.filter(e=>e.type===type)};
  const forget=()=>{game.events.length=0;seen.length=0};
  // A foe that stands where it is put and does nothing.
  const foe=(dx,dy=0,hp=1e6,kind='bandit')=>{
    game.frozen=true;
    return game.spawn(kind,{x:p.x+dx,y:p.y+dy},{behavior:'hold',max:hp,once:true});
  };
  const grow=n=>{while(p.level<n)battle.earn(game,{kind:'bandit'})};
  const ready=()=>{p.cd=p.cd.map(()=>0);p.attack=0;p.mp=stats(p).mp;p.hp=stats(p).hp};
  const key=slot=>game.command(p,{type:'skill',i:slot});
  const b={game,p,order,advance,of,forget,foe,grow,ready,key};
  grow(level);ready();forget();
  return b;
}
// Level 20, and every draw at one half: a blow is never critical and never varies.
function full() {
  const b=ground();
  battle.master(b.p);b.ready();b.game.random=()=>.5;b.forget();
  return b;
}
// What each blow of power `power` takes from a foe with every draw at one half.
const blow=(p,power)=>Math.round(stats(p).atk*power);
const lost=m=>m.max-m.hp;

test('one set: its five keys, their opening levels, and ranks that follow the steps',()=>{
  assert.deepEqual(battle.kits[7].map(k=>[k.id,k.name,k.main,k.inner,k.extra]),[['six',['Lục Mạch','Six meridians'],[50,54,52,30],[51,53],29]]);
  assert.ok(battle.kits[7][0].line.every(line=>line.length>20));
  const {p,grow}=ground();
  assert.deepEqual([p.school,p.kit.set],[7,'six']);
  assert.deepEqual(bindsOf(p),[50,54,52,30,29]);
  assert.deepEqual([...bindsOf(p),51,53].map(i=>openLevel(p,i)),[1,4,8,12,10,6,6]);
  assert.deepEqual(bindsOf(p).map(i=>skillOf(p,i).name[0]),
    ['Lục Mạch Thần Kiếm','Sơ Ảnh','Kinh Thiên Nhất Kiếm','Lục Kiếm Tề Phát','Lăng Ba Vi Bộ']);
  for(let level=1;level<=20;level++) {
    grow(level);
    const all=[50,54,52,30,29,51,53];
    assert.deepEqual(all.filter(i=>rankOf(p,i)>0),all.filter(i=>openLevel(p,i)<=level),'level '+level);
    assert.equal(rankOf(p,29),[0,1,3,5,8,10][[10,12,15,18,20].filter(l=>l<=level).length],'extra at '+level);
  }
});

test('both passives follow the inner art, Ám Hương at once, and Sơ Ảnh goes through its nine ranks',()=>{
  const b=ground({level:20}),{p,game,foe,key,advance,ready}=b;
  assert.ok(rankOf(p,51)&&rankOf(p,53));
  for(let rank=1;rank<=5;rank++) {
    if(rank>1)for(const place of ['inner','main2'])assert.ok(battle.command(game,p,{what:'rank',place}),place);
    const ten=[1,3,5,8,10][rank-1];
    assert.deepEqual([rankOf(p,51),rankOf(p,53),rankOf(p,54)],[ten,1,[1,3,5,7,9][rank-1]],'rank '+rank);
    const s=stats(p);
    assert.equal(s.atk,Math.round((12+p.level*3+VK.gearValue(p.gear[0])*3)*(1+.03*ten)),'attack at '+rank);
    near(s.crit,6+VK.gearValue(p.gear[2])*3+gift.duanSword(ten).crit);
  }
  // Ám Hương: a basic attack that hits stores a shadow one time in four.
  const m=foe(60);
  for(const [draw,shade] of [[.3,0],[.2,1]]) {
    ready();game.random=()=>draw;p.shade=0;p.focus=m.id;
    assert.ok(game.use(p,0));
    assert.equal(p.shade,shade,'draw '+draw);
  }
});

test('the old skills cast in battle: Q and E store a shadow, W spends one and refuses without any',()=>{
  const b=full(),{p,game,foe,key,advance,of,forget,ready}=b;
  assert.equal(p.shade,0);
  let m=foe(80);
  // W with no shadow answers as it always did and costs nothing.
  key(1);
  assert.equal(of('uncharged').length,1);
  assert.deepEqual([of('cast').length,p.cd[54],p.mp],[0,0,stats(p).mp]);
  for(const [slot,id,shade] of [[0,50,1],[2,52,2],[1,54,1]]) {
    ready();forget();key(slot);
    assert.deepEqual(of('cast').map(e=>[e.i,e.school,e.sect]),[[id,7,'duke']],'cast '+id);
    assert.ok(p.cd[id]>0&&p.mp<stats(p).mp);
    const hp=m.hp;
    advance(30);
    assert.ok(m.hp<hp,'damage '+id);
    assert.equal(p.shade,shade,'shadows after '+id);
  }
  // Never more than three.
  for(let n=0;n<4;n++){ready();key(0);advance(30)}
  assert.equal(p.shade,3);
  // A fall loses them, and a new battle starts with none.
  p.guard=0;game.wound(p,1e9);
  assert.equal(p.shade,0);
  advance(20*20);
  p.shade=2;
  b.order('begin',{school:7,set:'six',roads:1});
  assert.equal(p.shade,0);
});

test('Lăng Ba Vi Bộ: price, dodge and speed at the first and the last rank',()=>{
  const skill=arcane[29];
  assert.deepEqual([skill.max,skill.mp,skill.cd,skill.time,skill.state],[10,45,30,8,'sway']);
  for(const [level,rank,dodge,pace] of [[10,1,.24,.12],[15,5,.24+.16*4/9,.12+.08*4/9],[20,10,.4,.2]]) {
    const b=ground({level}),{p,game,key,advance,of}=b;
    assert.equal(rankOf(p,29),rank);
    const mp=p.mp;
    key(4);
    assert.deepEqual(of('cast').map(e=>[e.i,e.spell,e.school,e.follow]),[[29,29,7,true]]);
    assert.deepEqual([p.sway,p.cd[29],p.mp],[8,30,mp-45]);
    near(p.swayBy,dodge,'dodge');near(p.swayPace,pace,'speed');
    const max=stats(p).hp,taken=draw=>{game.random=()=>draw;p.hp=max;game.wound(p,10);return max-p.hp};
    assert.equal(taken(dodge-.001),0,'slips past at '+rank);
    assert.ok(taken(dodge+.001)>0,'is hit at '+rank);
    // One step of running, with and without the light steps, on open ground.
    game.map=Object.assign(Object.create(game.map),{open:()=>true});
    const step=()=>{const x=p.x;game.command(p,{type:'keys',x:1,y:0});advance(1);const d=p.x-x;p.x=x;return d};
    const light=step();
    near(light,168*dt*(1+pace),'running at '+rank);
    p.sway=dt*1.5;advance(1);advance(1);
    assert.equal(p.sway,0);
    near(step(),168*dt,'back to his own pace');
    assert.equal(taken(dodge-.001)>0,true);
  }
});

test('Lục Kiếm Tề Phát: price, a fan of fifty degrees, and one middle sword always finds the foe aimed at',()=>{
  const skill=arcane[30];
  assert.deepEqual([skill.max,skill.mp,skill.cd,skill.reach,skill.lane,skill.power,skill.most],[10,80,25,300,16,3,3]);
  near(six.turns(0)[5]-six.turns(0)[0],50*DEG);
  assert.deepEqual(six.turns(0).map(t=>Math.round(t/DEG)),[-25,-15,-5,5,15,25]);
  for(let far=10;far<=300;far+=5) {
    const turns=six.turns(far);
    assert.ok(far*Math.sin(turns[3])<=skill.lane,'far '+far);
    near(turns[2],-turns[3]);near(turns[5],-turns[0]);
  }
  assert.ok([0,1,2,3,4,5].every(n=>six.leaves(n)>=six.wind&&six.leaves(n)<=six.wind+.07));
  for(const [level,rank] of [[12,1],[20,10]]) {
    const b=ground({level}),{p,game,foe,key,advance,of}=b;
    if(level===20)while(p.kit.ranks.main4<5)assert.ok(battle.command(game,p,{what:'rank',place:'main4'}));
    assert.equal(rankOf(p,30),rank);
    game.random=()=>.5;
    // At the very end of the reach, straight ahead and on a slant.
    for(const angle of [0,.6,-2.2]) {
      const m=foe(Math.cos(angle)*299,Math.sin(angle)*299);
      game.map=Object.assign(Object.create(game.map),{visible:()=>true});
      b.ready();b.forget();
      const mp=p.mp;key(3);
      assert.deepEqual(of('cast').map(e=>[e.i,e.spell,e.sect,e.k,e.turns.length]),[[30,30,'duke',-1,6]]);
      assert.deepEqual([p.cd[30],p.mp],[25,mp-80]);
      advance(30);
      // The middle pair runs close on both sides of it.
      assert.equal(lost(m),2*blow(p,3*(1+(rank-1)*.05)),'rank '+rank+' angle '+angle);
      assert.equal(p.spells.length,0);
      game.remove(m.id);
    }
    assert.equal(p.shade,0,'it stores no shadow');
  }
});

test('the swords strike after the wind-up, three at most on one foe, and as far as the reach',()=>{
  const b=full(),{p,game,foe,key,advance,of,forget,ready}=b;
  game.map=Object.assign(Object.create(game.map),{visible:()=>true});
  const close=foe(30),mid=foe(150,0),side=foe(150*Math.cos(15*DEG),150*Math.sin(15*DEG)),
    boss=foe(60,0,1e6,'overlord'),past=foe(360,0),behind=foe(-120,0),wide=foe(0,200);
  p.focus=mid.id;key(3);
  let first=null;
  advance(30,i=>{if(first===null&&lost(close))first=(i+1)*dt});
  near(first,six.wind,'nothing before the swords leave');
  const one=blow(p,grownPower(p));
  assert.equal(lost(close),3*one);
  assert.equal(lost(boss),3*one);
  assert.ok(lost(mid)>=one&&lost(mid)<=2*one);
  assert.equal(lost(side),one);
  for(const m of [past,behind,wide])assert.equal(lost(m),0);
  assert.deepEqual(of('loose').map(e=>[e.x,e.y,e.angle,e.turns.length]),[[p.x,p.y,0,6]]);
  assert.ok(of('blow').every(e=>e.spell===30&&e.struck.length));
  assert.equal(p.spells.length,0);
});
function grownPower(p) {return VK.spells.grown(arcane[30].power,rankOf(p,30))}

test('they hold their course when the hero walks away, and walls stop them',()=>{
  const b=full(),{p,game,foe,key,advance,forget}=b;
  const map=game.map;
  game.map=Object.assign(Object.create(map),{visible:()=>true});
  const m=foe(280);
  const x=p.x;key(3);
  advance(9);
  const from={x:p.x,y:p.y};
  p.y+=120;
  advance(30);
  assert.ok(lost(m)>0,'struck though he has gone');
  assert.equal(from.x,x);
  // Behind a wall: seen from where they were loosed, and not there.
  game.remove(m.id);b.ready();p.y=from.y;
  const hidden=foe(200);
  game.map=Object.assign(Object.create(map),{visible:(a,o)=>o!==hidden});
  key(3);advance(30);
  assert.equal(lost(hidden),0);
});

test('a foe that moved during the wind-up is aimed at where it is by then',()=>{
  const b=full(),{p,game,foe,key,advance,of}=b;
  game.map=Object.assign(Object.create(game.map),{visible:()=>true});
  const m=foe(250);
  key(3);advance(4);
  m.x=p.x;m.y=p.y+250;
  advance(30);
  near(of('loose')[0].angle,Math.PI/2);
  assert.ok(lost(m)>0);
});

test('with no foe they fly ahead; a fall or a new battle ends every act, and nothing is saved',()=>{
  const b=full(),{p,game,foe,key,advance,of,forget,ready}=b;
  p.face=-1;key(3);
  near(of('cast')[0].angle,Math.PI);
  advance(30);
  assert.equal(p.spells.length,0);
  for(const end of [()=>{p.guard=0;game.wound(p,1e9)},()=>b.order('begin',{school:7,set:'six',roads:1})]) {
    battle.master(p);ready();advance(20*20);
    const m=foe(100);
    ready();key(4);ready();key(3);
    assert.ok(p.sway>0&&p.spells.length===1);
    forget();end();
    assert.deepEqual([p.sway,p.spells.length,p.shade],[0,0,0]);
    advance(20);
    // No sword leaves, and none lands.
    assert.deepEqual([...of('loose'),...of('blow')],[]);
    game.remove(m.id);
  }
  battle.master(p);ready();key(4);key(3);
  const saved=JSON.stringify(save(p));
  for(const word of ['sway','spells','shade','kit'])assert.ok(!saved.includes('"'+word),word);
});

test('the words of the panel give the numbers of the first and last rank',()=>{
  for(const lang of [0,1]) {
    assert.ok(arcane[29].words(1)[lang].includes('24%')&&arcane[29].words(1)[lang].includes('12%'));
    assert.ok(arcane[29].words(10)[lang].includes('40%')&&arcane[29].words(10)[lang].includes('20%'));
    assert.ok(arcane[30].words(1)[lang].includes('300%'));
    assert.ok(arcane[30].words(10)[lang].includes('435%'));
  }
});

test('auto mode: R first, then the light steps, and no new cast of them while they last',()=>{
  const b=full(),{p,game,foe,advance,of}=b;
  foe(30);
  p.auto=true;
  advance(20*12);
  const cast=of('cast').map(e=>e.i);
  assert.deepEqual(cast.slice(0,3),[30,29,52]);
  assert.equal(cast.filter(i=>i===29).length,1);
  // Sơ Ảnh is used once Q or E has stored a shadow.
  assert.ok(cast.includes(54)&&cast.includes(50));
});
