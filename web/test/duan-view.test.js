'use strict';
// The pictures of Đoàn Thị's two new battle skills, drawn from real casts. There is no browser
// here: every canvas call is accepted and counted, as in nhan.test.js.
const test=require('node:test');
const assert=require('node:assert/strict');

const drawn=[];
function canvas(width=0,height=0) {
  const c={width,height};
  const g=new Proxy({canvas:c,globalAlpha:1},{
    set:(o,k,v)=>{if(typeof v==='number')assert.ok(Number.isFinite(v),k);o[k]=v;return true},
    get:(o,key)=>key in o?o[key]
      :key==='createImageData'||key==='getImageData'?(...a)=>({data:new Uint8ClampedArray(4*a.at(-2)*a.at(-1))})
      :/^create.*Gradient$/.test(key)?(...a)=>{for(const n of a)assert.ok(Number.isFinite(n),key);return {addColorStop(){}}}
      :(...a)=>{
        for(const n of a)if(typeof n==='number')assert.ok(Number.isFinite(n),key);
        if(key==='arc')assert.ok(a[2]>=0,'negative radius');
        if(key==='ellipse')assert.ok(a[2]>=0&&a[3]>=0,'negative radius');
        drawn.push({c,key,a});
      }
  });
  c.getContext=()=>g;
  c.toDataURL=()=>'data:';
  return c;
}
globalThis.document={createElement:()=>canvas()};
// The pictures keep time by the clock; here it moves only with the steps of the rules.
let clock=1000;
performance.now=()=>clock;
for(const file of ['world','game','paint','terrain','scenery','atlas','aura','flame','king','dragon','sword',
  'sects/registry','sects/monk','sects/duke','sects/lotus','sects/venom','sects/frost','icons','view',
  'maps/gates','siege/units','siege/heroes','siege/spells','siege/kits/duan','siege/defense','siege/siege',
  'siege/catalog','siege/training'])
  require('../../offline/src/'+file+'.js');
const {VK}=globalThis;
const loaded=VK.loadArt(async id=>({width:4096,height:4096,id}));
const art=()=>require('../../offline/src/siege/kits/duan-art.js');

async function battle() {
  await loaded;
  const game=new VK.Game(5,VK.maps.gates,{roads:1}),p=game.add('solo',VK.training.hero());
  game.command(p,{type:'siege',what:'begin',school:7,set:'six',roads:1});
  VK.battle.master(p);
  game.frozen=true;game.events.length=0;
  const world=canvas(),view=new VK.View(world,canvas(),canvas(300,94),VK.maps.gates);
  view.siege=game.siege;view.resize(1200,800);view.look(p.x,p.y);
  const foes=[40,55,120].map(dx=>game.spawn('bandit',{x:p.x+dx,y:p.y},{behavior:'hold',max:1e6,once:true}));
  // One step of the rules, its events to the view, and one frame of the picture.
  const events=[],tick=()=>{
    game.step();clock+=50;
    for(const e of game.events){events.push(e);view.event(e)}
    game.events.length=0;
    const from=drawn.length;
    view.draw(clock/1000,p,game.enemies,0);
    return drawn.slice(from).filter(o=>o.c===world);
  };
  const run=n=>{for(let i=0;i<n;i++)tick()};
  const cast=slot=>{p.cd=p.cd.map(()=>0);p.attack=0;p.mp=VK.stats(p).mp;game.command(p,{type:'skill',i:slot})};
  const spells=(type,spell=30)=>view.effects.filter(e=>e.spell===spell&&(!type||e.type===type));
  return {game,p,view,foes,events,tick,run,cast,spells};
}
// Every picture of effect `e` at `after` seconds, with what it drew.
function paint(view,e,after) {
  const look=VK.spellArt[e.spell],g=canvas().getContext('2d'),from=drawn.length,t=e.start+after;
  look.ground?.(view,g,t,e);
  const pieces=look.pieces?.(view,g,t,e)||[];
  for(const o of pieces){assert.ok(Number.isFinite(o.y));o.draw()}
  look.draw?.(view,g,t,e);
  return {calls:drawn.slice(from),pieces};
}
// The great swords among some calls: cells of the top rows of the effect sheet, 240 by 96.
const swords=calls=>calls.filter(o=>o.key==='drawImage'&&o.a[0]?.id==='dukefx'&&o.a[3]===240&&o.a[4]===96);

test('the battle draws without duan-art.js, as a build does',async()=>{
  const b=await battle();
  assert.equal(VK.spellArt,undefined);
  assert.equal(VK.worn,undefined);
  for(const slot of [4,3,2,1,0]) {
    b.cast(slot);
    b.run(14);
  }
  assert.deepEqual(b.spells(),[]);
  assert.ok(b.events.some(e=>e.type==='blow'&&e.spell===30));
  assert.ok(b.p.sway>0);
});

test('six swords are drawn up at once, fly where the rules have them and break at the end',async()=>{
  art();
  const b=await battle();
  b.cast(3);b.tick();
  const [cast]=b.spells('cast');
  assert.ok(cast);
  assert.equal(paint(b.view,cast,0).pieces.length,6);
  assert.equal(swords(paint(b.view,cast,.02).calls).length,6);
  // His two fingers, as for a skill of the discipline.
  const mine=b.view.effects.filter(e=>e.sect==='duke'&&e.id===b.p.id);
  assert.ok(VK.sectArt.duke.pose(cast.start+.1,b.p,mine));
  b.run(8);
  const [loose]=b.spells('loose');
  assert.ok(loose);
  assert.equal(paint(b.view,cast,.3).pieces.length,0,'not drawn twice');
  for(let after=0;after<loose.duration;after+=.03) {
    const {calls,pieces}=paint(b.view,loose,after),age=VK.sixSwords.wind+after;
    if(!pieces.length)continue;
    assert.ok(swords(calls).length<=6);
  }
  // Each point is put where the rules say.
  const at=.2,now=VK.sixSwords.wind+at;
  const places=paint(b.view,loose,at).calls.filter(o=>o.key==='translate');
  loose.turns.forEach((turn,n)=>{
    const head=VK.sixSwords.head(n,now),angle=loose.angle+turn;
    const x=loose.x+Math.cos(angle)*head,y=loose.y+Math.sin(angle)*head-16;
    assert.ok(places.some(o=>Math.hypot(o.a[0]-x,o.a[1]-y)<1e-6),'sword '+n);
  });
  const struck=b.spells('blow');
  assert.ok(struck.length);
  for(const e of struck)assert.ok(paint(b.view,e,.01).calls.length>0);
  b.run(30);
  assert.deepEqual(b.spells(),[]);
});

test('a crowd gets only so many bursts, and a fall takes the pictures away',async()=>{
  art();
  const b=await battle();
  b.cast(3);b.run(9);
  const [hit]=b.spells('blow');
  hit.struck=Array.from({length:500},(_,i)=>({x:b.p.x+i%100,y:b.p.y+i%7}));
  assert.equal(paint(b.view,hit,.01).calls.filter(o=>o.key==='drawImage').length,24);
  b.cast(4);b.tick();b.cast(3);b.tick();
  assert.ok(b.spells().length);
  b.game.wound(b.p,1e9);
  // A dodge may save him; take the light steps away first.
  b.p.sway=0;b.game.wound(b.p,1e9);
  b.tick();
  assert.deepEqual(b.view.effects.filter(e=>e.spell),[]);
});

test('the light steps ripple where he has run and trail two pale selves, only while they last',async()=>{
  art();
  const b=await battle();
  for(const m of b.foes)m.hp=0;
  const [worn]=VK.worn;
  assert.ok(!worn.on(b.p));
  b.cast(4);
  const opening=b.tick();
  assert.equal(b.spells('cast',29).length,1);
  assert.ok(opening.some(o=>o.key==='ellipse'));
  assert.ok(worn.on(b.p));
  const sheet=()=>{
    const from=drawn.length;
    worn.floor(b.view,canvas().getContext('2d'),clock/1000,{x:b.p.x,y:b.p.y},b.p);
    const calls=drawn.slice(from);
    return {ghosts:calls.filter(o=>o.key==='drawImage').length,rings:calls.filter(o=>o.key==='ellipse').length};
  };
  b.run(2);
  assert.equal(sheet().ghosts,0,'standing still there is nothing behind him');
  b.game.command(b.p,{type:'keys',x:-1,y:0});
  b.run(10);
  const running=sheet();
  assert.equal(running.ghosts,2);
  assert.ok(running.rings>4);
  // Only the floor is used: nothing is ever drawn over him.
  assert.ok(!worn.back&&!worn.front);
  b.run(20*8);
  assert.equal(b.p.sway,0);
  assert.ok(!worn.on(b.p));
});

test('reduced motion keeps the ripples and the swords still and calmer',async()=>{
  art();
  const b=await battle();
  b.cast(4);b.tick();
  b.game.command(b.p,{type:'keys',x:-1,y:0});
  b.run(8);
  b.cast(3);b.tick();
  const [cast]=b.spells('cast');
  b.run(9);
  const hit={spell:30,type:'blow',start:clock/1000,duration:.2,struck:Array.from({length:50},(_,i)=>({x:b.p.x+i,y:b.p.y}))};
  const places=calls=>calls.filter(o=>['translate','ellipse','drawImage'].includes(o.key))
    .map(o=>[o.key,...o.a.filter(n=>typeof n==='number').slice(0,4)]);
  const floor=t=>{
    const from=drawn.length;
    VK.worn[0].floor(b.view,canvas().getContext('2d'),t,{x:100,y:100},b.p);
    return places(drawn.slice(from));
  };
  const lively=paint(b.view,hit,.01).calls.length;
  globalThis.matchMedia=()=>({matches:true});
  try {
    assert.ok(paint(b.view,hit,.01).calls.length<lively);
    assert.deepEqual(floor(clock/1000),floor(clock/1000+.4));
    assert.equal(floor(clock/1000).filter(o=>o[0]==='drawImage').length,0);
    // The swords being drawn up do not slide. A later copy of the cast, whose swords have not left.
    const held={...cast,start:cast.start+100,duration:cast.duration};
    assert.equal(paint(b.view,held,.05).pieces.length,6);
    assert.deepEqual(places(paint(b.view,held,.2).calls),places(paint(b.view,held,.3).calls));
  } finally {delete globalThis.matchMedia}
});

test('the two new skills have icons of their own',async()=>{
  await loaded;art();
  const p={school:7,form:0,kit:{}};
  assert.deepEqual([50,52,54,30,29].map(i=>VK.skillIcon(p,i)),['a:duke:0','a:duke:2','a:duke:4','duanSwords','duanSteps']);
  for(const id of ['duanSwords','duanSteps']) {
    const from=drawn.length,icon=VK.icon(id);
    assert.deepEqual([icon.width,icon.height],[64,64]);
    assert.ok(drawn.slice(from).some(o=>o.c===icon&&o.key==='drawImage'),id);
  }
});
