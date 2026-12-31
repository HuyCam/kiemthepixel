// Xạ Nhật Thần Quân, a boss: he never marches on the Hall but stands far off the first thing of
// ours on his road and shoots it down; heroes in sight get his arrows too. Piercing arrow, rain of
// arrows and lock on are his moves. All numbers are drafts. No DOM and nothing left to chance.
// Everything he has under way is on him (`move`, `nock`, `arrows`), so it ends with him.
(() => {
  const {monsters,dist,stats,clamp,dt}=VK;
  const {moves,groups,blast,within,people,power,open}=VK.bossKit;
  const KIND='moon-archer';
  const harm=(siege,m,n)=>Math.round(n*power(siege,m));

  // ---- Where he stands, and his plain arrows ----
  // The first gate, tower, soldier or general on his road, seen from him, or null.
  function ahead(siege,m) {
    let best=null;
    if(siege.defense)for(const list of [siege.defense.structures,siege.defense.allies])for(const o of list)
      if(o.road===m.road&&o.hp>0&&o.x<m.x&&(!best||o.x>best.x))best=o;
    return best;
  }
  // The nearest hero he can see.
  function quarry(siege,m,reach) {
    let best=null,least=reach;
    for(const p of siege.game.players) {
      const d=dist(m,p);
      if(d<=least&&!(p.veil>0)&&open(siege.game,p)){least=d;best=p}
    }
    return best;
  }
  // The arrow leaves the string. A standing gate in its way takes it.
  function loose(siege,m,target) {
    const {game,defense,hall}=siege,road=siege.roads[m.road];
    let {hero,thing}=target;
    let o=hero!=null?game.players.find(p=>p.id===hero&&open(game,p)):thing??hall;
    if(!o||thing&&!(thing.hp>0))return;
    const gate=o!==hall&&Math.abs(o.y-road.y)<=road.half?defense?.wall(m.road,m.x,o.x):null;
    if(gate){o=thing=gate;hero=undefined}
    const tx=o===hall?hall.x+hall.rx:o.x,ty=o.cls==='gate'?clamp(m.y,o.y-o.half,o.y+o.half):o===hall?clamp(m.y,hall.y-hall.ry,hall.y+hall.ry):o.y;
    (m.arrows??=[]).push({x:m.x,y:m.y,tx,ty,t:0,life:Math.max(.1,dist(m,{x:tx,y:ty})/monsters[KIND].shot.speed),hero,thing});
    game.event('archershot',{id:m.id,x:m.x,y:m.y});
  }
  function arrive(siege,m,{hero,thing}) {
    const {game,defense}=siege,{atk,raze}=monsters[KIND];
    if(hero!=null) {
      const p=game.players.find(p=>p.id===hero&&open(game,p));
      if(p)game.wound(p,Math.max(2,Math.round(atk*power(siege,m)-stats(p).def)),m);
    } else if(!thing)siege.batter(m);
    else if(!(thing.hp>0))return;
    else if(thing.cls==='gate')defense.batter(thing,m,harm(siege,m,raze));
    else if(thing.cls==='tower')defense.shake(thing,harm(siege,m,raze));
    else defense.wound(thing,harm(siege,m,atk));
  }
  // In place of the march and the fight of other raiders.
  function stand(siege,m) {
    const def=monsters[KIND],{hall}=siege;
    const thing=ahead(siege,m),least=hall.x+hall.rx+def.keep,there=m.x<=(thing?Math.max(thing.x+def.post,least):least)+1;
    m.walking=false;
    if(m.nock) {
      if((m.nock.t+=dt)>=def.shot.draw-.001){loose(siege,m,m.nock.target);m.nock=null}
      return;
    }
    const hero=quarry(siege,m,def.sight),mark=hero??(there?thing??hall:null);
    if(mark) {
      m.face=mark.x>m.x?1:-1;
      if(m.cd<=0) {
        m.nock={t:0,target:hero?{hero:hero.id}:thing?{thing}:{}};m.cd=def.shot.every;
        // His first arrow is his first fight: it starts the clocks of his moves.
        m.posted=true;
        return;
      }
    }
    // `posted` is what the march sets for a raider at his place.
    if(there){m.posted=true;return}
    m.walking=true;
    siege.march(m,def.speed*(m.slow>0?1-m.slowBy:1)*dt,false);
  }

  // ---- Piercing arrow ----
  // The line from him along (ux, uy), cut short by a standing gate.
  function path(siege,m,ux,uy) {
    let {long}=monsters[KIND].pierce;
    const gate=siege.defense?.wall(m.road,m.x,m.x+ux*long);
    if(gate) {
      const cut=(gate.x-m.x)/ux;
      if(Math.abs(m.y+uy*cut-gate.y)<=gate.half)return {x:m.x,y:m.y,ux,uy,long:cut,gate};
    }
    return {x:m.x,y:m.y,ux,uy,long,gate:null};
  }
  const on=(line,o)=>{
    const x=o.x-line.x,y=o.y-line.y,along=x*line.ux+y*line.uy;
    return along>=0&&along<=line.long&&Math.abs(x*line.uy-y*line.ux)<=monsters[KIND].pierce.width/2+(o.body||0);
  };
  const pierce={
    every:()=>monsters[KIND].pierce.every,
    start(siege,m) {
      const {long}=monsters[KIND].pierce,road=siege.roads[m.road];
      const list=people(siege).filter(o=>o.x<m.x&&m.x-o.x<=long&&Math.abs(o.y-road.y)<=road.half);
      // Aimed where it goes through the most.
      let best=null,most=0;
      for(const o of list) {
        // However steeply `o` stands to him, the arrow stays on the road.
        const y=clamp(m.y+(o.y-m.y)*long/(m.x-o.x),road.y-road.half,road.y+road.half),d=Math.hypot(long,y-m.y);
        const line=path(siege,m,-long/d,(y-m.y)/d);
        let n=0;
        for(const q of list)if(on(line,q))n++;
        if(n>most){most=n;best=line}
      }
      if(!best){const line=path(siege,m,-1,0);if(line.gate)best=line}
      if(!best)return null;
      m.face=-1;
      return {label:['Xuyên Vân Tiễn','Piercing arrow'],line:best};
    },
    step(siege,m,move) {
      const def=monsters[KIND];
      if(move.t<def.pierce.wind-.001)return false;
      // A gate may have gone up or come down while he drew.
      const line=path(siege,m,move.line.ux,move.line.uy);
      blast(siege,m,o=>on(line,o),def.pierce.men,def.pierce.hero);
      if(line.gate)siege.defense.batter(line.gate,m,harm(siege,m,def.raze));
      siege.game.event('moonpierce',{id:m.id,x:line.x,y:line.y,tx:line.x+line.ux*line.long,ty:line.y+line.uy*line.long});
      return true;
    }
  };

  // ---- Rain of arrows ----
  // The spots the groups leave over fall around them.
  const spread=[[-62,-30],[56,40],[-34,58],[70,-44],[6,-66],[-72,34],[40,66],[-10,28],[84,8],[-50,-60]];
  const rain={
    every:()=>monsters[KIND].rain.every,
    start(siege,m) {
      const {reach,radius,spots:n}=monsters[KIND].rain,spots=groups(m,people(siege),reach,radius,n),found=spots.length;
      if(!found)return null;
      for(let i=0;spots.length<n;i++)spots.push({x:spots[i%found].x+spread[i%spread.length][0],y:spots[i%found].y+spread[i%spread.length][1]});
      return {label:['Vạn Tiễn Vũ','Rain of arrows'],spots,radius};
    },
    step(siege,m,move) {
      const {wind,men,hero}=monsters[KIND].rain;
      if(move.t<wind-.001)return false;
      const under=move.spots.map(s=>within(s,move.radius));
      blast(siege,m,o=>under.some(f=>f(o)),men,hero);
      siege.game.event('moonrain',{id:m.id,x:move.spots[0].x,y:move.spots[0].y,spots:move.spots,radius:move.radius});
      return true;
    }
  };

  // ---- Lock on ----
  // Where the arrow to (p.x, p.y) is stopped on the way: a standing gate, a tower or a soldier, or null.
  function cover(siege,m,p) {
    const {defense}=siege,dx=p.x-m.x,dy=p.y-m.y,long=dx*dx+dy*dy||1;
    let first=1;
    const meet=(o,wide)=>{
      const q=((o.x-m.x)*dx+(o.y-m.y)*dy)/long;
      if(q>.03&&q<.95&&q<first&&Math.hypot(o.x-m.x-dx*q,o.y-m.y-dy*q)<=wide)first=q;
    };
    for(const o of defense?.structures??[]) {
      if(!(o.hp>0))continue;
      if(o.cls!=='gate'){meet(o,o.body||12);continue}
      const q=(o.x-m.x)/dx;
      if(q>0&&q<1&&q<first&&Math.abs(m.y+dy*q-o.y)<=o.half)first=q;
    }
    for(const a of defense?.allies??[])if(a.hp>0)meet(a,9);
    return first<1?{x:m.x+dx*first,y:m.y+dy*first}:null;
  }
  const lock={
    every:()=>monsters[KIND].lock.every,
    start(siege,m) {
      const p=quarry(siege,m,monsters[KIND].lock.reach);
      if(!p)return null;
      m.face=p.x>m.x?1:-1;
      return {label:['Tỏa Hồn Tiễn','Locked on'],hero:p.id,at:{x:p.x,y:p.y},aim:null};
    },
    step(siege,m,move) {
      const def=monsters[KIND],{wind,late,escape}=def.lock,{game}=siege;
      // Gone, down or hidden: the mark is lost.
      const p=game.players.find(p=>p.id===move.hero&&open(game,p)&&!(p.veil>0));
      if(!p)return true;
      m.face=p.x>m.x?1:-1;
      // The mark follows him, then holds still; he has until the arrow flies to leave it.
      if(!move.aim){move.at={x:p.x,y:p.y};if(move.t>=wind-late-.001)move.aim=move.at}
      if(move.t<wind-.001)return false;
      const dodged=dist(p,move.aim)>=escape,spot=dodged?move.aim:p,stop=cover(siege,m,spot);
      if(!dodged&&!stop)blast(siege,m,o=>o===p,0,def.lock.harm);
      game.event('moonlock',{id:m.id,x:m.x,y:m.y,tx:(stop??spot).x,ty:(stop??spot).y,hit:!dodged&&!stop,blocked:!!stop});
      return true;
    }
  };
  const special=moves({lock,pierce,rain});

  monsters[KIND]={name:['Xạ Nhật Thần Quân','Moon Archer'],hp:9000,atk:45,raze:90,speed:40,xp:0,coins:0,level:1,body:10,sight:420,stand:420,blow:32,
    respawn:12,boss:true,large:true,immune:true,crowd:false,behavior:'march',silver:300,exp:500,
    post:420,keep:500,shot:{every:1.6,draw:.4,speed:620},
    pierce:{every:12,wind:1.2,long:600,width:24,men:90,hero:55},
    rain:{every:15,wind:1,reach:500,spots:10,radius:34,men:45,hero:30},
    lock:{every:20,wind:2,late:.5,escape:60,reach:600,harm:120},
    act(siege,m) {
      if(special(siege,m)){m.walking=false;m.nock=null}
      else stand(siege,m);
      return true;
    }
  };
  // His arrows in the air, once a step.
  (VK.siegeTicks??=[]).push(siege=>{
    if(siege.game.frozen||siege.phase==='lost')return;
    for(const m of siege.game.enemies) {
      if(m.kind!==KIND)continue;
      if(!(m.hp>0)){m.arrows=m.nock=m.move=null;continue}
      if(!m.arrows)continue;
      m.arrows=m.arrows.filter(a=>{
        if((a.t+=dt)<a.life-.001)return true;
        arrive(siege,m,a);
        return false;
      });
    }
  });
})();
