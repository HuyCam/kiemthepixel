'use strict';
// The stances Thiếu Lâm takes when he casts a skill (assets/monkstance.png), seen in real casts of the
// battle. There is no browser here: every canvas call is accepted and recorded, as in monk-view.test.js.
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
// The pictures keep time by the clock; here it moves only with the steps of the rules.
let clock=1000;
performance.now=()=>clock;
for(const file of ['world','game','paint','terrain','scenery','atlas','aura','flame','king','dragon','sword',
  'sects/registry','sects/monk','sects/duke','sects/lotus','sects/venom','sects/frost','icons','view',
  'maps/gates','siege/units','siege/heroes','siege/spells','siege/kits/monk','siege/defense','siege/siege',
  'siege/catalog','siege/training','siege/kits/monk-art'])
  require('../../offline/src/'+file+'.js');
const {VK}=globalThis;
const {sheet}=VK.monkStance,[W,H]=sheet.cell,[FX,FY]=sheet.foot,COLUMNS=sheet.columns;
const load=()=>VK.loadArt(async id=>({width:4096,height:4096,id}));
const file=path.resolve(__dirname,'../../offline/assets/monkstance.png');

function battle() {
  const game=new VK.Game(5,VK.maps.gates,{roads:1}),p=game.add('solo',VK.training.hero());
  game.command(p,{type:'siege',what:'begin',school:6,set:'bell',roads:1});
  VK.battle.master(p);
  game.frozen=true;game.events.length=0;
  const world=canvas(),view=new VK.View(world,canvas(),canvas(300,94),VK.maps.gates);
  view.siege=game.siege;view.resize(1200,800);view.look(p.x,p.y);
  // A foe to the east of him.
  const foe=game.spawn('bandit',{x:p.x+60,y:p.y},{behavior:'hold',max:1e6,once:true});
  const events=[];
  // One step of the rules, its events to the view, and one frame: which cell of which sheet he is.
  const tick=()=>{
    game.step();clock+=50;
    for(const e of game.events){events.push(e);view.event(e)}
    game.events.length=0;
    const from=drawn.length;
    view.draw(clock/1000,p,game.enemies,0);
    const frames=drawn.slice(from).filter(o=>o.c===world&&o.key==='drawImage');
    const stance=frames.filter(o=>o.a[0]?.id==='monkstance'),staff=frames.filter(o=>o.a[0]?.id==='monk');
    const spin=frames.filter(o=>o.a[0]?.id==='monkspin');
    const trails=frames.filter(o=>o.a[0]?.id==='monkfx').map(o=>o.a.slice(1));
    assert.equal(stance.length+staff.length+spin.length,1,'the hero is drawn once');
    if(spin.length) {
      const [,sx,sy,w,h,x,y]=spin[0].a;
      assert.deepEqual([w,h,x,y],[112,84,-56,-79]);
      return {column:null,spin:sx/112+sy/84*10,trails};
    }
    if(staff.length)return {column:null,trails};
    const [,sx,sy,w,h,dx,dy]=stance[0].a;
    assert.deepEqual([w,h,dx,dy],[W,H,-FX,-FY]);
    return {column:sx/W,row:sy/H};
  };
  const run=seconds=>Array.from({length:Math.round(seconds*20)},tick);
  // Casts the skill with id `i` from its key: Q, W, E, R and C.
  const cast=i=>{
    p.cd=p.cd.map(()=>0);p.attack=0;p.mp=VK.stats(p).mp;
    game.command(p,{type:'skill',i:[40,90,42,92,91].indexOf(i)});
  };
  return {game,p,view,foe,events,tick,run,cast};
}
// The columns of the sheet he was drawn in, without the frames of the staff sheet.
const columns=frames=>frames.map(f=>f.column).filter(c=>c!==null);

test('without the sheet he casts with the staff as before, and draws nothing of it',async()=>{
  await load();
  assert.equal(VK.art.has('monkstance'),false);
  const b=battle();
  for(const i of [91,92,42,90]) {
    b.cast(i);
    assert.deepEqual(columns(b.run(1.5)),[],'skill '+i);
  }
});

test('the roar, the palm, the bell and the great blow each put him in a stance that can be seen',async()=>{
  VK.monkStance.register();await load();
  for(const [i,base,least] of [[91,sheet.roar,1],[92,sheet.palm,1.1],[90,sheet.palm,.75],[42,sheet.palm,.85]]) {
    const b=battle();b.run(.2);
    b.cast(i);
    const frames=b.run(1.6),own=columns(frames);
    assert.equal(b.events.filter(e=>e.type==='cast'&&e.i===i).length,1,'cast '+i);
    // From the first frame, for at least `least` seconds, then he stands again.
    assert.ok(frames[0].column!==null&&own.length>=least*20,i+' was seen for '+own.length+' frames');
    assert.ok(own.every(c=>c>=base&&c<base+5),i+' '+own);
    assert.equal(own[0],base,'it begins with the wind-up');
    assert.ok(own.includes(base+3),'and holds the stance');
    assert.equal(frames.at(-1).column,null);
    // Facing his foe to the east: the third row. The bell has no foe to face, only east or west.
    assert.ok(frames.filter(f=>f.column!==null).every(f=>f.row===2),'row of '+i);
  }
});

test('the basic staff attack and the spinning staff stay as they were',async()=>{
  await load();
  const b=battle();b.run(.2);
  b.cast(40);
  assert.deepEqual(columns(b.run(1.2)),[]);
  b.p.attack=0;b.p.cd[0]=0;
  assert.ok(b.game.use(b.p,0));
  assert.deepEqual(columns(b.run(.5)),[]);
  assert.ok(b.events.some(e=>e.type==='cast'&&e.i===0),'the basic attack was cast');
});

test('a step or a basic swing cuts a stance short only after half a second',async()=>{
  await load();
  for(const cut of ['step','swing']) {
    const b=battle();b.run(.2);
    b.cast(92);
    const first=columns(b.run(.2));
    const interrupt=()=>{
      if(cut==='step')b.p.moving=true;
      else b.game.events.push({type:'cast',sect:'monk',school:6,id:b.p.id,x:b.p.x,y:b.p.y,i:0,k:-1,angle:0});
    };
    // From a quarter of a second on, at every step: after the rules, which set `moving`, and before the picture.
    const step=b.game.step.bind(b.game);
    b.game.step=()=>{step();interrupt()};
    const early=b.run(.3),late=b.run(.3);
    assert.equal(first.length,4,cut);
    assert.equal(columns(early).length,early.length,cut+': still standing fast');
    assert.equal(late.at(-1).column,null,cut+': let go');
  }
});

test('the sheet fits its frames: five directions, ten columns, nothing against an edge',()=>{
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
    // A whole man, standing on the foot point.
    assert.ok(dots>600&&Math.abs(lowest-FY)<=3,'cell '+row+','+column+' '+dots+' '+lowest);
  }
});


test('the Raksha staff uses new body poses with the exact original effects and five hits',async()=>{
  await load();
  const start=clock,original=battle();original.run(.2);original.cast(40);
  const baseline=original.run(1.2);
  assert.ok(baseline.some(f=>f.trails.length>0));
  VK.monkSpin.register();await load();
  clock=start;
  const b=battle();b.run(.2);b.cast(40);
  const frames=b.run(1.2),turn=frames.filter(f=>f.spin!==undefined);
  assert.ok(turn.length>=12);
  assert.ok(turn.every((frame,i)=>!i||frame.spin>turn[i-1].spin));
  const blows=scene=>scene.events.filter(e=>e.type==='blow'&&e.i===40).map(e=>e.n);
  assert.deepEqual(blows(b),[0,1,2,3,4]);
  assert.deepEqual(blows(b),blows(original));
  assert.deepEqual(frames.map(f=>f.trails),baseline.map(f=>f.trails));
});
