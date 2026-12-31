'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../src/world.js');
require('../src/game.js');

const {open,visible,path,spawns,npcs,Game,save,stats,need,cost,sale}=VK;
function setup(seed=27) {
  const game=new Game(seed);
  const p=game.add('solo');
  const send=(type,fields={})=>game.command(p,{type,...fields});
  const advance=n=>{for(let i=0;i<n;i++)game.step()};
  return {game,p,send,advance};
}

test('every NPC, enemy and boss is on reachable ground',()=>{
  for(const point of [...npcs,...spawns]){
    assert.ok(open(point.x,point.y));
    let pos={x:0,y:0};
    for(const next of path(pos,point)){
      assert.ok(visible(pos,next));pos=next;
    }
    assert.equal(pos.x,point.x);assert.equal(pos.y,point.y);
  }
  assert.ok(open(200,0));assert.ok(!open(200,72));assert.ok(!open(-142,166));
});

test('walking to water stops on shore and manual movement cancels a route',()=>{
  const {p,send,advance}=setup();
  send('walk',{x:-142,y:166});advance(100);
  assert.ok(open(p.x,p.y));assert.ok(VK.dist(p,{x:-142,y:166})>40);
  send('guide');assert.ok(p.seeking);
  send('keys',{x:1,y:0});assert.equal(p.seeking,false);assert.equal(p.route.length,0);
  advance(60);assert.ok(open(p.x,p.y));send('keys',{x:0,y:0});assert.equal(p.manual,null);
});

test('all story objectives and a repeatable bounty work without teleporting',()=>{
  const {game,p,send}=setup();
  for(let i=0;i<=6;i++){
    assert.equal(p.quest,i);
    send('guide');
    for(let n=0;n<1200&&p.seeking;n++) {
      game.step();assert.ok(open(p.x,p.y));
    }
    assert.equal(p.seeking,false);
    assert.equal(p.quest,Math.min(6,i+1));
  }
  assert.equal(p.gear[0].tier,2);assert.equal(p.gear[2].tier,5);
  assert.equal(p.bounties,1);assert.ok(p.level>=6);assert.ok(p.kills>=20);
  assert.ok(game.events.some(e=>e.type==='talk'&&e.npc==='smith'));
});

test('heroes run at one speed with keys and along routes',()=>{
  const {p,send,advance}=setup();
  for(const go of [()=>send('keys',{x:1,y:0}),()=>send('walk',{x:60,y:0})]){
    p.x=0;p.y=0;send('stop');go();advance(6);
    assert.ok(Math.abs(Math.hypot(p.x,p.y)-168*6*VK.dt)<.5);
  }
});

test('a new hero starts as the flame spear, with a skill to cast from the first level',()=>{
  const {p,send}=setup();
  assert.equal(p.school,3);assert.equal(p.level,1);
  send('skill',{i:1});
  assert.ok(p.cd[1]>0);
});
test('skill locks, costs, cooldowns, rank points and monster respawn',()=>{
  const {game,p,send,advance}=setup();
  p.school=0;
  const m=game.enemies[0];p.x=m.x-20;p.y=m.y;
  send('skill',{i:3});assert.equal(p.cd[3],0);
  const mp=p.mp;send('skill',{i:1});
  assert.equal(p.mp,mp-12);const hp=m.hp;
  advance(5);send('skill',{i:1});assert.equal(m.hp,hp);
  game.grant(p,need(1),0);assert.equal(p.level,2);
  send('rank',{i:2});assert.equal(p.points,0);assert.equal(p.ranks[2],2);
  send('rank',{i:2});assert.equal(p.ranks[2],2);
  m.hp=1;send('skill',{i:0});assert.equal(m.hp,0);
  send('home');advance(242);assert.equal(m.hp,VK.monsters.fox.hp);
});

test('potion, buying and refining obey distance, cost and cooldown',()=>{
  const {p,send}=setup();
  p.hp=1;send('potion');assert.ok(p.hp>1);send('potion');assert.equal(p.potions,4);
  send('buy');send('forge',{i:0});assert.equal(p.coins,60);
  Object.assign(p,{x:-146,y:24});send('buy');assert.equal(p.coins,48);assert.equal(p.potions,5);
  Object.assign(p,{x:51,y:109});const price=cost(p.gear[0]),atk=stats(p).atk;
  send('forge',{i:0});assert.equal(p.coins,48-price);assert.ok(stats(p).atk>atk);
  send('forge',{i:0});assert.equal(p.gear[0].plus,1);
});

test('bag swaps, selling, save roundtrip and invalid save recovery',()=>{
  const {p,send,game}=setup();
  p.bag.push({slot:1,tier:4,plus:1});
  const first=p.gear[1];
  send('equip',{i:0});assert.equal(p.bag[0],first);
  send('sell',{i:0});assert.equal(p.coins,60+sale(first));assert.equal(p.bag.length,0);
  send('auto');const data=save(p);
  assert.equal(data.auto,undefined);
  const reload=game.add('again',data);
  assert.deepEqual(save(reload),data);
  reload.gear[1].tier=3;assert.equal(data.gear[1].tier,4);
  assert.deepEqual(save(game.add('corrupt',{...data,gear:[]})),VK.newHero());
});

test('two nearby players share a kill, distant players do not',()=>{
  const {game,p,send}=setup();
  const friend=game.add('friend'),far=game.add('far'),m=game.enemies[0];
  for(const u of [p,friend]){u.x=m.x-15;u.y=m.y;u.quest=1}
  m.hp=1;send('skill',{i:0});
  assert.equal(friend.xp,p.xp);assert.equal(p.count,1);assert.equal(friend.count,1);
  assert.equal(far.xp,0);assert.equal(far.kills,0);
});

test('death cancels training and restores the hero in town',()=>{
  const {game,p,send,advance}=setup();const m=game.enemies[16];
  p.x=m.x;p.y=m.y;p.hp=1;p.potions=0;m.charge=.05;
  send('auto');advance(1);
  assert.equal(p.auto,false);assert.equal(p.x,0);assert.equal(p.y,0);assert.equal(p.hp,stats(p).hp);
});

test('disciplines change the weapon, reach, cleave and party healing',()=>{
  const {game,p,send}=setup();
  const a=game.enemies[0],b=game.enemies[1],ally=game.add('ally');
  const bladeDefense=stats(p).def;
  send('school',{i:1});assert.equal(stats(p).def,bladeDefense+4);
  p.x=a.x-47;p.y=a.y;b.x=a.x;b.y=a.y+10;
  send('skill',{i:0});assert.ok(a.hit>0&&b.hit>0);
  send('school',{i:2});assert.equal(p.school,1);
  send('home');send('school',{i:2});assert.equal(p.school,2);
  for(let i=0;i<4;i++)game.step(); // Let the previous swing finish.
  p.level=2;ally.hp=5;
  send('skill',{i:2});assert.ok(ally.hp>5);assert.equal(save(p).school,2);
});

test('flame spear: levels, forms, burning, lotus explosion and party attack',()=>{
  const {game,p,send,advance}=setup();
  p.school=0;
  const m=game.enemies[0],boss=game.enemies[16],{bloom,forms}=VK;
  const ready=()=>{p.cd=[0,0,0,0];p.attack=0;p.mp=stats(p).mp;p.hp=stats(p).hp};
  const face=foe=>{p.x=foe.x-30;p.y=foe.y;p.focus=null};
  // Forms belong to this discipline and only change in the village.
  send('form',{i:1});assert.equal(p.form,0);
  send('school',{i:3});send('form',{i:1});assert.equal(p.form,1);
  const kept=save(p);assert.equal(kept.school,3);assert.equal(kept.form,1);
  assert.equal(game.add('again',kept).form,1);
  assert.equal('form' in save(game.add('fresh')),false);
  p.level=14;ready();face(m);send('skill',{i:3});assert.equal(p.cd[3],0);
  p.level=15;ready();m.hp=1e6;send('skill',{i:3});
  assert.equal(p.cd[3],14);assert.equal(m.sear,4);
  const struck=m.hp;advance(81);
  assert.equal(m.burn,0);assert.ok(m.hp<=struck-4*m.burnHarm);
  send('form',{i:0});assert.equal(p.form,1);
  // The area form also hits what stands beside the target.
  p.form=0;ready();face(m);const near=game.enemies[1];
  near.x=m.x+30;near.y=m.y;near.hp=1e6;m.hp=1e6;send('skill',{i:3});
  assert.ok(m.burn>0&&near.burn>0);assert.equal(p.cd[3],forms[0].cd);
  m.burn=near.burn=0;
  // Lotus: allies gain attack; the ring explodes once, stuns, and spares the boss.
  const ally=game.add('ally');ready();face(m);ally.x=p.x;ally.y=p.y;
  near.hp=0;near.respawn=99;boss.x=m.x;boss.y=m.y+6;boss.hp=1e6;m.hp=1e6;
  game.events.length=0;send('skill',{i:2});
  assert.ok(ally.blaze>0&&p.blaze>0);assert.equal(game.lotuses.length,1);
  p.x=0;p.y=0;p.manual=null;m.dazed=0;
  for(let n=0;n<Math.ceil(bloom.time/VK.dt)+1;n++){Object.assign(m,{x:game.lotuses[0]?.x??m.x,y:game.lotuses[0]?.y??m.y});game.step()}
  assert.equal(game.lotuses.length,0);
  assert.equal(game.events.filter(e=>e.type==='burst').length,1);
  assert.ok(m.stun>0&&m.dazed>17);assert.ok(!(boss.stun>0));
  // Soul reaver heals from damage dealt, from level 3.
  p.hp=10;game.hurt(p,m,100);assert.equal(p.hp,14);
  p.level=2;game.hurt(p,m,100);assert.equal(p.hp,14);
});

test('a skill pressed during a normal attack waits for the swing, then casts once',()=>{
  for(const school of [0,1,2,3,4,5,6,7,8,9,10]) {
    const sect=VK.sects[school];
    const game=new Game(),p=game.add('p',{...VK.newHero(),level:[1,4,5].includes(school)||sect?90:12,school,
      ...(sect&&{arts:{[sect.key]:[1]}}),
      ...(school===1&&{heaven:[0,0,1,0,0,0,0],binds:{1:[0,null,6,null]}}),
      ...(school===4&&{palms:[0,0,1,0,0,0,0,0]}),...(school===5&&{swords:[0,1,0,0,0,0]})}),slot=sect?.first||{1:6,4:VK.den+2,5:VK.sworn+1}[school]||2;
    const m=game.enemies.find(m=>m.kind==='fox'),casts=()=>game.events.filter(e=>e.type==='cast').map(e=>e.i);
    Object.assign(p,{x:306,y:32});Object.assign(m,{x:326,y:32,hp:1e6});
    assert.ok(game.use(p,0));game.events.length=0;
    // A sect's first skill starts on W.
    const mp=p.mp;game.command(p,{type:'skill',i:sect?1:2});
    assert.deepEqual(casts(),[]);assert.equal(p.mp,mp);
    for(let n=0;n<8;n++)game.step();
    assert.deepEqual(casts(),[slot]);assert.equal(p.queued,null);
  }
});

test('at rank 5 Mountain breaker fans out in five lines and hits each foe once',()=>{
  const cast=rank=>{
    const game=new Game(),p=game.add('p',{...VK.newHero(),level:12,school:3,ranks:[1,rank,1,1]});
    Object.assign(p,{x:310,y:-10});
    game.enemies.forEach(m=>{m.x=9000});
    // Straight ahead, then 34 and 69 degrees to each side, then behind.
    const foes=[0,.6,-.6,1.2,-1.2,Math.PI].map((turn,i)=>
      Object.assign(game.enemies[i],{x:p.x+(i?100:90)*Math.cos(turn),y:p.y+100*Math.sin(turn),hp:1e6,kind:'fox'}));
    foes.forEach(m=>{assert.ok(open(m.x,m.y)&&visible(p,m))});
    p.focus=foes[0].id;game.use(p,1);
    const hits=game.events.filter(e=>e.type==='damage').length;
    return {hit:foes.map(m=>m.hp<1e6),hits,lines:game.events.find(e=>e.type==='cast').lines};
  };
  const four=cast(4),five=cast(5);
  assert.deepEqual(four.hit,[true,false,false,false,false,false]);assert.equal(four.lines,undefined);
  assert.deepEqual(five.hit,[true,true,true,true,true,false]);assert.equal(five.hits,5);assert.equal(five.lines.length,5);
});

test('free points, levels and resets work only in dev mode',()=>{
  const {game,p,send}=setup();
  for(const what of ['points','level','reset'])send('dev',{what});
  assert.equal(p.points,0);assert.equal(p.level,1);
  game.cheats=true;
  send('dev',{what:'points'});assert.equal(p.points,5);
  send('rank',{i:1});send('dev',{what:'reset'});assert.equal(p.points,5);assert.deepEqual(p.ranks,[1,1,1,1]);
  for(let n=0;n<4;n++)send('dev',{what:'level'});
  assert.equal(p.level,21);send('dev',{what:'max'});send('dev',{what:'level'});
  assert.equal(p.level,120);assert.equal(p.points,124);
  assert.equal(Game.prototype.cheats,undefined);assert.equal(save(p).level,120);
});

test('mana potions are bought, used and saved apart from healing potions',()=>{
  const {game,p,send,advance}=setup();
  assert.equal(p.elixirs,0);assert.ok(!('elixirs' in save(p)));
  p.mp=1;send('elixir');assert.ok(p.mp<2);send('buy',{i:1});assert.equal(p.coins,60);
  Object.assign(p,{x:-146,y:24});send('buy',{i:1});send('buy',{i:1});send('buy',{i:0});
  assert.equal(p.elixirs,2);assert.equal(p.potions,6);assert.equal(p.coins,24);
  assert.equal(game.add('copy',JSON.parse(JSON.stringify(save(p)))).elixirs,2);
  for(const bad of [-1,1.5,'9',null])assert.equal(game.add('x',{...save(p),elixirs:bad}).elixirs,0);
  assert.equal(save(game.add('y',{...save(p),elixirs:-1})).coins,24);
  p.mp=1;send('elixir');assert.equal(p.mp,1+Math.round(stats(p).mp*.55));assert.equal(p.elixirs,1);
  p.mp=1;send('elixir');assert.equal(p.elixirs,1);advance(81);send('elixir');assert.equal(p.elixirs,0);
  p.elixirs=1;p.elixirCD=0;p.mp=stats(p).mp;send('elixir');assert.equal(p.elixirs,1);
});

test('every discipline can finish a campaign using quest tracking',()=>{
  for(const i of [0,1,2,3,4,5,6,7,8,9,10]){
    const {p,send,game}=setup(225);
    send('school',{i});
    for(let j=0;j<6;j++){
      send('guide');
      for(let n=0;n<1200 && p.seeking;n++)game.step();
      assert.equal(p.quest,j+1,'school '+i+', step '+j);
    }
  }
});

test('desktop HUD regions fit the play area and do not overlap',()=>{
  require('../src/hud.js');
  for(const [w,h] of [[935,590],[1124,793],[1280,720],[1920,1080]]){
    const regions=VK.layout(w,h);
    for(const [id,[x,y,a,b]] of Object.entries(regions)) {
      assert.ok(x>=0 && y>=0 && x+a<=w && y+b<=h,id);
      for(const [key,[u,v,c,d]] of Object.entries(regions)) {
        if(key===id)continue;
        assert.ok(x+a<=u||y+b<=v||u+c<=x||v+d<=y,id+' overlaps '+key);
      }
    }
  }
  assert.equal(VK.layout(430,820),null);
});

// A level 120 heavenly spear with one foe in reach on open ground.
function king(learned={}) {
  const all=setup(),{game,p,send}=all;
  game.cheats=true;send('school',{i:1});send('dev',{what:'max'});
  for(const [i,r] of Object.entries(learned))p.heaven[i-4]=r;
  game.enemies.forEach(m=>{m.hp=0;m.respawn=1e6});
  const foes=[0,1,2,3].map(n=>Object.assign(game.enemies[n],{x:350+n*4,y:-8+n*4,hp:1e7}));
  Object.assign(p,{x:320,y:-8,mp:1e6});p.hp=stats(p).hp;game.random=()=>.5;
  return {...all,foes};
}

const seconds=(advance,n)=>advance(Math.round(n/.05));

test('the heavenly spear has its basic attack and seven skills from level 70',()=>{
  const {p,send}=setup();send('school',{i:1});
  assert.equal(VK.schools[1].name[0],'Thương Thiên Vương');
  assert.deepEqual(VK.heaven.map(s=>[s.level,s.max]),[[70,20],[80,20],[90,20],[100,10],[110,10],[120,10],[120,10]]);
  assert.deepEqual(VK.bindsOf(p),[0,null,null,null]);
  p.points=99;p.level=69;
  for(const i of [1,2,3,4,11,'map'])send('rank',{i});
  assert.equal(p.points,99);for(const i of [1,2,3])send('skill',{i});
  assert.ok(p.cd.every(c=>c===0));
  p.level=70;for(let n=0;n<25;n++)send('rank',{i:4});
  assert.equal(p.heaven[0],20);assert.equal(p.points,79);
  send('rank',{i:5});send('school',{i:0});send('rank',{i:4});assert.equal(p.points,79);
});

test('any learned skill goes on any key, per discipline, and swaps with the old one',()=>{
  const {game,p,send}=king({4:1,6:1});
  const binds=()=>VK.bindsOf(p);
  send('bind',{i:6,slot:0});send('bind',{i:4,slot:1});assert.deepEqual(binds(),[6,4,null,null]);
  send('bind',{i:6,slot:3});assert.deepEqual(binds(),[null,4,null,6]);
  send('bind',{i:0,slot:0});assert.deepEqual(binds(),[0,4,null,6]);
  // Shared, not learned, passive, or not a key.
  for(const a of [{i:1,slot:2},{i:8,slot:2},{i:5,slot:2},{i:4,slot:4},{i:4,slot:'x'},{i:'4',slot:2},{i:99,slot:2},{i:null,slot:1},{}])send('bind',a);
  assert.deepEqual(binds(),[0,4,null,6]);
  p.cd.fill(0);p.attack=0;send('skill',{i:1});assert.ok(p.cd[4]>0);
  const copy=game.add('copy',JSON.parse(JSON.stringify(save(p))));
  assert.deepEqual(copy.binds,{1:[0,4,null,6]});assert.deepEqual(copy.heaven,p.heaven);
  // A skill waiting for the swing to end does not follow into another discipline.
  p.x=0;p.queued=4;send('school',{i:3});assert.equal(p.queued,null);game.step();
  assert.deepEqual(binds(),[0,1,2,3]);
  send('bind',{i:4,slot:0});send('bind',{i:3,slot:0});assert.deepEqual(binds(),[3,1,2,0]);
  assert.deepEqual(save(p).binds[1],[0,4,null,6]);
});

test('empty keys do nothing and training still fights',()=>{
  const {p,foes,send,advance}=king();
  send('auto');advance(60);assert.ok(foes.some(m=>m.hp<1e7));assert.ok(p.cd.slice(1).every(c=>c===0));
});

test('a damaged skill list or key layout is dropped without losing the hero',()=>{
  const {game,p}=king({4:3});
  const base=save(p);
  for(const binds of [{1:[4,4,null,0]},{1:[5,null,null,null]},{1:[6,0,null,null]},{0:[4,1,2,3]},{0:[1,null,2,3]},{9:[1,0,2,3]},'x',{1:null}]) {
    const back=save(game.add('x',{...base,binds}));
    assert.equal(back.level,120);assert.equal(back.binds,undefined);
  }
  for(const heaven of [[1],Array(6).fill(99),Array(7).fill(99),Array(7).fill(-1),'x'])
    assert.equal(save(game.add('x',{...base,heaven})).heaven,undefined);
  // Saves from before the heavenly skills keep their exact shape.
  const old=save(game.add('new'));assert.ok(!('heaven' in old)&&!('binds' in old));
});

test('saves with the removed skills load, refund their points and clear their keys',()=>{
  const {game,p}=king(),base={...save(p),points:7};
  const old={...base,heaven:[20,1,2,3,4,5,6,0,8,0,10,1],binds:{1:[4,6,12,14],3:[3,1,2,0]}};
  const back=save(game.add('a',old));
  assert.equal(back.points,42);assert.deepEqual(back.heaven,[6,0,8,0,10,1,0]);
  assert.deepEqual(back.binds,{1:[0,null,6,8],3:[3,1,2,0]});
  assert.deepEqual(save(game.add('b',back)),back);
  // The import check compares the converted save with what the game would write.
  assert.equal(JSON.stringify(save(game.add('c',VK.refit(old)))),JSON.stringify(VK.refit(old)));
  const early=save(game.add('d',{...base,heaven:[3,...Array(11).fill(0)],binds:{1:[4,1,2,3]}}));
  assert.equal(early.points,10);assert.ok(!('heaven' in early)&&!('binds' in early));
});

test('flurries land 5 and 10 blows',()=>{
  for(const [i,blows,time] of [[6,5,1],[8,10,1.3]]) {
    const {game,p,foes,advance}=king({[i]:1});
    foes.slice(1).forEach(m=>m.hp=0);foes[0].stun=99;
    let hits=0;const hurt=game.hurt;game.hurt=(...a)=>{hits++;return hurt.apply(game,a)};
    p.manual=true;assert.ok(game.use(p,i));seconds(advance,time);
    assert.equal(hits,blows,'skill '+i);
  }
});

test('the golden army strikes each foe ahead 8 times and spares those behind or aside',()=>{
  for(const turn of [0,Math.PI]) {
    const {game,p,foes,advance}=king({10:1}),d=Math.cos(turn);
    const spots=[[20,0],[60,30],[-60,0],[50,130]];
    // Open ground, so nothing but the formation decides who is struck.
    const clear=x=>spots.every(([u,v])=>VK.visible({x,y:p.y},{x:x+d*u,y:p.y+v}));
    while(!clear(p.x)&&p.x<900)p.x+=10;
    assert.ok(clear(p.x));
    foes.forEach((m,n)=>Object.assign(m,{x:p.x+d*spots[n][0],y:p.y+spots[n][1],stun:99}));
    p.focus=foes[0].id;p.manual={x:0,y:0};
    const hits={};game.hurt=(_,m)=>{hits[m.id]=(hits[m.id]||0)+1};
    assert.ok(game.use(p,10));assert.equal(p.chain,null);p.manual=null;p.focus=null;
    const until=()=>{for(let n=0;n<60&&p.hosts.length;n++)game.hostStep(p,p.hosts[0])};until();
    assert.equal(p.hosts.length,0);
    assert.deepEqual(foes.map(m=>hits[m.id]||0),[8,8,0,0]);
  }
});

test('the golden army rides in two ranks of four horse and four foot, and only the front strikes',()=>{
  const front=VK.army.filter(o=>!o.escort),back=VK.army.filter(o=>o.escort);
  assert.equal(front.length,VK.heaven[6].hits);
  assert.equal(back.length,front.length);
  front.forEach((o,n)=>{
    assert.equal(back[n].lane,o.lane);assert.equal(!!back[n].horse,!!o.horse);
    assert.ok(VK.ranAt(back[n],1)<VK.ranAt(o,1)-60,'clearly behind its partner');
  });
  assert.equal(VK.army.filter(o=>o.horse).length,8);
});

test('dev mode can drop skill cooldowns, and armies called in a row all land',()=>{
  const {game,p,foes,send,advance}=king({10:1});
  foes.slice(1).forEach(m=>m.hp=0);foes[0].stun=99;p.manual=null;
  game.cheats=false;send('dev',{what:'eager'});assert.equal(p.eager,false);
  assert.ok(game.use(p,10));advance(10);assert.ok(p.cd[10]>29);assert.ok(!game.use(p,10));
  game.cheats=true;send('dev',{what:'eager'});advance(1);assert.equal(p.cd[10],0);
  p.hosts=[];p.attack=0;p.focus=null;
  let hits=0;game.hurt=()=>hits++;
  assert.ok(game.use(p,10));advance(10);assert.ok(game.use(p,10));assert.equal(p.hosts.length,2);
  advance(60);assert.equal(hits,16);assert.equal(p.hosts.length,0);
  p.attack=0;p.cd[0]=0;assert.ok(game.use(p,0));advance(1);assert.ok(p.cd[0]>0);
  assert.ok(!('eager' in save(p)));
  send('dev',{what:'eager'});p.attack=0;assert.ok(game.use(p,10));advance(1);assert.ok(p.cd[10]>29);
});

test('saves with six heavenly ranks keep them and gain an empty seventh',()=>{
  const {game,p}=king(),base=save(p),old={...base,heaven:[3,0,5,0,0,1],binds:{1:[0,4,6,9]}};
  const back=save(game.add('six',old));
  assert.deepEqual(back.heaven,[3,0,5,0,0,1,0]);assert.deepEqual(back.binds,old.binds);assert.equal(back.points,base.points);
  assert.equal(JSON.stringify(save(game.add('b',VK.refit(old)))),JSON.stringify(VK.refit(old)));
});

test('passives raise the stats, and only for the heavenly spear',()=>{
  const plain=king(),full=king({5:20,7:10});
  const a=stats(plain.p),b=stats(full.p);
  assert.equal(b.atk,Math.round(a.atk*1.3));assert.equal(b.hp,Math.round(a.hp*1.1));assert.equal(b.crit,a.crit+20);
  full.p.x=0;full.send('school',{i:2});plain.p.x=0;plain.send('school',{i:2});
  assert.deepEqual(stats(full.p),stats(plain.p));
  const {game,p,foes}=king({5:20});p.hp=100;game.random=()=>.1;
  game.strike(p,foes[0],1);const healed=p.hp;assert.ok(healed>100);
  game.strike(p,foes[0],1);assert.equal(p.hp,healed);
});

test('party buffs reach allies and fade',()=>{
  const {game,p,advance}=king({4:20,9:10});
  const ally=game.add('ally');Object.assign(ally,{x:p.x+20,y:p.y});
  const might=game.might(ally);
  assert.ok(game.use(p,4));assert.ok(Math.abs(game.might(ally)-might*1.25)<1e-9);
  p.attack=0;assert.ok(game.use(p,9));const hp=ally.hp;game.wound(ally,100);assert.equal(ally.hp,hp-60);
  game.enemies.forEach(m=>m.hp=0);seconds(advance,9);assert.equal(ally.march,0);assert.ok(ally.zeal>0);
  seconds(advance,23);assert.equal(game.might(ally),might);
});

// A level 120 palm fighter with four foes in reach on open ground.
function beggar(learned={}) {
  const all=king(),{p,send}=all;
  p.x=0;send('school',{i:4});p.x=320;p.y=-8;
  for(const [k,r] of Object.entries(learned))p.palms[k]=r;
  p.hp=stats(p).hp;p.mp=1e6;
  return all;
}

test('the palm path has eight skills from level 20, with three on W, E and R',()=>{
  const {p,send,game}=setup(),{den}=VK;send('school',{i:4});
  assert.equal(VK.schools[4].name[0],'Cái Bang Chưởng Pháp');
  assert.deepEqual(VK.palms.map(s=>[s.level,s.max]),[[20,10],[50,20],[60,10],[80,20],[90,20],[100,10],[110,10],[120,10]]);
  assert.deepEqual(VK.bindsOf(p),[0,den+1,den+2,den+4]);
  p.points=99;p.level=19;for(const i of [1,2,3,4,den,den+8])send('rank',{i});assert.equal(p.points,99);
  p.level=50;for(let n=0;n<15;n++)send('rank',{i:den});assert.equal(p.palms[0],10);assert.equal(p.points,89);
  game.events=[];send('skill',{i:1});assert.equal(game.events.at(-1).type,'unlearned');
  send('skill',{i:2});assert.equal(game.events.at(-1).type,'locked');
  send('rank',{i:den+1});send('skill',{i:1});assert.ok(p.cd[den+1]>0);
});

test('palm ranks and keys survive a save, and damaged ones are dropped',()=>{
  const {game,p,send}=beggar({1:3,4:2}),{den}=VK;
  send('bind',{i:den+4,slot:1});send('bind',{i:den+3,slot:0});
  const kept=save(p);
  assert.deepEqual(kept.palms,[0,3,0,0,2,0,0,0]);assert.deepEqual(kept.binds,{4:[0,den+4,den+2,den+1]});
  assert.deepEqual(save(game.add('b',JSON.parse(JSON.stringify(kept)))),kept);
  assert.equal(JSON.stringify(save(game.add('c',kept))),JSON.stringify(VK.refit(kept)));
  for(const palms of [[1],Array(8).fill(99),'x'])assert.equal(save(game.add('x',{...kept,palms})).palms,undefined);
  for(const row of [[null,den+1,den+2,den+4],[0,4,den+2,den+4],[0,0,den+2,den+4]])
    assert.equal(save(game.add('x',{...kept,binds:{4:row}})).binds,undefined);
  assert.ok(!('palms' in save(game.add('new'))));
});

test('one dragon passes each foe ahead once, the other falls four times',()=>{
  for(const [k,blows] of [[1,1],[4,4]]) {
    const {game,p,foes,advance}=beggar({[k]:1}),hits={};
    foes.forEach(m=>m.stun=99);Object.assign(foes[3],{x:p.x-30,y:p.y});
    p.focus=foes[0].id;p.manual={x:0,y:0};game.hurt=(_,m)=>{hits[m.id]=(hits[m.id]||0)+1};
    assert.ok(game.use(p,VK.den+k));p.manual=null;p.focus=null;p.cd.fill(9);advance(30);
    assert.equal(p.dragons.length,0);
    assert.deepEqual(foes.slice(0,3).map(m=>hits[m.id]),[blows,blows,blows]);
    if(k===1)assert.equal(hits[foes[3].id],undefined);
  }
});

test('the proud dragon coils around the hero first, then strikes when it arrives',()=>{
  const {game,p,foes,advance}=beggar({1:1}),{wind}=VK.palms[1],hits=[];let ticks=0;
  foes.forEach((m,n)=>{m.stun=99;Object.assign(m,{x:p.x+[40,140][n],y:p.y});if(n>1)m.hp=0});
  p.focus=foes[1].id;game.hurt=(_,m)=>hits.push([foes.indexOf(m),ticks*VK.dt]);game.events=[];
  assert.ok(game.use(p,VK.den+1));p.focus=null;p.cd.fill(9);
  // The hero steps down while it coils: the dragon goes along and aims anew.
  p.manual={x:0,y:1};
  while(ticks<20){ticks++;advance(1);if(ticks===3)p.manual=null}
  const launch=game.events.find(e=>e.type==='launch');
  assert.ok(launch.y>-8&&launch.angle<0);
  assert.deepEqual(hits.map(h=>h[0]),[0,1]);
  assert.ok(Math.abs(hits[0][1]-wind)<.051);assert.ok(hits[1][1]>hits[0][1]+.1);
  // It never lets go if the hero falls first.
  game.events=[];p.cd.fill(0);p.mp=1e6;assert.ok(game.use(p,VK.den+1));p.dragons=[];p.cd.fill(9);advance(20);
  assert.ok(!game.events.some(e=>e.type==='launch'));
});

test('six dragons paralyse foes for a while, but never the Oni King',()=>{
  const {game,p,foes}=beggar({2:1,6:10}),boss=game.enemies.find(m=>m.kind==='boss');
  Object.assign(boss,{x:p.x+40,y:p.y,hp:1e6});
  assert.ok(game.use(p,VK.den+2));
  assert.ok(foes.every(m=>Math.abs(m.stun-2.2)<1e-9));assert.ok(!(boss.stun>0));assert.ok(boss.hp<1e6);
  foes[0].stun=0;p.attack=0;p.cd.fill(0);assert.ok(game.use(p,VK.den+2));assert.equal(foes[0].stun,0);
});

test('palm passives: attack, speed, burning, dodging and throwing attackers back',()=>{
  const plain=beggar(),full=beggar({0:10,5:10,6:10});
  assert.equal(stats(full.p).atk,Math.round(stats(plain.p).atk*1.6));
  assert.equal(stats(full.p).def,stats(plain.p).def+10);assert.equal(stats(full.p).crit,stats(plain.p).crit+5);
  full.game.wound(full.p,10);assert.equal(full.p.rest,2);
  const {game,p,foes}=beggar({3:20,7:10}),hp=p.hp;
  assert.ok(game.use(p,0));assert.ok(Math.abs(p.cd[0]-.385)<1e-9);
  game.random=()=>.1;game.strike(p,foes[0],1);assert.equal(foes[0].burn,3);
  game.wound(p,50,foes[0]);assert.equal(p.hp,hp);
  game.random=()=>.5;const x=foes[0].x;game.wound(p,50,foes[0]);assert.equal(p.hp,hp-50);assert.ok(foes[0].x>x+20);
  p.x=0;game.command(p,{type:'school',i:0});assert.equal(stats(p).atk,stats(beggar().p).atk);
});

// A level 120 Võ Đang sword hero with four foes in reach on open ground.
function sage(learned={}) {
  const all=king(),{p,send}=all;
  p.x=0;send('school',{i:5});p.x=320;p.y=-8;
  for(const [k,r] of Object.entries(learned))p.swords[k]=r;
  p.hp=stats(p).hp;p.mp=1e6;
  return all;
}

test('the Võ Đang sword has six skills from level 50, with three on W, E and R',()=>{
  const {p,send,game}=setup(),{sworn}=VK;send('school',{i:5});
  // The cooldowns reach past the sword to the blocks of the later sects, without holes.
  assert.equal(sworn,VK.den+VK.palms.length);assert.ok(p.cd.length>sworn+6&&p.cd.length===90&&p.cd.every(t=>t===0));
  assert.deepEqual(VK.schools[5].name,['Võ Đang','Wudang']);
  assert.deepEqual(VK.swords.map(s=>s.name[0]),['Vô Ngã Vô Kiếm','Thuần Dương Vô Cực','Thiên Địa Vô Cực','Võ Đang Cửu Dương','Vạn Kiếm Quy Tông','Nhân Kiếm Hợp Nhất']);
  assert.deepEqual(VK.swords.map(s=>[s.level,s.max]),[[50,20],[60,10],[90,20],[110,10],[120,10],[90,20]]);
  assert.deepEqual(VK.bindsOf(p),[0,sworn,sworn+1,sworn+2]);
  assert.deepEqual([0,1,2,3,4,5,6].map(k=>VK.castable(5,sworn+k)),[true,true,true,false,true,true,false]);
  // Neither the shared skills nor those of another discipline.
  p.points=99;p.level=49;for(const i of [1,2,3,4,VK.den,sworn,sworn+5,sworn+6])send('rank',{i});assert.equal(p.points,99);
  p.level=120;for(const i of [1,2,3,4,VK.den,sworn+6]){send('rank',{i});assert.ok(!game.use(p,i))}assert.equal(p.points,99);
  p.level=50;game.events=[];send('skill',{i:1});assert.equal(game.events.at(-1).type,'unlearned');
  send('skill',{i:2});assert.equal(game.events.at(-1).type,'locked');
  for(let n=0;n<25;n++)send('rank',{i:sworn});assert.equal(p.swords[0],20);assert.equal(p.points,79);
  send('skill',{i:1});assert.ok(p.cd[sworn]>0);
  p.x=0;send('school',{i:4});send('rank',{i:sworn});assert.equal(p.points,79);assert.equal(VK.rankOf(p,sworn),0);
});

test('sword ranks and keys survive a save, and damaged ones are dropped',()=>{
  const {game,p,send}=sage({0:3,4:2}),{sworn}=VK;
  send('bind',{i:sworn+4,slot:0});send('bind',{i:sworn+3,slot:1});
  const kept=save(p);
  assert.deepEqual(kept.swords,[3,0,0,0,2,0]);assert.deepEqual(kept.binds,{5:[sworn+4,sworn,sworn+1,sworn+2]});
  assert.deepEqual(save(game.add('b',JSON.parse(JSON.stringify(kept)))),kept);
  assert.equal(JSON.stringify(save(game.add('c',kept))),JSON.stringify(VK.refit(kept)));
  for(const swords of [[1],Array(5).fill(99),Array(5).fill(-1),Array(5).fill(.5),Array(6).fill(99),Array(6).fill(-1),Array(6).fill(.5),Array(7).fill(1),'x','abcde',null]) {
    const back=save(game.add('x',{...kept,swords}));
    assert.equal(back.level,120);assert.equal(back.swords,undefined);
    // The key of a skill that is no longer known goes with it.
    assert.equal(back.binds,undefined);
  }
  assert.equal(save(game.add('x',{...kept,level:119})).swords,undefined);
  for(const row of [[null,sworn,sworn+1,sworn+2],[0,1,sworn+1,sworn+2],[0,0,sworn+1,sworn+2],[0,sworn+3,sworn+1,sworn+2],[0,VK.den+1,sworn+1,sworn+2]])
    assert.equal(save(game.add('x',{...kept,binds:{5:row}})).binds,undefined);
  assert.ok(!('swords' in save(game.add('new'))));
  // A save from before this discipline stays exactly as it was.
  const old=save(beggar({1:3}).p);assert.ok(!('swords' in old));
  assert.equal(JSON.stringify(save(game.add('old',old))),JSON.stringify(old));
  // Dev reset gives the points back and clears the keys.
  const points=p.points;send('dev',{what:'reset'});
  assert.equal(p.points,points+5);assert.deepEqual(p.swords,[0,0,0,0,0,0]);assert.deepEqual(VK.bindsOf(p),[0,sworn,sworn+1,sworn+2]);
});

test('the sword energy strikes one foe from afar and never heals',()=>{
  const {game,p,foes}=sage(),struck=[];
  foes.forEach((m,n)=>Object.assign(m,{x:p.x+90+n,y:p.y}));
  game.hurt=(_,m,amount)=>struck.push([foes.indexOf(m),amount]);game.events=[];p.hp=1;
  assert.ok(game.use(p,0));
  assert.deepEqual(struck,[[0,Math.round(stats(p).atk*.74)]]);assert.equal(p.hp,1);assert.equal(p.cd[0],.55);
  const cast=game.events.find(e=>e.type==='cast');
  assert.deepEqual([cast.school,cast.i,cast.tx,cast.ty],[5,0,foes[0].x,foes[0].y]);
  p.attack=0;p.cd.fill(0);foes.forEach(m=>{m.x=p.x+97});assert.ok(game.use(p,0));assert.equal(struck.length,1);
});

test('swords fall on the spot that was aimed at, on time and as often as they should',()=>{
  const {sworn}=VK;
  for(const [k,hits,first,every,area,power,reach,cd] of [[0,2,.2,.25,45,1.7,150,4],[2,2,.45,.4,85,2.6,160,8],[4,10,.5,.15,100,.9,170,25]]) {
    const {game,p,foes,advance}=sage({[k]:3}),blows=[];let ticks=0;
    foes.forEach(m=>{m.stun=99});
    // The target, one just inside the edge, one just outside, and one that comes too late.
    [[60,0],[60+area-1,0],[60+area+1,0],[60,area+30]].forEach(([x,y],n)=>Object.assign(foes[n],{x:p.x+x,y:p.y+y}));
    p.focus=foes[0].id;p.manual={x:0,y:0};game.events=[];
    game.hurt=(_,m,amount)=>blows.push([foes.indexOf(m),ticks*VK.dt,amount]);
    const mp=p.mp,atk=stats(p).atk;
    assert.ok(game.use(p,sworn+k));assert.equal(p.cd[sworn+k],cd);assert.equal(p.mp,mp-VK.swords[k].mp);
    p.manual=null;p.focus=null;p.cd.fill(99);
    const cast=game.events.find(e=>e.type==='cast');
    assert.deepEqual([cast.school,cast.i,cast.tx,cast.ty],[5,sworn+k,p.x+60,p.y]);
    // The target walks away after the first blow; the swords keep falling where it stood.
    while(ticks<60){ticks++;advance(1);if(blows.length===2)foes[0].x=p.x+60+area+20}
    const at=n=>blows.filter(b=>b[0]===n);
    assert.equal(at(0).length,1);assert.equal(at(1).length,hits);assert.equal(at(2).length+at(3).length,0);
    at(1).forEach((b,n)=>{assert.ok(Math.abs(b[1]-(first+n*every))<.051,'skill '+k+', blow '+n+' at '+b[1]);
      assert.equal(b[2],Math.round(atk*power*1.1))});
    assert.equal(p.dragons.length,0);
    // A foe out of reach is not aimed at.
    foes.forEach(m=>{m.x=p.x+reach+1;m.y=p.y});p.attack=0;p.cd.fill(0);game.events=[];
    assert.ok(game.use(p,sworn+k));assert.equal(game.events.find(e=>e.type==='cast').tx,p.x+90);
  }
});

test('swords still in the air vanish with a new discipline, a death or a return to the village',()=>{
  const {sworn}=VK,cast=()=>{const all=sage({4:1});assert.ok(all.game.use(all.p,sworn+4));all.advance(11);
    assert.ok(all.foes[0].hp<1e7);all.late=[];all.game.strike=(_,m)=>all.late.push(m.id);return all};
  let {game,p,late,send,advance}=cast();
  p.x=0;send('school',{i:0});assert.equal(p.dragons.length,0);advance(40);assert.deepEqual(late,[]);
  ({game,p}=cast());game.wound(p,1e6);assert.equal(p.dragons.length,0);assert.equal(p.x,0);
  ({p,late,send,advance}=cast());send('home');advance(40);assert.deepEqual(late,[]);assert.equal(p.dragons.length,0);
});

test('pure yang lets mana pay for wounds until it runs out',()=>{
  const {sworn}=VK;
  for(const [rank,share] of [[1,33],[10,60]]) {
    const {game,p}=sage({1:rank}),ally=game.add('ally'),far=game.add('far');
    Object.assign(ally,{x:p.x+20,y:p.y});Object.assign(far,{x:p.x+400,y:p.y});
    assert.ok(game.use(p,sworn+1));assert.equal(p.ward,15);assert.equal(ally.ward,15);assert.equal(far.ward,0);
    for(const u of [p,ally]) {
      u.hp=200;u.mp=500;game.wound(u,100);assert.equal(u.mp,500-share);assert.equal(u.hp,100+share);
      // Little mana left: it pays what it can. None left: health pays everything.
      u.hp=200;u.mp=10.5;game.wound(u,100);assert.equal(u.mp,.5);assert.equal(u.hp,110);
      u.hp=200;game.wound(u,100);assert.equal(u.mp,.5);assert.equal(u.hp,100);
      u.hp=200;u.mp=0;game.wound(u,100);assert.equal(u.mp,0);assert.equal(u.hp,100);
      for(const amount of [1,2,3,7,49]){u.hp=200;u.mp=500;game.wound(u,amount);assert.equal(200-u.hp+500-u.mp,amount);assert.ok(u.hp<200)}
    }
    // The march lowers a wound first, then mana takes its share of the rest.
    Object.assign(p,{hp:200,mp:500,march:1,marchRank:10});game.wound(p,100);assert.equal(700-p.hp-p.mp,60);
    Object.assign(p,{hp:200,mp:500,march:0,ward:0});game.wound(p,100);assert.equal(p.mp,500);assert.equal(p.hp,100);
  }
});

test('training renews pure yang only when it is about to end',()=>{
  const {game,p,foes,send,advance}=sage({1:1}),{sworn}=VK,casts=()=>game.events.filter(e=>e.type==='cast'&&e.i===sworn+1).length;
  foes.forEach(m=>{m.stun=99});p.eager=true;game.events=[];
  send('auto');advance(20);assert.equal(casts(),1);
  seconds(advance,12);assert.equal(casts(),1);assert.ok(p.ward>1);
  seconds(advance,3);assert.equal(casts(),2);assert.ok(p.ward>11);
});

test('nine suns: hits may stun, never twice in a row nor the Oni King, and mana feeds attack',()=>{
  const plain=sage(),{game,p,foes,advance}=sage({3:10}),boss=game.enemies.find(m=>m.kind==='boss');
  assert.equal(stats(p).atk,Math.round(stats(plain.p).atk+stats(p).mp*.1));
  for(const key of ['hp','mp','def','crit'])assert.equal(stats(p)[key],stats(plain.p)[key]);
  const atk=stats(p).atk;p.mp=0;assert.equal(stats(p).atk,atk);
  p.gear[2].tier=5;assert.equal(stats(p).atk,Math.round(stats(plain.p).atk+stats(p).mp*.1));
  Object.assign(boss,{x:p.x+40,y:p.y,hp:1e7});p.x=0;advance(1);
  game.random=()=>.21;game.strike(p,foes[0],1);assert.ok(!(foes[0].stun>0));
  game.random=()=>.19;for(const m of [foes[0],boss])game.strike(p,m,1);
  assert.equal(foes[0].stun,1);assert.equal(foes[0].dazed,8);assert.ok(!(boss.stun>0));
  // Far from every hero a foe's health falls back to normal, so it is raised again.
  seconds(advance,2);foes[0].hp=1e7;game.strike(p,foes[0],1);assert.equal(foes[0].stun,0);
  seconds(advance,7);foes[0].hp=1e7;game.strike(p,foes[0],1);assert.equal(foes[0].stun,1);
  // Without the skill nothing is rolled for, and another discipline gains nothing.
  plain.game.random=()=>0;plain.game.strike(plain.p,plain.foes[0],1);assert.ok(!(plain.foes[0].stun>0));
  for(const u of [p,plain.p])u.x=0;
  game.command(p,{type:'school',i:2});plain.send('school',{i:2});plain.p.gear[2].tier=5;assert.deepEqual(stats(p),stats(plain.p));
});

test('Man and sword as one: level 90, twenty ranks, three slashes, and no key of its own',()=>{
  const {sworn}=VK,i=sworn+5,skill=VK.swords[5],{p,send,game}=setup();send('school',{i:5});
  assert.deepEqual(skill.name,['Nhân Kiếm Hợp Nhất','Man and sword as one']);
  assert.deepEqual([skill.level,skill.max,skill.power,skill.hits,skill.delay,skill.every,skill.cd,skill.mp,skill.reach,skill.sweep,skill.area],
    [90,20,2,3,.7,.55,6,35,120,-.2,undefined]);
  p.points=99;p.level=89;send('rank',{i});assert.equal(VK.rankOf(p,i),0);
  p.level=90;for(let n=0;n<25;n++)send('rank',{i});assert.equal(p.swords[5],20);assert.equal(p.points,79);
  assert.deepEqual(VK.bindsOf(p),[0,sworn,sworn+1,sworn+2]);
  assert.ok(!('binds' in save(p)));
  send('bind',{i,slot:3});assert.deepEqual(VK.bindsOf(p),[0,sworn,sworn+1,i]);
  const back=save(game.add('again',save(p)));
  assert.deepEqual(back.swords,[0,0,0,0,0,20]);assert.deepEqual(back.binds,{5:[0,sworn,sworn+1,i]});
});

test('a save with five sword ranks keeps its ranks and keys and gains an unlearned sixth',()=>{
  const {sworn}=VK,{game}=setup();
  // As written by the version before this skill.
  const old={name:'Lăng Vân',x:320,y:-8,hp:900,mp:400,level:120,xp:0,coins:60,potions:5,school:5,quest:0,count:0,kills:0,bounties:0,
    gear:[0,1,2].map(slot=>({slot,tier:1,plus:0})),bag:[],ranks:[1,1,1,1],points:7,swords:[20,10,20,10,10],
    binds:{5:[sworn+4,sworn,sworn+1,sworn+2]}};
  const p=game.add('old',JSON.parse(JSON.stringify(old)));
  assert.deepEqual(p.swords,[20,10,20,10,10,0]);assert.equal(p.points,7);
  assert.deepEqual(VK.bindsOf(p),old.binds[5]);
  const kept=save(p);assert.deepEqual(kept,{...old,swords:[20,10,20,10,10,0]});
  assert.deepEqual(save(game.add('twice',JSON.parse(JSON.stringify(kept)))),kept);
});

// The hero of `sage` knows Man and sword as one and aims east at the first foe. The others: near the edge
// of its reach to the north, to the south (scenery blocks the view farther down), right behind the hero, and a step out of reach.
function oneness(rank=1) {
  const all=sage({5:rank}),{p,foes,game}=all;
  // `sage` sets up four foes; a fifth is needed here.
  while(foes.length<5){const m={...foes[0],id:900+foes.length};foes.push(m);if(!game.enemies.includes(m))game.enemies.push(m)}
  [[60,0],[8,-100],[8,60],[-60,0],[121,0]].forEach(([x,y],n)=>Object.assign(foes[n],{x:p.x+x,y:p.y+y,stun:99}));
  p.focus=foes[0].id;
  const blows=[],clock={ticks:0};
  game.hurt=(_,m,amount)=>{blows.push([foes.indexOf(m),clock.ticks*VK.dt,amount]);m.hp-=amount};
  const run=(n,each=()=>{})=>{for(let k=0;k<n;k++){clock.ticks++;all.advance(1);each()}};
  return {...all,blows,run,i:VK.sworn+5,cast(){game.events=[];const done=game.use(p,VK.sworn+5);p.focus=null;p.cd.fill(99);return done},
    hit:n=>blows.filter(b=>b[0]===n).length};
}

test('its three slashes land on time on everyone before and beside the hero, and on nobody behind or out of reach',()=>{
  for(const [rank,power] of [[1,2],[20,3.9]]) {
    const {game,p,blows,run,cast,hit,i,foes}=oneness(rank),mp=p.mp,atk=stats(p).atk;
    assert.ok(cast());assert.equal(p.cd[i],99);assert.equal(p.mp,mp-35);
    const event=game.events.find(e=>e.type==='cast');
    assert.deepEqual([event.school,event.i,event.angle],[5,i,0]);
    run(60);
    assert.deepEqual([0,1,2,3,4].map(hit),[3,3,3,0,0]);assert.equal(blows.length,9);
    blows.forEach((b,k)=>{const n=Math.floor(k/3);assert.ok(Math.abs(b[1]-(.7+n*.55))<.051,'slash '+n+' at '+b[1]);assert.equal(b[2],Math.round(atk*power))});
    assert.equal(p.dragons.length,0);
    // The picture hears of every slash and whom it struck.
    const told=game.events.filter(e=>e.type==='slash');
    assert.deepEqual(told.map(e=>[e.id,e.i,e.n,e.marks.map(m=>m.id).sort().join()]),[0,1,2].map(n=>[p.id,i,n,[0,1,2].map(k=>foes[k].id).sort().join()]));
  }
});

test('its slashes go where the hero goes, keep their aim, and pass over the dead',()=>{
  const moved=oneness();assert.ok(moved.cast());moved.run(16);
  assert.deepEqual([0,4].map(moved.hit),[1,0]);
  // He runs past the first foe, which is now behind him, and up to the one that was out of reach.
  moved.p.x+=100;moved.p.route=[];moved.run(40);
  assert.deepEqual([0,4].map(moved.hit),[1,2]);
  const dies=oneness();dies.foes[0].hp=1;assert.ok(dies.cast());dies.run(60);
  assert.equal(dies.hit(0),1);assert.equal(dies.hit(1),3);
});

test('its slashes strike nothing from the village, end with a death, and wait for a foe that comes late',()=>{
  const home=oneness();assert.ok(home.cast());home.p.x=0;home.foes[0].x=60;home.run(60);assert.equal(home.blows.length,0);
  const town=oneness();town.p.x=260;town.foes.forEach(m=>{m.x=290;m.y=town.p.y});assert.ok(town.cast());town.run(60);
  assert.equal(town.blows.length,0);
  const lost=oneness();assert.ok(lost.cast());lost.run(16);const before=lost.blows.length;assert.ok(before>0);
  lost.p.x=0;lost.send('school',{i:0});assert.equal(lost.p.dragons.length,0);lost.run(60);assert.equal(lost.blows.length,before);
  // Cast at nobody: it still costs mana, and whoever walks into it is struck.
  const far=oneness();far.foes.forEach((m,n)=>{m.x=far.p.x+130+n;m.y=far.p.y});far.p.face=1;const mp=far.p.mp;assert.ok(far.cast());
  assert.equal(far.p.mp,mp-35);far.run(16);assert.equal(far.blows.length,0);
  Object.assign(far.foes[0],{x:far.p.x+90});far.run(40);assert.equal(far.hit(0),2);assert.equal(far.blows.length,2);
});

test('nine suns may stun on a blow of man and sword as one',()=>{
  const {game,p,foes,advance}=sage({3:10,5:1});
  Object.assign(foes[0],{x:p.x+60,y:p.y});p.focus=foes[0].id;game.random=()=>.19;
  assert.ok(game.use(p,VK.sworn+5));advance(15);
  assert.equal(foes[0].stun>0,true);assert.ok(foes[0].dazed>0);
});
