// Hắc Long Vương, seen: the dragon of the dragon sheet dyed black with a blood-red mane, long coils
// code-drawn that trail the way he came, and his fire, lightning, roar and flight. It adds to the
// hooks of the stage and siege pictures from outside. Dev mode only.
(() => {
  const {art,surface,pen,monsters}=VK;
  const tau=2*Math.PI,round=Math.round;
  const clamp=n=>Math.max(0,Math.min(1,n));
  const ink='#0c0712';
  const second=()=>performance.now()/1000;
  const HIGH=128,LIFT=80;

  // ---- The sheet, dyed once: black scales, a crimson mane and belly ----
  const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
  const scales=['#08050d','#120c1c','#1f1530','#2f2148','#443064','#5e4688'].map(rgb);
  const mane=['#2c0208','#5c0712','#96101c','#d02028','#ff4a36','#ffa050'].map(rgb);
  const belly=['#1c0a12','#3a101c','#5e1a28','#86303a','#ac5458','#d89088'].map(rgb);
  const dyed=new Map();
  // `rows`: a part of the sheet that holds eight frames.
  function sheet(key,y,w,h) {
    let out=dyed.get(key);
    if(out)return out;
    const s=surface(w*8,h);
    s.drawImage(art.image('dragon'),0,y,w*8,h,0,0,w*8,h);
    const picture=s.getImageData(0,0,w*8,h),d=picture.data;
    for(let n=0;n<d.length;n+=4) {
      if(!d[n+3])continue;
      const [r,g,b]=[d[n],d[n+1],d[n+2]],light=(r*3+g*4+b)/8;
      // Teeth and claws stay pale, the dark outline stays.
      if(light<34||light>232&&b>210)continue;
      const c=r>g*.92&&r>b*1.3?mane[Math.min(5,Math.floor(light/42))]
        :light>170?belly[Math.min(5,Math.floor((light-90)/28))]:scales[Math.min(5,Math.floor((light-30)/24))];
      d[n]=c[0];d[n+1]=c[1];d[n+2]=c[2];
    }
    s.putImageData(picture,0,0);
    dyed.set(key,out=s.canvas);
    return out;
  }
  const coiled=()=>sheet('rise',112,80,128),flying=()=>sheet('fly',0,224,112);
  // For anything that paints him by name.
  art.skin('black-dragon','dragon',()=>({image:(()=>{const s=surface(80,128);s.drawImage(coiled(),0,0,80,128,0,0,80,128);return s.canvas})(),x:40,y:121,scale:1}));
  art.pose['black-dragon']=[HIGH];

  function ring(g,x,y,rx,ry,c,w,from=0,to=tau) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(x,y,rx,ry,0,from,to);g.stroke();
  }
  function disc(g,x,y,r,c) {g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,r,0,0,tau);g.fill()}
  function zigzag(g,x,y,u,v,seed,sway,c,w) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);
    for(let i=1;i<8;i++)g.lineTo(x+(u-x)*i/8+((seed+i*i*37)%11-5)*sway,y+(v-y)*i/8);
    g.lineTo(u,v);g.stroke();
  }

  // ---- The coils ----
  // A round length of his body, in the same hard pixels as the head.
  const rounds=new Map();
  function length(r) {
    let out=rounds.get(r);
    if(out)return out;
    const side=2*r+3,make=paint=>{
      const s=surface(side,side),{box}=pen(s);
      for(let j=-r-1;j<=r+1;j++)for(let i=-r-1;i<=r+1;i++) {
        const c=paint(i,j,Math.hypot(i,j));
        if(c)box(r+1+i,r+1+j,1,1,c);
      }
      return s.canvas;
    };
    out={edge:make((i,j,d)=>d<=r+1.3&&ink),
      body:make((i,j,d)=>d<=r+.3&&(j>r*.45?(i+r)%4?'#86303a':'#3a101c':j<-r*.45?'#443064':(i*2+j*3+64)%7?'#1f1530':'#2f2148'))};
    rounds.set(r,out);
    return out;
  }
  // Where he has been, nearest first. Kept by the picture; a leap or a new dragon starts it straight.
  const trails=new WeakMap();
  function trail(m,x,y) {
    let list=trails.get(m);
    if(!list||Math.hypot(x-list[0].x,y-list[0].y)>90) {
      const back=m.face<0?1:-1;
      trails.set(m,list=Array.from({length:40},(_,i)=>({x:x+back*i*7,y})));
    } else if(Math.hypot(x-list[0].x,y-list[0].y)>=7){list.unshift({x,y});list.length=40}
    return list;
  }
  const segments=Array.from({length:30},()=>({x:0,y:0,r:0}));
  function coils(g,t,x,y,u,lift) {
    const list=trail(u,x,y),back=u.face<0?1:-1,{box}=pen(g);
    let k=0,done=0,px=x,py=y;
    for(let i=0;i<segments.length;i++) {
      // Each length lies 8 units further back along the way.
      const s=10+i*8;
      while(k<list.length-1&&done+Math.hypot(list[k].x-px,list[k].y-py)<s) {
        done+=Math.hypot(list[k].x-px,list[k].y-py);px=list[k].x;py=list[k].y;k++;
      }
      const long=Math.hypot(list[k].x-px,list[k].y-py)||1,q=Math.min(1,(s-done)/long);
      const bx=px+(list[k].x-px)*q,by=py+(list[k].y-py)*q,f=i/(segments.length-1);
      // The body weaves from side to side and rises in two humps.
      const sway=Math.sin(s*.055-t*3)*11*Math.min(1,i/5),hump=Math.max(0,Math.sin(s*.058-t*1.6))*24*(1-f*.5);
      const o=segments[i];
      o.x=round(bx+back*6);o.y=round(by+sway-13*(1-f)-4-hump-lift);o.r=Math.max(3,round(17*(1-f*.8)));
    }
    const faded=g.globalAlpha;
    for(let i=segments.length-1;i>=0;i--) {
      const {x:sx,y:sy,r}=segments[i];
      if(!lift){g.globalAlpha=faded*.35;box(sx-r,round(y+Math.sin((10+i*8)*.055-t*3)*11+2),2*r,3,ink);g.globalAlpha=faded}
      g.drawImage(length(r).edge,sx-r-1,sy-r-1);
    }
    for(let i=segments.length-1;i>=0;i--) {
      const {x:sx,y:sy,r}=segments[i];
      // The fins of his spine.
      if(i%2===0){box(sx-3,sy-r-4,6,6,ink);box(sx-2,sy-r-3,4,5,'#96101c');box(sx-1+back*2,sy-r-6,2,4,'#ff4a36')}
      g.drawImage(length(r).body,sx-r-1,sy-r-1);
    }
    // The tuft at his tail.
    const end=segments[segments.length-1];
    for(let i=0;i<5;i++) {
      const wave=round(Math.sin(t*5+i)*3),px2=end.x+back*(2+i*3),py2=end.y-10+i*5+wave;
      box(px2-back*4-4,py2-3,13,6,ink);box(px2-back*4-3,py2-2,11,4,i%2?'#d02028':'#96101c');box(px2+back*3-1,py2-1,4,2,'#ffa050');
    }
  }

  // How high he is, from the move that is his flight.
  function height(move) {
    if(move?.kind!=='flight')return 0;
    const {rise,fly,land}=monsters['black-dragon'].flight,age=move.time-move.left;
    return LIFT*(age<rise?clamp(age/rise):age<rise+fly?1:clamp((move.time-age)/land));
  }
  function figure(view,g,t,x,y,u) {
    const face=u.face<0?-1:1,move=u.move,lift=round(height(move)),up=lift>30;
    let dx=0,dy=lift?round(Math.sin(t*6)*3):round(Math.sin(t*2.2+u.id)*3);
    if(u.charge>0)dx=-5*face;
    else if(u.sieging&&u.cd>1.15)dx=7*face;
    else if(move&&move.kind!=='flight')dx=-4*face;
    if(lift){disc(g,x,y,26-lift*.12,'#0000005c');ring(g,x,y,46,14,'#8a60c060',2)}
    else pen(g).glow(x,y-60,74,'#7a2a9030');
    const faded=g.globalAlpha;
    if(u.hit>.08)g.globalAlpha=.64;
    g.save();g.imageSmoothingEnabled=false;
    coils(g,t,x,y,u,lift);
    g.translate(round(x+dx),round(y+dy-lift));g.scale(face,1);
    const frame=Math.floor((t+u.id*.3)*(move?10:5))%8;
    if(up)g.drawImage(flying(),frame*224,0,224,112,-130,-98,224,112);
    else g.drawImage(coiled(),frame*80,0,80,128,-40,-121,80,128);
    // His eye burns.
    const [ex,ey]=up?[64,-55]:[14,-95],{box,glow}=pen(g);
    glow(ex,ey,9,'#ff3020c0');box(ex-1,ey-1,3,2,'#ffe27a');
    g.restore();
    g.globalAlpha=faded;
  }

  // ---- The ground: what is coming, and what burns ----
  const calm=(g,x,y,r,full,fill,edge)=>{
    disc(g,x,y,r,fill+'26');disc(g,x,y,r*full,fill+'50');
    ring(g,x,y,r,r,'#14040ed0',5);ring(g,x,y,r,r,edge,2.5);
  };
  function floor(view,g,t,enemies) {
    for(const m of enemies) {
      if(m.kind!=='black-dragon'||!(m.hp>0))continue;
      const {move,strip}=m,full=move?clamp(1-move.left/move.time):0;
      if(move?.kind==='breath') {
        const {x0,x1,y,half}=move.strip;
        g.fillStyle='#ff5a1e2e';g.fillRect(x0,y-half,x1-x0,half*2);
        g.fillStyle='#ff5a1e4c';g.fillRect(x1-(x1-x0)*full,y-half,(x1-x0)*full,half*2);
        g.strokeStyle='#2a0806';g.lineWidth=5;g.strokeRect(x0,y-half,x1-x0,half*2);
        g.strokeStyle=t*8%1<.5?'#ffb060':'#ff5a1e';g.lineWidth=2.5;g.strokeRect(x0,y-half,x1-x0,half*2);
      }
      if(strip) {
        const {x0,x1,y,half,left}=strip,faded=g.globalAlpha;
        g.globalAlpha=faded*clamp(left*1.5);
        g.fillStyle='#3a0c0880';g.fillRect(x0,y-half,x1-x0,half*2);
        for(let j=0,row=y-half+22;row<=y+half;row+=34,j++)for(let i=0,cx=x0+14+(j%2)*16;cx<x1-6;cx+=34,i++) {
          art.fire(g,cx,row,.25+((t*1.3+i*.37+j*.61)%1)*.65,(i+j)%2===0,true);
        }
        g.globalAlpha=faded;
      }
      if(!move)continue;
      if(move.kind==='bolts') {
        const r=monsters[m.kind].bolts.radius;
        for(const {x,y} of move.spots) {
          calm(g,x,y,r,full,'#8a40e0','#c890ff');
          if(full>.55&&t*12%1<.5)zigzag(g,x+8,y-34,x,y,Math.floor(t*12),1.2,'#f2d4ff',1.5);
        }
      } else if(move.kind==='roar') {
        const {x,y}=view.pos.get('m'+m.id)||m,r=monsters[m.kind].roar.radius;
        calm(g,x,y,r,full,'#e0a030','#ffd070');
      } else if(move.kind==='flight') {
        const {x,y}=move.to,r=monsters[m.kind].flight.radius;
        calm(g,x,y,r,full,'#e03028','#ff6a48');
        for(let i=0;i<8;i++){const a=i*tau/8+t*2;ring(g,x,y,r*.6,r*.6,'#ffb0a0',2,a,a+.3)}
      }
    }
  }

  // ---- What happens once ----
  const effects={
    dragonbolt:{duration:.6,draw(g,e,f,age) {
      const {glow}=pen(g),{x,y,seed}=e,jag=seed+Math.floor(age*18)*5;
      g.save();g.globalAlpha=1-f;
      disc(g,x,y,e.radius*.6,'#14081c80');glow(x,y-6,e.radius*1.3,'#c070ffd0');
      zigzag(g,x+14,y-240,x,y,jag,3.4,'#4a1090',11);zigzag(g,x+14,y-240,x,y,jag,3.4,'#b060ff',6);zigzag(g,x+14,y-240,x,y,jag,3.4,'#ffffff',2);
      ring(g,x,y,e.radius*(.4+f),e.radius*(.4+f),'#e8c8ff',3);
      g.restore();
    }},
    // The stream from his mouth down onto the strip.
    dragonfire:{duration:.7,draw(g,e,f) {
      if(!e.from)return;
      g.save();g.globalAlpha=1-f*f;
      for(let i=0;i<14;i++) {
        const q=i/13,x=e.from.x+(e.x-e.from.x)*q,y=e.from.y+(e.y-e.from.y)*q;
        pen(g).glow(x,y,14+q*40,'#ff7a20b0');
        disc(g,x+Math.sin(i*2.4+f*30)*6,y+Math.cos(i*1.7+f*24)*5,3+q*9,i%2?'#ffd060':'#ff5a1e');
      }
      g.restore();
    }},
    dragonroar:{duration:1,draw(g,e,f) {
      g.save();
      for(let i=0;i<3;i++) {
        const q=clamp(f*1.5-i*.18);
        if(!q||q>=1)continue;
        g.globalAlpha=1-q;ring(g,e.x,e.y-20,e.radius*q,e.radius*q,'#2a1430',8);ring(g,e.x,e.y-20,e.radius*q,e.radius*q,'#ffd070',3);
      }
      g.restore();
    }},
    dragonflight:{duration:.8,draw(g,e,f) {
      g.save();g.globalAlpha=1-f;
      for(let i=0;i<12;i++){const a=i*tau/12;disc(g,e.x+Math.cos(a)*(20+f*60),e.y+Math.sin(a)*(8+f*22),12-f*6,i%2?'#4a3660':'#8a78a0')}
      g.restore();
    }},
    dragonphase:{duration:1.2,draw(g,e,f) {
      g.save();g.globalAlpha=1-f;pen(g).glow(e.x,e.y-60,60+f*70,'#ff3020a0');
      ring(g,e.x,e.y-60,30+f*90,30+f*90,'#ff4a36',4);
      g.restore();
    }},
    // He sinks, and his Qi scatters.
    dragonfall:{duration:2.6,draw(g,e,f,age) {
      g.save();g.imageSmoothingEnabled=false;g.globalAlpha=clamp(1.5-f*1.7);
      g.translate(e.x,e.y+age*8);g.rotate(Math.min(1,age/1.2)**2*-1.2);
      g.drawImage(coiled(),0,0,80,128,-40,-121,80,128);
      g.restore();
      g.save();g.globalAlpha=1-f;
      for(let i=0;i<18;i++) {
        const a=i*2.4,q=(f*1.6+i/18)%1;
        disc(g,e.x+Math.cos(a)*(14+q*60),e.y-20-q*90+Math.sin(a)*12,7-q*5,i%3?'#2f2148':'#d02028');
      }
      g.restore();
    }}
  };

  function over(view,g,t,lang,onscreen) {
    const {box}=pen(g);
    for(const m of view.siege.game.enemies) {
      if(m.kind!=='black-dragon'||!(m.hp>0))continue;
      const at=view.pos.get('m'+m.id)||m;
      // Those he has routed.
      for(const a of m.fleeing||[]) {
        if(!(a.hp>0)||!onscreen(a.x,a.y,60))continue;
        const x=round(a.x),y=round(a.y-52-Math.abs(Math.sin(t*9+a.id))*3);
        box(x-3,y-7,7,15,ink);box(x-1,y-5,3,7,'#ffd070');box(x-1,y+4,3,2,'#ffd070');
      }
      if(!m.move||!onscreen(at.x,at.y,300))continue;
      if(m.move.kind==='breath') {
        const q=clamp(1-m.move.left/m.move.time),x=at.x+(m.face<0?-22:22),y=at.y-88;
        pen(g).glow(x,y,10+q*26,'#ff7a20d0');disc(g,x,y,2+q*6,'#ffe080');
      }
      view.label(at.x,at.y-HIGH-22-height(m.move),m.move.name[lang],'#ff9a80',15);
    }
  }

  const stage=VK.stageArt,{has,floor:below,figure:others,event,ground,draw}=stage;
  stage.has=kind=>kind==='black-dragon'||has(kind);
  stage.figure=(view,g,t,x,y,u)=>u.kind==='black-dragon'?figure(view,g,t,x,y,u):others(view,g,t,x,y,u);
  stage.floor=(view,g,t,enemies)=>{below(view,g,t,enemies);floor(view,g,t,enemies)};
  stage.event=(view,e)=>{
    const look=e.kind==='black-dragon'?{bossfall:'dragonfall',phase:'dragonphase'}[e.type]??e.type:e.type;
    if(look==='dragonmove')return true;
    // What reaches him in the air does nothing, and shows nothing.
    if(e.type==='damage'&&e.amount===0)return true;
    if(!Object.hasOwn(effects,look))return event(view,e);
    const m=e.id!==undefined&&view.siege.game.foe(e.id),from=m&&look==='dragonfire'?{x:m.x+(m.face<0?-22:22),y:m.y-88}:null;
    const at=look==='dragonphase'?m:e,start=second();
    if(!at)return true;
    view.effects.push({stage:true,look,id:e.id,x:at.x,y:at.y,from,radius:e.radius,start,duration:effects[look].duration,
      seed:Math.abs(round(at.x*7+at.y*13+start*60))});
    if(look==='dragonroar'||look==='dragonfall')view.quake={x:at.x,y:at.y,start,duration:.5};
    return true;
  };
  stage.ground=(view,g,t,e)=>{if(!Object.hasOwn(effects,e.look))ground(view,g,t,e)};
  stage.draw=(view,g,t,e)=>{
    if(!Object.hasOwn(effects,e.look))return draw(view,g,t,e);
    const age=Math.max(0,t-e.start);
    effects[e.look].draw(g,e,clamp(age/e.duration),age);
  };
  const screen=VK.siegeArt,{over:beneath}=screen;
  screen.over=(view,g,t,lang,onscreen)=>{beneath(view,g,t,lang,onscreen);over(view,g,t,lang,onscreen)};
})();
