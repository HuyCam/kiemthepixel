'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../src/world.js');
require('../src/game.js');
require('../src/paint.js');
// What the ferry held before any training file was loaded.
const before=JSON.stringify([VK.props,VK.spawns,VK.npcs,VK.bounds,new VK.Game(3).enemies]);
require('../src/maps/training.js');
require('../src/siege/units.js');
require('../src/siege/elites.js');
require('../src/siege/catalog.js');
require('../src/siege/training.js');

const {Game,training,catalog,catalogTabs,maps,schools,castable,rankOf,skillOf,bindsOf,save,newHero,stats,heaven,palms,swords,sects,monsters}=VK;
const map=maps.training;
function ground(seed=5,data=training.hero()) {
  const game=new Game(seed,map),p=game.add('solo',data);
  game.cheats=true;
  const dev=(what,more={})=>game.command(p,{type:'dev',what,...more});
  const advance=n=>{for(let i=0;i<n;i++){game.step();game.events.length=0}};
  return {game,p,dev,advance};
}
const refused=game=>game.events.filter(e=>e.type==='refused');
const onOpen=game=>[...game.enemies,...game.loot].every(o=>map.open(o.x,o.y));
const state=(game,p)=>JSON.stringify([game.tick,game.enemies,game.loot,p,game.random()]);

test('tabs are in order and every id is its own',()=>{
  assert.deepEqual(catalogTabs.map(t=>t.id),['items','raiders','elites','bosses','squads','troops','generals','structures','waves','dummies']);
  assert.equal(new Set(catalog.map(e=>e.id)).size,catalog.length);
  for(const e of catalog) {
    assert.ok(catalogTabs.some(t=>t.id===e.tab),e.id);
    assert.equal(e.name.length,2);assert.ok(e.name[0]&&e.name[1]);
    assert.ok(Number.isInteger(e.phase)&&typeof e.ready==='boolean');
    if(e.ready)assert.ok(e.item||monsters[e.kind]||e.silver||e.defense||e.supply,e.id);
  }
  for(const tab of catalogTabs)assert.ok(catalog.some(e=>e.tab===tab.id),tab.id);
});

test('every ready entry can be spawned and removed, every other is refused',()=>{
  const {game,p,dev}=ground();
  for(const e of catalog) {
    // Silver and what is built need a siege: see raiders.test.js.
    if(e.silver||e.defense||e.supply)continue;
    game.events=[];
    dev('spawn',{entry:e.id,x:800,y:500,count:2,tier:3,plus:5});
    const made=game.enemies.length+game.loot.length;
    if(!e.ready){assert.equal(made,0,e.id);assert.equal(refused(game)[0].to,p.id);continue}
    assert.equal(made,2*(e.group?.n??1),e.id);assert.equal(refused(game).length,0);
    assert.ok(onOpen(game),e.id);
    if(e.kind==='dummy')assert.ok(game.enemies.every(m=>m.endless&&m.behavior==='dummy'));
    else if(e.kind)assert.ok(game.enemies.every(m=>m.once));
    dev('clear');
    assert.equal(game.enemies.length+game.loot.length,0,e.id);
  }
});

test('crowds spread over open ground the same way every time, up to the limit',()=>{
  const place=()=>{
    const {game,dev}=ground(9);
    for(const [shape,x,y] of [['point',40,30],['line',1500,370],['circle',800,350],['ranks',900,60]])
      dev('spawn',{entry:'fox',x,y,count:shape==='point'?150:100,shape});
    dev('spawn',{entry:'rogue',x:-500,y:9999,count:50,behavior:'hold',tough:3,health:.5});
    return game;
  };
  const a=place();
  assert.equal(a.enemies.length,500);assert.ok(onOpen(a));
  assert.deepEqual(a.enemies,place().enemies);
  const crowd=a.enemies.slice(0,150);
  assert.equal(new Set(crowd.map(m=>Math.round(m.x/6)+','+Math.round(m.y/6))).size,150);
  assert.ok(Math.max(...crowd.map(m=>Math.hypot(m.x-40,m.y-30)))<500);
  const last=a.enemies.at(-1);
  assert.deepEqual([last.max,last.hp,last.behavior],[510,255,'hold']);
  const {game,p,dev}=ground();
  dev('spawn',{entry:'fox',x:800,y:350,count:500});
  assert.equal(game.enemies.length,500);
  const crowded=game.enemies;
  assert.equal(new Set(crowded.map(m=>Math.round(m.x/6)+','+Math.round(m.y/6))).size,500);
  assert.ok(Math.max(...crowded.map(m=>Math.hypot(m.x-800,m.y-350)))<500);
  game.events=[];dev('spawn',{entry:'fox',x:800,y:350});dev('spawn',{entry:'dummy',x:800,y:350});
  assert.equal(game.enemies.length,500);assert.equal(refused(game).length,2);
});

test('bad input is refused without a throw or a half spawn',()=>{
  const {game,p,dev}=ground();
  const fine={entry:'fox',x:600,y:200};
  const wrong=[{},{entry:'nobody'},{entry:'return-charm'},{x:NaN},{x:'600'},{y:undefined},{y:Infinity},{count:0},{count:-1},{count:501},
    {count:1e9},{count:1.5},{count:'5'},{count:null},{shape:'star'},{behavior:'run'},{tough:0},{tough:NaN},{tough:'2'},{health:0},{health:2},
    {tier:6},{plus:-1},{entry:'dummy-pack',count:26}];
  for(const more of wrong) {
    game.events=[];
    dev('spawn',Object.keys(more).length?{...fine,...more}:{});
    assert.equal(refused(game).length,1,JSON.stringify(more));
    assert.equal(game.enemies.length+game.loot.length,0);
  }
  const level=p.level,school=p.school;
  for(const [what,more] of [['setlevel',{n:0}],['setlevel',{n:121}],['setlevel',{n:'20'}],['setpoints',{n:-1}],['setpoints',{}],
    ['school',{i:11}],['school',{i:'1'}],['scene',{id:'troops'}],['scene',{id:'no'}],['scene',{id:'duel',seed:NaN}],
    ['restore',{}],['restore',{data:'x'}],['toString',{}],['nothing',{}],[undefined,{}]]) {
    game.events=[];dev(what,more);
    assert.equal(refused(game).length,1,what+JSON.stringify(more));
  }
  assert.deepEqual([p.level,p.school,game.enemies.length],[level,school,0]);
});

test('nothing happens without cheats',()=>{
  const {game,p,dev}=ground();
  dev('spawn',{entry:'fox',x:600,y:200});
  game.cheats=false;game.events=[];
  const was=JSON.stringify([game.enemies,game.loot,p,game.frozen]);
  for(const what of ['spawn','freeze','kill','clear','restart','immortal','endless','return','refill','setlevel','setpoints','school','master','scene','restore']) {
    const a={type:'dev',what,entry:'fox',x:600,y:200,n:5,i:2,id:'duel',data:training.snapshot(game)};
    game.command(p,a);
    assert.equal(training.command(game,p,a),false,what);
  }
  assert.equal(JSON.stringify([game.enemies,game.loot,p,game.frozen]),was);
  assert.deepEqual(game.events,[]);
});

test('field commands: freeze, kill without rewards, restart and hero switches',()=>{
  const {game,p,dev,advance}=ground();
  dev('spawn',{entry:'fox',x:600,y:200,count:50});dev('spawn',{entry:'dummy',x:700,y:200});dev('spawn',{entry:'coins',x:900,y:500});
  dev('freeze');assert.ok(game.frozen);
  const got=[p.coins,p.kills,p.potions,p.bag.length];
  game.events=[];dev('kill');
  assert.deepEqual(game.enemies.map(m=>m.kind),['dummy']);assert.equal(game.loot.length,1);
  assert.deepEqual([p.coins,p.kills,p.potions,p.bag.length],got);assert.equal(game.events.length,0);
  dev('immortal');dev('endless');assert.ok(p.immortal&&p.endless);dev('immortal');assert.ok(!p.immortal);
  Object.assign(p,{x:900,y:600,hp:1,mp:0,potions:0});p.cd[1]=9;
  dev('refill');assert.deepEqual([p.hp,p.mp,p.cd[1],p.potions],[stats(p).hp,stats(p).mp,0,50]);
  dev('return');assert.deepEqual([p.x,p.y],[map.start.x,map.start.y]);
  p.x=900;p.hp=1;dev('restart');
  assert.deepEqual([p.x,p.hp,game.frozen,game.enemies.length,game.loot.length],[map.start.x,stats(p).hp,false,0,0]);
  dev('setpoints',{n:7});assert.equal(p.points,7);
});

test('the same scene, seed and commands give the same state',()=>{
  for(const id of ['skills','duel']) {
    const run=(warm)=>{
      const {game,p,dev,advance}=ground(warm);
      dev('scene',{id,seed:42});
      assert.ok(game.enemies.length&&onOpen(game));
      game.command(p,{type:'auto'});advance(600);
      return state(game,p);
    };
    assert.equal(run(1),run(2),id);
  }
  const {game,dev}=ground();
  dev('scene',{id:'skills'});
  assert.equal(game.enemies.length,14);
  dev('scene',{id:'duel'});
  assert.deepEqual(game.enemies.map(m=>m.kind),['boss']);
  assert.deepEqual(training.scenes.filter(s=>s.ready).map(s=>s.id),['skills','duel','march','crowd','pileup','gate','boss-1']);
  assert.equal(training.scenes.length,19);
});

test('the training hero is taken whole and every discipline casts its four keys',()=>{
  const data=training.hero(),game=new Game(1,map),p=game.add('solo',data);
  for(const k of Object.keys(data))assert.deepEqual(p[k],data[k],k);
  assert.ok([p.heaven,p.palms,p.swords,...Object.values(p.arts)].every(list=>list.every(r=>r>0)));
  assert.deepEqual(Object.keys(save(p)).filter(k=>!(k in newHero())&&!['elixirs','heaven','palms','swords','arts','binds'].includes(k)),[]);
  for(let school=0;school<schools.length;school++) {
    const {game,p,dev,advance}=ground();
    dev('school',{i:school});dev('spawn',{entry:'dummy',x:p.x+30,y:p.y});dev('endless');
    const keys=bindsOf(p).filter(i=>i!==null);
    // Thiếu Lâm and Thúy Yên have only three skills that can sit on a key.
    assert.equal(keys.length,school===6||school===10?3:4,'keys of '+school);
    for(const i of keys) {
      assert.ok(castable(school,i)&&(i<4&&school!==1||rankOf(p,i)>0),school+' '+i);
      p.cd[i]=0;game.events=[];
      game.command(p,{type:'skill',i:bindsOf(p).indexOf(i)});
      assert.ok(p.cd[i]>0,school+' casts '+i);
      for(let n=0;n<60;n++)game.step();
    }
  }
});

test('any level and discipline stays legal',()=>{
  const {game,p,dev,advance}=ground();
  for(const level of [1,20,49,90,111,120])for(let school=0;school<schools.length;school++) {
    dev('school',{i:school});dev('setlevel',{n:level});
    for(const step of ['cut','master']) {
      if(step==='master')dev('master');
      const kept=new Game(1,map).add('again',save(p));
      for(const k of ['level','school','heaven','palms','swords','arts','ranks'])assert.deepEqual(kept[k],p[k],`${k} ${level} ${school} ${step}`);
      assert.deepEqual(bindsOf(kept),bindsOf(p),`${level} ${school}`);
      for(const [list,ranks] of [[heaven,p.heaven],[palms,p.palms],[swords,p.swords],...Object.values(sects).map(s=>[s.skills,p.arts[s.key]])])
        ranks.forEach((r,k)=>assert.ok(!r||list[k].level<=level));
      assert.equal(p.hp,stats(p).hp);
    }
    dev('spawn',{entry:'dummy',x:p.x+30,y:p.y});
    for(let slot=0;slot<4;slot++){game.command(p,{type:'skill',i:slot});advance(20)}
    dev('clear');
  }
  dev('school',{i:1});dev('setlevel',{n:1});assert.deepEqual(bindsOf(p),[0,null,null,null]);
  dev('setlevel',{n:120});dev('master');assert.deepEqual(bindsOf(p),[6,8,10,4]);
});

test('a saved scene comes back, and damaged data changes nothing',()=>{
  const {game,p,dev,advance}=ground();
  dev('scene',{id:'duel'});
  dev('spawn',{entry:'fox',x:900,y:500,count:3,behavior:'hold',tough:2,health:.5});
  dev('spawn',{entry:'dummy',x:700,y:200});dev('spawn',{entry:'weapon',x:1000,y:500,tier:4,plus:2});dev('spawn',{entry:'coins',x:1000,y:600});
  dev('freeze');
  const saved=training.snapshot(game),text=JSON.stringify(saved);
  dev('clear');dev('freeze');
  dev('restore',{data:JSON.parse(text)});
  assert.equal(JSON.stringify(training.snapshot(game)),text);
  assert.ok(game.frozen);
  const m=saved.enemies[0];
  const broken=[null,[],{...saved,v:2},{...saved,enemies:'x'},{...saved,loot:[{x:1,y:1}]},{...saved,frozen:1},
    ...[{kind:'toString'},{x:NaN},{x:-50},{hp:0},{hp:1e9},{max:'9'},{behavior:'run'},{home:null}].map(more=>({...saved,enemies:[...saved.enemies,{...m,...more}]})),
    {...saved,enemies:Array(1501).fill(m)},{...saved,loot:[{x:5,y:5,give:'gold',n:1}]},{...saved,loot:[{x:5,y:5,give:'coins',n:-1}]}];
  for(const data of broken) {
    game.events=[];dev('restore',{data});
    assert.equal(refused(game).length,1);
    assert.equal(JSON.stringify(training.snapshot(game)),text);
  }
});

test('the ground is walkable from the start to the entry, the yard and the pads',()=>{
  for(const to of [{x:1580,y:220},{x:800,y:600},{x:1590,y:690},{x:104,y:270},{x:100,y:106},{x:10,y:10}]) {
    let at=map.start;
    assert.ok(map.open(to.x,to.y));
    const way=map.path(at,to);
    for(const next of way){assert.ok(map.visible(at,next));at=next}
    assert.ok(Math.hypot(at.x-to.x,at.y-to.y)<9,JSON.stringify(to));
  }
  assert.ok(!map.peaceful(100,270)&&map.heals(100,270)&&!map.heals(800,220));
  assert.ok(map.free&&!map.quests&&!map.npcs.length&&!map.spawns.length);
  // Only the small Hall and the upper verge have things in the way.
  const solid=(x,y)=>Math.abs(x-104)<52&&y>207&&y<237;
  for(let y=60;y<=700;y+=4)for(let x=0;x<=1600;x+=4)assert.equal(map.open(x,y),!solid(x,y),x+','+y);
  for(const p of map.props)assert.ok(!(p.x>=0&&p.x<=1600&&p.y>=0&&p.y<=700)||p.w&&(p.y<60||p.type==='hall'),p.type+p.x);
});

test('loading the training files leaves the ferry alone',()=>{
  assert.equal(JSON.stringify([VK.props,VK.spawns,VK.npcs,VK.bounds,new Game(3).enemies]),before);
});

test('the ground paints with a margin for the camera',()=>{
  const real=VK.surface;let boxes=0,size;
  VK.surface=(w,h)=>{
    size=[w,h];
    return {canvas:{width:w,height:h},createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){},translate(){},
      fillRect(){boxes++},createRadialGradient:()=>({addColorStop(){}}),set fillStyle(c){assert.equal(typeof c==='string'?/NaN|undefined/.test(c):false,false)}};
  };
  try {
    map.ground();
    assert.ok(map.left<=-480&&map.top<=-480&&size[0]+map.left>=2080&&size[1]+map.top>=1180);
    assert.ok(boxes>1000);
  } finally {VK.surface=real}
});

test('a scene played again after a fight starts with the same supplies',()=>{
  const play=(game,p)=>{
    game.command(p,{type:'dev',what:'scene',id:'duel',seed:7});
    game.command(p,{type:'auto'});
    for(let n=0;n<600;n++)game.step();
    return [p.coins,p.potions,p.elixirs,p.bag,p.xp,p.hp,p.x,p.y].map(v=>JSON.stringify(v)).join();
  };
  const game=new VK.Game(1,VK.maps.training),p=game.add('solo',VK.training.hero());game.cheats=true;
  const first=play(game,p);
  p.potions=0;p.coins=1;
  assert.equal(play(game,p),first);
});
