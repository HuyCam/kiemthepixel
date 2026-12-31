'use strict';
// The run of Thiếu Lâm with his staff in both hands (assets/monkrun.png), seen in the battle. There is no
// browser here: every canvas call is accepted and recorded, as in monk-stance-view.test.js.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const zlib=require('node:zlib');

const drawn=[];
function canvas(width=0,height=0) {
  const c={width,height};
  const g=new Proxy({canvas:c,globalAlpha:1},{
    set:(o,k,v)=>{o[k]=v;return true},
    get:(o,key)=>key in o?o[key]
      :key==='createImageData'||key==='getImageData'?(...a)=>({data:new Uint8ClampedArray(4*a.at(-2)*a.at(-1))})
      :/^create.*Gradient$/.test(key)?()=>({addColorStop(){}})
      :(...a)=>{drawn.push({c,key,a})}
  });
  c.getContext=()=>g;
  c.toDataURL=()=>'data:';
  return c;
}
globalThis.document={createElement:()=>canvas()};
let clock=1000;
performance.now=()=>clock;
for(const file of ['world','game','paint','terrain','scenery','atlas','aura','flame','king','dragon','sword',
  'sects/registry','sects/monk','sects/duke','sects/lotus','sects/venom','sects/frost','icons','view',
  'maps/gates','siege/units','siege/heroes','siege/spells','siege/kits/monk','siege/defense','siege/siege',
  'siege/catalog','siege/training','siege/kits/monk-art'])
  require('../../offline/src/'+file+'.js');
const {VK}=globalThis;
const {sheet}=VK.monkRun,[W,H]=sheet.cell,[FX,FY]=sheet.foot,COLUMNS=sheet.columns;
const load=()=>VK.loadArt(async id=>({width:4096,height:4096,id}));
const file=path.resolve(__dirname,'../../offline/assets/monkrun.png');
const HERO=new Set(['monk','monkrun','monkstance']);

function battle() {
  const game=new VK.Game(5,VK.maps.gates,{roads:1}),p=game.add('solo',VK.training.hero());
  game.command(p,{type:'siege',what:'begin',school:6,set:'bell',roads:1});
  VK.battle.master(p);
  game.frozen=true;game.events.length=0;
  const world=canvas(),view=new VK.View(world,canvas(),canvas(300,94),VK.maps.gates);
  view.siege=game.siege;view.resize(1200,800);view.look(p.x,p.y);
  // One step of the rules and one frame of the picture: the one drawing of the hero.
  const tick=(moving)=>{
    game.step();clock+=50;
    for(const e of game.events)view.event(e);
    game.events.length=0;
    p.moving=moving;
    const from=drawn.length;
    view.draw(clock/1000,p,game.enemies,0);
    const own=drawn.slice(from).filter(o=>o.c===world&&o.key==='drawImage'&&HERO.has(o.a[0]?.id));
    assert.equal(own.length,1,'the hero is drawn once');
    const [img,sx,sy,w,h,dx,dy]=own[0].a;
    if(img.id==='monkrun')assert.deepEqual([w,h,dx,dy],[W,H,-FX,-FY]);
    return {sheet:img.id,column:sx/w,row:sy/h};
  };
  const run=(seconds,moving=true)=>Array.from({length:Math.round(seconds*20)},()=>tick(moving));
  const cast=i=>{
    p.cd=p.cd.map(()=>0);p.attack=0;p.mp=VK.stats(p).mp;
    game.command(p,{type:'skill',i:[40,90,42,92,91].indexOf(i)});
  };
  return {game,p,view,tick,run,cast};
}

test('without the sheet he runs as before',async()=>{
  await load();
  assert.equal(VK.art.has('monkrun'),false);
  const b=battle();
  assert.ok(b.run(.5).every(f=>f.sheet==='monk'&&f.column>=8&&f.column<16));
});

test('with it he runs with the new frames in all eight directions, and stands as before',async()=>{
  VK.monkStance.register();VK.monkRun.register();await load();
  const b=battle();
  // The row of each heading, clockwise from east, as in monk.png.
  const rows=[2,1,0,1,2,4,3,4];
  for(let way=0;way<8;way++) {
    b.view.headings.set(b.p.id,way);
    b.tick(true);
    b.view.headings.set(b.p.id,way);
    const frames=b.run(.7);
    assert.ok(frames.every(f=>f.sheet==='monkrun'),'heading '+way);
    assert.equal(new Set(frames.map(f=>f.column)).size,COLUMNS,'the whole loop, heading '+way);
    assert.ok(frames.every(f=>f.row===rows[way]),'row of heading '+way+': '+frames.map(f=>f.row));
  }
  assert.ok(b.run(.3,false).every(f=>f.sheet==='monk'&&f.column<8));
});

test('the run gives way to the stance of a skill and to a swing of the staff',async()=>{
  await load();
  const b=battle();b.run(.2);
  b.cast(92);
  assert.ok(b.run(.3).every(f=>f.sheet==='monkstance'));
  // A step lets the stance go after a while, and he runs again.
  assert.equal(b.run(1.5).at(-1).sheet,'monkrun');
  b.p.attack=0;b.p.cd[0]=0;
  b.p.attack=.3;
  assert.equal(b.tick(true).sheet,'monk');
});

test('the sheet fits its frames: five directions, eight columns, nothing against an edge',()=>{
  const png=fs.readFileSync(file);
  const width=png.readUInt32BE(16),height=png.readUInt32BE(20);
  assert.deepEqual([width,height],[COLUMNS*W,5*H]);
  assert.deepEqual([png[24],png[25]],[8,6],'8 bit RGBA');
  const chunks=[];
  for(let i=8;i<png.length;i+=12+png.readUInt32BE(i))
    if(png.toString('ascii',i+4,i+8)==='IDAT')chunks.push(png.subarray(i+8,i+8+png.readUInt32BE(i)));
  const raw=zlib.inflateSync(Buffer.concat(chunks)),line=width*4;
  const rows=Array.from({length:height},(_,y)=>{
    assert.equal(raw[y*(line+1)],0,'pack.py writes unfiltered lines');
    return raw.subarray(y*(line+1)+1,(y+1)*(line+1));
  });
  for(let row=0;row<5;row++)for(let column=0;column<COLUMNS;column++) {
    let dots=0,lowest=0;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++) {
      const alpha=rows[row*H+y][(column*W+x)*4+3];
      assert.ok(alpha===0||alpha===255,'hard edges');
      if(!alpha)continue;
      dots++;lowest=Math.max(lowest,y);
      assert.ok(x>0&&y>0&&x<W-1&&y<H-1,'cell '+row+','+column+' touches its edge');
    }
    // A whole man, on or just over the foot point.
    assert.ok(dots>600&&lowest-FY>=-6&&lowest-FY<=4,'cell '+row+','+column+' '+dots+' '+(lowest-FY));
  }
});
