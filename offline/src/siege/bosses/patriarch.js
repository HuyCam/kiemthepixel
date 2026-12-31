// Huyết Ma Lão Tổ and his moves, and `VK.bossKit`, what he and sword-demon.js share. What he has
// under way lives on him (`clock`, `move`, `pools`) and goes with him. All numbers are drafts. No
// DOM and nothing left to chance.
(() => {
  const {monsters,dist,stats,topOf,dt}=VK;
  // A move that found nobody is not looked for again in every step.
  const LOOK=.25;
  const less=t=>t-dt>.001?t-dt:0;
  const power=(siege,m)=>(m.growth??1)*siege.fury(m);
  const open=(game,p)=>!(p.down>0)&&!game.map.peaceful(p.x,p.y);
  // The soldiers and generals on their feet, and with them the heroes that can be seen.
  const men=siege=>siege.defense?.allies.filter(a=>a.hp>0)??[];
  const people=siege=>[...men(siege),...siege.game.players.filter(p=>open(siege.game,p)&&!(p.veil>0))];

  // `act` of a boss. `table`, in the order of precedence: {every(m), start(siege,m), step(siege,m,move)}.
  // The clocks start with his first fight. `start` gives the move or null, `step` true when it is over.
  const moves=table=>(siege,m)=>{
    // The step the clocks are set does not count against them.
    if(!m.clock) {
      if(!(m.hp<topOf(m)||m.posted||m.aggro!=null||m.prey!=null))return false;
      m.clock={};m.phase??=1;
      for(const k in table)m.clock[k]=table[k].every(m);
    }
    else for(const k in table)m.clock[k]=less(m.clock[k]);
    if(!m.move)for(const k in table) {
      if(m.clock[k])continue;
      const move=table[k].start(siege,m);
      if(!move){m.clock[k]=LOOK;continue}
      m.move={...move,kind:k,t:0};m.clock[k]=table[k].every(m);
      break;
    }
    const {move}=m;
    if(!move)return false;
    move.t+=dt;
    if(table[move.kind].step(siege,m,move))m.move=null;
    return true;
  };
  // Up to `most` spots on the thickest groups of `list` within `reach` of him.
  function groups(m,list,reach,radius,most) {
    let left=list.filter(o=>dist(m,o)<=reach);
    const out=[];
    while(left.length&&out.length<most) {
      let best=null,n=0;
      for(const o of left) {
        let k=0;
        for(const q of left)if(dist(o,q)<=radius)k++;
        if(k>n){n=k;best=o}
      }
      out.push({x:best.x,y:best.y});
      left=left.filter(o=>dist(best,o)>radius);
    }
    return out;
  }
  // One blow of boss `m` against every soldier, general and hero that `under` picks, `harm` for a
  // man and `hero` against a hero's defense, counted as in `siege.quake`.
  function blast(siege,m,under,harm,hero) {
    const {game}=siege,might=power(siege,m);
    for(const p of game.players)
      if(open(game,p)&&under(p))game.wound(p,Math.max(2,Math.round(hero*might-stats(p).def)),m);
    for(const a of men(siege))if(under(a))siege.defense.wound(a,Math.round(harm*might));
  }
  const within=(spot,radius)=>o=>dist(spot,o)-(o.body||0)<=radius;

  // ---- Huyết Ma Lão Tổ ----
  const raging=m=>m.phase>1;
  // Blood drain: red threads to up to `most` men; he heals what they lose.
  const drain={
    every:m=>raging(m)?monsters[m.kind].drain.fast:monsters[m.kind].drain.every,
    start(siege,m) {
      const {reach}=monsters[m.kind].drain;
      return men(siege).some(a=>dist(m,a)<=reach)?{label:['Hút Huyết Đại Pháp','Blood drain'],threads:[],ticks:0}:null;
    },
    step(siege,m,move) {
      const {wind,time,reach,harm,most}=monsters[m.kind].drain;
      if(move.t<wind-.001)return false;
      const held=a=>a.hp>0&&dist(m,a)<=reach;
      if(!move.taken) {
        move.taken=true;
        move.threads=men(siege).filter(held).sort((a,b)=>dist(m,a)-dist(m,b)).slice(0,most);
        siege.game.event('drain',{id:m.id,x:m.x,y:m.y});
      }
      move.threads=move.threads.filter(held);
      if(move.t>=wind+move.ticks+1-.001) {
        move.ticks++;
        const amount=Math.round(harm*power(siege,m));
        let got=0;
        for(const a of move.threads){const was=a.hp;siege.defense.wound(a,amount);got+=was-a.hp}
        m.hp=Math.min(topOf(m),m.hp+got);
      }
      return move.t>=wind+time-.001;
    }
  };
  // Blood pools under groups; they outlast the move, see `bleed`.
  const pool={
    every:m=>monsters[m.kind].pool.every,
    start(siege,m) {
      const {reach,radius,most}=monsters[m.kind].pool,spots=groups(m,people(siege),reach,radius,most);
      return spots.length?{label:['Huyết Trì','Blood pools'],spots,radius}:null;
    },
    step(siege,m,move) {
      const {wind,time,radius}=monsters[m.kind].pool;
      if(move.t<wind-.001)return false;
      for(const {x,y} of move.spots) {
        (m.pools??=[]).push({x,y,radius,time,next:dt});
        siege.game.event('bloodpool',{x,y,radius});
      }
      return true;
    }
  };
  // Below a third of his health, once: he changes, and takes half while he does.
  const rage={
    every:()=>0,
    start(siege,m) {
      if(raging(m)||m.hp>=topOf(m)*monsters[m.kind].phases[0])return null;
      return {label:['Huyết Ma Hiện Thân','Blood demon awakens']};
    },
    step(siege,m,move) {
      const {time,might,haste}=monsters[m.kind].rage;
      if(move.t<time-.001)return false;
      // `growth` is what every blow of his is multiplied by.
      m.phase=2;m.growth=(m.growth??1)*might;m.haste=haste;
      m.clock.drain=Math.min(m.clock.drain,monsters[m.kind].drain.fast);
      siege.game.event('phase',{id:m.id,kind:m.kind,n:2});
      return true;
    }
  };
  const special=moves({rage,drain,pools:pool});
  // In a rage he is also faster after whoever he fights; on the march `siege.march` reads `haste`.
  function chase(siege,m) {
    const {game,defense}=siege,def=monsters[m.kind];
    const o=m.prey!=null?defense?.allies.find(a=>a.id===m.prey)??defense?.structures.find(a=>a.id===m.prey)
      :m.aggro!=null?game.players.find(p=>p.id===m.aggro):null;
    if(o&&!(m.charge>0)&&dist(m,o)-(o.body||0)>def.stand)VK.follow(game.map,m,o,def.speed*(m.haste-1)*dt);
  }
  // The pools, once a step: a second's harm at a time, and none once he is dead.
  function bleed(siege) {
    const {game}=siege;
    if(game.frozen||siege.phase==='lost')return;
    for(const m of game.enemies) {
      if(m.kind!=='patriarch')continue;
      if(!(m.hp>0)){m.pools=m.move=null;continue}
      if(!m.pools)continue;
      const {harm}=monsters.patriarch.pool;
      for(const z of m.pools) {
        if((z.next-=dt)<=.001){z.next+=1;blast(siege,m,within(z,z.radius),harm,harm)}
        z.time=less(z.time);
      }
      m.pools=m.pools.filter(z=>z.time>0);
    }
  }

  monsters.patriarch={name:['Huyết Ma Lão Tổ','Blood Patriarch'],hp:12000,atk:40,raze:150,speed:38,xp:0,coins:0,level:1,body:12,sight:120,stand:36,blow:52,
    respawn:12,boss:true,large:true,immune:true,crowd:false,behavior:'march',silver:300,exp:500,phases:[.3],
    drain:{every:12,fast:7,wind:.8,time:3,reach:140,harm:25,most:6},
    pool:{every:9,wind:.9,reach:220,radius:45,most:3,time:8,harm:15},
    rage:{time:1.5,might:1.3,haste:1.5,take:.5},
    act(siege,m) {
      const busy=special(siege,m);
      if(!busy&&m.haste)chase(siege,m);
      return busy;
    },
    soften(siege,m,amount){return m.move?.kind==='rage'?Math.max(1,Math.round(amount*monsters[m.kind].rage.take)):amount}
  };
  (VK.siegeTicks??=[]).push(bleed);
  VK.bossKit={moves,groups,blast,within,men,people,power,open};
})();
