'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const images=[];
globalThis.VK={
  rng:seed=>()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  },
  surface:(w,h)=>{
    const drawn=[];
    return {
      canvas:{width:w,height:h,drawn},
      scale(){},translate(){},save(){},restore(){},fillRect(){},
      drawImage:(...args)=>drawn.push(args)
    };
  }
};
globalThis.Image=class {
  complete=true;
  naturalWidth=0;
  naturalHeight=0;
  constructor(){images.push(this)}
};

require('../../offline/src/maps/road-curbs.js');

const road={y:750,half:80};
const props=[];
const grassDraw=args=>args[2]===76&&args[1]<380;
function paint() {
  return VK.roadCurbs.paint({width:200,height:80},900,640,road,props,634,4722);
}

test('curb grass stays in the cached paint until the wind sheet loads',()=>{
  const {roadCurbs}=VK;
  roadCurbs.load('curbs');
  images[0].naturalWidth=456;images[0].naturalHeight=152;images[0].onload();
  const still=paint();
  assert.ok(still.drawn.some(grassDraw),'still tufts are painted with the stones');
  roadCurbs.loadWind('wind');
  const wind=images.at(-1);
  assert.equal(paint().drawn.filter(grassDraw).length,still.drawn.filter(grassDraw).length,
    'a missing wind sheet keeps the still tufts');
  wind.naturalWidth=512;wind.naturalHeight=320;wind.onload();
  assert.equal(paint().drawn.filter(grassDraw).length,0);
});

test('a brief grass gust reaches the southeast first and never mirrors the tufts',()=>{
  const {roadCurbs}=VK,drawn=[];
  const g={save(){},restore(){},drawImage:(...args)=>drawn.push(args)};
  const place={siege:{roads:[{},road]}};
  paint();
  const wind=images.find(image=>image.naturalWidth===512);
  const tufts=t=>{
    drawn.length=0;
    roadCurbs.draw(g,place,860,620,280,220,t);
    return drawn.filter(args=>args[0]===wind);
  };
  const rest=tufts(0);
  assert.ok(rest.length);
  assert.ok(rest.every(args=>args[3]===64&&args[4]===64&&args[7]>0&&args[8]>0));
  const ordered=[...rest].sort((a,b)=>a[5]+a[6]-b[5]-b[6]);
  const nw=ordered[0],se=ordered.find(tuft=>tuft[5]+tuft[6]-nw[5]-nw[6]>40&&tuft[5]+tuft[6]-nw[5]-nw[6]<200);
  assert.ok(se,'two nearby tufts');
  const gust=((.4-(se[5]+se[6])*.007)%7.5+7.5)%7.5;
  const later=tufts(gust);
  const seNow=later.find(args=>args[5]===se[5]&&args[6]===se[6]);
  const nwNow=later.find(args=>args[5]===nw[5]&&args[6]===nw[6]);
  assert.ok(seNow[1]>nwNow[1],'southeast tuft is further into the gust');
  const next=tufts(gust+.25).find(args=>args[5]===se[5]&&args[6]===se[6]);
  assert.notEqual(next[1],seNow[1]);
  assert.deepEqual(next.slice(5),seNow.slice(5),'keep the tuft on the same anchor');
});
