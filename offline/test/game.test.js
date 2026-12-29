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

test('skill locks, costs, cooldowns, rank points and monster respawn',()=>{
  const {game,p,send,advance}=setup();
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
  for(const school of [0,1,2,3]) {
    const game=new Game(),p=game.add('p',{...VK.newHero(),level:12,school});
    const m=game.enemies.find(m=>m.kind==='fox'),casts=()=>game.events.filter(e=>e.type==='cast').map(e=>e.i);
    Object.assign(p,{x:306,y:32});Object.assign(m,{x:326,y:32,hp:1e6});
    assert.ok(game.use(p,0));game.events.length=0;
    const mp=p.mp;game.command(p,{type:'skill',i:2});
    assert.deepEqual(casts(),[]);assert.equal(p.mp,mp);
    for(let n=0;n<8;n++)game.step();
    assert.deepEqual(casts(),[2]);assert.equal(p.queued,null);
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

test('every discipline can finish a campaign using quest tracking',()=>{
  for(const i of [0,1,2,3]){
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

test('each heavenly skill opens at its level and has its own top rank',()=>{
  const {game,p,send}=setup();send('school',{i:1});
  assert.equal(VK.schools[1].name[0],'Thương Thiên Vương');
  assert.deepEqual(VK.heaven.map(s=>[s.level,s.max]),[[10,20],[20,10],[30,10],[40,20],[50,20],[60,10],[70,20],[80,20],[90,20],[100,10],[110,10],[120,10]]);
  p.points=99;send('rank',{i:4});assert.equal(p.heaven[0],0);
  p.level=10;for(let n=0;n<25;n++)send('rank',{i:4});
  assert.equal(p.heaven[0],20);assert.equal(p.points,79);
  send('rank',{i:5});send('rank',{i:16});send('rank',{i:'map'});assert.equal(p.points,79);
  send('school',{i:0});send('rank',{i:4});assert.equal(p.points,79);
});

test('any learned skill goes on any key, per discipline, and swaps with the old one',()=>{
  const {game,p,send}=king({4:1,8:1});
  const binds=()=>VK.bindsOf(p);
  assert.deepEqual(binds(),[0,1,2,3]);
  send('bind',{i:4,slot:0});send('bind',{i:8,slot:1});assert.deepEqual(binds(),[4,8,2,3]);
  send('bind',{i:3,slot:0});assert.deepEqual(binds(),[3,8,2,4]);
  // Not learned, passive, or not a key.
  for(const a of [{i:6,slot:1},{i:5,slot:1},{i:4,slot:4},{i:4,slot:'x'},{i:'4',slot:1},{i:99,slot:1},{}])send('bind',a);
  assert.deepEqual(binds(),[3,8,2,4]);
  p.cd.fill(0);p.attack=0;send('skill',{i:1});assert.ok(p.cd[8]>0);assert.equal(p.cd[1],0);
  const copy=game.add('copy',JSON.parse(JSON.stringify(save(p))));
  assert.deepEqual(copy.binds,{1:[3,8,2,4]});assert.deepEqual(copy.heaven,p.heaven);
  p.x=0;send('school',{i:3});assert.deepEqual(binds(),[0,1,2,3]);
  send('bind',{i:4,slot:0});send('bind',{i:3,slot:0});assert.deepEqual(binds(),[3,1,2,0]);
  assert.deepEqual(save(p).binds[1],[3,8,2,4]);
});

test('a damaged skill list or key layout is dropped without losing the hero',()=>{
  const {game,p}=king({4:3});
  const base=save(p);
  for(const binds of [{1:[4,4,2,3]},{1:[5,1,2,3]},{1:[8,1,2,3]},{0:[4,1,2,3]},{9:[1,0,2,3]},'x',{1:null}]) {
    const back=save(game.add('x',{...base,binds}));
    assert.equal(back.level,120);assert.equal(back.binds,undefined);
  }
  for(const heaven of [[1],Array(12).fill(99),Array(12).fill(-1),'x'])
    assert.equal(save(game.add('x',{...base,heaven})).heaven,undefined);
  // Saves from before the heavenly skills keep their exact shape.
  const old=save(game.add('new'));assert.ok(!('heaven' in old)&&!('binds' in old));
});

test('heavenly strikes hit 2 and 3 foes, chain 5 and 10 blows, and hold a foe still',()=>{
  const struck=(i,time=0)=>{
    const {game,p,foes,advance}=king({[i]:1});
    let hits=0;const hurt=game.hurt;game.hurt=(...a)=>{hits++;return hurt.apply(game,a)};
    assert.ok(game.use(p,i));if(time)seconds(advance,time);
    return {hits,p,foes,hurtFoes:foes.filter(m=>m.hp<1e7).length};
  };
  assert.equal(struck(4).hits,2);assert.equal(struck(8).hits,3);
  const {p,foes}=struck(6);assert.ok(foes.some(m=>m.stun>=1.5));assert.ok(p.x<350);
  for(const [i,blows,reach] of [[12,5,1],[14,10,1.3]]) {
    const {game,p:hero,foes:near,advance}=king({[i]:1});
    near.slice(1).forEach(m=>m.hp=0);near[0].stun=99;
    let hits=0;const hurt=game.hurt;game.hurt=(...a)=>{hits++;return hurt.apply(game,a)};
    hero.manual=true;assert.ok(game.use(hero,i));seconds(advance,reach);
    assert.equal(hits,blows,'skill '+i);
  }
});

test('passives raise the stats, and only for the heavenly spear',()=>{
  const plain=king(),full=king({5:10,7:20,11:20,13:10});
  const a=stats(plain.p),b=stats(full.p);
  assert.equal(b.atk,Math.round(a.atk*1.6));assert.equal(b.hp,Math.round(a.hp*1.5));assert.equal(b.crit,a.crit+20);
  full.p.x=0;full.send('school',{i:2});plain.p.x=0;plain.send('school',{i:2});
  assert.deepEqual(stats(full.p),stats(plain.p));
  const {game,p,foes}=king({11:20});p.hp=100;game.random=()=>.1;
  game.strike(p,foes[0],1);const healed=p.hp;assert.ok(healed>100);
  game.strike(p,foes[0],1);assert.equal(p.hp,healed);
});

test('thunder wakes at a quarter of health: immune, then sturdy and furious, then resting',()=>{
  const {game,p}=king({9:10}),max=stats(p).hp;
  game.wound(p,Math.ceil(max*.8));
  assert.ok(p.ward>0&&p.guard>p.ward);assert.equal(p.wardCD,40);
  const hp=p.hp;game.wound(p,1e6);assert.equal(p.hp,hp);
  p.ward=0;const fury=p.fury;game.wound(p,100);assert.equal(p.hp,hp-60);assert.ok(p.fury>fury);
  p.guard=0;p.ward=0;p.hp=max*.3;game.wound(p,max*.1);assert.equal(p.ward,0);
});

test('party buffs reach allies and fade',()=>{
  const {game,p,advance}=king({10:20,15:10});
  const ally=game.add('ally');Object.assign(ally,{x:p.x+20,y:p.y});
  const might=game.might(ally);
  assert.ok(game.use(p,10));assert.ok(Math.abs(game.might(ally)-might*1.25)<1e-9);
  p.attack=0;assert.ok(game.use(p,15));const hp=ally.hp;game.wound(ally,100);assert.equal(ally.hp,hp-60);
  game.enemies.forEach(m=>m.hp=0);seconds(advance,9);assert.equal(ally.march,0);assert.ok(ally.zeal>0);
  seconds(advance,23);assert.equal(game.might(ally),might);
});
