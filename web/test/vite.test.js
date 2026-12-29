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
  for(const id of ['cast','places','garden','moves','extras','general','ember','palm','sage','dragon','fire','aura','demon','skyspear','heaven','army','guard','kingfx','flamefx','palmfx','swordfx','avatar',
    'monk','monkfx','duke','dukefx','lotus','lotusfx','venom','venomfx','frost','frostfx']){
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
  require('../../offline/src/world.js');require('../../offline/src/game.js');require('../../offline/src/paint.js');
  VK.surface=()=>({});
  require('../../offline/src/atlas.js');
  sectFiles();
  for(const school of [0,1,2,3,4,5,6,7,8,9,10])assert.ok(VK.art.pose[costume({school},'hero')],'school '+school);
});

const keys=['monk','duke','lotus','venom','frost'];
function sectFiles() {
  require('../../offline/src/world.js');require('../../offline/src/game.js');
  require('../../offline/src/paint.js');require('../../offline/src/atlas.js');
  for(const name of ['registry',...keys])require('../../offline/src/sects/'+name+'.js');
}

test('each sect file declares its sheets, and they fit its frames and icons',()=>{
  globalThis.VK??={};sectFiles();
  const size=name=>{const png=fs.readFileSync(path.join(root,'offline/assets',name+'.png'));return [png.readUInt32BE(16),png.readUInt32BE(20)]};
  const sheets=fs.readFileSync(path.join(root,'web/sheets.js'),'utf8').match(/VK\.sheets=\{(.*)\}/)[1].split(',');
  const main=fs.readFileSync(path.join(root,'web/main.js'),'utf8');
  for(const key of keys) {
    const {hero,fx,words,lasts,gear,school}=VK.sectArt[key],[w,h]=hero.cell,[x,y,right,bottom]=hero.portrait;
    assert.equal(VK.sects[school].key,key);assert.ok(main.includes('sects/'+key+'.js'));
    assert.ok(sheets.includes(key)&&sheets.includes(key+'fx'),key);
    assert.deepEqual(size(key),hero.size,key);assert.deepEqual(size(key+'fx'),fx.size,key+'fx');
    // Five rows of frames: standing, running and the strike.
    assert.equal(hero.run.length,5);assert.equal(hero.ways.length,8);
    assert.ok(hero.ways.every(([row,side])=>row>=0&&row<5&&Math.abs(side)===1));
    assert.ok((hero.strike+(hero.beats?hero.beats.length+1:6))*w<=hero.size[0]&&5*h<=hero.size[1],key);
    assert.ok(hero.go+Math.max(...hero.run)<=hero.strike&&hero.idle<=hero.go);
    assert.ok(x>=0&&y>=0&&right<=hero.size[0]&&bottom<=hero.size[1]&&right>x&&bottom>y);
    assert.ok(fx.size[0]>=9*64&&fx.size[1]>=64,'nine icon cells');
    const skills=VK.sects[school].skills;
    assert.equal(words.length,skills.length);assert.equal(lasts.length,skills.length);assert.equal(gear.name.length,2);
  }
});

test('every sect hero shows the landing frame of the strike at every blow',()=>{
  globalThis.VK??={};sectFiles();
  for(const [school,{key,skills}] of Object.entries(VK.sects)) {
    const look=VK.sectArt[key];
    skills.forEach((skill,k)=>{
      if(!skill.power)return;
      const e={type:'cast',sect:key,school:+school,id:'p',k,angle:0,start:10};
      e.duration=look.duration(e);
      for(let n=0;n<(skill.hits||1);n++) {
        const at=(skill.delay||0)+n*(skill.every||0),f=look.pose(10+at+.001,{},[e])?.f;
        // The third of the six strike columns, still there two frames later.
        assert.ok(at+.03<e.duration,key+' '+k+' is gone before blow '+n);
        assert.ok(f>=.3&&f<.5,key+' '+k+' blow '+n+' '+f);
      }
    });
  }
});

test('every sect effect draws from the events of real casts, at every age and direction',()=>{
  globalThis.VK??={};sectFiles();
  const {Game,sects}=VK,seenTypes=new Set();
  // A cell that a sect stamps from its own sheet must lie inside the size its file declares.
  const stamp=VK.art.stamp,figure=VK.art.figure;VK.art.figure=()=>{};
  VK.art.stamp=(g,sheet,x,y,w,h,...at)=>{
    assert.ok(at.every(Number.isFinite),sheet);
    const key=keys.find(k=>sheet===k+'fx');
    if(!key)return;
    const [width,height]=VK.sectArt[key].fx.size;
    assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=width&&y+h<=height,[sheet,x,y,w,h].join());
  };
  try {
    for(const [school,{key,first,skills}] of Object.entries(sects)) {
      const look=VK.sectArt[key];
      for(const way of [0,1,2,3,4,5,6,7]) {
        const game=new Game(5),p=game.add('p');
        game.cheats=true;game.command(p,{type:'school',i:+school});game.command(p,{type:'dev',what:'max'});
        p.arts[key]=skills.map(()=>1);
        game.enemies.forEach(m=>{m.hp=0;m.respawn=1e6});Object.assign(p,{x:870,y:50});
        const m=game.enemies[0];
        Object.assign(m,{x:p.x+60*Math.cos(way*Math.PI/4),y:p.y+40*Math.sin(way*Math.PI/4),hp:1e7,respawn:0,stun:99,kind:'fox'});
        game.events=[];
        for(const i of [0,...skills.map((_,k)=>first+k).filter(i=>VK.castable(+school,i))]) {
          p.cd.fill(0);p.attack=0;p.mp=1e6;p.shade=1;
          assert.ok(game.use(p,i),key+' '+i);
          for(let n=0;n<30;n++)game.step();
        }
        // A wound makes the ice heart burst.
        game.random=()=>0;p.iceCD=0;game.wound(p,1);
        for(const e of game.events.filter(e=>e.sect)) {
          seenTypes.add(key+':'+e.type);
          assert.equal(e.id,'p');assert.equal(e.school,+school);assert.equal(e.sect,key);
          const duration=look.duration(e);
          if(!duration)continue;
          assert.ok(duration>0&&duration<3,key+' '+e.type);
          const o={...e,start:10,duration};
          for(let age=-.03;age<=duration+.02;age+=.02) {
            const seen=brush();
            look.ground?.(seen.g,10+age,o);
            for(const q of look.pieces?.(seen.g,10+age,o)||[]){assert.ok(Number.isFinite(q.y));q.draw()}
            look.draw?.(seen.g,10+age,o);
            const pose=look.pose(10+age,p,[o]);
            if(pose){assert.ok(Number.isFinite(pose.angle)&&pose.f>=0&&pose.f<1,key);assert.ok(pose.way===undefined||pose.way>=0&&pose.way<8)}
          }
        }
        // What stays on foes and heroes.
        const seen=brush(),foe={venom:1,slow:1,mark:1,held:1,frozen:1};
        look.foe?.(seen.g,3,0,0,foe,24,false);look.foe?.(seen.g,3,0,0,foe,60,true);
        const hero={school:+school,hp:1,shade:3,halo:5,veil:5,arts:p.arts,effigy:{x:p.x,y:p.y,left:2,radius:120}};
        for(const front of [false,true])look.buffs?.(seen.g,3,0,0,hero,front);
        for(const q of look.things?.(seen.g,3,hero)||[]){assert.ok(Number.isFinite(q.y));q.draw()}
        assert.ok((look.alpha?.(hero)??1)>0);
      }
      // Panel words in both languages at every rank, and the weapon icon.
      skills.forEach((skill,k)=>{
        for(let r=1;r<=skill.max;r++) {
          const line=look.words[k](r,skill,{arts:{[key]:skills.map(()=>r)},shade:1});
          assert.equal(line.length,2);assert.ok(line.every(s=>typeof s==='string'&&s.length>10&&!/undefined|NaN/.test(s)),key+' '+k+' '+line);
        }
      });
      const seen=brush();look.gear.icon(seen.g);assert.ok(seen.marks>0);
    }
  } finally {VK.art.stamp=stamp;VK.art.figure=figure}
  // Every kind of event of every sect was met.
  for(const type of ['monk:cast','monk:blow','monk:pull','duke:cast','duke:blow','duke:charge','lotus:cast','lotus:blow',
    'venom:cast','venom:blow','venom:effigy','frost:cast','frost:blow','frost:shatter'])assert.ok(seenTypes.has(type),type);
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
    :key==='createLinearGradient'?(...a)=>{assert.ok(a.every(Number.isFinite));return {addColorStop(){}}}
    :(...a)=>{seen.marks++;for(const n of a)if(typeof n==='number')assert.ok(Number.isFinite(n),key);
      if(key==='ellipse')assert.ok(a[2]>=0&&a[3]>=0,'negative radius');
      if(key==='arc')assert.ok(a[2]>=0,'negative radius')}});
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

test('the giant spirit has its own picture for every direction, mirrors three slashes, and shows who was struck',()=>{
  require('../../offline/src/game.js');require('../../offline/src/paint.js');require('../../offline/src/sword.js');
  const {sword,swords,sworn}=VK,skill=swords[5],size={swordfx:[1584,892],avatar:[2560,1136]};
  const e=(more={})=>({i:sworn+5,x:0,y:0,angle:0,start:10,duration:sword.lasts[5],tx:90,ty:0,...more});
  // Cells of the spirit's sheet drawn at `age`.
  const cells=(age,o)=>{
    const seen=[],old=VK.art.stamp;VK.art.stamp=(g,sheet,x,y,w,h)=>{
      const [W,H]=size[sheet];assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=W&&y+h<=H,[sheet,x,y,w,h].join());if(sheet==='avatar')seen.push([x,y,w])};
    try{sword.ground(brush().g,10+age,o);sword.pieces(brush().g,10+age,o).forEach(q=>{assert.ok(Number.isFinite(q.y));q.draw()});sword.draw(brush().g,10+age,o)}finally{VK.art.stamp=old}
    return seen;
  };
  const spirit=(age,o)=>cells(age,o).filter(c=>c[2]===256),lands=n=>skill.delay+n*skill.every;
  // Clockwise from east: side, front and back views are never swapped.
  const rows=[2,1,0,1,2,4,3,4];
  for(let way=0;way<8;way++) {
    const o=e({angle:way*Math.PI/4});
    for(let age=-.03;age<=sword.lasts[5]+.02;age+=.01)cells(age,o);
    for(let n=0;n<skill.hits;n++) {
      const seen=spirit(lands(n)+.01,o);
      assert.ok(seen.length&&seen.every(c=>c[1]===rows[way]*176),'way '+way);assert.equal(seen.at(-1)[0],5*256);
      assert.ok(cells(lands(n)+.01,o).some(c=>c[1]===880&&c[2]===176),'crescent '+n);
      assert.ok(!cells(lands(n)-.05,o).some(c=>c[0]===0&&c[1]===880),'too early '+n);
    }
  }
  // Lightning only where someone was struck, and only for a while.
  const marks=[{n:0,at:10.7,foes:[{id:1,x:60,y:0},{id:2,x:50,y:40,boss:true}]}],bolts=(age,o)=>cells(age,o).filter(c=>c[0]>=1584&&c[1]>=880);
  assert.equal(bolts(.72,e()).length,0);assert.equal(bolts(.72,e({marks})).length,2);assert.equal(bolts(1.05,e({marks})).length,0);
  assert.equal(bolts(.72,e({marks:[{n:0,at:10.7,foes:[]}]})).length,0);
  // The hero strikes with his spirit, and runs freely in between.
  const pose=(age,moving)=>sword.mirrored(10+age,{moving},e({angle:1}));
  for(let n=0;n<skill.hits;n++){const q=pose(lands(n)+.01,true);assert.equal(q.angle,1);assert.ok(q.f>.3&&q.f<.5,'slash '+n)}
  assert.ok(pose(.3).f<.22);assert.equal(pose(.3,true),null);assert.equal(pose(2.4),null);assert.equal(sword.mirrored(10,{},undefined),null);
  for(let age=0;age<2.6;age+=.01){const q=pose(age);if(q)assert.ok(q.f>0&&q.f<1)}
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
