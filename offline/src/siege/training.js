// The training ground's rules: spawning, hero settings, scenes and snapshots. Everything is
// refused without `game.cheats`, and the only randomness is `game.random`.
(() => {
  const {clamp,rng,monsters,stats,topOf,sects,skills,heaven,palms,swords,rankOf,castable,newHero}=VK;
  const MOST=500,LOOT=1500,BATCH=500,HELD=50;
  const SHAPES=['point','line','circle','ranks'],BEHAVIORS=['fight','hold','dummy','march'];
  const whole=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
  const within=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
  const full=list=>list.map(s=>s.max);
  const none=list=>list.map(()=>0);
  // The heavenly spear starts with no keys; these are its four best, in the order Q, W, E, R.
  const spear=[6,8,10,4];
  function spearKeys(p) {
    const keys=spear.filter(i=>rankOf({...p,school:1},i)>0);
    if(keys.length<4)keys.push(0);
    while(keys.length<4)keys.push(null);
    return keys;
  }

  // Plain data that `Game.add` takes whole. It names no place: `load` puts it at the map's start.
  function hero() {
    const {x:_,y:__,...plain}=newHero('Luyện Sinh');
    const p={...plain,level:120,coins:5000,potions:HELD,elixirs:HELD,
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
    // The rest of a wave under way does not come either; what is gone counts as beaten.
    game.siege?.callOff();
    for(const p of game.players){calm(game,p);halt(p)}
  }
  const timers=['attack','rest','hit','potionCD','elixirCD','recallCD','blaze','zeal','march','ward','mendCD','halo','haloNext','veil','iceCD'];
  function restart(game,p) {
    clear(game);
    game.frozen=false;
    home(game,p);
    for(const k of timers)p[k]=0;
    p.face=1;p.repath=0;p.kills=0;
    if(game.siege){p.down=p.guard=0;game.siege.reset()}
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

  const roadless=(game,p)=>refuse(game,p,'Bản đồ này không có đường hành quân','This map has no road to march on');
  const undefended=(game,p)=>refuse(game,p,'Bản đồ này không dựng phòng thủ được','Nothing can be built on this map');
  // Free, at the post of an open road nearest to (x, y).
  function build(game,p,item,x,y,count) {
    const {siege}=game,{defense}=siege;
    let at=null,least=Infinity;
    siege.roads.forEach((r,road)=>{
      if(r.open)defense.posts(road).forEach((u,post)=>{
        const far=Math.hypot(u-x,r.y-y);
        if(far<least){least=far;at={road,post}}
      });
    });
    if(!at)return undefended(game,p);
    for(let n=0;n<count;n++) {
      const why=defense.why(item,at.road,at.post,true);
      // Those that found room stay.
      if(why){refuse(game,p,...why);return n>0}
      const o=defense.place(item,at.road,at.post);
      game.event('built',{item,...at,x:defense.posts(at.road)[at.post],y:siege.roads[at.road].y,id:o.id});
    }
    return true;
  }
  function spawn(game,p,a) {
    const entry=VK.catalog.find(e=>e.id===a.entry);
    if(!entry)return bad(game,p);
    if(entry.fixed)return refuse(game,p,'Công trình này là một phần của bản đồ, không đặt thêm được','This is part of the map and cannot be placed');
    if(!entry.ready)return refuse(game,p,'Chưa có, sẽ thêm ở giai đoạn '+entry.phase,'Not built yet. Arrives in phase '+entry.phase);
    const {x,y,count=1,shape='point',behavior='fight',tough=1,health=1,tier=1,plus=0}=a;
    // A wave pattern comes in through the entries, wherever the click was.
    if(entry.pattern) {
      if(!game.siege)return roadless(game,p);
      return within(tough,.01,1000)&&game.siege.surge(VK.wavePatterns[entry.pattern].kinds,tough)
        ||refuse(game,p,'Trận đã kết thúc, hãy bắt đầu lại','The battle is over. Start again');
    }
    if(!Number.isFinite(x)||!Number.isFinite(y)||!whole(count,1,BATCH)||!SHAPES.includes(shape)
      ||!BEHAVIORS.includes(behavior)||!within(tough,.01,1000)||!(within(health,0,1)&&health>0)
      ||!whole(tier,1,5)||!whole(plus,0,5))return bad(game,p);
    if(behavior==='march'&&!game.siege&&!entry.item)return roadless(game,p);
    if(entry.supply) {
      const defense=game.siege?.defense;
      return defense?.useSupply?defense.useSupply(p,entry.supply,x,y,true):undefended(game,p);
    }
    if(entry.silver||entry.defense) {
      const defense=game.siege?.defense;
      if(!defense)return undefended(game,p);
      if(entry.defense)return build(game,p,entry.defense,x,y,count);
      defense.silver+=entry.silver*count;
      return true;
    }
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
    game.siege?.count();
    return true;
  }

  // A column of raiders from an entry: ranks of eight with the last one just coming in.
  function send(game,p,{entry:id,road=0,count=1,tough=1}) {
    const {siege}=game,entry=VK.catalog.find(e=>e.id===id);
    if(!siege)return roadless(game,p);
    if(!entry?.ready||!entry.kind||entry.kind==='dummy'||!whole(road,0,siege.roads.length-1)||!whole(count,1,BATCH)||!within(tough,.01,1000))return bad(game,p);
    if(!siege.roads[road].open)return refuse(game,p,'Cổng này đang đóng','This entry is closed');
    if(game.enemies.length+count>MOST)return refuse(game,p,'Sân đã đầy ('+MOST+')','The field is full ('+MOST+')');
    const max=Math.max(1,Math.round(monsters[entry.kind].hp*tough)),last=Math.ceil(count/8)-1;
    for(let n=0;n<count;n++)siege.send(entry.kind,road,{along:(last-Math.floor(n/8))*16,track:n*3%8,max});
    siege.count();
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
  ].map(([id,vi,en,phase])=>({id,name:[vi,en],phase,ready:phase<=4||id==='boss-1'}));
  // A crowd of all three raiders on the road, the i-th of `n` at x = `where(i)`.
  function horde(game,n,where) {
    const {siege}=game,entry=siege.roads[0].entry.x;
    for(let i=0;i<n;i++) {
      const kind=i%20===19?'breaker':i%5===2?'runner':'bandit';
      siege.send(kind,0,{along:entry-where(i),track:i*3%8,max:monsters[kind].hp});
    }
    siege.count();
  }
  // A wooden gate at the outer post, and the hero behind it.
  function outer(game,p) {
    const {defense}=game.siege,post=defense.posts(0).length-1,gate=defense.place('wood-gate',0,post);
    p.x=gate.x-60;p.y=gate.y;
    return {post,gate};
  }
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
    },
    // Stage 1's boss on the road, behind his bandits. Only a marching raider has his abilities.
    'boss-1'(game,p) {
      p.x=420;p.y=220;
      const behavior=game.siege?'march':'fight';
      spawn(game,p,{entry:'overlord',x:700,y:220,behavior});
      spawn(game,p,{entry:'bandit',x:580,y:184,count:12,shape:'ranks',behavior});
    },
    march(game,p){send(game,p,{entry:'bandit',count:50})},
    crowd(game){horde(game,MOST,i=>420+(MOST-1-i)*2.3)},
    pileup(game,p) {
      const {gate}=outer(game,p);
      // Far more than they can wear down: the pile stays.
      gate.hp=gate.max=1e9;
      horde(game,300,i=>gate.x+20+i%25*8);
    },
    gate(game,p) {
      const {post,gate}=outer(game,p);
      for(const item of ['squad-archers','squad-archers','squad-infantry','squad-infantry'])game.siege.defense.place(item,0,post);
      horde(game,60,i=>gate.x+200+Math.floor(i/8)*16);
    }
  };
  function scene(game,p,id,seed=1) {
    const found=scenes.find(s=>s.id===id);
    if(!found||!Number.isSafeInteger(seed))return bad(game,p);
    if(!found.ready)return refuse(game,p,'Cảnh này có ở giai đoạn '+found.phase,'This scene arrives in phase '+found.phase);
    if(game.map.id!=='training')return refuse(game,p,'Cảnh này chỉ có ở Sân Luyện','Scenes are for the training ground');
    if(['march','crowd','pileup','gate'].includes(id)&&!game.siege)return roadless(game,p);
    if((id==='pileup'||id==='gate')&&!game.siege.defense)return undefended(game,p);
    restart(game,p);
    // What earlier fights left in the bag would let a replay drink or sell differently. Worn gear stays.
    Object.assign(p,{potions:HELD,elixirs:HELD,bag:[],xp:0,coins:hero().coins});
    game.random=rng(seed);game.tick=0;
    stages[id](game,p);
    return true;
  }

  // Plain JSON of what stands and lies on the field. The hero is not part of it, and neither is the
  // defense: a restored scene begins with nothing built and the starting silver.
  function snapshot(game) {
    return JSON.parse(JSON.stringify({v:1,frozen:game.frozen,
      enemies:game.enemies.filter(m=>m.hp>0&&!m.double).map(m=>({kind:m.kind,x:m.x,y:m.y,hp:m.hp,max:topOf(m),
        behavior:m.behavior,endless:m.endless,once:m.once,home:{x:m.home.x,y:m.home.y},
        ...(m.road!==undefined&&{road:m.road,track:m.track,shift:m.shift,gait:m.gait}),...(m.growth&&{growth:m.growth})})),
      loot:game.loot.map(({id,...thing})=>thing)}));
  }
  // The data comes out of browser storage, so all of it is checked before anything changes.
  function restore(game,p,data) {
    const map=game.map,obj=v=>!!v&&typeof v==='object';
    const spot=o=>obj(o)&&Number.isFinite(o.x)&&Number.isFinite(o.y)&&map.open(o.x,o.y);
    const flag=v=>v===undefined||typeof v==='boolean';
    const kinds=VK.catalog.filter(e=>e.ready&&e.kind).map(e=>e.kind);
    const foe=m=>spot(m)&&kinds.includes(m.kind)&&within(m.max,1,1e8)&&within(m.hp,0,m.max)&&m.hp>0
      &&(m.behavior===undefined||BEHAVIORS.includes(m.behavior))&&flag(m.endless)&&flag(m.once)&&spot(m.home)&&(m.growth===undefined||within(m.growth,1,10))
      &&(m.road===undefined||m.behavior==='march'&&whole(m.road,0,7)&&whole(m.track,0,7)&&within(m.shift,-6,6)&&within(m.gait,.95,1.05));
    const thing=t=>spot(t)&&(t.give===undefined?whole(t.slot,0,2)&&whole(t.tier,1,5)&&whole(t.plus,0,5)
      :['potions','elixirs','coins'].includes(t.give)&&whole(t.n,1,1e6));
    if(!obj(data)||data.v!==1||typeof data.frozen!=='boolean'
      ||!Array.isArray(data.enemies)||data.enemies.length>MOST||!data.enemies.every(foe)
      ||!Array.isArray(data.loot)||data.loot.length>LOOT||!data.loot.every(thing))
      return refuse(game,p,'Cảnh đã lưu bị hỏng','The saved scene is damaged');
    clear(game);
    // The scene holds no battle, so one begins anew around it.
    game.siege?.reset();
    game.frozen=data.frozen;
    for(const {kind,x,y,hp,max,behavior,endless,once,home,road,track,shift,gait,growth} of data.enemies) {
      const dummy=kind==='dummy',m=game.spawn(kind,{x,y},{hp,max,...(dummy?{behavior:'dummy'}:behavior&&{behavior}),
        ...(endless&&{endless}),...(once&&{once}),...(growth&&{growth}),
        ...(road!==undefined&&{road,track,shift,gait})});
      m.home={x:home.x,y:home.y,kind};
    }
    game.siege?.count();
    for(const t of data.loot)game.drop(t.give===undefined?{x:t.x,y:t.y,slot:t.slot,tier:t.tier,plus:t.plus}:{x:t.x,y:t.y,give:t.give,n:t.n});
    return true;
  }

  const actions={
    spawn,send,
    silver(game,p,a) {
      const defense=game.siege?.defense;
      if(!defense)return undefended(game,p);
      if(!whole(a.n,1,1e6))return bad(game,p);
      defense.silver+=a.n;
      return true;
    },
    // Every gate and tower whole again, also a gate that had fallen.
    rebuild(game,p) {
      const defense=game.siege?.defense;
      if(!defense)return undefended(game,p);
      for(const o of defense.structures)o.hp=o.max;
      return true;
    },
    mend(game,p){if(!game.siege)return roadless(game,p);game.siege.mend();return true},
    stout(game,p) {
      const hall=game.siege?.hall;
      if(!hall)return roadless(game,p);
      hall.endless=!hall.endless;
      return true;
    },
    wave(game,p,a) {
      const {siege}=game;
      if(!siege?.waves)return refuse(game,p,'Nơi này không có đợt giặc','There are no waves here');
      if(!whole(a.n,1,siege.waves))return bad(game,p);
      clear(game);siege.skip(a.n);
      return true;
    },
    freeze(game){game.frozen=!game.frozen;return true},
    // Endless dummies cannot be killed; `clear` takes them away.
    kill(game) {
      if(game.enemies.some(m=>m.hp>0&&!m.endless&&m.road!==undefined))game.siege?.forfeit();
      banish(game,m=>!m.endless);game.siege?.count();
      return true;
    },
    clear(game){clear(game);return true},
    // `restart` is the name that gets here through `game.command`, whose own `reset` forgets ranks.
    restart(game,p){restart(game,p);return true},
    reset(game,p){restart(game,p);return true},
    immortal(game,p){p.immortal=!p.immortal;return true},
    endless(game,p){p.endless=!p.endless;return true},
    return(game,p){calm(game,p);home(game,p);return true},
    refill(game,p){refill(p);p.potions=Math.max(p.potions,HELD);p.elixirs=Math.max(p.elixirs,HELD);return true},
    // A battle hero goes by the battle's levels and points, and keeps his discipline.
    setlevel(game,p,a) {
      if(!whole(a.n,1,p.kit?VK.battle.TOP:VK.cap))return bad(game,p);
      if(p.kit){calm(game,p);VK.battle.setLevel(p,a.n)}
      else setLevel(game,p,a.n);
      return true;
    },
    setpoints(game,p,a) {
      if(!whole(a.n,0,9999))return bad(game,p);
      if(p.kit)VK.battle.setPoints(p,a.n);
      else p.points=a.n;
      return true;
    },
    school(game,p,a) {
      if(p.kit)return refuse(game,p,'Không đổi được khi đang ở trong trận','Not in a battle');
      if(!whole(a.i,0,VK.schools.length-1))return bad(game,p);
      if(a.i!==p.school)calm(game,p);
      p.school=a.i;refill(p);
      return true;
    },
    master(game,p){if(p.kit)VK.battle.master(p);else master(game,p);return true},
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
