'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../src/world.js');
require('../src/game.js');
require('../src/paint.js');
require('../src/maps/training.js');
require('../src/maps/gates.js');
require('./three-roads.js');
require('../src/siege/units.js');
require('../src/siege/bosses/patriarch.js');
require('../src/siege/bosses/moon-archer.js');
require('../src/siege/defense.js');
require('../src/siege/siege.js');
require('../src/siege/catalog.js');
require('../src/siege/training.js');

const {Game,maps,monsters,training,catalog,stats}=VK;
const Y=750,EAST=4650;
function battle() {
  const game=new Game(5,maps.gates,{roads:3}),p=game.add('solo',training.hero()),{siege}=game,seen=[];
  const d=siege.defense;
  d.silver=100000;
  const collect=()=>{seen.push(...game.events);game.events.length=0};
  const advance=seconds=>{for(let i=Math.round(seconds*20);i>0;i--){game.step();collect()}};
  const of=type=>{collect();return seen.filter(e=>e.type===type)};
  const archer=(x,more={})=>siege.send('moon-archer',0,{max:9000,along:EAST-x,shift:0,gait:1,...more});
  // His clocks set by hand: only the named move comes.
  const cast=(m,kind)=>{m.clock={lock:99,pierce:99,rain:99,...(kind&&{[kind]:0})};m.phase=1;m.posted=true};
  Object.assign(p,{x:200,y:540,immortal:true});
  const stand=(x,y)=>Object.assign(p,{x,y,immortal:false,hp:stats(p).hp});
  // What the hero has lost, blow by blow.
  const lost=()=>of('damage').filter(e=>e.player).map(e=>e.amount);
  return {game,p,siege,d,advance,of,lost,archer,cast,stand};
}

test('he is ready in the training panel, with his numbers',()=>{
  const entry=catalog.find(e=>e.id==='moon-archer'),def=monsters['moon-archer'];
  assert.deepEqual([entry.ready,entry.kind],[true,'moon-archer']);
  assert.deepEqual([def.hp,def.atk,def.speed,def.sight,def.boss,def.silver],[9000,45,40,420,true,300]);
});

test('he stops 500 before the Hall and shoots it when nothing of ours stands',()=>{
  const b=battle(),stop=b.siege.hall.x+b.siege.hall.rx+500,m=b.archer(stop+60,{max:1e6});
  b.cast(m);
  b.advance(6);
  assert.ok(m.x<=stop+2&&m.x>stop-6,'at '+m.x);
  assert.ok(b.siege.hall.hp<b.siege.hall.max);
});

test('he stands 420 before a gate, shoots it down and moves on',()=>{
  const b=battle(),gate=b.d.place('wood-gate',0,1),m=b.archer(gate.x+470,{max:1e6});
  b.cast(m);
  b.advance(4);
  assert.ok(Math.abs(m.x-gate.x-420)<3,'at '+m.x);
  assert.ok(gate.hp<gate.max);
  const x=m.x;
  gate.hp=1;b.advance(6);
  assert.ok(!(gate.hp>0));
  assert.ok(m.x<x-60);
});

test('a hero who comes near is shot, one behind a gate is not',()=>{
  const b=battle(),gate=b.d.place('wood-gate',0,1),m=b.archer(gate.x+420,{max:1e6});
  b.cast(m);
  b.stand(gate.x+200,Y);
  b.advance(2.5);
  assert.ok(b.lost().length>0);
  b.stand(gate.x-20,Y);m.arrows=null;m.nock=null;
  const had=b.lost().length;
  b.advance(4);
  assert.equal(b.lost().length,had);
});

test('piercing arrow is warned, goes through everyone on the line and a gate stops it',()=>{
  const b=battle(),m=b.archer(3000,{max:1e6});
  b.stand(2600,Y);
  b.cast(m,'pierce');m.cd=99;
  b.advance(1.15);
  assert.equal(m.move.kind,'pierce');assert.deepEqual(b.lost(),[]);
  b.advance(.2);
  assert.deepEqual(b.lost(),[Math.max(2,55-stats(b.p).def)]);
  assert.equal(b.of('moonpierce').length,1);

  const g=battle(),gate=g.d.place('wood-gate',0,1),a=g.archer(gate.x+300,{max:1e6});
  const squad=g.d.place('squad-infantry',0,1),behind=g.d.allies.filter(o=>o.squad===squad.id);
  g.stand(gate.x+100,Y);
  g.cast(a,'pierce');a.cd=99;
  const hp=gate.hp;
  g.advance(1.35);
  assert.equal(hp-gate.hp,90);
  assert.ok(behind.every(o=>o.hp===o.max));
});

test('rain of arrows marks 10 spots and wounds who stays under them',()=>{
  const b=battle(),m=b.archer(3000,{max:1e6});
  b.stand(2700,Y);
  b.cast(m,'rain');m.cd=99;
  b.advance(.1);
  assert.equal(m.move.spots.length,10);assert.equal(m.move.radius,34);
  b.advance(1);
  assert.equal(b.of('moonrain').length,1);
  assert.equal(b.lost().length,1);
});

test('lock on: a hero who stays is hit; moving late or cover saves him',()=>{
  const run=(late,cover)=>{
    const b=battle(),m=b.archer(3000,{max:1e6});
    b.stand(2700,Y);
    cover?.(b);
    b.cast(m,'lock');m.cd=99;
    b.advance(1.6);
    b.p.x-=late;
    b.advance(.5);
    return {lost:b.lost().reduce((a,n)=>a+n,0),shot:b.of('moonlock')[0],b};
  };
  const hit=run(0);
  assert.equal(hit.shot.hit,true);assert.equal(hit.lost,Math.max(2,120-stats(hit.b.p).def));
  assert.deepEqual([run(70).lost,run(70).shot.hit],[0,false]);
  assert.ok(run(40).lost>0);
  const soldier=run(0,b=>{b.d.place('squad-infantry',0,1);b.d.allies[0].x=2850;b.d.allies[0].y=(b.siege.game.enemies[0].y+Y)/2;b.d.allies[0].stun=99});
  assert.deepEqual([soldier.lost,soldier.shot.blocked],[0,true]);
  const gate=run(0,b=>{const g=b.d.place('wood-gate',0,1);g.x=2850});
  assert.deepEqual([gate.lost,gate.shot.blocked],[0,true]);
});

test('two of them run, and nothing is left when they die or the battle restarts',()=>{
  const b=battle(),m=b.archer(3000),n=b.archer(3100);
  b.stand(2800,Y);b.p.immortal=true;
  b.advance(25);
  assert.ok(m.clock&&n.clock);
  b.siege.smite(m,1e6,'t');b.siege.smite(n,1e6,'t');
  b.advance(1);
  assert.equal(b.game.enemies.length,0);
  b.archer(3000);b.advance(2);b.siege.restart();b.advance(1);
  assert.equal(b.game.enemies.length,0);
});
