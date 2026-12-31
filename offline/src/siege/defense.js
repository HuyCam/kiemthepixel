// What the player builds on the roads: gates, towers, squads and a general, paid with Bạc.
// The siege makes one Defense, `siege.defense`, and calls it from its own step. No DOM and nothing
// left to chance: the same field gives the same fight. All numbers are drafts.
// The other files of the defense (works, squads, generals, supplies) add entries with `VK.arm` and rules
// with the hooks named in game-context/architecture.md.
// Snapshots of the training ground do not hold the defense; `restart` and `restore` reset it.
(() => {
  const {clamp,dist,monsters,follow,dt}=VK;
  const START=1500,MOST=150;
  // `spots`: how many of its class one post holds.
  const arsenal={
    'wood-gate':{cls:'gate',price:100,name:['Mộc Rào','Wooden gate'],hp:2000},
    'arrow-tower':{cls:'tower',price:400,name:['Tiễn Tháp','Arrow tower'],hp:1200,atk:30,range:200,every:1,body:12},
    'squad-infantry':{cls:'squad',unit:'infantry',men:10,price:100,name:['Bộ Binh','Infantry'],hp:120,atk:14,range:26,every:1.2,speed:90},
    'squad-archers':{cls:'squad',unit:'archer',men:10,price:250,name:['Cung Binh','Archers'],hp:100,atk:15,range:150,every:1.6,speed:80,arrow:true},
    'trieu-phong':{cls:'general',unit:'trieu-phong',men:1,price:1200,name:['Triệu Phong','Trieu Phong'],hp:1500,atk:45,range:60,every:1.2,speed:110,aura:{radius:150,more:1.15}}
  };
  const arm=(id,def)=>arsenal[id]=def;
  // `orders[what](defense,p,a)`: further commands. `ticks`: run once a step, with the raiders by road.
  // `landings[shot.land](defense,shot,m)`: what a shot does on arrival, in place of a wound.
  const orders={},ticks=[],landings={};
  // At most this many generals in the field, each of them once.
  const CHIEFS=3;
  const SPOTS={gate:1,tower:2,squad:4,general:1};
  // Men who fight by hand go this far from their station, and no more than three set on one raider
  // while others are free.
  const GUARD=110,GANG=3;
  // From the inner side of a gate a man reaches this far: all four ranks outside it.
  const THROUGH=48;
  const ARROW=420,LOW=.3,RECOVER=.1,RETURN=30,STRIKE=.35;
  // Triệu Phong: his thrust and his sweep.
  const PIERCE=4,SWEEP={every:18,radius:80,harm:150,crowd:3};
  const OVER=['Trận đã kết thúc','The battle is over'];
  // What each of the five steps of a better weapon costs, see `hone`.
  const EDGE=[200,300,400,500,600];
  const less=t=>t-dt>.001?t-dt:0;
  // From a man or a tower to the edge of raider `m`.
  const away=(o,m)=>dist(o,m)-(monsters[m.kind].body||0);
  const dummy=m=>(m.behavior??monsters[m.kind].behavior)==='dummy';
  // The nearest living raider of `list` that `ok` allows.
  function closest(o,list,ok) {
    let best=null,least=Infinity;
    for(const m of list) {
      if(!(m.hp>0)||ok&&!ok(m))continue;
      const d=away(o,m);
      if(d<least){least=d;best=m}
    }
    return best;
  }
  class Defense {
    constructor(siege){this.siege=siege;this.game=siege.game;this.nextId=0;this.reset()}
    reset() {
      this.silver=START;this.structures=[];this.squads=[];this.allies=[];this.shots=[];this.chiefs=[];this.lookouts=[];
      // What supplies leave on the ground, and which raiders burn: id -> {time,harm,next}.
      this.fields=[];this.fires=new Map();
    }
    // Where road `r` can be fortified: x of each post, the first one nearest to the Hall.
    posts(r){return this.siege.roads[r]?.posts||[]}
    // What stands at a post, by class.
    at(road,post) {
      const here=o=>o.road===road&&o.post===post,s=this.structures.filter(here),q=this.squads.filter(here);
      return {gate:s.find(o=>o.cls==='gate')||null,towers:s.filter(o=>o.cls==='tower'),
        squads:q.filter(o=>o.cls==='squad'),general:q.find(o=>o.cls==='general')||null};
    }
    get over(){return this.siege.phase==='lost'||this.siege.phase==='won'}
    // The road a foe fights on. One put down by hand has none and counts for the road it stands on.
    roadOf(m) {
      if(m.road!==undefined)return m.road;
      const i=this.siege.roads.findIndex(r=>Math.abs(m.y-r.y)<=175);
      return i<0?undefined:i;
    }
    // Why `item` cannot be bought for this post now, as ['Việt','English'], or null.
    why(item,road,post,free=false) {
      const def=Object.hasOwn(arsenal,item)&&arsenal[item],x=this.posts(road)[post];
      if(!def||!Number.isInteger(road)||!Number.isInteger(post)||x===undefined)return ['Lệnh không hợp lệ','Invalid command'];
      if(this.over)return OVER;
      if(!this.siege.roads[road].open)return ['Đường này đang đóng','This road is closed'];
      const {gate,towers,squads,general}=this.at(road,post);
      // Only a gate of a higher `tier` goes up over a standing one.
      const tier=d=>d.tier||1,under=def.cls==='gate'&&gate?.hp>0&&arsenal[gate.item];
      if(under&&tier(def)<=tier(under))return tier(def)<tier(under)?['Ở đây đã có cổng tốt hơn','A better gate stands here']:['Đã có cổng ở đây','A gate stands here already'];
      // Nobody puts a fallen gate up again in the middle of those who broke it.
      if(def.cls==='gate'&&gate&&!(gate.hp>0)&&this.game.enemies.some(m=>m.hp>0&&!dummy(m)&&this.roadOf(m)===road&&Math.abs(m.x-x)<=30))
        return ['Giặc đang ở ngay chỗ dựng cổng','Raiders stand where the gate goes'];
      // There is only one of him.
      if(def.cls==='general'&&!general&&this.squads.some(s=>s.item===item))return [def.name[0]+' đã ra trận',def.name[1]+' is already in the field'];
      if(def.cls==='tower'&&towers.length>=SPOTS.tower||def.cls==='squad'&&squads.length>=SPOTS.squad||def.cls==='general'&&general)
        return ['Chốt này đã đầy','No room left at this post'];
      if(def.cls==='general'&&this.squads.filter(s=>s.cls==='general').length>=CHIEFS)return ['Tối đa '+CHIEFS+' võ tướng trên trận','At most '+CHIEFS+' generals in the field'];
      if(def.cls==='squad'&&this.allies.filter(a=>a.cls==='squad').length+def.men>MOST)
        return ['Tối đa '+MOST+' lính trên trận','At most '+MOST+' soldiers in the field'];
      if(!free&&this.silver<def.price)return ['Không đủ Bạc','Not enough silver'];
      return null;
    }
    place(item,road,post) {
      const def=arsenal[item],{siege}=this,x=siege.roads[road].posts[post],y=siege.roads[road].y,half=siege.roads[road].half??160,scale=half/160;
      if(def.cls==='gate'||def.cls==='tower') {
        // A better gate takes over the standing one in place, so the raiders before it stay held.
        const stands=def.cls==='gate'&&this.at(road,post).gate;
        if(stands&&stands.hp>0)return Object.assign(stands,{item,hp:def.hp,max:def.hp,hit:0});
        this.structures=this.structures.filter(o=>!(def.cls==='gate'&&o.cls==='gate'&&o.road===road&&o.post===post));
        const side=this.at(road,post).towers[0]?.side===-1?1:-1,tower=def.cls==='tower';
        // Towers stand at the edges of the road and leave its middle to the soldiers.
        const o={id:this.nextId++,cls:def.cls,item,road,post,x:tower?x-40:x,y:tower?y+side*half:y,half:tower?0:half,
          hp:def.hp,max:def.hp,hit:0,cd:0,...(tower&&{side,body:def.body})};
        this.structures.push(o);
        return o;
      }
      const taken=this.at(road,post).squads.map(s=>s.spot),spot=def.cls==='general'?0:[0,1,2,3].find(n=>!taken.includes(n));
      // `x` and `y` of a squad are its station, the middle of the places its men hold.
      const station=def.cls==='general'?{x:x-34,y}:{x:x-(def.stand??38)-(def.arrow?40:0)-Math.floor(spot/2)*20,y:y+(spot%2?75:-75)*scale};
      const squad={id:this.nextId++,cls:def.cls,item,road,post,spot,left:def.men,men:def.men,...station,cd:0,...(def.cls==='general'&&{order:'hold'})};
      this.squads.push(squad);
      for(let n=0;n<def.men;n++) {
        const at=def.cls==='general'?station:{x:station.x+8-Math.floor(n/5)*16,y:station.y+(n%5-2)*26*scale};
        this.allies.push({id:this.nextId++,squad:squad.id,item,unit:def.unit,cls:def.cls,road,post,x:at.x,y:at.y,post_x:at.x,post_y:at.y,
          hp:def.hp,max:def.hp,face:1,moving:false,attack:0,hit:0,cd:0,down:0,...(def.cls==='general'&&{sweep:0})});
      }
      return squad;
    }
    repairCost(gate){return gate&&gate.hp>0&&gate.hp<gate.max?Math.max(10,Math.ceil(arsenal[gate.item].price*.5*(1-gate.hp/gate.max))):0}
    command(p,a) {
      const {siege,game}=this;
      if(a.what==='build') {
        const why=this.why(a.item,a.road,a.post);
        if(why)return siege.refuse(p,...why);
        this.silver-=arsenal[a.item].price;
        const o=this.place(a.item,a.road,a.post);
        game.event('built',{item:a.item,road:a.road,post:a.post,x:siege.roads[a.road].posts[a.post],y:siege.roads[a.road].y,id:o.id});
        return true;
      }
      if(a.what==='repair') {
        if(this.over)return siege.refuse(p,...OVER);
        const {gate}=this.posts(a.road)[a.post]===undefined?{}:this.at(a.road,a.post),cost=this.repairCost(gate);
        if(!cost)return siege.refuse(p,'Không có gì để sửa','Nothing to repair');
        if(this.silver<cost)return siege.refuse(p,'Không đủ Bạc','Not enough silver');
        this.silver-=cost;gate.hp=gate.max;
        game.event('repaired',{road:a.road,post:a.post,x:gate.x,y:gate.y});
        return true;
      }
      if(a.what==='edge')return this.hone(p);
      if(Object.hasOwn(orders,a.what))return this.over?siege.refuse(p,...OVER):orders[a.what](this,p,a);
      return siege.refuse(p,'Lệnh không hợp lệ','Invalid command');
    }
    // Improves the weapon of a battle hero by one step, wherever he stands.
    hone(p) {
      const {siege}=this,n=p.edge||0;
      if(!p.kit)return siege.refuse(p,'Chỉ tướng ra trận mới cường hóa được vũ khí','Only a battle hero can improve a weapon');
      if(this.over)return siege.refuse(p,...OVER);
      if(n>=EDGE.length)return siege.refuse(p,'Vũ khí đã cường hóa tối đa','The weapon is fully improved');
      if(this.silver<EDGE[n])return siege.refuse(p,'Không đủ Bạc','Not enough silver');
      this.silver-=EDGE[n];p.edge=n+1;
      this.game.event('edged',{n:p.edge},p.id);
      return true;
    }

    // ---- What the raiders ask, see game.js and siege.js ----
    // The standing gate that raider `m` meets next, or null.
    gateBefore(m) {
      let best=null;
      for(const o of this.structures)if(o.cls==='gate'&&o.hp>0&&o.road===m.road&&o.x<m.x&&(!best||o.x>best.x))best=o;
      return best;
    }
    // The standing gate of `road` between x=a and x=b, the one nearest to `a`, or null.
    wall(road,a,b) {
      let best=null;
      for(const o of this.structures)
        if(o.cls==='gate'&&o.hp>0&&o.road===road&&a>o.x!==b>o.x&&(!best||Math.abs(o.x-a)<Math.abs(best.x-a)))best=o;
      return best;
    }
    // A soldier, general or tower that raider `m` turns on, within `sight`, or null.
    prey(m,sight) {
      const road=this.roadOf(m);
      // A general who calls them out (generals.js): they turn on him.
      for(const c of this.chiefs)if(c.iron>0&&c.hp>0&&c.road===road&&dist(c,m)<=c.lure&&!this.wall(road,m.x,c.x))return c;
      let best=null,least=sight;
      for(const list of [this.allies,this.structures])for(const o of list) {
        // Cheap tests first: hundreds ask in every step.
        if(o.road!==road||o.cls==='gate'||!(o.hp>0)||Math.abs(o.x-m.x)>least+(o.body||0))continue;
        const d=dist(o,m)-(o.body||0);
        if(d<=least&&!this.wall(road,m.x,o.x)){least=d;best=o}
      }
      return best;
    }
    // A raider's blow at (x, y): wounds every soldier, general and tower within `radius`.
    struck(m,radius,amount) {
      const road=this.roadOf(m),{atk,raze=atk}=monsters[m.kind],reached=o=>o.road===road&&o.hp>0
        &&Math.abs(o.x-m.x)<=radius+(o.body||0)&&dist(o,m)-(o.body||0)<=radius&&!this.wall(road,m.x,o.x);
      for(const a of this.allies)if(reached(a))this.wound(a,amount);
      for(const o of this.structures) {
        if(o.cls==='tower'&&reached(o))this.shake(o,Math.round(raze*(m.growth??1)*this.siege.fury(m)));
      }
    }
    // A tower is hurt, and comes down at nothing.
    shake(o,amount) {
      o.hp=Math.max(0,o.hp-amount);o.hit=.17;
      if(o.hp>0)return;
      this.structures=this.structures.filter(s=>s!==o);
      this.game.event('towerfall',{item:o.item,road:o.road,post:o.post,x:o.x,y:o.y});
    }
    // The soldiers, the general and the towers within `radius` of raider `m`.
    around(m,radius) {
      return [...this.allies,...this.structures.filter(o=>o.cls==='tower')]
        .filter(o=>o.hp>0&&dist(o,m)-(o.body||0)<=radius);
    }
    // A boss stomps: the men are wounded and stunned, a tower takes half a blow against the built.
    quake(m,radius,amount,stun) {
      const {atk,raze=atk}=monsters[m.kind];
      for(const o of this.around(m,radius)) {
        if(o.cls==='tower'){this.shake(o,Math.round(raze/2*(m.growth??1)*this.siege.fury(m)));continue}
        this.wound(o,amount);
        if(o.hp>0){o.stun=stun;o.attack=0}
      }
    }
    // A soldier or a general is hurt. The soldier is gone for good, the general comes back.
    // `guard` of an arsenal entry, and of a general's aura, is the share of a wound that is turned away.
    wound(o,amount) {
      if(o.iron>0)amount=Math.max(1,Math.round(amount*.3));
      const guard=1-(1-(arsenal[o.item]?.guard||0))*(1-this.aura(o,'guard'));
      if(guard)amount=Math.max(1,Math.round(amount*(1-guard)));
      o.hp=Math.max(0,o.hp-amount);o.hit=.17;
      if(o.hp>0)return;
      const {game}=this,{x,y,unit,road,post}=o;
      if(o.cls==='general') {
        Object.assign(o,{down:RETURN,attack:0,moving:false});
        game.event('general-down',{x,y,unit,road,post});
        return;
      }
      this.allies=this.allies.filter(a=>a!==o);
      game.event('allyfall',{x,y,unit});
      const squad=this.squads.find(s=>s.id===o.squad);
      if(--squad.left)return;
      this.squads=this.squads.filter(s=>s!==squad);
      game.event('squadfall',{item:squad.item,road,post});
    }
    // One blow of raider `m` against a gate.
    batter(o,m,amount) {
      if(!(o.hp>0))return;
      const {guard}=arsenal[o.item];
      if(guard)amount=Math.max(1,Math.round(amount*(1-guard)));
      const was=o.hp,low=o.max*LOW,{game}=this,{road,post,max}=o;
      o.hp=Math.max(0,o.hp-amount);o.hit=.17;
      game.event('gate',{id:o.id,road,post,x:o.x,y:clamp(m.y,o.y-o.half,o.y+o.half),amount,hp:o.hp});
      if(!(o.hp>0))game.event('gatefall',{road,post,x:o.x,y:o.y});
      // The warning comes on the blow that takes it down to the mark, so a repair arms it again.
      else if(was>low&&o.hp<=low) {
        const near=game.enemies.filter(f=>f.hp>0&&!dummy(f)&&this.roadOf(f)===road&&f.x>o.x-20&&f.x<o.x+200).length;
        game.event('gatelow',{road,post,hp:o.hp,max,near});
      }
    }
    // A raider fell, whoever did it.
    slain(m,killer) {
      this.siege.fell(m);
      const n=m.double?0:monsters[m.kind].silver;
      if(!n)return;
      this.silver+=n;
      // Only the hero who landed the killing blow earns personal coins.
      if(killer?.kit)killer.coins+=n;
      this.game.event('silver',{n,x:m.x,y:m.y});
    }
    // Wave `n` is over.
    cleared(n){this.silver+=100+25*n}

    // ---- What the men and the towers do ----
    // Once a step, after the raiders have moved.
    step() {
      for(const o of this.structures)o.hit=less(o.hit);
      // `stun`: a man who does not move, strike or shoot.
      for(const a of this.allies){a.hit=less(a.hit);a.attack=less(a.attack);a.moving=false;if(a.stun)a.stun=less(a.stun);if(a.rally)a.rally=less(a.rally)}
      // With the Hall gone everyone stops.
      if(this.siege.phase==='lost'){this.shots.length=0;return}
      // The raiders of each road, sorted out once.
      const field=this.siege.roads.map(()=>[]);
      let raiding=false;
      for(const m of this.game.enemies) {
        if(!(m.hp>0)||dummy(m)||m.air)continue;
        field[this.roadOf(m)]?.push(m);
        if(m.road!==undefined)raiding=true;
      }
      this.fly(field);this.smoulder(field);
      this.rest(this.siege.phase==='ready'&&!raiding);
      this.chiefs=this.allies.filter(a=>a.cls==='general'&&a.hp>0&&arsenal[a.item].aura);
      this.lookouts=this.structures.filter(o=>arsenal[o.item].lookout);
      for(const tick of ticks)tick(this,field);
      const crews=new Map(this.squads.map(s=>[s.id,[]]));
      for(const a of this.allies)if(a.hp>0)crews.get(a.squad).push(a);
      // Infantry: a squad chooses whom it can go for, then each man picks his own.
      const men=[],taken=new Map(),free=m=>!(taken.get(m.id)>=GANG),claim=m=>taken.set(m.id,(taken.get(m.id)||0)+1);
      const pick=(a,near)=>closest(a,near,free)||closest(a,near);
      for(const s of this.squads) {
        const def=arsenal[s.item],crew=crews.get(s.id);
        if(def.act){def.act(this,s,def,crew,field[s.road]);continue}
        if(def.arrow){this.volley(s,def,crew,field[s.road]);continue}
        if(def.cls==='general'){for(const a of crew)if(!a.stun)def.lead?def.lead(this,a,s,def,field[a.road]):this.lead(a,s,def,field[a.road]);continue}
        const near=this.reachable(s,def,field[s.road]),byId=new Map(near.map(m=>[m.id,m]));
        for(const a of crew) {
          if(a.stun)continue;
          // Whoever has a raider stays with him while there is room.
          let m=byId.get(a.foe);
          if(m&&free(m))claim(m);else m=null;
          men.push({a,def,near,m});
        }
      }
      for(const o of men)if(!o.m&&(o.m=pick(o.a,o.near)))claim(o.m);
      for(const o of men) {
        // Another may have felled him first.
        if(o.m&&!(o.m.hp>0)&&(o.m=pick(o.a,o.near)))claim(o.m);
        o.a.foe=o.m?.id;
        if(this.melee(o.a,o.def,o.m))o.def.hit?o.def.hit(this,o.a,o.def,o.m,field[o.a.road]):this.siege.smite(o.m,Math.round(o.def.atk*this.banner(o.a)),o.a.unit,o.a);
      }
      this.towers(field);
    }
    // The raiders a squad at its station can go for; past a gate only those close to it.
    reachable(s,def,list) {
      return list.filter(m=>{
        if(!(m.hp>0)||away(s,m)>GUARD)return false;
        const gate=this.wall(s.road,s.x,m.x);
        return !gate||Math.abs(m.x-gate.x)<=Math.max(def.range,THROUGH)-6;
      });
    }
    walk(a,to,def) {
      if(dist(a,to)<=.5)return;
      if(def.go)return def.go(this,a,to);
      follow(this.game.map,a,to,def.speed*dt);
      a.moving=true;
    }
    // One who fights by hand: up to his raider `m`, or back to his place. True when he strikes now.
    melee(a,def,m) {
      a.cd=less(a.cd);
      if(!m) {
        this.walk(a,{x:a.post_x,y:a.post_y},def);
        if(!a.moving)a.face=1;
        return false;
      }
      // `out`: a gate shuts behind him. `gate`: one stands between his station and the raider.
      const out=this.wall(a.road,a.post_x,a.x),gate=this.wall(a.road,a.post_x,m.x);
      a.face=m.x<a.x?-1:1;
      if(!out&&away(a,m)<=(gate?Math.max(def.range,THROUGH):def.range)) {
        if(a.cd>0)return false;
        a.cd=def.every;a.attack=STRIKE;
        return true;
      }
      const to={x:m.x+(a.x<=m.x?-18:18),y:m.y+(a.id%3-1)*6},line=gate||this.wall(a.road,a.post_x,to.x);
      // He never goes past a standing gate, but strikes through it from his side.
      if(line)to.x=line.x+(a.post_x>line.x?4:-4);
      this.walk(a,to,def);
      return false;
    }
    // Triệu Phong: a sweep when raiders crowd him, else a thrust through a line of them.
    lead(a,s,def,list) {
      const {game,siege}=this;
      a.sweep=less(a.sweep);
      if(!a.sweep) {
        const close=list.filter(m=>m.hp>0&&away(a,m)<=SWEEP.radius);
        if(close.length>=SWEEP.crowd) {
          a.sweep=SWEEP.every;a.cd=def.every;a.attack=STRIKE;
          game.event('sweep',{x:a.x,y:a.y,radius:SWEEP.radius});
          for(const m of close)siege.smite(m,SWEEP.harm,a.unit,a);
          return;
        }
      }
      const near=def.near?def.near(this,a,s,def,list):this.reachable(s,def,list);
      const m=near.find(o=>o.id===a.foe&&o.hp>0)||closest(a,near);
      a.foe=m?.id;
      if(!this.melee(a,def,m))return;
      const long=dist(a,m)||1,ux=(m.x-a.x)/long,uy=(m.y-a.y)/long,line=[];
      for(const o of list) {
        const x=o.x-a.x,y=o.y-a.y,along=x*ux+y*uy,body=monsters[o.kind].body||0;
        if(o.hp>0&&(o===m||along>=0&&along<=def.range+body&&Math.abs(x*uy-y*ux)<=12+body))line.push({o,along});
      }
      line.sort((u,v)=>u.along-v.along);
      for(const {o} of line.slice(0,PIERCE))siege.smite(o,def.atk,a.unit,a);
    }
    // The best `what` (more, guard, heal) among the auras of the generals around `a`, or 0.
    aura(a,what) {
      let best=0;
      for(const c of this.chiefs) {
        const {aura}=arsenal[c.item];
        if(aura[what]>best&&c.hp>0&&dist(a,c)<=aura.radius)best=aura[what];
      }
      return best;
    }
    // What a general's banner, and a hero's call for `rally` seconds, add to a soldier's blow.
    banner(a){return (this.aura(a,'more')||1)*(a.rally>0?1+a.rallyBy:1)}
    // How far `o` shoots: a watchtower close by, `lookout:{radius,more}`, lets it see farther.
    sight(o,range) {
      let more=1;
      for(const w of this.lookouts) {
        const {lookout}=arsenal[w.item];
        if(lookout.more>more&&dist(o,w)<=lookout.radius)more=lookout.more;
      }
      return range*more;
    }

    // ---- What towers, generals and supplies lay on a raider. None of it needs a hero. ----
    // Fire: `harm` once a second for `time` seconds. A weaker fire never replaces a stronger one.
    scorch(m,harm,time) {
      const was=this.fires.get(m.id);
      this.fires.set(m.id,{harm:Math.max(harm,was?.harm||0),time:Math.max(time,was?.time||0),next:was?.next??1});
    }
    // Slower by the share `by` for `time` seconds, in the game's own fields, as Thúy Yên does it.
    chill(m,by,time) {
      if(monsters[m.kind].immune||m.slow>0&&m.slowBy>by)return;
      m.slow=Math.max(m.slow||0,time);m.slowBy=by;
    }
    // Held in ice, or stunned. Bosses are only slowed.
    freeze(m,time){if(monsters[m.kind].immune)return;m.frozen=Math.max(m.frozen||0,time);m.charge=0}
    daze(m,time){if(monsters[m.kind].immune)return;m.stun=Math.max(m.stun||0,time);m.charge=0}
    // Back along the road it came by. The siege still keeps it on its side of a gate.
    shove(m,by) {
      const road=this.siege.roads[this.roadOf(m)];
      if(monsters[m.kind].immune||!road)return;
      const x=Math.min(road.entry.x,m.x+by);
      if(this.game.map.open(x,m.y))m.x=x;
    }
    smoulder(field) {
      if(!this.fires.size)return;
      const foes=new Map();
      for(const list of field)for(const m of list)foes.set(m.id,m);
      for(const [id,f] of this.fires) {
        const m=foes.get(id);
        if(!(m?.hp>0)){this.fires.delete(id);continue}
        f.next-=dt;f.time-=dt;
        if(f.next<=.001){f.next+=1;this.siege.smite(m,f.harm,'fire')}
        if(f.time<=.001)this.fires.delete(id);
      }
    }
    // Archers hold their places and loose together, spread over those they can reach.
    volley(s,def,crew,list) {
      s.cd=less(s.cd);
      if(s.cd)return;
      const near=list.filter(m=>m.hp>0&&away(s,m)<=this.sight(s,def.range)+80);
      if(!near.length)return;
      const aimed=new Map();
      for(const a of crew) {
        if(a.stun)continue;
        let best=null,least=Infinity;
        for(const m of near) {
          const d=away(a,m);
          if(d>this.sight(a,def.range))continue;
          // Nobody gets a second arrow before everyone in reach has one.
          const rank=(aimed.get(m.id)||0)*1000+d;
          if(rank<least){least=rank;best=m}
        }
        if(!best){a.face=1;continue}
        aimed.set(best.id,(aimed.get(best.id)||0)+1);
        a.face=best.x<a.x?-1:1;a.attack=STRIKE;s.cd=def.every;
        this.shoot(a.unit,a,best,Math.round(def.atk*this.banner(a)),def.land&&{land:def.land,item:s.item});
      }
    }
    towers(field) {
      for(const o of this.structures) {
        if(o.cls!=='tower')continue;
        o.cd=less(o.cd);
        if(o.cd)continue;
        const def=arsenal[o.item];
        // A tower without `atk` does not shoot.
        if(!def.atk)continue;
        const m=closest(o,field[o.road]);
        if(!m||away(o,m)>this.sight(o,def.range))continue;
        o.cd=def.every;
        this.shoot('tower',o,m,def.atk,def.land&&{land:def.land,item:o.item});
      }
    }
    shoot(unit,from,m,amount,more) {
      const life=Math.max(.1,dist(from,m)/ARROW);
      this.shots.push({id:this.nextId++,unit,x:from.x,y:from.y,tx:m.x,ty:m.y,t:0,life,foe:m.id,amount,by:from,...more});
    }
    // An arrow follows its raider and wounds him when it arrives; if he fell first, it wounds nobody.
    fly(field) {
      if(!this.shots.length)return;
      const foes=new Map();
      for(const list of field)for(const m of list)foes.set(m.id,m);
      this.shots=this.shots.filter(s=>{
        const m=foes.get(s.foe);
        if(m?.hp>0){s.tx=m.x;s.ty=m.y}
        if((s.t+=dt)<s.life-.001)return true;
        if(s.land)landings[s.land]?.(this,s,m);
        else if(m)this.siege.smite(m,s.amount,s.unit,s.by);
        return false;
      });
    }
    // The general comes back after a while; in the quiet between waves the living mend.
    rest(quiet) {
      for(const a of this.allies) {
        if(a.down>0) {
          a.down=less(a.down);
          if(a.down)continue;
          Object.assign(a,{hp:a.max,x:a.post_x,y:a.post_y,face:1,cd:0,hit:0,sweep:0,foe:undefined});
          this.game.event('general-up',{x:a.x,y:a.y,unit:a.unit,road:a.road,post:a.post});
        } else if(quiet&&a.hp<a.max)a.hp=Math.min(a.max,a.hp+a.max*RECOVER*dt);
      }
    }
  }
  Object.assign(VK,{Defense,arm,defenseOrders:orders,defenseTicks:ticks,defenseLandings:landings,defenseTools:{away,closest,dummy,less},arsenal,postSpots:SPOTS,edgePrices:EDGE});
})();
