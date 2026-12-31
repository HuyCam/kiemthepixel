// Vô Thiên Ma Đế, the Demon Emperor, and his three phases. Loaded after casters.js. Dev only. All
// numbers are drafts. All that he has under way lives on him and goes with him: `phase`, `morph`
// (seconds left of a change), `clock`, `wind` (the move he is getting ready) and `portals`. The raiders
// he calls are raiders like any others and stay when he falls.
(() => {
  const {monsters,stats,dist,topOf,dt}=VK;
  // Seconds a change of phase takes, and what of a wound gets through meanwhile.
  const SHIFT=1.5,HALF=.5;
  // A look that found nothing to do is not repeated in every step.
  const LOOK=.25;
  // No more foes than this at once, as in siege.js.
  const CROWD=500;
  // The moves of each phase, the one to come first ahead.
  const MOVES={1:['summon','palm'],2:['weapons','portals'],3:['dragon','doom']};
  const less=t=>t-dt>.001?t-dt:0;
  const open=(game,p)=>!(p.down>0)&&!(p.veil>0)&&!game.map.peaceful(p.x,p.y);
  const power=(siege,m)=>(m.growth??1)*siege.fury(m);

  // A raider of his calling at (x, y) on road `road`; `enlist` finds the gate before it.
  function call(siege,kind,road,x,y,max) {
    const {game}=siege;
    if(!siege.roads[road]?.open||!Object.hasOwn(monsters,kind))return null;
    const def=monsters[kind],growth=def.boss?1:siege.growth;
    return game.spawn(kind,{x,y},{behavior:'march',road,max:max??Math.round(def.hp*growth),...(growth>1&&{growth})});
  }
  // A place beside him, never further out than he is: no gate lies between.
  function beside(siege,m,back,aside) {
    const {map}=siege.game;
    for(const [x,y] of [[m.x+back,m.y+aside],[m.x+back,m.y],[m.x,m.y]])if(map.open(x,y))return {x,y};
    return {x:m.x,y:m.y};
  }

  // Each move: `start` gives what he gets ready, or null when there is nothing to do it to; `land`
  // carries it out once its warning is over.
  const moves={
    // His guard, once, at his first fight: the generals at his sides and the bandits behind.
    summon:{
      start(siege,m,{kinds}) {
        const spots=kinds.map((kind,i)=>({kind,
          ...beside(siege,m,i<2?24:46+Math.floor((i-2)/5)*20,i<2?(i?48:-48):((i-2)%5-2)*24)}));
        return {spots};
      },
      land(siege,m,{spots}) {
        for(const {kind,x,y} of spots)if(siege.alive<CROWD&&call(siege,kind,m.road,x,y))siege.game.event('ma-summon',{x,y});
      }
    },
    // A wave from his palm over a cone toward the nearest of ours. A standing gate stops it.
    palm:{
      start(siege,m,{reach}) {
        const {game,defense}=siege;
        let best=null,least=reach;
        for(const list of [game.players.filter(p=>open(game,p)),defense?.allies??[]])for(const o of list) {
          if(!(o.hp>0))continue;
          const d=dist(m,o);
          if(d<=least&&!defense?.wall(m.road,m.x,o.x)){least=d;best=o}
        }
        if(!best)return null;
        m.face=best.x>m.x?1:-1;
        return {angle:Math.atan2(best.y-m.y,best.x-m.x),reach,x:m.x,y:m.y};
      },
      land(siege,m,{angle,x,y}) {
        const {game,defense}=siege,{reach,spread,men,hero}=monsters[m.kind].palm,might=power(siege,m);
        const under=o=>{
          const d=Math.hypot(o.x-x,o.y-y),turn=Math.atan2(o.y-y,o.x-x)-angle;
          return d-(o.body||0)<=reach&&(d<24||Math.abs(Math.atan2(Math.sin(turn),Math.cos(turn)))<=spread)
            &&!defense?.wall(m.road,x,o.x);
        };
        game.event('ma-palm',{id:m.id,x,y,angle,radius:reach});
        for(const p of game.players)
          if(!game.map.peaceful(p.x,p.y)&&under(p))game.wound(p,Math.max(2,Math.round(hero*might-stats(p).def)),m);
        for(const a of defense?.allies??[])if(a.hp>0&&under(a))defense.wound(a,Math.round(men*might));
      }
    },
    // Weapons of shadow fall on each open road where our men or towers stand, on spots that
    // `game.random` picks among them.
    weapons:{
      start(siege,m,{strikes,radius}) {
        const {game,defense}=siege,spots=[];
        const ours=[...game.players.filter(p=>open(game,p)),...(defense?.allies??[]),
          ...(defense?.structures.filter(o=>o.cls==='tower')??[])].filter(o=>o.hp>0);
        const roadOf=o=>o.road??siege.roads.findIndex(r=>Math.abs(o.y-r.y)<=175);
        siege.roads.forEach((road,i)=>{
          if(!road.open)return;
          const here=ours.filter(o=>roadOf(o)===i);
          if(!here.length)return;
          for(let k=0;k<strikes;k++) {
            const o=here[Math.floor(game.random()*here.length)];
            const a=game.random()*2*Math.PI,far=Math.sqrt(game.random())*radius*1.4;
            spots.push({x:o.x+Math.cos(a)*far,y:o.y+Math.sin(a)*far});
          }
        });
        return spots.length?{spots,radius}:null;
      },
      // Each of ours is struck once, however many circles cover him.
      land(siege,m,{spots,radius}) {
        const {game,defense}=siege,{men,hero,built}=monsters[m.kind].weapons,{atk,raze=atk}=monsters[m.kind];
        const might=power(siege,m),under=o=>spots.some(s=>dist(s,o)-(o.body||0)<=radius);
        for(const {x,y} of spots)game.event('ma-blade',{x,y,radius});
        for(const p of game.players)
          if(!game.map.peaceful(p.x,p.y)&&under(p))game.wound(p,Math.max(2,Math.round(hero*might-stats(p).def)),m);
        if(!defense)return;
        for(const a of defense.allies)if(a.hp>0&&under(a))defense.wound(a,Math.round(men*might));
        for(const o of defense.structures)if(o.cls==='tower'&&o.hp>0&&under(o))defense.shake(o,Math.round(raze*built*might));
      }
    },
    // Doors that open behind standing gates, on different roads where there are several.
    portals:{
      start(siege,m,{most,behind}) {
        const {game,defense}=siege;
        let gates=defense?.structures.filter(o=>o.cls==='gate'&&o.hp>0&&siege.roads[o.road].open)??[];
        const spots=[];
        while(gates.length&&spots.length<most-(m.portals?.length??0)) {
          const gate=gates[Math.floor(game.random()*gates.length)];
          const others=gates.filter(o=>o.road!==gate.road);
          gates=others.length?others:gates.filter(o=>o!==gate);
          const x=gate.x-behind;
          let y=siege.roads[gate.road].y+Math.round((game.random()-.5)*60);
          if(!game.map.open(x,y))y=siege.roads[gate.road].y;
          if(game.map.open(x,y))spots.push({x,y,road:gate.road});
        }
        return spots.length?{spots}:null;
      },
      land(siege,m,{spots}) {
        const {time,count}=monsters[m.kind].portals;
        m.portals=spots.map(s=>({...s,time,left:count,next:0}));
        for(const {x,y} of spots)siege.game.event('ma-portal',{x,y});
      }
    },
    // The Black Dragon King comes to his side, once, with a share of its health. Skipped where
    // that kind is not loaded.
    dragon:{
      start(siege,m,{kind}) {
        return Object.hasOwn(monsters,kind)?{spots:[beside(siege,m,90,0)]}:null;
      },
      land(siege,m,{spots:[{x,y}]}) {
        const {kind,share}=monsters[m.kind].dragon;
        if(call(siege,kind,m.road,x,y,Math.round(monsters[kind].hp*share)))siege.game.event('ma-summon',{x,y});
      }
    }
  };

  // Thiên Địa Diệt Tuyệt came through: the Hall loses a share of its full health.
  function annihilate(siege,m) {
    if(siege.phase==='lost')return;
    const {hall,game}=siege;
    game.event('ma-doomfall',{x:hall.x,y:hall.y});
    siege.batter(m,Math.round(hall.max*monsters[m.kind].doom.share));
  }

  function start(siege,m,name) {
    const def=monsters[m.kind][name];
    // The end of the world is a cast that wounds can break; `every` runs from start to start.
    if(name==='doom') {
      if(!siege.cast(m,{time:def.time,guard:def.guard,name:def.name,doom:true,done:annihilate}))return false;
      m.clock.doom=def.every-def.time;
      siege.game.event('ma-doom',{id:m.id,time:def.time});
      return true;
    }
    const got=moves[name].start(siege,m,def);
    // What comes only once is not asked for again, whether it could be done or not.
    if(!def.every)delete m.clock[name];
    else m.clock[name]=got?def.every:LOOK;
    if(!got)return false;
    m.wind={move:name,name:def.name,left:def.wind,time:def.wind,...got};
    return true;
  }
  function change(siege,m) {
    const def=monsters[m.kind],n=++m.phase;
    m.morph=SHIFT;m.wind=null;m.portals=null;
    m.clock=n===2?{weapons:def.weapons.first,portals:def.portals.first}:{dragon:0,doom:def.doom.first};
    siege.game.event('phase',{id:m.id,kind:m.kind,n,x:m.x,y:m.y});
  }
  // The open portals, once a step: the bandits come out one after another.
  function stream(siege,m) {
    const {time,count,kind}=monsters[m.kind].portals;
    for(const o of m.portals) {
      o.time=less(o.time);o.next=less(o.next);
      if(!o.left||o.next||siege.alive>=CROWD)continue;
      call(siege,kind,o.road,o.x,o.y+Math.round((siege.game.random()-.5)*20));
      o.left--;o.next=time/count;
    }
    m.portals=m.portals.filter(o=>o.time>0);
    if(!m.portals.length)m.portals=null;
  }

  // Once a step, see `siege.special`; not while he casts. True while he does nothing else.
  function act(siege,m) {
    const def=monsters[m.kind];
    if(!m.clock) {
      // Everything starts with his first fight.
      if(!(m.hp<topOf(m)||m.posted||m.aggro!=null||m.prey!=null))return false;
      m.phase=1;m.clock={summon:0,palm:def.palm.first};
    }
    if(m.portals)stream(siege,m);
    for(const k in m.clock)m.clock[k]=less(m.clock[k]);
    if(m.morph>0){m.morph=less(m.morph);return true}
    const {wind}=m;
    if(wind) {
      if((wind.left-=dt)>.001)return true;
      m.wind=null;
      moves[wind.move].land(siege,m,wind);
      return true;
    }
    if(m.phase<3&&m.hp<=topOf(m)*def.phases[m.phase-1]){change(siege,m);return true}
    for(const name of MOVES[m.phase])if(m.clock[name]===0&&start(siege,m,name))return true;
    return false;
  }

  monsters['demon-emperor']={name:['Vô Thiên Ma Đế','Demon Emperor'],hp:20000,atk:55,raze:150,speed:32,xp:0,coins:0,level:1,body:14,sight:120,
    stand:40,blow:56,respawn:12,boss:true,large:true,immune:true,crowd:false,behavior:'march',silver:300,exp:500,
    // Shares of his health at which the next phase begins.
    phases:[.7,.3],act,
    soften(siege,m,amount){return m.morph>0?Math.max(1,Math.round(amount*HALF)):amount},
    // Times are in seconds: `wind` of warning, `every` from start to start, `first` after the phase began.
    summon:{name:['Triệu Ma Binh','Call the guard'],wind:1,kinds:['war-general','war-general',...Array(10).fill('bandit')]},
    palm:{name:['Ma Chưởng Phá Không','Demon palm wave'],first:5,every:10,wind:1,reach:140,spread:Math.PI/5,men:80,hero:50},
    weapons:{name:['Lục Tí Ma Binh','Six-armed spectral weapons'],first:3,every:12,wind:1.2,strikes:4,radius:36,men:90,hero:55,built:.5},
    portals:{name:['Hư Không Ma Môn','Void portals'],first:8,every:25,wind:1,time:6,most:2,count:4,kind:'bandit',behind:60},
    dragon:{name:['Triệu Hắc Long','Summon the dragon'],wind:1.2,kind:'black-dragon',share:1/3},
    doom:{name:['Thiên Địa Diệt Tuyệt','Heaven and Earth Annihilation'],first:5,every:30,time:8,guard:1500,share:.6}
  };
})();
