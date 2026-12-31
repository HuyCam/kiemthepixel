import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// Same fake canvas as runner-run.test.js, but the sheet row is what matters here.
function load() {
  const cuts=[],sheets={};
  const VK={art:{pose:{},sheet:(id,rects)=>{sheets[id]=rects[id]},image:id=>({width:sheets[id][2],height:96})},
    surface:()=>({translate(){},scale(){},drawImage(){},canvas:'mirror'}),pen:()=>({box(){}}),
    sheets:{},monsters:{},stageArt:{floor(){}},siegeArt:{raider(){},marks(){}}};
  for(const id of ['raiderBandit','raiderRunner','raiderBreaker','raiderShield','raiderArcher','raiderDrummer'])VK.sheets[id]=id;
  new Function('VK',readFileSync(new URL('../../offline/src/siege/draw-raiders.js',import.meta.url),'utf8'))(VK);
  const g={globalAlpha:1,drawImage:(image,sx,sy)=>cuts.push({image,sx,sy})};
  const draw=(u,t=0)=>{cuts.length=0;VK.siegeArt.raider({now:t},g,'',u,t,u.x,u.y);return cuts[0]};
  return {draw};
}

test('every shield guard is drawn from the first costume row', () => {
  const {draw}=load();
  for(let id=1;id<=80;id++) {
    const cut=draw({kind:'shield-guard',id,hp:10,x:0,y:0,face:-1,moving:true,cd:0});
    assert.equal(cut.sy,0,'id '+id);
  }
});
