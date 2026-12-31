'use strict';
// The pictures of Thương Thiên Kiếm Vũ, drawn from real casts. There is no browser here: every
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
  'maps/gates','siege/units','siege/heroes','siege/spells','siege/kits/flame','siege/defense','siege/siege',
  'siege/catalog','siege/training'])
  require('../../offline/src/'+file+'.js');
const {VK}=globalThis;
VK.art.sheet('emberstorm',{emberstorm:[0,0,1176,445]});
VK.art.sheet('skystake',{skystake:[0,0,190,225]});
const loaded=VK.loadArt(async id=>({width:4096,height:4096,id}));

async function battle() {
  await loaded;
  const game=new VK.Game(5,VK.maps.gates,{roads:1}),p=game.add('solo',VK.training.hero());
  game.command(p,{type:'siege',what:'begin',school:3,set:'fire',roads:1});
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


test('the battle draws the storm without flame-art.js, as a build does',async()=>{
  const b=await battle();
  assert.equal(VK.spellArt,undefined);
  b.cast(3);b.run(60);
  assert.deepEqual(b.events.filter(e=>e.type==='cast').map(e=>e.i),[96]);
  assert.ok(!b.view.effects.some(e=>e.spell));
});

test('the storm draws its circle, lances, bursts, dragon lance and broken ground, then nothing',async()=>{
  require('../../offline/src/siege/kits/flame-art.js');
  const b=await battle(),count=(frame,id)=>sheet(frame,id);
  const bare=b.tick(),idle=count(bare,'ember');
  b.cast(3);
  const frames=[];
  for(let i=0;i<110;i++)frames.push(b.tick());
  // The hero is painted in every frame, from one of his two sheets and never from both.
  assert.ok(idle>0&&frames.every(f=>count(f,'ember')>=idle!==count(f,'emberstorm')>0));
  const at=(from,to)=>frames.slice(Math.round(from*20),Math.round(to*20));
  assert.ok(at(.1,.5).every(f=>count(f,'aura')>0),'the lotus circle');
  assert.ok(at(1.3,1.5).some(f=>count(f,'flamefx')>0),'bursts');
  assert.ok(at(1.55,1.75).every(f=>count(f,'skyspear')>0),'the dragon lance');
  assert.ok(at(1.85,2.3).every(f=>count(f,'demon')>0&&count(f,'fire')>0),'broken ground and flames');
  // Landed at 1.8 s: it stays planted for 3 s, then fades. The picture already has the angle and dirt.
  assert.ok(at(2,4.7).every(f=>count(f,'skystake')===1),'the dragon lance stays planted');
  // All of it goes, whatever the flames on burning foes do.
  assert.ok(!b.view.effects.some(e=>e.spell===96));
  assert.equal(count(frames.at(-1),'aura')+count(frames.at(-1),'skyspear')+count(frames.at(-1),'skystake')+count(frames.at(-1),'demon'),0);
  const stake=require('node:fs').readFileSync(require('node:path').join(__dirname,'../../offline/assets/skystake.png'));
  assert.deepEqual([stake.readUInt32BE(16),stake.readUInt32BE(20)],[190,225]);
});

// The column of his own sheet, and what was drawn from the dragon lance's, in every frame of a cast.
function watch(b,n=52) {
  b.cast(3);
  return Array.from({length:n},(_,i)=>{
    const calls=b.tick(),own=calls.filter(o=>o.key==='drawImage'&&o.a[0]?.id==='emberstorm');
    return {s:(i+1)*.05,columns:own.map(o=>o.a[1]/84),rows:own.map(o=>o.a[2]/89),dragon:sheet(calls,'skyspear')};
  });
}

test('he hovers with the spear drawn back and points it as the dragon lance is let go',async()=>{
  const b=await battle(),{great,lands}=VK.volley,frames=watch(b);
  const at=(from,to)=>frames.filter(f=>f.s>from-.001&&f.s<to-.001);
  // One picture of him a frame, from his own sheet, until he stands on the ground again.
  assert.ok(at(.1,lands+.6).every(f=>f.columns.length===1));
  assert.ok(at(.4,great-.05).every(f=>f.columns[0]>=5&&f.columns[0]<=8));
  assert.ok(at(great+.05,lands+.6).every(f=>f.columns[0]>=9&&f.columns[0]<=13));
  assert.ok(at(great-.3,great).every(f=>f.dragon>0),'it takes shape before he points');
  assert.deepEqual(b.events.filter(e=>['lance','blow'].includes(e.type)&&e.spell===96).map(e=>e.type),['lance','blow']);
  assert.equal(frames.at(-1).columns.length,0);
});

test('every way he can face has its row, and the sheet is as large as the code says',async()=>{
  await loaded;
  const worn=VK.worn.find(w=>w.hold),seen=[];
  for(let k=0;k<8;k++) {
    const g=canvas().getContext('2d'),from=drawn.length;
    const p={school:3,hp:1,spells:[{i:96,age:.8,angle:k*Math.PI/4}]};
    worn.hold(5,p).draw(g,0,0);
    seen.push(drawn.slice(from).find(o=>o.key==='drawImage'&&o.a[0]?.id==='emberstorm').a[2]/89);
  }
  assert.deepEqual(seen,[2,1,0,1,2,4,3,4]);
  const png=require('node:fs').readFileSync(require('node:path').join(__dirname,'../../offline/assets/emberstorm.png'));
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[14*84,5*89]);
});

test('he comes down at the end, at once when he walks off or falls; reduced motion keeps him down',async()=>{
  const b=await battle(),worn=VK.worn.find(w=>w.hold),up=()=>worn.on(b.p)?worn.hold(clock/1000,b.p)?.up||0:0;
  assert.equal(worn.on(b.p),false);
  const heights=n=>{b.cast(3);return Array.from({length:n},()=>{b.tick();return up()})};
  let seen=heights(52);
  assert.ok(Math.max(...seen)>30);
  assert.equal(seen.at(-1),0);assert.equal(worn.on(b.p),false);
  // Walking off after the blast.
  heights(38);assert.ok(up()>20);
  b.p.moving=true;clock+=20;assert.equal(worn.hold(clock/1000,b.p).draw,undefined);
  clock+=200;assert.equal(up(),0);b.p.moving=false;
  // Falling in the middle of it.
  heights(20);b.game.wound(b.p,1e9);assert.equal(up(),0);
  const c=await battle();c.view.quake=null;
  globalThis.matchMedia=()=>({matches:true});
  try {
    c.cast(3);
    for(let i=0;i<52;i++){c.tick();assert.equal(worn.on(c.p)&&worn.hold(clock/1000,c.p)?.up||0,0)}
    assert.equal(c.view.quake??null,null);
  } finally {delete globalThis.matchMedia}
});

test('the storm has an icon of its own',async()=>{
  await loaded;
  assert.equal(VK.skillIcon({school:3,form:0,kit:{}},96),'lancestorm');
  assert.ok(VK.icon('lancestorm').width>0);
});
