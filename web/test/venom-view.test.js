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
const load=()=>VK.loadArt(async id=>({width:4096,height:4096,id}));
const loaded=load();
// The drawing file registers a sheet of its own as it is read, so the art is loaded again after it.
const art=async()=>{require('../../offline/src/siege/kits/venom-art.js');await load()};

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
// The cells of the mist sheet in some drawing: [left, top, x, y, wide, high].
const cells=calls=>calls.filter(o=>o.key==='drawImage'&&o.a[0].id==='mist').map(o=>[o.a[1],o.a[2],...o.a.slice(5)]);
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
  await art();
  const b=await battle();
  assert.equal(fog(b).length,0);
  b.cast(C);
  // Seen at once, before the rules have moved.
  assert.ok(fog(b).length>20);
  b.tick();
  assert.deepEqual(b.spells().map(e=>[e.type,e.spell]),[['cast',31]]);
  const thrown=b.spells()[0];
  for(let after=0;after<thrown.duration;after+=.03)assert.ok(paint(b.view,thrown,after).calls.length>0);
  // The pool and then the rim, each square about where the rules have it: the rim's circle, 113 of
  // the cell's 232 pixels out from its middle, is just the radius they use.
  const [act]=b.p.spells;
  const [pool,rim]=cells(fog(b));
  assert.equal(pool[1],0);
  assert.ok(rim[1]>0);
  for(const [,,x,y,wide,high] of [pool,rim]) {
    assert.equal(wide,high);
    assert.ok(Math.abs(wide/232*113-85)<1e-9);
    assert.ok(Math.abs(x+wide/2-act.x)<1e-9&&Math.abs(y+high/2-act.y)<1e-9);
  }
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

// The sets of assets/ngudoc.png by the row they start on, see the cells table in venom-art.js.
const rows={0:'cobra',250:'strike',500:'scorpion',612:'centipede',699:'toad',782:'gecko'};
const four=['scorpion','centipede','toad','gecko'];
// The creatures among some calls, each with where it was put and whether it was mirrored.
function beasts(calls) {
  const out={};
  let at,flip;
  for(const o of calls) {
    if(o.key==='translate'&&(o.a[0]||o.a[1]))at=o.a;
    if(o.key==='scale')flip=o.a[0]<0;
    if(o.key==='drawImage'&&o.a[0]?.id==='ngudoc'&&rows[o.a[2]])out[rows[o.a[2]]]={x:at[0],y:at[1],flip};
  }
  return out;
}

test('the four charge in one after another, each there at its blow, and the giant strikes last',async()=>{
  await art();
  const b=await battle();
  b.cast(R);b.tick();
  assert.deepEqual(b.spells().map(e=>[e.type,e.spell]),[['cast',32]]);
  const rite=b.spells()[0];
  assert.ok(rite.duration>.5+.25*4);
  const seen=after=>beasts(paint(b.view,rite,after).calls);
  // The giant is there from the first, the four come one by one.
  assert.deepEqual(Object.keys(seen(.02)),['cobra']);
  for(let after=0;after<rite.duration;after+=.03)paint(b.view,rite,after);
  four.forEach((name,n)=>{
    const hit=.5+.25*n,there=seen(hit)[name],coming=seen(hit-.2)[name];
    // At its blow it stands inside the circle; before that it was well behind, on the hero's side.
    assert.ok(Math.hypot(there.x-rite.tx,there.y-rite.ty)<rite.radius,name);
    assert.ok(coming.x<there.x-30,name);
    assert.equal(there.flip,false);
  });
  // It bites at the last blow, not before.
  assert.ok(seen(1.2).cobra&&!seen(1.2).strike);
  assert.ok(seen(1.5).strike&&!seen(1.5).cobra);
  // Cast to the west, the whole charge is mirrored: it never runs up or down.
  const west={...rite,angle:Math.PI};
  four.forEach((name,n)=>{
    const hit=.5+.25*n,o=beasts(paint(b.view,west,hit).calls)[name],east=seen(hit)[name];
    assert.ok(Math.abs((o.x-rite.tx)+(east.x-rite.tx))<=1&&o.y===east.y&&o.flip,name);
  });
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
  await art();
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
  await art();
  const b=await battle();
  b.cast(C);b.tick();
  const thrown=b.spells()[0];
  b.cast(R);for(let i=0;i<12;i++)b.tick();
  const rite=b.spells().find(e=>e.spell===32&&e.type==='cast'),blow=b.spells().find(e=>e.type==='blow');
  assert.notDeepEqual(places(fog(b,1)),places(fog(b,2)));
  assert.notDeepEqual(cells(fog(b,1)),cells(fog(b,2)));
  const lively=paint(b.view,blow,.1).calls.length;
  globalThis.matchMedia=()=>({matches:true});
  try {
    assert.deepEqual(places(fog(b,1)),places(fog(b,2)));
    assert.deepEqual(cells(fog(b,1)),cells(fog(b,2)));
    assert.ok(paint(b.view,blow,.1).calls.length<lively);
    // Nothing runs, hops or grows: the first of them stands where it came.
    const first=after=>places(paint(b.view,rite,after).calls).filter(o=>o[0]!=='ellipse');
    assert.deepEqual(first(.1),first(.2));
    assert.deepEqual(places(paint(b.view,blow,.05).calls),places(paint(b.view,blow,.2).calls));
    assert.deepEqual(places(paint(b.view,thrown,.05).calls),places(paint(b.view,thrown,.4).calls));
  } finally {delete globalThis.matchMedia}
});

test('a raider slowed by poison is not drawn with frost, a frozen or a chilled one still is',async()=>{
  await loaded;await art();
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
  await loaded;await art();
  const p={school:9,form:0,kit:{}};
  assert.deepEqual([70,73,72,32,31].map(i=>VK.skillIcon(p,i)),['a:venom:0','a:venom:3','a:venom:2','homage','mist']);
  for(const id of ['mist','homage']) {
    const from=drawn.length,icon=VK.icon(id);
    assert.deepEqual([icon.width,icon.height],[64,64]);
    assert.ok(drawn.slice(from).some(o=>o.c===icon&&o.key==='drawImage'),id);
  }
});
