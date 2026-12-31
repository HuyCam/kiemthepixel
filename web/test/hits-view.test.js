'use strict';
// The bursts on struck raiders (siege/hits.js), from real casts of Thương Thiên Vương and Thương
// Thiên Nhẫn. There is no browser here: every canvas call is accepted and counted.
const test=require('node:test');
const assert=require('node:assert/strict');

const drawn=[];
function canvas(width=0,height=0) {
  const c={width,height},g=new Proxy({canvas:c,globalAlpha:1},{
    set:(o,k,v)=>{if(typeof v==='number')assert.ok(Number.isFinite(v),k);o[k]=v;return true},
    get:(o,key)=>key in o?o[key]
      :key==='createImageData'||key==='getImageData'?(...a)=>({data:new Uint8ClampedArray(4*a.at(-2)*a.at(-1))})
      :/^create.*Gradient$/.test(key)?()=>({addColorStop(){}})
      :(...a)=>{for(const n of a)if(typeof n==='number')assert.ok(Number.isFinite(n),key);drawn.push({c,key,a})}
  });
  c.getContext=()=>g;c.toDataURL=()=>'data:';
  return c;
}
globalThis.document={createElement:()=>canvas()};
let clock=1000;
performance.now=()=>clock;
for(const file of ['world','game','paint','terrain','scenery','atlas','aura','flame','king','dragon','sword',
  'sects/registry','sects/monk','sects/duke','sects/lotus','sects/venom','sects/frost','icons','view',
  'maps/gates','siege/units','siege/heroes','siege/spells','siege/kits/flame','siege/kits/monk','siege/kits/venom',
  'siege/defense','siege/siege','siege/catalog','siege/training','siege/hits'])
  require('../../offline/src/'+file+'.js');
const {VK}=globalThis;
VK.art.sheet('stormfx',{stormfx:[0,0,1024,347]});
const loaded=VK.loadArt(async id=>({width:4096,height:4096,id}));

async function battle(school,set,{foes=[40,60],cheats=true}={}) {
  await loaded;
  const game=new VK.Game(5,VK.maps.gates,{roads:1}),p=game.add('solo',VK.training.hero());
  game.cheats=cheats;
  game.command(p,{type:'siege',what:'begin',school,set,roads:1});
  VK.battle.master(p);
  game.frozen=true;game.events.length=0;
  const view=new VK.View(canvas(),canvas(),canvas(300,94),VK.maps.gates);
  view.siege=game.siege;view.resize(1200,800);view.look(p.x,p.y);
  for(const dx of foes)game.spawn('bandit',{x:p.x+dx,y:p.y},{behavior:'hold',max:1e6,once:true});
  const vias=new Set();
  // The most bursts seen at once over `n` steps.
  const run=n=>{
    let most=0;
    for(let i=0;i<n;i++) {
      game.step();clock+=50;
      for(const e of game.events){if(e.type==='damage'&&!e.ally&&!e.player)vias.add(e.via);view.event(e)}
      game.events.length=0;
      view.draw(clock/1000,p,game.enemies,0);
      most=Math.max(most,VK.hits.count(view));
    }
    return most;
  };
  // By the key's place: 0 to 3 for Q, W, E, R and 4 for C.
  const cast=i=>{p.cd=p.cd.map(()=>0);p.attack=0;p.mp=VK.stats(p).mp;game.command(p,{type:'skill',i})};
  return {game,p,view,run,cast,vias};
}

for(const [school,set,slot,via,name] of [[1,'spear',0,6,'Truy Tinh Trục Nguyệt'],[1,'spear',2,8,'Bôn Lôi Toàn Long Thương'],
  [1,'spear',3,10,'Thiên Binh Vạn Mã'],[3,'fire',0,1,'Thôi Sơn Điền Hải'],[3,'fire',1,2,'Hỏa Liên Phần Hoa']])
  test(name+' bursts on the raiders it strikes, and the bursts end',async()=>{
    const b=await battle(school,set);
    b.run(1);b.vias.clear();
    b.cast(slot);
    assert.ok(b.run(45)>0);
    assert.ok(b.vias.has(via),[...b.vias].join());
    assert.ok(VK.hits.looks[school][via]);
    for(const m of b.game.enemies)m.hp=0;
    b.run(20);
    assert.equal(VK.hits.count(b.view),0);
  });

test('without a foe there is no burst, and every foe apart gets its own',async()=>{
  const none=await battle(1,'spear',{foes:[]});
  none.cast(0);assert.equal(none.run(30),0);
  const two=await battle(3,'fire',{foes:[40,80]});
  two.cast(0);assert.ok(two.run(4)>=2);
});

test('a great crowd never shows more than the limit',async()=>{
  const b=await battle(1,'spear',{foes:Array.from({length:300},(_,i)=>10+i*.8)});
  b.cast(3);
  const most=b.run(60);
  assert.ok(most>10&&most<=VK.hits.MOST,String(most));
});

test('other heroes, burns and wounds of the hero show none',async()=>{
  const b=await battle(5,'one');
  b.cast(0);assert.equal(b.run(20),0);
  const f=await battle(3,'fire',{foes:[]}),e={type:'damage',x:0,y:0,amount:1,foe:1};
  f.view.event({...e,via:'burn'});f.view.event({...e,via:38});f.view.event({...e,via:1,ally:true});
  f.view.event({type:'damage',x:0,y:0,amount:1,player:true});
  assert.equal(f.run(1),0);
});

test('the rules are the same with and without the bursts',async()=>{
  const {hits}=VK,end=async()=>{const b=await battle(1,'spear');b.cast(0);b.run(40);return b.game.enemies.map(m=>[m.id,m.hp,m.x,m.y])};
  const shown=await end();
  VK.hits=undefined;
  try{
    const run=await battle(1,'spear').then(b=>{b.cast(0);for(let i=0;i<40;i++){b.game.step();clock+=50;for(const e of b.game.events)b.view.event(e);b.game.events.length=0}return b.game.enemies.map(m=>[m.id,m.hp,m.x,m.y])});
    assert.deepEqual(run,shown);
  }finally{VK.hits=hits}
});

for(const [school,set,slot,via,name] of [[6,'bell',-1,0,'Thiếu Lâm basic'],[6,'bell',2,42,'Túy Bát Tiên Côn'],
  [6,'bell',3,92,'Như Lai Thần Chưởng'],[9,'five',0,70,'Âm Phong Thực Cốt'],[9,'five',2,72,'Hóa Cốt Miên Chưởng'],
  [9,'five',3,32,'Ngũ Độc Triều Tông']])
  test(name+' bursts on the raiders it strikes, and the bursts end',async()=>{
    const b=await battle(school,set,{foes:slot<0?[40]:school===9?[70,90]:[40,60]});
    b.run(1);b.vias.clear();
    if(slot<0){b.p.attack=0;b.game.use(b.p,0)}
    else b.cast(slot);
    assert.ok(b.run(50)>0);
    assert.ok(b.vias.has(via),[...b.vias].join());
    assert.ok(VK.hits.looks[school][via]);
    for(const m of b.game.enemies)m.hp=0;
    b.run(20);
    assert.equal(VK.hits.count(b.view),0);
  });

test('skills left alone or marked nothing show no new burst',async()=>{
  const monk=await battle(6,'bell');
  monk.cast(0);assert.equal(monk.run(30),0);
  monk.cast(1);assert.equal(monk.run(10),0);
  monk.cast(4);assert.equal(monk.run(20),0);
  const venom=await battle(9,'five',{foes:[70]});
  venom.p.attack=0;venom.game.use(venom.p,0);assert.equal(venom.run(20),0);
  venom.cast(4);assert.equal(venom.run(20),0);
});

test('Ngũ Độc Q bursts twice and R five times, never more than one from the same skill',async()=>{
  const q=await battle(9,'five',{foes:[70]});
  q.cast(0);
  let seen=0,last=0;
  for(let i=0;i<30;i++) {
    q.run(1);
    const live=VK.hits.live(q.view);
    assert.ok(live.length<=1,String(live.length));
    if(live[0]&&live[0].told!==last){seen++;last=live[0].told}
  }
  assert.equal(seen,2);
  const r=await battle(9,'five',{foes:[70]});
  r.cast(3);seen=0;last=0;
  const looks=[];
  for(let i=0;i<50;i++) {
    r.run(1);
    const live=VK.hits.live(r.view);
    assert.ok(live.length<=1,String(live.length));
    if(live[0]&&live[0].told!==last){seen++;last=live[0].told;looks.push(live[0].look)}
  }
  assert.equal(seen,5);
  assert.equal(looks[4],VK.hits.looks[9].cobra);
  assert.ok(looks.slice(0,4).every(l=>l===VK.hits.looks[9][32]));
});

test('only the effigy target gets the violet flash',async()=>{
  const b=await battle(9,'five',{foes:[50,90]});
  const [near,far]=b.game.enemies;
  b.p.focus=far.id;
  b.cast(1);b.run(4);
  b.p.focus=near.id;b.p.attack=0;
  b.game.use(b.p,0);
  const ids=new Set();
  for(let i=0;i<8;i++) {
    b.run(1);
    for(const h of VK.hits.live(b.view))if(h.look===VK.hits.looks[9].echo)ids.add(h.foe);
  }
  assert.deepEqual([...ids],[far.id]);
});

test('poison and fog over time show no burst',async()=>{
  const b=await battle(9,'five',{foes:[70]});
  b.cast(0);b.run(40);
  assert.equal(VK.hits.count(b.view),0);
  b.cast(4);b.run(30);
  assert.equal(VK.hits.count(b.view),0);
  b.view.event({type:'damage',x:0,y:0,amount:1,foe:b.game.enemies[0].id,via:'venom',kind:'venom'});
  b.view.event({type:'damage',x:0,y:0,amount:1,foe:b.game.enemies[0].id,via:'mark',kind:'mark'});
  assert.equal(b.run(1),0);
});

test('a miss, a death and a crowd of sixty stay within the hits rules',async()=>{
  const miss=await battle(6,'bell',{foes:[220]});
  miss.p.attack=0;miss.game.use(miss.p,0);assert.equal(miss.run(20),0);
  const dead=await battle(6,'bell',{foes:[40]});
  dead.game.enemies[0].max=dead.game.enemies[0].hp=1;
  dead.p.attack=0;dead.game.use(dead.p,0);
  assert.ok(dead.run(8)>0);
  const crowd=await battle(6,'bell',{foes:Array.from({length:60},(_,i)=>20+i*.9)});
  crowd.cast(3);
  const most=crowd.run(40);
  assert.ok(most>0&&most<=VK.hits.MOST,String(most));
  const two=await battle(9,'five',{foes:[70,100]});
  two.cast(0);assert.ok(two.run(20)>=2);
});

test('monk and venom fights keep the same health and places without the bursts',async()=>{
  const {hits}=VK;
  const fight=async(school,set,slot)=>{
    const b=await battle(school,set,{foes:slot<0?[40]:[40,70]});
    if(slot<0){b.p.attack=0;b.game.use(b.p,0)}else b.cast(slot);
    for(let i=0;i<40;i++){b.game.step();clock+=50;for(const e of b.game.events)b.view.event(e);b.game.events.length=0}
    return b.game.enemies.map(m=>[m.id,m.hp,m.x,m.y]);
  };
  const shown=[await fight(6,'bell',-1),await fight(9,'five',0)];
  VK.hits=undefined;
  try{assert.deepEqual([await fight(6,'bell',-1),await fight(9,'five',0)],shown)}
  finally{VK.hits=hits}
});
