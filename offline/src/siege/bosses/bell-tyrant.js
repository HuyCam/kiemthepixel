// Kim Chung Cuồng Tăng: the bell around his body, its toll and his charge. Uses `VK.bossKit`, see
// patriarch.js. All numbers are drafts. No DOM and nothing left to chance.
(() => {
  const {monsters,dist,stats,dt}=VK;
  // As in siege.js: raiders stand this far before a gate. Below `SHORT` a charge is not worth it.
  const SILL=12,SHORT=40;
  const less=t=>t-dt>.001?t-dt:0;
  const pointAt=(line,s,shift)=>{
    const l=line.legs.findLast(l=>s>=l.from)||line.legs[0],along=Math.min(s-l.from,l.long);
    return {x:l.x+l.cx*along-l.cy*shift,y:l.y+l.cy*along+l.cx*shift};
  };

  // How far along a track the point nearest to `o` is, as in siege.js.
  function project(line,o) {
    let s=0,off=Infinity;
    for(const l of line.legs) {
      const x=o.x-l.x,y=o.y-l.y,along=Math.max(0,Math.min(l.long,x*l.cx+y*l.cy)),d=Math.hypot(x-l.cx*along,y-l.cy*along);
      if(d<=off){off=d;s=l.from+along}
    }
    return s;
  }

  // Whoever dealt a wound is in `siege.striker`: soldiers and towers say so through `smite`, and
  // the heroes here.
  const {hurt}=VK.Game.prototype;
  VK.Game.prototype.hurt=function(p,...rest) {
    const {siege}=this;
    if(!siege)return hurt.call(this,p,...rest);
    const was=siege.striker;
    siege.striker=p;
    try{return hurt.call(this,p,...rest)}finally{siege.striker=was}
  };

  // Bell body. It gathers as a move, then stands for `time` seconds while he goes about his work.
  const bell={
    every:m=>monsters[m.kind].bell.every,
    start(){return {label:['Kim Chung Tráo','Golden bell']}},
    step(siege,m,move) {
      const {wind,time}=monsters[m.kind].bell;
      if(move.t<wind-.001)return false;
      m.bell=time;
      siege.game.event('bellraise',{id:m.id,x:m.x,y:m.y});
      return true;
    }
  };
  // What a blow from afar gives back to whoever dealt it. Towers feel nothing.
  function reflect(siege,m,by,amount) {
    const {game,defense}=siege,back=amount*monsters[m.kind].bell.back;
    if(game.players.includes(by)) {
      // Never below 1 health by his own blow.
      const blow=Math.min(Math.max(2,Math.round(back-stats(by).def)),Math.ceil(by.hp)-1);
      if(blow>0)game.wound(by,blow);
    } else if(defense?.allies.includes(by)&&by.hp>0)defense.wound(by,Math.max(1,Math.round(back)));
    // A few clangs a second are enough to see and hear.
    if(game.tick<(m.clangAt??0))return;
    m.clangAt=game.tick+4;
    game.event('bellclang',{id:m.id,x:m.x,y:m.y,tx:by.x,ty:by.y,tower:by.cls==='tower'});
  }
  function soften(siege,m,amount) {
    const by=siege.striker;
    if(!(m.bell>0)||!by||!(amount>0)||dist(by,m)<=monsters[m.kind].bell.near)return amount;
    reflect(siege,m,by,amount);
    return 0;
  }

  // Bell toll: after the warning a ring runs outward, and reaches each one once.
  const toll={
    every:m=>monsters[m.kind].toll.every,
    start(siege,m) {
      const {radius}=monsters[m.kind].toll;
      if(!VK.bossKit.people(siege).some(o=>dist(m,o)<=radius))return null;
      return {label:['Chấn Thiên Chung','Heaven-shaking toll'],r:0,hit:new Set()};
    },
    step(siege,m,move) {
      const {wind,radius,speed,harm,hero,stun}=monsters[m.kind].toll,{game,defense}=siege;
      if(move.t<wind-.001)return false;
      if(!move.r)game.event('belltoll',{id:m.id,x:m.x,y:m.y,radius});
      move.r=Math.min(radius,move.r+speed*dt);
      const might=VK.bossKit.power(siege,m),reached=o=>!move.hit.has(o)&&dist(m,o)<=move.r&&!!move.hit.add(o);
      for(const p of game.players)
        if(VK.bossKit.open(game,p)&&reached(p))game.wound(p,Math.max(2,Math.round(hero*might-stats(p).def)),m);
      for(const a of VK.bossKit.men(siege))if(reached(a)) {
        defense.wound(a,Math.round(harm*might));
        if(a.hp>0){a.stun=Math.max(a.stun||0,stun);a.attack=0}
      }
      return move.r>=radius;
    }
  };

  // Charge: forward along his road, never past a standing gate, which takes two blows.
  function path(siege,m) {
    const {long}=monsters[m.kind].charge,line=siege.lines[m.road][m.track],s=project(line,m);
    const gate=m.fence?.hp>0?m.fence:null,space=gate?Math.max(0,m.x-gate.x-SILL):Infinity;
    const len=Math.max(0,Math.min(long,line.total-s,space));
    let shift=m.shift,to=pointAt(line,s+len,shift);
    if(!siege.game.map.open(to.x,to.y))to=pointAt(line,s+len,shift=0);
    return {line,s,len,shift,to,gate:space<=long?gate:null};
  }
  const charge={
    every:m=>monsters[m.kind].charge.every,
    start(siege,m) {
      if(m.road===undefined)return null;
      const p=path(siege,m);
      if(!p.gate&&p.len<SHORT)return null;
      m.face=-1;
      return {label:['La Hán Xung Phong','Arhat charge'],to:p.to};
    },
    step(siege,m,move) {
      const {wind,time,blows}=monsters[m.kind].charge,{game,defense}=siege;
      if(!move.path) {
        const p=path(siege,m);
        move.to=p.to;
        if(move.t<wind-.001)return false;
        // From where he stands, not from where the track says he is.
        move.path=p;move.from={x:m.x,y:m.y};move.gone=0;
        game.event('bellcharge',{id:m.id,x:m.x,y:m.y,tx:p.to.x,ty:p.to.y});
      }
      const {line,s,len,shift,to,gate}=move.path,f=Math.min(1,(move.gone+=dt)/time);
      Object.assign(m,f<1?pointAt(line,s+len*f,shift):to);
      if(f<1)return false;
      // The march goes on from where he stopped.
      Object.assign(m,{way:null,posted:false,paces:0,wasX:m.x,wasY:m.y,at:s+len,off:0,back:false});
      Object.assign(m.home,{x:m.x,y:m.y});
      if(gate?.hp>0) {
        const {atk,raze=atk}=monsters[m.kind];
        for(let i=0;i<blows;i++)defense.batter(gate,m,Math.round(raze*VK.bossKit.power(siege,m)));
        game.event('crush',{x:gate.x,y:Math.max(gate.y-gate.half,Math.min(gate.y+gate.half,m.y))});
      }
      return true;
    }
  };

  let special;
  monsters['bell-tyrant']={name:['Kim Chung Cuồng Tăng','Bell Tyrant'],hp:13000,atk:50,raze:160,speed:32,xp:0,coins:0,level:1,body:15,sight:120,stand:40,blow:58,
    respawn:12,boss:true,large:true,immune:true,crowd:false,behavior:'march',silver:300,exp:500,
    bell:{every:18,wind:.9,time:5,near:100,back:.2},
    toll:{every:13,wind:1,radius:240,speed:260,harm:45,hero:35,stun:.8},
    charge:{every:20,wind:.8,time:.35,long:160,blows:2},
    soften,
    act(siege,m) {
      if(m.bell>0&&!(m.bell=less(m.bell)))siege.game.event('belldrop',{id:m.id,x:m.x,y:m.y});
      return (special??=VK.bossKit.moves({bell,toll,charge}))(siege,m);
    }
  };
})();
