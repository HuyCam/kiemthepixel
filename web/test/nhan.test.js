'use strict';
// The pictures of Thương Thiên Nhẫn in battle, drawn from real casts. There is no browser here:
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
  'maps/gates','siege/units','siege/heroes','siege/spells','siege/kits/flame','siege/defense','siege/siege','siege/catalog','siege/training'])
  require('../../offline/src/'+file+'.js');
const {VK}=globalThis;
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
    game.step();
    for(const e of game.events){events.push(e);view.event(e)}
    game.events.length=0;
    const from=drawn.length;
    view.draw(performance.now()/1000,p,game.enemies,0);
    return drawn.slice(from).filter(o=>o.c===world);
  };
  const cast=slot=>{p.cd=p.cd.map(()=>0);p.attack=0;p.mp=VK.stats(p).mp;game.command(p,{type:'skill',i:slot})};
  return {game,p,view,foes,events,tick,cast};
}
// The stand-ins with a file's picture replaced or gone.
function spy(run) {
  const was=VK.blaze,calls=[];
  VK.blaze=Object.fromEntries(Object.entries(was).map(([k,f])=>[k,(...a)=>{calls.push(k);return f(...a)}]));
  try{run(calls)}finally{VK.blaze=was}
}

test('the battle draws without blaze.js, as a build does',async()=>{
  const b=await battle();
  assert.equal(VK.blaze,undefined);
  for(const slot of [4,2,3,1]) {
    b.cast(slot);
    for(let i=0;i<8;i++)b.tick();
  }
  assert.ok(b.p.coat>0);
});

test('the coat and Liệt Hỏa Phần Tâm draw from real events',async()=>{
  require('../../offline/src/siege/blaze.js');
  const b=await battle();
  spy(calls=>{
    const bare=b.tick().length;
    assert.deepEqual(calls,[]);
    b.cast(4);
    const worn=b.tick().length;
    assert.deepEqual([...new Set(calls)].sort(),['back','floor','front']);
    assert.ok(worn>bare);
    // With the lance storm at once, which has no picture without flame-art.js, and the lotus under them.
    b.cast(2);for(let i=0;i<6;i++)b.tick();
    b.cast(3);for(let i=0;i<6;i++)b.tick();
    b.cast(1);
    for(let i=0;i<170;i++)b.tick();
    assert.deepEqual(b.events.filter(e=>e.type==='cast'&&e.i===3).map(e=>e.form),[1]);
    calls.length=0;
    b.tick();
    assert.equal(b.p.coat,0);
    assert.deepEqual(calls,[]);
  });
});

test('reduced motion keeps the coat still and smaller',async()=>{
  const b=await battle();
  const flames=()=>{
    const pen=canvas(),from=drawn.length;
    for(const t of [1,1.4])for(const half of ['back','front'])VK.blaze[half](pen.getContext('2d'),t,100,100,b.p);
    // Every flame is put in its place by one translation of its own.
    return drawn.slice(from).filter(o=>o.c===pen&&o.key==='translate'&&(o.a[0]||o.a[1])&&Math.abs(o.a[1]-100)<15).map(o=>o.a);
  };
  b.p.coat=5;
  const lively=flames();
  globalThis.matchMedia=()=>({matches:true});
  try {
    const calm=flames();
    assert.ok(calm.length<lively.length);
    // The same places at both moments: nothing circles.
    assert.deepEqual(calm.slice(0,calm.length/2),calm.slice(calm.length/2));
  } finally {delete globalThis.matchMedia}
});

test('the new skills have icons',async()=>{
  await loaded;
  const p={school:3,form:0,kit:{}};
  assert.deepEqual([1,2,37,38,35,36].map(i=>VK.skillIcon(p,i)),['f1','f2','f4','mantle','f6','f5']);
  assert.equal(VK.skillIcon({school:3,form:1},3),'f4');
  assert.equal(VK.skillIcon({school:5},39),'storm');
  for(const id of ['mantle','f4'])assert.ok(VK.icon(id).width>0,id);
});
