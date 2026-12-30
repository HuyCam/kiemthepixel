'use strict';
// The camera, the ground in pieces, the maps and the stand-in art of the three roads. There is no
// browser here: every canvas call is accepted and counted, as in view.test.js.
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
  'sects/registry','sects/monk','sects/duke','sects/lotus','sects/venom','sects/frost','icons','view','siege/draw'])
  require('../../offline/src/'+file+'.js');
const {VK}=globalThis,art=VK.siegeArt;
const ready=VK.loadArt(async()=>({width:4096,height:4096}));

// A field of its own, so these tests do not depend on how the real map looks: 4800 x 1500, three roads.
let painted=[];
function field(more) {
  painted=[];
  const roads=[250,750,1250].map((y,i)=>({id:'r'+i,name:['Đường','Road'],y,entry:{x:4650,y},
    track:k=>[[4650,y+(k-3.5)*40],[610,y+(k-3.5)*40],[485,750]]}));
  return VK.makeMap({id:'field',bounds:{left:0,right:4800,top:0,bottom:1500},start:{x:540,y:830},
    props:[{type:'hall',x:355,y:775,w:112,h:50,scale:1.8,variant:0,seed:4}],spawns:[],npcs:[],
    zone:()=>'hall',zones:{hall:['Đại Đường','Clan Hall']},peaceful:()=>false,heals:()=>false,quests:false,wide:true,
    left:-480,top:-480,atlas:()=>canvas(1200,375),
    pieces:{w:480,h:410,cols:12,rows:6,paint(c,r){painted.push(c+','+r);return Object.assign(canvas(480,410),{piece:c+','+r})}},
    siege:{hall:{x:355,y:750,rx:116,ry:29,hp:5000},roads,waves:10},...more});
}
const siegeOf=(map,open=[0,1,2])=>({hall:{...map.siege.hall,max:5000,endless:false,hit:0},
  roads:map.siege.roads.map((r,i)=>({...r,open:open.includes(i),alive:0,near:0}))});
async function make(map=field(),open) {
  await ready;
  const game=new VK.Game(3,map),p=game.add('p');
  const world=canvas(),labels=canvas(),mini=canvas(300,94);
  const view=new VK.View(world,labels,mini,map);
  if(map.siege)view.siege=siegeOf(map,open);
  view.resize(1200,800);
  return {game,p,view,world,labels,mini};
}
const since=(from,c,key)=>drawn.slice(from).filter(o=>o.c===c&&o.key===key);
const texts=(labels,from)=>since(from,labels,'fillText').map(o=>o.a[0]);
const middle=view=>view.world(view.w/2,view.h/2);
const close=(a,b,by=2)=>assert.ok(Math.abs(a-b)<=by,a+' is not '+b);
const bandit=(game,x,y,extra)=>game.spawn('bandit',{x,y},{behavior:'march',once:true,road:1,track:0,...extra});

test('the ground is painted piece by piece, one ahead per frame, and the cache stays bounded',async()=>{
  const {game,p,view,world}=await make();
  let from=drawn.length;
  view.draw(1,p,game.enemies,0);
  const seen=new Set(painted);
  assert.ok(seen.size>=4&&seen.size<=9,'only what the screen shows');
  // Every piece on the screen is drawn at its own place, so there is no gap.
  for(const o of since(from,world,'drawImage').filter(o=>o.a[0].piece)) {
    const [c,r]=o.a[0].piece.split(',').map(Number);
    assert.deepEqual(o.a.slice(1),[-480+c*480,-480+r*410]);
  }
  for(let i=1;i<40;i++) {
    const n=painted.length;
    view.draw(1+i/60,p,game.enemies,0);
    assert.ok(painted.length-n<=1);
  }
  assert.equal(new Set(painted).size,painted.length,'nothing painted twice');
  const rest=painted.length;
  view.draw(2,p,game.enemies,0);
  assert.equal(painted.length,rest,'nothing left to prepare');
  // Along the whole road and back.
  view.look(400,750);
  for(let i=0;i<900;i++){view.pan(i<450?20:-20,0);view.draw(3+i/60,p,game.enemies,0);assert.ok(view.ground.kept.size<=view.ground.limit+1)}
  assert.ok(view.ground.limit<=40);
});

test('while walking no piece has to be painted at the moment it is needed',async()=>{
  const {game,p,view,world}=await make();
  for(let i=0;i<30;i++)view.draw(i/60,p,game.enemies,0);
  for(let i=0;i<600;i++) {
    p.x+=4;
    const n=painted.length,from=drawn.length;
    view.draw(1+i/60,p,game.enemies,0);
    const now=painted.slice(n);
    for(const o of since(from,world,'drawImage'))if(o.a[0].piece)assert.ok(!now.includes(o.a[0].piece));
  }
});

test('the camera pans, looks, stays in bounds and comes back',async()=>{
  const {game,p,view}=await make();
  view.draw(1,p,game.enemies,0);
  const home={...view.camera};
  view.pan(100,-50);
  view.draw(1.1,p,game.enemies,0);
  close(view.camera.x-home.x,100/view.scale);close(view.camera.y-home.y,-50/view.scale);
  view.look(2400,1250);view.draw(1.2,p,game.enemies,0);
  close(middle(view).x,2400);close(middle(view).y,1250);
  view.look(99999,-99999);
  assert.deepEqual(view.free,{x:4800,y:0});
  view.pan(1e6,1e6);
  assert.deepEqual(view.free,{x:4800,y:1500});
  view.pan(-100,0);view.draw(1.3,p,game.enemies,0);
  close(middle(view).x,4800-100/view.scale);
  view.follow();view.draw(1.4,p,game.enemies,0);
  assert.equal(view.free,null);
  assert.deepEqual(view.camera,home);
});

test('picking, placing and names fit the picture while the camera is away',async()=>{
  const {game,p,view,labels}=await make();
  const m=bandit(game,3000,700);p.focus=m.id;
  view.look(3000,750);
  const from=drawn.length;
  view.draw(1,p,game.enemies,0);
  const x=(m.x-view.camera.x)*view.scale,y=(m.y-10-view.camera.y)*view.scale;
  assert.equal(view.pick(x,y)?.id,m.id);
  close(view.world(x,y).x,m.x,.01);
  const name=since(from,labels,'fillText').find(o=>o.a[0]===VK.monsters.bandit.name[0]);
  close(name.a[1],x);
});

test('maps without roads keep the camera on the hero',async()=>{
  await ready;
  const game=new VK.Game(3),p=game.add('p');
  const view=new VK.View(canvas(),canvas(),canvas(164,164));
  view.resize(1200,800);view.draw(1,p,game.enemies,0);
  const home={...view.camera};
  view.pan(300,300);view.look(5,5);
  assert.equal(view.free,null);
  view.draw(1.1,p,game.enemies,0);
  assert.deepEqual(view.camera,home);
});

test('one of a crowd has no name, and a bar only when hurt; the chosen one shows both',async()=>{
  const {game,p,view,labels,world}=await make(),name=VK.monsters.bandit.name[0];
  const m=bandit(game,p.x+90,p.y);
  // The dark back of a health bar: four units high in this colour.
  const run=t=>{const from=drawn.length;view.draw(t,p,game.enemies,0);
    return [texts(labels,from).includes(name),since(from,world,'fillRect').filter(o=>o.fill==='#1b1627'&&o.a[3]===4&&(o.a[2]===22||o.a[2]===32)).length-1]};
  assert.deepEqual(run(1),[false,0]);
  m.hp-=30;
  assert.deepEqual(run(1.1),[false,1]);
  m.hp+=30;p.focus=m.id;
  assert.deepEqual(run(1.2),[true,1]);
});

test('blows on the Hall of the same moment make one number per road and few chips',async()=>{
  const {game,p,view,labels}=await make();
  for(let i=0;i<60;i++)view.event({type:'hall',x:240,y:740+i%20,amount:12,hp:4000,road:i%2});
  assert.equal(view.effects.filter(e=>e.look==='sum').length,2);
  assert.ok(view.effects.length<=14);
  const from=drawn.length;
  view.draw(performance.now()/1000,p,game.enemies,0);
  assert.equal(texts(labels,from).filter(s=>s==='−360').length,2);
  view.event({type:'risen',id:p.id,x:p.x,y:p.y});
  view.event({type:'cleared',n:1});view.event({type:'wave',n:1});view.event({type:'unheard-of'});
  view.draw(performance.now()/1000+.1,p,game.enemies,1);
});

test('the Hall shows its health in every state, also fallen and unbreakable',async()=>{
  const {game,p,view,labels}=await make(),{hall}=view.siege;
  const say=()=>{const from=drawn.length;view.draw(1,p,game.enemies,0);return texts(labels,from).find(s=>s.startsWith('Đại Đường'))};
  view.look(355,700);
  assert.equal(say(),'Đại Đường');
  Object.assign(hall,{hp:1200,hit:.1});assert.equal(say(),'Đại Đường  1200 / 5000');
  hall.hp=0;assert.equal(say(),'Đại Đường  0 / 5000');
  Object.assign(hall,{hp:5000,endless:true});assert.equal(say(),'Đại Đường  ∞');
});

test('a fallen hero lies under the seconds left; the risen one is drawn as usual',async()=>{
  const {game,p,view,labels}=await make();
  Object.assign(p,{hp:0,down:3.4});
  let from=drawn.length;
  view.draw(1,p,game.enemies,0);
  assert.ok(texts(labels,from).includes('4'));
  assert.ok(!texts(labels,from).includes(p.name));
  Object.assign(p,{hp:100,down:0,guard:2});
  from=drawn.length;view.draw(1.1,p,game.enemies,0);
  assert.ok(texts(labels,from).includes(p.name));
  assert.ok(!('fallFor' in p),'nothing is written on the hero');
});

test('open and closed entries differ, and only those on the screen are drawn',async()=>{
  const {game,p,view}=await make(field(),[1]);
  assert.equal(art.things(view,view.g,1,()=>false).length,0);
  const looks=view.siege.roads.map(r=>{
    const from=drawn.length;
    for(const o of art.things(view,view.g,1,(x,y)=>Math.abs(y-r.y)<100))o.draw();
    return drawn.slice(from).some(o=>o.fill==='#80593a');
  });
  view.look(4650,750);view.draw(1,p,game.enemies,0);
  assert.deepEqual(looks,[true,false,true],'crossed beams on closed roads only');
});

test('the strip and the overview show roads, raiders and the camera, whatever their size',async()=>{
  const {game,p,view}=await make(field(),[0,2]);
  bandit(game,2400,250);view.look(2400,750);view.draw(1,p,game.enemies,0);
  for(const [w,h] of [[300,94],[768,240],[400,400]]) {
    const c=canvas(w,h),from=drawn.length;
    view.map(c.getContext('2d'),p,game.enemies,true);
    assert.deepEqual(since(from,c,'drawImage')[0].a.slice(1),[0,0,w,h]);
    const fills=since(from,c,'fillRect'),dark=fills.filter(o=>o.fill==='#0a1018b8');
    assert.equal(dark.length,1);
    close(dark[0].a[1]+dark[0].a[3]/2,h/2,1.5);
    const dot=fills.find(o=>o.fill==='#ff5646');
    close(dot.a[0]+dot.a[2]/2,w/2);close(dot.a[1]+dot.a[3]/2,h/6);
    assert.ok(dot.a[2]>=2);
    const frame=since(from,c,'strokeRect')[0].a;
    close(frame[0]+frame[2]/2,w/2,3);
  }
});

test('the strip is refreshed a few times a second, sooner while the camera moves',async()=>{
  const {game,p,view,mini}=await make();
  const count=(from,step)=>{const start=drawn.length;for(let i=0;i<60;i++){step?.();view.draw(from+i/60,p,game.enemies,0)}
    return since(start,mini,'drawImage').length};
  const still=count(1),moving=count(3,()=>view.pan(5,0));
  assert.ok(still>=3&&still<=6,still);
  assert.ok(moving>still&&moving<=20,moving);
  mini.width=400;const from=drawn.length;view.draw(4.001,p,game.enemies,0);
  assert.equal(since(from,mini,'drawImage').length,1,'a new size is filled at once');
});

test('without the stand-in art or a siege the same map still draws',async()=>{
  const {game,p,view}=await make();
  bandit(game,p.x+60,p.y,{sieging:true,cd:1.3});
  view.draw(1,p,game.enemies,0);
  delete VK.siegeArt;
  try {
    view.event({type:'hall',x:1,y:1,amount:1,road:0});view.event({type:'risen',id:p.id,x:1,y:1});
    p.down=2;view.draw(1.1,p,game.enemies,0);
    view.map(canvas(300,94).getContext('2d'),p,game.enemies,true);
  } finally {VK.siegeArt=art}
  view.siege=null;view.draw(1.2,p,game.enemies,0);
});

test('three hundred raiders draw without trouble',async()=>{
  const {game,p,view}=await make();
  for(let i=0;i<300;i++)bandit(game,400+i,600+i%8*40,{hp:i%4?100:40,charge:i%9?0:.2});
  view.draw(1,p,game.enemies,0);
  assert.equal(view.hits.length,300);
});

test('one of a crowd takes the short way: one picture, no canvas state, a record used again',async()=>{
  const {game,p,view,world}=await make();
  const calls=(n,key)=>{
    while(game.enemies.length<n)bandit(game,400+game.enemies.length%300,700+game.enemies.length%8*20);
    const from=drawn.length;view.draw(1,p,game.enemies,0);
    return since(from,world,key).length;
  };
  for(const key of ['save','restore','translate','scale'])assert.equal(calls(20,key),calls(220,key),key);
  const few=calls(220,'drawImage');
  assert.equal(calls(230,'drawImage')-few,20,'its shadow and itself');
  const first=view.hits[0];
  view.draw(1.05,p,game.enemies,0);
  assert.equal(view.hits[0],first);
  // Something to see on it, or being chosen, takes the long way, and it is still found by a click.
  const m=game.enemies[0];m.stun=1;p.focus=game.enemies[1].id;
  view.draw(1.1,p,game.enemies,0);
  assert.equal(view.hits.length,230);
  assert.ok(view.pick((m.x-view.camera.x)*view.scale,(m.y-10-view.camera.y)*view.scale));
});

test('in a siege damage numbers are bounded, the hero first; a soldier\'s are small, or left out in a crowd',async()=>{
  const {game,p,view,labels}=await make();
  const hit=(more)=>view.event({type:'damage',x:p.x+20,y:p.y,amount:7.4,crit:false,...more});
  // One that made room has no time left and goes with the next frame.
  const numbers=()=>view.effects.filter(e=>e.type==='damage'&&e.duration);
  view.draw(1,p,game.enemies,0);
  for(let i=0;i<300;i++)hit({ally:true});
  assert.equal(numbers().length,16);
  for(let i=0;i<300;i++)hit();
  assert.equal(numbers().length,40);
  assert.equal(numbers().filter(e=>e.ally).length,0,'the hero\'s took their places');
  view.effects=[];view.numbers=[];
  hit({ally:true});
  const from=drawn.length;
  view.draw(performance.now()/1000,p,game.enemies,0);
  assert.ok(texts(labels,from).includes('7'),'rounded');
  for(let i=0;i<80;i++)bandit(game,p.x+i%40,p.y+i%9);
  view.draw(performance.now()/1000,p,game.enemies,0);
  view.effects=[];view.numbers=[];
  hit({ally:true});assert.equal(numbers().length,0);
  hit();assert.equal(numbers().length,1);
});

test('on a map without a siege every damage number shows, as before',async()=>{
  const {view}=await make();
  view.siege=null;
  for(let i=0;i<60;i++)view.event({type:'damage',x:1,y:1,amount:5});
  assert.equal(view.effects.length,60);
});
