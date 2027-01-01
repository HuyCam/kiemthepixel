'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../src/world.js');
require('../src/game.js');
require('../src/paint.js');
const before=JSON.stringify([VK.props,VK.spawns,VK.npcs,VK.bounds,new VK.Game(3).enemies]);
require('../src/maps/training.js');
require('../src/maps/gates.js');
// The sizes pictures are drawn at come from the drawing file itself.
require('../src/atlas.js');

const {maps,makeMap,art,Game}=VK,{gates,training}=maps;
const reach=32;
const eight=[0,1,2,3,4,5,6,7];
// From a point to the edge of the Hall's rectangle.
const edge=(h,x,y)=>Math.hypot(Math.max(0,Math.abs(x-h.x)-h.rx),Math.max(0,Math.abs(y-h.y)-h.ry));
const pairs=line=>line.slice(1).map((b,i)=>[line[i],b]);
const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const cross=([a,b],[c,d])=>turn(a,b,c)*turn(a,b,d)<=0&&turn(c,d,a)*turn(c,d,b)<=0;
// Walks the route and says where it ends.
function walk(map,from,to) {
  let at=from;
  for(const next of map.path(from,to)){assert.ok(map.visible(at,next),JSON.stringify([from,to,next]));at=next}
  return at;
}
// Paints with a canvas that keeps nothing but the pixels.
function painted(run) {
  const real=VK.surface;let data,size;
  VK.surface=(w,h)=>{
    size=[w,h];
    return {canvas:{width:w,height:h},createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(d){data=d.data}};
  };
  try{const canvas=run();assert.deepEqual([canvas.width,canvas.height],size);return data}finally{VK.surface=real}
}
const piece=(c,r)=>painted(()=>gates.pieces.paint(c,r));

test('one road, 160 wide, lies inside the smaller bounds and meets the courtyard',()=>{
  assert.deepEqual(gates.bounds,{left:0,right:4800,top:450,bottom:1050});
  assert.deepEqual(gates.siege.roads.map(r=>[r.id,r.y,r.entry.x,r.entry.y]),[['middle',750,4650,750]]);
  assert.ok(gates.free&&gates.wide&&!gates.quests&&!gates.spawns.length&&!gates.npcs.length&&!gates.peaceful(355,800));
  for(const r of gates.siege.roads)for(let x=621;x<=4720;x+=7) {
    for(const d of [-80,-40,0,40,80])assert.ok(gates.open(x,r.y+d),x+','+(r.y+d));
    assert.ok(!gates.open(x,r.y-81)&&!gates.open(x,r.y+81),r.id+x);
  }
  for(let y=450;y<=1050;y+=5)assert.ok(!gates.open(4721,y)&&!gates.open(104,y));
  for(let y=531;y<1010;y+=5)for(const x of [106,150,210,500,560,619])assert.ok(gates.open(x,y),x+','+y);
  assert.ok(!gates.open(300,500)&&!gates.open(300,1030));
  assert.ok(gates.open(gates.start.x,gates.start.y)&&gates.heals(gates.start.x,gates.start.y)&&!gates.heals(900,750));
});

for(const [name,map] of [['gates',gates],['training',training]])test('tracks of '+name+' are open ground, end at the Hall and never cross',()=>{
  const {hall,roads}=map.siege;
  assert.ok(hall.hp>0&&!map.open(hall.x,hall.y));
  // The solid ground is the rectangle raiders strike at, within the hero's own width.
  for(const s of [-1,1]) {
    assert.ok(!map.open(hall.x+s*(hall.rx-2),hall.y)&&map.open(hall.x+s*(hall.rx+3),hall.y));
    assert.ok(!map.open(hall.x,hall.y+s*(hall.ry-2))&&map.open(hall.x,hall.y+s*(hall.ry+3)));
  }
  for(const road of roads) {
    assert.ok(road.name.length===2&&map.open(road.entry.x,road.entry.y));
    const tracks=eight.map(k=>road.track(k));
    for(const line of tracks) {
      assert.equal(line[0][0],road.entry.x);
      assert.ok(Math.abs(line[0][1]-road.entry.y)<=154);
      // Raiders keep up to 6 to one side of their track.
      for(const [a,b] of pairs(line))for(const [u,v] of [[0,0],[6,0],[-6,0],[0,6],[0,-6]])
        assert.ok(map.visible({x:a[0]+u,y:a[1]+v},{x:b[0]+u,y:b[1]+v}),road.id+[a,b,u,v]);
      const [x,y]=line.at(-1);
      for(const [u,v] of [[0,0],[6,0],[-6,0],[0,6],[0,-6]])
        assert.ok(edge(hall,x+u,y+v)<=reach,road.id+' ends '+edge(hall,x+u,y+v));
    }
    for(const i of eight)for(let j=0;j<i;j++)
      for(const a of pairs(tracks[i]))for(const b of pairs(tracks[j]))assert.ok(!cross(a,b),road.id+i+j);
  }
});

test('the hero can walk from the Hall to every entry and from road to road',()=>{
  const spots=[gates.start,...gates.siege.roads.map(r=>r.entry),{x:355,y:830},{x:355,y:600},{x:2400,y:750},{x:110,y:540}];
  for(const from of spots)for(const to of spots) {
    if(from===to)continue;
    const at=walk(gates,from,to);
    assert.ok(Math.hypot(at.x-to.x,at.y-to.y)<9,JSON.stringify([from,to,at]));
  }
  // Without the courtyard no road leads to another.
  const cut=makeMap({...gates,land:(x,y)=>x>620&&gates.land(x,y)});
  const at=walk(cut,{x:3000,y:750},{x:300,y:750});
  assert.ok(at.x>=620);
});

test('a route across the map asks for little ground',()=>{
  // Counted, not timed, so a busy machine cannot fail it.
  let asked=0;
  const map=makeMap({...gates,land:(x,y)=>{asked++;return gates.land(x,y)}});
  const cost=(from,to)=>{asked=0;map.path(from,to);return asked};
  const [middle]=gates.siege.roads;
  assert.ok(cost(gates.start,middle.entry)<2e6);
  assert.ok(cost(gates.start,middle.entry)<7e5);
  assert.ok(cost(middle.entry,{x:355,y:830})<1.4e6);
});

test('an unusual grid finds its way too: odd corners, a wall with one gap',()=>{
  const map=makeMap({id:'odd',bounds:{left:-13,right:211,top:-101,bottom:90},land:(x,y)=>Math.abs(x-100)>6||y>70});
  const at=walk(map,{x:-13,y:-101},{x:211,y:-101});
  assert.ok(Math.hypot(at.x-211,at.y+101)<9);
  assert.deepEqual(map.path({x:-900,y:0},{x:0,y:0}),[]);
});

test('props block nothing but the Hall, and no picture hangs over a road or the courtyard',()=>{
  assert.deepEqual(gates.props.filter(p=>p.w).map(p=>p.type),['hall']);
  assert.ok(!gates.props.some(p=>p.type==='gate'));
  const count={};
  for(const p of gates.props) {
    count[p.type]=(count[p.type]||0)+1;
    if(p.type==='hall')continue;
    const [h,w]=p.type==='fire'?[34,40]:art.size(p);
    for(let y=p.y-h;y<=p.y;y+=4)for(let x=p.x-w/2;x<=p.x+w/2;x+=4)
      assert.ok(!gates.land(x,y),`${p.type} ${p.x},${p.y} over ${x},${y}`);
  }
  for(const type of ['pine','cedar','bamboo','willow','rock','bush','lamp','tent','fire'])assert.ok(count[type]>=(type==='fire'?4:8),type+count[type]);
  assert.ok(gates.props.length<2000);
  assert.ok(gates.props.every((p,i,all)=>!i||all[i-1].y<=p.y));
});

test('pieces cover the camera, are the same every time and join without a seam',()=>{
  const {w,h,cols,rows}=gates.pieces;
  assert.ok(gates.left<=gates.bounds.left-480&&gates.top<=gates.bounds.top-480&&gates.left+w*cols>=gates.bounds.right+480&&gates.top+h*rows>=gates.bounds.bottom+480);
  // The Hall, the strips' west end, an entry, and the woods.
  for(const [c,r] of [[1,2],[2,2],[10,1],[10,3],[0,0]]) {
    const one=piece(c,r);
    assert.equal(one.length,w*h*4);
    // A piece starting half-way must hold exactly what the two whole ones show there.
    const right=piece(c+1,r),below=piece(c,r+1),across=piece(c+.5,r),down=piece(c,r+.5);
    assert.deepEqual(piece(c,r),one);
    let wrong=0,clear=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let k=0;k<4;k++) {
      const at=(u,v)=>(v*w+u)*4+k;
      if(across[at(x,y)]!==(x<w/2?one[at(x+w/2,y)]:right[at(x-w/2,y)]))wrong++;
      if(down[at(x,y)]!==(y<h/2?one[at(x,y+h/2)]:below[at(x,y-h/2)]))wrong++;
      if(k===3&&one[at(x,y)]!==255)clear++;
    }
    assert.deepEqual([wrong,clear],[0,0],c+','+r);
  }
});

test('the ground shows where one can walk, and so does the small picture',()=>{
  const {w,h}=gates.pieces,mean=(data,width,x,y)=>{
    const sum=[0,0,0];
    for(let j=0;j<20;j++)for(let i=0;i<20;i++)for(let k=0;k<3;k++)sum[k]+=data[((y+j)*width+x+i)*4+k]/400;
    return sum;
  };
  // Around x 1000: the middle road at 700, the strip above it at 480.
  const c=3,x=1000-(gates.left+c*w),spot=y=>{const r=Math.floor((y-gates.top)/h);return mean(piece(c,r),w,x,y-gates.top-r*h)};
  const road=spot(700),strip=spot(480);
  assert.ok(road[0]>strip[0]+50&&strip[1]>strip[0],JSON.stringify([road,strip]));
  const small=painted(()=>gates.atlas()),at=(x,y)=>small[(Math.floor((y-gates.bounds.top)/4)*1200+Math.floor(x/4))*4];
  assert.equal(small.length,1200*150*4);
  assert.ok(at(2000,750)>at(2000,500)+50&&at(300,750)>at(40,750)+40);
});

test('the training ground has one road to a small Hall with room to heal beside it',()=>{
  const {hall,roads,waves}=training.siege;
  assert.deepEqual([hall.hp,waves,roads.length,roads[0].id],[1500,0,1,'road']);
  assert.ok(roads[0].entry.x>=1560&&roads[0].entry.x<=1600);
  for(const [x,y] of [[hall.x+hall.rx+20,hall.y],[hall.x,hall.y+hall.ry+30],[hall.x-hall.rx-20,hall.y]])
    assert.ok(training.open(x,y)&&training.heals(x,y),x+','+y);
  assert.ok(!training.heals(training.start.x+100,training.start.y));
});

test('loading the maps leaves the ferry alone',()=>{
  assert.equal(JSON.stringify([VK.props,VK.spawns,VK.npcs,VK.bounds,new Game(3).enemies]),before);
});

test('courtyard art stands clear of each raider track and adds no collision props',()=>{
  require('../src/siege/hall-art.js');
  const {width,height}=VK.hallArt;
  assert.ok(!training.courtyard);
  assert.ok(gates.courtyard.every(p=>!gates.props.includes(p)));
  const scenery=gates.courtyard.filter(p=>p.type!=='emblem');
  for(const y of [655,904])assert.deepEqual(scenery.filter(p=>p.type==='guard'&&p.y===y).map(p=>p.x),[457,505,580]);
  for(const p of scenery){
    const half=width(p.type)/2+(p.type==='banner'?2:0),top=p.y-height(p.type);
    for(const road of gates.siege.roads) {
      assert.ok(p.x+half<=620||p.y<=road.y-80||top>=road.y+80,p.type);
      for(const k of eight)for(const [[ax,ay],[bx,by]] of pairs(road.track(k))){
        const steps=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)));
        for(let i=0;i<=steps;i++){
          const x=ax+(bx-ax)*i/steps,y=ay+(by-ay)*i/steps;
          if(Math.abs(x-p.x)<half+6&&y>top-6&&y<p.y+6)assert.fail(p.type+' overlaps '+road.id+' track '+k);
        }
      }
    }
  }
});

test('the hero cannot walk through guards, stone lanterns or banner poles and can route around them',()=>{
  const {heroWalk}=gates,game=new Game(1,gates),hero=game.add('test');
  for(const prop of gates.courtyard) {
    const {x,y,type}=prop;
    if(!['guard','caped-guard','lantern','banner'].includes(type))continue;
    assert.ok(gates.open(x,y),type+' stays out of the combat map');
    assert.ok(!heroWalk.open(x,y),type+' blocks at its feet');
    assert.ok(heroWalk.open(x,y-16),type+' can be passed behind');

    Object.assign(hero,{x,y:y+18});
    game.command(hero,{type:'keys',x:0,y:-1});
    for(let i=0;i<8;i++)game.playerStep(hero);
    assert.ok(hero.y>=y+4&&hero.y<y+18,type+' stops keyboard movement');

    game.command(hero,{type:'walk',x,y:y-16});
    assert.ok(hero.route.length>1,type+' detours on click');
    for(let i=0;i<32&&hero.route.length;i++) {
      game.playerStep(hero);
      assert.ok(heroWalk.open(hero.x,hero.y),type+' stays outside the base during the detour');
    }
    assert.ok(VK.dist(hero,{x,y:y-16})<.3,type+' reaches the far side');
  }
  assert.equal(training.heroWalk,undefined);
});
