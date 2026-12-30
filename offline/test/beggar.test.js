'use strict';
// Cái Bang in battle: its set, the five passives of the inner art and the two new skills.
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
require('../src/siege/kits/beggar.js');
require('../src/siege/defense.js');
require('../src/siege/siege.js');
require('../src/siege/catalog.js');
require('../src/siege/training.js');

const {Game,maps,monsters,training,battle,arcane,pack,gift,openLevel,rankOf,bindsOf,stats,save,skillOf,dt}=VK;
const PLACES=['main1','main2','main3','main4','inner'],INNER=[11,14,16,17,18];
const near=(a,b,why)=>assert.ok(Math.abs(a-b)<1e-6,(why||'')+' '+a+' '+b);

// With every draw at one half a blow is never critical and never varies.
function ground({level=1,map=maps.gates,seed=5}={}) {
  const game=new Game(seed,map,{roads:1}),p=game.add('solo',training.hero()),seen=[];
  const collect=()=>{seen.push(...game.events);game.events.length=0};
  const order=(what,more={})=>game.command(p,{type:'siege',what,...more});
  order('begin',{school:4,set:'dragon',roads:1});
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
function full() {
  const b=ground();
  battle.master(b.p);b.ready();b.game.random=()=>.5;b.forget();
  return b;
}
// The steps at which `m` lost health, and how much each time.
function blows(b,m,steps=60,each) {
  const out=[];let hp=m.hp;
  b.advance(steps,i=>{if(m.hp<hp)out.push([i+1,hp-m.hp]);hp=m.hp;each?.(i)});
  return out;
}

test('one set: its five keys, their opening levels, and ranks that follow the steps',()=>{
  assert.deepEqual(battle.kits[4].map(k=>[k.id,k.main,k.inner,k.extra]),[['dragon',[12,13,15,26],INNER,25]]);
  assert.ok(battle.kits[4][0].line.every(line=>line.length>20));
  const {p,grow}=ground();
  assert.deepEqual([p.school,p.kit.set],[4,'dragon']);
  assert.deepEqual(bindsOf(p),[12,13,15,26,25]);
  assert.deepEqual([...bindsOf(p),...INNER].map(i=>openLevel(p,i)),[1,4,8,12,10,6,6,6,6,6]);
  assert.deepEqual(bindsOf(p).map(i=>skillOf(p,i).name[0]),
    ['Kháng Long Hữu Hối','Thời Thừa Lục Long','Phi Long Tại Thiên','Long Chiến Ư Dã','Túy Tiên Vọng Nguyệt']);
  for(let level=1;level<=20;level++) {
    grow(level);
    const all=[12,13,15,26,25,...INNER];
    assert.deepEqual(all.filter(i=>rankOf(p,i)>0),all.filter(i=>openLevel(p,i)<=level),'level '+level);
    assert.equal(rankOf(p,25),[0,1,3,5,8,10][[10,12,15,18,20].filter(l=>l<=level).length],'extra at '+level);
  }
});

test('all five passives follow the battle rank of the inner art',()=>{
  const b=ground({level:20}),{p,game,foe}=b;
  const bare=stats(p);
  assert.ok(INNER.every(i=>rankOf(p,i)>0));
  for(let rank=1;rank<=5;rank++) {
    if(rank>1)assert.ok(battle.command(game,p,{what:'rank',place:'inner'}));
    const ten=[1,3,5,8,10][rank-1],twenty=[1,5,10,15,20][rank-1];
    assert.deepEqual(INNER.map(i=>rankOf(p,i)),[ten,twenty,ten,ten,ten],'rank '+rank);
    // Palms, subduing palm and claw art: attack, critical chance and defense.
    const s=stats(p);
    const atk=(12+p.level*3+VK.gearValue(p.gear[0])*3)*(1+gift.fist(ten)+gift.force(ten)+gift.claw(ten));
    assert.equal(s.atk,Math.round(atk),'attack at '+rank);
    near(s.crit,6+VK.gearValue(p.gear[2])*3+gift.fistCrit(ten));
    assert.equal(s.def,Math.floor(p.level/2)+VK.gearValue(p.gear[1])+gift.clawDef(ten));

    // Hidden dragon: dodge, burning and a quicker basic attack.
    const taken=draw=>{game.random=()=>draw;p.hp=s.hp;game.wound(p,10);return s.hp-p.hp};
    assert.deepEqual([taken(gift.dodge(twenty)-.001),taken(gift.dodge(twenty)+.001)],[0,10],'dodge at '+rank);
    const m=foe(30);
    game.random=()=>gift.kindle(twenty)-.001;game.strike(p,m,1,12);
    assert.ok(m.burn>0,'burn at '+rank);
    m.burn=0;game.random=()=>gift.kindle(twenty)+.001;game.strike(p,m,1,12);
    assert.ok(!(m.burn>0));
    game.random=()=>.5;b.ready();p.focus=m.id;assert.ok(game.use(p,0));
    near(p.cd[0],VK.skills[0].cd*(1-gift.haste(twenty)),'haste');

    // Subduing palm: health comes back sooner after a wound.
    taken(.99);near(p.rest,4*(1-gift.calm(ten)),'calm');

    // Claw art: the six dragons hold longer.
    b.ready();assert.ok(game.use(p,13));
    near(m.stun,gift.daze(rankOf(p,13))+gift.grip(ten),'grip');

    // Robe tumbles: an attacker is thrown back.
    const repelled=draw=>{const at=m.x=p.x+20;m.y=p.y;game.random=()=>draw;p.hp=s.hp;
      // The first draw is for the dodge.
      let n=0;game.random=()=>n++?draw:.99;game.wound(p,10,m);return m.x-at};
    assert.ok(repelled(gift.repel(ten)-.001)>5,'repel at '+rank);
    near(repelled(gift.repel(ten)+.001),0);
    game.random=()=>.5;
    game.remove(m.id);
  }
  assert.ok(stats(p).atk>bare.atk);
});

test('every skill the hero had already casts in a battle and hurts',()=>{
  const b=full(),{p,game,foe,key,advance,of,forget,ready}=b;
  for(const [slot,id] of [[0,12],[1,13],[2,15]]) {
    const m=foe(80);
    ready();forget();key(slot);
    assert.deepEqual(of('cast').map(e=>[e.i,e.school]),[[id,4]],'cast '+id);
    assert.ok(p.cd[id]>0&&p.mp<stats(p).mp);
    const hits=blows(b,m,40).length+(m.hp<m.max&&id===13?1:0);
    assert.equal(hits,id===15?4:1,'blows of '+id);
    game.remove(m.id);
  }
  // The basic attack, by itself.
  const m=foe(30);
  ready();p.focus=m.id;advance(20);
  assert.ok(m.hp<m.max);
});

test('Túy Tiên Vọng Nguyệt: price, dodge and healing at the first and the last rank',()=>{
  const skill=arcane[25];
  assert.deepEqual([skill.max,skill.mp,skill.cd,skill.time,skill.state],[10,45,30,8,'sway']);
  for(const [level,rank,dodge,mend] of [[10,1,.18,.01],[15,5,.18+.12*4/9,.01+.01*4/9],[20,10,.3,.02]]) {
    const b=ground({level}),{p,game,key,advance,of}=b;
    assert.equal(rankOf(p,25),rank);
    const max=stats(p).hp,mp=p.mp;
    // Away from the healing ground at the start, and with the basic health return held back.
    game.map=Object.assign(Object.create(game.map),{heals:()=>false});
    p.hp=max*.2;p.rest=1e9;
    key(4);
    assert.deepEqual(of('cast').map(e=>[e.i,e.spell,e.school]),[[25,25,4]]);
    assert.deepEqual([p.sway,p.cd[25],p.mp],[8,30,mp-45]);
    near(p.swayBy,dodge,'dodge');
    const hold=()=>{p.rest=1e9};
    b.forget();
    advance(19,hold);
    near(p.hp,max*.2,'early');
    advance(1,hold);
    near(p.hp,max*(.2+mend),'first');
    advance(8/dt-20,hold);
    near(p.hp,max*(.2+8*mend),'all eight');
    assert.deepEqual([p.sway,p.spells.length],[0,0]);
    advance(40,hold);
    near(p.hp,max*(.2+8*mend),'over');
    assert.equal(of('heal').length,0);
  }
});

test('its dodge is on top of the passive one, and it never fills above the maximum',()=>{
  const b=full(),{p,game,key,advance}=b,max=stats(p).hp;
  key(4);
  const taken=draw=>{game.random=()=>draw;p.hp=max;game.wound(p,10);return max-p.hp};
  const both=gift.dodge(20)+.3;
  assert.deepEqual([taken(both-.001),taken(both+.001)],[0,10]);
  p.hp=max-1;advance(25);
  assert.equal(p.hp,max);
  advance(8/dt);
  assert.deepEqual([taken(gift.dodge(20)+.001),taken(gift.dodge(20)-.001)],[10,0]);
});

test('the swaying ends with a fall and a new battle, and nothing of it is saved',()=>{
  const b=full(),{p,game,key,order,advance,ready}=b;
  key(4);
  for(const k of ['sway','swayBy','spells','kit'])assert.ok(!(k in save(p)),k);
  game.random=()=>.99;game.wound(p,1e9);
  assert.deepEqual([p.sway,p.spells,p.down>0],[0,[],true]);
  advance(400);
  ready();key(4);
  assert.ok(p.sway>0&&p.spells.length===1);
  order('restart');
  assert.deepEqual([p.sway,p.spells,p.cd[25],p.level],[0,[],0,1]);
  // Closed until level 10.
  b.forget();key(4);
  assert.deepEqual([b.of('locked').map(e=>e.level),p.sway],[[10],0]);
});

test('Long Chiến Ư Dã: price, five blows, and their damage at the first and the last rank',()=>{
  const skill=arcane[26];
  assert.deepEqual([skill.max,skill.mp,skill.cd,skill.reach,skill.lane,pack.lanes.length],[10,80,28,260,80,5]);
  assert.ok(Math.abs(skill.power*pack.lanes.length-9)<1e-9);
  for(const [rank,power] of [[1,1.8],[10,1.8*1.45]]) {
    const b=full(),{p,game,foe,key,of,forget}=b,m=foe(100);
    // Without the lessons of the inner art in the way, only the rank of the skill changes.
    p.level=rank===1?12:20;
    if(rank===1){p.kit.ranks.main4=1;p.kit.points=0;battle.setPoints(p,0)}
    assert.equal(rankOf(p,26),rank);
    b.ready();forget();
    const mp=p.mp;
    key(3);
    assert.deepEqual(of('cast').map(e=>[e.i,e.spell,e.follow]),[[26,26,true]]);
    assert.deepEqual([p.cd[26],p.mp],[28,mp-80]);
    const got=blows(b,m);
    assert.deepEqual(got.map(([,harm])=>harm),Array(5).fill(Math.round(stats(p).atk*power)));
    // Dragon n is 100 ahead at .4 + .12n + 100/420 seconds.
    assert.deepEqual(got.map(([step])=>step),[13,16,18,20,23]);
    assert.deepEqual(of('loose').map(e=>[e.i,e.x,e.y,e.angle]),[[26,p.x,p.y,0]]);
    assert.deepEqual(p.spells,[]);
    assert.equal(game.enemies.length,1);
  }
});

test('the pack strikes everyone in its way: reach, half width, behind and big bodies',()=>{
  const b=full(),{foe,key,advance}=b;
  // Only the measure of the road here; the walls are tried below.
  b.game.map=Object.assign(Object.create(b.game.map),{visible:()=>true});
  const aim=foe(100);
  const inside=[foe(260),foe(150,80),foe(150,-80),foe(-10)];
  const outside=[foe(262),foe(150,82),foe(150,-82),foe(-20)];
  const body=monsters.overlord.body;
  assert.ok(body>0);
  const big=[foe(200,80+body-1,1e6,'overlord'),foe(260+body-1,0,1e6,'overlord')];
  b.p.focus=aim.id;
  key(3);advance(40);
  const once=aim.max-aim.hp;
  for(const m of [...inside,...big])assert.equal(m.max-m.hp,once,'at '+(m.x-b.p.x)+','+(m.y-b.p.y));
  for(const m of outside)assert.equal(m.hp,m.max,'at '+(m.x-b.p.x)+','+(m.y-b.p.y));
});

test('it goes from where the hero stands when it is let go, and stays on that road',()=>{
  const b=full(),{p,foe,key,advance,of,game}=b,m=foe(150);
  p.focus=m.id;
  key(3);
  // While it gathers it goes where he goes.
  advance(2);p.y+=30;
  advance(7);
  const [loose]=of('loose');
  assert.deepEqual([loose.x,loose.y],[p.x,p.y]);
  // Once let go, it does not.
  p.y+=400;p.x-=60;
  assert.equal(blows(b,m,40).length,5);
  // Behind a wall nothing is struck.
  const walls=game.map;
  game.map=Object.assign(Object.create(walls),{visible:()=>false});
  b.ready();key(3);
  assert.equal(blows(b,m,40).length,0);
  game.map=walls;
});

test('the pack ends with a fall and a new battle',()=>{
  for(const end of [b=>{b.game.random=()=>.99;b.game.wound(b.p,1e9)},b=>b.order('restart')]) {
    const b=full(),m=b.foe(150);
    b.key(3);
    const got=blows(b,m,40,i=>{if(i===17)end(b)});
    assert.ok(got.length>0&&got.length<5,String(got.length));
    assert.deepEqual(b.p.spells,[]);
  }
});

test('by training he starts with R, then C, and renews the swaying only when it is over',()=>{
  const b=full(),{p,game,foe,advance,of}=b,m=foe(40);
  p.endless=true;p.focus=null;
  game.command(p,{type:'auto'});
  advance(14);
  assert.deepEqual(of('cast').slice(0,3).map(e=>e.i),[26,25,15]);
  b.forget();p.cd[25]=0;
  advance(20);
  assert.ok(!of('cast').some(e=>e.i===25));
  p.sway=.5;advance(30);
  assert.ok(of('cast').some(e=>e.i===25));
  assert.ok(m.hp<m.max);
});

test('the panel tells what both new skills do at every rank',()=>{
  for(const id of [25,26])for(let r=1;r<=10;r++) {
    const words=arcane[id].words(r);
    assert.ok(words.length===2&&words.every(w=>w.length>20&&!/NaN|undefined/.test(w)),id+' '+r);
  }
  assert.match(arcane[25].words(1)[1],/18% more dodge and 1% /);
  assert.match(arcane[25].words(10)[1],/30% more dodge and 2% /);
  assert.match(arcane[26].words(1)[1],/180%/);
});
