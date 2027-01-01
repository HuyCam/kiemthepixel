'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../src/world.js');
require('../src/game.js');
require('../src/paint.js');
require('../src/maps/gates.js');
require('./three-roads.js');
require('../src/siege/units.js');
require('../src/siege/defense.js');
require('../src/siege/generals.js');
require('../src/siege/siege.js');
require('../src/siege/catalog.js');

const {Game,maps,arsenal,catalog,newHero,dist,dt}=VK;
const SIX=['thiet-son','han-tuyet','xich-viem','than-tien','bach-lien','loi-chan'];
const ALL=['trieu-phong',...SIX];
// The middle road's first post on the Ba Cửa map; a general stands 34 before it.
const X=1000,Y=750;

function field({frozen=true}={}) {
  const game=new Game(5,maps.three,{roads:3}),p=game.add('solo',newHero()),{siege}=game,d=siege.defense,seen=[];
  d.silver=100000;game.frozen=frozen;
  const collect=()=>{seen.push(...game.events);game.events.length=0};
  const command=(what,more={})=>{const done=siege.command(p,{what,...more});collect();return done};
  const build=(item,post=0,road=1)=>command('build',{item,road,post});
  const order=(item,what,more={})=>command('order',{item,order:what,...more});
  const advance=(seconds,each)=>{for(let i=Math.round(seconds/dt);i>0;i--){each?.();game.step();collect()}};
  const foe=(x,y,extra={})=>game.spawn('bandit',{x,y},{max:1e6,...extra});
  const events=type=>{collect();return seen.filter(e=>e.type===type)};
  // One general at a post, with his man and his squad.
  const chief=(item,post=0,road=1)=>{
    assert.ok(build(item,post,road),item);
    const squad=d.squads.find(s=>s.item===item);
    return {squad,man:d.allies.find(a=>a.squad===squad.id)};
  };
  return {game,p,siege,d,command,build,order,advance,foe,events,chief};
}
const lost=m=>m.max-m.hp;

test('seven generals: each once, three at most, at his price, and in the training panel',()=>{
  assert.deepEqual(ALL.map(id=>arsenal[id].price),[1200,1000,1500,1500,1200,1500,2000]);
  for(const id of SIX) {
    const {d,build}=field(),def=arsenal[id];
    assert.ok(build(id),id);
    assert.equal(d.silver,100000-def.price);
    assert.deepEqual([d.allies.length,d.allies[0].hp,d.allies[0].x,d.squads[0].order],[1,def.hp,X-34,'hold']);
    assert.equal(d.why(id,1,1)[1],def.name[1]+' is already in the field');
    assert.equal(def.purpose.length,2);assert.equal(def.aura.radius,150);
    assert.deepEqual(catalog.filter(e=>e.id===id).map(e=>[e.ready,e.defense,e.tab]),[[true,id,'generals']]);
  }
  const {build,d}=field();
  for(const [i,id] of SIX.slice(0,3).entries())assert.ok(build(id,i));
  assert.equal(d.why('than-tien',0,0)[1],'At most 3 generals in the field');
});

test('each new general wounds a raider within his reach',()=>{
  for(const id of SIX) {
    const b=field(),{man}=b.chief(id),m=b.foe(man.x+arsenal[id].range-4,man.y);
    b.advance(2);
    assert.ok(lost(m)>=arsenal[id].atk,id+' '+lost(m));
  }
});

test('an ultimate waits for three raiders, then comes again after its time',()=>{
  for(const id of SIX) {
    const b=field(),{man}=b.chief(id);
    for(const dy of [-20,20])b.foe(man.x+50,man.y+dy);
    b.advance(1);assert.equal(b.events('ultimate').length,0,id);
    b.foe(man.x+50,man.y);
    b.advance(.1);
    assert.deepEqual(b.events('ultimate').map(e=>[e.unit,e.radius]),[[id,arsenal[id].ult.radius]]);
    b.advance(arsenal[id].ult.every-.2);assert.equal(b.events('ultimate').length,1,id);
    b.advance(.3);assert.equal(b.events('ultimate').length,2,id);
  }
});

// The general and three raiders 30 before him, after one step.
function loosed(id,more) {
  const b=field(),{man}=b.chief(id);
  more?.(b,man);
  const raiders=[-20,0,20].map(dy=>b.foe(man.x+30,man.y+dy));
  b.advance(dt);
  return {...b,man,raiders};
}

test('Thiết Sơn takes 70% less for six seconds and calls the raiders onto himself',()=>{
  const b=loosed('thiet-son'),{d,man}=b;
  const m={kind:'bandit',road:1,x:man.x+115,y:man.y};
  assert.equal(d.prey(m,66),man);
  assert.equal(d.prey({...m,x:man.x+125},66),null);
  d.wound(man,100);
  // 70% off, then his own guard of 20%.
  assert.equal(man.max-man.hp,24);
  b.advance(6);
  assert.equal(d.prey(m,66),null);
  const was=man.hp;d.wound(man,100);assert.equal(was-man.hp,80);
});

test('Hàn Tuyết freezes, Xích Viêm burns, Lôi Chấn stuns and throws back',()=>{
  const ice=loosed('han-tuyet');
  for(const m of ice.raiders){assert.equal(lost(m),80);assert.ok(m.frozen>2.8)}
  const fire=loosed('xich-viem');
  for(const m of fire.raiders)assert.deepEqual([lost(m),fire.d.fires.get(m.id).harm],[120,25]);
  const thunder=loosed('loi-chan');
  for(const m of thunder.raiders){assert.equal(lost(m),150);assert.ok(m.stun>1.3);assert.equal(m.x,thunder.man.x+80)}
});

test('Thần Tiễn looses at five raiders',()=>{
  const b=field(),{man}=b.chief('than-tien');
  const raiders=Array.from({length:7},(_,i)=>b.foe(man.x+100+i*15,man.y));
  b.advance(dt);
  assert.deepEqual(b.d.shots.map(s=>[s.unit,s.amount]),Array(5).fill(['than-tien',140]));
  b.advance(1);
  assert.deepEqual(raiders.map(lost),[140,140,140,140,140,0,0]);
});

test('Bạch Liên mends those near her, a little all the time and much at once',()=>{
  const b=field();
  b.build('squad-infantry');
  const soldier=b.d.allies[0],{man}=b.chief('bach-lien');
  soldier.hp=1;man.hp=100;
  // Not the quiet between waves, in which everyone mends by himself.
  b.siege.phase='fight';b.siege.left=1;
  b.advance(1);
  assert.ok(Math.abs(soldier.hp-9)<1e-6,String(soldier.hp));
  assert.ok(Math.abs(man.hp-108)<1e-6);
  for(const dy of [-20,0,20])b.foe(man.x+100,man.y+dy);
  b.advance(dt);
  assert.equal(soldier.hp,soldier.max);
  assert.ok(man.hp>258&&man.hp<259);
});

test('a fallen general rises at his station after 30 seconds and holds it',()=>{
  for(const id of ALL) {
    const b=field(),{man,squad}=b.chief(id);
    assert.ok(b.order(id,'advance'));
    b.advance(3);
    b.d.wound(man,1e5);
    assert.equal(b.order(id,'retreat'),false);
    b.advance(1);
    assert.deepEqual([squad.order,man.post,man.road,man.post_x],['hold',0,1,squad.x]);
    b.advance(29.1);
    assert.deepEqual([man.hp,man.x,man.y,man.road,man.post],[man.max,X-34,Y,1,0],id);
    assert.equal(b.events('general-up').length,1);
  }
});

test('orders are refused with a reason when they cannot be carried out',()=>{
  const b=field();
  const refused=(item,what,why,more)=>{
    assert.equal(b.order(item,what,more),false,why);
    assert.equal(b.events('refused').at(-1).why[1],why);
  };
  refused('thiet-son','advance','That general is not in the field');
  const {squad}=b.chief('thiet-son');b.chief('han-tuyet',1);
  refused('thiet-son','charge','Invalid command');
  refused('thiet-son','hold','Another general holds that post',{road:1,post:1});
  refused('thiet-son','hold','Invalid command',{road:9,post:0});
  refused('thiet-son','hold','Invalid command',{road:1,post:'length'});
  b.siege.roads[0].open=false;
  refused('thiet-son','hold','This road is closed',{road:0,post:0});
  assert.deepEqual([squad.road,squad.post,squad.order],[1,0,'hold']);
  b.siege.phase='won';
  refused('thiet-son','advance','The battle is over');
});

test('a new station may be on another road, behind standing gates, and he walks there',()=>{
  for(const id of ALL) {
    const b=field();
    for(const post of [0,1,2])for(const road of [0,1])b.build('wood-gate',post,road);
    const {man,squad}=b.chief(id);
    assert.ok(b.order(id,'hold',{road:0,post:2}));
    assert.deepEqual(b.events('ordered').map(e=>[e.item,e.order,e.road,e.post]),[[id,'hold',0,2]]);
    assert.deepEqual([squad.road,squad.post,squad.x,squad.y],[0,2,2366,250]);
    // His place is taken at the new post and free at the old one.
    assert.equal(b.d.at(0,2).general,squad);assert.equal(b.d.at(1,0).general,null);
    b.advance(50,()=>assert.ok(b.game.map.open(man.x,man.y)));
    assert.ok(dist(man,squad)<2,id+' '+Math.round(man.x)+','+Math.round(man.y));
    assert.deepEqual([man.road,man.post],[0,2]);
  }
});

test('advancing, he goes to the next standing gate of ours, else to the outermost post',()=>{
  const b=field();
  b.build('wood-gate',1);
  const {man}=b.chief('trieu-phong');
  b.order('trieu-phong','advance');
  b.advance(12);
  assert.deepEqual([Math.round(man.x),man.post,man.road],[1670,null,1]);
  b.d.at(1,1).gate.hp=0;
  b.advance(12);
  assert.equal(Math.round(man.x),2400);
  // And back to his station.
  b.order('trieu-phong','hold');
  b.advance(16);
  assert.deepEqual([Math.round(man.x),man.post],[X-34,0]);
});

test('advancing, he meets the raiders, and strikes them through a gate from his side',()=>{
  const b=field();
  b.build('wood-gate',1);
  const {man}=b.chief('xich-viem'),m=b.foe(1715,Y);
  b.order('xich-viem','advance');
  b.advance(12);
  assert.ok(man.x<1700);assert.ok(lost(m)>0);
});

test('following, he stays by the hero across the roads; falling back, he goes to the Hall',()=>{
  for(const id of ALL) {
    const b=field();
    for(const road of [1,2])b.build('wood-gate',0,road);
    const {man}=b.chief(id);
    Object.assign(b.p,{x:1500,y:1250});
    b.order(id,'follow');
    b.advance(25,()=>assert.ok(b.game.map.open(man.x,man.y)));
    assert.ok(dist(man,b.p)<=62,id+' '+Math.round(dist(man,b.p)));
    assert.deepEqual([man.road,man.post],[2,null]);
    b.order(id,'retreat');
    b.advance(25);
    assert.ok(dist(man,b.siege.hall)<200,id+' '+Math.round(man.x)+','+Math.round(man.y));
  }
});

test('falling back he breaks away, and at the Hall fights only who comes close',()=>{
  const b=field(),{man}=b.chief('than-tien');
  const passing=b.foe(man.x+60,man.y);
  b.order('than-tien','retreat');
  b.advance(10);
  assert.equal(lost(passing),0);
  const far=b.foe(man.x+180,man.y),close=b.foe(man.x+60,man.y);
  b.advance(2);
  assert.equal(lost(far),0);assert.ok(lost(close)>0);
});
