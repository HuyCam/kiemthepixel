// Bất Tử Hỏa Phượng, a boss who hovers: a burning road, falling fire, and an egg she leaves the
// first time she falls, from which she rises once unless it is broken. All numbers are drafts. No
// DOM and nothing left to chance. What she has under way is on her (`move`, `strip`, `egg`).
(() => {
  const {monsters,topOf,dt}=VK;
  const {moves,groups,blast,within,people,power}=VK.bossKit;
  const KIND='ash-phoenix';
  // As in siege.js: the share of a wound that gets through under a war general's banner.
  const BANNER=.8;
  const less=t=>t-dt>.001?t-dt:0;

  // ---- Burning road ----
  // Ahead of her and the road wide, never beyond a standing gate, which then has it on her side.
  function strip(siege,m) {
    const {long}=monsters[KIND].burn,road=siege.roads[m.road];
    const gate=siege.defense?.wall(m.road,m.x,m.x-long)??null,x0=gate?gate.x:m.x-long;
    return {x0,x1:x0+long,y:road.y,half:road.half,gate};
  }
  const inStrip=s=>o=>o.x>=s.x0&&o.x<=s.x1&&Math.abs(o.y-s.y)<=s.half;
  const burn={
    every:()=>monsters[KIND].burn.every,
    start(siege,m) {
      const s=strip(siege,m);
      if(!s.gate&&!people(siege).some(inStrip(s)))return null;
      m.face=-1;
      return {label:['Hỏa Vũ Liệu Nguyên','Burning road'],strip:s};
    },
    step(siege,m,move) {
      const {wind,time}=monsters[KIND].burn,{raze}=monsters[KIND];
      if(move.t<wind-.001)return false;
      // The fire lies where it was shown, whether or not the gate still stands.
      const {x0,x1,y,half,gate}=move.strip;
      if(gate?.hp>0)siege.defense.batter(gate,m,Math.round(raze*power(siege,m)));
      m.strip={x0,x1,y,half,left:time,next:dt};
      siege.game.event('phoenixfire',{id:m.id,x:(x0+x1)/2,y,x0,x1});
      return true;
    }
  };

  // ---- Falling fire ----
  const towers=siege=>siege.defense?.structures.filter(o=>o.cls==='tower'&&o.hp>0)??[];
  const spread=[[-60,-32],[58,38],[-30,56],[66,-46],[4,-64],[-70,36]];
  const fall={
    every:()=>monsters[KIND].fall.every,
    start(siege,m) {
      const {reach,radius,spots:n}=monsters[KIND].fall;
      const spots=groups(m,[...people(siege),...towers(siege)],reach,radius,n),found=spots.length;
      if(!found)return null;
      for(let i=0;spots.length<n;i++)spots.push({x:spots[i%found].x+spread[i%6][0],y:spots[i%found].y+spread[i%6][1]});
      return {label:['Thiên Hỏa','Falling fire'],spots,radius};
    },
    step(siege,m,move) {
      const def=monsters[KIND],{wind,men,hero}=def.fall;
      if(move.t<wind-.001)return false;
      const under=move.spots.map(s=>within(s,move.radius)),hit=o=>under.some(f=>f(o));
      blast(siege,m,hit,men,hero);
      for(const o of towers(siege))if(hit(o))siege.defense.shake(o,Math.round(def.raze/2*power(siege,m)));
      siege.game.event('phoenixfall',{id:m.id,x:move.spots[0].x,y:move.spots[0].y,spots:move.spots,radius:move.radius});
      return true;
    }
  };
  const special=moves({burn,fall});

  // ---- The egg ----
  // The blow that would fell her leaves an egg with its own health. `through` is what of that blow
  // gets through, and the caller takes it off right after.
  function lay(siege,m,through) {
    const {health,time}=monsters[KIND].egg;
    m.egg={left:time,full:topOf(m)};
    m.max=health;m.hp=health+through;
    m.move=m.strip=null;m.charge=m.burn=m.venom=m.slow=m.stun=m.held=m.frozen=0;
    siege.defense?.fires.delete(m.id);
    siege.game.event('phoenixegg',{id:m.id,x:m.x,y:m.y,time});
  }
  function hatch(siege,m) {
    const {might,back}=monsters[KIND].egg;
    m.max=m.egg.full;m.hp=Math.round(m.max*back);
    m.egg=null;m.reborn=true;m.phase=2;m.growth=(m.growth??1)*might;m.cd=1;
    siege.game.event('phoenixhatch',{id:m.id,x:m.x,y:m.y});
    siege.game.event('phase',{id:m.id,kind:m.kind,n:2});
  }

  monsters[KIND]={name:['Bất Tử Hỏa Phượng','Ash Phoenix'],hp:10000,atk:45,raze:150,speed:55,xp:0,coins:0,level:1,body:14,sight:130,stand:36,blow:52,
    respawn:12,boss:true,large:true,immune:true,crowd:false,behavior:'march',silver:300,exp:500,
    burn:{every:15,wind:1.2,long:220,time:6,harm:18},
    fall:{every:9,wind:1,reach:260,spots:6,radius:34,men:70,hero:45},
    egg:{health:2500,time:15,back:.5,might:1.25},
    // An egg does nothing.
    act:(siege,m)=>m.egg?true:special(siege,m),
    soften(siege,m,amount) {
      if(m.egg||m.reborn||m.endless||!(m.hp>0))return amount;
      const through=m.led&&amount?Math.max(1,Math.round(amount*BANNER)):amount;
      if(through>=m.hp)lay(siege,m,through);
      return amount;
    }
  };
  // Once a step: the fire on the road, and the egg's time.
  (VK.siegeTicks??=[]).push(siege=>{
    const {game}=siege;
    if(game.frozen||siege.phase==='lost')return;
    for(const m of game.enemies) {
      if(m.kind!==KIND)continue;
      if(!(m.hp>0)){m.strip=m.move=m.egg=null;continue}
      const s=m.strip;
      if(s) {
        const {harm}=monsters[KIND].burn;
        if((s.next-=dt)<=.001){s.next+=1;blast(siege,m,inStrip(s),harm,harm)}
        if(!(s.left=less(s.left)))m.strip=null;
      }
      if(m.egg&&!(m.egg.left=less(m.egg.left)))hatch(siege,m);
    }
  });
})();
