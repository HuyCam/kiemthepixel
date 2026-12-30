'use strict';
// The pictures of Ngũ Độc's two new battle skills, drawn from real casts. There is no browser here:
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
  'maps/gates','siege/units','siege/heroes','siege/spells','siege/kits/venom','siege/defense','siege/siege',
  'siege/catalog','siege/training'])
  require('../../offline/src/'+file+'.js');
const {VK}=globalThis;
const loaded=VK.loadArt(async id=>({width:4096,height:4096,id}));
const art=()=>require('../../offline/src/siege/kits/venom-art.js');

async function battle() {
  await loaded;
  const game=new VK.Game(5,VK.maps.gates,{roads:1}),p=game.add('solo',VK.training.hero());
  game.command(p,{type:'siege',what:'begin',school:9,set:'five',roads:1});
  VK.battle.master(p);
  game.frozen=true;game.events.length=0;
  const world=canvas(),view=new VK.View(world,canvas(),canvas(300,94),VK.maps.gates);
  view.siege=game.siege;view.resize(1200,800);view.look(p.x,p.y);
  const foes=[90,120,150].map(dx=>game.spawn('bandit',{x:p.x+dx,y:p.y},{behavior:'hold',max:1e6,once:true}));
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
// What the fog draws on the ground at time `t`; nothing while the hero wears none.
function fog(b,t=1) {
  const g=canvas().getContext('2d'),from=drawn.length;
  for(const w of VK.worn||[])if(w.on(b.p))w.floor?.(b.view,g,t,b.p,b.p,b.game.enemies);
  return drawn.slice(from);
}
// Where things are put and how wide the circles are.
const places=calls=>calls.filter(o=>['translate','ellipse','fillRect'].includes(o.key)).map(o=>[o.key,...o.a.slice(0,6)]);
const Q=0,W=1,E=2,R=3,C=4;

test('the battle draws without venom-art.js, as a build does',async()=>{
  const b=await battle();
  assert.equal(VK.spellArt,undefined);
  for(const slot of [C,R,W,E,Q]) {
    b.cast(slot);
    for(let i=0;i<10;i++)b.tick();
  }
  assert.deepEqual(b.spells(),[]);
  assert.ok(b.events.some(e=>e.type==='blow'&&e.spell===32));
  assert.ok(b.p.spells.some(a=>a.i===31));
});

test('the fog lies for as long as the rules have it, and goes at once when they drop it',async()=>{
  art();
  const b=await battle();
  assert.equal(fog(b).length,0);
  b.cast(C);
  // Seen at once, before the rules have moved.
  assert.ok(fog(b).length>20);
  b.tick();
  assert.deepEqual(b.spells().map(e=>[e.type,e.spell]),[['cast',31]]);
  const thrown=b.spells()[0];
  for(let after=0;after<thrown.duration;after+=.03)assert.ok(paint(b.view,thrown,after).calls.length>0);
  // Its edge is a true circle of the radius the rules use, where the rules have it.
  const [act]=b.p.spells;
  assert.ok(fog(b).some(o=>o.key==='ellipse'&&o.a[0]===act.x&&o.a[1]===act.y&&o.a[2]===85&&o.a[3]===85));
  for(let i=0;i<20*8-3;i++)b.tick();
  assert.ok(fog(b).length>0);
  for(let i=0;i<4;i++)b.tick();
  assert.equal(fog(b).length,0);
  for(const end of ['fall','new']) {
    const o=await battle();
    o.cast(C);o.tick();
    assert.ok(fog(o).length>0);
    if(end==='fall')o.game.wound(o.p,1e9);
    else VK.battle.begin(o.game,o.p,{school:9,set:'five',roads:1});
    assert.equal(fog(o).length,0,end);
  }
});

test('the five come one after another from five sides, a splash at each blow',async()=>{
  art();
  const b=await battle();
  b.cast(R);b.tick();
  assert.deepEqual(b.spells().map(e=>[e.type,e.spell]),[['cast',32]]);
  const rite=b.spells()[0];
  assert.ok(rite.duration>.5+.25*4);
  const out=[0,.3,.55,.8,1.05].map(after=>paint(b.view,rite,after).pieces.length);
  assert.equal(out[0],1);
  assert.ok(out[1]>=2);
  for(let after=0;after<rite.duration;after+=.03)paint(b.view,rite,after);
  // Each of them in the moment of its blow, on a side of its own, well inside the circle.
  const spots=[0,1,2,3,4].map(n=>{
    const {calls}=paint(b.view,rite,.5+.25*n),o=calls.filter(o=>o.key==='translate'&&Math.hypot(o.a[0]-rite.tx,o.a[1]-rite.ty)<60).at(-1);
    return Math.atan2(o.a[1]-rite.ty,o.a[0]-rite.tx);
  });
  for(let i=0;i<5;i++)for(let j=0;j<i;j++)assert.ok(Math.abs(Math.sin((spots[i]-spots[j])/2))>.4,'sides '+i+' and '+j);
  let blows=0;
  for(let i=0;i<35;i++) {
    b.tick();
    for(const e of b.spells())if(e.type==='blow') {
      for(const after of [0,.1,.3,.8])assert.ok(paint(b.view,e,after).calls.length>0);
      blows=Math.max(blows,e.n+1);
    }
  }
  assert.equal(blows,5);
});

test('none of the five stands in front of the hero, and a fall or a new battle takes them away',async()=>{
  art();
  const b=await battle();
  b.cast(R);b.tick();
  const rite=b.spells()[0];
  // As if the spot were on the hero himself.
  const on={...rite,tx:rite.x,ty:rite.y+10};
  let behind=0;
  for(let after=0;after<on.duration;after+=.04)for(const o of paint(b.view,on,after).pieces) {
    // Where this one is drawn: the shift that comes before it is turned and scaled.
    const from=drawn.length;
    o.draw();
    const [x,y]=drawn.slice(from).find(c=>c.key==='translate').a;
    if(Math.abs(x-on.x)<44&&y>on.y-24&&y<on.y+56){assert.ok(o.y<on.y,'in front at '+after);behind++}
  }
  assert.ok(behind>0);
  b.game.wound(b.p,1e9);
  b.tick();
  assert.deepEqual(b.spells(),[]);
});

test('reduced motion keeps the fog and the five still and calmer',async()=>{
  art();
  const b=await battle();
  b.cast(C);b.tick();
  const thrown=b.spells()[0];
  b.cast(R);for(let i=0;i<12;i++)b.tick();
  const rite=b.spells().find(e=>e.spell===32&&e.type==='cast'),blow=b.spells().find(e=>e.type==='blow');
  assert.notDeepEqual(places(fog(b,1)),places(fog(b,2)));
  const lively=paint(b.view,blow,.1).calls.length;
  globalThis.matchMedia=()=>({matches:true});
  try {
    assert.deepEqual(places(fog(b,1)),places(fog(b,2)));
    assert.ok(paint(b.view,blow,.1).calls.length<lively);
    // Nothing runs, hops or grows: the first of them stands where it came.
    const first=after=>places(paint(b.view,rite,after).calls).filter(o=>o[0]!=='ellipse');
    assert.deepEqual(first(.1),first(.2));
    assert.deepEqual(places(paint(b.view,blow,.05).calls),places(paint(b.view,blow,.2).calls));
    assert.deepEqual(places(paint(b.view,thrown,.05).calls),places(paint(b.view,thrown,.4).calls));
  } finally {delete globalThis.matchMedia}
});

test('a raider slowed by poison is not drawn with frost, a frozen or a chilled one still is',async()=>{
  await loaded;art();
  const icy=m=>{
    const g=canvas().getContext('2d'),from=drawn.length;
    VK.sectArt.frost.foe(g,1,100,100,m,40);
    return drawn.length>from;
  };
  assert.equal(icy({id:1,slow:1,venom:3}),false);
  assert.equal(icy({id:1,slow:1,venom:0}),true);
  assert.equal(icy({id:1,frozen:1,venom:3}),true);
});

test('the two new skills have icons of their own',async()=>{
  await loaded;art();
  const p={school:9,form:0,kit:{}};
  assert.deepEqual([70,73,72,32,31].map(i=>VK.skillIcon(p,i)),['a:venom:0','a:venom:3','a:venom:2','homage','mist']);
  for(const id of ['mist','homage']) {
    const from=drawn.length,icon=VK.icon(id);
    assert.deepEqual([icon.width,icon.height],[64,64]);
    assert.ok(drawn.slice(from).some(o=>o.c===icon&&o.key==='drawImage'),id);
  }
});
