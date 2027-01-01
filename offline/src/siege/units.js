// The raiders that only a siege has. All numbers are drafts. `raze` is a blow against anything
// built, `atk` one against heroes and soldiers; `silver` is what killing one pays, `exp` what a
// battle hero learns from it.
(() => {
  const {monsters,clamp,dist,stats,dt}=VK;
  const less=t=>t-dt>.001?t-dt:0;
  Object.assign(monsters.bandit,{silver:5,exp:10});
  // Runs for the Hall and minds nobody; only a gate stops it.
  monsters.runner={name:['Phi Tặc','Runner'],hp:120,atk:10,raze:10,speed:150,xp:0,coins:0,level:1,body:0,sight:0,stand:21,blow:32,
    respawn:12,crowd:true,behavior:'march',heedless:true,silver:8,exp:8};
  // Slow and heavy, five times a bandit's blow against anything built. `stubborn`: it turns only on
  // one within its sight, and goes back to its work as soon as he is out of it.
  monsters.breaker={name:['Phá Thành Binh','Gate breaker'],hp:6000,atk:24,raze:60,speed:38,xp:0,coins:0,level:1,body:4,sight:40,stand:24,blow:34,
    respawn:12,crowd:true,behavior:'march',stubborn:true,silver:30,exp:60};
  // Bashes like any bandit, slower and far harder to fell. Arrows do it `ARROWS` of their harm: those
  // of the arrow towers and the archer soldiers. Spells, blows and crossbow bolts are not reduced.
  const ARROWS=.4;
  const arrow=by=>by?.unit==='archer'||by?.item==='arrow-tower';
  monsters['shield-guard']={name:['Thuẫn Tặc','Shield guard'],hp:1050,atk:18,raze:14,speed:55,xp:0,coins:0,level:1,body:0,sight:66,stand:21,blow:32,
    respawn:12,crowd:true,behavior:'march',silver:12,exp:18,
    soften:(siege,m,amount)=>arrow(siege.striker)&&amount?Math.max(1,Math.round(amount*ARROWS)):amount};
  // ---- Cung Tặc ----
  // `bow`: how far he shoots, seconds to draw, seconds from one draw to the next, and how fast an
  // arrow flies. `m.aim` is what he is after: a hero, a soldier, a tower or a gate of his road.
  const open=(game,p)=>!(p.down>0)&&!(p.veil>0)&&!game.map.peaceful(p.x,p.y);
  // Where to aim: a gate is as long as its road is wide.
  const mark=(from,o)=>o.cls==='gate'?{x:o.x,y:clamp(from.y,o.y-o.half,o.y+o.half)}:o;
  const far=(m,o)=>dist(m,mark(m,o))-(o.body||0);
  // A hero has no `cls`; the rest are of the defense.
  const there=(game,o)=>o.cls?o.hp>0:o.hp>0&&open(game,o);
  // Whether `m` can still shoot at `o`. Behind a standing gate only the gate is in reach.
  const aimable=(siege,m,o,range)=>there(siege.game,o)&&far(m,o)<=range&&(o.cls==='gate'?o.x<m.x:!siege.shut(m,o));
  // The nearest of his road within range, or null. A search over the men and works of the defense:
  // only when he looks for a mark or draws.
  function sought(siege,m,range) {
    const {game,defense}=siege,road=siege.roads[m.road];
    let best=null,least=range;
    const look=o=>{
      const d=far(m,o);
      if(d<=least&&aimable(siege,m,o,range)&&game.map.visible(m,mark(m,o))){best=o;least=d}
    };
    if(defense) {
      for(const o of defense.allies)if(o.road===m.road)look(o);
      for(const o of defense.structures)if(o.road===m.road)look(o);
    }
    for(const p of game.players)if(Math.abs(p.y-road.y)<=(road.half??160))look(p);
    return best;
  }
  function loose(siege,m,bow) {
    const o=m.aim,at=mark(m,o),life=Math.max(.1,dist(m,at)/bow.fly);
    siege.bolts.push({by:m,at:o,road:m.road,fx:m.x,fy:m.y,x:m.x,y:m.y,tx:at.x,ty:at.y,t:0,life});
    m.loosed=.2;
  }
  // True while he stands and shoots; else he marches on like anyone.
  function archer(siege,m) {
    const {bow}=monsters[m.kind],{tick}=siege.game;
    // A stun or a freeze keeps him from coming here, and breaks the draw.
    if(m.seen!==tick-1)m.nock=0;
    m.seen=tick;
    if(m.loosed>0)m.loosed=less(m.loosed);
    if(m.aim&&!aimable(siege,m,m.aim,bow.range)){m.nock=0;m.aim=sought(siege,m,bow.range)}
    else if(!m.aim&&(tick+m.id)%10===0)m.aim=sought(siege,m,bow.range);
    if(!m.aim)return false;
    if(m.nock>0) {
      if(!(m.nock=less(m.nock)))loose(siege,m,bow);
    } else if(m.cd<=.001) {
      m.aim=sought(siege,m,bow.range)??m.aim;
      m.nock=bow.draw;m.cd=bow.every;
    }
    m.face=m.aim.x>m.x?1:-1;
    return true;
  }
  // An arrow lands on what it was shot at, unless a standing gate is in its way.
  function strike(siege,m,o) {
    const {game,defense}=siege,{atk,raze=atk}=monsters[m.kind],power=(m.growth??1)*siege.fury(m);
    if(o.cls==='gate')defense.batter(o,m,Math.round(raze*power));
    else if(o.cls==='tower')defense.shake(o,Math.round(raze*power));
    else if(o.cls)defense.wound(o,Math.round(atk*power));
    else game.wound(o,Math.max(2,Math.round(atk*power-stats(o).def)),m.hp>0?m:undefined);
  }
  // The arrows in the air, once a step.
  function flight(siege) {
    const {game,defense,bolts}=siege;
    if(!bolts.length||game.frozen)return;
    if(siege.phase==='lost'){bolts.length=0;return}
    let n=0;
    for(const b of bolts) {
      const o=b.at,live=there(game,o);
      // It follows its mark; a mark that is gone leaves it flying to where that stood.
      if(live){const at=mark({y:b.fy},o);b.tx=at.x;b.ty=at.y}
      const k=Math.min(1,(b.t+=dt)/b.life);
      b.x=b.fx+(b.tx-b.fx)*k;b.y=b.fy+(b.ty-b.fy)*k;
      const gate=defense?.wall(b.road,b.fx,b.x);
      if(gate)strike(siege,b.by,gate);
      else if(k<1)bolts[n++]=b;
      else if(live)strike(siege,b.by,o);
    }
    bolts.length=n;
  }
  (VK.siegeTicks??=[]).push(flight);
  // `every`: seconds between his blows once he stands at the Hall.
  monsters['archer-raider']={name:['Cung Tặc','Archer'],hp:80,atk:12,raze:10,speed:75,xp:0,coins:0,level:1,body:0,sight:0,stand:21,blow:32,
    respawn:12,crowd:true,behavior:'march',heedless:true,silver:6,exp:10,every:1.6,act:archer,bow:{range:160,draw:.35,every:1.6,fly:320}};
  // ---- Chiến Cổ Binh ----
  // `drum`: seconds from beat to beat, how far one is heard, how long it lasts on those who hear it,
  // and how much faster they strike; `Siege.muster` plays that out. Heard again, it lasts anew and
  // is no stronger. He strikes nobody. A stun or a freeze keeps him from coming here, and holds the
  // beat. One search a beat.
  function drummer(siege,m) {
    const {drum}=monsters[m.kind];
    if((m.beat=(m.beat??drum.every)-dt)>.001)return false;
    m.beat+=drum.every;
    for(const o of siege.game.enemies)
      if(o!==m&&o.road===m.road&&o.hp>0&&monsters[o.kind].crowd&&dist(m,o)<=drum.radius){o.drum=drum.time;o.drumBy=drum.more}
    // He marches on as he beats.
    return false;
  }
  monsters.drummer={name:['Chiến Cổ Binh','Drummer'],hp:200,atk:0,raze:0,speed:65,xp:0,coins:0,level:1,body:0,sight:0,stand:21,blow:32,
    respawn:12,crowd:true,behavior:'march',heedless:true,harmless:true,silver:10,exp:12,act:drummer,drum:{every:2,radius:120,time:2.5,more:.2}};
  // The first elite. `aura`: how far from him raiders strike harder and take less, see siege.js.
  monsters['war-general']={name:['Phản Tướng','War general'],hp:75000,atk:30,raze:40,speed:60,xp:0,coins:0,level:1,body:6,sight:90,stand:30,blow:44,
    respawn:12,elite:true,aura:150,crowd:false,behavior:'march',silver:100,exp:150};
  // The first boss. `iron` and `stomp` are his special moves, in seconds, played by `Siege.special`.
  // `take`: the share of a wound that gets through his iron body.
  monsters.overlord={name:['Thiết Giáp Bá Vương','Ironclad Overlord'],hp:960000,atk:45,raze:150,speed:34,xp:0,coins:0,level:1,body:14,sight:120,stand:40,blow:56,
    respawn:12,boss:true,large:true,immune:true,crowd:false,behavior:'march',silver:300,exp:500,
    iron:{first:10,every:25,time:7,take:.3},stomp:{every:12,wind:1.1,radius:110,harm:60,stun:2}};
})();
