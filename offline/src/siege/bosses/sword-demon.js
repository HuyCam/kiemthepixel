// Độc Cô Kiếm Ma and his three sword moves. What he has under way is `m.move` and goes with him.
// Uses `VK.bossKit`, see patriarch.js. All numbers are drafts. No DOM and nothing left to chance.
(() => {
  const {monsters,dist,clamp,dt}=VK;
  // As in siege.js: raiders stand this far before a gate. Below `SHORT` a flight is not worth it.
  const SILL=12,SHORT=40;
  const towers=siege=>siege.defense?.structures.filter(o=>o.cls==='tower'&&o.hp>0)??[];

  // How far along a track the point nearest to `o` is, and how far off `o` is. As in siege.js.
  function project(line,o) {
    let s=0,off=Infinity;
    for(const l of line.legs) {
      const x=o.x-l.x,y=o.y-l.y,along=clamp(x*l.cx+y*l.cy,0,l.long),d=Math.hypot(x-l.cx*along,y-l.cy*along);
      if(d<=off){off=d;s=l.from+along}
    }
    return {s,off};
  }
  function pointAt(line,s,shift) {
    const l=line.legs.findLast(l=>s>=l.from)||line.legs[0],along=Math.min(s-l.from,l.long);
    return {x:l.x+l.cx*along-l.cy*shift,y:l.y+l.cy*along+l.cx*shift};
  }
  // How far ahead on track `line` from `s` he may strike, and the gate that ends it there.
  function ahead(m,line,s,most) {
    const {fence}=m,room=fence?.hp>0?m.x-fence.x:Infinity;
    const len=Math.max(0,Math.min(most,line.total-s,room));
    return {len,gate:room<=most?fence:null};
  }

  // Road sweep: the band across his road before him, `points` down its middle for the picture.
  function band(siege,m) {
    const {long}=monsters[m.kind].sweep,line=siege.lines[m.road][3],half=siege.roads[m.road].half??160;
    const {s}=project(line,m),{len,gate}=ahead(m,line,s,long);
    const points=[];
    for(let i=0;i<=10;i++)points.push(pointAt(line,s+len*i/10,-half/8));
    // Track 3 runs an eighth of the half width beside the middle.
    const under=o=>{
      const at=project(line,o);
      return at.s>=s-1&&at.s<=s+len&&at.off<=half*1.125+(o.body||0)&&!(gate&&o.x<gate.x)&&o.x<=m.x+20;
    };
    return {points,len,half,gate,under};
  }
  const sweep={
    every:m=>monsters[m.kind].sweep.every,
    start(siege,m) {
      const b=band(siege,m);
      if(!b.gate&&!VK.bossKit.people(siege).some(b.under))return null;
      m.face=-1;
      return {label:['Hoành Tảo Thiên Quân','Road sweep'],band:b};
    },
    step(siege,m,move) {
      const {wind,harm,hero}=monsters[m.kind].sweep,b=move.band=band(siege,m);
      if(move.t<wind-.001)return false;
      VK.bossKit.blast(siege,m,b.under,harm,hero);
      if(b.gate) {
        const {atk,raze=atk}=monsters[m.kind];
        siege.defense.batter(b.gate,m,Math.round(raze*VK.bossKit.power(siege,m)));
        siege.game.event('crush',{x:b.gate.x,y:clamp(m.y,b.gate.y-b.gate.half,b.gate.y+b.gate.half)});
      }
      siege.game.event('roadcut',{id:m.id,x:m.x,y:m.y,points:b.points,half:b.half});
      return true;
    }
  };

  // Sword flight: he turns into a sword and pierces forward along his road.
  function path(siege,m) {
    const {long}=monsters[m.kind].flight,line=siege.lines[m.road][m.track],{s}=project(line,m);
    const gate=m.fence?.hp>0?m.fence:null;
    const len=Math.max(0,Math.min(long,line.total-s,gate?m.x-gate.x-SILL:Infinity));
    let shift=m.shift,to=pointAt(line,s+len,shift);
    if(!siege.game.map.open(to.x,to.y))to=pointAt(line,s+len,shift=0);
    return {line,s,len,gate,shift,to};
  }
  const flight={
    every:m=>monsters[m.kind].flight.every,
    start(siege,m) {
      if(m.road===undefined)return null;
      const p=path(siege,m);
      if(p.len<SHORT)return null;
      m.face=p.to.x>m.x?1:-1;
      return {label:['Ngự Kiếm Xuyên Vân','Sword flight'],to:p.to};
    },
    step(siege,m,move) {
      const {wind,time,harm,width}=monsters[m.kind].flight,{game}=siege;
      if(!move.path) {
        const p=path(siege,m);
        move.to=p.to;
        if(move.t<wind-.001)return false;
        move.path=p;move.from={x:m.x,y:m.y};move.gone=0;
        // Everyone he will pass is struck as he sets out.
        VK.bossKit.blast(siege,m,o=>{
          const at=project(p.line,o);
          return at.s>=p.s-10&&at.s<=p.s+p.len+20&&at.off<=width+(o.body||0)&&!(p.gate&&o.x<p.gate.x);
        },harm,harm);
        for(const o of towers(siege)) {
          const at=project(p.line,o);
          if(at.s>=p.s&&at.s<=p.s+p.len&&at.off<=width+o.body&&!(p.gate&&o.x<p.gate.x))
            siege.defense.shake(o,Math.round(harm*VK.bossKit.power(siege,m)));
        }
        game.event('swordflight',{id:m.id,x:m.x,y:m.y,tx:p.to.x,ty:p.to.y});
      }
      const {line,s,len,shift,to}=move.path,f=Math.min(1,(move.gone+=dt)/time);
      Object.assign(m,f<1?pointAt(line,s+len*f,shift):to);
      if(f<1)return false;
      // The march goes on from where he came down.
      Object.assign(m,{way:null,posted:false,paces:0,wasX:m.x,wasY:m.y,at:s+len,off:0,back:false});
      Object.assign(m.home,{x:m.x,y:m.y});
      return true;
    }
  };

  // Rain of blades: marked spots around groups, one blade after another.
  const rain={
    every:m=>monsters[m.kind].rain.every,
    start(siege,m) {
      const {reach,radius,count,wind,over}=monsters[m.kind].rain;
      const marks=VK.bossKit.groups(m,[...VK.bossKit.people(siege),...towers(siege)],reach,radius*2,count);
      if(!marks.length)return null;
      // The blades left over fall around the groups, turned by the golden angle so none lie alike.
      for(let i=marks.length,n=i;i<count;i++) {
        const c=marks[i%n],a=i*2.4;
        marks.push({x:c.x+Math.cos(a)*radius*1.5,y:c.y+Math.sin(a)*radius*1.5});
      }
      return {label:['Vạn Kiếm Vũ','Rain of blades'],radius,fallen:0,spots:marks.map((o,i)=>({x:o.x,y:o.y,at:wind+over*i/(count-1)}))};
    },
    step(siege,m,move) {
      const {radius,harm,hero,built}=monsters[m.kind].rain,{defense,game}=siege;
      while(move.fallen<move.spots.length&&move.t>=move.spots[move.fallen].at-.001) {
        const {x,y}=move.spots[move.fallen++],under=VK.bossKit.within({x,y},radius);
        VK.bossKit.blast(siege,m,under,harm,hero);
        const {atk,raze=atk}=monsters[m.kind];
        for(const o of towers(siege))if(under(o))defense.shake(o,Math.round(raze*built*VK.bossKit.power(siege,m)));
        game.event('bladefall',{x,y,radius});
      }
      return move.fallen===move.spots.length;
    }
  };

  let special;
  monsters['sword-demon']={name:['Độc Cô Kiếm Ma','Sword Demon'],hp:10000,atk:50,raze:150,speed:45,xp:0,coins:0,level:1,body:10,sight:120,stand:36,blow:54,
    respawn:12,boss:true,large:true,immune:true,crowd:false,behavior:'march',silver:300,exp:500,
    rain:{every:11,wind:.9,over:1.6,reach:240,radius:32,count:8,harm:80,hero:50,built:.5},
    sweep:{every:18,wind:1.4,long:300,harm:100,hero:60},
    flight:{every:16,wind:.9,time:.35,long:260,width:36,harm:70},
    // Built on the first use, so this file may load before patriarch.js.
    act(siege,m){return (special??=VK.bossKit.moves({sweep,rain,flight}))(siege,m)}
  };
})();
