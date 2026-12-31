'use strict';
// The pictures of Cái Bang in battle, drawn from real casts. There is no browser here: every
// canvas call is accepted and counted, as in nhan.test.js.
const test=require('node:test');
const assert=require('node:assert/strict');

const drawn=[];
function canvas(width=0,height=0) {
  const c={width,height},saved=[];
  const g=new Proxy({canvas:c,globalAlpha:1},{
    set:(o,k,v)=>{if(typeof v==='number')assert.ok(Number.isFinite(v),k);o[k]=v;return true},
    get:(o,key)=>key in o?o[key]
      :key==='createImageData'||key==='getImageData'?(...a)=>({data:new Uint8ClampedArray(4*a.at(-2)*a.at(-1))})
      :/^create.*Gradient$/.test(key)?(...a)=>{for(const n of a)assert.ok(Number.isFinite(n),key);return {addColorStop(){}}}
      :(...a)=>{
        for(const n of a)if(typeof n==='number')assert.ok(Number.isFinite(n),key);
        // Only the strength of the brush is put back, which is all that is asked about here.
        if(key==='save')saved.push(o.globalAlpha);
        if(key==='restore')o.globalAlpha=saved.pop()??1;
        if(key==='arc')assert.ok(a[2]>=0,'negative radius');
        if(key==='ellipse')assert.ok(a[2]>=0&&a[3]>=0,'negative radius');
        drawn.push({c,key,a,alpha:o.globalAlpha});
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
  'maps/gates','siege/units','siege/heroes','siege/spells','siege/kits/beggar','siege/defense','siege/siege',
  'siege/catalog','siege/training'])
  require('../../offline/src/'+file+'.js');
const {VK}=globalThis;
// beggar-art.js is required later, so its sheet is named here to be loaded with the rest.
VK.art.sheet('longdragon',{longdragon:[0,0,960,432]});
const loaded=VK.loadArt(async id=>({width:4096,height:4096,id}));

async function battle() {
  await loaded;
  const game=new VK.Game(5,VK.maps.gates,{roads:1}),p=game.add('solo',VK.training.hero());
  game.command(p,{type:'siege',what:'begin',school:4,set:'dragon',roads:1});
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
  return {game,p,view,foes,events,tick,run,cast};
}
const sheet=(calls,id)=>calls.filter(o=>o.key==='drawImage'&&o.a[0]?.id===id).length;

test('the battle draws without beggar-art.js, as a build does',async()=>{
  const b=await battle();
  assert.equal(VK.spellArt,undefined);
  assert.equal(VK.worn,undefined);
  for(const slot of [4,3,2,1,0]) {
    b.cast(slot);
    b.run(12);
  }
  assert.deepEqual(b.events.filter(e=>e.type==='cast').map(e=>e.i),[25,26,15,13,12]);
  assert.ok(!b.view.effects.some(e=>e.spell));
});

test('the drunken steps are drawn while they last, and only then',async()=>{
  require('../../offline/src/siege/kits/beggar-art.js');
  const b=await battle();
  const [worn]=VK.worn;
  assert.equal(worn.on(b.p),false);
  const bare=sheet(b.tick(),'palm');
  b.cast(4);
  b.run(10);
  // The hero and his two afterimages.
  const frame=b.tick();
  assert.equal(sheet(frame,'palm'),bare+2);
  assert.ok(sheet(frame,'palmfx')>0);
  // The hero himself is painted last, over all of it, and as solid as ever.
  const figure=frame.filter(o=>o.key==='drawImage'&&o.a[0]?.id==='palm');
  assert.equal(figure.at(-1).alpha,1);
  assert.ok(figure.slice(0,-1).every(o=>o.alpha<.5));
  b.run(8/VK.dt);
  assert.equal(b.p.sway,0);
  assert.equal(worn.on(b.p),false);
  assert.equal(sheet(b.tick(),'palm'),bare);
});

test('one giant dragon and four strikes are drawn where the rules have them',async()=>{
  const b=await battle(),{p,view,cast,tick,run}=b,{pack}=VK;
  cast(3);
  const look=VK.spellArt[26];
  tick();
  const gather=view.effects.find(e=>e.spell===26);
  assert.deepEqual([gather.type,gather.follow,look.pieces(view,null,clock/1000,gather).length],['cast',true,0]);
  run(8);
  const loose=view.effects.find(e=>e.spell===26&&e.type==='loose');
  assert.deepEqual([loose.x,loose.y],[p.x,p.y]);
  // Cast east: the dragon first, then a strike on the lane of each head that is out.
  for(const later of [.1,.35,.6]) {
    const pieces=look.pieces(view,null,loose.start+later,loose);
    const out=pack.lanes.slice(1).filter((_,i)=>pack.head(i+1,pack.wind+later)>0);
    assert.deepEqual(pieces.slice(1).map(o=>Math.round(o.y)),out.map(lane=>Math.round(p.y+lane*.7)),'at '+later);
    // Close by it passes behind him, further out it stands over the crowd.
    assert.equal(pieces[0].y,pack.head(0,pack.wind+later)<150?p.y-1:p.y+70,'at '+later);
  }
  let most=0,whole=0;
  for(let i=0;i<30;i++) {
    const from=drawn.length,world=tick();
    most=Math.max(most,sheet(drawn.slice(from),'longdragon'));
    whole+=sheet(world,'longdragon');
  }
  // It is put together strip by strip, head and body from the one picture, so that all of it
  // can wave. The strips never go to the world one by one, where their edges would show.
  assert.ok(most>10);
  assert.equal(whole,0);
  run(20);
  assert.ok(!view.effects.some(e=>e.spell));
});

test('every heading of the pack draws',async()=>{
  const b=await battle(),{p,view}=b;
  for(let k=0;k<8;k++) {
    const e={type:'loose',spell:26,i:26,id:p.id,x:p.x,y:p.y,angle:k*Math.PI/4};
    view.effects=[];view.event(e);
    let dragons=0;
    for(let i=0;i<44;i++) {
      clock+=50;
      const from=drawn.length;
      view.draw(clock/1000,p,[],0);
      dragons+=sheet(drawn.slice(from),'longdragon');
    }
    assert.ok(dragons>20,'heading '+k);
    assert.ok(!view.effects.length);
  }
});

test('a crowd adds nothing to what these pictures cost',async()=>{
  const b=await battle(),{p,view,game}=b;
  const cost=()=>{
    const e={type:'loose',spell:26,i:26,id:p.id,x:p.x,y:p.y,angle:0,start:5,duration:2},g=canvas().getContext('2d'),from=drawn.length;
    p.sway=5;
    VK.worn[0].floor(view,g,5.3,p,p,game.enemies);
    VK.spellArt[26].ground(view,g,5.3,e);
    for(const o of VK.spellArt[26].pieces(view,g,5.3,e))o.draw();
    return drawn.length-from;
  };
  const few=cost();
  for(let n=0;n<500;n++)game.spawn('bandit',{x:p.x+n%90,y:p.y+n%70},{behavior:'hold',max:1e6,once:true});
  assert.equal(cost(),few);
});

test('reduced motion keeps the afterimages still and drops the dust',async()=>{
  const b=await battle(),{p,view,game}=b,[worn]=VK.worn;
  p.sway=5;
  const paint=(t,run)=>{
    const g=canvas().getContext('2d'),from=drawn.length;
    run(g,t);
    return drawn.slice(from).filter(o=>o.key==='translate').map(o=>o.a);
  };
  const sway=(g,t)=>{worn.floor(view,g,t,p,p,game.enemies);worn.back(g,t,p.x,p.y,p);worn.front(g,t,p.x,p.y,p)};
  const e={type:'loose',spell:26,i:26,id:p.id,x:p.x,y:p.y,angle:0,start:1,duration:2};
  const dust=(g,t)=>VK.spellArt[26].ground(view,g,t,e);
  const calls=run=>{const from=drawn.length;run(canvas().getContext('2d'),1.3);return drawn.length-from};
  assert.notDeepEqual(paint(1,sway),paint(1.4,sway));
  const lively=calls(dust);
  globalThis.matchMedia=()=>({matches:true});
  try {
    assert.deepEqual(paint(1,sway),paint(1.4,sway));
    assert.ok(calls(dust)<lively);
  } finally {delete globalThis.matchMedia}
});

test('both new skills have icons of their own',async()=>{
  await loaded;
  const p={school:4,form:0,kit:{}};
  assert.deepEqual([12,13,15,26,25].map(i=>VK.skillIcon(p,i)),['p1','p2','p4','beggarPack','beggarMoon']);
  for(const id of ['beggarPack','beggarMoon'])assert.equal(VK.icon(id).width,64,id);
});
