'use strict';
// The hooks that battle skills with a file of their own hang on, tried with a made-up skill.
const test=require('node:test');
const assert=require('node:assert/strict');
for(const file of ['world','game','paint','maps/training','maps/gates','siege/units','siege/heroes','siege/spells','siege/kits/flame','siege/defense','siege/siege','siege/catalog','siege/training'])
  require('../src/'+file+'.js');
const {Game,maps,training,battle,arcane,spells,save,stats}=VK;

arcane[34]={name:['Thử','Trial'],school:3,max:10,cd:9,mp:10,reach:80,aimed:true,
  cast(game,p,i,skill,rank) {
    const {target,angle}=spells.aim(game,p,i);
    if(!target)return false;
    spells.pay(game,p,i,angle,{target:target.id});
    spells.start(p,{i,rank,left:3});
    p.sway=1;p.swayBy=1;
    return true;
  },
  step:(game,p,a)=>--a.left<=0};
const kit=battle.kits[3][0],extra=kit.extra;
test.before(()=>{kit.extra=34});
test.after(()=>{kit.extra=extra;delete arcane[34]});
function ground() {
  const game=new Game(5,maps.gates,{roads:1}),p=game.add('solo',training.hero());
  game.command(p,{type:'siege',what:'begin',school:3,set:'fire',roads:1});
  battle.master(p);game.frozen=true;game.events.length=0;
  const foe=()=>game.spawn('bandit',{x:p.x+50,y:p.y},{behavior:'hold',max:1e6,once:true});
  return {game,p,foe,press:()=>game.command(p,{type:'skill',i:4})};
}

test('a skill of a file of its own is cast, paid for, told and moved on until it is done',()=>{
  const {game,p,foe,press}=ground();
  press();
  assert.deepEqual(game.events.map(e=>e.type),['aimless']);
  const m=foe();game.events.length=0;press();
  const e=game.events.find(e=>e.type==='cast');
  assert.deepEqual([e.i,e.spell,e.target],[34,34,m.id]);
  assert.ok(p.cd[34]>8.9&&p.mp<=stats(p).mp-9);
  assert.equal(p.spells.length,1);
  for(let i=0;i<3;i++)game.step();
  assert.equal(p.spells.length,0);
});

test('light steps turn blows away while they last, end with a fall, and are never saved',()=>{
  const {game,p,foe,press}=ground();
  foe();press();
  const {hp}=p;
  game.wound(p,50);
  assert.equal(p.hp,hp);
  assert.ok(game.events.some(e=>e.type==='dodge'));
  assert.ok(!/sway|spells/.test(JSON.stringify(save(p))));
  for(let i=0;i<21;i++)game.step();
  assert.equal(p.sway,0);
  game.wound(p,50);
  assert.ok(p.hp<stats(p).hp);
  p.sway=1;p.spells=[{i:34,left:9}];
  game.lapse(p);
  assert.deepEqual([p.sway,p.spells],[0,[]]);
});

test('light steps may quicken the hero, only while they last and only where a skill says so',()=>{
  const {game,p}=ground(),walk=()=>{const {x}=p;game.command(p,{type:'keys',x:1,y:0});game.step();return p.x-x};
  const plain=walk();
  p.sway=1;p.swayBy=0;
  assert.ok(Math.abs(walk()-plain)<1e-6);
  p.swayPace=.2;
  assert.ok(Math.abs(walk()-plain*1.2)<1e-6);
  p.sway=0;
  assert.ok(Math.abs(walk()-plain)<1e-6);
});

test('skills of nine ranks and of one follow the five ranks of a battle',()=>{
  assert.deepEqual([battle.steps[9],battle.steps[1]],[[1,3,5,7,9],[1,1,1,1,1]]);
});

test('an aegis takes its share off every wound, runs out, and ends with a fall',()=>{
  const {game,p}=ground(),lost=()=>{p.hp=stats(p).hp;const {hp}=p;game.wound(p,100);return hp-p.hp};
  const plain=lost();
  p.aegis=.1;p.aegisBy=.4;
  assert.equal(lost(),Math.round(plain*.6));
  game.step();game.step();
  assert.equal(p.aegis,0);
  assert.equal(lost(),plain);
  p.aegis=5;game.lapse(p);
  assert.equal(p.aegis,0);
  assert.ok(!/aegis/.test(JSON.stringify(save(p))));
});

test('every battle skill has a cooldown, and a passive of the battle\'s own adds to the numbers',()=>{
  const {p}=ground(),set=battle.kits[3][0],{inner}=set;
  assert.ok(p.cd.length>=102&&p.cd.every(t=>t===0));
  arcane[33]={name:['a','a'],school:3,max:5,gives:r=>({mp:.1*r,crit:r})};
  try {
    const was=stats(p);
    set.inner=[33];
    const now=stats(p),rank=battle.rankOf(p,33);
    assert.ok(rank>0);
    assert.deepEqual([now.mp,now.crit],[Math.round(was.mp*(1+.1*rank)),was.crit+rank]);
  } finally {set.inner=inner;delete arcane[33]}
});
