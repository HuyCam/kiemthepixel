'use strict';
// The view draws any map. There is no browser here: every canvas call is accepted and counted.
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
        drawn.push({c,key,a});
      }
  });
  c.getContext=()=>g;
  return c;
}
globalThis.document={createElement:()=>canvas()};
for(const file of ['world','game','paint','terrain','scenery','atlas','aura','flame','king','dragon','sword',
  'sects/registry','sects/monk','sects/duke','sects/lotus','sects/venom','sects/frost','icons','view','hud'])
  require('../../offline/src/'+file+'.js');
const {VK}=globalThis;
const ready=VK.loadArt(async()=>({width:4096,height:4096}));

async function make(map,school=0) {
  await ready;
  const game=map?new VK.Game(3,map):new VK.Game(3),p=game.add('p');
  p.school=school;
  const world=canvas(),labels=canvas(),mini=canvas(164,164);
  const view=map?new VK.View(world,labels,mini,map):new VK.View(world,labels,mini);
  view.loot=game.loot;view.resize(1200,800);
  return {game,p,view,world,labels,mini};
}
const texts=(labels,from)=>drawn.slice(from).filter(o=>o.c===labels&&o.key==='fillText').map(o=>o.a[0]);
const screen=(view,x,y)=>[(x-view.camera.x)*view.scale,(y-view.camera.y)*view.scale];
const allOn=view=>{for(const k in view.debug)view.debug[k]=true};
const yard=()=>VK.makeMap({id:'yard',bounds:{left:0,right:600,top:0,bottom:900},start:{x:100,y:100},
  props:[],spawns:[],peaceful:()=>false,heals:()=>false,zone:()=>'yard',zones:{yard:['Sân','Yard']},
  left:-480,top:-480,ground:()=>canvas(1560,1860)});

test('the ferry draws as before, with its water, bridge rail and an objective',async()=>{
  const {game,p,view,mini}=await make();
  assert.equal(view.place,VK.maps.ferry);
  assert.ok(view.rail);
  assert.deepEqual([view.atlas.width,view.atlas.height],[768,352]);
  assert.deepEqual([VK.maps.ferry.left,VK.maps.ferry.top],[VK.left,VK.top]);
  view.draw(1,p,game.enemies,0);
  assert.ok(drawn.some(o=>o.key==='drawImage'&&o.a[0]===view.rail.canvas));
  const full=canvas(768,352),from=drawn.length;
  view.map(full.getContext('2d'),p,game.enemies,true);
  const base=drawn.slice(from).find(o=>o.key==='drawImage');
  assert.deepEqual(base.a.slice(1),[0,0,768,352]);
  assert.ok(drawn.slice(from).some(o=>o.key==='ellipse'&&o.a[2]===8),'objective ring');
});

test('a small map of its own: no water, npcs, enemies or objective; loot and every overlay on',async()=>{
  const map=yard(),{game,p,view,labels}=await make(map);
  assert.equal(view.rail,undefined);
  assert.deepEqual([view.atlas.width,view.atlas.height],[300,450]);
  assert.equal(game.enemies.length,0);
  for(const loot of [{slot:0,tier:1,plus:0},{slot:2,tier:5,plus:2},{give:'potions',n:2},{give:'elixirs',n:1},{give:'coins',n:30}])
    game.drop({x:p.x+40,y:p.y,...loot});
  allOn(view);
  for(const lang of [0,1]) {
    const from=drawn.length;
    view.draw(1+lang,p,game.enemies,lang);
    const words=texts(labels,from);
    assert.ok(words.includes(VK.schools[0].attack[lang]),'basic attack');
    assert.ok(words.includes(VK.skills[1].name[lang]),'key skill');
    assert.ok(words.some(w=>/^\d+ \/ \d+$/.test(w)),'numbers');
  }
  const full=canvas(400,600),from=drawn.length;
  view.map(full.getContext('2d'),p,[],true);
  assert.deepEqual(drawn.slice(from).find(o=>o.key==='drawImage').a.slice(1),[0,0,400,600]);
});

test('a dummy is clicked, named, shows what is on it, and leaves no trace once removed',async()=>{
  const {game,p,view,labels}=await make(yard(),5);
  p.swords=[0,0,0,1,0,0];
  const dummy=game.spawn('dummy',{x:p.x+60,y:p.y},{behavior:'dummy'});
  const fox=game.spawn('fox',{x:p.x-80,y:p.y});
  Object.assign(dummy,{stun:.8,burn:2,venom:2,mark:2,held:1,slow:1,frozen:1,hit:.1,aggro:p.id});
  allOn(view);
  const from=drawn.length;
  view.draw(1,p,game.enemies,0);
  assert.ok(texts(labels,from).includes(VK.monsters.dummy.name[0]));
  assert.ok(texts(labels,from).includes('1000 / 1000'));
  assert.equal(view.pick(...screen(view,dummy.x,dummy.y-20))?.id,dummy.id);
  assert.ok(view.pos.has('m'+fox.id));
  game.remove(dummy.id);game.remove(fox.id);
  view.draw(2,p,game.enemies,0);
  assert.deepEqual([...view.pos.keys()],['me']);
  assert.equal(view.hits.length,0);
});

test('with the overlays off nothing of them is drawn',async()=>{
  const {game,p,view,labels}=await make(yard());
  view.drawDebug=()=>assert.fail('drawn');
  game.spawn('dummy',{x:p.x+60,y:p.y});
  const from=drawn.length;
  view.draw(1,p,game.enemies,1);
  assert.ok(!texts(labels,from).some(w=>w.includes(' / ')));
});
