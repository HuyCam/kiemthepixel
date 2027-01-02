// The siege: roads, marching, waves, the Hall, winning and losing. `Game` makes one for a map
// that has `siege`, and calls it from its own step. No DOM; the only randomness is `game.random`.
(() => {
  const {monsters,clamp,dist,stats,topOf,dt}=VK;
  // Which roads are open when one, two or three entries are.
  const openings=[[1],[0,2],[0,1,2]];
  // Stage 1, a draft: who comes in each wave.
  const waveList=[{bandit:20},{bandit:35},{bandit:35,runner:10},{bandit:50,runner:10},{bandit:46,runner:10,'war-general':1,'shield-guard':4},
    {bandit:44,runner:20,breaker:2,'shield-guard':4,'archer-raider':2},{runner:60},{bandit:48,breaker:7,'shield-guard':6,'archer-raider':4,drummer:2},
    {bandit:96,runner:30,breaker:4,'war-general':1,'shield-guard':6,'archer-raider':6,drummer:2},
    {overlord:1,bandit:48,breaker:4,'shield-guard':6,'archer-raider':4,drummer:2}];
  // Where in its road's queue a raider comes, from 0 at the front to 1: each kind is spread evenly,
  // but an elite never leads a wave, and a boss comes last of its first third.
  const turn=(kind,i,n)=>monsters[kind].boss?1/3:monsters[kind].elite?.2:(i+.5)/n;
  // Seconds between a wave beaten and the next, in a battle against the clock.
  const PREP=30;
  // Under a war general's banner raiders strike this much harder, and this share of a wound gets through.
  const FURY=1.25,SHIELD=.8;
  // No more raiders than this fight one hero at a time; the rest march on past him.
  const MOB=10;
  // Before a gate they stand this far from its line, then in ranks this far apart.
  const SILL=12,ROW=9;
  // No more foes than this at once, all roads together. The rest of a wave waits at the entries.
  const CROWD=500;
  // Raiders of each later wave have this much more health and attack than those of the first.
  const GROWTH=.1;
  // Every open road sends this many raiders at a time, this many seconds apart.
  const RANK=3,PAUSE=1.5;
  // How far ahead on its track a raider aims, and what still counts as close to the Hall.
  const AHEAD=40,CLOSE=200;
  const DOWN=5,GUARD=2;
  const timers=['attack','rest','hit','potionCD','elixirCD','recallCD','blaze','zeal','march','ward','mendCD','halo','haloNext','veil','iceCD'];
  const less=t=>t-dt>.001?t-dt:0;
  const measured=points=>{
    const legs=[];
    let total=0;
    for(let i=1;i<points.length;i++) {
      const [x,y]=points[i-1],[u,v]=points[i],long=Math.hypot(u-x,v-y);
      if(!long)continue;
      legs.push({x,y,cx:(u-x)/long,cy:(v-y)/long,long,from:total});
      total+=long;
    }
    return {legs,total,end:points.at(-1)};
  };
  // The point of a track nearest to `o`: how far along it is, and how far `o` is from it.
  function project(line,o) {
    let s=0,off=Infinity;
    for(const l of line.legs) {
      const x=o.x-l.x,y=o.y-l.y,along=clamp(x*l.cx+y*l.cy,0,l.long),d=Math.hypot(x-l.cx*along,y-l.cy*along);
      // On a tie the later leg wins, so nobody turns back at a corner.
      if(d<=off){off=d;s=l.from+along}
    }
    return {s,off};
  }
  function pointAt(line,s,shift) {
    const l=line.legs.findLast(l=>s>=l.from)||line.legs[0],along=Math.min(s-l.from,l.long);
    return {x:l.x+l.cx*along-l.cy*shift,y:l.y+l.cy*along+l.cx*shift};
  }

  class Siege {
    constructor(game,{roads}={}) {
      const {hall,roads:list,waves}=game.map.siege,map=game.map;
      this.game=game;
      this.hall={...hall,max:hall.hp,endless:false,hit:0};
      // `alive` is the number of raiders on the road now, `near` how many of them are close to the Hall.
      this.roads=list.map(r=>({...r,open:true,alive:0,near:0}));
      this.lines=list.map(r=>Array.from({length:8},(_,k)=>measured(r.track(k))));
      // Where one turns when the Hall stands in the way.
      const {x,y,rx,ry}=hall,m=7;
      this.corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>({x:x+i*(rx+m),y:y+j*(ry+m)})).filter(c=>map.open(c.x,c.y));
      this.waves=waves;
      this.waveList=waveList;
      // How many raiders are on each hero, by his id.
      this.mobs=new Map();
      // What the player builds; only where defense.js is loaded.
      this.defense=VK.Defense?new VK.Defense(this):null;
      // Whether the next wave comes by itself. A battle of heroes turns it on.
      this.timed=false;
      this.reset([1,2,3].includes(roads)?roads:3);
    }
    get entries(){return this.roads.filter(r=>r.open).length}
    // The state of a battle before its first wave. The field and the heroes are left alone.
    locked(p){return VK.heavenly?.locked(p)}
    reset(roads) {
      VK.heavenly?.reset(this);
      const {hall}=this;
      if(roads)this.roads.forEach((r,i)=>{r.open=this.roads.length!==3||openings[roads-1].includes(i)});
      hall.hp=hall.max;hall.hit=0;
      this.wave=0;this.left=0;this.phase='ready';this.before='ready';
      this.due=this.roads.map(()=>0);this.queue=this.roads.map(()=>[]);this.wait=0;
      this.sent=this.roads.map(()=>0);this.seats=this.roads.map(()=>Array(8).fill(0));
      this.unpaid=false;
      // Raiders still to come outside the numbered waves, see `surge`.
      this.extras=[];
      // `prep`: seconds left until the next wave comes by itself. `time`: seconds since the first
      // wave, `kills` by anyone, and `result` what a battle won or lost came to.
      this.prep=0;this.time=null;this.kills=0;this.result=null;
      this.routes=[];this.nextRoute=0;
      // Clouds of poison on the field, see elites.js.
      this.clouds=[];
      // Arrows of the raiders' archers in the air, see units.js.
      this.bolts=[];
      // Soldiers a fox has charmed, see bosses/nine-tails.js.
      this.thralls=[];
      this.defense?.reset();
      this.count();
    }
    // A new battle: an empty field, and every hero fresh at the start with level and gear kept.
    restart(roads) {
      const {game}=this;
      for(const m of game.enemies){m.hp=0;m.once=true}
      game.sweep();
      game.loot.length=0;game.lotuses=[];game.frozen=false;
      if(game.players.some(p=>p.kit))this.timed=true;
      for(const p of game.players) {
        this.still(p);
        for(const k of timers)p[k]=0;
        p.cd=p.cd.map(()=>0);p.down=p.guard=0;
        // Every battle starts at level 1 again.
        if(p.kit)VK.battle.renew(game,p);
        this.place(p);
      }
      this.reset(roads);
    }
    // Ends all that a hero has under way.
    still(p) {
      this.game.lapse(p);
      p.queued=p.pending=p.chain=p.focus=p.manual=null;p.hosts=[];p.dragons=[];p.route=[];
      p.auto=p.seeking=p.moving=false;
    }
    place(p) {
      const s=stats(p),{start}=this.game.map;
      p.x=start.x;p.y=start.y;p.hp=s.hp;p.mp=s.mp;
    }

    // A hero struck down lies where they fell; `wound` has already ended what they had under way.
    fall(p) {
      const {game}=this;
      p.hp=0;p.down=DOWN;p.guard=0;p.moving=false;
      game.lotuses=game.lotuses.filter(z=>z.owner!==p.id);
      game.event('death',{wait:DOWN},p.id);
    }
    // Runs once a step for every hero. True while the hero lies there and can do nothing.
    lying(p) {
      if(p.guard>0)p.guard=p.guard-dt>.001?p.guard-dt:0;
      if(!(p.down>0))return false;
      p.hp=0;p.moving=false;p.down-=dt;
      if(p.down>.001)return true;
      p.down=0;p.guard=GUARD;
      this.place(p);
      this.game.event('risen',{id:p.id,x:p.x,y:p.y});
      return false;
    }

    refuse(p,vi,en) {
      this.game.event('refused',{why:[vi,en]},p.id);
      return false;
    }
    command(p,a) {
      const {game}=this;
      if(a.what==='launch')return this.launch(p);
      if(a.what==='begin')return VK.battle?.begin(game,p,a)??false;
      if(a.what==='restart'&&(a.roads===undefined||[1,2,3].includes(a.roads))){this.restart(a.roads);return true}
      if(a.what==='rank'||a.what==='autorank')return VK.battle?.command?.(game,p,a)??false;
      if(this.defense)return this.defense.command(p,a);
      return this.refuse(p,'Lệnh không hợp lệ','Invalid command');
    }
    // What of a wound gets through to raider `m`, and how much harder than usual it strikes.
    // `soften(siege,m,amount)` of a raider's type has the last word. Called once for every wound.
    soften(m,amount) {
      const def=monsters[m.kind],share=(m.led?SHIELD:1)*(m.iron>0?def.iron.take:1);
      if(def.soften)amount=def.soften(this,m,amount);
      if(share<1&&amount)amount=Math.max(1,Math.round(amount*share));
      // What gets through also wears down a cast, see casters.js.
      if(m.casting)VK.casting.hurt(this,m,amount);
      return amount;
    }
    // A move that takes time and can be broken, see casters.js.
    cast(m,spec){return VK.casting.start(this,m,spec)}
    fury(m){return m.led?FURY:1}
    // The special moves of a boss, once a step. True while it is busy with one and does nothing else.
    special(m) {
      const {iron,stomp,act}=monsters[m.kind],{game}=this;
      if(m.casting)return VK.casting.step(this,m);
      // The moves of an elite, see elites.js and casters.js. True while he is busy with one.
      if(act)return act(this,m);
      if(iron) {
        if(m.iron>0)m.iron=less(m.iron);
        // The clock starts with his first fight: iron skin on a lonely march would be for nobody.
        if(m.ironIn===undefined&&(m.hp<topOf(m)||m.posted||m.aggro!=null||m.prey!=null))m.ironIn=iron.first;
        if(m.ironIn!==undefined&&(m.ironIn-=dt)<=.001) {
          m.ironIn+=iron.every;m.iron=iron.time;
          game.event('iron',{id:m.id,time:iron.time});
        }
      }
      if(!stomp)return false;
      m.stompIn=less(m.stompIn||0);
      if(m.stomp>0) {
        m.stomp=less(m.stomp);
        if(!m.stomp)this.quake(m,stomp);
        return true;
      }
      if(m.stompIn||!this.crowded(m,stomp.radius))return false;
      m.stompIn=stomp.every;m.stomp=m.stompAll=stomp.wind;
      game.event('stomping',{id:m.id,x:m.x,y:m.y,radius:stomp.radius,time:stomp.wind});
      return true;
    }
    // Whether a hero, a soldier or a tower stands within `radius` of raider `m`.
    crowded(m,radius) {
      const {game}=this;
      return game.players.some(p=>!(p.down>0)&&!(p.veil>0)&&!game.map.peaceful(p.x,p.y)&&dist(m,p)<=radius)
        ||!!this.defense?.around(m,radius).length;
    }
    // The stomp lands on all in the circle, gates or no gates. Heroes are never stunned.
    quake(m,{radius,harm,stun}) {
      const {game}=this,blow=harm*this.fury(m);
      game.event('stomp',{x:m.x,y:m.y,radius});
      for(const p of game.players)
        if(!game.map.peaceful(p.x,p.y)&&dist(m,p)<=radius)game.wound(p,Math.max(2,Math.round(blow-stats(p).def)),m);
      this.defense?.quake(m,radius,Math.round(blow),stun);
    }
    // A raider fell, whoever did it.
    fell(m) {
      this.kills++;
      if(!monsters[m.kind].boss||m.double)return;
      if(this.boss===m)this.boss=null;
      this.game.event('bossfall',{id:m.id,kind:m.kind,x:m.x,y:m.y});
    }
    // A wound from a soldier or a tower: nobody is rewarded but the common purse.
    // `by` is the man or the tower who dealt it, for `soften` of a raider's type to know.
    smite(m,amount,via,by) {
      const {game}=this;
      if(!(m.hp>0))return;
      this.striker=by;amount=this.soften(m,amount);this.striker=null;
      m.hp-=amount;m.hit=.17;
      game.event('damage',{x:m.x,y:m.y,amount,crit:false,ally:true,...(game.cheats&&{foe:m.id,via})});
      if(m.endless&&m.hp<=0)m.hp=VK.topOf(m);
      if(m.hp<=0)game.kill(m,null);
    }
    launch(p) {
      if(!this.waves)return this.refuse(p,'Nơi này không có đợt giặc','There are no waves here');
      if(this.phase==='fight')return this.refuse(p,'Đợt giặc này chưa dẹp xong','This wave is not over yet');
      if(this.phase!=='ready')return this.refuse(p,'Trận đã kết thúc, hãy bắt đầu lại','The battle is over. Start again');
      const kinds=this.waveList[Math.min(this.wave,this.waveList.length-1)];
      Object.assign(this,this.deal(kinds));
      const count=this.left;
      this.wave++;this.wait=0;this.phase='fight';this.unpaid=false;
      this.prep=0;this.time??=0;
      this.game.event('wave',{n:this.wave,total:this.waves,count,kinds:{...kinds}});
      return true;
    }
    // Each kind is dealt over the open roads in turn, and spread evenly from the front of a road's
    // queue to its end.
    deal(kinds) {
      const open=this.roads.flatMap((r,i)=>r.open?[i]:[]),queue=this.roads.map(()=>[]);
      let left=0;
      for(const [kind,n] of Object.entries(kinds))for(let i=0;i<n;i++)queue[open[left++%open.length]].push({kind,at:turn(kind,i,n)});
      const sorted=queue.map(q=>q.sort((a,b)=>a.at-b.at).map(o=>o.kind));
      return {queue:sorted,due:sorted.map(q=>q.length),left};
    }
    // Raiders who belong to no numbered wave and pay no bonus, sent like one: see the patterns in
    // casters.js. A kind that no loaded file has is left out.
    surge(kinds,tough=1) {
      if(this.phase==='lost')return false;
      const known=Object.fromEntries(Object.entries(kinds).filter(([kind])=>Object.hasOwn(monsters,kind)));
      const more=this.deal(known);
      if(!more.left)return false;
      this.extras.push({...more,wait:0,tough});
      this.game.event('surge',{count:more.left,kinds:known});
      return true;
    }
    // The next rank at every entry, out of `from`: the wave itself, or raiders outside it.
    pour(from,tough=1) {
      if(!from.left||(from.wait-=dt)>.001)return;
      from.wait=PAUSE;
      const {growth,game}=this;
      let room=CROWD-game.enemies.filter(m=>m.hp>0).length;
      // One raider a road in turn, the longest queue first, so a full field holds up all roads alike.
      for(let n=0;n<RANK;n++)for(const road of from.due.map((_,i)=>i).sort((a,b)=>from.due[b]-from.due[a]||a-b)) {
        if(!from.due[road]||room<1)continue;
        const kind=from.queue[road].shift()||'bandit';
        // A boss is what he is in whatever wave he comes.
        const grown=monsters[kind].boss?1:growth;
        this.send(kind,road,{max:Math.round(monsters[kind].hp*grown*tough),...(grown>1&&{growth:grown})});
        from.due[road]--;from.left--;room--;
      }
    }
    // How strong the raiders of the present wave are, against 1 in the first.
    get growth(){return 1+GROWTH*Math.max(0,this.wave-1)}
    // The next launch is wave `n`. The caller has cleared the field.
    skip(n) {
      if(this.phase==='lost')this.mend();
      this.callOff();
      this.wave=n-1;this.phase='ready';this.prep=0;this.result=null;
    }
    // A wave that the dev commands took a hand in pays no bonus at its end.
    forfeit(){if(this.phase==='fight')this.unpaid=true}
    // Nobody else comes in this wave.
    callOff() {
      this.forfeit();
      this.left=0;this.due.fill(0);this.queue=this.roads.map(()=>[]);this.extras=[];this.clouds.length=0;this.bolts.length=0;this.count();
    }
    mend() {
      this.hall.hp=this.hall.max;
      if(this.phase==='lost'){this.phase=this.before;this.result=null}
    }

    // Every raider that comes in through an entry is made here; `along` is a head start on the
    // track. A closed road gets nobody.
    send(kind,road,{along=0,...extra}={}) {
      const {game}=this;
      if(!this.roads[road]?.open||!Object.hasOwn(monsters,kind))return null;
      // Counting in threes spreads each rank over the road and still uses all eight tracks.
      const track=extra.track??this.sent[road]++*3%8,shift=extra.shift??this.sway(),line=this.lines[road][track];
      let at=pointAt(line,clamp(along,0,line.total),shift);
      if(!game.map.open(at.x,at.y))at=pointAt(line,clamp(along,0,line.total),0);
      return game.spawn(kind,at,{...extra,behavior:'march',road,track,shift});
    }
    sway(){return this.game.random()*12-6}
    // Makes foe `m` a raider. One placed by hand gets the nearest open road.
    enlist(m) {
      const {game,lines}=this;
      if(!this.roads[m.road]?.open) {
        let best=Infinity;
        m.track=undefined;
        lines.forEach((tracks,i)=>{
          if(this.roads[i].open)tracks.forEach((line,k)=>{
            const {off}=project(line,m);
            if(off<best){best=off;m.road=i;m.track=k}
          });
        });
        // From beside the road they would all crowd onto its outermost track.
        if(best>40)m.track=Math.floor(game.random()*8);
      }
      m.track??=this.sent[m.road]++*3%8;
      m.shift??=this.sway();m.gait??=.95+game.random()*.1;
      m.behavior='march';m.once=true;
      const seat=this.seats[m.road][m.track]++;
      m.spot=this.spotOf(m,seat);m.rank=seat%4;
      const at=project(lines[m.road][m.track],m);
      // Progress and distance from the track where the march was left, see `march`.
      Object.assign(m,{at:at.s,off:at.off,back:false,way:null,leg:0,paces:0,wasX:m.x,wasY:m.y,posted:false,sieging:false});
      m.fence=this.defense?.gateBefore(m)??null;
    }
    // The place of the raider with this seat at the Hall: along the side its road leads to, four
    // ranks deep, everyone near enough to strike.
    spotOf(m,seat) {
      const {hall}=this,{map}=this.game,ends=this.lines[m.road].map(l=>l.end),[x,y]=ends[m.track];
      const side=Math.abs(x-hall.x)-hall.rx>Math.abs(y-hall.y)-hall.ry;
      const along=([x,y])=>side?y-hall.y:x-hall.x;
      const wide=Math.max(1,...ends.map(e=>Math.abs(along(e)))),half=(side?hall.ry:hall.rx)+10;
      const u=along([x,y])*Math.min(1,half/wide)+m.shift*.5,out=Math.sign(side?x-hall.x:y-hall.y);
      for(let n=0;n<4;n++) {
        const v=out*((side?hall.rx:hall.ry)+8+(seat+n)%4*7);
        const at=side?{x:hall.x+v,y:hall.y+u}:{x:hall.x+u,y:hall.y+v};
        if(map.open(at.x,at.y))return at;
      }
      return {x,y};
    }

    // Whether the straight way from `a` to `b` goes through the Hall. Its edge is taken exactly: a
    // little slack would send raiders along the wall into its corner. If the solid ground is
    // smaller and `a` stands inside the edge, the edge is drawn in as far as that.
    crosses(a,b) {
      const {x,y,rx,ry}=this.hall,dx=b.x-a.x,dy=b.y-a.y;
      const deep=Math.max(0,Math.min(rx-Math.abs(a.x-x),ry-Math.abs(a.y-y)));
      let from=0,to=1;
      for(const [p,d,mid,r] of [[a.x,dx,x,rx-deep],[a.y,dy,y,ry-deep]]) {
        if(Math.abs(d)<1e-9){if(Math.abs(p-mid)>=r)return false;continue}
        const u=(mid-r-p)/d,v=(mid+r-p)/d;
        from=Math.max(from,Math.min(u,v));to=Math.min(to,Math.max(u,v));
        if(from>=to)return false;
      }
      return true;
    }
    // Where to walk now to get from `m` to `to`: straight there, or first to a corner of the Hall.
    around(m,to) {
      if(!this.crosses(m,to))return to;
      let best=to,least=Infinity;
      for(const c of this.corners) {
        const near=dist(m,c);
        if(near<.5||this.crosses(m,c))continue;
        let rest=Infinity;
        if(!this.crosses(c,to))rest=dist(c,to);
        else for(const d of this.corners)if(d!==c&&!this.crosses(c,d)&&!this.crosses(d,to))rest=Math.min(rest,dist(c,d)+dist(d,to));
        if(near+rest<least){least=near+rest;best=c}
      }
      return best;
    }
    // For the few who are stuck behind something else. A search takes up to 10 ms on the big map,
    // so there are two a second at most, and others share the result from the last turn they see.
    route(m) {
      const {game,routes}=this,{map}=game;
      for(const {road,way} of routes)if(road===m.road) {
        const leg=way.findLastIndex(o=>map.visible(m,o));
        if(leg>=0){m.way=way;m.leg=leg;return}
      }
      if(game.tick<this.nextRoute)return;
      this.nextRoute=game.tick+10;
      const way=map.path(m,m.spot);
      if(!way.length)return;
      m.way=way;m.leg=0;
      routes.push({road:m.road,way});
      if(routes.length>8)routes.shift();
    }
    // Nobody gets past a standing gate, however he was moved. `fence` is the gate that was before
    // raider `m` where it last stood; a gate built behind its back is none of its business.
    hold(m) {
      if(!this.defense)return;
      const {fence}=m;
      if(fence?.hp>0&&m.x<fence.x+SILL) {
        m.x=fence.x+SILL;
        if(!this.game.map.open(m.x,m.y))m.y=this.roads[m.road].y+m.shift;
      }
      m.fence=this.defense.gateBefore(m);
    }
    // Whether a standing gate shuts raider `m` off from `o`.
    shut(m,o){return m.fence?.hp>0&&o.x<=m.fence.x}
    // Where raider `m` stands to strike a gate: on its own track, in one of four ranks.
    sill(m,gate) {
      const line=this.lines[m.road][m.track],{s}=project(line,{x:gate.x+SILL+m.rank*ROW,y:this.roads[m.road].y});
      const at=pointAt(line,s,m.shift);
      return this.game.map.open(at.x,at.y)?at:pointAt(line,s,0);
    }

    // Once a step, before the raiders move: who stands under a war general's banner (not he under
    // his own), and of those after a hero the ten nearest keep their places, those in mid-blow
    // first. Nobody else is turned on him until a place is free.
    muster() {
      const {game,mobs}=this,after=new Map(game.players.map(p=>[p.id,[]]));
      const banners=game.enemies.filter(m=>m.hp>0&&monsters[m.kind].aura);
      for(const m of game.enemies) {
        if(m.road===undefined)continue;
        m.mob=null;
        // A war drum: the wait for the next blow runs out that much faster, see units.js.
        if(m.drum>0){m.drum=less(m.drum);m.cd-=dt*m.drumBy}
        if(m.casting&&(m.stun>0||m.held>0||m.frozen>0))VK.casting.stop(this,m);
        m.led=banners.some(g=>g!==m&&dist(g,m)<=monsters[g.kind].aura);
        const def=monsters[m.kind];
        if(m.hp>0&&m.aggro!=null&&def.crowd&&!def.heedless)after.get(m.aggro)?.push(m);
      }
      mobs.clear();
      for(const p of game.players) {
        const away=p.down>0||p.veil>0||game.map.peaceful(p.x,p.y);
        const list=away?[]:after.get(p.id).filter(m=>{
          const {stubborn,sight}=monsters[m.kind];
          return dist(p,m.home)<177&&!this.shut(m,p)&&(!stubborn||dist(m,p)<sight);
        }).sort((a,b)=>(b.charge>0)-(a.charge>0)||dist(a,p)-dist(b,p)).slice(0,MOB);
        for(const m of list)m.mob=p.id;
        mobs.set(p.id,list.length);
      }
    }
    room(m,p){return m.mob===p.id||(this.mobs.get(p.id)||0)<MOB}
    // Raider `m` takes its place on the hero with this id, or gives up the one it had.
    claim(m,id) {
      const {mobs}=this,had=m.mob??null;
      if(had===id)return;
      if(had!==null)mobs.set(had,mobs.get(had)-1);
      if(id!==null)mobs.set(id,(mobs.get(id)||0)+1);
      m.mob=id;
    }

    // One step of a raider with nobody to fight. `lured` says that it had someone until now.
    // Where it stands on its track is found anew each time, so whoever was moved just walks on.
    march(m,pace,lured) {
      const {game}=this,line=this.lines[m.road][m.track],at=project(line,m),{spot,fence}=m;
      // A standing gate ends the march in front of it, until it falls.
      const gate=fence?.hp>0&&m.x<=fence.x+SILL+m.rank*ROW+AHEAD?fence:null;
      const goal=gate?this.sill(m,gate):spot,here=dist(m,goal)<.5;
      if(lured){m.back=true;m.paces=0;m.wasX=m.x;m.wasY=m.y}
      // The leash is measured from `home`. It moves along with the march, but one led astray keeps
      // the old one until it is back, or a hero could lead it on for ever.
      if(here||at.s>=m.at-2&&at.off<=m.off+12)m.back=false;
      if(!m.back){m.home.x=m.x;m.home.y=m.y;m.at=at.s;m.off=at.off}
      if(here) {
        m.way=null;m.sieging=true;
        m.face=Math.sign((gate||this.hall).x-m.x)||1;
        if(gate)m.at_gate=gate.id;
        // Those who arrive together do not all strike in the same instant.
        if(!m.posted){m.posted=true;m.cd=Math.max(m.cd,.3+m.id%8*.15)}
        if(m.cd<=0&&!monsters[m.kind].harmless) {
          m.cd=monsters[m.kind].every??1.4;
          if(gate) {
            const {atk,raze=atk,boss}=monsters[m.kind];
            this.defense.batter(gate,m,Math.round(raze*(m.growth??1)*this.fury(m)));
            if(boss)game.event('crush',{x:gate.x,y:clamp(m.y,gate.y-gate.half,gate.y+gate.half)});
          } else this.batter(m);
        }
        return;
      }
      if(m.posted){m.posted=false;m.paces=0;m.wasX=m.x;m.wasY=m.y}
      const next=gate?goal:at.s+AHEAD>=line.total?spot:pointAt(line,at.s+AHEAD,m.shift);
      const aim=this.around(m,next);
      if(m.way&&(game.tick+m.id)%10===0&&game.map.visible(m,next))m.way=null;
      if(m.way&&dist(m,m.way[m.leg])<.5&&++m.leg>=m.way.length)m.way=null;
      // `haste`: a boss in a rage, see bosses/patriarch.js.
      pace*=m.gait*(m.haste??1);
      VK.follow(game.map,m,m.way?m.way[m.leg]:aim,pace);
      // Hardly any ground covered in a second: something is in the way.
      if(++m.paces>=20) {
        if(Math.hypot(m.x-m.wasX,m.y-m.wasY)<pace*6&&!game.map.visible(m,aim))this.route(m);
        m.paces=0;m.wasX=m.x;m.wasY=m.y;
      }
    }
    // One blow of raider `m` against the Hall.
    batter(m,blow) {
      const {hall,game}=this,{atk,raze=atk}=monsters[m.kind],amount=blow??Math.round(raze*(m.growth??1)*this.fury(m));
      hall.hp=Math.max(0,hall.hp-amount);hall.hit=.17;
      // An unbreakable Hall takes the whole blow and stands whole again, as an endless foe does.
      if(hall.endless&&hall.hp<=0)hall.hp=hall.max;
      game.event('hall',{x:clamp(m.x,hall.x-hall.rx,hall.x+hall.rx),y:clamp(m.y,hall.y-hall.ry,hall.y+hall.ry),amount,hp:hall.hp,road:m.road});
      if(hall.hp>0)return;
      this.before=this.phase;this.phase='lost';
      this.finish(false);
      game.event('lost',{n:this.wave});
    }
    // The battle is decided; `result` keeps what the screens after it show.
    finish(won) {
      const {wave,waves,kills,hall}=this;
      this.prep=0;
      this.result={won,wave,waves,time:Math.round((this.time||0)*100)/100,kills,hall:hall.hp/hall.max};
    }
    count() {
      const {hall,roads}=this;
      this.alive=0;this.boss=null;
      for(const r of roads)r.alive=r.near=0;
      for(const m of this.game.enemies) {
        if(m.hp<=0)continue;
        if(monsters[m.kind].boss&&!m.double)this.boss??=m;
        if(m.road===undefined)continue;
        const r=roads[m.road];
        this.alive++;r.alive++;
        if(Math.hypot(Math.max(0,Math.abs(m.x-hall.x)-hall.rx),Math.max(0,Math.abs(m.y-hall.y)-hall.ry))<=CLOSE)r.near++;
      }
    }
    step() {
      const {hall,game}=this;
      hall.hit=Math.max(0,hall.hit-dt);
      if(this.time!==null&&!game.frozen&&(this.phase==='ready'||this.phase==='fight'))this.time+=dt;
      if(this.prep&&this.phase==='ready'&&!game.frozen&&!(this.prep=less(this.prep)))this.launch(null);
      if(this.phase==='fight'&&!game.frozen)this.pour(this);
      if(this.extras.length&&this.phase!=='lost'&&!game.frozen) {
        for(const more of this.extras)this.pour(more,more.tough);
        this.extras=this.extras.filter(more=>more.left);
      }
      this.defense?.step();
      for(const tick of VK.siegeTicks??[])tick(this);
      this.count();
      const {boss}=this;
      if(boss&&!boss.hailed){boss.hailed=true;game.event('boss',{id:boss.id,kind:boss.kind})}
      if(this.phase!=='fight'||this.left||this.alive)return;
      game.event('cleared',{n:this.wave});
      if(!this.unpaid)this.defense?.cleared(this.wave);
      this.phase=this.wave<this.waves?'ready':'won';
      if(this.phase==='won'){this.finish(true);game.event('won')}
      else if(this.timed){this.prep=PREP;game.event('prep',{n:this.wave+1,time:PREP})}
    }
  }
  VK.Siege=Siege;
})();
