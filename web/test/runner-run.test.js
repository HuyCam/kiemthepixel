import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// The raider pictures on a canvas that only records what is cut from the sheet.
function load(missing=false) {
  const cuts=[],sheets={};
  const VK={art:{pose:{},sheet:(id,rects)=>{sheets[id]=rects[id]},image:id=>({width:sheets[id][2],height:96})},
    surface:()=>({translate(){},scale(){},drawImage(){},canvas:'mirror'}),pen:()=>({box(){}}),
    sheets:{},monsters:{},stageArt:{floor(){}},siegeArt:{raider(){},marks(){}}};
  for(const id of ['raiderBandit','raiderRunner','raiderBreaker','raiderShield','raiderArcher','raiderDrummer'])VK.sheets[id]=id;
  if(missing)delete VK.sheets.raiderBandit;
  const fallback=VK.siegeArt.raider;
  new Function('VK',readFileSync(new URL('../../offline/src/siege/draw-raiders.js',import.meta.url),'utf8'))(VK);
  const g={globalAlpha:1,drawImage:(image,sx,sy)=>cuts.push({image,sx,sy,alpha:g.globalAlpha})};
  const draw=(u,t=0)=>{cuts.length=0;VK.siegeArt.raider({now:t},g,'',u,t,u.x,u.y);return cuts[0]};
  return {VK,draw,sheets,g,cuts,fallback};
}
const runner=more=>({kind:'runner',id:5,hp:10,x:0,y:0,face:-1,moving:true,cd:0,...more});

test('the runner sheet has four running frames, a blow and a fall', () => {
  const {sheets}=load();
  assert.equal(sheets.raiderRunner[2],6*48);
  assert.equal(sheets.raiderBandit[2],12*48);
});

test('the runner steps by the ground covered, not by the clock', () => {
  const {draw}=load(),u=runner();
  const first=draw(u,0).sx;
  assert.equal(draw(u,5).sx,first,'standing on the same spot, the same frame');
  const seen=[first];
  for(let i=1;i<=4;i++){u.x-=13;seen.push(draw(u,5+i).sx)}
  assert.equal(new Set(seen.slice(0,4)).size,4,'all four frames in turn');
  assert.equal(seen[4],first,'and round again');
});

test('a jump across the map is not counted as running', () => {
  const {VK,draw}=load(),u=runner();
  draw(u);u.x-=500;draw(u,1);
  assert.equal(VK.raiderArt.covered(u),0);
});

const bandit=more=>runner({kind:'bandit',id:0,...more});
test('bandits loop by distance, keep costumes, mirror and stop in ready pose',()=>{
  const {draw}=load(),rows=new Set();
  for(const face of [-1,1]) {
    const u=bandit({face}),seen=[];
    for(let i=0;i<=6;i++){
      u.x=i*8.5;
      const c=draw(u,i);
      assert.equal(c.sy,0);
      seen.push(c.sx/48);
    }
    assert.deepEqual(seen,face<0?[0,1,2,3,4,5,0]:[11,10,9,8,7,6,11]);
  }
  for(let id=0;id<8;id++){
    const u=bandit({id}),a=draw(u);rows.add(a.sy);
    u.x+=17;assert.equal(draw(u).sy,a.sy);
  }
  assert.equal(rows.size,2);
  assert.notEqual(draw(bandit()).sx,draw(bandit({id:1})).sx);
  const u=bandit();
  assert.deepEqual([0,4.25,8.5,600].map(x=>{u.x=x;return draw(u).sx}),[0,0,48,48]);
  u.moving=false;
  assert.deepEqual([1,5].map(t=>draw(u,t).sx),[288,288]);
});

for(const target of ['hero','soldier','gate','Hall'])test('bandit blow at '+target,()=>{
  const {draw}=load(),sieging=['gate','Hall'].includes(target);
  const u=bandit({moving:false,sieging,charge:sieging?0:.2,cd:sieging?.2:1.2,
    prey:target==='soldier'?1:null,at_gate:target==='gate'?1:null});
  const frame=()=>draw(u).sx/48;
  assert.equal(frame(),7);
  u.charge=0;u.cd=sieging?1.4:1;
  assert.equal(frame(),8);
  u.cd-=.16;assert.equal(frame(),9);
  u.cd-=.16;assert.equal(frame(),6);
});

test('interrupted blows do not land and fallen bandits keep facing and costume',()=>{
  const {draw,VK,g,cuts}=load();
  for(const key of ['stun','frozen','held']){
    const u=bandit({charge:.2,cd:1.2});
    assert.equal(draw(u).sx,336);
    u[key]=1;u.charge=0;assert.equal(draw(u).sx,288);
    u.hp=0;
  }
  for(const face of [-1,1]){
    const u=bandit({id:1,face,charge:.2,cd:1.2}),a=draw(u);
    u.hp=0;u.slain=true;
    const view={siege:{},camera:{x:0,y:0},canvas:{width:300,height:300}};
    const floor=t=>{cuts.length=0;VK.stageArt.floor(view,g,t,[]);return cuts[0]};
    const c=floor(0);
    assert.equal(c.sy,a.sy);assert.equal(c.image,a.image);
    assert.equal(c.sx/48,face<0?10:1);
    assert.equal(floor(.13).sx/48,face<0?11:0);
    assert.ok(Math.abs(floor(1.4).alpha-.5)<.001);
    assert.equal(floor(1.61),undefined);
  }
});
test('other sheets retain their columns and missing art preserves the fallback',()=>{
  const {VK,fallback}=load(true);
  assert.equal(VK.siegeArt.raider,fallback);
  const {sheets}=load();
  for(const id of ['Breaker','Shield','Archer','Drummer'])assert.equal(sheets['raider'+id][2],192);
});

test('the other five raiders keep their moving, waiting and attack cells',()=>{
  const {VK,draw}=load();
  VK.monsters.drummer={drum:{every:4}};
  for(const kind of ['runner','breaker','shield-guard','archer-raider','drummer']){
    const u=runner({id:0,kind});
    assert.equal(draw(u).sx,0);
    u.x=13;
    assert.equal(draw(u,.18).sx,48);
    u.moving=false;
    assert.equal(draw(u).sx,0);
    u.charge=.1;u.cd=1;u.nock=.1;u.beat=4;
    draw(u);u.charge=0;
    assert.equal(draw(u).sx,kind==='runner'?192:96);
  }
});
