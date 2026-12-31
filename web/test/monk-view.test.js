'use strict';
// The pictures of Thiếu Lâm's three new battle skills, drawn from real casts. There is no browser here:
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
  'maps/gates','siege/units','siege/heroes','siege/spells','siege/kits/monk','siege/defense','siege/siege',
  'siege/catalog','siege/training'])
  require('../../offline/src/'+file+'.js');
const {VK}=globalThis;
const loaded=VK.loadArt(async id=>({width:4096,height:4096,id}));
const art=()=>require('../../offline/src/siege/kits/monk-art.js');

async function battle() {
  await loaded;
  const game=new VK.Game(5,VK.maps.gates,{roads:1}),p=game.add('solo',VK.training.hero());
  game.command(p,{type:'siege',what:'begin',school:6,set:'bell',roads:1});
  VK.battle.master(p);
  game.frozen=true;game.events.length=0;
  const world=canvas(),view=new VK.View(world,canvas(),canvas(300,94),VK.maps.gates);
  view.siege=game.siege;view.resize(1200,800);view.look(p.x,p.y);
  const foes=[60,100,140].map(dx=>game.spawn('bandit',{x:p.x+dx,y:p.y},{behavior:'hold',max:1e6,once:true}));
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
  const soldiers=()=>{
    game.siege.defense.silver=1e5;
    game.command(p,{type:'siege',what:'build',item:'squad-infantry',road:game.siege.roads.findIndex(r=>r.open),post:0});
    return game.siege.defense.allies;
  };
  return {game,p,view,foes,events,tick,cast,spells,soldiers,world};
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
// What stays on the hero and under the soldiers, apart from the casts.
function worn(view,p,t=1,layers=['back','front','floor']) {
  const g=canvas().getContext('2d'),from=drawn.length;
  for(const w of VK.worn) if(w.on(p))for(const layer of layers) {
    if(layer==='floor')w.floor?.(view,g,t,p,p,[]);
    else w[layer]?.(g,t,p.x,p.y,p);
  }
  return drawn.slice(from);
}

test('the battle draws without monk-art.js, as a build does',async()=>{
  const b=await battle();
  assert.equal(VK.spellArt,undefined);
  assert.equal(VK.worn,undefined);
  for(const slot of [1,4,3,2,0]) {
    b.cast(slot);
    for(let i=0;i<18;i++)b.tick();
  }
  assert.deepEqual(b.spells(),[]);
  assert.ok(b.events.some(e=>e.type==='blow'&&e.spell===92));
});

test('the bell drops at the cast, stands over him while it lasts and gleams when he is struck',async()=>{
  art();
  const b=await battle();
  assert.equal(worn(b.view,b.p).length,0);
  b.cast(1);b.tick();
  const [drop]=b.spells();
  assert.deepEqual([drop.spell,drop.follow,drop.sect,drop.k],[90,true,'monk',3]);
  // Something is seen at once, and he makes a gesture.
  assert.ok(paint(b.view,drop,.02).calls.length>0);
  assert.ok(VK.sectArt.monk.pose(drop.start+.1,b.p,b.view.effects.filter(e=>e.sect==='monk')));
  // The discipline's own file draws nothing for it.
  assert.deepEqual(VK.sectArt.monk.pieces(canvas().getContext('2d'),drop.start+.1,drop),[]);
  for(let after=0;after<drop.duration;after+=.03)paint(b.view,drop,after);
  for(let i=0;i<20;i++)b.tick();
  const calm=worn(b.view,b.p).length;
  assert.ok(calm>0);
  b.p.hit=.2;
  assert.ok(worn(b.view,b.p).length>calm);
  b.p.hit=0;
  // He stands inside it: part is painted behind him and part before him.
  for(const layer of ['back','front'])assert.ok(worn(b.view,b.p,1,[layer]).some(o=>o.key==='drawImage'),layer);
  // Flakes of gold break off only in its last second.
  const rects=left=>{
    const all=b.p.aegis;b.p.aegis=left;
    const n=worn(b.view,b.p).filter(o=>o.key==='fillRect').length;
    b.p.aegis=all;return n;
  };
  assert.equal(rects(2),rects(5));
  assert.ok(rects(.5)>rects(2));
  // With reduced motion it stands still: no turning seals, sweeping light or rising flakes.
  const still=(t,left)=>{
    const all=b.p.aegis;b.p.aegis=left;
    const calls=worn(b.view,b.p,t).map(o=>[o.key,...o.a]);
    b.p.aegis=all;return calls;
  };
  assert.notDeepEqual(still(.55,5),still(2,5));
  globalThis.matchMedia=()=>({matches:true});
  try {
    assert.deepEqual(still(.55,5),still(2,5));
    assert.deepEqual(still(1,.5),still(1,5));
  } finally {delete globalThis.matchMedia}
  for(let i=0;i<200;i++)b.tick();
  assert.equal(b.p.aegis,0);
  assert.equal(worn(b.view,b.p).length,0);
});

test('without its sheet the roar draws its rings, lion and stars, and marks the soldiers while they are roused',async()=>{
  art();
  const b=await battle();
  const men=b.soldiers();
  for(const a of men){a.x=b.p.x-40;a.y=b.p.y+30}
  assert.equal(worn(b.view,b.p).length,0);
  b.cast(4);b.tick();
  const roar=b.spells().find(e=>e.spell===91);
  assert.equal(roar.stunned.length,2);
  assert.equal(roar.roused.length,men.length);
  assert.ok(paint(b.view,roar,.02).calls.length>0);
  assert.equal(paint(b.view,roar,.1).pieces.length,2);
  for(let after=0;after<roar.duration;after+=.05)paint(b.view,roar,after);
  // However many there are: so many stars, and one path for all the soldiers.
  roar.stunned=Array.from({length:500},(_,i)=>({x:b.p.x+i%90,y:b.p.y+i%11}));
  assert.equal(paint(b.view,roar,.1).pieces.length,30);
  const marks=worn(b.view,b.p);
  assert.equal(marks.filter(o=>o.key==='ellipse').length,men.length);
  assert.equal(marks.filter(o=>o.key==='stroke').length,2);
  for(let i=0;i<165;i++)b.tick();
  assert.equal(worn(b.view,b.p).length,0);
});

test('the palm shows its place from the cast, comes down, lands with the blow and leaves a print',async()=>{
  art();
  const b=await battle();
  b.cast(3);b.tick();
  const cast=b.spells()[0];
  assert.deepEqual([cast.spell,cast.type,cast.radius],[92,'cast',110]);
  assert.ok(cast.duration>=.7);
  // The seal of lotus petals is laid on the ground at once.
  assert.ok(paint(b.view,cast,.02).calls.some(o=>o.key==='drawImage'&&o.a.length===5));
  for(let after=0;after<cast.duration;after+=.04)paint(b.view,cast,after);
  let blow;
  for(let i=0;i<20&&!blow;i++){b.tick();blow=b.spells().find(e=>e.type==='blow')}
  assert.deepEqual([blow.x,blow.y],[cast.tx,cast.ty]);
  for(let after=0;after<blow.duration;after+=.04)paint(b.view,blow,after);
  assert.equal(paint(b.view,blow,.1).pieces.length,14);
  // Solid only for a moment: the hand is gone from above everyone while its print still lies under them.
  const look=VK.spellArt[92],images=(part,after)=>{
    const from=drawn.length;
    look[part](b.view,canvas().getContext('2d'),blow.start+after,blow);
    return drawn.slice(from).filter(o=>o.key==='drawImage').length;
  };
  assert.ok(images('draw',.1)>0);
  assert.equal(images('draw',.6),0);
  assert.ok(images('ground',.9)>0);
});

test('the palm is see-through over the hero, and its landing shakes the picture once',async()=>{
  art();
  const b=await battle();
  b.cast(3);
  let blow;
  for(let i=0;i<24&&!blow;i++){b.tick();blow=b.spells().find(e=>e.type==='blow')}
  // How solid the hand itself goes on to the world.
  const solid=()=>{
    const g=canvas().getContext('2d'),seen=[];
    const spy=new Proxy(g,{set:(o,k,v)=>{o[k]=v;return true},
      get:(o,k)=>k==='drawImage'?()=>seen.push(o.globalAlpha):o[k]});
    VK.spellArt[92].draw(b.view,spy,blow.start+.14,blow);
    return Math.max(...seen);
  };
  b.view.pos.set('me',{x:blow.x,y:blow.y});
  assert.ok(solid()<.6);
  b.view.pos.set('me',{x:blow.x-300,y:blow.y});
  assert.equal(solid(),1);
  b.view.quake=null;
  paint(b.view,blow,.02);
  assert.deepEqual([b.view.quake.x,b.view.quake.y],[blow.x,blow.y]);
  b.view.quake=null;
  paint(b.view,blow,.2);
  assert.equal(b.view.quake,null);
  globalThis.matchMedia=()=>({matches:true});
  try {
    paint(b.view,blow,.02);
    assert.equal(b.view.quake,null);
  } finally {delete globalThis.matchMedia}
});

test('a fall takes the pictures away',async()=>{
  art();
  const b=await battle();
  b.cast(1);b.tick();b.cast(3);b.tick();
  assert.equal(b.spells().length,2);
  b.game.wound(b.p,1e9);
  b.tick();
  assert.deepEqual(b.spells(),[]);
  assert.equal(worn(b.view,b.p).length,0);
});

test('reduced motion keeps the bell, the rings and the palm still and calmer',async()=>{
  art();
  const b=await battle();
  b.cast(1);b.tick();
  const bell=b.spells()[0];
  b.cast(4);b.tick();
  const roar=b.spells().find(e=>e.spell===91);
  b.cast(3);b.tick();
  const cast=b.spells().find(e=>e.spell===92);
  let blow;
  for(let i=0;i<20&&!blow;i++){b.tick();blow=b.spells().find(e=>e.type==='blow')}
  // Where things are put and how wide the rings are, at two moments.
  const places=(e,after)=>paint(b.view,e,after).calls.filter(o=>['translate','ellipse','moveTo','scale'].includes(o.key))
    .map(o=>[o.key,...o.a.slice(0,4)]);
  const lively=paint(b.view,blow,.1).calls.length;
  globalThis.matchMedia=()=>({matches:true});
  try {
    assert.ok(paint(b.view,blow,.1).calls.length<lively);
    assert.deepEqual(places(bell,.05),places(bell,.2));
    assert.deepEqual(places(roar,.2),places(roar,.4));
    assert.deepEqual(places(cast,.3),places(cast,.6));
    assert.deepEqual(places(blow,.05),places(blow,.25));
  } finally {delete globalThis.matchMedia}
});

test('the three new skills have icons of their own, and the two older keep theirs',async()=>{
  await loaded;art();
  const p={school:6,form:0,kit:{}};
  assert.deepEqual([40,90,42,92,91].map(i=>VK.skillIcon(p,i)),['a:monk:0','goldbell','a:monk:2','buddhapalm','lionroar']);
  for(const id of ['goldbell','lionroar','buddhapalm']) {
    const from=drawn.length,icon=VK.icon(id);
    assert.deepEqual([icon.width,icon.height],[64,64]);
    assert.ok(drawn.slice(from).some(o=>o.c===icon),id);
  }
});

// From here on the sheet of the roar is loaded, as the dev page loads it.
test('the roar bursts as a dome from its own sheet, its ring as wide as the stun reaches',async()=>{
  art();
  await VK.loadArt(async id=>({width:4096,height:4096,id}));
  const fs=require('node:fs'),path=require('node:path');
  const png=fs.readFileSync(path.join(__dirname,'../../offline/assets/monkroar.png'));
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1024,944]);
  assert.match(fs.readFileSync(path.join(__dirname,'../sheets.js'),'utf8'),/VK\.sheets\.monkroar=/);
  const b=await battle();
  const men=b.soldiers();
  for(const a of men){a.x=b.p.x-40;a.y=b.p.y+30}
  b.cast(4);b.tick();
  const roar=b.spells().find(e=>e.spell===91),look=VK.spellArt[91];
  // The stun is told with the cast, and the burst is there at once.
  assert.equal(roar.stunned.length,2);
  assert.ok(look.duration(roar)>=1);
  const sheet=calls=>calls.filter(o=>o.key==='drawImage'&&o.a[0].id==='monkroar');
  assert.ok(sheet(paint(b.view,roar,0).calls).length>0);
  // The ring on the ground: 124 by 75 of its pixels reach the rim of the stun.
  const ring=after=>{
    const {calls}=paint(b.view,roar,after),at=calls.findIndex(o=>o.key==='drawImage'&&o.a[1]===768&&o.a[2]===576);
    return calls.slice(0,at).findLast(o=>o.key==='scale').a;
  };
  for(const after of [.14,.3,.5]) {
    const [sx,sy]=ring(after);
    assert.ok(Math.abs(sx*124-roar.radius)<1e-9&&Math.abs(sy*75-roar.radius*.7)<1e-9);
  }
  // Every picture is cut from inside the sheet.
  for(let after=0;after<look.duration(roar);after+=.01)for(const o of sheet(paint(b.view,roar,after).calls)) {
    const [,x,y,w,h]=o.a;
    assert.ok(x>=0&&y>=0&&x+w<=1024&&y+h<=944);
  }
  // However many foes there are, only so much is drawn.
  const cost=n=>{
    roar.stunned=Array.from({length:n},(_,i)=>({x:b.p.x+i%90,y:b.p.y+i%11}));
    const {calls,pieces}=paint(b.view,roar,.1);
    return [calls.length,pieces.length];
  };
  assert.deepEqual(cost(2000),cost(30));
  // With reduced motion it stands still and calmer, and does not shake the picture.
  b.view.quake=null;
  paint(b.view,roar,.02);
  assert.ok(b.view.quake);
  const lively=paint(b.view,roar,.2).calls.length;
  globalThis.matchMedia=()=>({matches:true});
  try {
    b.view.quake=null;
    const places=after=>paint(b.view,roar,after).calls.filter(o=>['translate','scale','drawImage'].includes(o.key))
      .map(o=>[o.key,...o.a.slice(0,5).filter(n=>typeof n==='number')]);
    assert.deepEqual(places(.25),places(.4));
    assert.equal(b.view.quake,null);
    assert.ok(paint(b.view,roar,.2).calls.length<lively);
  } finally {delete globalThis.matchMedia}
});

// And with the sheet of the palm beside it.
test('the palm flies from the monk out of its own sheet, lands on the blow and fades, the Buddha behind',async()=>{
  art();
  await VK.loadArt(async id=>({width:4096,height:4096,id}));
  const fs=require('node:fs'),path=require('node:path');
  const png=fs.readFileSync(path.join(__dirname,'../../offline/assets/monkpalm.png'));
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[768,384]);
  assert.match(fs.readFileSync(path.join(__dirname,'../sheets.js'),'utf8'),/VK\.sheets\.monkpalm=/);
  const b=await battle();
  b.cast(3);b.tick();
  const cast=b.spells()[0],look=VK.spellArt[92];
  // Where each cut of the sheet is put: [left, top, x, y, how large].
  const cuts=(part,e,after)=>{
    const from=drawn.length;
    look[part](b.view,canvas().getContext('2d'),e.start+after,e);
    const calls=drawn.slice(from),out=[];
    calls.forEach((o,i)=>{
      if(o.key!=='drawImage'||o.a[0].id!=='monkpalm')return;
      const [,left,top,w,h]=o.a,before=calls.slice(0,i);
      assert.ok(left>=0&&top>=0&&left+w<=768&&top+h<=384);
      out.push({left,top,at:before.findLast(c=>c.key==='translate').a,size:Math.abs(before.findLast(c=>c.key==='scale').a[0])});
    });
    return out;
  };
  const buddha=o=>o.left===0&&o.top===0,hand=o=>o.left===256&&o.top===0;
  // The Buddha lies under everyone; the hand grows on its way from him to the place.
  assert.ok(cuts('ground',cast,.4).some(buddha));
  assert.ok(!cuts('ground',cast,.4).some(hand));
  const flying=after=>cuts('draw',cast,after).filter(hand).at(-1);
  assert.ok(flying(.2).size<flying(.68).size);
  const end=flying(.7);
  let blow;
  for(let i=0;i<20&&!blow;i++){b.tick();blow=b.spells().find(e=>e.type==='blow')}
  // It arrives where it stands at the blow, as large.
  const landed=cuts('draw',blow,.1).filter(hand);
  assert.ok(Math.abs(end.size-landed[0].size)<.01&&Math.abs(end.at[1]-landed[0].at[1])<3);
  assert.ok(cuts('draw',blow,.02).some(o=>o.top===256));
  // Gone from above everyone soon, and the Buddha too, a little later.
  assert.equal(cuts('draw',blow,.6).length,0);
  assert.ok(cuts('ground',blow,.6).some(buddha));
  assert.equal(cuts('ground',blow,1.2).length,0);
  assert.equal(paint(b.view,blow,.1).pieces.length,20);
  // Near the top of the screen both are drawn lower, so that they are not cut off.
  const top=b.view.camera.y,high={...blow,y:top+20};
  assert.ok(cuts('draw',high,.1).find(hand).at[1]>top+20+44);
  // Reduced motion: no burst, no dust, and the hand stands still.
  globalThis.matchMedia=()=>({matches:true});
  try {
    assert.ok(!cuts('draw',blow,.02).some(o=>o.top===256));
    assert.equal(paint(b.view,blow,.1).pieces.length,0);
    assert.deepEqual(cuts('draw',cast,.3).map(o=>[o.at,o.size]),cuts('draw',cast,.6).map(o=>[o.at,o.size]));
  } finally {delete globalThis.matchMedia}
  assert.ok(VK.icon('buddhapalm'));
});
