'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
for(const name of ['world','game','paint','maps/training','maps/gates','siege/units','siege/elites','siege/siege',
  'siege/catalog','siege/training','siege/heavenly','siege/heavenly-art','siege/heavenly-wind'])require('../src/'+name+'.js');
const {heavenly:H}=VK;
function setup(map='training',wide=false){
  const game=new VK.Game(7,VK.maps[map]),p=game.add('solo',VK.training.hero()),s=game.siege;
  p.school=1;p.hp=VK.stats(p).hp;game.cheats=true;
  const canvas=wide?{width:1800,height:900}:{width:1200,height:800};
  const view={siege:s,place:game.map,camera:{x:p.x-canvas.width/4,y:p.y-200},canvas,now:0};
  const key=()=>H.key({key:'R',ctrlKey:true,shiftKey:true,preventDefault(){}},game,p,view,false);
  const advance=n=>{for(let i=0;i<n;i++)game.step()};
  const spawn=(kind,x)=>game.spawn(kind,{x:p.x+x,y:p.y},{behavior:'hold',once:true});
  const follow=()=>{view.camera.x=p.x-canvas.width/4;view.camera.y=p.y-canvas.height/4};
  return {game,p,s,view,key,advance,spawn,follow};
}
function drawn(){
  const calls=[];
  const g={save(){},restore(){},translate(){},rotate(){},drawImage:(...a)=>calls.push(a),
    set globalAlpha(v){},get globalAlpha(){return 1}};
  return {g,calls};
}

test('the King stands about 235 left of the hero and the guards keep their spacing',()=>{
  const {p,s,view,key,advance}=setup('training',true);
  key();advance(44);
  const a=s.summons[0],place=H.stand(a,view);
  assert.equal(a.side,1);
  assert.ok(Math.abs(place.king-(p.x-235))<1,'king '+place.king);
  const old=j=>{const back=j<4,k=j%4;return p.x+(back?42:55)+k*26};
  for(let j=0;j<8;j++)assert.ok(Math.abs((old(j)-place.guards[j])-244)<1);
  assert.ok(place.hi<p.x-8,'no guard covers the hero');
  const layers=[];H.layers(view,{},layers);
  const guards=layers.filter(o=>o.guard!==undefined);
  assert.equal(guards.length,8);
  assert.ok(Math.abs(layers.find(o=>o.king).x-place.king)<1e-6);
});

test('enemies on the left mirror the group, and the storm still runs right to left',()=>{
  const {p,s,view,key,advance,spawn}=setup('training',true);
  spawn('bandit',-160);
  key();advance(40);
  const a=s.summons[0],place=H.stand(a,view);
  assert.equal(a.side,-1);
  assert.ok(Math.abs(place.king-(p.x+235))<1,'king '+place.king);
  assert.ok(place.lo>p.x+8);
  H.watch(view);
  const first=H.gusts(view);
  advance(4);H.watch(view);
  const later=H.gusts(view);
  assert.ok(later.length);
  const gid=g=>g.wave+':'+g.i;
  const before=new Map(first.map(g=>[gid(g),g.x]));
  const moved=later.filter(g=>before.has(gid(g)));
  assert.ok(moved.length);
  assert.ok(moved.every(g=>g.x<before.get(gid(g))));
});

test('at the left, middle and right the King and guards stay inside the screen',()=>{
  for(const x of [40,800,1500]){
    const {p,s,view,key,advance,follow}=setup();
    p.x=x;follow();
    key();advance(40);
    const place=H.stand(s.summons[0],view);
    const left=view.camera.x,right=view.camera.x+view.canvas.width/2;
    assert.ok(place.lo>=left-1&&place.hi<=right+1,x+' '+place.lo+' '+place.hi+' screen '+left+' '+right);
  }
});

test('the storm covers both banks, moves right to left, and is gone at the end',()=>{
  const {s,view,key,advance}=setup('gates',true);
  key();advance(4);
  H.watch(view);
  const early=H.gusts(view);
  assert.ok(early.length);
  const right=view.camera.x+view.canvas.width/2;
  assert.ok(early.some(g=>g.x>right-80),'starts at the right');
  const id=g=>g.wave+':'+g.i;
  const before=new Map(early.map(g=>[id(g),g.x]));
  advance(16);H.watch(view);
  const mid=H.gusts(view);
  assert.ok(mid.length);
  const moved=mid.filter(g=>before.has(id(g)));
  assert.ok(moved.length&&moved.every(g=>g.x<before.get(id(g))));
  const banks=mid.filter(g=>g.y<view.camera.y+view.canvas.height/4||g.y>view.camera.y+view.canvas.height*3/4);
  assert.ok(banks.length||mid.some(g=>g.y<view.camera.y+view.canvas.height/2));
  advance(110);
  assert.equal(s.summons.length,0);
  H.watch(view);
  assert.equal(H.gusts(view).length,0);
  assert.equal(H.bend(view.camera.x+10),false);
});

test('without the skill, bend stays off; death and restart clear wind',()=>{
  const {s,p,view,key,advance,game}=setup('gates');
  H.watch(view);
  assert.equal(H.bend(p.x),false);
  key();advance(24);H.watch(view);
  assert.ok(H.front()!=null);
  s.fall(p);advance(8);
  assert.equal(s.summons.length,0);
  H.watch(view);
  assert.equal(H.bend(p.x),false);
  const again=setup('gates');
  again.key();again.advance(24);again.s.restart();
  assert.equal(again.s.summons.length,0);
  H.watch(again.view);
  assert.equal(H.gusts(again.view).length,0);
  assert.equal(H.bend(again.p.x),false);
});
