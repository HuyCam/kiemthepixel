'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../src/world.js');
require('../src/game.js');

const {Game,save,stats,sects,schools,gift,visible,dt}=VK;
const MONK=6,DUKE=7,LOTUS=8,VENOM=9,FROST=10;
const seconds=(advance,n)=>advance(Math.round(n/dt));
const close=(a,b,what)=>assert.ok(Math.abs(a-b)<.051,what+': '+a+' is not '+b);

// A level 120 hero of `school` on open ground, ranks by place in the list, and no foes but those placed.
function hero(school,learned={}) {
  const game=new Game(27),p=game.add('solo');
  const send=(type,fields={})=>game.command(p,{type,...fields});
  game.cheats=true;send('school',{i:school});send('dev',{what:'max'});
  const {key,first}=sects[school];
  for(const [k,r] of Object.entries(learned))p.arts[key][k]=r;
  game.enemies.forEach(m=>{m.hp=0;m.respawn=1e6});
  Object.assign(p,{x:870,y:50,mp:1e6});p.hp=stats(p).hp;game.random=()=>.5;
  const blows=[],clock={ticks:0},plain=game.hurt;
  // Every wound, with its time, and still dealt.
  game.hurt=function(who,m,amount,crit,kind) {
    blows.push({m,t:clock.ticks*dt,amount,kind});
    return plain.call(game,who,m,amount,crit,kind);
  };
  const advance=n=>{for(let i=0;i<n;i++){clock.ticks++;game.step()}};
  // Stunned foes stay where they are put; `free` ones live their own life.
  let next=0;
  const place=(dx,dy,more={})=>{
    const m=game.enemies[next++];
    Object.assign(m,{x:p.x+dx,y:p.y+dy,hp:1e7,respawn:0,stun:99,kind:'fox',...more});
    return m;
  };
  const free=(dx,dy,more={})=>place(dx,dy,{stun:0,...more});
  const cast=(k,target)=>{
    game.events=[];blows.length=0;clock.ticks=0;p.focus=target?.id??null;
    const done=game.use(p,first+k);p.focus=null;return done;
  };
  const hits=m=>blows.filter(b=>b.m===m).length;
  const sent=type=>game.events.filter(e=>e.type===type);
  return {game,p,send,advance,place,free,cast,hits,blows,sent,first,key};
}

test('five sects follow the six disciplines, each with its own block of ids and keys',()=>{
  assert.equal(schools.length,11);
  assert.deepEqual(schools.slice(6).map(s=>s.name[0]),['Thiếu Lâm','Đoàn Thị','Nga Mi','Ngũ Độc','Thúy Yên']);
  assert.deepEqual(schools.slice(6).map(s=>[s.range,s.damage]),[[55,.88],[96,.74],[96,.74],[96,.72],[96,.74]]);
  assert.deepEqual(Object.entries(sects).map(([school,s])=>[+school,s.key,s.first]),[[6,'monk',40],[7,'duke',50],[8,'lotus',60],[9,'venom',70],[10,'frost',80]]);
  const levels={monk:[[90,20],[100,10],[110,10],[120,10]],duke:[[90,20],[100,10],[110,10],[120,1],[120,9]],
    lotus:[[90,20],[100,10],[110,10],[120,10],[110,10]],venom:[[90,20],[100,10],[110,10],[120,10]],frost:[[90,20],[100,10],[110,10],[120,10]]};
  for(const [school,s] of Object.entries(sects)) {
    assert.deepEqual(s.skills.map(k=>[k.level,k.max]),levels[s.key],s.key);
    assert.ok(s.skills.every(k=>k.name.length===2));
  }
  const keys={6:[0,40,42,null],7:[0,50,52,54],8:[0,60,62,64],9:[0,70,72,73],10:[0,80,82,null]};
  for(const [school,row] of Object.entries(keys)) {
    const {p,send}=hero(+school);
    assert.deepEqual(VK.bindsOf(p),row);assert.equal(p.cd.length,90);
    assert.ok(p.cd.every(t=>t===0),'no holes');
    // Only what is used or a buff goes on a key, and no skill of another discipline.
    const s=sects[school];
    s.skills.forEach((skill,k)=>assert.equal(VK.castable(+school,s.first+k),!!(skill.power||skill.time||skill.effigy),skill.name[1]));
    for(const i of [1,2,3,4,11,19,25,39,s.first+9,s.first===40?50:40]){assert.ok(!VK.castable(+school,i));assert.equal(VK.skillOf(p,i),undefined)}
  }
});

test('below level 90 a sect has only its basic attack, and each skill is learned rank by rank',()=>{
  for(const [school,{key,first,skills}] of Object.entries(sects)) {
    const game=new Game(),p=game.add('p',{...VK.newHero(),school:+school,level:89,points:200});
    const send=(type,fields={})=>game.command(p,{type,...fields});
    skills.forEach((_,k)=>send('rank',{i:first+k}));
    assert.equal(p.points,200,key);
    game.events=[];send('skill',{i:1});assert.equal(game.events.at(-1).type,'locked');assert.equal(game.events.at(-1).level,90);
    p.level=120;send('skill',{i:1});assert.equal(game.events.at(-1).type,'unlearned');
    skills.forEach((skill,k)=>{
      for(let n=0;n<25;n++)send('rank',{i:first+k});
      assert.equal(p.arts[key][k],skill.max,skill.name[1]);assert.equal(VK.rankOf(p,first+k),skill.max);assert.equal(VK.topRank(first+k),skill.max);
    });
    assert.equal(p.points,200-skills.reduce((n,s)=>n+s.max,0));
    // Ids beyond the list, and the free block below, teach nothing.
    for(const i of [25,39,first+skills.length,1,VK.sworn])send('rank',{i});
    assert.equal(p.points,200-skills.reduce((n,s)=>n+s.max,0));
    // Another discipline neither learns nor counts them.
    p.x=0;send('school',{i:5});send('rank',{i:first});assert.equal(VK.rankOf(p,first),0);
  }
});

test('the new basic attacks: the staff sweeps an arc, the others strike one foe from afar',()=>{
  for(const [school,{key}] of Object.entries(sects)) {
    const {game,p,place,blows}=hero(+school),{range,damage}=schools[school];
    const near=place(40,0),beside=place(38,14),behind=place(-40,0),far=place(range+2,-20);
    p.focus=near.id;game.events=[];blows.length=0;
    assert.ok(game.use(p,0));
    assert.deepEqual(blows.map(b=>b.m),+school===MONK?[near,beside]:[near],key);
    assert.equal(blows[0].amount,Math.round(stats(p).atk*damage));
    const cast=game.events.find(e=>e.type==='cast');
    assert.deepEqual([cast.sect,cast.school,cast.i,cast.k,cast.tx,cast.ty],[key,+school,0,-1,near.x,near.y]);
    assert.equal(p.cd[0],.55);
  }
  const monk=hero(MONK),duke=hero(DUKE);
  assert.equal(stats(monk.p).def,stats(duke.p).def+6);
});

test('the Raksha staff spins five blows around the monk wherever he goes, with no guard',()=>{
  const {game,p,place,cast,advance,hits,blows,sent,send}=hero(MONK,{0:3});
  const around=place(60,0),behind=place(-90,0),outside=place(0,0),later=place(150,0);
  Object.assign(outside,{x:p.x-60,y:p.y-80});
  const mp=p.mp;assert.ok(cast(0));assert.equal(p.cd[40],6);assert.equal(p.mp,mp-40);
  assert.equal(p.chain,null);
  advance(1);assert.equal(hits(around),1);
  // Taking a wound while spinning costs the full amount.
  const hp=p.hp;game.wound(p,100);assert.equal(p.hp,hp-100);
  send('keys',{x:1,y:0});advance(20);send('keys',{x:0,y:0});
  const told=sent('blow');
  assert.deepEqual(told.map(e=>e.n),[0,1,2,3,4]);
  assert.ok(told[4].x>told[0].x+70,'the blows move with the hero');
  assert.equal(hits(outside),0);assert.ok(hits(later)>0);
  blows.filter(b=>b.m===around).forEach((b,n)=>close(b.t,dt+n*.15,'blow '+n));
  assert.equal(blows[0].amount,Math.round(stats(p).atk*1.05*1.1));
  assert.equal(p.acts.length,0);
});

test('drunken immortals drag every foe to the monk at once, never the Oni King nor through walls',()=>{
  const {game,p,place,free,cast,advance,hits,sent}=hero(MONK,{2:1});
  const a=place(140,0),b=place(-50,30),boss=place(90,20,{kind:'boss'}),outside=place(160,-10),close_=place(20,0);
  // Behind the tent of the camp: in reach, not in sight.
  const mp=p.mp;assert.ok(cast(2));assert.equal(p.cd[42],14);assert.equal(p.mp,mp-60);
  for(const m of [a,b])assert.ok(Math.abs(VK.dist(p,m)-24)<.5,'pulled');
  assert.ok(VK.dist(p,boss)>80);assert.equal(outside.x,p.x+160);assert.equal(close_.x,p.x+20);
  const pull=sent('pull')[0];
  assert.deepEqual(pull.foes.map(f=>[f.id,Math.round(f.x0-p.x),Math.round(f.y0-p.y)]).sort((x,y)=>x[0]-y[0]),[[a.id,140,0],[b.id,-50,30]]);
  for(const m of [a,b,boss,close_])m.stun=0;
  advance(7);assert.equal(hits(a),0);advance(1);
  for(const m of [a,b,boss,close_])assert.equal(hits(m),1);
  close(a.stun,.8,'stun');assert.ok(a.dazed>7.8&&a.dazed<=8);assert.ok(!(boss.stun>0));
  // A dazed foe is pulled again but not stunned again.
  a.stun=0;Object.assign(a,{x:p.x+100,y:p.y});p.cd.fill(0);p.attack=0;assert.ok(cast(2));assert.ok(VK.dist(p,a)<25);
  seconds(advance,.5);assert.equal(a.stun,0);
  // A wall between them: the foe stays.
  p.cd.fill(0);p.attack=0;Object.assign(p,{x:702,y:-40});
  const hidden=free(0,0,{stun:99});Object.assign(hidden,{x:702,y:-120});assert.ok(!visible(p,hidden));
  assert.ok(VK.dist(p,hidden)<150);assert.ok(cast(2));assert.deepEqual([hidden.x,hidden.y],[702,-120]);
});

test('the passives of Shaolin raise attack, health and defense and quicken its skills',()=>{
  const plain=hero(MONK),full=hero(MONK,{1:10,3:10});
  const a=stats(plain.p),b=stats(full.p);
  assert.equal(b.atk,Math.round(a.atk*1.3));assert.equal(b.hp,Math.round(a.hp*1.2));assert.equal(b.def,a.def+10);
  assert.equal(b.crit,a.crit+5);assert.equal(b.mp,a.mp);
  full.p.arts.monk[0]=1;full.place(40,0);
  assert.ok(full.cast(0));close(full.p.cd[40],6*.8,'cooldown');
  full.p.attack=0;assert.ok(full.game.use(full.p,0));assert.equal(full.p.cd[0],.55,'the basic attack keeps its rhythm');
  // None of it follows the hero to another discipline.
  full.p.x=0;full.send('school',{i:5});plain.p.x=0;plain.send('school',{i:5});assert.deepEqual(stats(full.p),stats(plain.p));
});

test('six meridian swords: six beams in turn that pierce a line, all of them striking the one aimed at',()=>{
  for(const far of [30,100,160]) {
    const {p,place,cast,advance,hits,blows,sent}=hero(DUKE,{0:1});
    const target=place(far,0),behind=place(-40,0),aside=place(60,45);
    assert.ok(cast(0,target));assert.equal(p.cd[50],5);
    seconds(advance,1);
    assert.equal(hits(target),6,'at '+far);assert.equal(hits(behind),0);assert.equal(hits(aside),0);
    blows.filter(b=>b.m===target).forEach((b,n)=>close(b.t,.1+n*.1,'beam '+n));
    const told=sent('blow');
    assert.deepEqual(told.map(e=>e.n),[0,1,2,3,4,5]);
    assert.ok(new Set(told.map(e=>e.angle)).size===6&&told.every(e=>Math.abs(e.angle)<=.1201));
    assert.ok(told.every(e=>e.reach===160&&e.lane===15));
  }
  const {p,place,cast,advance,hits}=hero(DUKE,{0:1});
  const a=place(50,0),b=place(120,0),c=place(158,0),beyond=place(175,0);
  cast(0,c);seconds(advance,1);
  assert.deepEqual([a,b,c,beyond].map(hits),[6,6,6,0]);
});

test('a cast that hits stores one Sparse Shadow, up to three; a miss stores none',()=>{
  const {game,p,place,cast,advance,sent}=hero(DUKE,{0:1,2:1});
  assert.ok(cast(0));seconds(advance,1);assert.equal(p.shade,0);
  const m=place(100,0),n=place(130,0);
  for(const [k,held] of [[0,1],[2,2],[0,3],[2,3]]) {
    p.cd.fill(0);p.attack=0;assert.ok(cast(k,m));seconds(advance,1);assert.equal(p.shade,held);
    if(held<4&&sent('charge').length)assert.deepEqual(sent('charge').map(e=>[e.n,e.max,e.gain]),[[held,3,true]]);
  }
});

test('the heaven-shaking sword is one wide beam that pushes foes back, but not the Oni King',()=>{
  const {p,place,cast,advance,hits,blows}=hero(DUKE,{2:1});
  const a=place(80,30),b=place(100,-30),boss=place(120,0,{kind:'boss'}),aside=place(80,40),behind=place(-50,0);
  const mp=p.mp;assert.ok(cast(2,boss));assert.equal(p.cd[52],12);assert.equal(p.mp,mp-60);
  advance(6);assert.equal(blows.length,0);advance(1);
  assert.deepEqual([a,b,boss,aside,behind].map(hits),[1,1,1,0,0]);
  assert.equal(blows[0].amount,Math.round(stats(p).atk*4.8));
  close(a.x-p.x,125,'pushed');close(b.x-p.x,145,'pushed');assert.equal(boss.x,p.x+120);
});

test('hidden fragrance: a basic attack that hits may store a shadow, only with the skill learned',()=>{
  const without=hero(DUKE),{game,p,place}=hero(DUKE,{3:1});
  const swing=()=>{p.attack=0;p.cd.fill(0);assert.ok(game.use(p,0))};
  // No target: nothing is stored, whatever the luck.
  game.random=()=>0;swing();assert.equal(p.shade,0);
  place(60,0);
  game.random=()=>.26;swing();assert.equal(p.shade,0);
  game.random=()=>.24;for(const n of [1,2,3,3]){swing();assert.equal(p.shade,n)}
  without.game.random=()=>0;without.place(60,0);without.game.use(without.p,0);assert.equal(without.p.shade,0);
});

test('a sparse shadow needs a stored charge: without one it does nothing and says why',()=>{
  const {game,p,send,place,cast,advance,hits,sent}=hero(DUKE,{4:1});
  const m=place(100,0),near=place(130,20),outside=place(100,60);
  const mp=p.mp;game.events=[];
  send('skill',{i:3});assert.deepEqual(sent('uncharged').length,1);assert.equal(p.mp,mp);assert.equal(p.cd[54],0);assert.equal(sent('cast').length,0);
  // Training passes it by without a word.
  p.focus=m.id;p.auto=true;advance(10);assert.equal(sent('uncharged').length,1);assert.equal(sent('cast').filter(e=>e.i===54).length,0);
  p.auto=false;seconds(advance,2);
  p.shade=2;p.attack=0;p.cd.fill(0);p.mp=1e6;assert.ok(cast(4,m));
  assert.equal(p.shade,1);assert.equal(p.cd[54],1.5);assert.equal(p.mp,1e6-15);
  assert.deepEqual(sent('charge').map(e=>[e.n,e.gain]),[[1,false]]);
  advance(4);assert.equal(hits(m),0);advance(1);assert.deepEqual([m,near,outside].map(hits),[1,1,0]);
  assert.equal(hits(m),1);seconds(advance,1);assert.equal(hits(m),1);
});

test('charges and blows under way end with a death and a new discipline',()=>{
  for(const end of ['death','school']) {
    const {game,p,send,place,cast,advance,blows}=hero(DUKE,{0:1,4:1});
    const m=place(100,0);p.shade=3;assert.ok(cast(0,m));advance(3);assert.ok(p.acts.length&&blows.length);
    if(end==='death')game.wound(p,1e9);else{p.x=0;send('school',{i:6});p.x=870}
    assert.equal(p.acts.length,0);assert.equal(p.shade,0);
    const before=blows.length;seconds(advance,1);assert.equal(blows.length,before);
  }
  // Choosing the discipline in use again keeps what was stored.
  const {p,send}=hero(DUKE);p.shade=2;p.x=0;send('school',{i:7});assert.equal(p.shade,2);
});

test('nothing of a sect strikes from the village',()=>{
  for(const [school,{skills}] of Object.entries(sects))for(const [k,skill] of skills.entries()) {
    if(!skill.power)continue;
    const {p,place,cast,advance,blows}=hero(+school,{[k]:1});
    const m=place(100,0);p.shade=1;
    assert.ok(cast(k,m));
    // Home before the first blow lands.
    if(!skill.pull){p.x=0;m.x=40;seconds(advance,2);assert.equal(blows.length,0,skill.name[1])}
    // Cast there: the foe just outside is not touched.
    p.x=260;p.cd.fill(0);p.attack=0;p.mp=1e6;p.shade=1;const out=place(0,0);Object.assign(out,{x:290,y:p.y});
    assert.ok(cast(k));seconds(advance,2);assert.equal(blows.length,0,skill.name[1]);assert.equal(out.x,290);
  }
});

test('wind and frost shatter shadows falls three times on the spot that was aimed at',()=>{
  const {p,place,cast,advance,hits,blows,sent}=hero(LOTUS,{0:2});
  const m=place(100,0),near=place(100,57),outside=place(100,-60);
  assert.ok(cast(0,m));assert.equal(p.cd[60],5);
  advance(1);m.x+=80;seconds(advance,1.2);
  assert.deepEqual([m,near,outside].map(hits),[0,3,0]);
  blows.forEach((b,n)=>close(b.t,.3+n*.2,'blow '+n));
  assert.equal(blows[0].amount,Math.round(stats(p).atk*1.35*1.05));
  assert.deepEqual(sent('blow').map(e=>[e.n,e.x-p.x,e.area]),[[0,100,58],[1,100,58],[2,100,58]]);
});

test('sword shadow circles its mistress and heals her for every blow that hits',()=>{
  const {game,p,place,cast,advance,hits,send}=hero(LOTUS,{4:1});
  const max=stats(p).hp,m=place(100,0);
  p.hp=100;p.rest=999;assert.ok(cast(4,m));assert.equal(p.cd[64],12);
  send('keys',{x:-1,y:0});advance(6);send('keys',{x:0,y:0});
  assert.equal(hits(m),0);advance(1);
  assert.equal(hits(m),0,'she ran out of reach');
  assert.equal(p.hp,100,'a blow that hits nobody heals nothing');
  m.x=p.x+50;advance(20);
  assert.equal(hits(m),3);close((p.hp-100)/max,3*.015,'healed');assert.equal(p.acts.length,0);
});

test('Buddha light strengthens and heals the hero and allies nearby, once a second',()=>{
  const {game,p,cast,advance}=hero(LOTUS,{2:5});
  const ally=game.add('ally'),far=game.add('far');
  Object.assign(ally,{x:p.x+100,y:p.y});Object.assign(far,{x:p.x+200,y:p.y});
  const might=game.might(ally),mp=p.mp;
  assert.ok(cast(2));assert.equal(p.cd[62],28);assert.equal(p.mp,mp-45);
  assert.deepEqual([p.halo,ally.halo,far.halo],[20,20,0]);
  assert.ok(Math.abs(game.might(ally)-might*1.1)<1e-9);
  // No natural recovery, so only the light heals.
  const max=stats(ally).hp;let healed=0;
  for(let n=0;n<460;n++) {
    ally.rest=9;ally.hp=1;advance(1);healed+=ally.hp-1;
  }
  close(healed/max,20*.0075,'twenty heals');
  assert.equal(ally.halo,0);assert.equal(game.might(ally),might);
});

test('flower under leaves widens reach and area of the active Emei skills, never the basic attack',()=>{
  const short=hero(LOTUS,{0:1,4:1}),long=hero(LOTUS,{0:1,3:10,4:1});
  for(const [all,expect] of [[short,0],[long,1]]) {
    const {p,place,cast,advance,hits}=all;
    const m=place(180,0),edge=place(180,66);
    assert.ok(cast(0,m));seconds(advance,1);
    // 180 is out of the plain reach of 155, and 66 out of the plain area of 58.
    assert.deepEqual([hits(m)>0,hits(edge)>0],[!!expect,!!expect]);
    m.x=p.x+120;edge.x=p.x+3000;p.cd.fill(0);p.attack=0;assert.ok(cast(4,m));seconds(advance,1.2);
    assert.equal(hits(m),expect*4);
    m.x=p.x+100;p.cd.fill(0);p.attack=0;all.blows.length=0;
    all.game.use(p,0);assert.equal(hits(m),0,'the basic attack reaches 96');
  }
});

test('the yin wind strikes a cone twice and poisons; poison ticks four times and never stacks',()=>{
  const {game,p,place,cast,advance,hits,blows,sent}=hero(VENOM,{0:1});
  const ahead=place(100,0),angled=place(40,45),side=place(10,60),behind=place(-40,0);
  assert.ok(cast(0,ahead));assert.equal(p.cd[70],5);
  advance(5);assert.deepEqual([ahead,angled,side,behind].map(hits),[1,1,0,0]);
  close(ahead.venom,4-dt,'venom');assert.equal(ahead.venomHarm,Math.round(stats(p).atk*.25));assert.ok(!(ahead.burn>0));
  advance(7);assert.equal(hits(ahead),2);assert.equal(sent('blow').length,2);
  seconds(advance,6);
  const ticks=blows.filter(b=>b.m===ahead&&b.kind==='venom');
  assert.equal(ticks.length,4);assert.ok(ticks.every(b=>b.amount===Math.round(stats(p).atk*.25)));
  // The second gust refreshed the time without putting off the tick.
  close(ticks[0].t,1.25,'first tick');close(ticks[1].t,2.25,'second tick');
  assert.equal(ahead.venom,0);
  // Poisoned again halfway: it starts over, one tick a second as before.
  blows.length=0;p.cd.fill(0);p.attack=0;cast(0,ahead);seconds(advance,2);p.cd.fill(0);p.attack=0;p.focus=ahead.id;game.use(p,70);p.focus=null;
  seconds(advance,8);
  const later=blows.filter(b=>b.m===ahead&&b.kind==='venom');
  later.slice(1).forEach((b,n)=>close(b.t-later[n].t,1,'one a second'));
  assert.ok(later.length>=5&&later.length<=6,String(later.length));
  // Severed sinews: stronger poison.
  const strong=hero(VENOM,{0:1,1:10}),m=strong.place(80,0);strong.cast(0,m);strong.advance(5);
  assert.equal(m.venomHarm,Math.round(stats(strong.p).atk*.25*1.5));
  const bare=hero(VENOM,{0:1});assert.equal(stats(strong.p).atk,Math.round(stats(bare.p).atk*1.3));
});

test('the bone-melting palm marks: a foe is hurt for moving, at most twice a second',()=>{
  const {game,p,place,cast,advance,blows,sent}=hero(VENOM,{2:1});
  const m=place(100,0),still=place(100,30),boss=place(120,-30,{kind:'boss'}),outside=place(100,60);
  assert.ok(cast(2,m));assert.equal(p.cd[72],12);
  advance(6);assert.equal(blows.length,0);advance(1);
  assert.deepEqual(blows.map(b=>b.m),[m,still,boss]);assert.equal(sent('blow')[0].area,55);
  for(const o of [m,still,boss]){assert.ok(o.mark>5.9);close(o.venom,4-dt,'venom')}
  assert.ok(!(outside.mark>0));
  const wounds=o=>blows.filter(b=>b.m===o&&b.kind==='mark');
  seconds(advance,.5);assert.equal(wounds(still).length,0);
  // Dragged back and forth much faster than twice a second would pay for.
  const from=blows.length;
  for(let n=0;n<40;n++){m.x+=n%2?15:-15;advance(1)}
  assert.equal(wounds(m).length,4);assert.equal(wounds(m)[0].amount,Math.round(stats(p).atk*.35));
  wounds(m).slice(1).forEach((b,n)=>assert.ok(b.t-wounds(m)[n].t>.49));
  // Walking 19 units does nothing; the twentieth does.
  for(let n=0;n<19;n++){boss.x+=1;advance(1)}assert.equal(wounds(boss).length,0);boss.x+=1;advance(1);assert.equal(wounds(boss).length,1);
  seconds(advance,6);assert.equal(m.mark,0);const n=wounds(m).length;m.x+=200;advance(2);assert.equal(wounds(m).length,n);
});

test('plum for peach: the target is held, and wounds dealt near the straw effigy are echoed to it once',()=>{
  const {game,p,place,free,cast,advance,blows,sent}=hero(VENOM,{3:1});
  const target=free(120,0),other=place(80,10),away=place(-90,0);
  const mp=p.mp;assert.ok(cast(3,target));assert.equal(p.cd[73],20);assert.equal(p.mp,mp-60);
  close(target.held,2,'held');assert.equal(blows.length,0,'no damage of its own');
  const z=p.effigy,told=sent('effigy')[0];
  assert.ok(Math.abs(Math.abs(z.x-target.x)-22)<1e-9&&z.y===target.y);
  assert.deepEqual([told.x,told.y,told.target,told.time,told.radius],[z.x,z.y,target.id,6,120]);
  assert.ok(!(target.dazed>0));
  const x=target.x;seconds(advance,1.8);assert.equal(target.x,x);seconds(advance,.4);assert.ok(target.x<x,'free after two seconds');
  Object.assign(target,{stun:99,hp:1e7});
  const strike=m=>{blows.length=0;game.hurt(p,m,1000);return blows.map(b=>[b.m,b.amount,b.kind])};
  assert.deepEqual(strike(other),[[other,1000,undefined],[target,330,'echo']]);
  // The target's own wounds are echoed once, and the echo is never echoed.
  assert.deepEqual(strike(target),[[target,1000,undefined],[target,330,'echo']]);
  // Too far from the effigy.
  assert.ok(VK.dist(away,z)>120);assert.deepEqual(strike(away),[[away,1000,undefined]]);
  // Poison is a wound of this hero too.
  Object.assign(other,{venom:4,venomNext:.05,venomBy:p.id,venomHarm:100});blows.length=0;advance(1);
  assert.deepEqual(blows.map(b=>[b.m,b.amount,b.kind]),[[other,100,'venom'],[target,33,'echo']]);
  other.venom=0;
  // Nothing is sent from the village.
  p.x=0;assert.equal(strike(other).length,1);p.x=870;
  seconds(advance,4);assert.equal(p.effigy,null);assert.equal(strike(other).length,1);
});

test('the effigy grows with rank, needs a target, spares the Oni King the hold, and ends with its maker',()=>{
  const top=hero(VENOM,{3:10});
  const boss=top.place(100,0,{kind:'boss',stun:0}),other=top.place(80,0);
  const mp=top.p.mp;top.game.events=[];
  Object.assign(boss,{x:top.p.x+200});other.x=top.p.x+210;
  assert.ok(!top.cast(3));assert.equal(top.p.mp,mp);assert.equal(top.p.cd[73],0);
  top.send('skill',{i:3});assert.equal(top.sent('aimless').length,1);
  Object.assign(boss,{x:top.p.x+100});other.x=top.p.x+80;
  assert.ok(top.cast(3,boss));assert.ok(!(boss.held>0));assert.equal(top.p.effigy.share,.6);
  top.blows.length=0;top.game.hurt(top.p,other,1000);assert.equal(top.blows[1].amount,600);
  // A dead target hears no more, and neither does whoever rises on its spot.
  other.hp=1e7;boss.hp=1;top.game.hurt(top.p,boss,5);assert.equal(top.p.effigy.target,null);
  Object.assign(boss,{hp:1000});top.blows.length=0;top.game.hurt(top.p,other,1000);assert.equal(top.blows.length,1);
  for(const end of ['death','school']) {
    const {game,p,send,place,cast}=hero(VENOM,{3:1}),m=place(100,0);
    assert.ok(cast(3,m));assert.ok(p.effigy);
    if(end==='death')game.wound(p,1e9);else{p.x=0;send('school',{i:5})}
    assert.equal(p.effigy,null);
  }
  // Out of reach but chosen: the hero runs there first.
  const run=hero(VENOM,{3:1}),far=run.place(200,0);run.p.focus=far.id;
  run.send('skill',{i:3});assert.equal(run.p.pending,73);
});

test('the ice fairy flies ahead, pierces and slows; the Oni King is not slowed',()=>{
  const {game,p,place,free,cast,advance,hits,blows,sent}=hero(FROST,{0:1});
  const near=place(40,0),far=place(160,20),wide=place(80,35),behind=place(-60,0),boss=place(100,-20,{kind:'boss'});
  assert.ok(cast(0,near));assert.equal(p.cd[80],5);
  advance(2);assert.equal(blows.length,0);
  seconds(advance,.6);
  assert.deepEqual([near,far,wide,behind,boss].map(hits),[1,1,0,0,1]);
  const at=m=>blows.find(b=>b.m===m).t;
  assert.ok(at(near)<at(far));close(at(far),.15+160/480,'arrives');
  assert.equal(blows[0].amount,Math.round(stats(p).atk*3.3));
  assert.ok(near.slow>2&&near.slow<=3);assert.equal(near.slowBy,.35);assert.ok(!(boss.slow>0));
  const told=sent('blow');assert.equal(told.length,1);assert.deepEqual([told[0].pace,told[0].reach,told[0].lane],[480,165,28]);
  assert.equal(p.acts.length,0);
  // A slowed foe walks at 65% of its pace.
  const walk=slow=>{const all=hero(FROST),m=all.free(60,0,{slow,slowBy:.35});const x=m.x;all.advance(10);return x-m.x};
  close(walk(3)/walk(0),.65,'pace');
});

test('ten-sided ambush hides hero and allies: foes lose them and cannot choose them',()=>{
  const {game,p,free,cast,advance}=hero(FROST,{2:1});
  const ally=game.add('ally'),home={x:game.enemies[0].x,y:game.enemies[0].y},m=free(0,0);
  Object.assign(m,home,{kind:'rogue'});Object.assign(p,{x:home.x+50,y:home.y,rest:0});Object.assign(ally,{x:home.x+55,y:home.y});
  advance(2);assert.ok(m.aggro==='solo'||m.aggro==='ally');
  const might=game.might(p),mp=p.mp;
  assert.ok(cast(2));assert.equal(p.cd[82],25);assert.equal(p.mp,mp-45);
  assert.deepEqual([p.veil,ally.veil],[6,6]);assert.ok(Math.abs(game.might(p)-might*1.12)<1e-9);
  // In the middle of a swing: nobody is wounded.
  m.x=p.x+5;m.charge=.05;const hp=p.hp,other=ally.hp;
  advance(1);assert.equal(m.aggro,null);assert.equal(p.hp,hp);assert.equal(ally.hp,other);
  seconds(advance,5);assert.equal(m.aggro,null);assert.ok(p.hp>=hp);
  seconds(advance,3);assert.equal(p.veil,0);assert.ok(m.aggro,'seen again once the mist lifts');
});

test('a kill from hiding adds a second to the ambush, never above ten',()=>{
  const {game,p,place,cast}=hero(FROST,{2:10});
  assert.ok(cast(2));assert.ok(Math.abs(game.might(p)-1.3)<1e-9);
  const kill=()=>{const m=place(40,0);m.hp=1;game.strike(p,m,1);assert.equal(m.hp,0)};
  kill();assert.equal(p.veil,7);
  for(let n=0;n<6;n++)kill();assert.equal(p.veil,10);
  p.veil=0;kill();assert.equal(p.veil,0);
});

test('ice heart bursts when wounded, freezes those around, at most once a second',()=>{
  const {game,p,place,advance,hits,blows,sent}=hero(FROST,{3:1});
  const near=place(40,0,{stun:0}),boss=place(-50,0,{kind:'boss',stun:0}),outside=place(70,0,{stun:0});
  game.random=()=>.25;game.wound(p,10);assert.equal(blows.length,0,'chance is 24% at rank 1');
  game.random=()=>.23;const x=near.x;game.wound(p,10);
  assert.deepEqual([near,boss,outside].map(hits),[1,1,0]);
  assert.equal(blows[0].amount,Math.round(stats(p).atk*.9*(.9+.2*.23)));
  assert.equal(near.frozen,1);assert.equal(near.dazed,8);assert.ok(!(boss.frozen>0));assert.ok(!(near.stun>0));
  assert.deepEqual(sent('shatter').map(e=>[e.radius,e.i,e.struck.length]),[[62,83,2]]);
  game.wound(p,10);assert.equal(blows.length,2,'once a second');
  seconds(advance,.9);assert.equal(near.x,x,'frozen foes stand');
  seconds(advance,.2);assert.ok(near.x<x);
  blows.length=0;p.hp=stats(p).hp;game.wound(p,10);assert.equal(blows.length,2);
  assert.equal(near.frozen,0,'dazed: not frozen again');
  // Not from the village, not by the dead, and not without the skill.
  seconds(advance,2);blows.length=0;p.x=200;game.wound(p,10);assert.equal(blows.length,0);p.x=870;
  game.wound(p,1e9);assert.equal(blows.length,0);
  const bare=hero(FROST);bare.place(30,0);bare.game.random=()=>0;bare.game.wound(bare.p,10);assert.equal(bare.blows.length,0);
});

test('a burst of ice that kills the attacker ends its blow',()=>{
  const {game,p,free,advance}=hero(FROST,{3:10});
  const friend=game.add('friend'),home={x:game.enemies[0].x,y:game.enemies[0].y};
  const m=free(0,0,{kind:'rogue',hp:1,charge:.05,cd:9});
  Object.assign(m,home);Object.assign(p,{x:home.x+20,y:home.y});Object.assign(friend,{x:home.x+22,y:home.y});game.random=()=>0;const hp=friend.hp;
  advance(1);assert.equal(m.hp,0);assert.equal(friend.hp,hp);
});

test('every state on a foe is gone when it rises again',()=>{
  const {game,p,place,advance}=hero(VENOM);
  const m=place(100,0);
  Object.assign(m,{venom:3,venomNext:.5,venomBy:p.id,venomHarm:5,slow:3,slowBy:.35,mark:5,markWalk:12,markWait:.3,held:2,frozen:1,stun:1,dazed:8,hp:1});
  game.hurt(p,m,5);assert.equal(m.hp,0);m.respawn=.05;advance(2);
  assert.ok(m.hp>0);
  for(const k of ['venom','venomNext','slow','mark','markWalk','markWait','held','frozen','stun','dazed','charge'])assert.equal(m[k],0,k);
});

test('sect ranks and keys survive a save; a damaged entry is dropped alone',()=>{
  const {game,p,send}=hero(MONK,{0:3,2:2});
  p.arts.duke=[0,0,0,0,7];p.points=5;
  send('bind',{i:42,slot:3});assert.deepEqual(VK.bindsOf(p),[0,40,null,42]);
  const kept=save(p),again=data=>save(game.add('x',JSON.parse(JSON.stringify(data))));
  assert.deepEqual(kept.arts,{monk:[3,0,2,0],duke:[0,0,0,0,7]});assert.deepEqual(kept.binds,{6:[0,40,null,42]});
  assert.deepEqual(again(kept),kept);
  assert.equal(JSON.stringify(save(game.add('c',VK.refit(kept)))),JSON.stringify(kept));
  // Each damaged list goes alone, with the keys that need it.
  for(const monk of [[99,0,0,0],[-1,0,0,0],[.5,0,0,0],[1,0,0,0,0],'x',{},null,[null,0,0,0]]) {
    const back=again({...kept,arts:{...kept.arts,monk}});
    assert.equal(back.level,120,JSON.stringify(monk));
    assert.deepEqual(back.arts,{duke:[0,0,0,0,7]});
    // Key 4 held a learned skill, which starts on a key anyway.
    assert.deepEqual(back.binds,{6:[0,40,null,42]});
  }
  for(const arts of ['x',5,null,[1,2],{nobody:[1]}]) {
    const back=again({...kept,arts});assert.equal(back.level,120);assert.ok(!('arts' in back));
  }
  // Too low for the skill.
  assert.ok(!('arts' in again({...kept,level:89})));
  // A list from before a skill was added is filled up.
  const short={...kept,arts:{monk:[4],duke:[2,1]}};
  assert.deepEqual(again(short).arts,{monk:[4,0,0,0],duke:[2,1,0,0,0]});
  assert.equal(JSON.stringify(save(game.add('r',VK.refit(short)))),JSON.stringify(VK.refit(short)));
  // All zeros is the same as nothing.
  assert.ok(!('arts' in again({...kept,arts:{monk:[0,0,0,0]}})));
});

test('keys of a sect may be empty; unlearned or foreign skills do not stay on one',()=>{
  const {game,p,send}=hero(DUKE,{4:1});
  const kept=save(p),back=row=>save(game.add('x',{...kept,binds:{7:row}})).binds;
  assert.deepEqual(back([54,null,null,0]),{7:[54,null,null,0]});
  assert.deepEqual(back([null,null,null,null]),{7:[null,null,null,null]});
  for(const row of [[0,51,52,54],[0,40,52,54],[0,0,52,54],[0,1,52,54],[0,59,52,54],[0,50,52]])assert.equal(back(row),undefined,String(row));
  // A skill that does not start on a key needs to have been learned to sit there.
  const frost=hero(FROST),base=save(frost.p);
  assert.equal(save(frost.game.add('x',{...base,binds:{10:[0,83,82,null]}})).binds,undefined);
  // Other disciplines keep their rule: only the heavenly spear and the sects have empty keys.
  assert.equal(save(game.add('x',{...kept,binds:{5:[null,19,20,21]}})).binds,undefined);
  send('bind',{i:50,slot:0});assert.deepEqual(VK.bindsOf(p),[0,50,52,54],'unlearned skills are not bound');
});

test('saves from before the sects load unchanged, and a new hero writes no new field',()=>{
  const game=new Game();
  for(const school of [0,1,2,3,4,5]) {
    const old={name:'Lăng Vân',x:320,y:-8,hp:900,mp:400,level:120,xp:0,coins:60,potions:5,school,quest:0,count:0,kills:0,bounties:0,
      gear:[0,1,2].map(slot=>({slot,tier:1,plus:0})),bag:[],ranks:[1,1,1,1],points:7};
    if(school===5)Object.assign(old,{swords:[1,2,3,4,5,6],binds:{5:[0,19,20,24]}});
    assert.equal(JSON.stringify(save(game.add('old',JSON.parse(JSON.stringify(old))))),JSON.stringify(old));
  }
  assert.ok(!('arts' in save(game.add('new'))));assert.ok(!('arts' in VK.newHero()));
  for(const school of [6,7,8,9,10]) {
    const p=game.add('s',{...VK.newHero(),school});
    assert.equal(p.school,school);assert.deepEqual(save(p),{...VK.newHero(),school});
  }
});

test('the dev reset gives back every sect point and clears its keys',()=>{
  const {game,p,send}=hero(LOTUS);
  send('rank',{i:60});send('rank',{i:60});send('rank',{i:64});p.x=0;send('school',{i:9});send('rank',{i:70});
  p.x=870;send('bind',{i:70,slot:2});p.shade=1;
  const points=p.points;send('dev',{what:'reset'});
  assert.equal(p.points,points+4);assert.ok(Object.values(p.arts).flat().every(r=>r===0));
  assert.deepEqual(p.binds,{});assert.ok(!('arts' in save(p)));
});

test('training uses the sect skills on its keys and picks up what it needs',()=>{
  for(const [school,{key,first,skills}] of Object.entries(sects)) {
    const {game,p,free,send,advance,sent}=hero(+school,Object.fromEntries(skills.map((s,k)=>[k,1])));
    const m=free(60,0);game.events=[];p.shade=0;
    send('auto');seconds(advance,4);
    const used=new Set(sent('cast').map(e=>e.i));
    const bound=VK.bindsOf(p).filter(i=>i!==null&&i!==0);
    // The shadow waits for a charge that nothing here gives.
    for(const i of bound)if(!skills[i-first].charged)assert.ok(used.has(i),key+' '+i);
    assert.equal(sent('uncharged').length,0);assert.ok(m.hp<1e7);
  }
});
