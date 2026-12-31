// Hắc Long Vương, a boss: fire breath, marked lightning, a roar that routs soldiers, and two
// flights over the gates. All numbers are drafts. No DOM and nothing left to chance. Loaded after
// units.js. Everything he has under way is on him (`move`, `strip`, `fleeing`), so it ends with him.
(() => {
  const {monsters,stats,dist,clamp,topOf,follow,dt}=VK;
  // As in siege.js: raiders stand this far before a gate.
  const SILL=12;
  const less=t=>t-dt>.001?t-dt:0;
  const might=(siege,m)=>(m.growth??1)*siege.fury(m);
  const hero=(game,p)=>!(p.down>0)&&!(p.veil>0)&&!game.map.peaceful(p.x,p.y);
  // The heroes, soldiers and generals that `ok` allows.
  function ours(siege,ok) {
    const {game,defense}=siege;
    return [...game.players.filter(p=>hero(game,p)&&ok(p)),...(defense?.allies.filter(a=>a.hp>0&&ok(a))??[])];
  }
  function hurt(siege,m,o,men,heroes) {
    const {game,defense}=siege;
    if(game.players.includes(o))game.wound(o,Math.max(2,Math.round(heroes*might(siege,m)-stats(o).def)),m);
    else defense.wound(o,Math.round(men*might(siege,m)));
  }

  // ---- Breath ----
  // Where the fire will lie: ahead of him, and never beyond a standing gate, which then has it on
  // his side.
  function strip(siege,m) {
    const {long}=monsters[m.kind].breath,road=siege.roads[m.road],half=road.half??160;
    const gate=siege.defense?.wall(m.road,m.x,m.x-long)??null;
    const x0=gate?gate.x:m.x-long;
    return {x0,x1:x0+long,y:road.y,half,gate};
  }
  const inStrip=s=>o=>o.x>=s.x0&&o.x<=s.x1&&Math.abs(o.y-s.y)<=s.half;
  function burn(siege,m) {
    const s=m.strip,{harm}=monsters[m.kind].breath;
    if((s.next-=dt)<=.001) {
      s.next+=1;
      for(const o of ours(siege,inStrip(s)))hurt(siege,m,o,harm,harm);
    }
    if(!(s.left=less(s.left)))m.strip=null;
  }

  // ---- Lightning ----
  // Under the thickest groups first; what marks are left fall around the first of them.
  const spread=[[-64,-34],[58,42],[-36,58],[72,-46]];
  function aim(siege,m) {
    const {reach,radius,marks}=monsters[m.kind].bolts;
    let left=ours(siege,o=>dist(m,o)<=reach);
    const out=[];
    while(left.length&&out.length<marks) {
      let best=null,most=0;
      for(const o of left) {
        let n=0;
        for(const q of left)if(dist(o,q)<=radius)n++;
        if(n>most){most=n;best=o}
      }
      out.push({x:best.x,y:best.y});
      left=left.filter(o=>dist(best,o)>radius);
    }
    for(let i=0;out.length&&out.length<marks;i++)out.push({x:out[0].x+spread[i%4][0],y:out[0].y+spread[i%4][1]});
    return out;
  }

  // ---- Roar ----
  const routable=(siege,m)=>siege.defense?.allies.filter(a=>a.cls==='squad'&&a.hp>0&&dist(m,a)<=monsters[m.kind].roar.radius)??[];
  // They run toward the Hall, and stop at a standing gate. A stun a little over one step keeps the
  // core from leading them; it runs out by itself when he is gone.
  function flee(siege,m) {
    const {defense,game,hall}=siege;
    for(const a of m.fleeing) {
      if(!(a.hp>0)||!defense.allies.includes(a))continue;
      a.stun=Math.max(a.stun||0,.15);a.attack=0;a.face=-1;a.foe=undefined;
      const x=a.x,pace=(VK.arsenal[a.item].speed||80)*1.2*dt;
      const to={x:Math.max(hall.x+hall.rx+24,x-60),y:a.y},gate=defense.wall(a.road,x,x-pace-4);
      if(gate&&x>gate.x)to.x=Math.max(to.x,gate.x+4);
      if(x-to.x<1)continue;
      follow(game.map,a,to,pace);
      a.moving=true;
    }
    if(!(m.rout=less(m.rout)))m.fleeing=null;
  }

  // ---- Flight ----
  // What stands on road `i` between `x` and the Hall.
  function defences(siege,i,x) {
    const d=siege.defense;
    if(!d)return 0;
    const on=o=>o.road===i&&o.x<=x+60;
    return d.structures.filter(o=>on(o)&&o.hp>0).length+d.squads.filter(on).length;
  }
  // Where he comes down: at the same place along the open road with the least to stop him, or past
  // the next gate of his own when no other is open. Near the Hall, where the roads turn, he only hops.
  function landing(siege,m) {
    const {roads,hall,game,defense}=siege,least=hall.x+hall.rx+150;
    let road=m.road,x=m.x;
    if(x>least) {
      const others=roads.map((r,i)=>i).filter(i=>i!==m.road&&roads[i].open)
        .sort((a,b)=>defences(siege,a,m.x)-defences(siege,b,m.x)||a-b);
      if(others.length)road=others[0];
      else {
        const gate=defense?.gateBefore(m);
        x=Math.max(least,gate?gate.x-60:m.x-150);
      }
    }
    let y=road===m.road?m.y:roads[road].y+m.shift;
    if(!game.map.open(x,y))y=roads[road].y;
    return {road,x,y};
  }
  function takeoff(siege,m) {
    const {rise,fly,land,name}=monsters[m.kind].flight,to=landing(siege,m);
    m.flown=(m.flown||0)+1;m.phase=m.flown+1;
    m.air=true;m.charge=0;
    m.move={kind:'flight',name,time:rise+fly+land,left:rise+fly+land,from:{x:m.x,y:m.y},to};
    siege.game.event('phase',{id:m.id,kind:m.kind,n:m.phase});
    siege.game.event('dragonflight',{id:m.id,x:m.x,y:m.y});
  }
  // Up, across and down. The gates below do not hold him while he is in the air.
  function flying(siege,m,move) {
    const {rise,fly,radius,harm}=monsters[m.kind].flight,{from,to}=move;
    move.left=less(move.left);
    const k=clamp((move.time-move.left-rise)/fly,0,1),ease=k*k*(3-2*k);
    m.x=from.x+(to.x-from.x)*ease;m.y=from.y+(to.y-from.y)*ease;
    m.fence=null;
    if(move.left)return;
    m.move=null;m.air=false;
    m.x=to.x;m.y=to.y;m.road=to.road;
    m.aggro=m.prey=null;m.home={x:m.x,y:m.y,kind:m.kind};
    // Takes up the march again from where he is, behind whatever gate is now before him.
    siege.enlist(m);
    siege.quake(m,{radius,harm,stun:0});
  }

  const moves={
    breath:{
      ready(siege,m,move) {
        const s=strip(siege,m);
        move.strip=s;
        return !!s.gate||ours(siege,inStrip(s)).length>0;
      },
      done(siege,m,{strip:s}) {
        const {time}=monsters[m.kind].breath,{atk,raze=atk}=monsters[m.kind];
        // The gate may have fallen or been built while he drew breath: the fire lies where it was shown.
        if(s.gate?.hp>0)siege.defense.batter(s.gate,m,Math.round(raze*might(siege,m)));
        m.strip={x0:s.x0,x1:s.x1,y:s.y,half:s.half,left:time,next:0};
        siege.game.event('dragonfire',{id:m.id,x:(s.x0+s.x1)/2,y:s.y});
      }
    },
    bolts:{
      ready(siege,m,move){move.spots=aim(siege,m);return move.spots.length>0},
      done(siege,m,{spots}) {
        const {radius,men,hero:heroes}=monsters[m.kind].bolts;
        for(const {x,y} of spots)siege.game.event('dragonbolt',{x,y,radius});
        for(const o of ours(siege,o=>spots.some(s=>dist(s,o)<=radius)))hurt(siege,m,o,men,heroes);
      }
    },
    roar:{
      ready:(siege,m)=>routable(siege,m).length>0,
      done(siege,m) {
        const {radius,time}=monsters[m.kind].roar,list=routable(siege,m);
        siege.game.event('dragonroar',{id:m.id,x:m.x,y:m.y,radius});
        if(list.length){m.fleeing=list;m.rout=time}
      }
    }
  };

  // Once a step: true while a move holds him.
  function act(siege,m) {
    const def=monsters[m.kind];
    if(m.strip)burn(siege,m);
    const full=topOf(m);
    // The clocks start with his first fight.
    if(!m.clocks) {
      if(!(m.hp<full||m.posted||m.aggro!=null||m.prey!=null))return false;
      m.phase??=1;
      m.clocks=Object.fromEntries(Object.keys(moves).map(k=>[k,def[k].first]));
    }
    for(const k in m.clocks)m.clocks[k]=less(m.clocks[k]);
    const move=m.move;
    if(move) {
      if(move.kind==='flight')flying(siege,m,move);
      else if(!(move.left=less(move.left))) {
        m.move=null;
        moves[move.kind].done(siege,m,move);
      }
      return true;
    }
    // A health mark passed. Each is flown once, healed or not.
    if(m.hp<=full*def.phases[m.flown||0]){takeoff(siege,m);return true}
    for(const kind in moves) {
      if(m.clocks[kind])continue;
      const {every,wind,name}=def[kind],next={kind,name,time:wind,left:wind};
      if(!moves[kind].ready(siege,m,next))continue;
      m.clocks[kind]=every;m.move=next;m.charge=0;
      siege.game.event('dragonmove',{id:m.id,move:kind,x:m.x,y:m.y,time:wind});
      return true;
    }
    return false;
  }

  monsters['black-dragon']={name:['Hắc Long Vương','Black Dragon King'],hp:14000,atk:50,raze:150,speed:40,xp:0,coins:0,level:1,body:24,sight:130,stand:50,blow:70,
    respawn:12,boss:true,large:true,immune:true,crowd:false,behavior:'march',silver:300,exp:500,
    phases:[.6,.3],
    breath:{name:['Long Tức','Fire breath'],first:4,every:14,wind:1.2,long:220,time:6,harm:20},
    bolts:{name:['Lôi Đình Ấn','Marked lightning'],first:8,every:10,wind:1.1,marks:5,radius:36,reach:260,men:90,hero:55},
    roar:{name:['Long Ngâm','Dragon roar'],first:12,every:20,wind:.8,radius:180,time:2.5},
    flight:{name:['Đằng Vân','Cloud flight'],rise:1,fly:1.8,land:1,radius:90,harm:100},
    // In the air nothing reaches him.
    soften(siege,m,amount){return m.air?0:amount},
    act};

  // The routed run after the core has had its turn.
  (VK.siegeTicks??=[]).push(siege=>{
    if(siege.game.frozen||siege.phase==='lost')return;
    for(const m of siege.game.enemies)if(m.fleeing&&m.hp>0)flee(siege,m);
  });
})();
