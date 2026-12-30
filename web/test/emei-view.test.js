'use strict';
// The pictures of Nga Mi's two new battle skills, drawn from real casts. There is no browser here:
// every canvas call is accepted and counted, as in view.test.js.
const test=require('node:test');
const assert=require('node:assert/strict');

const drawn=[];
function canvas(width=0,height=0) {
  const c={width,height};
  const g=new Proxy({canvas:c,globalAlpha:1},{
    set:(o,k,v)=>{o[k]=v;return true},
    get:(o,key)=>key in o?o[key]
      :key==='createImageData'||key==='getImageData'?(...a)=>({data:new Uint8ClampedArray(4*a.at(-2)*a.at(-1))})
      :/^create.*Gradient$/.test(key)?()=>({addColorStop(){}})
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
for(const file of ['world','game','paint','terrain','scenery','atlas','aura','flame','king','dragon','sword',
  'sects/registry','sects/monk','sects/duke','sects/lotus','sects/venom','sects/frost','icons','view',
  'maps/gates','siege/units','siege/heroes','siege/spells','siege/kits/emei','siege/defense','siege/siege',
  'siege/catalog','siege/training'])
  require('../../offline/src/'+file+'.js');
const {VK}=globalThis;
const loaded=VK.loadArt(async id=>({width:4096,height:4096,id}));
const art=()=>require('../../offline/src/siege/kits/emei-art.js');

async function battle() {
  await loaded;
  const game=new VK.Game(5,VK.maps.gates,{roads:1}),p=game.add('solo',VK.training.hero());
  game.command(p,{type:'siege',what:'begin',school:8,set:'lotus',roads:1});
  VK.battle.master(p);
  game.frozen=true;game.events.length=0;
  const world=canvas(),view=new VK.View(world,canvas(),canvas(300,94),VK.maps.gates);
  view.siege=game.siege;view.resize(1200,800);view.look(p.x,p.y);
  const foes=[60,110,150].map(dx=>game.spawn('bandit',{x:p.x+dx,y:p.y},{behavior:'hold',max:1e6,once:true}));
  // One step of the rules, its events to the view, and one frame of the picture.
  const events=[],tick=()=>{
    game.step();
    for(const e of game.events){events.push(e);view.event(e)}
    game.events.length=0;
    const from=drawn.length;
    view.draw(performance.now()/1000,p,game.enemies,0);
    return drawn.slice(from).filter(o=>o.c===world);
  };
  const cast=slot=>{p.cd=p.cd.map(()=>0);p.attack=0;p.mp=VK.stats(p).mp;game.command(p,{type:'skill',i:slot})};
  const spells=()=>view.effects.filter(e=>e.spell);
  return {game,p,view,foes,events,tick,cast,spells};
}
// Every picture of effect `id` at `after` seconds, with what it drew.
function paint(view,e,after) {
  const look=VK.spellArt[e.spell],g=canvas().getContext('2d'),from=drawn.length,t=e.start+after;
  look.ground?.(view,g,t,e);
  const pieces=look.pieces?.(view,g,t,e)||[];
  for(const o of pieces){assert.ok(Number.isFinite(o.y));o.draw()}
  look.draw?.(view,g,t,e);
  return {calls:drawn.slice(from),pieces};
}

test('the battle draws without emei-art.js, as a build does',async()=>{
  const b=await battle();
  assert.equal(VK.spellArt,undefined);
  for(const slot of [3,4,1,2,0]) {
    b.cast(slot);
    for(let i=0;i<8;i++)b.tick();
  }
  assert.deepEqual(b.spells(),[]);
  assert.ok(b.events.some(e=>e.type==='blow'&&e.spell===28));
});

test('both new skills draw from real events, from the cast to the last blow',async()=>{
  art();
  const b=await battle();
  b.cast(3);b.tick();
  assert.deepEqual(b.spells().map(e=>[e.type,e.spell]),[['cast',28]]);
  const lotus=b.spells()[0];
  assert.ok(lotus.duration>.5+.2*7);
  // Something is seen at once.
  assert.ok(paint(b.view,lotus,.02).calls.length>0);
  let blows=0;
  for(let i=0;i<45;i++) {
    b.tick();
    for(const e of b.spells())if(e.type==='blow') {
      for(const after of [0,.1,.39])paint(b.view,e,after);
      blows=Math.max(blows,e.n+1);
    }
  }
  assert.equal(blows,8);
  for(let after=0;after<lotus.duration;after+=.07)paint(b.view,lotus,after);

  b.p.hp=10;b.cast(4);b.tick();
  const wave=b.spells().findLast(e=>e.spell===27);
  assert.ok(wave.healed[0].self);
  for(let after=0;after<wave.duration;after+=.05)paint(b.view,wave,after);
  assert.equal(paint(b.view,wave,.4).pieces.length,1);
  // Her open palm, as for a skill of the discipline.
  const look=VK.sectArt.lotus,mine=b.view.effects.filter(e=>e.sect==='lotus'&&e.id===b.p.id);
  assert.ok(look.pose(wave.start+.1,b.p,mine));
  for(let i=0;i<30;i++)b.tick();
});

test('however many are healed only so many gleam, and a fall takes the pictures away',async()=>{
  art();
  const b=await battle();
  b.p.hp=10;b.cast(4);b.tick();
  const wave=b.spells()[0];
  wave.healed=Array.from({length:500},(_,i)=>({x:b.p.x+i%100,y:b.p.y+i%7}));
  assert.equal(paint(b.view,wave,.4).pieces.length,40);
  b.cast(3);b.tick();
  assert.equal(b.spells().length,2);
  b.game.wound(b.p,1e9);
  b.tick();
  assert.deepEqual(b.spells(),[]);
});

test('reduced motion keeps the lotus and the wave still and calmer',async()=>{
  art();
  const b=await battle();
  b.p.hp=10;b.cast(4);b.tick();
  const wave=b.spells()[0];
  b.cast(3);for(let i=0;i<12;i++)b.tick();
  const lotus=b.spells().find(e=>e.spell===28&&e.type==='cast'),blow=b.spells().find(e=>e.type==='blow');
  // Where things are put and how wide the rings are, at two moments.
  const places=(e,after)=>paint(b.view,e,after).calls.filter(o=>['translate','ellipse','fillRect'].includes(o.key))
    .map(o=>[o.key,...o.a.slice(0,4)]);
  const lively=paint(b.view,blow,.1).calls.length;
  globalThis.matchMedia=()=>({matches:true});
  try {
    assert.ok(paint(b.view,blow,.1).calls.length<lively);
    assert.deepEqual(places(lotus,.6),places(lotus,1.2));
    assert.deepEqual(places(blow,.05),places(blow,.3));
    assert.deepEqual(places(wave,.45),places(wave,.6));
  } finally {delete globalThis.matchMedia}
});

test('the two new skills have icons of their own',async()=>{
  await loaded;art();
  const p={school:8,form:0,kit:{}};
  assert.deepEqual([60,62,64,28,27].map(i=>VK.skillIcon(p,i)),['a:lotus:0','a:lotus:2','a:lotus:4','summit','salvation']);
  for(const id of ['summit','salvation']) {
    const from=drawn.length,icon=VK.icon(id);
    assert.deepEqual([icon.width,icon.height],[64,64]);
    assert.ok(drawn.slice(from).some(o=>o.c===icon&&o.key==='drawImage'),id);
  }
});
