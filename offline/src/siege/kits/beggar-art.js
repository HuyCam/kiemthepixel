// The pictures of the two new battle skills of Cái Bang. Dev mode only. All from the art the
// discipline has already: its dragons, its palm sheet and the hero himself.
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

  // Long Chiến Ư Dã. The pack gathers as a ring at his feet, then runs from the spot the rules
  // let it go at; every dragon's nose is where the rules have it.
  const PAST=60;
  const lasts=pack.every*(pack.lanes.length-1)+(arcane[26].reach+PAST)/pack.pace;
  // Nose first: [left, top, width, height, pivot x, pivot y] of the 8 frames of a row.
  const rows={fly:[0,224,112,212,52],dive:[240,144,240,71,229],leave:[480,144,240,71,8]};
  // One dragon with its nose at (0, 0), `long` of its body behind it: the rest is loose Qi.
  function body(g,kind,frame,long) {
    const [top,w,h,u,v]=rows[kind],col=frame*w,alpha=g.globalAlpha,wide=kind==='fly';
    const size=wide?w:h,nose=wide?u:kind==='dive'?v:h-v;
    // `a` and `b` run from the tail end (0) to the nose end, whichever way the art lies.
    const part=(a,b)=>{
      a=Math.max(0,a);b=Math.min(size,b);if(b<=a)return;
      if(kind==='leave')[a,b]=[size-b,size-a];
      if(wide)art.stamp(g,'dragon',col+a,top,b-a,h,u-a,v,0,0);
      else art.stamp(g,'dragon',col,top+a,w,b-a,u,v-a,0,0);
    };
    const cut=Math.max(0,Math.round(nose-long/.75));
    part(cut,size);
    for(let i=0;i<4;i++){g.globalAlpha=alpha*(1-(i+1)/5);part(cut-8*(i+1),cut-8*i)}
    g.globalAlpha=alpha;
  }
  // Every dragon that is out: how far it ran and where its nose is on the ground.
  function running(t,e) {
    const age=pack.wind+Math.max(0,t-e.start),c=Math.cos(e.angle),s=Math.sin(e.angle),{reach}=arcane[26];
    return pack.lanes.map((lane,n)=>{
      const head=pack.head(n,age);
      return {n,lane,head,x:e.x+c*head-s*lane,y:e.y+s*head+c*lane,fade:clamp((reach+PAST-head)/PAST)};
    }).filter(d=>d.head>0&&d.fade>0);
  }
  function dragon(g,t,e,d) {
    const still=calm(),c=Math.cos(e.angle),s=Math.sin(e.angle),upright=Math.abs(s)>.8;
    // The middle one leads and is the largest.
    const size=d.lane?2/3:1,beat=(still?0:Math.floor(t*14))+d.n*3;
    // Seen from behind, half the frames carry great bolts that would bury the pack: they are left out.
    const frame=upright&&s<0?[0,3,4,7][beat%4]:beat%8;
    g.save();g.translate(d.x,d.y-16);
    g.globalAlpha*=d.fade*clamp(d.head/30+.3)*(still ? .8 : 1);
    if(upright) {
      const way=Math.sign(s);
      g.rotate(e.angle-way*Math.PI/2);
      if(!still)pen(g).glow(0,-way*30,38*size,'#ffc23a60');
      g.scale(size,size);body(g,way>0?'dive':'leave',frame,(d.head+24)/size);
    } else {
      g.rotate(e.angle);g.scale(1,c<0?-1:1);
      if(!still)pen(g).glow(-32,0,40*size,'#ffc23a60');
      g.scale(size,size);body(g,'fly',frame,(d.head+24)/size);
    }
    g.restore();
  }
  // Torn ground under three of them and dust where each has passed.
  function ground(view,g,t,e) {
    const age=Math.max(0,t-e.start),{glow,oval}=pen(g);
    if(e.type==='cast') {
      const open=calm()?1:clamp(age/pack.wind*1.4);
      g.globalAlpha*=clamp((e.duration-age)*8);
      glow(e.x,e.y,54*open,'#ffc23a80');
      g.translate(e.x,e.y);g.scale(.55+.45*open,.55+.45*open);
      art.stamp(g,'palmfx',736,128,176,116,87,57,0,0);
      return;
    }
    const fade=clamp((e.duration-age)/.4),{reach}=arcane[26],run=pack.wind+age;
    g.globalAlpha*=fade;
    for(const [n,lane] of pack.lanes.entries()) {
      const far=Math.min(reach,pack.head(n,run));
      if(far<=16||(n&&Math.abs(lane)<50))continue;
      g.save();g.translate(e.x,e.y);g.rotate(e.angle);g.translate(0,lane);
      g.scale(far/150,lane ? .55 : .9);g.globalAlpha*=.7;
      art.stamp(g,'palmfx',920,128,200,48,0,22,0,0);
      g.restore();
    }
    if(calm())return;
    const c=Math.cos(e.angle),s=Math.sin(e.angle);
    for(const [n,lane] of pack.lanes.entries())for(let along=30+n*7;along<reach;along+=56) {
      // Seconds since this dragon went by here.
      const gone=(pack.head(n,run)-along)/pack.pace;
      if(gone<0||gone>.4)continue;
      g.save();g.globalAlpha*=.6*(1-gone/.4);
      const x=e.x+c*along-s*lane,y=e.y+s*along+c*lane,r=4+gone*20;
      oval(x-r*.5,y-gone*10,r,r*.5,'#b99a72');oval(x+r*.6,y-gone*16,r*.6,r*.4,'#d9c29a');
      g.restore();
    }
  }
  VK.spellArt??={};
  VK.spellArt[26]={
    duration:e=>e.type==='cast'?pack.wind+.1:e.type==='loose'?lasts+.35:0,
    ground,
    pieces(view,g,t,e) {
      if(e.type!=='loose')return [];
      // One that flies up the screen has its body below its nose.
      const under=Math.sin(e.angle)<-.8?40:0;
      // As they burst out they pass behind him, so that he is never hidden.
      return running(t,e).map(d=>({y:d.head<90?Math.min(d.y,e.y-1):d.y+under,draw:()=>dragon(g,t,e,d)}));
    }
  };

  // Icons: his face under the moon, and three of the dragons' heads.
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
    if(!art.has('dragon'))return;
    // The head end of one diving frame, three times.
    const head=(x,y,w)=>g.drawImage(art.image('dragon'),598,358,100,116,x,y,w,w*1.16);
    head(-2,2,36);head(30,2,36);head(10,14,44);
  });
  Object.assign(VK.arcaneIcons??={},{25:'beggarMoon',26:'beggarPack'});
})();
