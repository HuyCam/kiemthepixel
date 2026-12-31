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

// Fakes of what the other files of the defense add, in the shapes of their entries.
const squad=(id,tier,price,family,more={})=>({cls:'squad',price,tier,family,name:[id,id],...more});
const fakes={
  'wood-gate':{cls:'gate',price:100,name:['Mộc Rào','Wooden gate']},
  'arrow-tower':{cls:'tower',price:400,name:['Tiễn Tháp','Arrow tower']},
  'watchtower':{cls:'tower',price:200,name:['Vọng Lâu','Watchtower'],purpose:['Nhìn xa.','Sees far.']},
  'squad-infantry':{cls:'squad',price:100,name:['Bộ Binh','Infantry']},
  'squad-shields-2':squad('squad-shields-2',2,450,'squad-shields'),
  'iron-gate':{cls:'gate',price:300,name:['Thiết Môn','Iron gate'],purpose:['Dày hơn.','Thicker.']},
  'squad-shields':squad('squad-shields',1,150,'squad-shields',{purpose:['Đỡ đòn.','Takes blows.']}),
  'squad-shields-3':squad('squad-shields-3',3,1200,'squad-shields'),
  'soldier-shields':squad('soldier-shields',1,0,undefined,{hidden:true}),
  'trieu-phong':{cls:'general',price:1200,unit:'trieu-phong',name:['Triệu Phong','Trieu Phong']},
  'thiet-son':{cls:'general',price:1000,unit:'thiet-son',name:['Thiết Sơn','Thiet Son'],purpose:['Chịu đòn.','Tough.']}
};
const {families,purpose,ORDERS,command,chiefs}=VK.buildTools;

test('each tab lists its families: one card for a squad and its tiers, hidden entries left out',()=>{
  const of=tab=>families(fakes,tab).map(f=>f.items);
  assert.deepEqual(of('works'),[['wood-gate'],['iron-gate'],['watchtower'],['arrow-tower']]);
  assert.deepEqual(of('squads'),[['squad-infantry'],['squad-shields','squad-shields-2','squad-shields-3']]);
  assert.deepEqual(of('generals'),[['thiet-son'],['trieu-phong']]);
  assert.deepEqual(families({'wood-gate':fakes['wood-gate']},'squads'),[],'a file that is not loaded');
});

test('old entries keep their words, new ones bring their own, a tier falls back to its family',()=>{
  assert.match(purpose(fakes,['wood-gate'],'wood-gate')[1],/Bars the road/);
  assert.equal(purpose(fakes,['iron-gate'],'iron-gate')[1],'Thicker.');
  assert.equal(purpose(fakes,['squad-shields','squad-shields-2'],'squad-shields-2')[1],'Takes blows.');
});

test('only holding a post names the road and post, and a general follows hold until told',()=>{
  assert.deepEqual(ORDERS.map(o=>o[0]),['hold','advance','follow','retreat']);
  assert.deepEqual(command('thiet-son','hold',1,2),{what:'order',item:'thiet-son',order:'hold',road:1,post:2});
  assert.deepEqual(command('thiet-son','advance',1,2),{what:'order',item:'thiet-son',order:'advance'});
  const d={squads:[{id:1,cls:'squad'},{id:2,cls:'general',item:'thiet-son',road:1,post:null,order:'follow'},{id:3,cls:'general',item:'trieu-phong',road:0,post:1}],
    allies:[{squad:3,down:12}]};
  assert.deepEqual(chiefs(d),[{item:'thiet-son',order:'follow',road:1,post:null,down:0},{item:'trieu-phong',order:'hold',road:0,post:1,down:12}]);
});

test('the menu shows tabs, tiers and order buttons, and sends what was chosen',()=>{
  const real=VK.arsenal;
  VK.arsenal=fakes;VK.postSpots={gate:1,tower:2,squad:4,general:1};
  globalThis.document={querySelector:()=>null};
  const sent=[];
  const defense={silver:5000,structures:[],squads:[{id:1,cls:'general',item:'thiet-son',road:0,post:0,left:1,men:1}],allies:[],
    posts:()=>[1000],at:()=>({gate:{item:'wood-gate',hp:10,max:20},towers:[],squads:[],general:null}),why:()=>null,repairCost:()=>0};
  const menu=VK.buildScreen({game:{siege:{defense,phase:'ready',roads:[{open:true,y:220,posts:[1000],name:['Đường','Road']}]}},
    hero:{x:0,y:0},view:()=>({free:null}),send:(type,a)=>sent.push(a),say:(vi,en)=>en,icon:()=>'',panel:()=>{},close:()=>{}});
  const html=()=>menu.content()[1];
  assert.match(html(),/bd\.tab\.works[^>]*aria-pressed="true"/);
  assert.match(html(),/bd\.buy\.iron-gate[^>]*aria-label="Replace Iron gate/);
  assert.doesNotMatch(html(),/bd\.buy\.squad-/);
  menu.act('tab.squads');
  assert.match(html(),/bd\.buy\.squad-shields"/);assert.doesNotMatch(html(),/soldier-/);
  menu.act('tier.squad-shields.squad-shields-3');
  assert.match(html(),/bd\.buy\.squad-shields-3[^>]*>Buy<small>1200 silver/);
  menu.act('tab.generals');
  assert.equal(html().match(/bd\.order\.thiet-son\./g).length,4);
  assert.match(html(),/bd\.order\.thiet-son\.hold" class="" aria-pressed="true"/);
  menu.act('order.thiet-son.retreat');menu.act('order.thiet-son.hold');
  assert.deepEqual(sent,[{what:'order',item:'thiet-son',order:'retreat'},{what:'order',item:'thiet-son',order:'hold',road:0,post:0}]);
  VK.arsenal=real;delete globalThis.document;
});

test('a fallen or returning general is called by his own name',()=>{
  const {chief,lossWords}=VK.siegeTools,real=VK.arsenal;
  assert.deepEqual(chief('thiet-son',fakes),['Thiết Sơn','Thiet Son']);
  assert.deepEqual(chief('nobody',fakes),['Võ tướng','The general']);
  VK.arsenal=fakes;
  assert.match(lossWords({type:'general-down',unit:'thiet-son'},['Đường trên','Upper road'],30)[0],/^Thiết Sơn gục ngã/);
  assert.match(lossWords({type:'towerfall',item:'watchtower'},['Đường trên','Upper road'])[1],/^Watchtower on the upper road/);
  VK.arsenal=real;
});

test('a supply in hand takes taps and keys until it is used or put away',()=>{
  require('../supply.js');
  const node=()=>({hidden:false,style:{},classList:{toggle(){}},firstChild:{},lastChild:{},addEventListener(){},getBoundingClientRect:()=>({left:0,top:0})});
  globalThis.document={querySelector:node};
  globalThis.innerWidth=800;globalThis.innerHeight=600;
  VK.supplies={mine:{name:['Địa Lôi','Mine'],aim:'ground',radius:60},'haste-charm':{name:['Thần Tốc','Haste'],aim:'hero',radius:0}};
  const sent=[],told=[];
  let why=null;
  const supplies=VK.supplyScreen({game:{siege:{defense:{over:false,supplyWhy:()=>why}}},hero:{x:100,y:200},
    view:()=>({free:null,world:(x,y)=>({x,y}),look(){}}),screen:()=>null,send:(type,a)=>sent.push([a.item,a.x,a.y]),say:(vi,en)=>en,
    toast:m=>told.push(m),panel(){},close(){},cancel(){},add:node});
  const key=(k,more={})=>supplies.key({target:{},preventDefault(){},...more},k);
  assert.equal(supplies.aimed({x:1,y:2}),false,'nothing in hand');
  assert.equal(key('arrowleft'),false,'the arrows are the hero\'s');
  supplies.act('mine');
  why=['Sai chỗ','Wrong place'];
  assert.equal(supplies.aimed({x:1,y:2}),true);
  assert.deepEqual([sent,told],[[],['Wrong place']]);
  why=null;
  supplies.aimed({x:5,y:6},true);supplies.aimed({x:7,y:8});
  assert.equal(supplies.aimed({x:9,y:9}),false,'Shift kept it for one more only');
  // From the hero's feet, by keyboard.
  supplies.act('mine');
  key('arrowright');key('arrowdown',{shiftKey:true});
  assert.equal(key('enter'),true);
  assert.equal(supplies.cancel(),false);
  supplies.act('haste-charm');
  assert.deepEqual(sent,[['mine',5,6],['mine',7,8],['mine',120,280],['haste-charm',100,200]]);
  delete globalThis.document;
});
