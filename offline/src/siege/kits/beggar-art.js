// The pictures of the two new battle skills of Cái Bang. Dev mode only. The moon steps use the
// art the discipline has already; the giant dragon has a PixelLab sheet of its own.
(() => {
  const {art,pen,arcane,pack}=VK;
  const clamp=n=>Math.max(0,Math.min(1,n));
  const calm=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Túy Tiên Vọng Nguyệt: a pale moon at his shoulder, moonlight on the ground, and afterimages
  // that reel from side to side. All read from the hero's seconds of swaying, so it ends when
  // that does. Nothing is drawn over him.
  const shown=p=>clamp((arcane[25].time-p.sway)*2.5)*clamp(p.sway);
  function floor(view,g,t,at,p) {
    const still=calm(),fade=shown(p),{glow}=pen(g),{x,y}=at;
    g.save();g.globalAlpha*=fade;
    g.save();g.translate(x,y);g.scale(1,.45);glow(0,0,34,'#cfe0ff70');g.restore();
    // The open ring of the palm sheet, the moon mirrored in his wine.
    g.globalAlpha*=.4;art.stamp(g,'palmfx',5*120,448,120,84,60,41,x,y);
    g.restore();
    // Two drunken steps behind, one to each side. They lie under everyone.
    const reel=still?1:Math.sin(t*2.6),way=view.headings.get(p.id);
    const ghost={...p,moving:false,attack:0,hit:0};
    for(const [side,alpha] of [[1,.48],[-.7,.3]]) {
      g.save();g.globalAlpha*=fade*alpha*(still ? .7 : 1);
      art.figure(g,'palm',ghost,still?0:t-.2*side,x+reel*side*23,y-(still?0:2*Math.abs(Math.cos(t*2.6))),undefined,way);
      g.restore();
    }
  }
  function back(g,t,x,y,p) {
    const {glow,oval}=pen(g),mx=x+21,my=y-57-(calm()?0:Math.round(Math.sin(t*1.3)*2));
    g.save();g.globalAlpha*=shown(p);
    glow(mx,my,22,'#dbe6ff80');
    oval(mx,my,8,8,'#d8d2ae');oval(mx-1,my-1,7,7,'#fbf7dc');
    oval(mx+2,my+2,2,2,'#e4dfbd');oval(mx-3,my-2,1,1,'#e4dfbd');
    g.restore();
  }
  // A few wisps of wine vapour rise beside him, never across him.
  function front(g,t,x,y,p) {
    if(calm())return;
    const {box}=pen(g);
    g.save();
    const fade=g.globalAlpha*shown(p);
    for(let i=0;i<4;i++) {
      const f=(t*.55+i*.25)%1,side=i%2?1:-1,px=x+side*(17+3*Math.sin(f*6+i)),py=y-6-f*34;
      g.globalAlpha=fade*Math.sin(f*Math.PI)*.8;
      box(px,py,2,2,'#eef4ff');box(px-side,py+3,1,2,'#bcd2f0');
    }
    g.restore();
  }
  (VK.worn??=[]).push({on:p=>p.school===4&&p.sway>0,back,front,floor});

  // Long Chiến Ư Dã. A ring gathers at his feet, then one giant dragon pours from his palm.
  // Its nose runs with the first of the rules' five heads; lightning strikes the ground where
  // the other four are, so every blow has its picture. The dragon is PixelLab's
  // (assets/longdragon.png): one side view, one diving and one flying away. It comes to life
  // here: the whole picture waves, head and body together.
  const PAST=60,SCALE=.75,STRIP=2,HIGH=38;
  // His palm, in screen pixels: how far ahead of him, and how high.
  const AHEAD=16,PALM=22;
  // How far down the screen the panel at the top of the HUD reaches, in CSS pixels.
  const HUD=140;
  // Near the palm the body narrows to a thread of qi: over this many screen pixels as it pours
  // out, and fewer once it is out, so that the tail shows.
  const THREAD=130,SETTLED=70;
  // It hangs in the air this long after its last blow, so that it can be seen.
  const LINGER=.7;
  const lasts=pack.every*(pack.lanes.length-1)+(arcane[26].reach+PAST)/pack.pace;
  art.sheet('longdragon',{longdragon:[0,0,960,432]});
  const noise=(n,k)=>{const s=Math.sin(n*127.1+k*311.7)*43758.5453;return s-Math.floor(s)};

  // A crackling line from (x, y) to (u, v), a new shape twenty times a second.
  function bolt(g,x,y,u,v,seed,sway) {
    const points=[[x,y]],length=Math.hypot(u-x,v-y)||1,nx=-(v-y)/length,ny=(u-x)/length;
    for(let i=1;i<6;i++) {
      const q=i/6,off=(noise(seed,i)-.5)*2*sway;
      points.push([x+(u-x)*q+nx*off,y+(v-y)*q+ny*off]);
    }
    points.push([u,v]);
    for(const [colour,width] of [['#ffb02a90',5],['#ffe36a',2.5],['#fffbe0',1]]) {
      g.strokeStyle=colour;g.lineWidth=width;g.beginPath();
      points.forEach(([px,py],i)=>i?g.lineTo(px,py):g.moveTo(px,py));
      g.stroke();
    }
  }
  // The three views on the sheet. (u, v) in its box lies on the line of the cast, the nose is
  // `nose` art pixels from the tail end, and from `head` on it moves as one piece.
  const VIEWS={
    side:{box:[0,0,480,240],u:450,v:162,nose:450,head:270,mouth:[416,153]},
    down:{box:[480,0,240,432],u:116,v:386,nose:386,head:250,mouth:[119,358]},
    up:{box:[720,0,240,432],u:120,v:46,nose:386,head:270}
  };
  // Art pixels of room beside the picture for the wave.
  const ROOM=32,buffers={};
  const ease=q=>q*q*(3-2*q);
  // The wave runs from the head back to the tail and grows on the way. The head only nods, all
  // of it together, and the body leaves it without a break.
  function wave(at,head,clock) {
    const back=Math.max(0,head-at);
    return Math.round((2+9*back/head)*Math.sin(clock*8-back*.024));
  }
  // The dragon with its nose at (0, 0) and `long` screen pixels of it out of the palm, which lies
  // `drop` pixels below the line it flies on. It is put together strip by strip on a canvas of
  // its own, then drawn in one piece. `clock` moves the wave; with none it lies still.
  function beast(g,name,long,scale,drop,thread,clock) {
    if(!art.has('longdragon')||long<=0)return;
    const sheet=art.image('longdragon'),{box:[left,top,w,h],u,v,nose,head}=VIEWS[name],upright=name!=='side';
    const size=upright?h:w,across=upright?w:h;
    const buf=buffers[name]??=VK.surface(upright?w+2*ROOM:w,upright?h:h+2*ROOM),{width,height}=buf.canvas;
    buf.clearRect(0,0,width,height);
    // In art pixels from the tail end: where the palm is, and how long the thread from it.
    const palm=nose-long/scale,funnel=Math.min(thread,long*.9)/scale;
    // The up view has its head first.
    const place=at=>name==='up'?size-at:at;
    for(let at=0;at<size;at+=STRIP) {
      const out=at+STRIP-palm;
      if(out<=0)continue;
      let q=ease(clamp(out/funnel));
      // The thread flickers like flame, so that no edge of it runs straight.
      if(q<1&&clock!==null)q=clamp(q*(1+.2*(1-q)*Math.sin(at*.13-clock*24)));
      const shift=clock===null?0:wave(at,head,clock),low=upright?0:drop/scale*(1-q);
      const from=name==='up'?size-at-STRIP:at;
      if(upright)buf.drawImage(sheet,left,top+from,w,STRIP,ROOM+u*(1-q)+shift*q,from,w*q,STRIP);
      else {
        // Antlers and mane stand high, so above the line it opens later than below.
        const over=q**1.8,line=ROOM+v+shift*q+low;
        buf.drawImage(sheet,left+from,top,STRIP,v,from,line-v*over,STRIP,v*over);
        buf.drawImage(sheet,left+from,top+v,STRIP,h-v,from,line,STRIP,(h-v)*q);
      }
    }
    // It is golden where it is still qi.
    const gold=palm+funnel*.8;
    if(gold>0) {
      const tint=upright?buf.createLinearGradient(0,place(palm),0,place(gold))
        :buf.createLinearGradient(palm,0,gold,0);
      tint.addColorStop(0,'#fffbe0');tint.addColorStop(.3,'#ffd84ac0');tint.addColorStop(1,'#ffc22a00');
      buf.globalCompositeOperation='source-atop';
      buf.fillStyle=tint;buf.fillRect(0,0,width,height);
      buf.globalCompositeOperation='source-over';
    }
    g.drawImage(buf.canvas,-(u+(upright?ROOM:0))*scale,-(v+(upright?0:ROOM))*scale,width*scale,height*scale);
  }
  // The fire in its mouth breathes, and sparks of it blow ahead.
  function roar(g,name,scale,clock) {
    const {u,v,nose,head,mouth}=VIEWS[name];
    if(!mouth)return;
    const {glow,box}=pen(g),nod=wave(nose,head,clock),beat=.5+.5*Math.sin(clock*13),upright=name!=='side';
    const x=(mouth[0]-u+(upright?nod:0))*scale,y=(mouth[1]-v+(upright?0:nod))*scale;
    g.save();g.globalCompositeOperation='lighter';
    glow(x,y,(30+12*beat)*scale,beat>.5?'#ffb43a90':'#ff9a2a70');
    for(let i=0;i<6;i++) {
      const f=(clock*2.2+i/6)%1,ahead=(12+58*f)*scale,side=(noise(i,3)-.5)*44*f*scale,size=f<.5?2:1;
      box(x+(upright?side:ahead),y+(upright?ahead:side+8*f*scale),size,size,f<.55?'#ffd84a':'#e8871c');
    }
    g.restore();
  }
  // Qi boils at the palm while the dragon is still coming out of it, with a burst as it starts.
  // `strength` goes from 1 to 0, `since` is the seconds since it was let go.
  function burst(g,x,y,strength,since,clock) {
    const {glow}=pen(g);
    g.save();g.globalAlpha*=strength;
    glow(x,y,clock===null?16:19+3*Math.sin(clock*17),'#ffd04ab0');
    if(clock!==null) {
      // Threads of qi wind into the hand.
      g.lineCap='round';
      for(let arm=0;arm<5;arm++) {
        const turn=clock*11+arm*Math.PI*2/5,long=14+7*noise(arm,8);
        for(let r=3;r<long;r+=3) {
          const q=r/long;
          g.strokeStyle=q<.35?'#fffbe0':q<.7?'#ffd84a':arm%2?'#5fd07a':'#ffb02a';
          g.lineWidth=3*(1-q)+.6;g.beginPath();
          g.moveTo(x+Math.cos(turn+r*.16)*r,y+Math.sin(turn+r*.16)*r);
          g.lineTo(x+Math.cos(turn+(r+3)*.16)*(r+3),y+Math.sin(turn+(r+3)*.16)*(r+3));
          g.stroke();
        }
      }
      const open=since/.28;
      if(open<1) {
        g.globalAlpha*=1-open*open;
        g.strokeStyle='#ffe36a';g.lineWidth=2;g.beginPath();
        for(let i=0;i<12;i++) {
          const a=i*Math.PI/6+noise(i,5)*.4,r=10+34*open*(.6+.4*noise(i,6));
          g.moveTo(x+Math.cos(a)*(r-9),y+Math.sin(a)*(r-9));g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);
        }
        g.stroke();
      }
    }
    g.restore();
  }
  // Where the dragon is: `head` as the rules have it, `nose` as it is shown, a little short of
  // that once it is past its reach.
  function flight(t,e,view) {
    const since=Math.max(0,t-e.start),age=pack.wind+since,c=Math.cos(e.angle),s=Math.sin(e.angle),{reach}=arcane[26];
    // Up and down the screen there is less room, so there it stops at its reach.
    const head=pack.head(0,age),upright=Math.abs(s)>.8;
    let nose=head<reach?head:reach+(upright?0:(head-reach)*.3);
    // Aimed up the screen the HUD is in the way: it is drawn smaller and stops short of the
    // panel, straight up also flying lower. The bolts run on to where the blows are.
    const up=s<-.8,fit=up?.75:s<-.1?1+.2*s:1,lift=up?PALM:HIGH;
    if(view&&s<-.1) {
      const above=e.y-view.camera.y-HUD/(view.scale||1.5)-lift-fit*(up?20:110*Math.abs(c));
      // Never so short that the body bunches up behind the head.
      nose=Math.min(nose,Math.max(up?125:235,above/-s));
    }
    return {since,age,c,s,head,nose,up,fit,lift,x:e.x+c*nose,y:e.y+s*nose,fade:clamp((lasts+LINGER-since)/.45)*clamp(head/40)};
  }
  function dragon(view,g,t,e) {
    const still=calm(),f=flight(t,e,view),{c,s}=f,upright=Math.abs(s)>.8;
    const name=!upright?'side':s>0?'down':'up',clock=still?null:f.since;
    // It is born small and swells as it comes.
    const scale=SCALE*f.fit*(still?1:.45+.55*(1-(1-clamp(f.since/.32))**2));
    // From its nose back to the palm, and how far the palm is below it.
    const long=f.nose-(f.up?0:AHEAD),drop=upright?0:HIGH-PALM;
    g.save();g.translate(f.x,f.y-f.lift);
    g.globalAlpha*=f.fade*(still ? .8 : 1);
    if(!still)pen(g).glow(-c*40,-s*40,110*scale/SCALE,'#ffc23a50');
    g.save();
    if(upright)g.rotate(e.angle-Math.sign(s)*Math.PI/2);
    else {g.rotate(e.angle);g.scale(1,c<0?-1:1)}
    beast(g,name,long,scale,drop,still?SETTLED:THREAD-(THREAD-SETTLED)*ease(clamp((f.since-.45)/.6)),clock);
    if(!still&&long>20)roar(g,name,scale,clock);
    g.restore();
    // Lightning crawls along its body, between here and the palm.
    if(!still) {
      const span=Math.min(long,230),tick=Math.floor(t*20);
      for(let i=0;i<3&&span>60;i++) {
        const a=span*(.2+.25*i),b=Math.min(span,a+40+35*noise(tick,i)),side=(noise(tick,i+7)-.5)*50;
        bolt(g,-c*a-s*side,-s*a+c*side,-c*b+s*side*.4,-s*b-c*side*.4,tick+i*11,11);
      }
    }
    // The tail end of the art is still in the palm, or has only just left it.
    const inside=clamp((VIEWS[name].nose-long/scale+40)/100);
    if(long>-8&&inside>0)burst(g,-c*long,-s*long+drop,inside,f.since,clock);
    g.restore();
  }
  // The other four heads, and the first where the dragon stops short: a bolt from the dragon to the ground and a burst where it lands.
  function strikes(t,e,view) {
    const f=flight(t,e,view),{reach}=arcane[26];
    return pack.lanes.map((lane,n)=>{
      const head=pack.head(n,f.age),side=lane*.7;
      return {n,head,x:e.x+f.c*head-f.s*side,y:e.y+f.s*head+f.c*side,fade:clamp((reach+40-head)/40)};
    }).filter(o=>o.head>0&&o.fade>0&&(o.n>0||f.up&&o.head>f.nose+24));
  }
  function strike(g,t,o) {
    const still=calm(),{glow,box}=pen(g),tick=Math.floor(t*20)+o.n*13;
    g.save();g.globalAlpha*=o.fade;
    glow(o.x,o.y,26,'#ffd04a90');
    if(!still)bolt(g,o.x+(noise(o.n,1)-.5)*44,o.y-HIGH-34,o.x,o.y,tick,16);
    for(let i=0;i<7;i++) {
      const a=i*Math.PI*2/7+o.n,r=9+9*(still ? .5 : noise(tick,i));
      for(let k=3;k<r;k+=2)box(o.x+Math.cos(a)*k,o.y+Math.sin(a)*k*.45,2,2,k<r*.6?'#fffbe0':'#ffc22a');
    }
    g.restore();
  }
  // Scorched ground under its path, then dust, broken stone and jade flung up as it passes.
  function ground(view,g,t,e) {
    const age=Math.max(0,t-e.start),{glow,oval,box}=pen(g);
    if(e.type==='cast') {
      const open=calm()?1:clamp(age/pack.wind*1.4);
      g.globalAlpha*=clamp((e.duration-age)*8);
      glow(e.x,e.y,70*open,'#ffc23a80');
      g.translate(e.x,e.y);g.scale(.55+.45*open,.55+.45*open);
      art.stamp(g,'palmfx',736,128,176,116,87,57,0,0);
      return;
    }
    const fade=clamp((e.duration-age)/.4),{reach}=arcane[26],run=pack.wind+age;
    g.globalAlpha*=fade;
    const far=Math.min(reach,pack.head(0,run));
    if(far>16)for(const [lane,wide] of [[0,1.5],[-52,.6],[52,.6]]) {
      g.save();g.translate(e.x,e.y);g.rotate(e.angle);g.translate(0,lane);
      g.scale(far/150,wide);g.globalAlpha*=.7;
      art.stamp(g,'palmfx',920,128,200,48,0,22,0,0);
      g.restore();
    }
    if(calm())return;
    const c=Math.cos(e.angle),s=Math.sin(e.angle);
    for(let k=0,along=24;along<reach;k++,along+=22) {
      // Seconds since the dragon went by here.
      const gone=(pack.head(0,run)-along)/pack.pace;
      if(gone<0||gone>.5)continue;
      const lane=(k%2?1:-1)*(16+40*noise(k,2)),x=e.x+c*along-s*lane,y=e.y+s*along+c*lane,r=5+gone*22;
      g.save();g.globalAlpha*=.6*(1-gone/.5);
      oval(x-r*.5,y-gone*10,r,r*.5,'#b99a72');oval(x+r*.6,y-gone*16,r*.6,r*.4,'#d9c29a');
      g.restore();
      const up=Math.sin(gone/.5*Math.PI)*(18+26*noise(k,3)),out=(k%2?1:-1)*gone*40;
      const size=3+Math.round(3*noise(k,4)),[dark,light]=k%3?['#4a3c36','#8a7466']:['#1d6b3a','#7fe08a'];
      const px=x-s*out,py=y+c*out-up;
      box(px,py,size+1,size,dark);box(px+1,py,size-1,2,light);
    }
  }
  VK.spellArt??={};
  VK.spellArt[26]={
    duration:e=>e.type==='cast'?pack.wind+.1:e.type==='loose'?lasts+LINGER:0,
    ground,
    pieces(view,g,t,e) {
      if(e.type!=='loose')return [];
      const f=flight(t,e,view),out=strikes(t,e,view).map(o=>({y:o.y,draw:()=>strike(g,t,o)}));
      // While its head is still close it passes behind him; then it towers over the crowd.
      if(f.fade>0)out.unshift({y:f.nose<150?e.y-1:Math.max(f.y,e.y)+70,draw:()=>dragon(view,g,t,e)});
      return out;
    }
  };

  // Icons: his face under the moon, and the dragon's head.
  function card(sky,light,paint) {
    const g=VK.surface(64,64);
    g.fillStyle=sky;g.fillRect(0,0,64,64);
    paint(g,pen(g),light);
    return g.canvas;
  }
  (VK.spellIcons??={}).beggarMoon=()=>card('#101c3a','#dbe6ffb0',(g,{glow,oval},light)=>{
    glow(44,20,30,light);
    oval(44,20,15,15,'#d8d2ae');oval(43,19,14,14,'#fbf7dc');oval(48,23,3,3,'#e4dfbd');
    if(art.has('face4'))art.paint(g,'face4',24,62,42,42,false,false);
  });
  VK.spellIcons.beggarPack=()=>card('#3a2408','#ffc23ac0',(g,{glow},light)=>{
    glow(32,34,36,light);
    // The head of the giant dragon.
    if(art.has('longdragon'))g.drawImage(art.image('longdragon'),296,10,176,176,2,2,60,60);
  });
  Object.assign(VK.arcaneIcons??={},{25:'beggarMoon',26:'beggarPack'});
})();
