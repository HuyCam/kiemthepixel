'use strict';
// The pictures of the defense and of the two new raiders. There is no browser here: every canvas
// call is accepted and counted, as in view.test.js. A picture is told by the size of its canvas.
const test=require('node:test');
const assert=require('node:assert/strict');

const drawn=[];
function canvas(width=0,height=0) {
  const c={width,height};
  const g=new Proxy({canvas:c},{
    set:(o,k,v)=>{o[k]=v;return true},
    get:(o,key)=>key in o?o[key]
      :key==='createImageData'||key==='getImageData'?(...a)=>({data:new Uint8ClampedArray(4*a.at(-2)*a.at(-1))})
      :/^create.*Gradient$/.test(key)?()=>({addColorStop(){}})
      :(...a)=>{
        for(const n of a)if(typeof n==='number')assert.ok(Number.isFinite(n),key);
        drawn.push({c,key,a,fill:o.fillStyle});
      }
  });
  c.getContext=()=>g;
  return c;
}
globalThis.document={createElement:()=>canvas()};
for(const file of ['world','game','paint','terrain','scenery','atlas','aura','flame','king','dragon','sword',
  'sects/registry','sects/monk','sects/duke','sects/lotus','sects/venom','sects/frost','icons','view',
  'siege/units','siege/defense','siege/supplies','siege/draw','siege/draw-defense','siege/draw-supplies'])
  require('../../offline/src/'+file+'.js');
const {VK}=globalThis,art=VK.defenseArt;
const ready=VK.loadArt(async()=>({width:4096,height:4096}));

// Three roads of 4800 x 1500 with three posts each. The defense is filled by hand.
function field() {
  const roads=[250,750,1250].map((y,i)=>({id:'r'+i,name:['Đường','Road'],y,entry:{x:4650,y},posts:[1000,1700,2400],
    track:k=>[[4650,y+(k-3.5)*40],[610,y+(k-3.5)*40],[485,750]]}));
  return VK.makeMap({id:'field',bounds:{left:0,right:4800,top:0,bottom:1500},start:{x:540,y:830},
    props:[],spawns:[],npcs:[],zone:()=>'hall',zones:{hall:['Đại Đường','Clan Hall']},peaceful:()=>false,heals:()=>false,
    quests:false,wide:true,left:-480,top:-480,atlas:()=>canvas(1200,375),
    pieces:{w:480,h:410,cols:12,rows:6,paint:()=>canvas(480,410)},
    siege:{hall:{x:355,y:750,rx:116,ry:29,hp:5000},roads,waves:10}});
}
async function make(open=[0,1,2]) {
  await ready;
  const map=field(),game=new VK.Game(3,map),p=game.add('p');
  const world=canvas(),labels=canvas(),mini=canvas(300,94);
  const view=new VK.View(world,labels,mini,map);
  const siege={game,phase:'ready',hall:{...map.siege.hall,max:5000,endless:false,hit:0},
    roads:map.siege.roads.map((r,i)=>({...r,open:open.includes(i),alive:0,near:0}))};
  siege.defense=new VK.Defense(siege);
  view.siege=siege;view.resize(1200,800);view.look(1000,750);
  let t=1;
  // One frame; what it drew on the world and wrote over it.
  const frame=(lang=0)=>{
    const from=drawn.length;
    view.draw(t+=.05,p,game.enemies,lang);
    const now=drawn.slice(from);
    return {all:now,pictures:now.filter(o=>o.c===world&&o.key==='drawImage'),
      words:now.filter(o=>o.c===labels&&o.key==='fillText').map(o=>o.a[0]),
      strokes:now.filter(o=>o.c===world&&o.key==='lineTo')};
  };
  return {game,p,view,world,mini,defense:siege.defense,frame};
}
const sized=(f,w,h)=>f.pictures.filter(o=>o.a[0].width===w&&o.a[0].height===h);
const SIZE={marker:[24,32],post:[28,76],wall:[48,56],house:[40,112],tower:[76,130],fallen:[42,16],askew:[42,30],
  infantry:[768,160],archer:[1536,160],general:[1720,166]};
const of=(f,name)=>sized(f,...SIZE[name]);
const raider=(game,kind,x,y,extra)=>Object.assign(game.spawn(kind,{x,y},{behavior:'march',once:true,road:1,track:0}),extra);

test('a post is marked only on an open road and only while nothing stands there',async()=>{
  const {view,defense,frame}=await make([1]);
  assert.equal(of(frame(),'marker').length,1);
  view.look(1000,400);
  assert.ok(of(frame(),'marker').every(o=>o.a[2]+28===750),'a closed road has none');
  view.look(1000,750);
  defense.place('squad-infantry',1,0);
  assert.equal(of(frame(),'marker').length,0);
});

test('a gate crosses the road in pieces, sorted among whoever stands at it',async()=>{
  const {defense,frame}=await make();
  defense.place('wood-gate',1,0);
  defense.place('squad-infantry',1,0);
  const man=defense.allies[0];
  Object.assign(man,{x:980,y:750});
  defense.allies.length=1;
  const f=frame(),walls=of(f,'wall');
  assert.ok(walls.length>=18,'a long wall');
  assert.equal(of(f,'post').length,2);
  assert.equal(of(f,'house').length,1);
  // Pieces reach from one edge of the road to the other, 320 wide.
  const ys=[...walls,...of(f,'post')].map(o=>o.a[2]);
  assert.ok(Math.max(...ys)-Math.min(...ys)>=300);
  const at=f.pictures.indexOf(of(f,'infantry')[0]),behind=walls.filter(o=>f.pictures.indexOf(o)<at),
    before=walls.filter(o=>f.pictures.indexOf(o)>at);
  assert.ok(behind.length&&before.length);
  assert.ok(Math.max(...behind.map(o=>o.a[2]))<=Math.min(...before.map(o=>o.a[2])));
});

test('a gate shows its state: whole, damaged, nearly broken and a ruin',async()=>{
  const {defense,frame}=await make();
  const gate=defense.place('wood-gate',1,0),looks=[];
  for(const hp of [gate.max,gate.max*.5,gate.max*.2,0]) {
    gate.hp=hp;
    const f=frame();
    looks.push({kinds:new Set([...of(f,'wall'),...of(f,'fallen'),...of(f,'askew'),...of(f,'house')].map(o=>o.a[0])),
      house:of(f,'house')[0]?.a[0],word:f.words.find(w=>w.startsWith('Cổng')),marks:of(f,'marker').length,
      lying:of(f,'fallen').length+of(f,'askew').length});
  }
  const [whole,hurt,low,ruin]=looks;
  assert.equal(whole.word,undefined,'no bar while whole');
  assert.equal(hurt.word,'Cổng 50%');assert.equal(low.word,'Cổng 20%');assert.equal(ruin.word,undefined);
  assert.ok(hurt.kinds.size>whole.kinds.size&&low.kinds.size>whole.kinds.size);
  assert.notEqual(low.house,whole.house,'the roof is torn');
  assert.equal(ruin.house,undefined);assert.ok(ruin.lying>0);assert.equal(whole.lying,0);
  // A ruin is still a thing at that post: no empty-post marker over it.
  assert.equal(ruin.marks,whole.marks);
});

test('the gatehouse turns faint over the hero',async()=>{
  const {p,defense,frame,world}=await make();
  defense.place('wood-gate',1,0);
  const alpha=()=>{
    const g=world.getContext(),seen=[],plain=g.drawImage;
    g.drawImage=(...a)=>{if(a[0].height===112)seen.push(g.globalAlpha??1);plain(...a)};
    frame();delete g.drawImage;
    return seen[0];
  };
  Object.assign(p,{x:600,y:750});assert.equal(alpha(),1);
  Object.assign(p,{x:1000,y:740});assert.ok(alpha()<1);
});

test('soldiers face either way, walk and strike, and show health only when hurt',async()=>{
  const {defense,frame}=await make();
  defense.place('squad-infantry',1,0);defense.place('squad-archers',1,0);
  assert.equal(of(frame(),'infantry').length,10);assert.equal(of(frame(),'archer').length,10);
  defense.allies.length=1;
  const man=defense.allies[0];
  // Source column and row in the sheet, and where on the field it lands.
  const look=()=>{const [,sx,sy,,,x]=of(frame(),'infantry')[0].a;return {column:sx/96,row:sy/80,x}};
  const still=look();
  assert.deepEqual([still.column,still.row],[1,0]);
  man.face=-1;assert.equal(look().row,1);
  man.face=1;man.moving=true;
  assert.ok(new Set(Array.from({length:12},()=>look().column)).size>4,'the legs move');
  Object.assign(man,{moving:false,attack:.18});
  assert.ok(look().x>still.x+3,'a lunge toward the foe');
  man.attack=0;
  const bars=()=>frame().all.filter(o=>o.key==='fillRect'&&o.fill==='#55e8c2'&&o.a[2]<=18&&o.a[3]===2).length;
  const none=bars();
  man.hp-=60;assert.equal(bars(),none+1);
});

test('the general has his name, and lies faded with the seconds left when he has fallen',async()=>{
  const {defense,frame}=await make();
  defense.place('trieu-phong',1,0);
  let f=frame();
  assert.ok(f.words.includes('Triệu Phong'));assert.equal(of(f,'general').length,1);
  assert.ok(frame(1).words.includes('Trieu Phong'));
  Object.assign(defense.allies[0],{hp:0,down:12.4});
  f=frame();
  assert.ok(f.words.includes('13'));assert.ok(!f.words.includes('Triệu Phong'));assert.equal(of(f,'general').length,1);
});

test('a tower stands with its archer and shows health only when hurt',async()=>{
  const {defense,frame}=await make();
  const tower=defense.place('arrow-tower',1,0);
  let f=frame();
  assert.equal(of(f,'tower').length,2,'behind and before the archer');
  assert.equal(of(f,'archer').length,1);
  const [behind,before]=of(f,'tower').map(o=>f.pictures.indexOf(o)),archer=f.pictures.indexOf(of(f,'archer')[0]);
  assert.ok(behind<archer&&archer<before);
  const idle=of(f,'archer')[0].a[1];
  defense.shots=[{id:1,unit:'tower',x:tower.x,y:tower.y,tx:1200,ty:750,t:.05,life:.5}];
  assert.notEqual(of(frame(),'archer')[0].a[1],idle,'the string is let go');
});

test('a tower at the lower edge turns faint while a soldier stands behind it',async()=>{
  const {defense,frame,world}=await make(),g=world.getContext();
  defense.place('arrow-tower',1,0);
  const low=defense.place('arrow-tower',1,0),seen=[],plain=g.drawImage;
  g.drawImage=(...a)=>{if(a[0].height===130)seen.push(g.globalAlpha??1);plain(...a)};
  g.globalAlpha=1;frame();assert.ok(seen.length===4&&seen.every(a=>a===1),'alone, both are solid');
  defense.place('squad-infantry',1,0);
  defense.allies.length=1;Object.assign(defense.allies[0],{x:low.x,y:low.y-40});
  seen.length=0;frame();
  assert.deepEqual([...seen].sort(),[.4,.4,1,1]);
  assert.equal(g.globalAlpha,1);
});

test('arrows fly over everyone, on the screen only, in one path',async()=>{
  const {defense,frame}=await make();
  assert.equal(frame().strokes.length,0);
  defense.shots=Array.from({length:40},(_,i)=>({id:i,unit:'archer',x:900,y:700+i,tx:1050,ty:700+i,t:.1,life:.4}));
  defense.shots.push({id:99,unit:'archer',x:4000,y:700,tx:4100,ty:700,t:.1,life:.4});
  const f=frame();
  assert.equal(f.strokes.length,80,'each once dark and once light');
  assert.equal(f.all.filter(o=>o.key==='stroke').length-frame(0).all.filter(o=>o.key==='stroke').length,0);
});

test('nothing out of sight is drawn',async()=>{
  const {view,defense,frame,game}=await make();
  for(const item of ['wood-gate','arrow-tower','squad-infantry','squad-archers','trieu-phong'])defense.place(item,1,0);
  const m=raider(game,'bandit',1050,750);
  view.look(4000,750);
  const f=frame();
  for(const name of ['post','wall','house','tower','infantry','archer','general'])assert.equal(of(f,name).length,0,name);
  assert.ok(!view.pos.has('m'+m.id),'and no smoothed place is kept for a foe not yet seen');
  assert.equal(view.hits.length,0);
});

test('events: kills add up, falls are bounded, and every effect draws at any age and ends',async()=>{
  const {view,defense,frame}=await make();
  for(let i=0;i<20;i++)view.event({type:'silver',n:5,x:1000+i,y:750});
  assert.equal(view.effects.length,1);assert.equal(view.effects[0].n,100);
  for(let i=0;i<200;i++) {
    view.event({type:'allyfall',x:900+i,y:750,unit:i%2?'archer':'infantry'});
    view.event({type:'gate',id:1,road:1,post:0,x:1000,y:700,amount:12,hp:100});
  }
  assert.equal(view.effects.filter(e=>e.look==='body').length,24);
  assert.equal(view.effects.filter(e=>e.look==='chips').length,14);
  for(const e of [{type:'built',item:'wood-gate',road:1,post:0,x:1000,y:750},{type:'repaired',road:1,post:0,x:1000,y:750},
    {type:'gatefall',road:1,post:0},{type:'towerfall',road:1,post:0,x:960,y:615},{type:'sweep',x:980,y:750,radius:80},
    {type:'general-up',x:980,y:750},{type:'general-down',x:980,y:750,unit:'trieu-phong'}])view.event(e);
  assert.ok(view.effects.some(e=>e.look==='fall'&&e.x===1000&&e.y===750),'a fall without a place takes its post');
  for(const type of ['squadfall','gatelow','wave'])assert.equal(art.event(view,{type,road:1,post:0}),false);
  const effects=[...view.effects],g=view.g;
  for(const age of [0,.1,.5,.99])for(const e of effects) {
    art.ground(view,g,e.start+e.duration*age,e);art.draw(view,g,e.start+e.duration*age,e);
  }
  // Effects run on the page's clock, not on the test's.
  const from=drawn.length;
  view.draw(performance.now()/1000,view.siege.game.players[0],[],0);
  assert.ok(drawn.slice(from).some(o=>o.key==='fillText'&&o.a[0]==='+100'));
  view.draw(performance.now()/1000+10,view.siege.game.players[0],[],0);
  assert.equal(view.effects.length,0);
  assert.equal(defense.silver,1500,'pictures change nothing');
});

test('the maps show gates by their state, soldiers as dots and the general larger',async()=>{
  const {view,defense,p}=await make();
  const gate=defense.place('wood-gate',1,0);
  defense.place('squad-infantry',1,0);defense.place('trieu-phong',1,0);defense.place('arrow-tower',0,0);
  const fills=()=>{
    const c=canvas(768,240),from=drawn.length;
    view.map(c.getContext('2d'),p,[],true);
    return drawn.slice(from).filter(o=>o.c===c&&o.key==='fillRect');
  };
  let f=fills();
  const tick=f.find(o=>o.fill==='#3fc9b4'&&o.a[3]>20);
  assert.ok(tick,'a tick across the road');
  assert.ok(Math.abs(tick.a[0]+tick.a[2]/2-1000*768/4800)<=2);
  const dots=f.filter(o=>o.fill==='#5ff0d4'),dot=dots[0];
  assert.equal(dots.length,11);
  assert.ok(f.some(o=>o.fill==='#c8fff2'&&o.a[2]>dot.a[2]),'the general');
  gate.hp=gate.max*.2;assert.ok(fills().some(o=>o.fill==='#e2412f'&&o.a[3]>20));
  gate.hp=0;assert.ok(fills().some(o=>o.fill==='#3a3f48'&&o.a[3]>20));
});

test('the targets overlay joins soldiers and raiders',async()=>{
  const {view,defense,frame,game}=await make();
  defense.place('squad-infantry',1,0);
  const m=raider(game,'bandit',1100,750),man=defense.allies[0];
  man.foe=m.id;m.prey=man.id;
  const plain=frame().strokes.length;
  view.debug.targets=true;
  assert.equal(frame().strokes.length,plain+2);
});

test('runner and gate breaker have their own pictures; the breaker is taller and swings its hammer',async()=>{
  const {view,frame,game}=await make();
  const picture=m=>{
    game.enemies.length=0;game.enemies.push(m);
    const f=frame(),size=VK.art.pose[m.kind][0];
    // The crowd sprite: the one picture that is neither ground nor shadow.
    return f.pictures.find(o=>o.a.length===5&&o.a[4]>size-4).a;
  };
  const bandit=raider(game,'bandit',1000,750),runner=raider(game,'runner',1000,750),breaker=raider(game,'breaker',1000,750);
  const [a,b,c]=[bandit,runner,breaker].map(picture);
  assert.equal(new Set([a[0],b[0],c[0]]).size,3);
  assert.ok(c[4]>a[4]*1.3,'taller by its height and the hammer over it');
  assert.ok(view.hits[0].h>VK.art.pose.bandit[0]+16,'and clicked higher');
  Object.assign(breaker,{sieging:true,cd:1.35});
  assert.notEqual(picture(breaker)[0],c[0],'the hammer comes down');
  breaker.cd=.5;
  assert.equal(picture(breaker)[0],c[0]);
});

test('without the defense art, or without a defense, the same field still draws',async()=>{
  const {view,defense,frame,game,p}=await make();
  for(const item of ['wood-gate','squad-archers'])defense.place(item,1,0);
  raider(game,'breaker',1050,750,{prey:defense.allies[0].id});
  view.debug.targets=true;
  delete VK.defenseArt;
  try {
    view.event({type:'built',x:1,y:1});view.event({type:'silver',n:5,x:1,y:1});
    assert.equal(of(frame(),'wall').length,0);
    view.map(canvas(300,94).getContext('2d'),p,game.enemies,true);
  } finally {VK.defenseArt=art}
  view.siege.defense=null;
  assert.equal(of(frame(),'wall').length,0);
  view.map(canvas(300,94).getContext('2d'),p,game.enemies,true);
});

test('every supply has its picture, on the ground and as it goes off',async()=>{
  const {view,p,defense,frame}=await make();
  const before=frame().all.length;
  defense.fields.push({kind:'mine',x:1000,y:750,road:1},{kind:'powder',x:1100,y:750,radius:55,time:5},{kind:'relief',x:900,y:750,squad:1});
  p.haste=5;
  for(const item of Object.keys(VK.supplies))assert.ok(art.event(view,{type:'supply',item,x:1000,y:750}),item);
  for(const type of ['mine-burst','relief-left'])assert.ok(art.event(view,{type,x:1000,y:750}),type);
  for(let i=0;i<30;i++)assert.ok(frame().all.length>=before);
});

test('the three later raiders draw with and without sheets, with their arrows, beat and marks',async()=>{
  const {view,defense,frame,game}=await make();
  const [a,b,c]=['shield-guard','archer-raider','drummer'].map((kind,i)=>raider(game,kind,1000+i*40,750));
  const plain=frame().pictures.length;
  Object.assign(b,{nock:.2});Object.assign(c,{beat:VK.monsters.drummer.drum.every-.1});a.drum=1;
  view.siege.bolts=[{x:1050,y:750,fx:1080,fy:750,tx:900,ty:750}];
  assert.equal(frame().pictures.length,plain);
  assert.equal(view.hits.length,3);
});
