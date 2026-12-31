// Thiên Cơ Khôi Lỗi Sư: his wooden soldiers, the threads that take a squad and the puppet that dies
// in his place. His soldiers are raiders of kind `puppet` with `of`, the men he has taken are in
// `siege.thralls` (see nine-tails.js, which lets them fight and gives them back). Uses `VK.bossKit`,
// see patriarch.js. All numbers are drafts. No DOM and nothing left to chance.
(() => {
  const {monsters,dist,dt}=VK;
  // As in siege.js: no more raiders than this on the field, and the share a banner lets through.
  const CROWD=500,LED=.8;
  const pointAt=(line,s,shift)=>{
    const l=line.legs.findLast(l=>s>=l.from)||line.legs[0],along=Math.min(s-l.from,l.long);
    return {x:l.x+l.cx*along-l.cy*shift,y:l.y+l.cy*along+l.cx*shift};
  };
  const own=(siege,m)=>siege.game.enemies.filter(o=>o.kind==='puppet'&&o.of===m.id&&o.hp>0).length;
  const room=(siege,m)=>{
    const {count,most}=monsters[m.kind].puppets;
    return Math.min(count,most-own(siege,m),CROWD-siege.game.enemies.filter(o=>o.hp>0).length);
  };

  // Wooden soldiers, spread over his road around him, never past the gate that holds him.
  const call={
    every:m=>monsters[m.kind].puppets.every,
    start(siege,m) {
      const n=room(siege,m);
      if(m.road===undefined||n<1)return null;
      const {spread}=monsters[m.kind].puppets,gate=m.fence?.hp>0?m.fence:null,s=m.at||0;
      const most=gate?s+Math.max(0,m.x-gate.x-20):Infinity;
      const spots=Array.from({length:n},(_,i)=>{
        const track=i*3%8,line=siege.lines[m.road][track],shift=i*5%13-6;
        const along=Math.max(0,Math.min(line.total,most,s-spread+i*97%(spread*2)));
        return {track,shift,along,...pointAt(line,along,shift)};
      });
      return {label:['Mộc Nhân Trận','Wooden soldiers'],spots};
    },
    step(siege,m,move) {
      if(move.t<monsters[m.kind].puppets.wind-.001)return false;
      const n=Math.min(move.spots.length,room(siege,m)),born=[];
      for(const {track,shift,along} of move.spots.slice(0,Math.max(0,n))) {
        const o=siege.send('puppet',m.road,{track,shift,along,of:m.id});
        if(!o)continue;
        // A gate that went up while he gathered holds them on his side.
        o.fence=m.fence;siege.hold(o);
        born.push({x:o.x,y:o.y});
      }
      if(born.length)siege.game.event('puppetcall',{id:m.id,x:m.x,y:m.y,spots:born});
      return true;
    }
  };

  // Threads: one whole squad nearby fights for him for a while.
  const menOf=(siege,squad)=>siege.defense.allies.filter(a=>a.squad===squad.id&&a.hp>0);
  const threads={
    every:m=>monsters[m.kind].threads.every,
    start(siege,m) {
      const {radius}=monsters[m.kind].threads,{defense}=siege;
      // Once more only after those he holds are back.
      if(!defense||siege.thralls.some(t=>t.owner===m))return null;
      let best=null,least=radius;
      for(const a of defense.allies)if(a.cls==='squad'&&a.hp>0&&dist(m,a)<=least){least=dist(m,a);best=a}
      if(!best)return null;
      const squad=defense.squads.find(s=>s.id===best.squad),men=menOf(siege,squad);
      const spot={x:men.reduce((n,a)=>n+a.x,0)/men.length,y:men.reduce((n,a)=>n+a.y,0)/men.length};
      return {label:['Khiên Hồn Ti','Soul threads'],squad,spot,radius:Math.max(36,...men.map(a=>dist(spot,a)+14))};
    },
    step(siege,m,move) {
      const {wind,time}=monsters[m.kind].threads,{defense,game}=siege;
      if(move.t<wind-.001)return false;
      const taken=defense.squads.includes(move.squad)?menOf(siege,move.squad):[];
      defense.allies=defense.allies.filter(a=>!taken.includes(a));
      for(const a of taken) {
        Object.assign(a,{stun:0,moving:false,attack:0,cd:0,foe:undefined});
        siege.thralls.push({a,owner:m,squad:move.squad,left:time,look:{tint:'#b7823c8c',ring:'#f0c35a'}});
        game.event('threadtaken',{id:m.id,x:a.x,y:a.y});
      }
      return true;
    }
  };

  // The nearest living puppet within `reach` of him, or null.
  function stand(game,m,reach) {
    let best=null,least=reach;
    for(const o of game.enemies) {
      if(o.kind!=='puppet'||!(o.hp>0))continue;
      const d=dist(m,o);
      if(d<=least){least=d;best=o}
    }
    return best;
  }
  // Substitution: a wound that would fell him falls on a puppet instead.
  function soften(siege,m,amount) {
    const {reach,rest,most}=monsters[m.kind].swap,{game}=siege;
    if(!(amount>0)||!(m.hp>0)||(m.led?Math.max(1,Math.round(amount*LED)):amount)<m.hp)return amount;
    // For a moment after it nothing can fell him, or quick blows would make the move worthless.
    if(game.tick<(m.swapAt??0))return 0;
    if((m.swaps??0)>=most)return amount;
    const o=stand(game,m,reach);
    if(!o)return amount;
    m.swaps=(m.swaps??0)+1;m.swapAt=game.tick+Math.round(rest/dt);
    game.event('substitute',{id:m.id,x:m.x,y:m.y,tx:o.x,ty:o.y});
    game.kill(o,null);
    return 0;
  }

  let special;
  monsters.puppet={name:['Khôi Lỗi Binh','Wooden soldier'],hp:45,atk:8,raze:4,speed:70,xp:0,coins:0,level:1,body:0,sight:66,stand:21,blow:32,
    respawn:12,crowd:true,behavior:'march',silver:0,exp:1};
  monsters['puppet-master']={name:['Thiên Cơ Khôi Lỗi Sư','Puppet Master'],hp:11000,atk:35,raze:150,speed:36,xp:0,coins:0,level:1,body:12,sight:120,stand:36,blow:52,
    respawn:12,boss:true,large:true,immune:true,crowd:false,behavior:'march',silver:300,exp:500,
    puppets:{first:4,every:24,wind:.9,count:25,most:100,spread:180},
    threads:{every:20,wind:1,radius:180,time:6},
    swap:{reach:300,rest:1,most:5},
    soften,
    act(siege,m) {
      const fresh=!m.clock,busy=(special??=VK.bossKit.moves({call,threads}))(siege,m);
      // The first soldiers come soon after his first fight.
      if(fresh&&m.clock)m.clock.call=monsters[m.kind].puppets.first;
      return busy;
    }
  };

  // His soldiers fall apart when he does.
  (VK.siegeTicks??=[]).push(siege=>{
    const {game}=siege;
    let gone,last,alive;
    for(const o of game.enemies) {
      if(o.kind!=='puppet'||o.of===undefined||!(o.hp>0))continue;
      if(o.of!==last){last=o.of;alive=game.foe(last)?.hp>0}
      if(!alive)(gone??=[]).push(o);
    }
    if(gone)for(const o of gone){game.event('puppetfall',{x:o.x,y:o.y});game.remove(o.id)}
  });
})();
