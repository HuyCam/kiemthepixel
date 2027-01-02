'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
for(const name of ['world','game','paint','maps/training','maps/gates','siege/units','siege/elites','siege/siege',
  'siege/catalog','siege/training','siege/heavenly','siege/heavenly-art'])require('../src/'+name+'.js');
const {heavenly:H,save}=VK;
function setup(map='training'){
  const game=new VK.Game(7,VK.maps[map]),p=game.add('solo',VK.training.hero()),s=game.siege;
  p.school=1;p.hp=VK.stats(p).hp;game.cheats=true;
  const view={siege:s,camera:{x:p.x-300,y:p.y-200},canvas:{width:1200,height:800},now:0};
  let prevented=0;
  const key=(more={},blocked=false)=>H.key({key:'R',ctrlKey:true,shiftKey:true,preventDefault(){prevented++},...more},game,p,view,blocked);
  const advance=n=>{for(let i=0;i<n;i++)game.step()};
  const spawn=(kind,x,more={})=>game.spawn(kind,{x:p.x+x,y:p.y},{behavior:'hold',once:true,...more});
  return {game,p,s,view,key,advance,spawn,prevented:()=>prevented};
}
test('only Ctrl+Shift+R, only living spear hero in an active dev battlefield',()=>{
  for(const map of ['gates','training']){
    const {key,game,s,p,advance,prevented}=setup(map);
    for(const mods of [{ctrlKey:false,shiftKey:false},{shiftKey:false},{ctrlKey:false},{metaKey:true},{altKey:true},
      {key:'q'},{isComposing:true},{target:{isContentEditable:true}},...['INPUT','SELECT','TEXTAREA'].map(tagName=>({target:{tagName}}))])assert.equal(key(mods),false);
    for(let i=0;i<=10;i++)if(i!==1){p.school=i;assert.equal(key(),false)}
    p.school=1;p.hp=0;assert.equal(key(),false);p.hp=100;p.down=1;assert.equal(key(),false);p.down=0;
    game.cheats=false;assert.equal(key(),false);game.cheats=true;
    for(const phase of ['won','lost']){s.phase=phase;assert.equal(key(),false)}
    s.phase='ready';assert.equal(key({},true),false);assert.equal(prevented(),0);
    key({repeat:true});assert.equal(s.summons.length,0);
    key();key();key({repeat:true});assert.equal(prevented(),4);assert.equal(s.summons.length,1);
    advance(99);key();assert.equal(s.summons.length,1);
    advance(1);key();assert.equal(s.summons.length,2);
  }
});
test('lock at the seal, hit once on tick 66, bypass armor, spare bosses and allies',()=>{
  const {game,p,s,key,advance,spawn}=setup(),hall=s.hall.hp;
  const other=game.add('friend',VK.training.hero()),friend=other.hp;
  const regular=spawn('bandit',110),elite=spawn('assassin',110,{max:600}),boss=spawn('overlord',110,{max:1000});
  const weak=spawn('boss',110,{hp:9}),outside=spawn('runner',-170);
  const initial=[regular,elite,boss,weak,outside].map(o=>o.hp);
  key();advance(51);assert.equal(s.summons[0].at,undefined);
  for(const m of [regular,elite,boss,weak])m.x+=30;
  advance(1);const at=s.summons[0].at;assert.equal(at.x,p.x+140);
  regular.x=at.x+150;outside.x=at.x-151;
  advance(13);assert.deepEqual([regular,elite,boss,weak,outside].map(o=>o.hp),initial);
  advance(1);
  assert.deepEqual([regular,elite,boss,weak,outside].map(o=>o.hp),[0,300,700,1,initial[4]]);
  assert.ok(regular.slain);assert.equal(H.flight.has(boss),false);assert.ok(H.flight.has(regular));
  assert.equal(other.hp,friend);assert.equal(s.hall.hp,hall);
  advance(15);assert.equal(elite.hp,300);assert.equal(boss.hp,700);
});
test('all eight spearmen remain through the strike and fade with the King',()=>{
  const {key,advance,view,s}=setup();key();
  for(let n=1;n<=130;n++){
    advance(1);
    const layers=[];H.layers(view,{},layers);
    const guards=layers.filter(o=>o.guard!==undefined);
    const expected=Array.from({length:8},(_,j)=>j).filter(j=>n*.05>=1.7+j*.06-1e-6&&n<100);
    assert.deepEqual(guards.map(o=>o.guard),expected,'tick '+n);
    if(n>=32&&n<100){
      assert.ok(layers.length>guards.length);
      assert.ok(guards.every(o=>o.y>layers[0].y),'King is behind both ranks');
    }
    if(n>=100)assert.equal(layers.length,0);
  }
  assert.deepEqual(s.summons,[]);
});
test('no save or cost changes, existing saves load, movement returns at impact',()=>{
  const {p,game,s,key,advance}=setup();
  const before=save(p),cd=p.cd.slice(),x=p.x;
  key();game.command(p,{type:'keys',x:1,y:0});advance(65);
  assert.equal(p.x,x);assert.equal(s.summons[0].at.x,x+120);assert.deepEqual(save(p),before);
  advance(2);assert.ok(p.x>x);before.x=p.x;game.command(p,{type:'keys',x:0,y:0});advance(65);
  assert.deepEqual(p.cd,cd);assert.deepEqual(save(p),before);
  assert.equal(game.add('old',before).school,1);
});
test('death, restart before and after impact, and an empty field leave no stale cast',()=>{
  for(const tick of [40,65,66,98,115]){
    const {s,p,game,key,advance,spawn,view}=setup(),m=spawn('bandit',100);
    key();advance(tick);
    if(tick===65){
      s.fall(p);advance(6);assert.equal(m.hp,300);
    }else s.restart();
    assert.equal(s.summons.length,0);assert.ok(!view.quake);assert.ok(!H.locked(p));
  }
});
test('the nearest dense group on screen wins, then the target stays fixed',()=>{
  const {key,s,spawn,advance,p,view}=setup();
  const near=spawn('bandit',50);
  const group=[-180,-190,-200].map(x=>spawn('runner',x));
  for(let i=0;i<8;i++)spawn('bandit',320);
  key();advance(52);
  const a=s.summons[0];
  assert.equal(a.side,-1);assert.ok(Math.abs(a.at.x-p.x+190)<.001);
  group[0].x=p.x+100;advance(14);
  assert.equal(near.hp,300);assert.equal(group[0].hp,120);assert.equal(group[1].hp,0);
  assert.ok(a.at.x<view.camera.x+view.canvas.width/4);
});
test('no mana, ranks, level or points needed, and a new cast cannot revive a stale effect',()=>{
  const {game,s,key,advance,p,view}=setup();
  Object.assign(p,{heaven:[],level:1,points:0,mp:0});
  view.headings=new Map([[p.id,6]]);
  key();advance(52);assert.equal(s.summons[0].at.y,p.y-120);
  advance(48);key();advance(31);assert.equal(s.summons.length,1);assert.ok(H.locked(p));
  assert.equal(p.level,1);assert.equal(p.points,0);assert.deepEqual(p.heaven,[]);
  assert.deepEqual(game.events.filter(e=>e.type==='summonSound').map(e=>e.clip),['w','q','r','w']);
});
