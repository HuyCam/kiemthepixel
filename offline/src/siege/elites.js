// The assassin, the poison master and the demonic healer. Loaded after units.js. Dev only. All numbers are drafts.
// What an elite has under way lives on him and goes with him. The one thing that outlasts him, a
// cloud of poison, is in `siege.clouds`, which `reset` empties.
(() => {
  const {monsters,dist,stats,topOf,dt}=VK;
  const less=t=>t-dt>.001?t-dt:0;
  // As in siege.js: raiders stand this far before a gate, in ranks this far apart.
  const SILL=12,ROW=9;
  // The assassin: whom he looks for behind the lines and how far along his road, how long he
  // crouches before a gate, and how far behind it he comes down.
  const BACKLINE=new Set(['archer','crossbow','healer']),HUNT=200,CROUCH=.6,LAND=40;
  // The poison flask. `warn`: the seconds its circle is seen before the cloud is there.
  const FLASK={every:10,reach:160,warn:.8,radius:50,time:6,harm:12,most:6};
  // The healer's mending. `wind`: how long he is seen to gather it. `back`: how far before a gate he stops.
  const MEND={every:2,wind:.5,radius:140,heal:60,back:120};
  // A look that found nothing is not repeated in every step.
  const LOOK=.25;

  const open=(game,p)=>!(p.down>0)&&!(p.veil>0)&&!game.map.peaceful(p.x,p.y);
  const power=(siege,m)=>(m.growth??1)*siege.fury(m);

  function landing(siege,m,gate) {
    const {map}=siege.game,road=siege.roads[m.road];
    for(const behind of [LAND,LAND+12,LAND+24,LAND-12])for(const y of [m.y,road.y+m.shift,road.y])
      if(map.open(gate.x-behind,y))return {x:gate.x-behind,y};
    return null;
  }
  // True while he crouches before a gate, and in the step he is over it. Each gate only once:
  // `fence`, the gate `Siege.hold` keeps him behind, is the next one from then on.
  function vault(siege,m) {
    const gate=m.fence;
    if(!(gate?.hp>0)||m.leapt?.includes(gate.id)||m.x>gate.x+SILL+m.rank*ROW+4){m.crouch=0;return false}
    if(!(m.crouch>0)) {
      const to=landing(siege,m,gate);
      if(!to)return false;
      m.crouch=CROUCH;m.landing=to;m.face=-1;
      return true;
    }
    if((m.crouch-=dt)>.001)return true;
    const from={x:m.x,y:m.y},{x,y}=m.landing;
    (m.leapt??=[]).push(gate.id);
    Object.assign(m,{x,y,crouch:0,way:null,posted:false,paces:0,wasX:x,wasY:y});
    m.fence=siege.defense.gateBefore(m);
    siege.game.event('leap',{id:m.id,x:from.x,y:from.y,tx:x,ty:y});
    return true;
  }
  // The soldier, general or tower he goes for: one of the backline first, then the nearest.
  function quarry(defense,m) {
    let best=null,least=Infinity;
    const weigh=o=>{
      if(o.road!==m.road||o.cls==='gate'||!(o.hp>0))return;
      const d=dist(m,o)-(o.body||0),score=d+(BACKLINE.has(o.unit)?0:1000);
      if(d<=HUNT&&score<least&&!defense.wall(m.road,m.x,o.x)){least=score;best=o}
    };
    defense.allies.forEach(weigh);defense.structures.forEach(weigh);
    return best;
  }
  function hunt(siege,m) {
    const {game,defense}=siege,def=monsters[m.kind],o=defense&&quarry(defense,m);
    if(!o)return false;
    // With no backline to reach, a hero at hand is as good as anyone: the common rule chooses.
    if(!BACKLINE.has(o.unit)&&game.players.some(p=>open(game,p)&&dist(m,p)<def.sight))return false;
    m.prey=o.id;m.aggro=null;m.face=o.x>m.x?1:-1;
    if(dist(m,o)-(o.body||0)>def.stand) {
      m.walking=true;
      VK.follow(game.map,m,o,def.speed*(m.slow>0?1-m.slowBy:1)*dt);
    } else if(m.cd<=0) {
      m.cd=1.4;
      const amount=Math.round(def.atk*power(siege,m));
      if(o.cls==='tower')defense.shake(o,amount);else defense.wound(o,amount);
      game.event('strike',{x:m.x,y:m.y,radius:def.blow});
    }
    return true;
  }
  function assassin(siege,m) {
    m.walking=false;
    // A blow already drawn back is struck first.
    if(m.charge>0)return false;
    return vault(siege,m)||hunt(siege,m);
  }

  // Throws at whoever has the most of his own around him. A gate is no hindrance to a flask.
  function brew(siege,m) {
    if(m.flaskIn>0&&(m.flaskIn=less(m.flaskIn)))return false;
    const {game,defense,clouds}=siege;
    if(clouds.length>=FLASK.most)return false;
    const foes=[...(defense?.allies??[]),...game.players.filter(p=>open(game,p))].filter(o=>o.hp>0);
    let best=null,most=0;
    for(const o of foes) {
      if(dist(m,o)>FLASK.reach)continue;
      let n=0;
      for(const q of foes)if(dist(o,q)<=FLASK.radius)n++;
      if(n>most){most=n;best=o}
    }
    if(!best){m.flaskIn=LOOK;return false}
    const {x,y}=best,{radius,warn,time}=FLASK;
    m.flaskIn=FLASK.every;m.face=x>m.x?1:-1;
    clouds.push({x,y,radius,warn,time,next:dt,harm:Math.round(FLASK.harm*power(siege,m)),from:{x:m.x,y:m.y}});
    game.event('flask',{id:m.id,x,y,radius,time:warn});
    return false;
  }
  // The clouds, once a step, whether their master lives or not.
  function fume(siege) {
    const {game,defense,clouds}=siege;
    if(!clouds.length||game.frozen||siege.phase==='lost')return;
    let n=0;
    for(const c of clouds) {
      if(c.warn>0) {
        if(!(c.warn=less(c.warn)))game.event('cloud',{x:c.x,y:c.y,radius:c.radius});
      } else {
        if((c.next-=dt)<=.001) {
          c.next+=1;
          if(defense)for(const a of defense.allies)if(a.hp>0&&dist(a,c)<=c.radius)defense.wound(a,c.harm);
          for(const p of game.players)if(!(p.down>0)&&!game.map.peaceful(p.x,p.y)&&dist(p,c)<=c.radius)
            game.wound(p,Math.max(2,Math.round(c.harm-stats(p).def)));
        }
        c.time=less(c.time);
      }
      if(c.time>0)clouds[n++]=c;
    }
    clouds.length=n;
  }

  // The raider near him with the smallest share of his health left.
  function patient(game,m) {
    let best=null,least=1;
    for(const o of game.enemies) {
      if(o===m||o.road===undefined||!(o.hp>0)||o.behavior==='dummy'||dist(m,o)>MEND.radius)continue;
      const share=o.hp/topOf(o);
      if(share<least){least=share;best=o}
    }
    return best;
  }
  function mend(siege,m) {
    const {game}=siege;
    m.mendIn??=MEND.every-MEND.wind;
    if(m.mendIn=less(m.mendIn))return;
    if(m.mending==null) {
      const o=patient(game,m);
      m.mending=o?.id??null;m.mendIn=o?MEND.wind:LOOK;
      return;
    }
    const o=game.enemies.find(o=>o.id===m.mending);
    m.mending=null;m.mendIn=MEND.every-MEND.wind;
    if(!(o?.hp>0)||dist(m,o)>MEND.radius)return;
    const n=Math.min(MEND.heal,topOf(o)-o.hp);
    if(!(n>0))return;
    o.hp+=n;
    game.event('petals',{id:m.id,x:m.x,y:m.y,foe:o.id,tx:o.x,ty:o.y,n});
  }
  // He waits well before a gate while others are there to strike it, but fights whoever comes to him.
  function healer(siege,m) {
    mend(siege,m);
    const {game,defense}=siege,gate=m.fence,{sight,kind}=monsters[m.kind];
    if(!(gate?.hp>0)||m.x>gate.x+MEND.back||m.charge>0)return false;
    if(!game.enemies.some(o=>o.road===m.road&&o.hp>0&&monsters[o.kind]!==monsters[m.kind]))return false;
    if(defense.prey(m,sight)||game.players.some(p=>open(game,p)&&dist(m,p)<sight))return false;
    m.face=-1;
    return true;
  }

  const elite=(name,more)=>({name,speed:60,xp:0,coins:0,level:1,body:4,respawn:12,elite:true,crowd:false,behavior:'march',silver:60,exp:100,...more});
  Object.assign(monsters,{
    assassin:elite(['Sát Thủ','Assassin'],{hp:400,atk:40,speed:110,sight:90,stand:22,blow:34,act:assassin}),
    'poison-master':elite(['Độc Sư','Poison master'],{hp:600,atk:12,sight:90,stand:24,blow:34,act:brew}),
    'demon-healer':elite(['Tà Y','Demonic healer'],{hp:500,atk:10,sight:60,stand:24,blow:32,act:healer})
  });
  // Run once a step by `Siege.step`.
  (VK.siegeTicks??=[]).push(fume);
})();
