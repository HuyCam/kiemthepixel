// Độc Hạt Nữ Vương, a boss: her brood, the poison that stacks, the sting spray and the execution.
// All numbers are drafts. No DOM and nothing left to chance. Uses `VK.bossKit`, see patriarch.js.
// The poison is on her (`stings`) and her scorpions are raiders with `of`; both end with her.
(() => {
  const {monsters,dist,topOf,dt}=VK;
  const KIND='scorpion-queen';
  // As in siege.js: no more foes than this on the field.
  const CROWD=500;
  const less=t=>t-dt>.001?t-dt:0;
  const kit=()=>VK.bossKit;
  const walled=(siege,m,o)=>!!siege.defense?.wall(m.road,m.x,o.x);

  // ---- Poison ----
  // One stack more on hero, soldier or general `o`, and the clock renewed. However many queens
  // there are, he has one count.
  function sting(game,m,o) {
    const {most,time}=monsters[KIND].venom;
    let found;
    for(const q of game.enemies)if(q.kind===KIND&&q.hp>0&&(found=q.stings?.find(e=>e.o===o)))break;
    if(!found)(m.stings??=[]).push(found={o,n:0,next:1});
    found.n=Math.min(most,found.n+1);found.left=time;
  }
  // Her normal blows: whoever loses health to one gets a stack. Her spray wounds heroes by the same
  // way. `struck` is wrapped on the first use, as defense.js loads after the bosses.
  const {wound}=VK.Game.prototype;
  VK.Game.prototype.wound=function(p,amount,m) {
    const was=p.hp;
    wound.call(this,p,amount,m);
    if(m?.kind===KIND&&p.hp<was&&p.hp>0)sting(this,m,p);
  };
  let hooked=false;
  function hook() {
    if(hooked||!VK.Defense)return;
    hooked=true;
    const {prototype}=VK.Defense,{struck}=prototype;
    prototype.struck=function(m,radius,amount) {
      if(m.kind!==KIND)return struck.call(this,m,radius,amount);
      const near=this.allies.filter(a=>a.hp>0&&dist(a,m)<=radius+1).map(a=>[a,a.hp]);
      struck.call(this,m,radius,amount);
      for(const [a,was] of near)if(a.hp<was&&a.hp>0)sting(this.game,m,a);
    };
  }

  // ---- The brood ----
  const hers=(game,m)=>{let n=0;for(const s of game.enemies)if(s.of===m.id&&s.kind==='scorpion'&&s.hp>0)n++;return n};
  function room(siege,m) {
    const {count,most}=monsters[m.kind].brood;
    let living=0;
    for(const o of siege.game.enemies)if(o.hp>0)living++;
    return Math.max(0,Math.min(count,most-hers(siege.game,m),CROWD-living));
  }
  const brood={
    every:m=>monsters[m.kind].brood.every,
    start(siege,m) {
      return m.road!==undefined&&room(siege,m)?{label:['Vạn Hạt Triều Vương','Call of the brood']}:null;
    },
    step(siege,m,move) {
      if(move.t<monsters[m.kind].brood.wind-.001)return false;
      const n=room(siege,m),growth=m.growth??1,max=Math.round(monsters.scorpion.hp*growth);
      for(let i=0;i<n;i++) {
        // Behind her, on every track, so that they come across the width of the road.
        const along=Math.max(0,(m.at||0)-8-Math.floor(i/4)*16);
        const s=siege.send('scorpion',m.road,{along,track:(i*3)%8,max,of:m.id,...(growth>1&&{growth})});
        // None of them is born on the far side of her gate.
        if(s&&m.fence?.hp>0)s.fence=m.fence;
      }
      siege.game.event('brood',{id:m.id,x:m.x,y:m.y});
      return true;
    }
  };

  // ---- The sting spray ----
  const spray={
    every:m=>monsters[m.kind].spray.every,
    start(siege,m) {
      const {reach}=monsters[m.kind].spray;
      let best=null,least=reach;
      for(const o of kit().people(siege)) {
        const d=dist(m,o);
        if(d<=least&&!walled(siege,m,o)){least=d;best=o}
      }
      if(!best)return null;
      m.face=best.x>m.x?1:-1;
      return {label:['Độc Châm Tán Xạ','Sting spray'],x:m.x,y:m.y,reach,angle:Math.atan2(best.y-m.y,best.x-m.x)};
    },
    step(siege,m,move) {
      const {wind,reach,spread,harm,hero}=monsters[m.kind].spray,{game}=siege;
      if(move.t<wind-.001)return false;
      const {x,y,angle}=move;
      const under=o=>{
        const d=Math.hypot(o.x-x,o.y-y),turn=Math.atan2(o.y-y,o.x-x)-angle;
        return d-(o.body||0)<=reach&&Math.abs(Math.atan2(Math.sin(turn),Math.cos(turn)))<=spread&&!walled(siege,m,o);
      };
      const was=kit().men(siege).map(a=>[a,a.hp]);
      // Heroes get their stack from the wrapped `wound`.
      kit().blast(siege,m,under,harm,hero);
      for(const [a,hp] of was)if(a.hp<hp&&a.hp>0)sting(game,m,a);
      game.event('stingspray',{id:m.id,x,y,angle,spread,radius:reach});
      return true;
    }
  };

  // ---- The execution ----
  // The soldier she would take: the weakest of those below the mark that she can reach.
  function victim(siege,m) {
    const {reach,below}=monsters[m.kind].execution;
    let best=null;
    for(const a of siege.defense?.allies??[])
      if(a.cls==='squad'&&a.hp>0&&a.hp<a.max*below&&(!best||a.hp<best.hp)&&dist(m,a)<=reach&&!walled(siege,m,a))best=a;
    return best;
  }
  const execution={
    every:m=>monsters[m.kind].execution.every,
    start(siege,m) {
      const a=victim(siege,m);
      if(!a)return null;
      m.face=a.x>m.x?1:-1;
      return {label:['Câu Hồn Đoạt Mạng','Execution'],a,x:a.x,y:a.y};
    },
    step(siege,m,move) {
      const {wind,time,heal}=monsters[m.kind].execution,{defense,game}=siege,{a}=move;
      const there=a.hp>0&&defense.allies.includes(a);
      if(there){move.x=a.x;move.y=a.y}
      if(move.t<wind-.001)return false;
      if(!move.from) {
        if(!there)return true;
        // She comes down beside him, on her own side.
        let to={x:a.x+(m.x>=a.x?18:-18),y:a.y};
        if(!game.map.open(to.x,to.y))to={x:a.x,y:a.y};
        move.from={x:m.x,y:m.y};move.to=to;move.hop=0;
      }
      const f=move.hop=Math.min(1,move.hop+dt/time),{from,to}=move;
      m.x=from.x+(to.x-from.x)*f;m.y=from.y+(to.y-from.y)*f;
      if(f<1)return false;
      // The march goes on from where she came down.
      Object.assign(m,{way:null,posted:false,paces:0,wasX:m.x,wasY:m.y,back:false});
      Object.assign(m.home,{x:m.x,y:m.y});
      if(there) {
        defense.wound(a,1e9);
        m.hp=Math.min(topOf(m),m.hp+heal);
        game.event('execute',{id:m.id,x:a.x,y:a.y});
      }
      return true;
    }
  };

  // ---- What goes on after a move, once a step ----
  function poison(siege,m) {
    const {game,defense}=siege,{harm,hero}=monsters[m.kind].venom;
    m.stings=m.stings.filter(e=>{
      const {o}=e,isHero=game.players.includes(o);
      if(!(o.hp>0)||o.down>0&&isHero)return false;
      e.left=less(e.left);
      if((e.next-=dt)<=.001) {
        e.next+=1;
        const blow=(isHero?hero:harm)*e.n*kit().power(siege,m);
        // Defense does not help against poison, else its stacks would mean nothing to a hero.
        if(isHero){if(kit().open(game,o))game.wound(o,Math.max(1,Math.round(blow)))}
        // A man who has left the field takes his poison with him.
        else if(defense.allies.includes(o))defense.wound(o,Math.round(blow));
        else return false;
      }
      return e.left>0&&o.hp>0;
    });
  }
  function tick(siege) {
    const {game}=siege,still=game.frozen||siege.phase==='lost';
    let gone;
    for(const m of game.enemies) {
      if(m.kind===KIND) {
        if(!(m.hp>0))m.stings=m.move=null;
        else if(!still&&m.stings?.length)poison(siege,m);
      } else if(m.kind==='scorpion'&&m.hp>0&&m.of!==undefined&&!(game.foe(m.of)?.hp>0))(gone??=[]).push(m);
    }
    if(gone)for(const s of gone){game.event('scorpiongone',{x:s.x,y:s.y});game.remove(s.id)}
  }

  let special;
  monsters[KIND]={name:['Độc Hạt Nữ Vương','Scorpion Queen'],hp:11000,atk:40,raze:150,speed:44,xp:0,coins:0,level:1,body:12,sight:120,stand:36,blow:52,
    respawn:12,boss:true,large:true,immune:true,crowd:false,behavior:'march',silver:300,exp:500,
    brood:{every:16,wind:.9,count:20,most:80},
    venom:{harm:4,hero:2,time:6,most:5},
    spray:{every:11,wind:1,reach:150,spread:Math.PI/5,harm:20,hero:15},
    execution:{every:9,wind:.8,time:.25,reach:160,below:.35,heal:300},
    act(siege,m){hook();return (special??=VK.bossKit.moves({execution,brood,spray}))(siege,m)}
  };
  monsters.scorpion={name:['Độc Hạt','Scorpion'],hp:30,atk:6,raze:6,speed:95,xp:0,coins:0,level:1,body:0,sight:66,stand:16,blow:26,
    respawn:12,crowd:true,behavior:'march',silver:0,exp:1};
  (VK.siegeTicks??=[]).push(tick);
})();
