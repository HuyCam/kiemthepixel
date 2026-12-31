'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
globalThis.VK??={};
require('../../offline/src/world.js');
require('../../offline/src/game.js');
require('../hold.js');

// A screen over a camera that can scroll, and a hero who is on his way.
function hand() {
  const camera={x:0,y:0},hero={x:0,y:0,down:0,route:[{}]},walks=[];
  const hold=VK.walkHold({at:(x,y)=>({x:x+camera.x,y:y+camera.y}),walk:to=>walks.push([to.x,to.y]),hero});
  const at=(x,y,buttons=1,pointerId=1)=>({clientX:x,clientY:y,buttons,pointerId});
  return {camera,hero,walks,hold,at};
}

test('a plain click asks for nothing more, even while the camera moves',()=>{
  const {camera,walks,hold,at}=hand();
  hold.start(at(100,100),0);
  hold.move(at(103,101));
  camera.x=20;
  hold.frame(150);
  hold.release(at(103,101,0));
  assert.deepEqual(walks,[]);
  assert.equal(hold.on,false);
});

test('a held pointer is followed, at a modest rate and only when the point changes',()=>{
  const {camera,walks,hold,at}=hand();
  hold.start(at(100,100),0);
  for(let t=16;t<1000;t+=16)hold.frame(t);
  assert.deepEqual(walks,[],'a still pointer over a still camera');
  for(let t=1000;t<2000;t+=16){hold.move(at(t/4,100));hold.frame(t)}
  assert.ok(walks.length>=7&&walks.length<=10,'asked '+walks.length+' times');
  const n=walks.length;
  camera.y=50;hold.frame(2200);
  assert.equal(walks.length,n+1,'the camera scrolls under a still mouse');
  assert.equal(walks[n][1],150);
});

test('the release sends the last point, and nothing follows it',()=>{
  const {camera,walks,hold,at}=hand();
  hold.start(at(100,100),0);
  hold.move(at(200,100));hold.frame(120);
  hold.move(at(220,130));
  hold.release(at(220,130,0));
  assert.deepEqual(walks,[[200,100],[220,130]]);
  camera.x=100;hold.move(at(400,400,0));hold.frame(900);
  assert.equal(walks.length,2);
});

test('a hold ends with a lost button, a fallen hero or an end, and ignores other pointers',()=>{
  for(const stop of [({hold,at})=>hold.move(at(300,300,0)),({hero,hold})=>{hero.down=5;hold.frame(400)},({hold})=>hold.end()]) {
    const h=hand();
    h.hold.start(h.at(100,100),0);
    stop(h);
    assert.equal(h.hold.on,false);
    h.camera.x=200;h.hold.frame(800);
    assert.deepEqual(h.walks,[]);
  }
  const {walks,hold,at}=hand();
  hold.start(at(100,100),0);
  hold.move(at(500,500,1,2));hold.release(at(500,500,0,2));
  assert.equal(hold.on,true);
  assert.deepEqual(walks,[]);
});

test('a hero who stopped short is asked again, seldom',()=>{
  const {hero,walks,hold,at}=hand();
  hero.route=[];
  hold.start(at(100,100),0);
  for(let t=16;t<=1600;t+=16)hold.frame(t);
  assert.equal(walks.length,3);
});

test('walking past a foe under the pointer never turns into an attack',()=>{
  const game=new VK.Game(1),hero=game.add('h'),foe=game.enemies[0];
  Object.assign(hero,{x:foe.x-60,y:foe.y});
  const hold=VK.walkHold({at:(x,y)=>({x,y}),walk:to=>game.command(hero,{type:'walk',...to}),hero});
  hold.start({clientX:hero.x,clientY:hero.y,pointerId:1},0);
  hold.move({clientX:foe.x,clientY:foe.y,buttons:1,pointerId:1});
  const hp=foe.hp;
  for(let t=0;t<2000;t+=50){hold.frame(t);game.step();assert.equal(hero.focus,null)}
  assert.equal(foe.hp,hp);
});
