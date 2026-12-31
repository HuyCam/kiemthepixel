// Vô Thiên Ma Đế and his moves, seen. Stand-in: the Đoàn Thị hero's robe and long hair dyed dark
// and drawn large; the crown, the cloak, the four extra arms and their weapons are code-drawn. It adds
// to the hooks of draw-stage.js and draw.js from outside. What lasts is read from the raider; what
// happens once is an effect. Dev mode only.
(() => {
  const {art,surface,pen,monsters}=VK;
  const KIND='demon-emperor';
  const tau=2*Math.PI,round=Math.round;
  const clamp=n=>Math.max(0,Math.min(1,n));
  const ink='#140a14',gold='#f0c35a',pale='#f2e6ff',violet='#c56cff',blood='#e0303f';
  const second=()=>performance.now()/1000;

  const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
  const ramp=list=>{const out=list.map(rgb);return (light,step)=>out[Math.min(out.length-1,Math.floor(light/step))]};
  const royal=ramp(['#100714','#1c0c24','#2b1338','#3f1c50','#57286a','#743a86']);
  const wrath=ramp(['#0a0508','#14080b','#22090e','#380c12','#561016','#7c161c']);
  const crimson=ramp(['#2a050a','#4c0a12','#72101a','#a01822','#cc2a2e','#ee4a3a']);

  // Where his head is in the finished picture, from his feet: the crown sits there.
  let head={x:0,up:74};
  // One cell of the hero's sheet, seen a little from the front: 57 by 70, feet at (27, 64). Columns 0
  // to 7 stand, 8 to 15 run. Twice the pixels at .75 each: half as tall again as any hero.
  function dyed(img,column,robe,rim) {
    const w=114,h=140,s=surface(w,h);
    s.imageSmoothingEnabled=true;s.imageSmoothingQuality='high';
    s.drawImage(img,column*57,70,57,70,0,0,w,h);
    const d=s.getImageData(0,0,w,h).data;
    const W=w+4,H=h+4,out=surface(W,H),image=out.createImageData(W,H),o=image.data;
    const solid=(i,j)=>i>=0&&j>=0&&i<w&&j<h&&d[(j*w+i)*4+3]>110;
    const edged=(i,j)=>solid(i,j)||solid(i-1,j)||solid(i+1,j)||solid(i,j-1)||solid(i,j+1);
    let low=0,high=h,sum=0,n=0;
    for(let j=-2;j<h+2;j++)for(let i=-2;i<w+2;i++) {
      let c=null;
      if(solid(i,j)) {
        const k=(j*w+i)*4,[r,g,b]=[d[k],d[k+1],d[k+2]],light=(r*3+g*4+b)/8;
        low=Math.max(low,j);high=Math.min(high,j);
        if(j<high+14){sum+=i;n++}
        if(r>120&&g>70&&r-b>30&&g>r*.55&&g<r*.84)c=[r*.86,g*.82,b*.94].map(round);
        else if(r>110&&g>=r*.7&&g>b*1.5)c=[Math.min(255,r+20),g,round(b*.7)];
        else if(g>r*1.2&&b>r)c=crimson(light,26);
        else if(light>85)c=robe(light,44);
        else c=[light*.5,light*.4,light*.55].map(round);
      } else if(edged(i,j))c=[14,4,12];
      else if(edged(i-1,j)||edged(i+1,j)||edged(i,j-1)||edged(i,j+1))c=rim;
      if(!c)continue;
      const at=((j+2)*W+i+2)*4;
      o[at]=c[0];o[at+1]=c[1];o[at+2]=c[2];o[at+3]=255;
    }
    out.putImageData(image,0,0);
    if(column===0&&n)head={x:(sum/n-54)*.75,up:(low-high)*.75};
    return {image:out.canvas,x:56,y:low+4,scale:.75};
  }
  const KEYS={1:'demon-emperor',3:'demon-emperor-wrath'};
  for(const [key,robe,rim] of [[KEYS[1],royal,[196,96,240]],[KEYS[3],wrath,[255,70,58]]])
    for(let k=-1;k<8;k++) {
      const name=k<0?key:key+'-run'+k;
      art.skin(name,'hero_duke',(tile,{img})=>dyed(img,k<0?0:8+k,robe,rim));
      art.pose[name]=[80];
    }
  // The name and the health bar go above the crown.
  art.pose[KIND]=[92];

  function ring(g,x,y,rx,ry,c,w,from=0,to=tau) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(x,y,rx,ry,0,from,to);g.stroke();
  }
  function disc(g,x,y,r,c,ry=r) {g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,ry,0,0,tau);g.fill()}
  // A limb or a blade in square pixels from (x, y) to (u, v).
  function stroke(box,x,y,u,v,w,c) {
    const n=Math.max(1,Math.ceil(Math.hypot(u-x,v-y)/2));
    for(let i=0;i<=n;i++)box(round(x+(u-x)*i/n-w/2),round(y+(v-y)*i/n-w/2),w,w,c);
  }

  // A spectral weapon held or falling: hilt at (x, y), pointing along angle `a`. 0 sword, 1 sabre,
  // 2 spear, 3 halberd.
  function weapon(g,x,y,a,kind,glow=true) {
    const {box}=pen(g),long=[30,26,40,36][kind],c=Math.cos(a),s=Math.sin(a);
    const at=(d,side=0)=>[x+c*d-s*side,y+s*d+c*side];
    const line=(d,e,w,color,u=0,v=u)=>stroke(box,...at(d,u),...at(e,v),w,color);
    if(glow) {
      const faded=g.globalAlpha;
      g.globalAlpha=faded*.35;line(2,long,9,'#b05cff');g.globalAlpha=faded;
    }
    if(kind<2) {
      line(-8,4,3,'#5a2a80');line(4,4,3,gold,-5,5);
      line(6,long,5,'#8f4fd8',0,kind?3:0);line(6,long-2,2,pale,0,kind?3:0);
      if(kind)line(10,long-4,3,'#d9b0ff',4,7);
    } else {
      line(-14,long-10,3,'#5a2a80');line(long-12,long-11,4,blood);
      line(long-10,long+4,4,'#8f4fd8');line(long-10,long+2,2,pale);
      if(kind===3){line(long-8,long-4,3,'#b97cff',3,11);line(long-2,long-12,3,'#d9b0ff',10,10)}
    }
  }

  // The four arms that are not his own, two a side, each with a weapon. `raise` lifts them, 0 to 1.
  function arms(g,t,x,y,raise,wild) {
    const {box}=pen(g);
    for(const side of [-1,1])for(const low of [0,1]) {
      const sway=Math.sin(t*(wild?3.4:2)+low*2.1+side)*3,lift=raise*(low?16:9);
      const sx=x+side*7,sy=y+low*7;
      const ex=x+side*(low?30:23),ey=y+(low?9:-9)+sway*.5-lift*.6;
      const hx=x+side*(low?43:31),hy=y+(low?0:-24)+sway-lift;
      stroke(box,sx,sy,ex,ey,10,ink);stroke(box,ex,ey,hx,hy,8,ink);
      stroke(box,sx,sy,ex,ey,7,wild?'#56101a':'#3f1c50');stroke(box,ex,ey,hx,hy,5,wild?'#7c161c':'#57286a');
      stroke(box,ex+(hx-ex)*.68,ey+(hy-ey)*.68,ex+(hx-ex)*.76,ey+(hy-ey)*.76,7,gold);
      const up=-Math.PI/2,a=up+side*(low?.75:.3)+sway*.02;
      weapon(g,hx,hy,a,low*2+(side>0?1:0));
      box(hx-4,hy-4,8,8,ink);box(hx-3,hy-3,6,6,'#cdb3c4');
    }
  }

  // The cloak behind him, flung back from where he faces.
  function cloak(g,t,x,y,face,up,moving,wild) {
    const top=y-up+24,sway=Math.sin(t*(moving?7:2.4))*(moving?5:2),back=-face;
    const shape=(inset,color)=>{
      g.fillStyle=color;g.beginPath();
      g.moveTo(x-9+inset,top+inset);g.lineTo(x+9-inset,top+inset);
      g.lineTo(x+back*(20-inset)+sway+10,y-12-inset);
      g.lineTo(x+back*(30-inset)+sway,y-1-inset);g.lineTo(x+back*18+sway,y-8-inset);
      g.lineTo(x+back*8+sway,y+1-inset);g.lineTo(x-back*6,y-7-inset);
      g.lineTo(x-back*(17-inset)+sway*.4,y-2-inset);
      g.closePath();g.fill();
    };
    shape(0,ink);shape(2,wild?'#7c161c':'#8c1a26');shape(5,wild?'#14080b':'#1c0c24');
  }

  // The flat crown of an emperor, with its strings of beads before and behind.
  function crown(g,t,x,y,face) {
    const {box}=pen(g),swing=round(Math.sin(t*3)*1);
    box(x-6,y-4,12,7,ink);box(x-5,y-3,10,5,'#1c0c24');box(x-5,y,10,2,gold);
    box(x-16,y-10,32,6,ink);box(x-15,y-9,30,3,'#22102c');box(x-15,y-6,30,1,gold);
    box(x-3,y-13,6,4,ink);box(x-2,y-12,4,3,gold);box(x-1,y-11,2,1,blood);
    for(const [dx,long] of [[14,5],[10,4],[-12,4],[-15,5]]) {
      const bx=x+dx*face+swing*(dx<0?1:.5);
      for(let k=0;k<long;k++){box(bx-1,y-4+k*3,3,3,ink);box(bx,y-4+k*3,1,2,k%2?blood:'#ffe9a8')}
    }
  }

  // The dark sun behind his head in the last phase.
  function wheel(g,t,x,y) {
    const {box,glow}=pen(g);
    glow(x,y,48,'#d0202c90');
    disc(g,x,y,27,'#12040ad0');ring(g,x,y,27,27,ink,6);ring(g,x,y,27,27,blood,3);ring(g,x,y,21,21,'#ff9a5a',1);
    for(let i=0;i<10;i++) {
      const a=i*tau/10+t*.6,c=Math.cos(a),s=Math.sin(a),far=36+(i%2)*6+Math.sin(t*5+i)*2;
      stroke(box,x+c*27,y+s*27,x+c*far,y+s*far,4,ink);stroke(box,x+c*28,y+s*28,x+c*(far-2),y+s*(far-2),2,i%2?'#ff9a5a':blood);
    }
  }

  // Wisps that rise about his feet.
  function wisps(g,t,x,y,high,n,colors) {
    const {box}=pen(g);
    for(let i=0;i<n;i++) {
      const q=(t*(.7+(i%3)*.2)+i/n)%1,px=x+Math.cos(i*2.4)*(24-q*10)+Math.sin(t*4+i)*3,py=y-q*high+Math.sin(i*1.7)*6;
      const size=round(5*(1-q))+1;
      box(px-size/2,py-size/2,size,size,colors[i%colors.length]);
    }
  }

  function figure(view,g,t,x,y,u) {
    const face=u.face<0?-1:1,phase=u.phase||1,wild=phase===3,move=u.wind?.move,casting=!!u.casting;
    let dx=0,dy=u.moving?-round(Math.abs(Math.sin((t+u.id*.61)*7))*2):0;
    // In the last phase he no longer touches the ground.
    if(wild)dy=-7-round(Math.sin(t*2.6+u.id)*2);
    if(casting)dy=-16-round(Math.sin(t*5)*2);
    const full=u.wind?clamp(1-u.wind.left/u.wind.time):0;
    if(move==='palm')dx=round(face*(full<.8?-6*full:8));
    else if(u.charge>0)dx=-3*face;
    else if(u.sieging&&u.cd>1.15)dx=4*face;
    const key=KEYS[wild?3:1]+(u.moving?'-run'+Math.floor((t+u.id*.61)*9)%8:'');
    const cx=x+dx,cy=y+dy,{up}=head,{box,glow}=pen(g);
    if(wild){disc(g,x,y,30,'#8c101a55',11);wisps(g,t,x,y,70,12,['#e0303f','#5c1420','#1a0508'])}
    else wisps(g,t,x,y,34,5,['#7c3aa8','#2b1338']);
    if(casting) {
      glow(cx,cy-40,66,'#e0303f80');
      for(let i=0;i<3;i++){const q=(t*.9+i/3)%1;ring(g,x,y,20+70*(1-q),8+28*(1-q),'#ff4a3ac0',2)}
    }
    if(wild)wheel(g,t,cx,cy-up+12);
    if(phase>1)arms(g,t,cx,cy-up+30,casting?1:move==='weapons'||move==='dragon'?full:0,wild);
    cloak(g,t,cx,cy,face,up,u.moving,wild);
    const faded=g.globalAlpha;
    if(u.hit>.08)g.globalAlpha=.64;
    art.paint(g,key,cx,cy,80,0,face<0);
    g.globalAlpha=faded;
    const hx=cx+head.x*face;
    crown(g,t,round(hx),round(cy-up+6),face);
    // Eyes that burn.
    if(wild){box(hx+2*face-1,cy-up+15,2,2,'#ffd0a0');box(hx+7*face-1,cy-up+15,2,2,'#ffd0a0')}
    if(move==='palm') {
      const px=cx+face*24,py=cy-34;
      glow(px,py,10+20*full,'#c56cffd0');disc(g,px,py,3+6*full,pale);
      ring(g,px,py,8+10*full,8+10*full,violet,2,t*9,t*9+4);
    } else if(move&&move!=='weapons') {
      glow(cx,cy-up-14,14+14*full,'#c56cffc0');disc(g,cx,cy-up-14,2+4*full,pale);
    }
    // A change of phase: a pillar of shadow that swirls up about him.
    if(u.morph>0) {
      const fade=clamp(u.morph/.4);
      g.save();g.globalAlpha=.55*fade;
      box(cx-26,y-190,52,192,'#12040a');box(cx-14,y-190,28,192,phase===3?'#7c161c':'#57286a');
      g.globalAlpha=fade;
      for(let i=0;i<14;i++) {
        const q=(t*1.3+i/14)%1,a=i*1.9+t*8;
        box(cx+Math.cos(a)*30-2,y-q*140+Math.sin(a)*9,4,7,i%2?violet:blood);
      }
      for(let i=0;i<3;i++){const q=(t*2+i/3)%1;ring(g,x,y-q*100,34,12,phase===3?blood:violet,3)}
      g.restore();
    }
  }

  // ---- Marks on the ground ----
  function circle(g,t,x,y,r,full,color) {
    disc(g,x,y,r,color+'30');disc(g,x,y,r*full,color+'58');
    ring(g,x,y,r,r,'#1c0410d0',4);ring(g,x,y,r,r,color,2);
    for(let i=0;i<4;i++){const a=i*tau/4+t*2;ring(g,x,y,r*.62,r*.62,'#ffd8e8',1.5,a,a+.5)}
  }
  // A door of shadow, `k` of it open.
  function door(g,t,x,y,k) {
    if(k<=0)return;
    disc(g,x,y,30*k,'#12040ae0',12*k);ring(g,x,y,30*k,12*k,violet,2.5);
    disc(g,x,y-27*k,17*k,'#12040ae8',29*k);
    ring(g,x,y-27*k,17*k,29*k,ink,5);ring(g,x,y-27*k,17*k,29*k,'#a94cf0',2.5);
    for(let i=1;i<4;i++) {
      const a=t*(2+i)+i*2;
      ring(g,x,y-27*k,17*k*(1-i*.22),29*k*(1-i*.22),i%2?'#d9a0ff':'#7c2ad0',2,a,a+3.6);
    }
  }
  function floor(view,g,t,enemies) {
    for(const m of enemies) {
      if(m.kind!==KIND||!(m.hp>0))continue;
      const {wind,casting}=m;
      if(casting?.doom) {
        const {x,y}=view.pos.get('m'+m.id)||m,full=clamp(1-casting.left/casting.time);
        circle(g,t,x,y,110,full,'#e0303f');
        for(let i=0;i<8;i++) {
          const a=i*tau/8-t*.4,b=a+tau*3/8;
          g.strokeStyle='#ff5a4ab0';g.lineWidth=2;g.beginPath();
          g.moveTo(x+Math.cos(a)*108,y+Math.sin(a)*108);g.lineTo(x+Math.cos(b)*108,y+Math.sin(b)*108);g.stroke();
        }
      }
      for(const o of m.portals??[])door(g,t,o.x,o.y,clamp(o.time*3));
      if(!wind)continue;
      const full=clamp(1-wind.left/wind.time);
      if(wind.move==='palm') {
        const {x,y,angle,reach}=wind,{spread}=monsters[KIND].palm;
        const cone=(r,c,edge)=>{
          g.beginPath();g.moveTo(x,y);g.arc(x,y,r,angle-spread,angle+spread);g.closePath();
          g.fillStyle=c;g.fill();
          if(edge){g.strokeStyle='#1c0410d0';g.lineWidth=4;g.stroke();g.strokeStyle=violet;g.lineWidth=2;g.stroke()}
        };
        cone(reach,'#a94cf034',true);cone(reach*full,'#c56cff5c');
      } else if(wind.move==='weapons')for(const s of wind.spots)circle(g,t,s.x,s.y,wind.radius,full,'#b05cff');
      else if(wind.move==='portals')for(const s of wind.spots){circle(g,t,s.x,s.y,28,full,'#b05cff');door(g,t,s.x,s.y,full*.7)}
      else for(const s of wind.spots)circle(g,t,s.x,s.y,wind.move==='dragon'?60:15,full,wind.move==='dragon'?'#e0303f':'#b05cff');
    }
  }

  // Above everything: the weapons on their way down, and the name of the move he gets ready.
  function above(view,g,t,lang,onscreen) {
    for(const m of view.siege.game.enemies) {
      const {wind}=m;
      if(m.kind!==KIND||!(m.hp>0))continue;
      if(wind?.move==='weapons') {
        const full=clamp(1-wind.left/wind.time);
        g.save();g.globalAlpha=.35+.65*full;
        wind.spots.forEach(({x,y},i)=>{if(onscreen(x,y,200))weapon(g,x,y-44-150*(1-full*full),Math.PI/2,i%4)});
        g.restore();
      }
      if(!wind||m.casting)continue;
      const {x,y}=view.pos.get('m'+m.id)||m;
      if(onscreen(x,y,150))view.label(x,y-art.pose[KIND][0]-21,wind.name[lang],'#f0d0ff',11);
    }
  }

  // ---- What happens once ----
  function shards(g,x,y,reach,f,seed,colors) {
    const {box}=pen(g);
    for(let i=0;i<10;i++) {
      const a=i*tau/10+seed%7/7,d=reach*(.2+.9*f);
      box(x+Math.cos(a)*d-2,y+Math.sin(a)*d*.75-30*f*(1-f)*2,4,6,colors[i%colors.length]);
    }
  }
  const effects={
    'ma-palm':{
      duration:.6,
      draw(view,g,t,e,age) {
        const f=clamp(age/.35),{spread}=monsters[KIND].palm;
        g.save();g.globalAlpha=1-clamp((age-.2)/.4);
        for(let i=0;i<3;i++) {
          const r=e.radius*clamp(f*1.3-i*.2);
          if(r<=0)continue;
          ring(g,e.x,e.y-14,r,r,'#3a0c60',9-i*2,e.angle-spread,e.angle+spread);
          ring(g,e.x,e.y-14,r,r,i?violet:pale,4-i,e.angle-spread,e.angle+spread);
        }
        g.restore();
      }
    },
    'ma-blade':{
      duration:.8,
      draw(view,g,t,e,age) {
        const f=clamp(age/.8),{glow}=pen(g);
        g.save();g.globalAlpha=1-f;
        if(age<.3){glow(e.x,e.y,e.radius,'#e9c8ffd0');weapon(g,e.x,e.y-34,Math.PI/2,e.seed%4)}
        ring(g,e.x,e.y,e.radius*(.5+f*.7),e.radius*(.5+f*.7),violet,3);
        shards(g,e.x,e.y,e.radius,f,e.seed,[pale,violet,'#5a2a80']);
        g.restore();
      }
    },
    'ma-portal':{
      duration:.6,
      draw(view,g,t,e,age) {
        const f=clamp(age/.6);
        g.save();g.globalAlpha=1-f;ring(g,e.x,e.y-27,17+30*f,29+30*f,pale,3);g.restore();
      }
    },
    'ma-summon':{
      duration:.7,
      draw(view,g,t,e,age) {
        const f=clamp(age/.7),{glow}=pen(g);
        g.save();g.globalAlpha=1-f;
        for(let i=0;i<5;i++)glow(e.x+Math.cos(i*tau/5)*14*f,e.y-8-24*f+Math.sin(i*tau/5)*9,13,'#3a1050e0');
        g.restore();
      }
    },
    'ma-phase':{
      duration:1.6,
      draw(view,g,t,e,age) {
        const at=view.pos.get('m'+e.id)||e,f=clamp((age-1)/.6);
        if(age<1)return;
        g.save();g.globalAlpha=1-f;
        pen(g).glow(at.x,at.y-44,90,'#ff6a9ac0');ring(g,at.x,at.y,40+150*f,20+90*f,blood,5);ring(g,at.x,at.y,30+120*f,15+70*f,pale,2);
        shards(g,at.x,at.y,90,f,e.seed,[violet,blood,pale]);
        g.restore();
      }
    },
    'ma-doomfall':{
      duration:1.8,
      draw(view,g,t,e,age) {
        const f=clamp(age/1.8),{box,glow}=pen(g);
        g.save();g.globalAlpha=1-f;
        const w=round(90*(1-f)+20);
        box(e.x-w/2,e.y-320,w,320,'#5c0810');box(e.x-w/4,e.y-320,w/2,320,'#ff5a3a');box(e.x-w/10,e.y-320,w/5,320,'#ffe9c8');
        glow(e.x,e.y,190,'#ff5a3ad0');
        ring(g,e.x,e.y,40+260*f,24+150*f,blood,7);ring(g,e.x,e.y,30+200*f,18+115*f,'#ffd0a0',3);
        shards(g,e.x,e.y,190,f,e.seed,['#2a1a12',blood,'#ff9a5a']);
        g.restore();
      }
    }
  };

  // His end, with what patriarch-art.js shares.
  if(VK.bossArt)effects['ma-fall']=VK.bossArt.demise(['#c060ff','#3a1060','#ffd0a0']);

  const stage=VK.stageArt,{has,event,draw}=stage,base=stage.figure,under=stage.floor;
  stage.has=kind=>kind===KIND||has(kind);
  stage.figure=(view,g,t,x,y,u)=>u.kind===KIND?figure(view,g,t,x,y,u):base(view,g,t,x,y,u);
  stage.floor=(view,g,t,enemies)=>{under(view,g,t,enemies);floor(view,g,t,enemies)};
  stage.event=(view,e)=>{
    // The change of another boss is its own file's to draw.
    const look=e.type==='phase'?e.kind===KIND&&'ma-phase':e.type==='bossfall'?e.kind===KIND&&!!effects['ma-fall']&&'ma-fall':Object.hasOwn(effects,e.type)&&e.type;
    // The end of the world is drawn from the raider himself.
    if(!look)return e.type==='ma-doom'||event(view,e);
    const start=second(),duration=effects[look].duration;
    view.effects.push({stage:true,look,id:e.id,x:e.x,y:e.y,radius:e.radius,angle:e.angle,start,duration,
      seed:Math.abs(round(e.x*7+e.y*13+start*60))});
    if(look!=='ma-palm'&&look!=='ma-blade'&&look!=='ma-summon'&&look!=='ma-portal')view.quake={x:e.x,y:e.y,start,duration:.6};
    return true;
  };
  stage.draw=(view,g,t,e)=>{
    if(!Object.hasOwn(effects,e.look))return draw(view,g,t,e);
    effects[e.look].draw(view,g,t,e,Math.max(0,t-e.start));
  };
  const {over}=VK.siegeArt;
  VK.siegeArt.over=(view,g,t,lang,onscreen)=>{over(view,g,t,lang,onscreen);above(view,g,t,lang,onscreen)};
})();
