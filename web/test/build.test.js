'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
globalThis.VK??={};
require('../siege.js');
require('../build.js');
const {frontGate,gateWords,waveWords,lossWords,warner,LOSSES,words}=VK.siegeTools;
const {postName,nearest,offer,repair,summary}=VK.buildTools;

const roads=[{open:false,y:250,posts:[1000,1700,2400]},{open:true,y:750,posts:[1000,1700,2400]},{open:true,y:1250,posts:[1000,1700,2400]}];
test('the post nearest to a place is chosen, on open roads only',()=>{
  assert.deepEqual(nearest(roads,{x:540,y:830}),{road:1,post:0});
  assert.deepEqual(nearest(roads,{x:2600,y:1300}),{road:2,post:2});
  assert.deepEqual(nearest(roads,{x:1650,y:250}),{road:1,post:1},'the closed road is passed over');
  assert.deepEqual(nearest([{open:true,y:220,posts:[600,1100]}],{x:900,y:400}),{road:0,post:1});
});

test('posts are named from the Hall outward',()=>{
  assert.deepEqual([0,1,2].map(i=>postName(i,3)[1]),['Inner post','Middle post','Outer post']);
  assert.deepEqual([0,1].map(i=>postName(i,2)[0]),['Chốt trong','Chốt ngoài']);
});

const gate=(x,hp,road=0)=>({cls:'gate',road,x,hp,max:2000});
test('a road shows its outermost standing gate, else a fallen one',()=>{
  const list=[gate(1000,2000),gate(1700,600),gate(2400,0),gate(2400,9,1),{cls:'tower',road:0,x:2400,hp:5}];
  assert.equal(frontGate(list,0),list[1]);
  assert.equal(frontGate([gate(1000,0)],0).hp,0);
  assert.equal(frontGate(list,2),null);
  assert.deepEqual(gateWords(gate(0,600)),['Cổng 30%','Gate 30%']);
  assert.deepEqual(gateWords(gate(0,1)),['Cổng 1%','Gate 1%'],'standing is never nothing');
  assert.deepEqual(gateWords(gate(0,0)),['Cổng đổ','Gate down']);
});

test('what stands at a post is told in a few words',()=>{
  const empty={gate:null,towers:[],squads:[],general:null};
  assert.deepEqual(summary(empty),['Còn trống','Empty']);
  assert.deepEqual(summary({gate:gate(0,1000),towers:[{}],squads:[{},{}],general:{}}),
    ['Cổng 50% · Tháp 1 · Đội 2 · Có tướng','Gate 50% · 1 tower · 2 squads · General']);
});

VK.arsenal??={'wood-gate':{cls:'gate',price:100},'arrow-tower':{cls:'tower',price:400}};
const fake=({gate=null,why=null,silver=1000,cost=0}={})=>({silver,at:()=>({gate}),why:()=>why,repairCost:()=>cost});
test('a card passes on why it cannot be bought, and a fallen gate is rebuilt',()=>{
  const full=['Chốt này đã đầy','No room left at this post'];
  assert.deepEqual(offer(fake({why:full}),'arrow-tower',0,0),{item:'arrow-tower',again:false,price:400,why:full});
  assert.equal(offer(fake(),'wood-gate',0,0).why,null);
  assert.equal(offer(fake({gate:{hp:0}}),'wood-gate',0,0).again,true);
  assert.equal(offer(fake({gate:{hp:5}}),'wood-gate',0,0).again,false);
  assert.equal(offer(fake({gate:{hp:0}}),'arrow-tower',0,0).again,false);
});
test('repair is offered only for a hurt gate, and says why it is off',()=>{
  assert.equal(repair(fake(),0,0,'ready'),null);
  assert.deepEqual(repair(fake({cost:30}),0,0,'fight'),{cost:30,why:null});
  assert.equal(repair(fake({cost:30,silver:29}),0,0,'fight').why[1],'Not enough silver');
  assert.equal(repair(fake({cost:30}),0,0,'lost').why[1],'The battle is over');
});

test('a wave names what is coming',()=>{
  const types={bandit:{name:['Sơn Tặc','Bandit']},runner:{name:['Phi Tặc','Runner']},breaker:{name:['Phá Thành Binh','Gate breaker']}};
  assert.deepEqual(waveWords({bandit:20,runner:6,breaker:1},types),
    ['20 Sơn Tặc, 6 Phi Tặc, 1 Phá Thành Binh','20 Bandits, 6 Runners, 1 Gate breaker']);
  assert.deepEqual(waveWords({bandit:2,runner:0},types),['2 Sơn Tặc','2 Bandits']);
  assert.equal(waveWords(undefined,types),null,'a wave that tells nothing keeps the old message');
  assert.equal(waveWords({},types),null);
});

test('warnings name the road in both languages',()=>{
  const road=['Đường trên','Upper road'],say=(e,back)=>lossWords(e,road,back);
  assert.deepEqual(say({type:'gatelow',hp:600,max:2000,near:24}),['Cổng đường trên còn 30%, 24 giặc','Upper road gate at 30%, 24 raiders']);
  assert.equal(say({type:'gatelow',hp:600,max:2000,near:0})[0],'Cổng đường trên còn 30%');
  assert.match(say({type:'gatefall'})[0],/đường trên đã đổ/);
  assert.match(say({type:'towerfall'})[1],/tower on the upper road/);
  assert.match(say({type:'general-down'},29.2)[0],/sau 30 giây/);
  assert.doesNotMatch(say({type:'general-down'})[1],/back in/);
  for(const type of Object.keys(LOSSES))assert.equal(say({type,hp:1,max:2}).length,2,type);
  assert.match(words.keys[0],/V · /);
});
test('a road warns once in eight seconds, unless things get worse',()=>{
  const may=warner();
  assert.equal(may(10,0,LOSSES.gatelow),true);
  assert.equal(may(12,0,LOSSES.towerfall),false);
  assert.equal(may(12,1,LOSSES.towerfall),true,'another road');
  assert.equal(may(13,0,LOSSES.gatefall),true,'the fall does not wait');
  assert.equal(may(20,0,LOSSES.gatelow),false);
  assert.equal(may(21,0,LOSSES.gatelow),true);
  assert.equal(may(2,0,LOSSES.gatelow),true,'a new battle');
});
