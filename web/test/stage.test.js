'use strict';
// The screens of a stage: what they show, what they send and what they remember. The rules of battle
// heroes are a fake here, so these tests hold whatever the real ones do inside.
const test=require('node:test');
const assert=require('node:assert/strict');
globalThis.VK??={};
for(const file of ['../../offline/src/world.js','../../offline/src/game.js','../../offline/src/hud.js','../siege.js','../build.js','../stage.js'])require(file);
const {VK}=globalThis;

const kept=new Map();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:k=>kept.has(k)?kept.get(k):null,setItem:(k,v)=>{kept.set(k,String(v))}
}});
VK.skillIcon??=(p,i)=>'sk'+i;
VK.arcane={39:{name:['Kiếm Khí Tung Hoành','Sword energy unbound'],max:10,cd:14,mp:50,reach:150}};
VK.battle={opens:{main1:1,main2:4,inner:6,main3:8,extra:10,main4:12},TOP:20,RANKS:5,
  steps:{20:[1,5,10,15,20],10:[1,3,5,8,10]},next:()=>({xp:30,need:120}),
  // The real rules answer for the skill of their own; here it stays closed.
  rankOf:()=>0,
  kits:{1:[{id:'spear',name:['Thương Vương','King of spears'],main:[6,4,8,10],inner:[5,7],extra:9}],
    5:[{id:'one',name:['Nhân Kiếm','Man and sword'],main:[19,20,21,24],inner:[22],extra:39},
      {id:'rain',name:['Vạn Kiếm','Ten thousand swords'],main:[19,20,21,23],inner:[22],extra:39}]}};

const {KEY,read,better,record,choice,span}=VK.stageTools;
const stored=()=>read(localStorage.getItem(KEY)).stages[1];

// A field with a hero, and everything the screens may do written down.
function field({kit=null,add,...siege}={}) {
  const log={sent:[],panels:[],closed:0,notes:[],view:{effects:[1],pos:new Map([[1,1]]),followed:0,follow(){this.followed++}}};
  const game={siege:{phase:'ready',wave:0,waves:10,prep:0,entries:1,boss:null,result:null,hall:{hp:4000,max:5000},...siege}};
  const hero={school:kit?.school??0,level:1,ranks:[1,1,1,1],kit};
  let open='';
  const stage=VK.stageScreen({game,hero,view:()=>log.view,screen:()=>open,say:vi=>vi,icon:id=>'['+id+']',add,
    send:(type,info)=>log.sent.push({type,...info}),note:(text,show)=>log.notes.push([text,!!show]),
    panel:id=>{open=id;log.panels.push(id)},close:()=>{open='';log.closed++},changed:()=>{}});
  return {stage,game,hero,log,get open(){return open}};
}
const kitOf=(school,set,more)=>({school,set,points:1,ranks:{main1:1,main2:0,main3:0,main4:0,inner:0},...more});
const html=stage=>stage.content()[1];
const acts=(text,act)=>[...text.matchAll(/<button data-do="siege:st\.([^"]+)"([^>]*)>/g)].filter(m=>m[1]===act).map(m=>m[2]);

test('damaged results are ignored, and the adventure save is never read or written',()=>{
  for(const text of [null,'','x','null','[]','{"v":2,"stages":{"1":{"won":true}}}','{"v":1}','{"v":1,"stages":{"1":5}}'])
    assert.deepEqual(read(text),{v:1,stages:{}},String(text));
  const data=read('{"v":1,"stages":{"1":{"won":"yes","best":{"wave":"10","time":1,"hall":1},"last":{"school":5,"set":"one","roads":7}}}}');
  assert.deepEqual(data.stages[1],{won:false});
  assert.deepEqual(read('{"v":1,"stages":{"1":{"won":true,"best":{"wave":3,"time":61.5,"hall":0},"last":{"school":5,"set":"rain","roads":2}}}}').stages[1],
    {won:true,best:{wave:3,time:61.5,hall:0},last:{school:5,set:'rain',roads:2}});
});

test('a further wave, a standing Hall and a quicker win make the better result',()=>{
  const at=(wave,time,hall)=>({wave,time,hall});
  assert.ok(better(at(1,1,0),undefined));
  assert.ok(better(at(6,900,0),at(5,10,.9)),'further');
  assert.ok(better(at(10,900,.2),at(10,100,0)),'standing');
  assert.ok(better(at(10,900,.8),at(10,100,.5)),'more of the Hall');
  assert.ok(better(at(10,100,.5),at(10,900,.5)),'quicker');
  assert.ok(better(at(4,200,0),at(4,100,0)),'held out longer');
  assert.ok(!better(at(4,100,0),at(4,100,0)));
  const first=record({v:1,stages:{}},{result:{won:true,wave:10,time:600.4,hall:.5}});
  assert.deepEqual(first,{fresh:true,data:{v:1,stages:{1:{won:true,best:{wave:10,time:600,hall:.5}}}}});
  const later=record(first.data,{result:{won:false,wave:3,time:90,hall:0},last:{school:1,set:'spear',roads:1}});
  assert.equal(later.fresh,false);
  assert.equal(later.data.stages[1].won,true,'a later defeat takes no victory back');
  assert.equal(later.data.stages[1].best.wave,10);
  assert.deepEqual(later.data.stages[1].last,{school:1,set:'spear',roads:1});
  assert.equal(span(754.66),'12:34');
  assert.equal(span(5),'0:05');
});

test('the first choice is the first discipline on one road, else the last one made',()=>{
  const {kits}=VK.battle;
  assert.deepEqual(choice(kits),{school:1,set:'spear',roads:1});
  assert.deepEqual(choice(kits,{school:5,set:'rain',roads:3}),{school:5,set:'rain',roads:1});
  assert.deepEqual(choice(kits,{school:9,set:'gone',roads:0}),{school:1,set:'spear',roads:1});
});

test('the start screen shows the set with keys and levels, and Start sends the choice',()=>{
  kept.clear();kept.set('vankiem.solo.v1','the adventure');
  const f=field(),{stage,log}=f;
  stage.show();
  assert.equal(f.open,'siege');
  let [title,body,wide]=stage.content();
  assert.equal(title,'Màn 1 · Sơn Trại');assert.equal(wide,true);
  assert.equal(acts(body,'set.one').length,0,'one set needs no choosing');
  assert.match(body,/Kỷ lục: chưa có/);
  stage.act('school.5');
  body=html(stage);
  const cards=[...body.matchAll(/<li( class="st-ult")?><span>\[(\w+)\]<kbd>(\w)<\/kbd><\/span><b>([^<]+)<\/b><small>Cấp (\d+)<\/small><\/li>/g)];
  assert.deepEqual(cards.map(c=>[c[3],c[4],Number(c[5])]),[['Q','Vô Ngã Vô Kiếm',1],['W','Thuần Dương Vô Cực',4],['E','Thiên Địa Vô Cực',8],
    ['R','Nhân Kiếm Hợp Nhất',12],['C','Kiếm Khí Tung Hoành',10]]);
  assert.deepEqual(cards.map(c=>!!c[1]),[false,false,false,true,false],'R is stressed');
  stage.act('set.rain');
  assert.match(html(stage),/class="st-ult"[^]*?Vạn Kiếm Quy Tông/);
  assert.equal(acts(html(stage),'roads.1').length,0);
  assert.doesNotMatch(html(stage),/How many roads|mấy đường/);
  stage.act('go');
  assert.deepEqual(log.sent,[{type:'siege',what:'begin',school:5,set:'rain',roads:1}]);
  // Refused, or with no rules to answer: the screen stays.
  assert.equal(f.open,'siege');
  f.hero.kit=kitOf(5,'rain');f.game.siege.entries=1;
  assert.equal(stage.event({type:'begun',school:5,set:'rain'}),true);
  assert.equal(f.open,'');
  assert.deepEqual([log.view.effects,log.view.pos.size,log.view.followed],[[],0,1]);
  assert.deepEqual(stored(),{won:false,last:{school:5,set:'rain',roads:1}});
  assert.equal(kept.get('vankiem.solo.v1'),'the adventure');
  // An old record of two roads still opens, and the next visit uses the one road.
  kept.set('vankiem.siege.v1',JSON.stringify({v:1,stages:{1:{won:false,last:{school:5,set:'rain',roads:2}}}}));
  const again=field();again.stage.show();again.stage.act('go');
  assert.deepEqual(again.log.sent,[{type:'siege',what:'begin',school:5,set:'rain',roads:1}]);
});

test('looking away stops a wave or the count toward one, and nothing else',()=>{
  const at=more=>{const f=field({kit:kitOf(1,'spear'),...more});f.stage.away();return f.open};
  assert.equal(at({phase:'fight',wave:1}),'siege');
  assert.equal(at({wave:2,prep:12.5}),'siege');
  assert.equal(at({wave:0}),'','before the first wave');
  assert.equal(at({phase:'won',wave:10}),'');
  assert.equal(at({kit:null,phase:'fight',wave:1}),'','nobody has been chosen');
});

test('the pause goes on, begins again or changes the hero',()=>{
  const f=field({kit:kitOf(5,'one'),phase:'fight',wave:3,entries:3}),{stage,log}=f;
  stage.show();
  assert.equal(stage.content()[0],'Tạm dừng');
  assert.match(html(stage),/Đợt 3\/10 · Đại Đường còn 80%/);
  for(const act of ['resume','again','choose'])assert.equal(acts(html(stage),act).length,1,act);
  assert.equal(stage.key({repeat:false,target:{}},'p'),true);
  assert.equal(f.open,'');
  stage.show();stage.act('again');
  assert.deepEqual(log.sent,[{type:'siege',what:'begin',school:5,set:'one',roads:1}]);
  stage.act('choose');
  assert.equal(stage.content()[0],'Màn 1 · Sơn Trại');
  assert.equal(acts(html(stage),'resume').length,1,'the battle under way can still be gone back to');
  // Enter starts from the start screen, once however long it is held.
  log.sent.length=0;
  const enter=repeat=>({repeat,target:{},preventDefault(){}});
  stage.key(enter(false),'enter');stage.key(enter(true),'enter');
  assert.equal(log.sent.length,1);
});

test('the end of a battle is shown and written down once',()=>{
  kept.clear();
  const f=field({kit:kitOf(1,'spear'),phase:'won',wave:10,
    result:{won:true,wave:10,waves:10,time:754.25,kills:612,hall:.625}}),{stage}=f;
  stage.event({type:'won'});stage.sync();stage.show();
  const [title,body]=stage.content();
  assert.equal(title,'Đại thắng!');
  for(const part of ['10/10','12:34','612','62%','Kỷ lục mới!'])assert.ok(body.includes(part),part);
  assert.deepEqual(stored(),{won:true,best:{wave:10,time:754,hall:.625}});
  // A worse battle afterwards changes no record.
  Object.assign(f.game.siege,{phase:'lost',wave:4,result:{won:false,wave:4,waves:10,time:200,kills:90,hall:0}});
  stage.event({type:'lost'});stage.show();
  assert.equal(stage.content()[0],'Đại Đường thất thủ');
  assert.doesNotMatch(html(stage),/Kỷ lục mới/);
  assert.equal(stored().best.wave,10);
  assert.equal(stored().won,true);
  for(const act of ['again','choose','resume'])assert.equal(acts(html(stage),act).length,1,act);
});

test('the skills panel has five places for points and two skills that grow by themselves',()=>{
  const kit=kitOf(5,'one',{points:2,ranks:{main1:5,main2:2,main3:0,main4:0,inner:1}});
  const f=field({kit}),{stage,hero,log}=f;
  hero.level=7;hero.ranks=[2,1,1,1];
  const told=[];
  const body=stage.arts((id,rank)=>{told.push([id,rank]);return 'does '+id+' at '+rank});
  // By opening level, with the adventure's rank behind each battle rank.
  assert.deepEqual(told,[[19,20],[20,3],[22,1],[21,1],[24,1]]);
  const plus=['main1','main2','inner','main3','main4'].map(place=>acts(body,'rank.'+place)[0]);
  assert.deepEqual(plus.map(a=>/disabled/.test(a)),[true,false,false,true,true],'full, open, open, closed, closed');
  assert.match(body,/Điểm còn: 2/);
  assert.match(body,/Vô Ngã Vô Kiếm 5\/5/);
  assert.match(body,/Cấp 8<\/button>/);
  assert.equal(body.match(/tự lớn theo cấp/g).length,2);
  assert.match(body,/Kiếm Khí Tung Hoành 0\/5/);
  assert.match(body,/Kiếm Khí 2\/5/);
  assert.match(body,/CD 14s · 50 nội lực/);
  stage.act('rank.main2');stage.act('auto');
  assert.deepEqual(log.sent,[{type:'siege',what:'rank',place:'main2'},{type:'siege',what:'autorank',on:true}]);
  assert.deepEqual(log.panels,['skills','skills'],'drawn anew, as siege commands redraw nothing');
  kit.points=0;kit.auto=true;
  const spent=stage.arts(()=>'');
  assert.ok(['main1','main2','inner'].every(place=>/disabled/.test(acts(spent,'rank.'+place)[0])));
  assert.match(spent,/Tự cộng: BẬT/);
});

test('elite and boss are announced, and the boss bar follows him',()=>{
  Object.assign(VK.monsters,{
    'war-general':{...VK.monsters['war-general'],name:['Phản Tướng','War general'],elite:true},
    overlord:{...VK.monsters.overlord,name:['Thiết Giáp Bá Vương','Ironclad Overlord'],hp:12000,boss:true}});
  const part=()=>({style:{},textContent:''});
  const bar={hidden:true,iron:false,children:[part(),part(),{firstChild:part(),lastChild:part()}],
    classList:{add(){},toggle(_,on){bar.iron=on}}};
  const f=field({add:code=>code.includes('st-boss')?bar:null}),{stage,log,game}=f;
  assert.equal(stage.event({type:'wave',kinds:{bandit:50,'war-general':1}}),false,'the wave keeps its own message');
  assert.match(log.notes.at(-1)[0],/Phản Tướng/);
  log.notes.length=0;
  stage.event({type:'wave',kinds:{bandit:20}});
  assert.equal(log.notes.length,0);
  assert.equal(stage.event({type:'boss',id:7,kind:'overlord'}),true);
  assert.match(log.notes.at(-1)[0],/Thiết Giáp Bá Vương/);
  game.siege.boss={kind:'overlord',hp:3000,max:12000,iron:0};
  stage.sync();
  const [name,mark,health]=bar.children;
  assert.deepEqual([bar.hidden,name.textContent,mark.textContent,health.firstChild.style.width,health.lastChild.textContent,bar.iron],
    [false,'Thiết Giáp Bá Vương','','25%','3000 / 12000',false]);
  game.siege.boss.iron=4;stage.sync();
  assert.deepEqual([mark.textContent,bar.iron],['Thiết Thân',true]);
  game.siege.boss=null;stage.sync();
  assert.equal(bar.hidden,true);
  assert.equal(stage.event({type:'prep',n:2,time:30}),true);
  assert.equal(stage.event({type:'edged',n:1}),false,'the game still plays its sound');
});

test('the battle bar counts down to the next wave',()=>{
  const {countdown,waveStatus}=VK.siegeTools;
  assert.equal(countdown({phase:'ready',wave:0,prep:30}),0,'the first wave waits to be called');
  assert.equal(countdown({phase:'ready',wave:3,prep:26.2}),27);
  assert.equal(countdown({phase:'fight',wave:3,prep:5}),0);
  assert.equal(countdown({phase:'ready',wave:3}),0);
  assert.deepEqual(waveStatus({phase:'ready',wave:1,prep:30,left:0,alive:0}),['Còn 30 giây','Next in 30 s']);
});

test('a fifth skill slot fits the desktop bar and leaves the four-slot bar as it was',()=>{
  const slots=['s0','s1','s2','s3','s4','potion','elixir','auto'];
  for(const [w,h] of [[935,590],[1280,720],[1920,1080]]) {
    const four=VK.layout(w,h),five=VK.layout(w,h,undefined,true);
    assert.deepEqual(VK.layout(w,h,undefined,false),four);
    assert.equal(four.s4,undefined);
    let edge=five.log[0]+five.log[2];
    for(const id of slots) {
      const [x,,width]=five[id];
      assert.ok(x-13>=edge-13&&x>=edge,id+' clear of what stands before it at '+w);
      edge=x+width;
    }
    assert.ok(five.s0[0]-13>=five.log[0]+five.log[2],'the journal ends before the bar at '+w);
    assert.ok(edge<five.mini[0],'and the bar before the map');
  }
});

test('a battle hero has an experience bar of his own, the adventure keeps its own',()=>{
  const p=VK.newHero();p.xp=10;
  assert.deepEqual(VK.experience(p),{value:10,total:VK.need(1)});
  p.kit=kitOf(1,'spear');
  assert.deepEqual(VK.experience(p),{value:30,total:120});
  p.level=20;
  assert.deepEqual(VK.experience(p),{value:1,total:1,full:true});
});

test('the weapon row offers the next step, or says why it cannot be bought',()=>{
  const {sharpen}=VK.buildTools,prices=[200,300,400,500,600],hero=edge=>({kit:{},edge});
  assert.equal(sharpen({},1000,'ready',prices),null,'only for a battle hero');
  assert.equal(sharpen(hero(),1000,'ready',undefined),null);
  assert.deepEqual(sharpen(hero(),200,'fight',prices),{step:0,of:5,price:200,why:null});
  assert.equal(sharpen(hero(2),399,'ready',prices).why[1],'Not enough silver');
  assert.equal(sharpen(hero(2),900,'lost',prices).why[1],'The battle is over');
  assert.deepEqual(sharpen(hero(5),9999,'ready',prices).why,['Đã tối đa','Fully improved']);
});

test('the boss bar marks the phases, shows the cast, and the end of the world warns at the edges',()=>{
  VK.monsters['demon-emperor']={name:['Vô Thiên Ma Đế','Demon Emperor'],hp:20000,boss:true,phases:[.7,.3]};
  const part=()=>({style:{},textContent:'',hidden:false});
  const marks=[part(),part()],health={firstChild:part(),lastChild:part(),querySelectorAll:()=>marks};
  const cast={hidden:true,firstChild:part(),lastChild:part()},doom=part();
  const bar={hidden:true,children:[part(),part(),health,cast],classList:{add(){},toggle(){}}};
  const f=field({add:code=>code.includes('st-boss')?bar:code.includes('st-doom')?doom:null}),{stage,log,game}=f;
  const m={kind:'demon-emperor',hp:6000,max:20000};
  game.siege.boss=m;game.enemies=[m];
  stage.sync();
  assert.deepEqual([marks.map(u=>u.style.left),marks.map(u=>u.hidden),cast.hidden,doom.hidden],[['70%','30%'],[false,false],true,true]);
  m.casting={doom:true,name:['Thiên Địa Diệt Tuyệt','Heaven and Earth Annihilation'],guard:600,max:1500,left:6.2,time:8};
  assert.equal(stage.event({type:'ma-doom',id:1,time:8}),true);
  assert.deepEqual([cast.hidden,cast.firstChild.style.width,doom.hidden],[false,'60%',false]);
  assert.match(cast.lastChild.textContent,/Thiên Địa Diệt Tuyệt.*60%/);
  assert.match(doom.textContent,/7 giây/);
  m.casting=null;stage.sync();
  assert.deepEqual([cast.hidden,doom.hidden],[true,true]);
  assert.equal(stage.event({type:'phase',id:1,kind:'demon-emperor',n:2}),true);
  assert.match(log.notes.at(-1)[0],/Vô Thiên Ma Đế hiện sáu tay/);
  stage.event({type:'phase',id:2,kind:'patriarch',n:2});
  assert.match(log.notes.at(-1)[0],/Huyết Ma Lão Tổ/);
  stage.event({type:'boss',id:3,kind:'nine-tails'});
  assert.match(log.notes.at(-2)[0],/Cửu Vĩ Yêu Hồ/);
  assert.match(log.notes.at(-1)[0],/Mê hoặc/);
});
