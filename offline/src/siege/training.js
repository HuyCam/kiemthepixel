// The training ground's rules: spawning, hero settings, scenes and snapshots. Everything is
// refused without `game.cheats`, and the only randomness is `game.random`.
(() => {
  const {clamp,rng,monsters,stats,topOf,sects,skills,heaven,palms,swords,rankOf,castable,newHero}=VK;
  const MOST=1500,LOOT=1500,BATCH=500,HELD=50;
  const SHAPES=['point','line','circle','ranks'],BEHAVIORS=['fight','hold','dummy'];
  const whole=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
  const within=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
  const full=list=>list.map(s=>s.max);
  const none=list=>list.map(()=>0);
  // The heavenly spear starts with no keys; these are its four best, in the order 1, Q, E, R.
  const spear=[6,8,10,4];
  function spearKeys(p) {
    const keys=spear.filter(i=>rankOf({...p,school:1},i)>0);
    if(keys.length<4)keys.push(0);
    while(keys.length<4)keys.push(null);
    return keys;
  }

  // Plain data that `Game.add` takes whole.
  function hero() {
    const p={...newHero('Luyện Sinh'),...VK.maps.training.start,level:120,coins:5000,potions:HELD,elixirs:HELD,
      gear:[0,1,2].map(slot=>({slot,tier:4,plus:3})),ranks:[5,5,5,5],
      heaven:full(heaven),palms:full(palms),swords:full(swords),
      arts:Object.fromEntries(Object.values(sects).map(s=>[s.key,full(s.skills)]))};
    p.binds={1:spearKeys(p)};
    const s=stats(p);
    p.hp=s.hp;p.mp=s.mp;
    return p;
  }

  function refuse(game,p,vi,en) {
    game.event('refused',{why:[vi,en]},p.id);
    return false;
  }
  const bad=(game,p)=>refuse(game,p,'Lệnh không hợp lệ','Invalid command');

  // What a hero has under way ends the way it does with a new discipline.
  function calm(game,p) {
    game.lapse(p);
    p.queued=p.pending=p.chain=null;p.hosts=[];p.dragons=[];
  }
  function halt(p) {
    p.route=[];p.focus=null;p.auto=false;p.manual=null;p.seeking=false;p.pending=null;
  }
  function refill(p) {
    const s=stats(p);
    p.hp=s.hp;p.mp=s.mp;p.cd=p.cd.map(()=>0);
  }
  function home(game,p) {
    halt(p);p.x=game.map.start.x;p.y=game.map.start.y;p.moving=false;
  }
  // Foes leave without rewards, drops or quest progress.
  function banish(game,which) {
    const gone=new Set();
    for(const m of game.enemies)if(which(m)){m.hp=0;m.once=true;gone.add(m.id)}
    for(const p of game.players) {
      if(gone.has(p.focus)){p.focus=null;p.route=[];p.pending=null}
      if(gone.has(p.effigy?.target))p.effigy.target=null;
    }
    game.sweep();
  }
  function clear(game) {
    banish(game,()=>true);
    game.loot.length=0;game.lotuses=[];
    for(const p of game.players){calm(game,p);halt(p)}
  }
  const timers=['attack','rest','hit','potionCD','elixirCD','recallCD','blaze','zeal','march','ward','mendCD','halo','haloNext','veil','iceCD'];
  function restart(game,p) {
    clear(game);
    game.frozen=false;
    home(game,p);
    for(const k of timers)p[k]=0;
    p.face=1;p.repath=0;p.kills=0;
    refill(p);
  }

  // Hands out free open spots: each wish gets the nearest one, searched ring by ring.
  function ground(map,taken,gap) {
    const cell=40,held=new Map();
    const key=(x,y)=>Math.floor(x/cell)+Math.floor(y/cell)*4096;
    const hold=(x,y)=>{
      const k=key(x,y);
      if(!held.has(k))held.set(k,[]);
      held.get(k).push({x,y});
    };
    for(const o of taken)hold(o.x,o.y);
    const free=(x,y)=>{
      if(!map.open(x,y))return false;
      for(const i of [-cell,0,cell])for(const j of [-cell,0,cell])
        for(const o of held.get(key(x+i,y+j))||[])if(Math.hypot(o.x-x,o.y-y)<gap*.8)return false;
      return true;
    };
    // Rings already full around a wish are not searched again for the same wish.
    const reached=new Map();
    return (x,y)=>{
      const {left,right,top,bottom}=map.bounds;
      x=clamp(x,left,right);y=clamp(y,top,bottom);
      const from=x+','+y,most=Math.ceil(Math.hypot(right-left,bottom-top)/gap);
      for(let r=reached.get(from)||0;r<=most;r++) {
        const n=r?6*r:1;
        for(let k=0;k<n;k++) {
          const a=k/n*Math.PI*2,u=x+Math.cos(a)*r*gap,v=y+Math.sin(a)*r*gap;
          if(free(u,v)){reached.set(from,r);hold(u,v);return {x:u,y:v}}
        }
      }
      return null;
    };
  }
  // Where each of `n` would like to stand, before walls and neighbors are considered.
  function wishes(shape,n,x,y,gap,map,radius) {
    const list=[],{left,right,top,bottom}=map.bounds;
    if(shape==='circle') {
      let ring=radius??Math.max(45,Math.min(150,n*gap/(Math.PI*2))),rest=n;
      while(rest>0) {
        const fit=Math.min(rest,Math.max(8,Math.floor(Math.PI*2*ring/gap)));
        for(let k=0;k<fit;k++){const a=k/fit*Math.PI*2;list.push({x:x+Math.cos(a)*ring,y:y+Math.sin(a)*ring})}
        rest-=fit;ring+=gap+2;
      }
    } else if(shape==='line') {
      // Eastward along the road, away from the hero; a long line wraps into further rows.
      const per=Math.max(1,Math.floor((right-clamp(x,left,right))/gap)+1);
      for(let k=0;k<n;k++)list.push({x:x+k%per*gap,y:y+Math.floor(k/per)*gap});
    } else if(shape==='ranks') {
      // Files across the road, centred on the click, each rank behind the last.
      const per=Math.min(n,12),start=clamp(y-(per-1)*gap/2,top,Math.max(top,bottom-(per-1)*gap));
      for(let k=0;k<n;k++)list.push({x:x+Math.floor(k/per)*gap,y:start+k%per*gap});
    } else for(let k=0;k<n;k++)list.push({x,y});
    return list;
  }

  function spawn(game,p,a) {
    const entry=VK.catalog.find(e=>e.id===a.entry);
    if(!entry)return bad(game,p);
    if(!entry.ready)return refuse(game,p,'Chưa có, sẽ thêm ở giai đoạn '+entry.phase,'Not built yet. Arrives in phase '+entry.phase);
    const {x,y,count=1,shape='point',behavior='fight',tough=1,health=1,tier=1,plus=0}=a;
    if(!Number.isFinite(x)||!Number.isFinite(y)||!whole(count,1,BATCH)||!SHAPES.includes(shape)
      ||!BEHAVIORS.includes(behavior)||!within(tough,.01,1000)||!(within(health,0,1)&&health>0)
      ||!whole(tier,1,5)||!whole(plus,0,5))return bad(game,p);
    const map=game.map;
    if(entry.item) {
      if(game.loot.length+count>LOOT)return refuse(game,p,'Quá nhiều vật trên đất','Too many things on the ground');
      const spot=ground(map,game.loot,14),spots=wishes(shape,count,x,y,14,map).map(w=>spot(w.x,w.y));
      if(spots.includes(null))return refuse(game,p,'Không còn chỗ trống','No open ground left');
      const gear=entry.item.slot!==undefined;
      for(const at of spots)game.drop({...at,...entry.item,...(gear&&{tier,plus})});
      return true;
    }
    const {kind,group}=entry,each=group?.n??1,total=count*each;
    if(total>BATCH)return refuse(game,p,'Tối đa '+BATCH+' mỗi lần','At most '+BATCH+' at a time');
    if(game.enemies.length+total>MOST)return refuse(game,p,'Sân đã đầy ('+MOST+')','The field is full ('+MOST+')');
    const gap=group?.gap??(monsters[kind].large?34:kind==='dummy'?22:14);
    const spot=ground(map,game.enemies,Math.min(gap,30));
    let wanted=wishes(shape,count,x,y,group?Math.max(70,(group.radius??35)*2+20):gap,map);
    if(group)wanted=wanted.flatMap(w=>wishes(group.shape,each,w.x,w.y,gap,map,group.radius));
    const spots=wanted.map(w=>spot(w.x,w.y));
    if(spots.includes(null))return refuse(game,p,'Không còn chỗ trống','No open ground left');
    const dummy=kind==='dummy',max=Math.max(1,Math.round(monsters[kind].hp*tough));
    for(let at of spots) {
      // A crowd at one point should not look like a lattice.
      if(shape==='point'&&!group&&total>1) {
        const u=at.x+game.random()*4-2,v=at.y+game.random()*4-2;
        if(map.open(u,v))at={x:u,y:v};
      }
      // A dummy stays one whatever was asked: it has no blow worth giving.
      game.spawn(kind,at,{max,hp:Math.max(1,Math.round(max*health)),behavior:dummy?'dummy':behavior,
        ...(dummy?{endless:true}:{once:true})});
    }
    return true;
  }

  function setLevel(game,p,n) {
    p.level=n;p.xp=0;
    const keep=(ranks,list)=>ranks.map((r,k)=>list[k].level<=n?r:0);
    p.ranks=p.ranks.map((r,k)=>skills[k].level<=n?r:1);
    p.heaven=keep(p.heaven,heaven);p.palms=keep(p.palms,palms);p.swords=keep(p.swords,swords);
    for(const s of Object.values(sects))p.arts[s.key]=keep(p.arts[s.key],s.skills);
    // A key layout that names a forgotten skill goes back to the discipline's own.
    p.binds=Object.fromEntries(Object.entries(p.binds).filter(([school,keys])=>{
      const s=Number(school),own=VK.bindsOf({school:s});
      return keys.every(i=>i===null||castable(s,i)&&(own.includes(i)||rankOf({...p,school:s},i)>0));
    }));
    calm(game,p);refill(p);
  }
  function master(game,p) {
    const n=p.level,top=list=>list.map(s=>s.level<=n?s.max:0);
    p.ranks=skills.map(s=>s.level<=n?5:1);
    p.heaven=top(heaven);p.palms=top(palms);p.swords=top(swords);
    for(const s of Object.values(sects))p.arts[s.key]=top(s.skills);
    p.binds={...p.binds,1:spearKeys(p)};
  }

  const scenes=[
    ['skills','Luyện chiêu','Skills',1],['duel','Đấu đầu lĩnh','Duel',1],['march','Hành quân','March',2],
    ['crowd','Biển người','Crowd',3],['pileup','Dồn cổng','Pile-up',3],['gate','Giữ cổng','Gate',4],['troops','Đội quân','Troops',6],
    ...['overlord','patriarch','sword-demon','nine-tails','black-dragon','demon-emperor','puppet-master','bell-tyrant',
      'frost-weaver','scorpion-queen','moon-archer','ash-phoenix'].map((id,i)=>{
      const boss=VK.catalog.find(e=>e.id===id);
      return ['boss-'+(i+1),boss.name[0],boss.name[1],boss.phase];
    })
  ].map(([id,vi,en,phase])=>({id,name:[vi,en],phase,ready:phase===1}));
  const stages={
    // Dummies in a line down the road at the distance marks, one far off it, a ring below.
    skills(game,p) {
      const put=(entry,x,y,more)=>spawn(game,p,{entry,x,y,...more});
      put('dummy-line',350,p.y);put('dummy',600,130);put('dummy-ring',290,448);
    },
    duel(game,p) {
      p.x=300;p.y=540;
      // With his plain 1,050 health he would fall in two seconds.
      spawn(game,p,{entry:'oni-king',x:460,y:540,tough:50});
    }
  };
  function scene(game,p,id,seed=1) {
    const found=scenes.find(s=>s.id===id);
    if(!found||!Number.isSafeInteger(seed))return bad(game,p);
    if(!found.ready)return refuse(game,p,'Cảnh này có ở giai đoạn '+found.phase,'This scene arrives in phase '+found.phase);
    restart(game,p);
    // What earlier fights left in the bag would let a replay drink or sell differently. Worn gear stays.
    Object.assign(p,{potions:HELD,elixirs:HELD,bag:[],xp:0,coins:hero().coins});
    game.random=rng(seed);game.tick=0;
    stages[id](game,p);
    return true;
  }

  // Plain JSON of what stands and lies on the field. The hero is not part of it.
  function snapshot(game) {
    return JSON.parse(JSON.stringify({v:1,frozen:game.frozen,
      enemies:game.enemies.filter(m=>m.hp>0).map(m=>({kind:m.kind,x:m.x,y:m.y,hp:m.hp,max:topOf(m),
        behavior:m.behavior,endless:m.endless,once:m.once,home:{x:m.home.x,y:m.home.y}})),
      loot:game.loot.map(({id,...thing})=>thing)}));
  }
  // The data comes out of browser storage, so all of it is checked before anything changes.
  function restore(game,p,data) {
    const map=game.map,obj=v=>!!v&&typeof v==='object';
    const spot=o=>obj(o)&&Number.isFinite(o.x)&&Number.isFinite(o.y)&&map.open(o.x,o.y);
    const flag=v=>v===undefined||typeof v==='boolean';
    const kinds=VK.catalog.filter(e=>e.ready&&e.kind).map(e=>e.kind);
    const foe=m=>spot(m)&&kinds.includes(m.kind)&&within(m.max,1,1e8)&&within(m.hp,0,m.max)&&m.hp>0
      &&(m.behavior===undefined||BEHAVIORS.includes(m.behavior))&&flag(m.endless)&&flag(m.once)&&spot(m.home);
    const thing=t=>spot(t)&&(t.give===undefined?whole(t.slot,0,2)&&whole(t.tier,1,5)&&whole(t.plus,0,5)
      :['potions','elixirs','coins'].includes(t.give)&&whole(t.n,1,1e6));
    if(!obj(data)||data.v!==1||typeof data.frozen!=='boolean'
      ||!Array.isArray(data.enemies)||data.enemies.length>MOST||!data.enemies.every(foe)
      ||!Array.isArray(data.loot)||data.loot.length>LOOT||!data.loot.every(thing))
      return refuse(game,p,'Cảnh đã lưu bị hỏng','The saved scene is damaged');
    clear(game);
    game.frozen=data.frozen;
    for(const {kind,x,y,hp,max,behavior,endless,once,home} of data.enemies) {
      const dummy=kind==='dummy',m=game.spawn(kind,{x,y},{hp,max,...(dummy?{behavior:'dummy'}:behavior&&{behavior}),
        ...(endless&&{endless}),...(once&&{once})});
      m.home={x:home.x,y:home.y,kind};
    }
    for(const t of data.loot)game.drop(t.give===undefined?{x:t.x,y:t.y,slot:t.slot,tier:t.tier,plus:t.plus}:{x:t.x,y:t.y,give:t.give,n:t.n});
    return true;
  }

  const actions={
    spawn,
    freeze(game){game.frozen=!game.frozen;return true},
    // Endless dummies cannot be killed; `clear` takes them away.
    kill(game){banish(game,m=>!m.endless);return true},
    clear(game){clear(game);return true},
    // `restart` is the name that gets here through `game.command`, whose own `reset` forgets ranks.
    restart(game,p){restart(game,p);return true},
    reset(game,p){restart(game,p);return true},
    immortal(game,p){p.immortal=!p.immortal;return true},
    endless(game,p){p.endless=!p.endless;return true},
    return(game,p){calm(game,p);home(game,p);return true},
    refill(game,p){refill(p);p.potions=Math.max(p.potions,HELD);p.elixirs=Math.max(p.elixirs,HELD);return true},
    setlevel(game,p,a){if(!whole(a.n,1,VK.cap))return bad(game,p);setLevel(game,p,a.n);return true},
    setpoints(game,p,a){if(!whole(a.n,0,9999))return bad(game,p);p.points=a.n;return true},
    school(game,p,a) {
      if(!whole(a.i,0,VK.schools.length-1))return bad(game,p);
      if(a.i!==p.school)calm(game,p);
      p.school=a.i;refill(p);
      return true;
    },
    master(game,p){master(game,p);return true},
    scene(game,p,a){return scene(game,p,a.id,a.seed)},
    restore(game,p,a){return restore(game,p,a.data)}
  };
  function command(game,p,a) {
    if(!game?.cheats||!p||!a)return false;
    if(!Object.hasOwn(actions,a.what))return bad(game,p);
    return actions[a.what](game,p,a);
  }

  VK.training={command,hero,scenes,snapshot};
})();
