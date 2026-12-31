import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// The raider pictures on a canvas that only records what is cut from the sheet.
function load() {
  const cuts=[],sheets={};
  const VK={art:{pose:{},sheet:(id,rects)=>{sheets[id]=rects[id]},image:id=>({width:sheets[id][2],height:96})},
    surface:()=>({translate(){},scale(){},drawImage(){},canvas:'mirror'}),pen:()=>({box(){}}),
    sheets:{},monsters:{},stageArt:{floor(){}},siegeArt:{raider(){},marks(){}}};
  for(const id of ['raiderBandit','raiderRunner','raiderBreaker','raiderShield','raiderArcher','raiderDrummer'])VK.sheets[id]=id;
  new Function('VK',readFileSync(new URL('../../offline/src/siege/draw-raiders.js',import.meta.url),'utf8'))(VK);
  const g={globalAlpha:1,drawImage:(image,sx)=>cuts.push({image,sx})};
  const draw=(u,t=0)=>{cuts.length=0;VK.siegeArt.raider({now:t},g,'',u,t,u.x,u.y);return cuts[0]};
  return {VK,draw,sheets};
}
const runner=more=>({kind:'runner',id:5,hp:10,x:0,y:0,face:-1,moving:true,cd:0,...more});

test('the runner sheet has four running frames, a blow and a fall', () => {
  const {sheets}=load();
  assert.equal(sheets.raiderRunner[2],6*48);
  assert.equal(sheets.raiderBandit[2],4*48);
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
