'use strict';
// The pictures of the three new battle skills of Thúy Yên, drawn from real casts. There is no
// browser here: every canvas call is accepted and counted, as in view.test.js.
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
  'maps/gates','siege/units','siege/heroes','siege/spells','siege/kits/frost','siege/defense','siege/siege',
  'siege/catalog','siege/training'])
  require('../../offline/src/'+file+'.js');
const {VK}=globalThis;
const loaded=VK.loadArt(async id=>({width:4096,height:4096,id}));
const art=()=>require('../../offline/src/siege/kits/frost-art.js');
// Key slots of the three new skills: E, C, R.
const FAN=2,BREATH=4,STORM=3;

async function battle() {
  await loaded;
  const game=new VK.Game(5,VK.maps.gates,{roads:1}),p=game.add('solo',VK.training.hero());
  game.command(p,{type:'siege',what:'begin',school:10,set:'ice',roads:1});
  VK.battle.master(p);
  game.frozen=true;game.events.length=0;
  const world=canvas(),view=new VK.View(world,canvas(),canvas(300,94),VK.maps.gates);
  view.siege=game.siege;view.resize(1200,800);view.look(p.x,p.y);
  const foes=[40,60,85].map(dx=>game.spawn('bandit',{x:p.x+dx,y:p.y},{behavior:'hold',max:1e6,once:true}));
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
// Every picture of effect `e` at `after` seconds, with what it drew.
function paint(view,e,after) {
  const look=VK.spellArt[e.spell],g=canvas().getContext('2d'),from=drawn.length,t=e.start+after;
  look.ground?.(view,g,t,e);
  const pieces=look.pieces?.(view,g,t,e)||[];
  for(const o of pieces){assert.ok(Number.isFinite(o.y));o.draw()}
  look.draw?.(view,g,t,e);
  return {calls:drawn.slice(from),pieces};
}
// Radii of the circles among the calls.
const circles=calls=>calls.filter(o=>o.key==='ellipse').map(o=>o.a[2]);
const images=calls=>calls.filter(o=>o.key==='drawImage');
// Pieces of the block of ice that sects/frost.js puts round a frozen foe.
const blocks=calls=>images(calls).filter(o=>o.a[2]>=416&&o.a[2]<480&&o.a[3]===48);

test('the battle draws without frost-art.js, as a build does',async()=>{
  const b=await battle();
  assert.equal(VK.spellArt,undefined);
  for(const slot of [FAN,BREATH,STORM,1,0]) {
    b.cast(slot);
    for(let i=0;i<8;i++)b.tick();
  }
  assert.deepEqual(b.spells(),[]);
  for(const i of [93,95])assert.ok(b.events.some(e=>e.type==='blow'&&e.spell===i));
});

test('the war fan circles her from the cast to the last blow, behind her and before her',async()=>{
  art();
  const b=await battle();
  b.cast(FAN);b.tick();
  const [e]=b.spells();
  assert.deepEqual([e.type,e.spell,e.follow],['cast',93,true]);
  assert.ok(e.duration>.85);
  // Seen at once, cut out of her own sheet, and the circle is the reach.
  const first=paint(b.view,e,.02);
  assert.ok(images(first.calls).length&&first.calls.some(o=>o.key==='clip'));
  assert.ok(circles(first.calls).includes(95));
  // The piece that stands furthest back and furthest forward over the flight.
  let back=0,front=0;
  for(let after=0;after<e.duration;after+=.01) {
    const [fan]=paint(b.view,e,after).pieces;
    back=Math.min(back,fan.y-e.y);front=Math.max(front,fan.y-e.y);
  }
  assert.ok(back<-60&&front>60,back+' '+front);
  let blows=0;
  for(let i=0;i<24;i++) {
    b.tick();
    for(const o of b.spells())if(o.type==='blow') {
      assert.ok(circles(paint(b.view,o,.01).calls).includes(95));
      blows=Math.max(blows,o.n+1);
    }
  }
  assert.equal(blows,4);
  // Her gesture, as for a skill of the discipline.
  const look=VK.sectArt.frost,mine=b.view.effects.filter(o=>o.sect==='frost'&&o.id===b.p.id);
  assert.ok(look.pose(e.start+.1,b.p,mine));
});

test('the ring of frost races to the full reach, and frozen raiders stand in ice, cheaply',async()=>{
  art();
  const b=await battle();
  b.foes.length=0;b.game.enemies.length=0;
  for(let i=0;i<60;i++)b.game.spawn('bandit',{x:b.p.x+20+i,y:b.p.y+i%7},{behavior:'march',max:1e6,once:true});
  b.game.frozen=false;
  assert.equal(blocks(b.tick()).length,0);
  b.cast(BREATH);
  const frame=b.tick(),[e]=b.spells();
  assert.deepEqual([e.type,e.spell,e.radius],['cast',94,130]);
  const frozen=b.game.enemies.filter(m=>m.frozen>0).length;
  assert.ok(frozen>40);
  // Two layers of ice in two slices each.
  assert.equal(blocks(frame).length,4*frozen);
  const early=Math.max(...circles(paint(b.view,e,.02).calls)),late=Math.max(...circles(paint(b.view,e,.3).calls));
  assert.ok(early<80&&late===130,early+' '+late);
  assert.ok(paint(b.view,e,.3).pieces.length<=18);
  for(let after=0;after<e.duration;after+=.04)paint(b.view,e,after);
});

test('the blizzard shows its edge at once, its shards land with the blows and all is gone soon after',async()=>{
  art();
  const b=await battle();
  b.cast(STORM);b.tick();
  const [e]=b.spells();
  assert.deepEqual([e.type,e.spell,e.radius],['cast',95,110]);
  assert.ok(e.duration>=.5+.25*9&&e.duration<3.5);
  assert.ok(circles(paint(b.view,e,0).calls).includes(110));
  const shards=after=>images(paint(b.view,e,after).calls).filter(o=>o.a[1]===90||o.a[1]===151).length;
  assert.equal(shards(.05),0);
  // In the air just before each blow, on the ground with it.
  for(let n=0;n<10;n++) {
    assert.ok(shards(.5+.25*n-.05)>0,'falling before blow '+n);
    assert.ok(paint(b.view,e,.5+.25*n+.01).pieces.length>=6,'landed with blow '+n);
  }
  let blows=0;
  for(let i=0;i<70;i++) {
    b.tick();
    for(const o of b.spells())if(o.type==='blow') {
      paint(b.view,o,.05);
      blows=Math.max(blows,o.n+1);
    }
  }
  assert.equal(blows,10);
  for(let after=0;after<e.duration;after+=.05)paint(b.view,e,after);
  // Nothing above the characters is big or solid: only snowflakes and thin streaks of wind.
  const g=canvas().getContext('2d'),from=drawn.length;
  VK.spellArt[95].draw(b.view,g,e.start+1,e);
  assert.ok(images(drawn.slice(from)).every(o=>o.a[3]===16&&o.a[4]===16));
  assert.ok(!drawn.slice(from).some(o=>o.key==='fill'||o.key==='fillRect'));
});

test('a fall takes the pictures away',async()=>{
  art();
  const b=await battle();
  b.cast(FAN);b.tick();b.cast(STORM);b.tick();
  assert.ok(b.spells().length>1);
  b.game.wound(b.p,1e9);
  b.tick();
  assert.deepEqual(b.spells(),[]);
});

test('reduced motion keeps the fan, the ring and the blizzard still and calmer',async()=>{
  art();
  const b=await battle();
  // Each is taken at once: the screen drops a finished effect by the real clock.
  const kept={};
  for(const [slot,i] of [[BREATH,94],[FAN,93],[STORM,95]]) {
    b.cast(slot);b.tick();
    kept[i]=b.spells().find(e=>e.spell===i&&e.type==='cast');
  }
  const of=i=>kept[i];
  // Where things are put and how wide the rings are, at two moments.
  const places=(e,after)=>paint(b.view,e,after).calls.filter(o=>['translate','rotate','ellipse','fillRect'].includes(o.key))
    .map(o=>[o.key,...o.a.slice(0,4)]);
  const lively=[of(93),of(95)].map(e=>paint(b.view,e,.7).calls.length);
  globalThis.matchMedia=()=>({matches:true});
  try {
    assert.ok(paint(b.view,of(93),.7).calls.length<lively[0]);
    assert.ok(paint(b.view,of(95),.7).calls.length<lively[1]);
    assert.deepEqual(places(of(93),.22),places(of(93),.32));
    // It stands a quarter further round for the next blow.
    assert.notDeepEqual(places(of(93),.32),places(of(93),.45));
    assert.deepEqual(places(of(94),.02),places(of(94),.3));
    // Both while the ice of the third blow lies there.
    assert.deepEqual(places(of(95),1.02),places(of(95),1.2));
  } finally {delete globalThis.matchMedia}
});

test('the three new skills have icons of their own',async()=>{
  await loaded;art();
  const p={school:10,form:0,kit:{}};
  assert.deepEqual([93,94,95].map(i=>VK.skillIcon(p,i)),['icefan','icebreath','blizzard']);
  assert.equal(new Set(Object.values(VK.arcaneIcons)).size,Object.values(VK.arcaneIcons).length);
  for(const id of ['icefan','icebreath','blizzard']) {
    const from=drawn.length,icon=VK.icon(id);
    assert.deepEqual([icon.width,icon.height],[64,64]);
    assert.ok(drawn.slice(from).some(o=>o.c===icon&&o.key==='drawImage'),id);
  }
});
