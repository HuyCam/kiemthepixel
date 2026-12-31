// Cửu Vĩ Yêu Hồ, seen: the fox of the cast sheet dyed white with rose markings, nine code-drawn
// tails, her fox fires and the soldiers she has charmed. It adds to the hooks of the stage, siege and
// defense pictures from outside. Dev mode only.
(() => {
  const {art,surface,pen,monsters}=VK;
  const tau=2*Math.PI,round=Math.round;
  const clamp=n=>Math.max(0,Math.min(1,n));
  const ink='#1b1627',pink='#ff6fb5',pale='#ffd9ee';
  const second=()=>performance.now()/1000;
  const HIGH=58;

  // ---- The body: hard pixels of .75 units, white fur, rose markings, gold eyes kept ----
  art.skin('nine-tails','fox',(tile,{img,rect:[x,y,x2,y2],anchor,height})=>{
    const h=round(height/.75),k=h/(y2-y),w=round((x2-x)*k);
    const s=surface(w,h);
    s.imageSmoothingEnabled=true;s.imageSmoothingQuality='high';
    s.drawImage(img,x,y,x2-x,y2-y,0,0,w,h);
    const d=s.getImageData(0,0,w,h).data,out=surface(w+2,h+2),image=out.createImageData(w+2,h+2),o=image.data;
    const solid=(i,j)=>i>=0&&j>=0&&i<w&&j<h&&d[(j*w+i)*4+3]>150;
    const snow=['#3a2440','#6e4f7c','#a88bb8','#d8c6e4','#f4ecfb','#ffffff'];
    const rose=['#4a0c30','#861650','#c42a74','#f0549c','#ff8cc0'];
    for(let j=-1;j<=h;j++)for(let i=-1;i<=w;i++) {
      let c=null;
      if(solid(i,j)) {
        const n=(j*w+i)*4,[r,g,b]=[d[n],d[n+1],d[n+2]],light=(r*3+g*4+b)/8;
        // Red fur turns white, the cream markings turn rose, the dark stays dark.
        if(light>165&&g>r*.72)c=rose[Math.min(4,Math.floor((light-120)/30))];
        else c=snow[Math.min(5,Math.floor(light/24))];
      } else if(solid(i-1,j)||solid(i+1,j)||solid(i,j-1)||solid(i,j+1))c='#2a0c24';
      if(!c)continue;
      const at=((j+1)*(w+2)+i+1)*4;
      o[at]=parseInt(c.slice(1,3),16);o[at+1]=parseInt(c.slice(3,5),16);o[at+2]=parseInt(c.slice(5,7),16);o[at+3]=255;
    }
    out.putImageData(image,0,0);
    return {image:out.canvas,x:round((anchor-x)*k)+1,y:h+1,scale:.75};
  });
  art.pose['nine-tails']=[HIGH];

  // ---- Nine tails, painted once in eight steps of their sway. They fan out behind her ----
  let fans;
  const FW=150,FH=108,ROOT=[118,86];
  function tails() {
    if(fans)return fans;
    fans=Array.from({length:8},(_,f)=>{
      const s=surface(FW,FH),{box}=pen(s);
      const disc=(x,y,r,c)=>{for(let j=-r;j<=r;j++){const half=round(Math.sqrt(r*r+r*.8-j*j));box(x-half,y+j,2*half+1,1,c)}};
      // The outer ones first, so the middle one lies on top.
      for(const k of [0,8,1,7,2,6,3,5,4]) {
        const a=Math.PI*(.9+k*.082),sway=Math.sin(f/8*tau+k*.9)*.16,long=62+(k%3)*7+(k===4?6:0);
        const points=Array.from({length:14},(_,i)=>{
          const q=(i+1)/14,bend=a+sway*q+Math.sin(q*2.6)*.22;
          return [round(ROOT[0]+Math.cos(bend)*long*q),round(ROOT[1]+Math.sin(bend)*long*q*.92),
            Math.max(1,round(q<.68?2+q*7.5:(1-q)*22)),q];
        });
        for(const [x,y,r] of points)disc(x,y,r+1,'#2a0c24');
        for(const [x,y,r,q] of points)disc(x,y,r,q>.72?'#f0549c':k%2?'#d8c6e4':'#f4ecfb');
        for(const [x,y,r,q] of points)if(r>2&&q<=.72)disc(x-1,y-1,r-3,'#ffffff');
        for(const [x,y,r,q] of points)if(q>.82)disc(x,y,Math.max(0,r-2),'#ffc4e0');
      }
      return s.canvas;
    });
    return fans;
  }

  function ring(g,x,y,rx,ry,c,w,from=0,to=tau) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(x,y,rx,ry,0,from,to);g.stroke();
  }
  function disc(g,x,y,r,c) {g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,r,0,0,tau);g.fill()}
  // A fox fire: a teardrop of hard pixels, its tail flickering upward.
  function flame(g,x,y,t,seed,size=1) {
    const {box,glow}=pen(g),f=Math.floor(t*10+seed)%3;
    glow(x,y,15*size,'#ff7ad090');
    g.save();g.translate(round(x),round(y));g.scale(size,size);
    box(-5,-4,11,9,'#4a1668');box(-4,-5,9,11,'#4a1668');
    box(-4,-3,9,7,'#c23ae0');box(-3,-4,7,9,'#c23ae0');
    box(-2,-2,5,5,pink);box(-1,-1,3,3,'#fff0fa');
    box(-3+f,-9,4,5,'#c23ae0');box(-2+f,-12-f,2,4,pink);box(2-f,-8,2,3,pink);
    g.restore();
  }
  function heart(g,x,y,c) {
    const {box}=pen(g);
    box(x-4,y-3,3,2,ink);box(x+1,y-3,3,2,ink);box(x-5,y-2,11,4,ink);box(x-3,y+2,7,2,ink);box(x-1,y+4,3,2,ink);
    box(x-3,y-2,2,3,c);box(x+2,y-2,2,3,c);box(x-4,y-1,9,2,c);box(x-2,y+1,5,2,c);box(x,y+3,1,2,c);
  }

  // Her feet at (x, y). A double is drawn exactly as she is.
  function figure(view,g,t,x,y,u) {
    const face=u.face<0?-1:1,move=u.move;
    let dx=0,dy=u.moving?-round(Math.abs(Math.sin((t+u.id*.61)*8))*3):0;
    if(u.charge>0)dx=-4*face;
    else if(u.sieging&&u.cd>1.15)dx=5*face;
    if(move)dy=-2-round(Math.sin(t*9));
    pen(g).glow(x,y-22,52,move?'#ff6fc868':'#d070ff30');
    ring(g,x,y,30,9,'#ff6fb570',2);
    const faded=g.globalAlpha;
    if(u.hit>.08)g.globalAlpha=.64;
    g.save();
    g.imageSmoothingEnabled=false;
    g.translate(round(x+dx),round(y+dy));g.scale(face,1);
    // The tails root at her rump, behind the body.
    g.drawImage(tails()[Math.floor((t+u.id*.37)*(move?14:6))%8],-12-ROOT[0],-26-ROOT[1]);
    g.restore();
    art.paint(g,'nine-tails',x+dx,y+dy,HIGH,0,face<0);
    g.globalAlpha=faded;
    // A crimson flower mark over her head, the sign of the fox demon.
    const {box}=pen(g),hx=round(x+dx+face*20),hy=round(y+dy-HIGH-5-Math.sin(t*3));
    box(hx-1,hy-4,3,9,ink);box(hx-4,hy-1,9,3,ink);box(hx,hy-3,1,7,pink);box(hx-3,hy,7,1,pink);box(hx,hy,1,1,pale);
  }

  // Under everyone: the reach of the charm as she gathers it.
  function floor(view,g,t,enemies) {
    for(const m of enemies) {
      if(m.kind!=='nine-tails'||m.move?.kind!=='charm'||!(m.hp>0))continue;
      const {x,y}=view.pos.get('m'+m.id)||m,r=monsters[m.kind].charm.radius,full=clamp(1-m.move.left/m.move.time);
      disc(g,x,y,r,'#ff4fa81f');disc(g,x,y,r*full,'#ff4fa838');
      ring(g,x,y,r,r,'#3a0826d0',5);ring(g,x,y,r,r,pink,2.5);
      for(let i=0;i<10;i++){const a=i*tau/10+t*1.4;heart(g,round(x+Math.cos(a)*r*.82),round(y+Math.sin(a)*r*.82),pink)}
    }
  }

  // ---- What happens once ----
  function puff(g,x,y,f,colour) {
    g.save();g.globalAlpha=1-f;
    for(let i=0;i<9;i++){const a=i*tau/9;disc(g,x+Math.cos(a)*(8+f*30),y-20+Math.sin(a)*(6+f*20)-f*10,9-f*5,colour)}
    g.restore();
  }
  const effects={
    foxcharmed:{duration:.9,draw(g,e,f){g.save();g.globalAlpha=1-f*f;for(let i=0;i<5;i++)heart(g,round(e.x+Math.cos(i*1.3)*f*22),round(e.y-30-f*26+Math.sin(i*2)*9),i%2?pink:pale);g.restore()}},
    foxdouble:{duration:.6,draw:(g,e,f)=>puff(g,e.x,e.y,f,'#e8c8f8')},
    foxpoof:{duration:.6,draw:(g,e,f)=>puff(g,e.x,e.y,f,'#c9a8dc')},
    foxburn:{duration:.35,draw(g,e,f){g.save();g.globalAlpha=1-f;pen(g).glow(e.x,e.y-14,34*(.5+f),'#ff6fd0d0');for(let i=0;i<6;i++){const a=i*tau/6;flame(g,e.x+Math.cos(a)*f*24,e.y-14+Math.sin(a)*f*16,f*3,i,.6)}g.restore()}},
    foxfreed:{duration:.5,draw(g,e,f){g.save();g.globalAlpha=1-f;ring(g,e.x,e.y-16,8+f*20,10+f*22,'#8ff0dd',2);g.restore()}},
    foxflames:{duration:.4,draw(g,e,f){g.save();g.globalAlpha=1-f;ring(g,e.x,e.y-20,20+f*30,14+f*20,pink,3);g.restore()}},
    // She sinks in a shower of fox fire.
    foxfall:{duration:2,draw(g,e,f) {
      g.save();g.globalAlpha=clamp(1.4-f*1.6);art.paint(g,'nine-tails',e.x,e.y+f*10,HIGH,0,true);g.restore();
      g.save();g.globalAlpha=1-f;
      for(let i=0;i<9;i++){const a=i*tau/9+f;flame(g,e.x+Math.cos(a)*(12+f*60),e.y-28+Math.sin(a)*(10+f*30)-f*40,f*5,i,.9)}
      g.restore();
    }}
  };

  // Above everything: the fires that hunt, and the name of the move over her head.
  function over(view,g,t,lang,onscreen) {
    const game=view.siege.game;
    for(const m of game.enemies) {
      if(m.kind!=='nine-tails'||!(m.hp>0))continue;
      const at=view.pos.get('m'+m.id)||m;
      for(const [i,f] of (m.foxfires||[]).entries())if(onscreen(f.x,f.y,60))flame(g,f.x,f.y-18,t,i,f.left<1?.5+f.left*.5:1);
      if(!m.move||!onscreen(at.x,at.y,150))continue;
      if(m.move.kind==='flames') {
        const q=clamp(1-m.move.left/m.move.time);
        for(let i=0;i<5;i++){const a=i*tau/5+t*4;flame(g,at.x+Math.cos(a)*(46-24*q),at.y-28+Math.sin(a)*(30-14*q),t,i,.5+q*.5)}
      } else if(m.move.kind==='doubles')for(let i=0;i<3;i++)ring(g,at.x,at.y-26,26+((t*40+i*14)%42),20+((t*30+i*10)%30),'#e8c8f8a0',1.5);
      view.label(at.x,at.y-HIGH-34,m.move.name[lang],'#ffb8e0',13);
    }
    // Those she has charmed wear a heart, and their health in pink.
    const {box}=pen(g);
    for(const {a,left,look} of view.siege.thralls||[]) {
      if(!onscreen(a.x,a.y,80))continue;
      const x=round(a.x),y=round(a.y);
      if(!look)heart(g,x,round(y-52-Math.sin(t*6+a.id)*2),left<1.5&&t*8%1<.4?pale:pink);
      box(x-11,y-43,22,4,ink);box(x-10,y-42,Math.ceil(20*a.hp/a.max),2,look?.ring??pink);
    }
  }

  // The charmed are drawn by the painters of the defense, then washed pink.
  const defence=VK.defenseArt;
  if(defence) {
    const {things}=defence,SIDE=120;
    let wash;
    defence.things=(view,g,t,lang,onscreen,layers,hero)=>{
      const thralls=view.siege.thralls;
      if(!thralls?.length)return things(view,g,t,lang,onscreen,layers,hero);
      const d=view.siege.defense,own=d.allies,taken=new Map(thralls.map(o=>[o.a,o.look])),first=layers.length;
      d.allies=own.concat(...taken.keys());
      try{things(view,g,t,lang,onscreen,layers,hero)}finally{d.allies=own}
      for(let i=first;i<layers.length;i++) {
        const piece=layers[i];
        if(!taken.has(piece.u))continue;
        layers[i]={y:piece.y,draw() {
          wash??=surface(SIDE*2,SIDE*2);
          const state=piece.state,real=state.g,x=piece.x,y=piece.z;
          wash.setTransform(1,0,0,1,0,0);wash.globalCompositeOperation='source-over';wash.clearRect(0,0,SIDE*2,SIDE*2);
          wash.imageSmoothingEnabled=false;
          wash.setTransform(2,0,0,2,SIDE-x*2,SIDE*1.5-y*2);
          state.g=wash;
          try{piece.draw()}finally{state.g=real}
          wash.setTransform(1,0,0,1,0,0);wash.globalCompositeOperation='source-atop';
          wash.fillStyle=taken.get(piece.u)?.tint??'#ff3da68c';wash.fillRect(0,0,SIDE*2,SIDE*2);
          real.drawImage(wash.canvas,x-SIDE/2,y-SIDE*.75,SIDE,SIDE);
          ring(real,x,y,13,5,taken.get(piece.u)?.ring??pink,1.5);
        }};
      }
    };
  }

  const stage=VK.stageArt,{has,floor:below,figure:others,event,ground,draw}=stage;
  stage.has=kind=>kind==='nine-tails'||has(kind);
  stage.figure=(view,g,t,x,y,u)=>u.kind==='nine-tails'?figure(view,g,t,x,y,u):others(view,g,t,x,y,u);
  stage.floor=(view,g,t,enemies)=>{below(view,g,t,enemies);floor(view,g,t,enemies)};
  stage.event=(view,e)=>{
    const look=e.type==='bossfall'&&e.kind==='nine-tails'?'foxfall':e.type;
    if(look==='foxmove')return true;
    if(!Object.hasOwn(effects,look))return event(view,e);
    view.effects.push({stage:true,look,id:e.id,x:e.x,y:e.y,start:second(),duration:effects[look].duration});
    return true;
  };
  stage.ground=(view,g,t,e)=>{if(!Object.hasOwn(effects,e.look))ground(view,g,t,e)};
  stage.draw=(view,g,t,e)=>{
    if(!Object.hasOwn(effects,e.look))return draw(view,g,t,e);
    effects[e.look].draw(g,e,clamp((t-e.start)/e.duration));
  };
  const screen=VK.siegeArt,{over:beneath}=screen;
  screen.over=(view,g,t,lang,onscreen)=>{beneath(view,g,t,lang,onscreen);over(view,g,t,lang,onscreen)};
})();
