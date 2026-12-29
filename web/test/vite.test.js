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
  for(const id of ['cast','places','garden','moves','extras','general','ember','palm','dragon','fire','aura','demon','skyspear','heaven','army','guard','kingfx','flamefx','palmfx']){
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
  for(const school of [0,1,2,3,4])assert.ok(VK.art.pose[costume({school},'hero')],'school '+school);
});

test('spear and palm heroes turn to all eight directions and mirror only the missing three',()=>{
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
