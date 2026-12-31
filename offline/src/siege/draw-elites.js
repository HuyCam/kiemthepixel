// How elites.js looks. Dev only, loaded after draw-stage.js, whose `VK.stageArt` it wraps for its
// own three kinds. What lasts (the crouch, the circles, the clouds, the gathering of a mend) is read
// from the rules, so it stands still with the game; what happens once is an effect.
(() => {
  const {art,surface,pen,monsters}=VK,base=VK.stageArt;
  const tau=2*Math.PI,round=Math.round;
  const clamp=n=>Math.max(0,Math.min(1,n));
  const ink='#1b1627',gold='#f0c35a';
  const second=()=>performance.now()/1000;

  const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
  const ramp=list=>{const out=list.map(rgb);return (light,step)=>out[Math.min(out.length-1,Math.floor(light/step))]};
  const night=ramp(['#07060c','#100d1a','#1b1629','#2a2340','#3d3459','#574b78','#776a99']);
  const blood=ramp(['#26060a','#450a10','#661016','#8c151a','#b82320','#e0492f','#ff7a5c']);
  const moss=ramp(['#0c1006','#182009','#27330e','#3b4a12','#566818','#778a22','#a3b53a']);
  const plum=ramp(['#160818','#2a0e30','#43184b','#62256a','#87388c','#b055ae']);
  const bone=ramp(['#4a3f3a','#6d605a','#94867c','#b9ab9c','#d8ccba','#efe6d4','#fffaea']);
  const skin=(r,g,b)=>r>150&&g>95&&r>g*1.12&&g>b*1.08&&r-b<150;

  // A copy of the finished picture, every solid pixel passed through `paint`, with a gold rim.
  const dress=paint=>tile=>{
    const w=tile.image.width+4,h=tile.image.height+4,s=surface(w,h);
    s.drawImage(tile.image,2,2);
    const picture=s.getImageData(0,0,w,h),d=picture.data,solid=new Uint8Array(w*h);
    for(let n=0;n<w*h;n++)solid[n]=d[n*4+3]>60;
    for(let n=0;n<w*h;n++) {
      const i=n%w,j=(n-i)/w,at=n*4;
      let c=null;
      if(d[at+3]>200) {
        const [r,g,b]=[d[at],d[at+1],d[at+2]];
        c=paint(r,g,b,(r*3+g*4+b)/8,i/w,j/h);
      } else if(!solid[n]&&[1,2].some(k=>i>=k&&solid[n-k]||i+k<w&&solid[n+k]||solid[n-k*w]||solid[n+k*w]))c=[240,195,90];
      if(c){d[at]=c[0];d[at+1]=c[1];d[at+2]=c[2];d[at+3]=255}
    }
    s.putImageData(picture,0,0);
    return {...tile,image:s.canvas,x:tile.x+2,y:tile.y+2};
  };
  // Sát Thủ: the brigand in night cloth, with a blood red scarf.
  art.skin('assassin','rogue',dress((r,g,b,light,u,v)=>{
    if(v>.34&&v<.46)return blood(light+50,30);
    if(skin(r,g,b)&&v<.4)return null;
    return light>170?bone(light-40,32):night(light,26);
  }));
  // Độc Sư: the old man in a swamp green gown with plum trim; his hair and beard turn sallow.
  art.skin('poison-master','elder',dress((r,g,b,light,u,v)=>{
    if(skin(r,g,b)&&v<.45)return [r*.82,g*.96,b*.72].map(round);
    if(light>150)return moss(light+10,34);
    return r>g*1.25?plum(light+30,28):moss(light,30);
  }));
  // Tà Y: the herb woman in crimson with bone white.
  art.skin('demon-healer','herbalist',dress((r,g,b,light,u,v)=>{
    if(skin(r,g,b)&&v<.45)return null;
    if(light>165)return bone(light,36);
    return light<55?night(light,22):blood(light,24);
  }));
  // 1.3 x a bandit.
  for(const kind of ['assassin','poison-master','demon-healer'])art.pose[kind]=[40];
  const mine=kind=>kind==='assassin'||kind==='poison-master'||kind==='demon-healer';

  function ring(g,x,y,r,ry,c,w,from=0,to=tau) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(x,y,r,ry,0,from,to);g.stroke();
  }
  function disc(g,x,y,rx,ry,c) {g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,tau);g.fill()}
  const seen=(view,x,y,r)=>{
    const {camera,canvas}=view;
    return x+r>camera.x&&x-r<camera.x+canvas.width/2&&y+r>camera.y&&y-r<camera.y+canvas.height/2;
  };
  // One soft ball of fume, painted once.
  let puffs;
  function puff(g,x,y,r,dark) {
    puffs??=['#8fbf2e','#6a2f78'].map(c=>{
      const s=surface(32,32),p=s.createRadialGradient(16,16,2,16,16,16);
      p.addColorStop(0,c+'d0');p.addColorStop(.6,c+'80');p.addColorStop(1,c+'00');
      s.fillStyle=p;s.fillRect(0,0,32,32);
      return s.canvas;
    });
    g.drawImage(puffs[+dark],x-r,y-r,2*r,2*r);
  }
  function flask(g,x,y,turn) {
    const {box}=pen(g);
    g.save();g.translate(x,y);g.rotate(turn);
    disc(g,0,1,5,5,ink);disc(g,0,1,3.5,3.5,'#9fd132');box(-2,-7,4,4,ink);box(-1,-6,2,3,'#c9a46a');box(-2,0,2,2,'#e8ff9a');
    g.restore();
  }
  function petal(g,x,y,turn) {
    g.save();g.translate(x,y);g.rotate(turn);
    disc(g,0,0,3.5,2,'#5a0a12');disc(g,0,0,2.6,1.3,'#ff5a5c');
    g.restore();
  }
  // Over the name: a gold ringed token with the sign of his craft.
  const tokens={};
  function token(kind) {
    if(tokens[kind])return tokens[kind];
    const s=surface(30,30),{box}=pen(s);
    disc(s,15,15,14,14,ink);disc(s,15,15,12.5,12.5,gold);disc(s,15,15,10,10,'#5c0f14');
    if(kind==='assassin') {
      // A dagger, point down.
      box(13,4,4,5,'#e8c07a');box(9,9,12,3,gold);box(13,12,4,10,'#eef2fa');box(14,22,2,4,'#eef2fa');
    } else if(kind==='poison-master') {
      // A gourd.
      box(14,5,2,4,'#e8c07a');disc(s,15,12,4,4,'#b7e04a');disc(s,15,19,6,6,'#b7e04a');box(12,16,2,3,'#f2ffc0');
    } else {
      // A red lotus.
      for(let i=0;i<5;i++){const a=i*tau/5-tau/4;disc(s,15+Math.cos(a)*5,15+Math.sin(a)*5,3.8,3.8,'#ff7a7c')}
      disc(s,15,15,3,3,'#ffe6b0');
    }
    return tokens[kind]=s.canvas;
  }

  // Under everyone: where the assassin will come down, the circle a flask will fall in, the fumes,
  // and whom the healer is about to mend.
  function floor(view,g,t,enemies) {
    base.floor(view,g,t,enemies);
    for(const c of view.siege?.clouds||[]) {
      const {x,y,radius:r}=c;
      if(!seen(view,x,y,r+20))continue;
      if(c.warn>0) {
        const full=clamp(1-c.warn/.8);
        disc(g,x,y,r,r,'#e2301c26');disc(g,x,y,r*full,r*full,'#9fd13260');
        ring(g,x,y,r,r,'#30080ac0',4);ring(g,x,y,r,r,'#ff6a45',2);
      } else {
        const fade=clamp(c.time/1);
        g.save();g.globalAlpha=.8*fade;
        disc(g,x,y,r,r,'#4d6b1455');ring(g,x,y,r,r,'#c6f04aa0',1.5);
        for(let i=0;i<14;i++) {
          const a=i*2.4+t*(i%2?.5:-.4),d=r*.82*Math.sqrt((i+.5)/14);
          puff(g,x+Math.cos(a)*d,y+Math.sin(a)*d-3-Math.sin(t*2+i)*3,13+i%3*4,i%3===0);
        }
        for(let i=0;i<6;i++) {
          const f=(t*.7+i*.31)%1,a=i*2.1;
          ring(g,x+Math.cos(a)*r*.6,y+Math.sin(a)*r*.6-f*18,2,2,'#e8ff9a',1);
        }
        g.restore();
      }
    }
    for(const m of enemies) {
      if(!(m.hp>0))continue;
      if(m.kind==='assassin'&&m.crouch>0) {
        const {x,y}=m.landing,from=view.pos.get('m'+m.id)||m;
        ring(g,x,y,14,7,'#30080ac0',4);ring(g,x,y,14,7,'#ff6a45',2);
        for(let i=1;i<7;i++) {
          const f=i/7;
          disc(g,from.x+(x-from.x)*f,from.y+(y-from.y)*f-Math.sin(f*Math.PI)*26,2,2,'#ff8a5cd0');
        }
      } else if(m.kind==='demon-healer'&&m.mending!=null) {
        const o=enemies.find(o=>o.id===m.mending);
        if(o){const at=view.pos.get('m'+o.id)||o;ring(g,at.x,at.y,17,7,'#30080ac0',4);ring(g,at.x,at.y,17,7,'#ff5a5c',2)}
      }
    }
  }

  function figure(view,g,t,x,y,u) {
    if(!mine(u.kind))return base.figure(view,g,t,x,y,u);
    const kind=u.kind,face=u.face<0?-1:1,tall=art.pose[kind][0],moving=u.moving||u.walking;
    const {box,line}=pen(g);
    let dx=0,dy=moving?-round(Math.abs(Math.sin((t+u.id*.61)*(kind==='assassin'?14:8)))*2):0;
    if(u.charge>0)dx=-3*face;
    else if((u.sieging||u.prey!=null)&&!moving&&u.cd>1.15)dx=4*face;
    // In the air over the gate.
    const leap=view.effects.find(e=>e.elite==='leap'&&e.id===u.id);
    if(leap)dy-=round(Math.sin(Math.PI*clamp((second()-leap.start)/leap.duration))*40);
    const low=u.crouch>0,X=x+dx,Y=y+dy;
    ring(g,x,y,15,6,'#f0c35ac0',1.5);
    const faded=g.globalAlpha;
    if(u.hit>.08)g.globalAlpha=.64;
    g.save();g.translate(X,Y);
    if(low)g.scale(1.18,.66);
    art.paint(g,kind,0,0,tall,0,face<0);
    g.restore();
    g.globalAlpha=faded;
    if(kind==='assassin') {
      // A dagger in each hand, and the tails of his scarf.
      const h=low?9:17;
      for(const side of [-1,1]) {
        const hx=X+side*13,hy=Y-h+2;
        line(hx,hy,hx+side*7,hy+6,ink,3);line(hx,hy,hx+side*7,hy+6,'#eef2fa',1);box(hx-1,hy-1,3,3,gold);
      }
      for(let i=0;i<2;i++) {
        const sy=Y-(low?15:23)+i*3,wave=Math.sin(t*9+i*2)*3;
        line(X-face*9,sy,X-face*(21+i*3),sy+wave+i*2,ink,3);line(X-face*9,sy,X-face*(21+i*3),sy+wave+i*2,'#e0392f',1);
      }
      if(low){ring(g,x,y,21+Math.sin(t*20)*2,8,'#d8c39a',2)}
    } else if(kind==='poison-master') {
      // The great gourd on his back, and a flask in his hand unless one has just left it.
      const bx=X-face*15;
      disc(g,bx,Y-19,9,10,ink);disc(g,bx,Y-19,7,8,'#8aa51f');disc(g,bx,Y-31,6,6,ink);disc(g,bx,Y-31,4,4,'#a9c636');
      box(bx-2,Y-40,4,5,ink);box(bx-1,Y-39,2,3,'#c9a46a');box(bx-6,Y-27,12,3,'#c0302a');
      if(!(u.flaskIn>9.4))flask(g,X+face*12,Y-17,face*.3);
      puff(g,bx+Math.sin(t*2)*3,Y-44-(t*9%9),5,false);
    } else {
      const gathering=u.mending!=null;
      for(let i=0;i<(gathering?6:3);i++) {
        const a=t*(gathering?5:1.6)+i*tau/(gathering?6:3),r=gathering?15:19;
        petal(g,X+Math.cos(a)*r,Y-(gathering?30:18)+Math.sin(a)*r*.45,a);
      }
      if(gathering)pen(g).glow(X+face*9,Y-24,14,'#ff4a5ac0');
    }
    g.drawImage(token(kind),round(x)-7.5,round(y)-tall-31,15,15);
  }

  function event(view,e) {
    const duration={leap:.35,flask:.8,cloud:.45,petals:.7}[e.type];
    if(!duration)return base.event(view,e);
    const from=e.type==='flask'&&view.pos.get('m'+e.id);
    view.effects.push({stage:true,elite:e.type,id:e.id,x:e.x,y:e.y,tx:e.tx,ty:e.ty,foe:e.foe,radius:e.radius,
      ...(from&&{fx:from.x,fy:from.y}),start:second(),duration});
    return true;
  }
  function ground(view,g,t,e) {if(!e.elite)base.ground(view,g,t,e)}
  function draw(view,g,t,e) {
    if(!e.elite)return base.draw(view,g,t,e);
    const f=clamp((t-e.start)/e.duration),{x,y}=e;
    if(e.elite==='flask') {
      const fx=e.fx??x,fy=e.fy??y;
      flask(g,fx+(x-fx)*f,fy+(y-fy)*f-26*(1-f)-Math.sin(f*Math.PI)*90,f*11);
    } else if(e.elite==='cloud') {
      g.save();g.globalAlpha=1-f;
      ring(g,x,y,e.radius*(.3+.8*f),e.radius*(.3+.8*f),'#e8ff9a',4);
      for(let i=0;i<8;i++){const a=i*tau/8;puff(g,x+Math.cos(a)*e.radius*f,y+Math.sin(a)*e.radius*f-8,16,i%2===0)}
      g.restore();
    } else if(e.elite==='petals') {
      // A red thread from his hand, petals running along it.
      const at=view.pos.get('m'+e.foe),u=at?.x??e.tx,v=(at?.y??e.ty)-20,sy=y-24;
      g.save();g.globalAlpha=1-f*f;
      for(const [c,w] of [['#5a0a12',3],['#ff5a5c',1.2]]) {
        g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,sy);g.quadraticCurveTo((x+u)/2,(sy+v)/2-30,u,v);g.stroke();
      }
      for(let i=0;i<5;i++) {
        const s=clamp(f*1.6-i*.12),a=1-s;
        petal(g,a*a*x+2*a*s*(x+u)/2+s*s*u,a*a*sy+2*a*s*((sy+v)/2-30)+s*s*v,t*8+i);
      }
      pen(g).glow(u,v,18,'#ff6a6ac0');
      g.restore();
    } else {
      // Dust where he left the ground and where he lands.
      g.save();g.globalAlpha=1-f;
      for(const [px,py] of [[x,y],[e.tx,e.ty]])ring(g,px,py,8+16*f,4+7*f,'#d8c39a',3);
      g.restore();
    }
  }
  VK.stageArt={...base,has:kind=>mine(kind)||base.has(kind),floor,figure,event,ground,draw};
})();
