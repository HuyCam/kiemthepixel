'use strict';
// The pictures of Vô Thiên Ma Đế and his moves, from states set by hand, on a canvas that only counts
// the calls, as in stage-view.test.js.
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
        drawn.push({c,key,a,fill:o.fillStyle});
      }
  });
  c.getContext=()=>g;
  return c;
}
globalThis.document={createElement:()=>canvas()};
for(const file of ['world','game','paint','terrain','scenery','atlas','aura','flame','king','dragon','sword',
  'sects/registry','sects/monk','sects/duke','sects/lotus','sects/venom','sects/frost','icons','view',
  'siege/units','siege/casters','siege/bosses/demon-emperor','siege/heroes','siege/defense','siege/draw','siege/draw-defense',
  'siege/draw-stage','siege/draw-casters','siege/bosses/demon-emperor-art'])
  require('../../offline/src/'+file+'.js');
const {VK}=globalThis,stage=VK.stageArt;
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

test('every phase, move and effect of the Demon Emperor draws, with finite numbers',async()=>{
  const {view,game,frame}=await make();
  assert.equal(stage.has('demon-emperor'),true);
  const m={id:901,kind:'demon-emperor',x:1100,y:750,hp:20000,max:20000,face:-1,cd:0,charge:0,hit:0,road:1};
  game.enemies.push(m);
  const spots=[{x:1000,y:750},{x:1040,y:730}];
  for(const state of [{},{moving:true},{wind:{move:'summon',name:['a','b'],left:.5,time:1,spots}},
    {wind:{move:'palm',name:['a','b'],left:.5,time:1,x:1100,y:750,angle:3,reach:140}},
    {phase:2,morph:1},{phase:2,wind:{move:'weapons',name:['a','b'],left:.6,time:1.2,spots,radius:36}},
    {phase:2,wind:{move:'portals',name:['a','b'],left:.4,time:1,spots},portals:[{x:900,y:750,time:3}]},
    {phase:3,wind:{move:'dragon',name:['a','b'],left:.4,time:1.2,spots}},
    {phase:3,casting:{doom:true,name:['a','b'],left:5,time:8,guard:700,max:1500}},{hp:0}]) {
    for(const k of ['moving','wind','phase','morph','portals','casting'])delete m[k];
    Object.assign(m,state);
    const from=drawn.length;
    frame();
    assert.ok(drawn.length>from);
  }
  m.hp=100;
  for(const e of [{type:'ma-palm',id:901,x:1100,y:750,angle:3,radius:140},{type:'ma-blade',x:1000,y:750,radius:36},
    {type:'ma-portal',x:900,y:750},{type:'ma-summon',x:900,y:750},{type:'phase',id:901,kind:'demon-emperor',n:3,x:1100,y:750},
    {type:'ma-doom',id:901,time:8},{type:'ma-doomfall',x:355,y:750}])view.event(e);
  const start=performance.now()/1000;
  for(const age of [0,.1,.5,1.1,1.5])frame(start+age);
  assert.equal(view.effects.filter(e=>String(e.look).startsWith('ma-')).length>0,true);
});
