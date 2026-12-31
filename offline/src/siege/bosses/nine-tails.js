// Cửu Vĩ Yêu Hồ, a boss: charm, doubles and fox fires. All numbers are drafts. No DOM and nothing
// left to chance. Loaded after units.js. Her doubles are raiders of her own kind with `double`, her
// fires are on her (`foxfires`), and the soldiers she has charmed are in `siege.thralls`.
(() => {
  const {monsters,stats,dist,topOf,follow,dt}=VK;
  const tau=2*Math.PI;
  // How near a charmed man and one of ours must be to strike each other, how far he looks for one,
  // and how long his blow is seen.
  const TOUCH=34,SEEK=220,STRIKE=.35;
  const less=t=>t-dt>.001?t-dt:0;
  const might=(siege,m)=>(m.growth??1)*siege.fury(m);
  const hero=(game,p)=>!(p.down>0)&&!(p.veil>0)&&!game.map.peaceful(p.x,p.y);

  // Whom her charm can take: soldiers only, the nearest first.
  const charmable=(siege,m)=>siege.defense?.allies.filter(a=>a.cls==='squad'&&a.hp>0&&dist(m,a)<=monsters[m.kind].charm.radius)??[];
  // Whom a fox fire can follow: heroes, soldiers and generals.
  function nearest(siege,from,reach) {
    const {game,defense}=siege;
    let best=null,least=reach;
    for(const p of game.players)if(hero(game,p)&&dist(from,p)<=least){least=dist(from,p);best=p}
    if(defense)for(const a of defense.allies)if(a.hp>0&&dist(from,a)<=least){least=dist(from,a);best=a}
    return best;
  }
  const doubled=(game,m)=>game.enemies.some(d=>d.double&&d.of===m.id&&d.hp>0);

  const moves={
    charm:{
      ready:(siege,m)=>charmable(siege,m).length>0,
      done(siege,m) {
        const {defense,game}=siege,{most,time}=monsters[m.kind].charm;
        const taken=charmable(siege,m).sort((a,b)=>dist(m,a)-dist(m,b)).slice(0,most);
        if(!taken.length)return;
        // While charmed he is none of ours: no order, no healing and no raider's blow reaches him.
        defense.allies=defense.allies.filter(a=>!taken.includes(a));
        for(const a of taken) {
          Object.assign(a,{stun:0,moving:false,attack:0,cd:0,foe:undefined});
          siege.thralls.push({a,owner:m,squad:defense.squads.find(s=>s.id===a.squad),left:time});
          game.event('foxcharmed',{id:m.id,x:a.x,y:a.y});
        }
      }
    },
    doubles:{
      ready:(siege,m)=>siege.roads.some((r,i)=>r.open&&i!==m.road)&&!doubled(siege.game,m),
      done(siege,m) {
        const {hp}=monsters[m.kind].doubles;
        siege.roads.forEach((r,i)=>{
          if(!r.open||i===m.road)return;
          const d=siege.send(m.kind,i,{along:m.at||0,max:hp,double:true,of:m.id});
          if(d)siege.game.event('foxdouble',{id:d.id,x:d.x,y:d.y});
        });
      }
    },
    flames:{
      ready:(siege,m)=>!!nearest(siege,m,monsters[m.kind].flames.reach),
      done(siege,m) {
        const {count,time}=monsters[m.kind].flames;
        m.foxfires=Array.from({length:count},(_,i)=>({x:m.x+Math.cos(i*tau/count)*36,y:m.y+Math.sin(i*tau/count)*24,left:time}));
        siege.game.event('foxflames',{id:m.id,x:m.x,y:m.y});
      }
    }
  };

  // Her fires go after whoever is nearest, and burn him or burn out.
  function burn(siege,m) {
    const {game,defense}=siege,{speed,harm}=monsters[m.kind].flames;
    m.foxfires=m.foxfires.filter(f=>{
      if((f.left-=dt)<=.001)return false;
      const o=nearest(siege,f,Infinity);
      if(!o)return true;
      const d=dist(f,o),step=Math.min(d,speed*dt);
      if(d){f.x+=(o.x-f.x)/d*step;f.y+=(o.y-f.y)/d*step}
      if(d-step>10)return true;
      const blow=harm*might(siege,m);
      if(game.players.includes(o))game.wound(o,Math.max(2,Math.round(blow-stats(o).def)),m);
      else defense.wound(o,Math.round(blow));
      game.event('foxburn',{x:o.x,y:o.y});
      return false;
    });
  }

  // Once a step: true while she gathers a move and does nothing else.
  function act(siege,m) {
    // A double only walks and strikes.
    if(m.double)return false;
    if(m.foxfires?.length)burn(siege,m);
    const def=monsters[m.kind];
    // The clocks start with her first fight.
    if(!m.clocks) {
      if(!(m.hp<topOf(m)||m.posted||m.aggro!=null||m.prey!=null))return false;
      m.clocks=Object.fromEntries(Object.keys(moves).map(k=>[k,def[k].first]));
    }
    for(const k in m.clocks)m.clocks[k]=less(m.clocks[k]);
    const move=m.move;
    if(move) {
      if((move.left=less(move.left)))return true;
      m.move=null;
      moves[move.kind].done(siege,m);
      return true;
    }
    for(const kind in moves) {
      if(m.clocks[kind]||!moves[kind].ready(siege,m))continue;
      const {every,wind,name}=def[kind];
      m.clocks[kind]=every;m.move={kind,name,time:wind,left:wind};m.charge=0;
      siege.game.event('foxmove',{id:m.id,move:kind,x:m.x,y:m.y,time:wind});
      return true;
    }
    return false;
  }

  monsters['nine-tails']={name:['Cửu Vĩ Yêu Hồ','Nine-Tailed Fox'],hp:9000,atk:35,raze:150,speed:50,xp:0,coins:0,level:1,body:14,sight:120,stand:40,blow:56,
    respawn:12,boss:true,large:true,immune:true,crowd:false,behavior:'march',silver:300,exp:500,
    charm:{name:['Mê Hồn Thuật','Charm'],first:6,every:16,wind:1,radius:160,most:5,time:8},
    doubles:{name:['Phân Thân','Doubles'],first:11,every:25,wind:1,hp:400},
    flames:{name:['Hồ Hỏa','Fox fire'],first:2,every:9,wind:.8,count:5,reach:320,speed:80,harm:40,time:5},
    act};

  // ---- What is not done on her own turn ----
  // The man goes back to us, where he stands.
  function release(defense,a) {
    Object.assign(a,{moving:false,attack:0,cd:0,foe:undefined});
    defense.allies.push(a);
    defense.game.event('foxfreed',{x:a.x,y:a.y});
  }
  // A charmed man goes for the nearest of ours, who strikes back.
  function turned(siege,t) {
    const {game,defense}=siege,{a}=t,def=VK.arsenal[a.item];
    a.hit=less(a.hit);a.attack=less(a.attack);a.cd=less(a.cd);a.moving=false;
    let foe=null,least=SEEK;
    for(const o of defense.allies) {
      if(o.cls!=='squad'||!(o.hp>0))continue;
      const d=dist(a,o);
      if(d<least&&!defense.wall(a.road,a.x,o.x)){least=d;foe=o}
    }
    // With none of ours in sight he goes to her side.
    const to=foe||(dist(a,t.owner)>40&&!defense.wall(a.road,a.x,t.owner.x)?t.owner:null);
    if(!to)return;
    a.face=to.x<a.x?-1:1;
    if(foe&&least<=TOUCH) {
      if(a.cd||!def.atk)return;
      a.cd=def.every;a.attack=STRIKE;
      defense.wound(foe,def.atk);
    } else {
      follow(game.map,a,to,(def.speed||80)*dt);
      a.moving=true;
    }
  }
  function struckBack(siege) {
    const {defense}=siege;
    for(const o of defense.allies) {
      if(o.cls!=='squad'||!(o.hp>0))continue;
      o.thrallCd=less(o.thrallCd||0);
      if(o.thrallCd||o.stun>0)continue;
      const t=siege.thralls.find(t=>t.a.hp>0&&dist(o,t.a)<=TOUCH+4);
      const def=VK.arsenal[o.item];
      if(!t||!def.atk)continue;
      o.thrallCd=def.every;o.attack=STRIKE;o.face=t.a.x<o.x?-1:1;
      t.a.hp=Math.max(0,t.a.hp-Math.max(1,Math.round(def.atk*(1-(VK.arsenal[t.a.item].guard||0)))));
      t.a.hit=.17;
    }
  }
  (VK.siegeTicks??=[]).push(siege=>{
    const {game,defense}=siege;
    // Her doubles go with her.
    // No list is made in the steps where nobody goes.
    let gone;
    for(const d of game.enemies)if(d.double&&d.hp>0&&!(game.foe(d.of)?.hp>0))(gone??=[]).push(d);
    if(gone)for(const d of gone){game.event('foxpoof',{x:d.x,y:d.y});game.remove(d.id)}
    if(!siege.thralls?.length)return;
    const still=game.frozen||siege.phase==='lost';
    siege.thralls=siege.thralls.filter(t=>{
      // A squad that is gone, or a battle begun anew, takes its men with it.
      if(!defense.squads.includes(t.squad))return false;
      if(t.owner.hp>0&&(still||(t.left-=dt)>.001)){if(!still)turned(siege,t);return true}
      release(defense,t.a);
      return false;
    });
    if(still)return;
    struckBack(siege);
    siege.thralls=siege.thralls.filter(t=>{
      if(t.a.hp>0)return true;
      // He falls as one of ours, so that his squad is counted right.
      defense.allies.push(t.a);
      defense.wound(t.a,1e9);
      return false;
    });
  });
})();
