// Thiếu Lâm (school 6): staff. Sheets assets/monk.png (hero) and assets/monkfx.png (icons, effects).
// Hero, icons and effects are PixelLab art; only the soft glows are drawn in code.
// The stances of his skills are a sheet of their own, assets/monkstance.png (dev mode).
// Rules and timing are in `sects` in game.js.
(() => {
  const {addSect,sectKit,sects,gift,pen,art}=VK,{age,fade,part}=sectKit,tau=2*Math.PI;
  const skills=sects[6].skills,spun=skills[0].every*(skills[0].hits-1)+.15,drop=skills[2].delay;
  const clamp=n=>Math.max(0,Math.min(1,n));
  // Cells of assets/monkfx.png, [left, top, width, height] of each frame.
  const cells={
    // The golden crescent: whole, then breaking into flying flames.
    sweep:[[547,1095,96,144],[644,1095,96,144],[741,1095,96,144],[838,1095,96,144],[935,1095,96,144],[1032,1095,96,144],[0,1288,96,144]],
    mandala:[[448,314,256,256]],whirl:[[705,314,256,256]],
    // The wind of the pull, smaller and further round each time.
    wind:[[0,611,364,242],[365,611,304,202],[670,611,244,163],[915,611,188,126],[0,854,136,92],[137,854,96,65]],
    // Shock rings lying flat, each wider: of the spinning staff, and of the great blow.
    ring:[[299,854,163,109],[463,854,207,138],[671,854,251,167],[0,1095,289,192]],
    quake:[[0,64,203,135],[204,64,291,193],[496,64,375,249],[0,314,447,296]],
    crater:[[290,1095,256,176]],pillar:[[234,854,64,240]],
    burst:[[97,1288,192,115],[290,1288,192,115],[483,1288,192,115],[676,1288,192,115],[869,1288,192,115]],
    spark:[[1062,1288,64,64],[1127,1288,64,64],[0,1433,64,64],[65,1433,64,64]],
    star:[[130,1433,48,48]],leaf:[[179,1433,24,24]]
  };
  // Frame `n` of `name` with its pivot (u, v), or else its middle, on (x, y).
  function cell(g,name,n,x,y,u,v) {
    const list=cells[name],[sx,sy,w,h]=list[Math.max(0,Math.min(list.length-1,Math.floor(n)))];
    art.stamp(g,'monkfx',sx,sy,w,h,u??w/2,v??h/2,x,y);
  }
  // A ginkgo leaf, turned by quarters as it tumbles so that its pixels stay whole.
  function leaf(g,x,y,turn,flip) {
    g.save();g.translate(Math.round(x*2)/2,Math.round(y*2)/2);g.rotate(Math.floor(turn)%4*tau/4);
    g.scale(flip?-1:1,1);cell(g,'leaf',0,0,0);g.restore();
  }
  // The great staff stands beside him, on the side he faces.
  const beside=e=>({x:e.x+(Math.cos(e.angle)<0?-36:36),y:e.y-4});
  // The great staff with its foot `high` above the ground.
  function pillar(g,x,y,high,alpha) {
    g.globalAlpha=alpha*.55;pen(g).glow(x,y-high-90,70,'#ffcf5a90');
    g.globalAlpha=alpha;cell(g,'pillar',0,x,y-high,32,229);
  }
  const chest=f=>f.y-(f.boss?30:15);

  // South-facing flourish, then west and east sequences with pivots on both ends.
  const SPIN={frames:20,pivots:4,turn:.14,body:[112,84],foot:[56,79]};
  function spinFrame(a,way) {
    const {frames,pivots,turn}=SPIN;
    if(way===2)return a<spun?Math.floor(a/spun*frames):undefined;
    if(way>4||a>=spun+turn)return;
    const west=way>=3,diagonal=way===1||way===3;
    const start=west?frames:2*frames+2*pivots;
    const skipped=diagonal?2:0,steps=pivots-skipped;
    if(a<turn)return start+skipped+Math.floor(a/turn*steps);
    if(a<spun)return start+pivots+Math.floor((a-turn)/(spun-turn)*frames);
    return start+pivots+frames+Math.min(steps-1,Math.floor((a-spun)/turn*steps));
  }
  // Half of the whirlwind of staff light at his waist: `half` -1 the far one, 1 the near one.
  function whirl(g,a,e,half) {
    const open=clamp(.4+a*6),out=clamp((spun+.2-a)/.2);
    if(out<=0)return;
    g.save();g.globalAlpha=out*(half<0?.92:.8);g.translate(e.x,e.y-15);
    g.beginPath();g.rect(-110,half<0?-110:0,220,110);g.clip();
    g.scale(1,.6);g.rotate(a*15);g.scale(.84*open,.84*open);cell(g,'whirl',0,0,0);
    g.restore();
  }
  // What lies flat, under the characters.
  function ground(g,t,e) {
    const a=age(t,e),{glow}=pen(g);
    if(e.type==='cast'&&e.k===0) {
      const open=clamp(.3+a*7),show=fade(t,e,.25);
      g.globalAlpha=show;glow(e.x,e.y,e.reach*1.15*open,'#ffb02a70');
      // The ring of seven stars turns on the ground; its rim marks the reach.
      g.save();g.globalAlpha=show*.75;g.translate(e.x,e.y);g.scale(1,.66);g.rotate(a*2.4);
      g.scale(e.reach/86*open,e.reach/86*open);cell(g,'mandala',0,0,0);g.restore();
      // The far half of the whirlwind lies under everyone, so no foe is hidden by it.
      whirl(g,a,e,-1);
    } else if(e.type==='cast'&&e.k===2&&a<drop) {
      // Light gathers where the great staff will fall.
      const at=beside(e),q=a/drop;
      glow(at.x,at.y,20+40*q,'#ffcf5ab0');
    } else if(e.type==='pull') {
      // The wind winds in to the monk while his foes are dragged.
      g.globalAlpha=Math.min(clamp(a*20),fade(t,e,.1))*.85;
      cell(g,'wind',a/drop*6,e.x,e.y);
    } else if(e.type==='blow'&&e.k===0) {
      // Every blow of the spin throws a ring out to the reach.
      g.globalAlpha=fade(t,e,.15);cell(g,'ring',a/.24*4,e.x,e.y);
    } else if(e.type==='blow'&&e.k===2) {
      const at=beside(e),show=fade(t,e,.45);
      g.globalAlpha=show;glow(at.x,at.y,110*clamp(.4+a*5),'#ffa01e80');
      cell(g,'crater',0,at.x,at.y);
      // Two rings of broken earth and light, one after the other, out to the reach.
      for(const late of [0,.1]) {
        const own=a-late;
        if(own<0||own>.42)continue;
        g.globalAlpha=clamp((.42-own)/.18);cell(g,'quake',own/.26*4,e.x,e.y);
      }
    }
  }
  // Among the characters, each piece at its own depth `y`.
  function pieces(g,t,e) {
    const a=age(t,e),list=[];
    const put=(y,paint)=>list.push({y,draw(){g.save();paint();g.restore()}});
    if(e.type==='cast'&&e.k<0) {
      // A heavy golden crescent swings across in front of him; the blow is at once.
      const n=Math.floor(a/e.duration*7),swing=clamp(a/.11);
      if(n<7)put(e.y+Math.sin(e.angle)*34,()=>{
        pen(g).glow(e.x+Math.cos(e.angle)*40,e.y-14+Math.sin(e.angle)*28,34,'#ffb02a70');
        g.translate(e.x,e.y-14);g.scale(1,.72);g.rotate(e.angle-.9*(1-swing));
        // The pivot is the middle of the circle that the crescent is part of.
        cell(g,'sweep',n,0,0,10,72);
      });
    } else if(e.type==='cast'&&e.k===0) {
      const open=clamp(.4+a*6),show=fade(t,e,.3);
      // The near half of the whirlwind passes before him.
      put(e.y+3,()=>whirl(g,a,e,1));
      // Seven stars turn with it, each with two fading echoes, and drift apart at the end.
      const far=e.reach*(.8+.25*clamp((a-spun)/.3));
      for(let n=0;n<7;n++) {
        if(a<n*.025)continue;
        for(const [back,alpha] of [[.3,.25],[.15,.5],[0,1]]) {
          const turn=n*tau/7+a*5.5-back,x=e.x+Math.cos(turn)*far*open,y=e.y+Math.sin(turn)*far*.66*open;
          put(y-back,()=>{g.globalAlpha=show*alpha;cell(g,'star',0,x,y-18-Math.sin(a*11+n)*5)});
        }
      }
    } else if(e.type==='cast'&&e.k===2&&a<drop) {
      // The spirit staff comes down out of the sky, faster and faster.
      const at=beside(e),q=clamp((a-.08)/(drop-.08)),high=150*(1-q*q*q);
      if(a>.08)put(at.y,()=>{
        const show=clamp((a-.08)*9);
        if(q>.55)pillar(g,at.x,at.y,high+44*q,show*.3);
        pillar(g,at.x,at.y,high,show);
      });
    } else if(e.type==='pull') {
      const show=fade(t,e,.12);
      // Ginkgo leaves ride the wind inwards, and along the way each foe was dragged.
      for(let n=0;n<16;n++) {
        const q=clamp((a-n*.008)/.34),far=22+(1-q*q)*(105+n%4*14),turn=n*2.4+q*3.6;
        const x=e.x+Math.cos(turn)*far,y=e.y+Math.sin(turn)*far*.66;
        put(y,()=>{g.globalAlpha=show;leaf(g,x,y-10-Math.sin(q*Math.PI)*22,n+a*14,n%2>0)});
      }
      for(const f of e.foes)for(let n=0;n<3;n++) {
        const q=clamp((a-n*.05)/.2);
        if(q<=0||q>=1)continue;
        const x=f.x0+(f.x-f.x0)*q,y=f.y0+(f.y-f.y0)*q;
        put(y+1,()=>{leaf(g,x,y-12-n*4+Math.sin(q*9+n)*5,n+a*16,n%2>0);g.globalAlpha=.7;cell(g,'spark',1,x,y-10)});
      }
    } else if(e.type==='blow'&&e.k===2) {
      const at=beside(e),show=fade(t,e,.35);
      // The staff stays in the broken ground, shaking at first, then fades into the air.
      put(at.y,()=>pillar(g,at.x+(a<.14?(Math.floor(a*60)%2?2:-2):0),at.y,0,show));
      if(a<.4)put(at.y+2,()=>{g.globalAlpha=clamp((.4-a)/.14);cell(g,'burst',a/.4*5,at.x,at.y+5,96,114)});
      // Ginkgo leaves are thrown up and drift down again.
      for(let n=0;n<16;n++) {
        const q=clamp(a/(.7+n%3*.2)),far=34+Math.sqrt(q)*(40+n%4*28),turn=n*tau/16+.3;
        const x=at.x+Math.cos(turn)*far,y=at.y+Math.sin(turn)*far*.66;
        put(y,()=>{g.globalAlpha=clamp((1.15-a)*3);leaf(g,x,y-4-Math.sin(q*Math.PI)*(30+n%5*11),n+a*9*(1-q*.6),n%2>0)});
      }
    }
    return list;
  }
  // Flashes on those that a blow struck, over everything.
  function draw(g,t,e) {
    const a=age(t,e);
    if(e.type!=='blow')return;
    if(e.k===2&&a<.12){g.globalAlpha=1-a/.12;const at=beside(e);pen(g).glow(at.x,at.y-30,120,'#fff2b8a0')}
    g.globalAlpha=1;
    // The great blow stuns those it drew in close: a short flash, so the hero is not lost.
    const flash=e.k===2?.13:.2;
    if(a<flash)for(const f of e.struck)cell(g,'spark',a/flash*4,f.x,chest(f));
  }
  // ---- The stances of a skill ----
  // assets/monkstance.png, loaded in dev mode only (web/sheets.js): without it he casts with the staff
  // swing as before. Rows as in monk.png. Five columns for the palm stance, then five for the roar:
  // three of winding up, the stance, and the stance again a breath later.
  const STANCE={cell:[60,65],foot:[30,62],columns:10,palm:0,roar:5,step:.06};
  // The casts that he takes a stance for: the battle skills, and the great blow. The spin turns him.
  const skilled=e=>e.type==='cast'&&(!!e.spell||e.k===2);
  // Seconds he holds it: long enough to be seen, and past the landing of what falls later.
  const holds=e=>e.spell===92?VK.arcane[92].delay+.45:e.spell===91?1.05:e.spell===90?1.1:drop+.5;
  // The part of it that neither a basic swing nor a step cuts short.
  const LEAST=.55;
  const calm=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  // What each hero stands in. The pictures of a skill may end before he rises, so it is kept here.
  const taken=new WeakMap();
  function stance(t,u,effects) {
    const own=effects.findLast(skilled);
    let held=taken.get(u);
    if(own&&(!held||own.start>held.e.start))taken.set(u,held={e:own});
    if(!held||held.left)return null;
    const {e}=held,at=age(t,e),long=holds(e),{step}=STANCE;
    if(at>=long)return null;
    const later=effects.findLast(o=>o.type==='cast'&&o.start>e.start);
    // The spin takes him at once.
    if(later?.k===0||at>=LEAST&&(later||u.moving)) {held.left=true;return null}
    const roar=e.spell===91;
    // Down in three frames, held, and up again through two of them.
    let n=at<3*step?Math.floor(at/step):at>long-2*step?(at>long-step?0:1):3;
    // He shakes with the roar.
    if(n===3&&roar&&!calm())n+=Math.floor(at/.07)%2;
    return {sheet:'monkstance',column:(roar?STANCE.roar:STANCE.palm)+n,
      angle:e.angle,way:VK.art.heading(e.angle),f:.4};
  }
  // His figure in that frame, placed and mirrored as `art.figure` does with monk.png.
  function stand(g,u,frame,x,y,way) {
    const [row,side]=VK.sectArt.monk.hero.ways[way],[w,h]=STANCE.cell,[footX,footY]=STANCE.foot;
    g.save();
    if(u.hit>.08)g.globalAlpha=.64;
    art.stamp(g,'monkstance',frame.column*w,row*h,w,h,footX,footY,x,y,side<0);
    g.restore();
  }
  // Called by web/sheets.js when it has the sheet, before the sheets are loaded.
  VK.monkStance={sheet:STANCE,register() {
    const [w,h]=STANCE.cell,{figure}=art;
    art.sheet('monkstance',{monkstance:[0,0,STANCE.columns*w,5*h]});
    art.figure=(g,key,u,t,x,y,thrust,way,shine)=>thrust?.sheet==='monkstance'?
      stand(g,u,thrust,x,y,way):figure(g,key,u,t,x,y,thrust,way,shine);
  }};
  // ---- The running pose ----
  // assets/monkrun.png, loaded in dev mode only (web/sheets.js): without it he runs as in monk.png. He leans
  // forward with the staff low in both hands. Rows as in monk.png, eight columns of one loop.
  const RUN={cell:[78,67],foot:[39,62],columns:8,pace:13};
  // Called by web/sheets.js when it has the sheet. Only a plain run is his: a stance, a swing or the spin
  // gives way to the older drawing, and so does a glow round his figure, which only that one can paint.
  VK.monkRun={sheet:RUN,register() {
    const [w,h]=RUN.cell,[footX,footY]=RUN.foot,{figure}=art;
    art.sheet('monkrun',{monkrun:[0,0,RUN.columns*w,5*h]});
    art.figure=(g,key,u,t,x,y,thrust,way,shine)=>{
      if(key!=='monk'||!u.moving||thrust||u.attack>0||shine)return figure(g,key,u,t,x,y,thrust,way,shine);
      const [row,side]=VK.sectArt.monk.hero.ways[way??(u.face===-1?3:1)];
      g.save();
      if(u.hit>.08)g.globalAlpha=.64;
      art.stamp(g,'monkrun',Math.floor(t*RUN.pace)%RUN.columns*w,row*h,w,h,footX,footY,x,y,side<0);
      g.restore();
    };
  }};
  VK.monkSpin={register() {
    const [w,h]=SPIN.body,[u,v]=SPIN.foot,{figure}=art;
    art.sheet('monkspin',{monkspin:[0,0,w*10,h*8]});
    art.figure=(g,key,hero,t,x,y,pose,way,shine)=>{
      if(pose?.sheet!=='monkspin')return figure(g,key,hero,t,x,y,pose,way,shine);
      const n=pose.column;
      g.save();
      if(hero.hit>.08)g.globalAlpha=.64;
      art.stamp(g,'monkspin',(n%10)*w,Math.floor(n/10)*h,w,h,u,v,x,y);
      g.restore();
    };
  }};
  addSect('monk',{
    hero:{size:[1628,420],cell:[74,64],foot:[37,61],run:[8,8,8,8,6],idle:8,go:8,strike:16,
      ways:[[2,1],[1,1],[0,1],[1,-1],[2,-1],[4,1],[3,1],[4,-1]],portrait:[0,320,100,420],height:45},
    fx:{size:[1200,1497]},
    gear:{name:['Côn','Staff'],icon(g) {
      const {line,glow,box}=pen(g);
      glow(16,16,19,'#c98a2a');line(6,27,25,6,'#1c1008',5);line(7,26,25,7,'#8a4522',3);
      box(5,25,5,5,'#1c1008');box(6,26,3,3,'#dfe6ea');box(23,4,5,5,'#1c1008');box(24,5,3,3,'#dfe6ea');
    }},
    words:[
      (r,s)=>['Múa côn quanh người, đánh '+s.hits+' lần vào mọi kẻ địch xung quanh. Vừa di chuyển vừa đánh.','Spin the staff around you and strike everyone near '+s.hits+' times, moving as you go.'],
      r=>{const v=gift.formless(r);return ['Công +'+part(v.atk)+', sinh lực +'+part(v.hp)+', thủ +'+v.def+'.','Attack +'+part(v.atk)+', health +'+part(v.hp)+', defense +'+v.def+'.']},
      (r,s)=>['Kéo mọi kẻ địch trong tầm lại sát người rồi giáng một đòn làm choáng '+s.stun+' giây. Quỷ Vương không bị kéo hay choáng.','Drag every foe in reach to you, then strike once and stun for '+s.stun+' seconds. The Oni King is neither pulled nor stunned.'],
      r=>{const v=gift.madDemon(r);return ['Chiêu Thiếu Lâm hồi nhanh hơn '+part(v.cdr)+', chí mạng +'+v.crit+'%.','Shaolin skills recover '+part(v.cdr)+' sooner, critical chance +'+v.crit+'%.']}
    ],
    basic:.32,lasts:[spun+.3,0,drop+.2,0],after:{blow:.35,pull:.45},
    // The great blow leaves its staff and broken ground behind for longer than the others.
    duration:e=>e.type==='cast'?(e.k<0?.32:[spun+.3,0,drop+.2,0][e.k]):e.type==='pull'?.45:e.k===2?1.2:.35,
    ground,pieces,draw,
    // North-facing casts keep the original directional spin until there is rear-view art.
    pose(t,u,effects) {
      const held=art.has('monkstance')&&stance(t,u,effects);
      if(held)return held;
      const e=effects.findLast(e=>e.type==='cast'),a=e&&Math.max(0,t-e.start);
      if(e?.k===0) {
        const way=e.startWay??VK.art.heading(e.angle);
        const column=art.has('monkspin')?spinFrame(a,way):undefined;
        if(column!==undefined)return {sheet:'monkspin',column,angle:e.angle,f:.4};
        if(a<spun)return {angle:e.angle,f:.4,way:(way+Math.floor(a*24))%8};
      }
      return sectKit.stance(t,u,effects);
    }
  });
})();
