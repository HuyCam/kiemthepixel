'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const net=require('node:net');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');

const freePort=()=>new Promise(resolve=>{
  const probe=net.createServer().listen(0,'127.0.0.1',()=>{
    const {port}=probe.address();probe.close(()=>resolve(port));
  });
});
async function start(t) {
  process.env.PORT=String(await freePort());
  delete process.env.HOST;
  const {createServer}=await import('vite');
  const vite=await createServer({configFile:path.join(root,'vite.config.mjs'),logLevel:'silent'});
  await vite.listen();
  t.after(()=>vite.close());
  return 'http://127.0.0.1:'+process.env.PORT;
}

test('Vite serves the illustrated client and every sprite sheet',{timeout:20000},async t=>{
  const base=await start(t);
  assert.match(await (await fetch(base)).text(),/main\.js/);
  for(const id of ['cast','places','garden','moves','extras','general','ember','palm','sage','dragon','fire','aura','demon','skyspear','heaven','army','guard','kingfx','flamefx','palmfx','swordfx']){
    const file=path.join(root,'offline/assets',id+'.png');
    const res=await fetch(base+'/@fs'+file);
    assert.equal(res.status,200);
    assert.ok(fs.readFileSync(file).equals(Buffer.from(await res.arrayBuffer())),id);
  }
  assert.notEqual((await fetch(base+'/@fs'+path.join(root,'server.js'))).status,200);
});

test('every discipline has a sprite',()=>{
  const view=fs.readFileSync(path.join(root,'offline/src/view.js'),'utf8');
  const rule=view.match(/const costume=(.*?);/)[1];
  const costume=new Function('u','type','return '+rule);
  globalThis.VK??={};
  require('../../offline/src/world.js');
  VK.surface=()=>({});
  require('../../offline/src/atlas.js');
  for(const school of [0,1,2,3,4,5])assert.ok(VK.art.pose[costume({school},'hero')],'school '+school);
});

test('spear, palm and sword heroes turn to all eight directions and mirror only the missing three',()=>{
  const {art}=VK,eighth=Math.PI/4;
  for(let i=-4;i<=4;i++)assert.equal(art.heading(i*eighth),(i+8)%8);
  // Small wobbles around a halfway line keep the previous heading.
  assert.equal(art.heading(.55*eighth,0),0);
  assert.equal(art.heading(-.55*eighth,0),0);
  assert.equal(art.heading(.7*eighth,0),1);
  const drawn=(key,w,h,way)=>{
    const calls=[];
    const g={save(){},restore(){},translate(){},scale(x){calls.push(Math.sign(x))},
      drawImage(img,x,y){calls.push(x/w,y/h)}};
    art.figure(g,key,{face:1},0,0,0,{angle:0,f:.6},way);
    return calls;
  };
  return VK.loadArt(async()=>({})).then(()=>{
    const views=[0,1,2,3,4,5,6,7].map(way=>drawn('spear',86,83,way));
    assert.equal(new Set(views.map(String)).size,8);
    assert.deepEqual(views.map(v=>v[0]),[1,-1,1,1,-1,-1,1,1]);
    assert.ok(views.every(v=>v[1]===17));
    const flame=[0,1,2,3,4,5,6,7].map(way=>drawn('flame',84,89,way));
    assert.equal(new Set(flame.map(String)).size,8);
    assert.deepEqual(flame.map(v=>v[0]),[-1,1,1,-1,1,1,1,-1]);
    assert.ok(flame.every(v=>v[1]===19));
    const palm=[0,1,2,3,4,5,6,7].map(way=>drawn('palm',61,73,way));
    assert.equal(new Set(palm.map(String)).size,8);
    assert.deepEqual(palm.map(v=>v[0]),[1,1,1,-1,-1,1,1,-1]);
    assert.ok(palm.every(v=>v[1]===19));
    const sage=[0,1,2,3,4,5,6,7].map(way=>drawn('sage',78,87,way));
    assert.equal(new Set(sage.map(String)).size,8);
    assert.deepEqual(sage.map(v=>v[0]),[1,1,1,-1,-1,1,1,-1]);
    assert.ok(sage.every(v=>v[1]===19));
    // Its cells fill the sheet, and the foot stands on the spot.
    const png=fs.readFileSync(path.join(root,'offline/assets/sage.png'));
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[22*78,5*87+100]);
    let foot;art.figure({save(){},restore(){},translate(){},scale(){},drawImage(...a){foot=a.slice(3)}},'sage',{face:1},0,0,0);
    assert.deepEqual(foot,[78,87,-39,-74,78,87]);
    // Moving always runs: six columns of its own, never the standing ones.
    const column=u=>{let c;art.figure({save(){},restore(){},translate(){},scale(){},
      drawImage(img,x){c=x/86}},'spear',{face:1,...u},.1,0,0);return c};
    assert.equal(column({moving:true}),9);
    assert.equal(column({}),0);
  });
});

const brush=()=>{
  const seen={marks:0};
  seen.g=new Proxy({},{set:()=>true,get:(_,key)=>key==='createRadialGradient'
    ?(...a)=>{assert.ok(a.every(Number.isFinite)&&a[5]>=0);return {addColorStop(){}}}
    :(...a)=>{seen.marks++;for(const n of a)if(typeof n==='number')assert.ok(Number.isFinite(n),key);
      if(key==='ellipse')assert.ok(a[2]>=0&&a[3]>=0,'negative radius')}});
  return seen;
};

test('dragon palm effects draw at every age, even a moment before the cast',()=>{
  require('../../offline/src/game.js');require('../../offline/src/paint.js');require('../../offline/src/dragon.js');
  for(const i of [0,...VK.palms.map((_,k)=>k+VK.den)].filter(i=>VK.castable(4,i))) {
    const duration=i?VK.dragon.lasts[i-VK.den]:.32,seen=brush();
    assert.ok(duration>0,'skill '+i);
    for(const angle of [0,2,3,1.6,-1.6])for(const f of [-.03,0,.05,.3,.6,1]) {
      const e={i,x:0,y:0,angle,start:10,duration,tx:40,ty:9};
      VK.dragon.ground(seen.g,10+f*duration,e);VK.dragon.draw(seen.g,10+f*duration,e);
      if(i===VK.den+1)for(const type of ['cast','launch'])for(const front of [false,true])VK.dragon.coil(seen.g,10+f*duration,0,0,{...e,type},front);
    }
    assert.ok(seen.marks>50,'skill '+i);
  }
});

test('heavenly skill effects draw at every age, even a moment before the cast',()=>{
  require('../../offline/src/game.js');require('../../offline/src/paint.js');
  require('../../offline/src/aura.js');require('../../offline/src/king.js');
  let marks=0;
  const g=new Proxy({},{set:()=>true,get:(_,key)=>key==='createRadialGradient'
    ?(...a)=>{assert.ok(a.every(Number.isFinite)&&a[5]>=0);return {addColorStop(){}}}
    :(...a)=>{marks++;for(const n of a)if(typeof n==='number')assert.ok(Number.isFinite(n),key);
      if(key==='ellipse')assert.ok(a[2]>=0&&a[3]>=0,'negative radius')}});
  VK.heaven.forEach((skill,k)=>{
    if(!VK.castable(1,k+4))return;
    const duration=VK.king.lasts[k],e={i:k+4,x:0,y:0,angle:1,start:10,duration,tx:40,ty:9,marks:[[30,4]]};
    assert.ok(duration>0,skill.name[1]);marks=0;
    for(const t of [9.97,10,10.05,10+duration/2,10+duration]){VK.king.ground(g,t,e);VK.king.draw(g,t,e);if(k===6)VK.king.host(g,t,e).forEach(o=>o.draw());if(k===0){VK.king.spirit(g,t,e);VK.king.pillars(g,t,e).forEach(o=>o.draw())}}
    assert.ok(marks>50,skill.name[1]);
  });
});

test('fire and thrust effects draw at every age and angle',()=>{
  require('../../offline/src/game.js');require('../../offline/src/paint.js');require('../../offline/src/flame.js');
  require('../../offline/src/king.js');require('../../offline/src/dragon.js');
  for(const angle of [0,1.6,3,-1.6])for(const f of [0,.1,.3,.55,.8,.999,1]) {
    const e={angle,radius:80,start:0};
    for(const show of [g=>VK.flame.thrust(g,f,1,e),g=>VK.king.thrust(g,f,1,e),g=>VK.flame.explode(g,1,e,f),
      g=>VK.flame.burning(g,f*3,0,0,22,false),g=>VK.dragon.repel(g,1,e,f),g=>VK.dragon.stunned(g,f*3,0,0,22)]) {
      const seen=brush();show(seen.g);assert.ok(seen.marks>0);
    }
  }
});

test('Wudang sword effects draw at every age and angle, even a moment before the cast',()=>{
  require('../../offline/src/game.js');require('../../offline/src/paint.js');require('../../offline/src/sword.js');
  const {sword,swords,sworn}=VK;
  const all=(g,t,e)=>{sword.ground(g,t,e);sword.pieces(g,t,e).forEach(o=>{assert.ok(Number.isFinite(o.y));o.draw()});sword.draw(g,t,e)};
  for(const i of [0,...swords.map((_,k)=>k+sworn)].filter(i=>VK.castable(5,i))) {
    const duration=i?sword.lasts[i-sworn]:sword.basic,seen=brush();
    assert.ok(duration>0,'skill '+i);
    for(const angle of [0,.8,1.6,2.4,3.1,-.8,-1.6,-2.4])for(let f=-.03;f<=1.01;f+=.04)
      all(seen.g,10+f*duration,{i,x:0,y:0,angle,start:10,duration,tx:Math.cos(angle)*90,ty:Math.sin(angle)*90});
    // A target right under the hero.
    all(seen.g,10.1,{i,x:0,y:0,angle:0,start:10,duration,tx:0,ty:0});
    assert.ok(seen.marks>50,'skill '+i);
  }
});

test('every Wudang blow is still on screen when it lands, and draws something new then',()=>{
  const {sword,swords,sworn}=VK;
  swords.forEach((skill,k)=>{
    if(!skill.hits)return;
    assert.ok(sword.lasts[k]>skill.delay+(skill.hits-1)*skill.every+.3,skill.name[1]);
    const e={i:k+sworn,x:0,y:0,angle:0,start:10,duration:sword.lasts[k],tx:90,ty:0};
    for(let n=0;n<skill.hits;n++) {
      const count=t=>{const stamps=[],old=VK.art.stamp;VK.art.stamp=(g,sheet,x,y)=>stamps.push(x+','+y);
        try{sword.ground(brush().g,t,e);sword.pieces(brush().g,t,e).forEach(o=>o.draw());sword.draw(brush().g,t,e)}finally{VK.art.stamp=old}
        return stamps.sort().join()};
      const lands=10+skill.delay+n*skill.every;
      assert.notEqual(count(lands-.06),count(lands+.02),skill.name[1]+' blow '+n);
    }
  });
});

test('the pure yang shield and the stun flash draw at every age and stop in time',()=>{
  const {sword,swords}=VK;
  for(const front of [false,true])for(let ward=swords[1].time+.05;ward>0;ward-=.05) {
    const seen=brush();
    for(const t of [1,2.3,4.7])sword.shield(seen.g,t,0,0,{ward,hp:9,hit:0},front);
    if(front)assert.ok(seen.marks>0);
  }
  for(const u of [{hp:9},{hp:9,ward:0},{hp:0,ward:5}]) {
    const seen=brush();sword.shield(seen.g,1,0,0,u,true);sword.shield(seen.g,1,0,0,u,false);assert.equal(seen.marks,0);
  }
  const flash=brush(),late=brush();
  sword.stunned(flash.g,1,0,0,22,swords[3].stun);assert.ok(flash.marks>0);
  sword.stunned(late.g,1,0,0,22,swords[3].stun/2);assert.equal(late.marks,0);
});

test('man and sword as one draws near and far in eight directions, and ends with the foe',()=>{
  require('../../offline/src/game.js');require('../../offline/src/paint.js');require('../../offline/src/sword.js');
  const {sword,swords,sworn}=VK,skill=swords[5];
  const all=(g,t,e)=>{sword.ground(g,t,e);sword.pieces(g,t,e).forEach(o=>{assert.ok(Number.isFinite(o.y));o.draw()});sword.draw(g,t,e)};
  // The pieces of the sheet drawn at `age`: the row each was cut from.
  const rows=(age,more={})=>{
    const seen=[],old=VK.art.stamp;VK.art.stamp=(g,sheet,x,y,w,h)=>{
      assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=1584&&y+h<=940,[x,y,w,h].join());seen.push(y)};
    try{all(brush().g,10+age,{i:sworn+5,x:0,y:0,angle:0,start:10,duration:sword.lasts[5],tx:90,ty:0,...more})}finally{VK.art.stamp=old}
    return seen;
  };
  for(const far of [20,60,120])for(let way=0;way<8;way++) {
    const angle=way*Math.PI/4;
    for(let age=-.03;age<=sword.lasts[5]+.02;age+=.01)rows(age,{angle,tx:Math.cos(angle)*far,ty:Math.sin(angle)*far,foe:0});
    // At each blow the streak is there, and its flash appears; the last flash is the big one.
    for(let n=0;n<skill.hits;n++) {
      const seen=rows(skill.delay+n*skill.every+.005,{angle,tx:Math.cos(angle)*far,ty:Math.sin(angle)*far});
      assert.ok(seen.includes(892),'streak '+n);assert.ok(seen.includes(n===2?780:892),'flash '+n);
    }
  }
  assert.ok(!rows(.125).includes(780));assert.ok(rows(.325).includes(780));
  // A foe that fell at the first blow gets no second or third; one that fell before, none at all.
  assert.deepEqual(rows(.33,{cut:.15}),[]);assert.deepEqual(rows(.125,{cut:0}),[]);
  assert.ok(rows(.125,{cut:.15}).length>0);assert.ok(rows(.325,{cut:.35}).includes(780));
});

test('Wudang cards go by level, and each keeps its own words, picture and buttons',()=>{
  require('../../offline/src/game.js');
  const source=fs.readFileSync(path.join(root,'web/client.js'),'utf8');
  const crown=source.match(/const crown=[\s\S]*?\.join\(''\);\n    \};|const crown=[\s\S]*?\.join\(''\);/)[0];
  const verses=source.match(/const verses=\[[\s\S]*?\n  \];/)[0];
  assert.equal(new Function('say','pct','gift','swords','stats','me',verses+'return verses.length')(),VK.swords.length);
  const draw=new Function('card','rank','say','cost','up','keys','lang','shown',crown+'return crown');
  const html=draw((pic,level,name,tag,text,meta,button,cls,dock)=>[level,name.replace(/ \d+\/\d+$/,''),pic,text,button,dock].join('|')+';',
    ()=>0,(vi,en)=>vi,()=>'',i=>'up'+i,i=>'keys'+i,0,{})('t',VK.swords,VK.sworn,VK.swords.map((_,k)=>()=>'verse'+k),'w');
  const cards=html.slice(html.indexOf('</h3>')+5).split(';').filter(Boolean).map(c=>c.split('|'));
  assert.deepEqual(cards.map(c=>Number(c[0])),[50,60,90,90,110,120]);
  assert.deepEqual(cards.map(c=>c[1]),['Vô Ngã Vô Kiếm','Thuần Dương Vô Cực','Thiên Địa Vô Cực','Nhân Kiếm Hợp Nhất','Võ Đang Cửu Dương','Vạn Kiếm Quy Tông']);
  for(const [level,name,pic,text,button,dock] of cards) {
    const k=VK.swords.findIndex(s=>s.name[0]===name);
    assert.deepEqual([pic,text,button,dock],['w'+k,'verse'+k,'up'+(VK.sworn+k),'keys'+(VK.sworn+k)]);
  }
});
