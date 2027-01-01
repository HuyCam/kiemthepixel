'use strict';
// A small three-road field for tests that still check sharing, closed roads and walks between roads.
require('../src/world.js');
(() => {
  const {makeMap}=VK;
  const bounds={left:0,right:4800,top:0,bottom:1500};
  const court={left:105,right:620,top:90,bottom:1410},half=80,end=4720;
  const hall={x:355,y:750,rx:116,ry:29,hp:5000};
  const across=y=>y<=500?Math.abs(y-250)<=half:y<1000?Math.abs(y-750)<=half:Math.abs(y-1250)<=half;
  const land=(x,y)=>x>=court.left&&(x<=court.right&&y>=court.top&&y<=court.bottom||x<=end&&across(y));
  const offset=k=>(k-3.5)*half/4,east=4650,posts=[1000,1700,2400];
  const roads=[
    {id:'upper',name:['Đường trên','Upper road'],y:250,entry:{x:east,y:250},posts,half,
      track(k){const o=offset(k),x=172+o*.3,y=750-o*.34;return [[east,250+o],[x,250+o],[x,y],[hall.x-hall.rx-14,y]]}},
    {id:'middle',name:['Đường giữa','Middle road'],y:750,entry:{x:east,y:750},posts,half,
      track(k){const o=offset(k);return [[east,750+o],[610,750+o],[hall.x+hall.rx+14,750+o*.34]]}},
    {id:'lower',name:['Đường dưới','Lower road'],y:1250,entry:{x:east,y:1250},posts,half,
      track(k){const o=offset(k),x=355-o*.7;return [[east,1250+o],[x,1250+o],[x,hall.y+hall.ry+16]]}}
  ];
  VK.maps.three=makeMap({id:'three',bounds,start:{x:540,y:780},
    props:[{type:'hall',x:355,y:775,w:112,h:50,scale:1.8,variant:0,seed:4}],
    land,free:true,quests:false,wide:true,peaceful:()=>false,
    heals:(x,y)=>Math.hypot(x-hall.x,y-hall.y)<=230,
    siege:{hall,roads,waves:10}});
})();
