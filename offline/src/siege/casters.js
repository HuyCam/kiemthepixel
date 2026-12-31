// The elites who cast, Tà Tăng and Tà Pháp Sư, the casts that wounds can break, and the six wave
// patterns. All numbers are drafts. No DOM and nothing left to chance. Loaded after units.js.
(() => {
  const {monsters,stats,dist,topOf,dt}=VK;
  // Seconds he reels when wounds break his cast.
  const BROKEN=2;
  const less=t=>t-dt>.001?t-dt:0;

  // ---- Casts that can be broken, started with `siege.cast(m,spec)`, for elites and bosses alike ----
  // `spec`: {time,guard,name,done(siege,m,cast)} and whatever `done` needs. While `m.casting` he
  // stands still, and every wound that gets through lowers `guard`.
  const casting={
    start(siege,m,spec) {
      if(m.casting||!(m.hp>0)||m.stun>0||m.held>0||m.frozen>0)return false;
      m.casting={...spec,left:spec.time,max:spec.guard};
      m.charge=0;
      return true;
    },
    // Once a step in place of all else he does; `siege.special` calls it.
    step(siege,m) {
      const cast=m.casting;
      if((cast.left-=dt)>.001)return true;
      m.casting=null;
      cast.done?.(siege,m,cast);
      return true;
    },
    // A wound on a caster, see `siege.soften`. A blow that fells him breaks nothing.
    hurt(siege,m,amount) {
      if(amount>=m.hp||(m.casting.guard-=amount)>0)return;
      casting.stop(siege,m);
      // `dazed` too, so that no shorter stun cuts this one down.
      m.stun=Math.max(m.stun||0,BROKEN);m.dazed=Math.max(m.dazed||0,BROKEN);
    },
    // The cast fails: broken by wounds, or ended by a stun, a freeze or a hold.
    stop(siege,m) {
      if(!m.casting)return;
      m.casting=null;
      siege.game.event('broken',{id:m.id,x:m.x,y:m.y});
    }
  };

  const elite={speed:60,xp:0,coins:0,level:1,body:4,sight:90,stand:24,blow:34,respawn:12,
    elite:true,crowd:false,behavior:'march',silver:60,exp:100};

  // Tà Tăng. `bell`: `first` seconds after he starts to fight and then `every` so often he stands
  // under a golden bell for `time` seconds that lets the share `take` of a wound through. It gathers
  // for `warn` seconds before it closes.
  monsters['dark-monk']={...elite,name:['Tà Tăng','Dark monk'],hp:900,atk:25,raze:30,
    bell:{first:1,every:14,time:5,take:.1,warn:.8},
    act(siege,m) {
      const {bell}=monsters[m.kind],{game}=siege;
      if(m.bell>0&&!(m.bell=less(m.bell)))game.event('bellend',{id:m.id,x:m.x,y:m.y});
      // The clock starts with his first fight, as the iron body of a boss does.
      if(m.bellIn===undefined) {
        if(!(m.hp<topOf(m)||m.posted||m.aggro!=null||m.prey!=null))return false;
        m.bellIn=bell.first;
      }
      if((m.bellIn-=dt)<=.001) {
        m.bellIn+=bell.every;m.bell=bell.time;
        game.event('bell',{id:m.id,x:m.x,y:m.y,time:bell.time});
      }
      return false;
    },
    soften(siege,m,amount){return m.bell>0?Math.max(1,Math.round(amount*monsters[m.kind].bell.take)):amount}
  };

  // Where his lightning will fall: under the thickest groups of heroes and soldiers within `reach`.
  function aim(siege,m,{reach,radius,spots}) {
    const {game,defense}=siege;
    const near=o=>dist(m,o)<=reach;
    const hero=p=>!(p.down>0)&&!(p.veil>0)&&!game.map.peaceful(p.x,p.y)&&near(p);
    const man=a=>a.hp>0&&near(a);
    // Most steps find nobody: nothing is gathered then.
    if(!game.players.some(hero)&&!defense?.allies.some(man))return null;
    let left=[...game.players.filter(hero),...(defense?.allies.filter(man)??[])];
    const out=[];
    while(left.length&&out.length<spots) {
      let best=null,most=0;
      for(const o of left) {
        let n=0;
        for(const q of left)if(dist(o,q)<=radius)n++;
        if(n>most){most=n;best=o}
      }
      out.push({x:best.x,y:best.y});
      left=left.filter(o=>dist(best,o)>radius);
    }
    return out;
  }
  // The lightning lands on the marks, whoever stands there now. Gates are left alone.
  function strike(siege,m,{spots,radius}) {
    const {game,defense}=siege,{men,hero,built,stun}=monsters[m.kind].thunder;
    const might=(m.growth??1)*siege.fury(m);
    const under=o=>spots.some(s=>dist(s,o)-(o.body||0)<=radius);
    for(const {x,y} of spots)game.event('lightning',{x,y,radius});
    for(const p of game.players)
      if(!game.map.peaceful(p.x,p.y)&&under(p))game.wound(p,Math.max(2,Math.round(hero*might-stats(p).def)),m);
    if(!defense)return;
    for(const a of defense.allies) {
      if(!(a.hp>0)||!under(a))continue;
      defense.wound(a,Math.round(men*might));
      if(a.hp>0&&a.cls==='squad'){a.stun=Math.max(a.stun||0,stun);a.attack=0}
    }
    for(const o of defense.structures)if(o.cls==='tower'&&o.hp>0&&under(o))defense.shake(o,Math.round(men*built*might));
  }

  // Tà Pháp Sư. `thunder`: `every` so often, with someone within `reach`, a cast of `time` seconds
  // that `guard` wounds break. `built`: the share of `men` that a tower takes.
  monsters.sorcerer={...elite,name:['Tà Pháp Sư','Sorcerer'],hp:450,atk:12,
    thunder:{every:12,time:2.5,guard:150,reach:200,radius:40,spots:4,men:90,hero:60,built:.5,stun:.8},
    act(siege,m) {
      const def=monsters[m.kind].thunder,{tick}=siege.game;
      if(tick<m.thunderAt)return false;
      const spots=aim(siege,m,def);
      if(!spots||!siege.cast(m,{time:def.time,guard:def.guard,name:['Thiên Lôi Chú','Thunder spell'],spots,radius:def.radius,done:strike}))return false;
      m.thunderAt=tick+Math.round(def.every/dt);
      return true;
    }
  };

  // ---- Wave patterns, sent with `siege.surge` ----
  const wavePatterns={
    'human-wave':{name:['Biển người','Human wave'],kinds:{bandit:80}},
    'lightning-raid':{name:['Đột kích chớp nhoáng','Lightning raid'],kinds:{runner:50}},
    'iron-wall':{name:['Tường sắt','Iron wall'],kinds:{bandit:30,'dark-monk':3,breaker:4}},
    siege:{name:['Công thành','Siege'],kinds:{bandit:40,breaker:10}},
    ambush:{name:['Phục kích','Ambush'],kinds:{bandit:20,assassin:5,'poison-master':2}},
    'grand-invasion':{name:['Đại xâm lăng','Grand invasion'],kinds:{bandit:80,runner:20,breaker:5,'war-general':1,assassin:2,
      'poison-master':1,'dark-monk':1,sorcerer:1,'demon-healer':1}}
  };
  Object.assign(VK,{casting,wavePatterns});
})();
