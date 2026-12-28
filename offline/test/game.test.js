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
  for(let n=0;n<9;n++)send('dev',{what:'level'});
  assert.equal(p.level,30);assert.equal(p.points,34);
  assert.equal(Game.prototype.cheats,undefined);assert.equal(save(p).level,30);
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
