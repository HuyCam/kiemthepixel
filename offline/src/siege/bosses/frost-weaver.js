// Hàn Băng Tiên Tử, a boss: the frozen road, the ice prison and the ice flowers. All numbers are
// drafts. No DOM and nothing left to chance. Uses `VK.bossKit`, see patriarch.js. What she makes is
// on her and ends with her: the strips (`frost`), the soldiers in ice (`ice`) and the shells around
// heroes (`prisons`). Her flowers are foes of the kind `ice-flower`, which heroes strike like any
// other; nobody else does.
(() => {
  const {monsters,dist,dt}=VK;
  // A hero moved farther than this in one step did not walk there.
  const STEP=20;
  const less=t=>t-dt>.001?t-dt:0;
  const kit=()=>VK.bossKit;
  const squads=siege=>siege.defense?.allies.filter(a=>a.cls==='squad'&&a.hp>0)??[];
  const towers=siege=>siege.defense?.structures.filter(o=>o.cls==='tower'&&o.hp>0)??[];

  // ---- A wound that breaks the ice ----
  // Wrapped on the first use, as defense.js loads after the bosses.
  let hooked=false;
  function hook() {
    if(hooked||!VK.Defense)return;
    hooked=true;
    const {prototype}=VK.Defense,{wound}=prototype;
    prototype.wound=function(o,amount) {
      const was=o.hp;
      wound.call(this,o,amount);
      if(!o.iced||was-o.hp<monsters['frost-weaver'].road.thaw)return;
      o.iced=false;
      this.game.event('icecrumble',{x:o.x,y:o.y});
    };
  }

  // ---- The frozen road ----
  // How far along a track the point nearest to `o` is, and how far off `o` is. As in siege.js.
  function project(line,o) {
    let s=0,off=Infinity;
    for(const l of line.legs) {
      const x=o.x-l.x,y=o.y-l.y,along=Math.max(0,Math.min(l.long,x*l.cx+y*l.cy)),d=Math.hypot(x-l.cx*along,y-l.cy*along);
      if(d<=off){off=d;s=l.from+along}
    }
    return {s,off};
  }
  function pointAt(line,s) {
    const l=line.legs.findLast(l=>s>=l.from)||line.legs[0],along=Math.min(s-l.from,l.long);
    return {x:l.x+l.cx*along,y:l.y+l.cy*along};
  }
  // The strip before her on her road, the road wide; no gate ends it. Track 3 runs an eighth of the
  // half width beside the middle, which the points put right.
  function strip(siege,m) {
    const {long}=monsters[m.kind].road,line=siege.lines[m.road][3],half=siege.roads[m.road].half??160;
    const {s}=project(line,m),len=Math.max(0,Math.min(long,line.total-s)),east=m.x+20;
    const points=[];
    for(let i=0;i<=10;i++){const p=pointAt(line,s+len*i/10);points.push({x:p.x,y:p.y+half/8})}
    return {line,s,len,half,east,points};
  }
  function inside(z,o) {
    if(o.x>z.east)return false;
    const at=project(z.line,o);
    return at.s>=z.s-1&&at.s<=z.s+z.len+1&&at.off<=z.half*1.125+(o.body||0);
  }
  const road={
    every:m=>monsters[m.kind].road.every,
    start(siege,m) {
      if(m.road===undefined)return null;
      const band=strip(siege,m);
      if(![...kit().people(siege),...towers(siege)].some(o=>inside(band,o)))return null;
      m.face=-1;
      return {label:['Băng Phong Lộ','Frozen road'],band};
    },
    step(siege,m,move) {
      const {wind,time}=monsters[m.kind].road,{game}=siege;
      if(move.t<wind-.001)return false;
      const z={...move.band,left:time,seen:{}};
      // Where the heroes stand now, to measure their steps from.
      for(const p of game.players)z.seen[p.id]={x:p.x,y:p.y,in:inside(z,p)};
      (m.frost??=[]).push(z);
      for(const a of squads(siege)) {
        if(!inside(z,a))continue;
        a.iced=true;a.moving=false;a.attack=0;a.stun=Math.max(a.stun||0,2*dt);
        const held=(m.ice??=[]).find(e=>e.a===a);
        if(held)held.left=time;
        else m.ice.push({a,left:time});
      }
      game.event('frostroad',{id:m.id,x:m.x,y:m.y,points:z.points,half:z.half});
      return true;
    }
  };

  // ---- The ice prison ----
  const caged=(siege,p)=>siege.game.enemies.some(m=>m.kind==='frost-weaver'&&m.hp>0&&m.prisons?.some(q=>q.id===p.id));
  const prison={
    every:m=>monsters[m.kind].prison.every,
    start(siege,m) {
      const {reach,radius}=monsters[m.kind].prison,{game}=siege;
      let best=null,least=reach;
      for(const p of game.players)
        if(kit().open(game,p)&&!(p.veil>0)&&dist(m,p)<=least&&!caged(siege,p)){least=dist(m,p);best=p}
      if(!best)return null;
      m.face=best.x>m.x?1:-1;
      return {label:['Huyền Băng Ngục','Ice prison'],id:best.id,x:best.x,y:best.y,radius};
    },
    step(siege,m,move) {
      const {wind,time,hp,radius}=monsters[m.kind].prison,{game}=siege;
      if(move.t<wind-.001)return false;
      const p=game.players.find(p=>p.id===move.id);
      // Out of the circle in time, and the ice closes on nothing.
      if(p&&kit().open(game,p)&&dist(p,move)<=radius&&!caged(siege,p)) {
        (m.prisons??=[]).push({id:p.id,x:p.x,y:p.y,left:time,hp,max:hp,attack:p.attack});
        p.moving=false;
        game.event('iceshell',{x:p.x,y:p.y});
      }
      return true;
    }
  };

  // ---- The ice flowers ----
  const flowers={
    every:m=>monsters[m.kind].flowers.every,
    start(siege,m) {
      const {reach,radius,count}=monsters[m.kind].flowers,{map}=siege.game;
      const spots=kit().groups(m,kit().people(siege),reach,radius*2,count);
      if(!spots.length)return null;
      // Those left over grow around the groups, turned by the golden angle so none lie alike.
      for(let i=spots.length,n=i;i<count;i++) {
        const c=spots[i%n],a=i*2.4,o={x:c.x+Math.cos(a)*radius*1.3,y:c.y+Math.sin(a)*radius*1.3};
        spots.push(map.open(o.x,o.y)?o:{x:c.x,y:c.y});
      }
      return {label:['Băng Hoa Trận','Ice flowers'],spots,radius};
    },
    step(siege,m,move) {
      const {wind,time,radius}=monsters[m.kind].flowers,{game}=siege;
      if(move.t<wind-.001)return false;
      for(const at of move.spots) {
        // `slain` is set from the start: a flower pays nothing and counts as no kill.
        const f=game.spawn('ice-flower',at,{once:true,slain:true,of:m.id,left:time,radius});
        game.event('icebud',{x:f.x,y:f.y});
      }
      return true;
    }
  };

  // ---- What goes on after a move, once a step ----
  function release(e){e.a.iced=false}
  function over(siege,m) {
    m.ice?.forEach(release);
    for(const q of m.prisons??[])siege.game.event('icecrumble',{x:q.x,y:q.y});
    m.ice=m.frost=m.prisons=m.move=null;
  }
  // The strips: towers in them shoot half as often, and heroes walk slower while there.
  function freezeOver(siege,m,done) {
    const {game}=siege,{slow}=monsters[m.kind].road;
    for(const z of m.frost) {
      z.left=less(z.left);
      for(const o of towers(siege))
        if(o.cd>0&&o.iceAt!==game.tick&&inside(z,o)){o.iceAt=game.tick;o.cd+=dt/2}
      for(const p of game.players) {
        const last=z.seen[p.id],now=inside(z,p);
        if(last&&(now||last.in)&&!done.has(p.id)&&!(p.down>0)) {
          const d=dist(p,last);
          if(d>.05&&d<=STEP) {
            const x=last.x+(p.x-last.x)*slow,y=last.y+(p.y-last.y)*slow;
            if(game.map.open(x,y)){p.x=x;p.y=y}
            done.add(p.id);
          }
        }
        const s=last??(z.seen[p.id]={});
        s.x=p.x;s.y=p.y;s.in=now;
      }
    }
    m.frost=m.frost.filter(z=>z.left>0);
  }
  function held(siege,m) {
    const {defense}=siege;
    m.ice=m.ice.filter(e=>{
      e.left=less(e.left);
      if(e.left&&e.a.iced&&e.a.hp>0&&defense.allies.includes(e.a)) {
        // Renewed each step, so that nothing is left behind if she goes.
        e.a.stun=Math.max(e.a.stun||0,2*dt);
        return true;
      }
      release(e);
      return false;
    });
  }
  // The shells: a hero in one cannot walk. Every skill or blow of his takes from it, and so do our
  // men beside it.
  function shells(siege,m) {
    const {game,defense}=siege,{blow,men,beside}=monsters[m.kind].prison;
    m.prisons=m.prisons.filter(q=>{
      const p=game.players.find(p=>p.id===q.id);
      // Fallen, or gone far at once (by `home`): the shell has nobody to hold.
      if(!p||p.down>0||dist(p,q)>STEP*3){game.event('icecrumble',{x:q.x,y:q.y});return false}
      q.left=less(q.left);
      // A new skill or blow sets `attack` anew.
      if(p.attack>q.attack+1e-6){q.hp-=blow;game.event('icecrack',{x:q.x,y:q.y})}
      q.attack=p.attack;
      if(defense?.allies.some(a=>a.hp>0&&!(a.stun>0)&&dist(a,q)<=beside))q.hp-=men*dt;
      p.x=q.x;p.y=q.y;p.moving=false;
      if(q.left&&q.hp>.001)return true;
      game.event('icecrumble',{x:q.x,y:q.y});
      return false;
    });
  }
  function tick(siege) {
    const {game}=siege,still=game.frozen||siege.phase==='lost';
    let gone,done;
    for(const m of game.enemies) {
      if(m.kind==='frost-weaver') {
        if(!(m.hp>0)){if(m.ice||m.frost||m.prisons||m.move)over(siege,m);continue}
        if(still) {
          for(const e of m.ice??[])e.a.stun=Math.max(e.a.stun||0,2*dt);
          continue;
        }
        if(m.frost?.length)freezeOver(siege,m,done??=new Set());
        if(m.ice?.length)held(siege,m);
        if(m.prisons?.length)shells(siege,m);
      } else if(m.kind==='ice-flower'&&m.hp>0) {
        const owner=game.foe(m.of);
        if(!(owner?.hp>0))(gone??=[]).push(m);
        else if(!still&&!(m.left=less(m.left))) {
          const {harm,hero}=monsters['frost-weaver'].flowers;
          kit().blast(siege,owner,kit().within(m,m.radius),harm,hero);
          game.event('iceburst',{x:m.x,y:m.y,radius:m.radius});
          (gone??=[]).push(m);
        }
      }
    }
    if(gone)for(const f of gone)game.remove(f.id);
    // Should she have been taken off the field at once, nobody stays marked as ice.
    for(const a of siege.defense?.allies??[])if(a.iced&&!(a.stun>0))a.iced=false;
  }

  let special;
  monsters['frost-weaver']={name:['Hàn Băng Tiên Tử','Frost Weaver'],hp:9500,atk:35,raze:150,speed:42,xp:0,coins:0,level:1,body:10,sight:120,stand:36,blow:52,
    respawn:12,boss:true,large:true,immune:true,crowd:false,behavior:'march',silver:300,exp:500,
    road:{every:18,wind:1.1,long:260,time:3,slow:.6,thaw:40},
    prison:{every:22,wind:1,reach:260,radius:40,time:4,hp:120,blow:40,men:30,beside:48},
    flowers:{every:10,wind:.8,count:4,reach:240,radius:40,time:3,harm:70,hero:45},
    act(siege,m){hook();return (special??=VK.bossKit.moves({prison,road,flowers}))(siege,m)}
  };
  // A dummy by behavior: it never moves or strikes, and soldiers and towers leave it alone.
  monsters['ice-flower']={name:['Băng Hoa','Ice flower'],hp:60,atk:0,speed:0,xp:0,coins:0,level:1,body:4,sight:0,crowd:true,immune:true,behavior:'dummy',
    respawn:12,silver:0,exp:0};
  (VK.siegeTicks??=[]).push(tick);
})();
