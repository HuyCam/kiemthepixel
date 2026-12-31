// The pictures of the two new battle skills of Ngũ Độc. Dev mode only. Độc Vụ Trận lies on a formation and a
// pool from assets/mist.png (PixelLab art, packed by reference/ngu-doc-mist/tools/pack.py), with smoke,
// bubbles and its ball of poison from assets/venomfx.png. Ngũ Độc Triều Tông is all from assets/ngudoc.png:
// five creatures after the owner's picture with their venom, mist, dust and ring, PixelLab art (raw
// files and pack.py in reference/ngu-doc/). Code only moves, scales, fades and layers those. Timing
// comes from `arcane`; the fog is read from the hero's own act.
(() => {
  const {art,surface,arcane}=VK;
  const tau=2*Math.PI,clamp=n=>Math.max(0,Math.min(1,n));
  const calm=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const age=(t,e)=>Math.max(0,t-e.start);

  // Cells of venomfx.png: [left, top, width, height, pivot x, pivot y, frames].
  const cells={
    ball:[0,64,80,48,58,25,8],bubble:[960,64,16,16,8,8,8],
    smoke:[320,112,96,64,48,32,8]
  };
  // Frame `n` of a cell with its pivot on (x, y), `size` times its usual size.
  function cell(g,name,n,x,y,size=1) {
    const [left,top,w,h,u,v,frames]=cells[name],k=Math.max(0,Math.min(frames-1,Math.floor(n)));
    g.save();g.translate(x,y);g.scale(size,size);
    art.stamp(g,'venomfx',left+k*w,top,w,h,u,v,0,0);
    g.restore();
  }

  // ---- Ngũ Độc Triều Tông ----
  art.sheet('ngudoc',{ngudoc:[0,0,2048,1285]});
  // Cells of ngudoc.png, as pack.py prints them: [left, top, width, height, pivot x, pivot y, frames,
  // frames in a row]. The creatures face east and stand on their pivot; `strike` is the cobra's bite.
  const five={
    cobra:[0,0,248,248,145,240,8,8],strike:[0,250,248,248,145,240,8,8],
    scorpion:[0,500,137,110,63,109,8,8],centipede:[0,612,216,85,108,83,8,8],
    toad:[0,699,130,81,59,80,8,8],gecko:[0,782,141,79,72,76,8,8],
    wisps:[0,863,131,99,68,99,8,8],splash:[0,964,140,96,70,95,8,8],
    dust:[1136,964,123,51,61,51,1,1],burst:[1261,964,93,55,46,55,1,1],
    seal:[0,1062,224,223,112,112,1,1],ribbons:[226,1062,180,50,90,25,1,1],
    gush:[408,1062,84,59,42,29,1,1],vortex:[494,1062,98,87,49,43,1,1],
    icon:[594,1062,64,64,32,32,1,1],shadow:[660,1062,48,16,24,8,1,1]
  };
  // World units to a pixel of the sheet: the giant is drawn larger than the four.
  const GIANT=.82,BEAST=.66;
  // How wide the green line of the ring is on the sheet.
  const RING=180;
  // Frame `n` of a set with its pivot on (x, y), `px` world units to a pixel. `way` -1 mirrors it;
  // `flat` squashes it onto the ground.
  function show(g,name,n,x,y,px,way=1,flat=1) {
    const [left,top,w,h,u,v,frames,row]=five[name],k=Math.max(0,Math.min(frames-1,Math.floor(n)));
    g.save();g.translate(x,y);g.scale(px/.75,px/.75*flat);
    art.stamp(g,'ngudoc',left+k%row*(w+2),top+Math.floor(k/row)*(h+2),w,h,u,v,0,0,way<0);
    g.restore();
  }

  const rite=arcane[32];
  const arrives=n=>rite.delay+rite.every*n;
  // The last blow is the giant's. After it the picture stays a moment and is gone.
  const HIT=arrives(rite.hits-1),ENDS=HIT+.85,SPLASH=.9;
  // The seconds a creature takes to charge in.
  const RUN=.46;
  const ease=q=>q*(2-q);
  // All charge one way, away from the hero as he stood at the cast: never up or down.
  const way=e=>Math.cos(e.angle??0)<-.01?-1:1;
  // The four in the order they come, each with its place in the circle (ahead, down), how far ahead
  // of its feet the venom bursts, and half its width.
  const four=[
    ['scorpion',-68,14,34,45],['centipede',34,-24,50,70],['toad',-18,58,26,43],['gecko',62,34,28,46]
  ];
  // Where creature `n` stands when its blow lands; the last is the middle of the circle.
  function landing(x,y,d,n) {
    const beast=four[n];
    return beast?{x:x+d*(beast[1]+beast[3]),y:y+beast[2]}:{x,y:y+14};
  }

  // Under everyone: from the cast on, the ring round all that will be struck and the pool the
  // giant rises out of; at each blow a puddle of venom and a flash of the ring.
  function riteGround(view,g,t,e) {
    const still=calm(),a=age(t,e);
    if(e.type==='cast') {
      const d=way(e),grown=still?1:.45+.55*ease(clamp(a/.22));
      g.globalAlpha=Math.min(1,.35+a*5)*clamp((ENDS-a)/.4)*.66;
      show(g,'seal',0,e.tx,e.ty,e.radius*2/RING*grown);
      g.globalAlpha=clamp(a*6)*clamp((ENDS-a)/.45)*.85;
      show(g,'vortex',0,e.tx-d*24,e.ty-30,1.5*(still?1:.3+.7*ease(clamp(a/.3))),d,.42);
      return;
    }
    const cast=view.effects.findLast(o=>o.spell===32&&o.type==='cast'&&o.id===e.id);
    const at=landing(e.x,e.y,cast?way(cast):1,e.n),last=e.n>=rite.hits-1,show0=clamp((e.duration-a)/.4);
    // The puddle is the last of the splash, once it has settled.
    g.globalAlpha=show0*.75;
    show(g,'splash',6,at.x,at.y+(last?20:12),last?1.3:.55);
    // All within are struck: the ring flashes out from the middle.
    if(!still&&a<.28) {
      g.globalAlpha=(1-a/.28)*(last?1:.7);
      show(g,'seal',0,e.x,e.y,e.radius*2/RING*(.35+.7*ease(a/.28)));
    }
  }

  // The giant, the four, and all that flies about them. They stand among the characters, but never
  // in front of the hero. Nothing here grows with the number of foes.
  function riteBeasts(view,g,t,e) {
    if(e.type!=='cast')return [];
    const still=calm(),a=age(t,e),d=way(e),list=[];
    // One picture at (x, y), drawn in its turn by `feet`; one that would cover the hero goes behind him.
    const put=(x,y,feet,half,alpha,draw)=>{
      if(!(alpha>0))return;
      const covers=Math.abs(x-e.x)<half+20&&feet>e.y-30&&feet<e.y+110;
      list.push({y:covers?e.y-1:feet,draw() {
        g.save();g.globalAlpha*=Math.min(1,alpha);draw();g.restore();
      }});
    };
    const flow=i=>still?0:(Math.floor(a*11)+i)%8;
    // How long since the last blow, and what is left of the whole at the end.
    const late=a-HIT,left=clamp((ENDS-a)/.45);

    // ---- The giant ----
    // It rises out of the pool behind the circle, weaves, and at the last blow strikes down into it.
    const bx=e.tx-d*24;
    // Where the top of the screen is near, it is smaller and stands lower; it is behind all the same.
    const low=e.ty+50,px=GIANT*Math.max(.75,Math.min(1,(low-view.camera.y-6)/(231*GIANT)));
    const base=Math.min(low,Math.max(e.ty-32,view.camera.y+6+231*px));
    const rise=still?1:ease(clamp(a/.42)),sink=still?0:clamp((a-ENDS+.4)/.4);
    const lunge=still||late<-.14?0:late<0?(late+.14)/.14:late<.24?1:1-clamp((late-.24)/.25);
    const biting=!still&&late>=-.26&&late<.42;
    const frame=biting?(late<-.06?(late+.26)*20:late<0?4:5+Math.min(2,late/.07)):flow(0);
    const gx=bx+d*30*lunge,gy=base+46*lunge+(1-rise)*46+sink*30;
    const burst=still?1:1+.5*(1-rise),mist=clamp(a*8)*left;
    // All of it stands behind the circle, so that those struck are never hidden; only for the moment
    // of its bite does it come forward.
    const rear=e.ty-e.radius,forward=lunge>.6&&late<.18,bite=forward?e.ty+4:rear;
    // Great tongues of vapour behind it, sweeping back and ahead.
    put(bx-d*84,base,rear-2,66,mist*.85,()=>show(g,'wisps',flow(0),bx-d*84,base+10,1.02*burst,d));
    put(bx+d*70,base,rear-2,54,mist*.7,()=>show(g,'wisps',flow(3),bx+d*70,base+6,.72*burst,-d));
    put(gx,gy,bite-1,104,clamp(a*5)*left,()=>
      show(g,biting?'strike':'cobra',frame,gx,gy,px*(.55+.45*rise)*(1-.18*sink),d));
    // Low vapour over its coils, so that it comes out of something.
    put(bx-d*38,base+14,rear,44,mist*.85,()=>show(g,'wisps',flow(5),bx-d*38,base+17,.5*burst,d));
    put(bx+d*42,base+16,rear,40,mist*.75,()=>show(g,'wisps',flow(2),bx+d*42,base+19,.4*burst,-d));

    // ---- The streaks of their charge ----
    if(!still)for(let i=0;i<3;i++) {
      const q=clamp((a-.12-i*.3)/.85);
      if(q<=0||q>=1)continue;
      const x=e.tx+d*(-170+290*q),y=e.ty+[-44,4,40][i];
      put(x,y,rear-3,80,Math.sin(q*Math.PI)*1.6,()=>show(g,'ribbons',0,x,y,1,d));
    }

    // ---- The four ----
    four.forEach(([name,ahead,down,,half],n)=>{
      const hit=arrives(n),from=Math.max(0,hit-RUN);
      if(a<from||a>=ENDS)return;
      const q=clamp((a-from)/(hit-from)),after=a-hit,toad=name==='toad';
      const sx=e.tx+d*ahead,sy=e.ty+down;
      let x=sx,up=0;
      if(!still) {
        x+=d*(after<0?-150*(1-q*q):12*clamp(after/.5)+Math.sin(clamp(after/.18)*Math.PI)*12);
        // The toad comes in one great leap; the others scuttle.
        if(after<0)up=toad?Math.sin(q*Math.PI)*52:Math.abs(Math.sin(q*Math.PI*3))*5;
      }
      // The toad leaps, lands and then swells as it spits.
      const step=still?0:!toad?Math.floor(a*15+n*3)%8:after<0?(q<.75?0:1):2+Math.min(5,after*14);
      const grow=still?1:.55+.45*ease(clamp((a-from)/.2)),alpha=clamp((a-from)*8)*clamp((ENDS-a)/.4);
      // The far one lets the giant's head come down in front of it.
      put(x,sy,name==='centipede'&&forward?Math.min(sy,e.y-2):sy,half,alpha,()=>{
        const shade=g.globalAlpha;
        g.globalAlpha=shade*(1-up/90);show(g,'shadow',0,x,sy,half/24*.9*grow);g.globalAlpha=shade;
        show(g,name,step,x,sy-up,BEAST*grow,d);
      });
      if(still)return;
      // A puff of vapour where it comes out of the air, and dust behind its feet.
      const x0=sx-d*150;
      put(x0,sy,sy-3,44,(1-q*1.6)*.9,()=>show(g,'wisps',flow(n),x0,sy+6,.45+q*.25,d));
      if(after<0) {
        const u=x-d*half*.8;
        put(u,sy,sy-2,40,q*(1-q)*3*clamp((a-from)*8),()=>show(g,'dust',0,u,sy+12,.4+.25*q,d));
      } else if(after<.45) {
        const at=landing(e.tx,e.ty,d,n),show0=(.45-after)/.16;
        put(x,sy,sy+1,50,show0,()=>show(g,'burst',0,x-d*8,sy+10+after*8,.5+after*1.1,d));
        put(at.x,at.y,sy+3,36,show0,()=>show(g,'splash',after*17,at.x,at.y+12,.55,d));
        if(toad) {
          const u=sx+d*58,v=sy-30;
          put(u,v,sy+4,40,(.45-after)/.2,()=>show(g,'gush',0,u,v,.66*(.5+.5*clamp(after/.1)),d));
        }
      }
    });

    // ---- The last blow ----
    // Venom bursts up where the giant bites and sprays both ways; dust is thrown out to the sides.
    if(!still&&late>=0) {
      const x=e.tx+d*14,y=e.ty+30,spread=ease(clamp(late/.4));
      put(x,y,e.ty+12,70,(.65-late)/.2,()=>show(g,'splash',late*13,x,y,1.3,d));
      for(const k of [-1,1]) {
        const u=x+k*(30+46*spread),v=e.ty-2,w=e.tx+k*(40+60*spread),out=e.ty+44;
        put(u,v,e.ty+11,36,(.5-late)/.25,()=>show(g,'gush',0,u,v,.55+.35*spread,k));
        put(w,out,out,45,(.55-late)/.3*.9,()=>show(g,'burst',0,w,out,.45+.4*spread,k));
      }
    }
    return list;
  }

  // ---- Độc Vụ Trận ----
  const fog=arcane[31];
  // assets/mist.png: cells of 232, eight to a row, the circle in each with a radius of 113. Eight
  // frames of the pool fill the first row, 32 turns of the rim the next four; the icon is below them.
  art.sheet('mist',{mist:[0,0,1856,1224]});
  const CELL=232,EDGE=113,POOL=8,TURNS=32;
  // Cell `n` over the circle of radius `r` on (x, y): about .75 a pixel, like the heroes.
  function formation(g,n,x,y,r) {
    const s=r/EDGE,half=CELL/2*s;
    g.drawImage(art.image('mist'),n%8*CELL,Math.floor(n/8)*CELL,CELL,CELL,x-half,y-half,half*2,half*2);
  }
  // It rises in the first moment and thins over the last second.
  const thick=a=>clamp(.25+a.age*2.5)*clamp(fog.lasts-a.age);
  // Low on the road, under everyone, so that those inside stay plain to see.
  function lie(g,t,a) {
    const still=calm(),{x,y,radius:r}=a,clock=still?0:t,show=thick(a);
    g.save();
    const base=g.globalAlpha*show;
    // The pool of green light: its swirls drift and its bubbles burst, and it breathes a little.
    g.globalAlpha=base*(still?.9:.88+.12*Math.sin(clock*2.2));
    formation(g,Math.floor(clock*6)%POOL,x,y,r);
    // Slow swirls of smoke, an inner ring turning against the outer one, thin so the pool shows.
    for(let i=0;i<9;i++) {
      const outer=i>2,turn=i*tau/(outer?6:3)+clock*(outer?.22:-.34),far=r*(outer?.66:.28);
      g.globalAlpha=base*(outer?.3:.24);
      cell(g,'smoke',(clock*1.6+i*1.7)%4,x+Math.cos(turn)*far,y+Math.sin(turn)*far,.62);
    }
    // Bubbles that swell and burst, each on a spot of its own.
    // Small and pale beside those on the poisoned themselves.
    g.globalAlpha=base*.7;
    for(let i=0;i<10;i++) {
      const q=still?.4:(t*.7+i*.37)%1,turn=i*2.4,far=r*.86*Math.sqrt((i+.5)/10);
      cell(g,'bubble',q<.7?q/.7*4:4+(q-.7)/.3*4,x+Math.cos(turn)*far,y+Math.sin(turn)*far-q*5,.7);
    }
    // The rim over them, turning: its outer edge is the circle the rules measure.
    g.globalAlpha=base;
    formation(g,POOL+Math.floor(clock*8)%TURNS,x,y,r);
    g.restore();
  }
  (VK.worn??=[]).push({
    on:p=>p.school===9&&!!p.spells?.some(a=>a.i===31),
    floor(view,g,t,at,p){for(const a of p.spells)if(a.i===31)lie(g,t,a)}
  });
  // Thúy Yên's picture puts frost on anything slowed. Poison is what slows these, so they get none;
  // a foe that is truly frozen still has its ice.
  const frost=VK.sectArt?.frost,chill=frost?.foe;
  if(chill)frost.foe=(g,t,x,y,m,h)=>{if(m.frozen>0||!(m.venom>0))chill(g,t,x,y,m,h)};
  // The ball of poison flies from the hand and bursts into smoke where the fog lies.
  const THROW=.16,BURST=.4;
  function lay(g,t,e) {
    const a=age(t,e),still=calm();
    if(!still&&a<THROW) {
      const q=a/THROW,x0=e.x+Math.cos(e.angle)*14,y0=e.y-18,u=x0+(e.tx-x0)*q,v=y0+(e.ty-y0)*q-Math.sin(q*Math.PI)*22;
      g.save();g.translate(u,v);g.rotate(Math.atan2(e.ty-y0,e.tx-x0));cell(g,'ball',t*24%8,0,0);g.restore();
      return;
    }
    const q=clamp((a-(still?0:THROW))/BURST);
    g.globalAlpha=(1-q)*(still?.5:.8);
    cell(g,'smoke',still?2:2+q*5,e.tx,e.ty-6,still?1:.9+q*.6);
  }

  (VK.spellArt??={})[31]={
    duration:e=>e.type==='cast'?THROW+BURST:0,
    draw:(view,g,t,e)=>lay(g,t,e)
  };
  VK.spellArt[32]={
    duration:e=>e.type==='cast'?ENDS:e.type==='blow'?SPLASH:0,
    ground:riteGround,
    pieces:riteBeasts
  };

  // ---- Icons ----
  Object.assign(VK.arcaneIcons??={},{31:'mist',32:'homage'});
  VK.spellIcons??={};
  // The formation and its pool, a picture of its own on the mist sheet.
  VK.spellIcons.mist=()=>{
    const g=surface(64,64);
    if(art.has('mist'))g.drawImage(art.image('mist'),0,5*CELL,64,64,0,0,64,64);
    return g.canvas;
  };
  // The hood of the cobra, painted as an icon.
  VK.spellIcons.homage=()=>{
    const g=surface(64,64),[left,top,w,h]=five.icon;
    if(art.has('ngudoc'))g.drawImage(art.image('ngudoc'),left,top,w,h,0,0,64,64);
    return g.canvas;
  };
})();
