'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
globalThis.VK??={};
require('../siege.js');
const {spot,wheel,gestures,watch,roadStatus,waveStatus,page,words}=VK.siegeTools;

test('a point on the strip or the overview is a point of the map, never outside it',()=>{
  const bounds={left:-100,right:4700,top:50,bottom:1550},rect={left:900,top:600,width:300,height:100};
  assert.deepEqual(spot(bounds,rect,900,600),{x:-100,y:50});
  assert.deepEqual(spot(bounds,rect,1050,650),{x:2300,y:800});
  assert.deepEqual(spot(bounds,rect,1200,700),{x:4700,y:1550});
  assert.deepEqual(spot(bounds,rect,0,9999),{x:-100,y:1550});
});

test('the wheel looks along the field, and up and down with Shift',()=>{
  assert.deepEqual(wheel({deltaY:120}),{x:120,y:0});
  assert.deepEqual(wheel({deltaX:-40,deltaY:3}),{x:-40,y:0});
  assert.deepEqual(wheel({deltaY:120,shiftKey:true}),{x:0,y:120});
  // Browsers that swap the directions for Shift mean the same.
  assert.deepEqual(wheel({deltaX:120,shiftKey:true}),{x:0,y:120});
  assert.deepEqual(wheel({deltaY:-3,deltaMode:1}),{x:-96,y:0});
});

function hand() {
  const done=[],g=gestures({pan:(x,y)=>done.push(['pan',x,y]),tap:e=>done.push(['tap',e.clientX,e.clientY]),menu:()=>done.push(['menu'])});
  const make=(pointerType,button)=>(id,x,y)=>({pointerId:id,pointerType,button,clientX:x,clientY:y});
  return {done,g,finger:make('touch',0),left:make('mouse',0),right:make('mouse',2)};
}
test('one finger taps when it is lifted, where it landed',()=>{
  const {done,g,finger}=hand();
  assert.equal(g.down(finger(1,50,60)),true);
  assert.deepEqual(done,[]);
  g.move(finger(1,58,60));g.up(finger(1,58,60));
  assert.deepEqual(done,[['tap',50,60]]);
});
test('two fingers move the view and neither taps',()=>{
  const {done,g,finger}=hand();
  g.down(finger(1,100,100));g.down(finger(2,200,100));
  g.move(finger(1,80,110));g.move(finger(2,180,110));
  assert.deepEqual(done,[['pan',10,-5],['pan',10,-5]]);
  // The finger that stays behind neither pans nor taps.
  g.up(finger(1,80,110));g.move(finger(2,10,10));g.up(finger(2,10,10));
  assert.equal(done.length,2);
  g.down(finger(3,5,5));g.up(finger(3,5,5));
  assert.deepEqual(done[2],['tap',5,5]);
  // A touch the system took away is no tap, and a lost window forgets all fingers.
  g.down(finger(4,5,5));g.cancel(finger(4,5,5));
  g.down(finger(5,5,5));g.drop();g.up(finger(5,5,5));
  assert.equal(done.length,3);
});
test('a right-drag moves the view, a right click cancels, the left button is left alone',()=>{
  const {done,g,left,right}=hand();
  assert.equal(g.down(left(1,0,0)),false);
  g.down(right(1,100,100));g.move(right(1,102,101));g.up(right(1,102,101));
  assert.deepEqual(done,[['menu']]);
  g.down(right(1,100,100));g.move(right(1,90,100));g.move(right(1,90,130));g.up(right(1,90,130));
  assert.deepEqual(done.slice(1),[['pan',10,0],['pan',0,-30]]);
  g.move(right(1,0,0));
  assert.equal(done.length,3);
});

const field=(near,hp=1000)=>({hall:{hp,max:1000},roads:near.map(n=>({near:n}))});
test('a road is named when raiders reach the Hall, not again and again',()=>{
  const news=watch();
  assert.deepEqual(news(0,field([0,0])),[]);
  assert.deepEqual(news(1,field([2,0])),[{road:0}]);
  assert.deepEqual(news(2,field([3,1])),[{road:1}]);
  assert.deepEqual(news(30,field([3,1])),[],'they never left');
  news(31,field([0,1]));
  assert.deepEqual(news(32,field([1,1])),[{road:0}]);
  // Gone and back within eight seconds: the warning waits until they have passed.
  news(33,field([0,1]));
  assert.deepEqual(news(34,field([1,1])),[]);
  assert.deepEqual(news(40,field([1,1])),[{road:0}]);
  // Time that runs backwards is a new battle.
  assert.deepEqual(news(0,field([1,0])),[{road:0}]);
});
test('the Hall is called out at a half and at a quarter, once each',()=>{
  const news=watch(),at=(t,hp)=>news(t,field([],hp));
  assert.deepEqual(at(0,501),[]);
  assert.deepEqual(at(1,500),[{hall:50}]);
  assert.deepEqual(at(2,400),[]);
  assert.deepEqual(at(3,250),[{hall:25}]);
  assert.deepEqual(at(4,0),[]);
  assert.deepEqual(at(5,1000),[]);
  assert.deepEqual(at(6,200),[{hall:25}],'one message for one great blow');
  assert.deepEqual(watch()(0,field([],0)),[],'a fallen Hall has its own message');
});

test('roads and waves are put into words in both languages',()=>{
  const road=(open,alive=0,near=0)=>roadStatus({open,alive,near});
  assert.deepEqual(road(false,3,1),['Đóng','Closed']);
  assert.deepEqual(road(true),['Đang mở','Open']);
  assert.deepEqual(road(true,1),['1 giặc','1 raider']);
  assert.match(road(true,5,2)[0],/^2 .*Đại Đường/);
  assert.deepEqual(waveStatus({phase:'fight',left:4,alive:3}),['Còn 7 giặc','7 raiders left']);
  assert.deepEqual(waveStatus({phase:'ready',left:0,alive:0}),['Yên ắng','All quiet']);
  assert.equal(waveStatus({phase:'lost',left:4,alive:3})[1],'Fallen');
  for(const pair of [words.place,words.map,words.help,words.keys,...words.welcome])assert.equal(pair.length,2);
});
test('the battle panel fits the state of the battle',()=>{
  const at=(phase,wave=0,alive=0)=>page({phase,wave,left:0,alive});
  assert.equal(at('ready'),'start');
  assert.equal(at('ready',2),'again');
  assert.equal(at('ready',0,5),'again');
  assert.equal(at('fight',1),'again');
  assert.equal(at('won',10),'won');
  assert.equal(at('lost',1),'lost');
});

test('a wide map has no compass, plaque or quest box on the desktop HUD; the others keep theirs',()=>{
  Object.assign(VK,{maps:VK.maps??{}});
  if(!VK.layout)require('../../offline/src/hud.js');
  const all=Object.keys(VK.layout(1280,720)).sort();
  assert.deepEqual(VK.layout(1280,720,{quests:true}),VK.layout(1280,720));
  assert.deepEqual(Object.keys(VK.layout(1280,720,{quests:false})).sort(),all.filter(k=>k!=='journal'));
  assert.deepEqual(Object.keys(VK.layout(1280,720,{quests:false,wide:true})).sort(),all.filter(k=>!['journal','location','mini'].includes(k)));
});
