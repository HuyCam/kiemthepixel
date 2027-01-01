'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const images=[],flames=[];
globalThis.VK={art:{fire:(...args)=>flames.push(args)},pen:()=>({glow(){},box(){}})};
globalThis.Image=class {
  complete=true;
  naturalWidth=0;
  constructor(){images.push(this)}
};
require('../../offline/src/siege/hall-art.js');

test('only Ba Cửa uses the optional atlas and all Hall states retain their anchor',()=>{
  const {hallArt}=VK,place={id:'gates'};
  hallArt.load('mock');
  assert.ok(!hallArt.on(place));
  images[0].naturalWidth=672;
  assert.ok(hallArt.on(place));
  assert.ok(!hallArt.on({id:'training'}));
  assert.ok(!hallArt.on({id:'ferry'}));
  const drawn=[];
  const g={drawImage:(...args)=>drawn.push(args),globalAlpha:1};
  const p={x:355,y:775};
  let anchor;
  for(const [hp,count,source] of [[5000,0,325],[2500,2,325],[1250,5,325],[0,5,0],[5000,0,325]]){
    drawn.length=flames.length=0;
    hallArt.hall({siege:{hall:{hp,max:5000}}},g,0,p);
    assert.equal(drawn.length,1);
    const [[,x,,,,...at]]=drawn;
    assert.equal(x,source);
    assert.equal(flames.length,count);
    anchor??=at;
    assert.deepEqual(at,anchor);
  }
});

test('courtyard idle clips advance with fixed world anchors and a static fallback',()=>{
  const {hallArt}=VK,drawn=[];
  const g={drawImage:(...args)=>drawn.push(args)};
  hallArt.load('base','idle');
  const idleAtlas=images.at(-1);
  const layout=[['guard',0,64],['caped-guard',64,64],['banner',128,96]];
  for(const [type,row,size] of layout) {
    const p={type,x:457,y:655};
    idleAtlas.naturalWidth=0;
    hallArt.scenery(g,0,p);
    assert.notEqual(drawn.pop()[0],idleAtlas);
    idleAtlas.naturalWidth=1536;
    hallArt.scenery(g,0,p);hallArt.scenery(g,.5,p);
    const second=drawn.pop(),first=drawn.pop();
    assert.equal(first[0],idleAtlas);
    assert.notEqual(first[1],second[1]);
    assert.deepEqual(first.slice(2),second.slice(2));
    assert.deepEqual(first.slice(2,5),[row,size,size]);
  }
  Object.assign(g,{globalAlpha:1});
  hallArt.hall({siege:{hall:{hp:5000,max:5000}}},g,0,{x:355,y:775});
  assert.deepEqual(drawn.at(-1).slice(2,5),[224,48,48]);
  assert.equal(drawn.at(-1)[0],idleAtlas);
});

test('a brief tree gust reaches the southeast first and returns to anchored resting art',()=>{
  const {hallArt}=VK,drawn=[];
  const g={drawImage:(...args)=>drawn.push(args)};
  hallArt.load('base','idle','wind');
  const windAtlas=images.at(-1);
  const nw={type:'red-maple',x:50,y:685},se={type:'twisted-pine',x:50,y:997};
  const frame=(tree,t)=>{hallArt.scenery(g,t,tree);return drawn.pop()};
  const gust=8.8-(se.x+se.y)*.007+.15;

  assert.notEqual(frame(se,gust)[0],windAtlas,'use the original art if the wind sheet is unavailable');
  windAtlas.naturalWidth=2560;
  assert.equal(frame(se,gust)[0],windAtlas);
  assert.notEqual(frame(nw,gust)[0],windAtlas);
  const start=frame(nw,gust+2.2),next=frame(nw,gust+2.5);
  assert.equal(start[0],windAtlas);
  assert.equal(next[0],windAtlas);
  assert.notEqual(start[1],next[1]);
  assert.deepEqual(start.slice(2),next.slice(2),'keep the frame on the same anchor');
  assert.notEqual(frame(nw,gust+5)[0],windAtlas,'rest between gusts');
});
