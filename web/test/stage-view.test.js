'use strict';
// The pictures of Phản Tướng, Thiết Giáp Bá Vương and Kiếm Khí Tung Hoành, from states set by hand.
// There is no browser here: every canvas call is accepted and counted, as in view.test.js.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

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
        drawn.push({c,key,a,fill:o.fillStyle});
      }
  });
  c.getContext=()=>g;
  return c;
}
globalThis.document={createElement:()=>canvas()};
for(const file of ['world','game','paint','terrain','scenery','atlas','aura','flame','king','dragon','sword',
  'sects/registry','sects/monk','sects/duke','sects/lotus','sects/venom','sects/frost','icons','view',
  'siege/units','siege/heroes','siege/defense','siege/draw','siege/draw-defense','siege/draw-stage','siege/storm'])
  require('../../offline/src/'+file+'.js');
const {VK}=globalThis,stage=VK.stageArt,storm=VK.storm;
// The rules of these two are another file's work; only what the pictures read is needed here.
VK.monsters['war-general']??={name:['Phản Tướng','War general'],hp:75000,elite:true,crowd:false};
VK.monsters.overlord??={name:['Thiết Giáp Bá Vương','Ironclad Overlord'],hp:960000,boss:true,large:true,crowd:false};
const loaded=[];
const ready=VK.loadArt(async id=>{loaded.push(id);return {width:4096,height:4096,id}});

function field() {
  const roads=[250,750,1250].map((y,i)=>({id:'r'+i,name:['Đường','Road'],y,entry:{x:4650,y},posts:[1000,1700,2400],
    track:k=>[[4650,y+(k-3.5)*40],[610,y+(k-3.5)*40],[485,750]]}));
  return VK.makeMap({id:'field',bounds:{left:0,right:4800,top:0,bottom:1500},start:{x:540,y:830},
    props:[],spawns:[],npcs:[],zone:()=>'hall',zones:{hall:['Đại Đường','Clan Hall']},peaceful:()=>false,heals:()=>false,
    quests:false,wide:true,left:-480,top:-480,atlas:()=>canvas(1200,375),
    pieces:{w:480,h:410,cols:12,rows:6,paint:()=>canvas(480,410)},
    siege:{hall:{x:355,y:750,rx:116,ry:29,hp:5000},roads,waves:10}});
}
async function make() {
  await ready;
  const map=field(),game=new VK.Game(3,map),p=game.add('p');
  Object.assign(p,{x:1000,y:750,school:5});
  const world=canvas(),labels=canvas(),mini=canvas(300,94);
  const view=new VK.View(world,labels,mini,map);
  const siege={game,phase:'ready',hall:{...map.siege.hall,max:5000,endless:false,hit:0},
    roads:map.siege.roads.map(r=>({...r,open:true,alive:0,near:0}))};
  siege.defense=new VK.Defense(siege);
  view.siege=siege;view.resize(1200,800);view.look(1000,750);
  const frame=(t=performance.now()/1000)=>{
    const from=drawn.length;
    view.draw(t,p,game.enemies,0);
    const now=drawn.slice(from),on=(c,key)=>now.filter(o=>o.c===c&&o.key===key);
    return {all:now,pictures:on(world,'drawImage'),words:on(labels,'fillText').map(o=>o.a[0]),
      rects:on(world,'fillRect'),strokes:on(world,'stroke'),calls:key=>on(world,key).length};
  };
  const raider=(kind,x,y,extra)=>Object.assign(game.spawn(kind,{x,y},{behavior:'march',once:true,road:1,track:0}),extra);
  return {game,p,view,world,mini,raider,frame,defense:siege.defense};
}
// The stand-in pictures painted by name while `run` draws.
function painted(run,keys) {
  const old=VK.art.paint,out=[];
  VK.art.paint=(g,id,...a)=>{if(keys.includes(id))out.push([id,...a]);return old(g,id,...a)};
  try{run()}finally{VK.art.paint=old}
  return out;
}

test('the elite and the boss always show name and health, and are drawn from their own tinted pictures',async()=>{
  const {view,raider,frame}=await make();
  const a=raider('war-general',1080,760,{face:1}),b=raider('overlord',920,760,{face:-1});
  let f;
  const seen=painted(()=>{f=frame()},['war-general','overlord']);
  for(const m of [a,b])assert.ok(f.words.includes(VK.monsters[m.kind].name[0]),m.kind);
  // Full health, and still a bar: 46 and 68 wide with their dark backs.
  for(const w of [48,70])assert.ok(f.rects.some(o=>o.fill==='#1b1627'&&o.a[2]===w&&o.a[3]===4),'bar '+w);
  assert.deepEqual(seen.map(o=>[o[0],o[3],o[5]]),[['war-general',50,false],['overlord',76,true]]);
  assert.ok(VK.art.pose['war-general'][0]>VK.art.pose.bandit[0]);
  assert.ok(Math.abs(VK.art.pose.overlord[0]/VK.art.pose.boss[0]-1.35)<.02);
  // A click finds them over their whole height.
  assert.equal(view.pick((b.x-view.camera.x)*view.scale,(b.y-70-view.camera.y)*view.scale)?.id,b.id);
});

test('without the stage pictures the two still draw, and their events are passed over',async()=>{
  const {view,raider,frame}=await make();
  raider('war-general',1080,760,{led:false});raider('overlord',920,760,{stomp:.5,iron:3});
  delete VK.stageArt;delete VK.storm;
  try {
    for(const type of ['stomp','stomping','crush','iron','boss','bossfall','storm'])view.event({type,id:'p',x:1000,y:750,radius:110});
    view.event({type:'cast',id:'p',i:39,x:1000,y:750,tx:1080,ty:760,school:5});
    assert.equal(view.effects.length,0);
    assert.ok(frame().words.includes(VK.monsters.overlord.name[0]));
  } finally {VK.stageArt=stage;VK.storm=storm}
});

test('the aura ring is there while the general lives; each led raider costs one picture more',async()=>{
  const {view,raider,frame,game}=await make();
  const chief=raider('war-general',1100,750);
  const rings=f=>f.all.filter(o=>o.key==='ellipse'&&o.a[2]===stage.AURA&&o.a[3]===stage.AURA).length;
  assert.ok(rings(frame())>0);
  chief.hp=0;assert.equal(rings(frame()),0);
  game.enemies.length=0;
  for(let i=0;i<200;i++)raider('bandit',900+i,700+i%8*12,{led:false});
  // The same moment twice: the fireflies of the view come and go with the clock.
  const plain=frame(5);
  for(const m of game.enemies)m.led=true;
  const led=frame(5);
  assert.equal(view.hits.length,200);
  assert.equal(led.pictures.length-plain.pictures.length,200);
  for(const key of ['save','restore','translate','scale','beginPath','fillRect'])assert.equal(led.calls(key),plain.calls(key),key);
});

test('the stomp\'s circle fills with the boss\'s own count, then dust, cracks and a shake',async()=>{
  const {view,raider,frame}=await make();
  const boss=raider('overlord',1100,750,{stomp:1.1,stompAll:1.1});
  // Radii of the circles on the ground.
  const circles=f=>[...new Set(f.all.filter(o=>o.key==='ellipse'&&o.a[2]===o.a[3]&&o.a[2]<=stage.STOMP&&o.a[2]>20).map(o=>Math.round(o.a[2])))];
  assert.deepEqual(circles(frame()),[stage.STOMP]);
  boss.stomp=.55;
  assert.deepEqual(circles(frame()).sort((a,b)=>a-b),[55,stage.STOMP],'half full');
  boss.stomp=0;
  assert.deepEqual(circles(frame()),[]);
  view.event({type:'stomping',id:boss.id,x:boss.x,y:boss.y,radius:110,time:1.1});
  assert.equal(view.effects.length,0,'the circle is the state\'s');
  const still=frame(),home={...view.camera};
  view.event({type:'stomp',x:boss.x,y:boss.y,radius:110});
  const start=view.effects[0].start,moved=new Set();
  let hit;
  for(let n=1;n<8;n++){hit=frame(start+n*.04);moved.add(view.camera.x-home.x+','+(view.camera.y-home.y))}
  assert.ok(moved.size>2,'shaken');
  assert.ok(hit.strokes.length>still.strokes.length,'cracks');
  frame(start+.5);assert.deepEqual(view.camera,home,'and still again');
  frame(start+3);assert.equal(view.effects.length,0);
  // Reduced motion: the dust, but no shake.
  globalThis.matchMedia=q=>({matches:q.includes('reduced-motion')});
  try {
    view.event({type:'stomp',x:boss.x,y:boss.y,radius:110});
    const from=view.effects[0].start;
    for(let n=1;n<8;n++){frame(from+n*.04);assert.deepEqual(view.camera,home)}
  } finally {delete globalThis.matchMedia}
});

test('iron body pales him only while it lasts; crush, fall and the flash come and go',async()=>{
  const {view,raider,frame}=await make();
  const boss=raider('overlord',1100,750,{iron:0});
  assert.equal(painted(()=>frame(),['overlord-iron']).length,0);
  boss.iron=4;
  assert.ok(painted(()=>frame(),['overlord-iron']).length>=2);
  for(const e of [{type:'iron',id:boss.id,time:7},{type:'crush',x:1100,y:750},{type:'bossfall',id:boss.id,kind:'overlord',x:1100,y:750},{type:'boss',id:boss.id,kind:'overlord'}])view.event(e);
  assert.deepEqual(view.effects.map(e=>e.look),['iron','crush','fall']);
  const start=view.effects[0].start;
  for(let age=0;age<3;age+=.1)frame(start+age);
  assert.equal(view.effects.length,0);
});

test('the boss and the elite have larger dots on both maps',async()=>{
  const {view,raider,game,p}=await make();
  raider('war-general',1100,750);raider('overlord',900,750);
  for(const [w,h,full] of [[164,164,false],[768,240,true]]) {
    const c=canvas(w,h),from=drawn.length;
    view.map(c.getContext('2d'),p,game.enemies,full);
    // The colour of a dot is told when it is filled, after its arc.
    const mine=drawn.slice(from).filter(o=>o.c===c);
    const dots=mine.flatMap((o,i)=>o.key==='arc'?[[mine[i+1].fill,o.a[2]]]:[]);
    const of=fill=>dots.find(d=>d[0]===fill)?.[1];
    // The hero's dot is the yardstick.
    assert.ok(of('#ffd06a')>=2*of('#66fff3')-.01,'boss');
    assert.ok(of('#ff9a3c')>=of('#66fff3')&&of('#ffd06a')>of('#ff9a3c'),'elite');
  }
});

test('a stunned soldier and general wear the game\'s stun mark',async()=>{
  const {defense,frame}=await make();
  defense.silver=1e6;
  defense.place('squad-infantry',1,0);defense.place('trieu-phong',1,0);
  const calls=[],old=VK.dragon.stunned;
  VK.dragon.stunned=(g,t,x,y,h)=>calls.push(h);
  try {
    frame();assert.equal(calls.length,0);
    defense.allies.find(a=>a.unit==='infantry').stun=2;
    defense.allies.find(a=>a.unit==='trieu-phong').stun=2;
    frame();assert.deepEqual(calls.sort(),[36,48]);
  } finally {VK.dragon.stunned=old}
});

const cast=(p,m)=>({type:'cast',id:p.id,x:p.x,y:p.y,i:39,school:5,tx:m.x,ty:m.y,target:m.id});

test('the sword storm follows its foe, turns to the next one, and cuts every piece from its sheet',async()=>{
  const {view,p,raider,frame,game}=await make();
  const a=raider('overlord',1100,750),b=raider('bandit',1140,790);
  view.event(cast(p,a));
  const [e]=view.effects;
  assert.ok(e.storm&&e.duration===2.2&&view.headings.has(p.id));
  a.x=1120;a.y=740;
  frame(e.start+.1);frame(e.start+.2);
  assert.ok(Math.abs(e.tx-view.pos.get('m'+a.id).x)<1e-9&&e.tall===76);
  const from=drawn.length;
  for(let age=-.02;age<2.19;age+=.03) {
    // The first foe falls after three blows; the rules name the next and go on telling them.
    if(a.hp&&age>.6){a.hp=0;view.event({type:'storm',id:p.id,n:3,x:b.x,y:b.y,target:b.id,last:false})}
    if(age>.6)e.blows=storm.hits.filter(at=>at<=age).length;
    frame(e.start+age);
  }
  assert.ok(e.target===b.id&&e.tall===31&&!e.lost);
  const sheet=drawn.slice(from).filter(o=>o.key==='drawImage'&&o.a[0].id==='stormfx');
  const png=fs.readFileSync(path.join(__dirname,'../../offline/assets/stormfx.png'));
  const W=png.readUInt32BE(16),H=png.readUInt32BE(20),sizes=new Set();
  assert.deepEqual([W,H],[1024,347]);
  for(const o of sheet) {
    const [,x,y,w,h]=o.a;
    assert.ok(x>=0&&y>=0&&x+w<=W&&y+h<=H,[x,y,w,h].join());sizes.add(w+'x'+h);
  }
  assert.deepEqual([...sizes].sort(),Object.values(storm.parts).map(q=>q[2]+'x'+q[3]).sort(),'all the pieces are used');
  frame(e.start+2.3);assert.equal(view.effects.length,0);
  assert.equal(game.enemies.length,2,'pictures change nothing');
});

test('blows that are never struck fade away, and a fallen hero ends the storm',async()=>{
  const {view,p,raider,frame}=await make();
  const a=raider('bandit',1100,750);
  view.event(cast(p,a));
  let [e]=view.effects;
  view.event({type:'storm',id:p.id,n:0,x:a.x,y:a.y,target:a.id});
  a.hp=0;
  frame(e.start+.5);
  assert.ok(!e.lost,'the next blow is not late yet');
  frame(e.start+.7);
  assert.ok(e.lost&&e.duration<1);
  frame(e.start+1);assert.equal(view.effects.length,0);
  // A foe that the last blow killed is no loss: the great sword stays to the end.
  a.hp=50;view.event(cast(p,a));[e]=view.effects;
  for(let n=0;n<9;n++)view.event({type:'storm',id:p.id,n,x:a.x,y:a.y,target:a.id,last:n===8});
  a.hp=0;frame(e.start+1.8);
  assert.ok(!e.lost&&e.duration===2.2);
  view.event({type:'death',to:p.id,wait:5});
  assert.equal(view.effects.length,0);
});

test('skill 39 has an icon of its own, cut from the sheet of its effect',async()=>{
  await ready;
  assert.ok(loaded.includes('stormfx'));
  assert.equal(VK.skillIcon({school:5},39),'storm');
  const from=drawn.length;
  VK.icon('storm');
  const cut=drawn.slice(from).find(o=>o.key==='drawImage');
  assert.deepEqual(cut.a.slice(1),[384,283,64,64,0,0,64,64]);
  assert.equal(VK.skillIcon({school:5},VK.sworn),'w0');
});

test('the battle crescent releases the ground sheet from the slash position only',async()=>{
  const {view,p,frame}=await make();
  view.event({type:'cast',id:p.id,i:24,school:5,x:p.x,y:p.y,angle:Math.PI/4});
  const [e]=view.effects;
  const wave=age=>{
    const from=drawn.length;
    frame(e.start+age);
    return drawn.slice(from).filter(o=>o.key==='drawImage'&&o.a[0].id==='qiwave');
  };
  assert.equal(wave(.7).length,0);
  view.event({type:'slash',id:p.id,i:24,n:0,x:p.x,y:p.y,wave:true,marks:[]});
  p.x+=60;
  assert.equal(wave(.77).length,0);
  const [shot]=wave(.99);
  assert.deepEqual(shot.a.slice(1,5),[640,192,320,192]);
  assert.equal(e.waves[0].x,p.x-60);
  assert.equal(wave(1.4).length,0);
  p.kit={school:5,set:'one'};
  p.dragons=[{i:24,age:.99}];
  assert.deepEqual(wave(5)[0].a.slice(1,5),shot.a.slice(1,5),'paused on the same frame');
  const png=fs.readFileSync(path.join(__dirname,'../../offline/assets/qiwave.png'));
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1280,768]);
});
