// Tà Tăng, Tà Pháp Sư, their moves and the bar of a cast, seen. Stand-ins: the Thiếu Lâm hero and
// the village elder in dark dyes, the rest code-drawn. It adds to the hooks of draw-stage.js and
// draw.js from outside. What lasts is read from the raiders; what happens once is an effect. Dev
// mode only.
(() => {
  const {art,surface,pen,monsters}=VK;
  const tau=2*Math.PI,round=Math.round;
  const clamp=n=>Math.max(0,Math.min(1,n));
  const ink='#1b1627',gold='#f0c35a';
  const second=()=>performance.now()/1000;

  const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
  const ramp=list=>{const out=list.map(rgb);return (light,step)=>out[Math.min(out.length-1,Math.floor(light/step))]};
  const night=ramp(['#120c16','#1e1426','#2e1d38','#43294d','#5c3a64','#7d5580']);
  const wine=ramp(['#22060c','#400b14','#66111d','#8c1a26','#b32b30','#d94a3c']);

  // A rectangle of a sheet in hard pixels `w` by `h`, dyed pixel by pixel, with a dark outline and
  // the gold rim of an elite around it. `foot` is where he stands, from the rectangle's left.
  function dyed(img,x,y,sw,sh,w,h,foot,dye) {
    const s=surface(w,h);
    s.imageSmoothingEnabled=true;s.imageSmoothingQuality='high';
    s.drawImage(img,x,y,sw,sh,0,0,w,h);
    const d=s.getImageData(0,0,w,h).data;
    const W=w+4,H=h+4,out=surface(W,H),image=out.createImageData(W,H),o=image.data;
    const solid=(i,j)=>i>=0&&j>=0&&i<w&&j<h&&d[(j*w+i)*4+3]>110;
    const edged=(i,j)=>solid(i,j)||solid(i-1,j)||solid(i+1,j)||solid(i,j-1)||solid(i,j+1);
    let low=0;
    for(let j=-2;j<h+2;j++)for(let i=-2;i<w+2;i++) {
      let c=null;
      if(solid(i,j)) {
        const n=(j*w+i)*4;
        c=dye(d[n],d[n+1],d[n+2],j/h);low=Math.max(low,j);
      } else if(edged(i,j))c=[22,8,12];
      else if(edged(i-1,j)||edged(i+1,j)||edged(i,j-1)||edged(i,j+1))c=[240,195,90];
      if(!c)continue;
      const at=((j+2)*W+i+2)*4;
      o[at]=c[0];o[at+1]=c[1];o[at+2]=c[2];o[at+3]=255;
    }
    out.putImageData(image,0,0);
    return {image:out.canvas,x:round(foot)+2,y:low+4,scale:.75};
  }
  const skinTone=(r,g,b)=>r>120&&g>70&&r-b>30&&g>r*.55&&g<r*.86;

  // Tà Tăng: the monk hero's side view, 74 by 64 a cell. His robe is nearly black, his sash blood
  // red and his skin ashen. Standing frames are columns 0 to 7 of the row, running ones 8 to 15.
  const monkDye=(r,g,b)=>{
    const light=(r*3+g*4+b)/8;
    if(skinTone(r,g,b))return [r*.82,g*.8,b*.92].map(round);
    if(r>90&&g>r*.7&&b<g*.7)return wine(light,32);
    if(r>g*1.7)return night(light,22);
    return [light*.6,light*.55,light*.68].map(round);
  };
  const monkTile=column=>(tile,{img})=>dyed(img,column*74,2*64,74,64,74,64,37,monkDye);
  art.skin('dark-monk','hero_monk',monkTile(0));
  art.pose['dark-monk']=[45];
  for(let k=0;k<8;k++){art.skin('dark-monk-run'+k,'hero_monk',monkTile(8+k));art.pose['dark-monk-run'+k]=[45]}

  // Tà Pháp Sư: the village elder, a third taller than a bandit, in a wine-dark robe.
  art.skin('sorcerer','elder',(tile,{img,rect:[x,y,x2,y2],anchor,height})=>{
    const h=round(height/.75),k=h/(y2-y),w=round((x2-x)*k);
    return dyed(img,x,y,x2-x,y2-y,w,h,(anchor-x)*k,(r,g,b)=>{
      const light=(r*3+g*4+b)/8;
      if(skinTone(r,g,b))return [r*.88,g*.82,b*.9].map(round);
      // His white hair and beard turn iron grey.
      if(light>170&&Math.max(r,g,b)-Math.min(r,g,b)<50)return [light*.66,light*.62,light*.7].map(round);
      return r>g*1.15||g>b*1.3?wine(light,34):night(light,30);
    });
  });
  art.pose.sorcerer=[41];

  function ring(g,x,y,rx,ry,c,w,from=0,to=tau) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(x,y,rx,ry,0,from,to);g.stroke();
  }
  function disc(g,x,y,r,c) {g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,r,0,0,tau);g.fill()}
  // A jagged stroke from (x, y) down to (u, v).
  function zigzag(g,x,y,u,v,seed,sway,c,w) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);
    for(let i=1;i<8;i++)g.lineTo(x+(u-x)*i/8+((seed+i*i*37)%11-5)*sway,y+(v-y)*i/8);
    g.lineTo(u,v);g.stroke();
  }

  // The mark that names him, floating over his head: a bell, or a yellow paper charm.
  function badge(g,kind,x,y) {
    const {box}=pen(g);
    box(x-7,y-7,14,14,ink);box(x-6,y-6,12,12,gold);box(x-5,y-5,10,10,'#3a1020');
    if(kind==='dark-monk') {
      box(x-1,y-4,2,2,gold);box(x-2,y-2,4,1,gold);box(x-3,y-1,6,4,gold);box(x-4,y+3,8,1,gold);
    } else {
      box(x-2,y-4,5,9,'#ffd964');box(x-1,y-3,3,1,'#b3202a');box(x,y-2,1,5,'#b3202a');box(x-1,y,3,1,'#b3202a');
    }
  }
  // The golden bell over him. `left`: seconds it still stands; it flickers through the last one.
  function bell(g,t,x,y,h,left) {
    const faded=g.globalAlpha;
    if(left<1&&t*9%1<.45)g.globalAlpha=faded*.3;
    const top=y-h-4,low=y+3;
    const shape=()=>{
      g.beginPath();g.moveTo(x-28,low);
      g.bezierCurveTo(x-19,low-12,x-23,top,x,top);
      g.bezierCurveTo(x+23,top,x+19,low-12,x+28,low);
    };
    shape();g.fillStyle='#ffcf4a3c';g.fill();
    g.strokeStyle='#4a2c08';g.lineWidth=4;g.stroke();
    g.strokeStyle='#ffd65c';g.lineWidth=2;g.stroke();
    ring(g,x,low,28,7,'#ffd65c',2);ring(g,x,low-9,23,5,'#ffe9a8a0',1,0,Math.PI);
    ring(g,x,top-3,4,4,'#ffd65c',2);
    // A gleam that runs round its shoulder.
    const {box}=pen(g),a=t*2.2%tau;
    box(x+Math.cos(a)*17-1,top+14+Math.sin(a)*4-3,2,7,'#fffbe0');
    g.globalAlpha=faded;
  }

  function figure(view,g,t,x,y,u) {
    const face=u.face<0?-1:1,monk=u.kind==='dark-monk',h=art.pose[u.kind][0],casting=!!u.casting;
    let dx=0,dy=u.moving?-round(Math.abs(Math.sin((t+u.id*.61)*8))*1.5):0,key=u.kind;
    if(monk&&u.moving)key='dark-monk-run'+Math.floor((t+u.id*.61)*9)%8;
    if(u.charge>0)dx=-3*face;
    else if(u.sieging&&u.cd>1.15)dx=4*face;
    if(casting) {
      dy=-3-round(Math.sin(t*9));
      disc(g,x,y,17,'#b23ae038');ring(g,x,y,19,7,'#d977ff',1.5);
    }
    const faded=g.globalAlpha;
    if(u.hit>.08)g.globalAlpha=.64;
    art.paint(g,key,x+dx,y+dy,h,0,face<0);
    g.globalAlpha=faded;
    const {box}=pen(g);
    if(!monk) {
      // A tall black cap of a dark priest, and prayer slips of yellow paper circling him.
      const hx=x+dx,hy=y+dy-h+1;
      box(hx-7,hy+3,14,4,ink);box(hx-5,hy-6,10,10,ink);box(hx-3,hy-5,6,9,'#2e1d38');box(hx-6,hy+4,12,2,'#8c1a26');box(hx-1,hy-2,2,3,gold);
      for(let i=0;i<3;i++) {
        const a=t*(casting?5:1.6)+i*tau/3,px=hx+Math.cos(a)*(casting?17:21),py=y+dy-h*.55+Math.sin(a)*6-(casting?6:0);
        box(px-2,py-4,5,9,ink);box(px-1,py-3,3,7,'#ffd964');box(px,py-2,1,4,'#b3202a');
      }
      if(casting)for(let i=0;i<3;i++)zigzag(g,hx,hy-22,hx+(i-1)*15,hy-2,Math.floor(t*14)+i*7,1,'#e9b8ff',1);
    } else if(u.bell>0)bell(g,t+u.id,x,y,h,u.bell);
    else if(u.bellIn<=monsters['dark-monk'].bell.warn) {
      // It gathers: a golden ring closing on him, sparks rising.
      const f=clamp(1-u.bellIn/monsters['dark-monk'].bell.warn);
      ring(g,x,y,58-34*f,23-14*f,'#4a2c08',4);ring(g,x,y,58-34*f,23-14*f,'#ffd65c',2);
      for(let i=0;i<6;i++){const q=(t*2+i/6)%1;box(x+Math.cos(i*tau/6)*18,y-q*h+Math.sin(i*tau/6)*6,2,4,'#ffe9a8')}
    }
    badge(g,u.kind,round(x),round(y+dy-h-(monk?25:28)));
  }

  // Under everyone: where a spell will fall, filling as it comes.
  function marks(g,t,enemies) {
    for(const m of enemies) {
      const cast=m.casting;
      if(!cast?.spots||!(m.hp>0))continue;
      const full=clamp(1-cast.left/cast.time),r=cast.radius;
      for(const {x,y} of cast.spots) {
        disc(g,x,y,r,'#8a1fb02e');disc(g,x,y,r*full,'#d04ae85c');
        ring(g,x,y,r,r,'#1c0826d0',4);ring(g,x,y,r,r,'#ee7bff',2);
        for(let i=0;i<6;i++){const a=i*tau/6+t*1.8;ring(g,x,y,r*.6,r*.6,'#f6c9ff',1.5,a,a+.35)}
        if(full>.6&&t*12%1<.5)zigzag(g,x+8,y-30,x,y,Math.floor(t*12),1.2,'#f2d4ff',1);
      }
    }
  }

  // What happens once.
  const effects={
    lightning:{
      duration:1.1,
      ground(view,g,t,e,age) {
        g.save();g.globalAlpha=clamp((e.duration-age)/.7);
        disc(g,e.x,e.y,e.radius*.55,'#140a1c70');
        for(let i=0;i<6;i++){const a=i*tau/6+(e.seed%7)/7;zigzag(g,e.x,e.y,e.x+Math.cos(a)*e.radius,e.y+Math.sin(a)*e.radius*.8,e.seed+i*13,.8,'#2a1236',2)}
        g.restore();
      },
      draw(view,g,t,e,age) {
        if(age>.45)return;
        const {glow}=pen(g),{x,y,seed}=e,jag=seed+Math.floor(age*18)*5;
        g.save();g.globalAlpha=1-age/.45;
        glow(x,y-6,e.radius*1.2,'#d9a0ffd0');
        zigzag(g,x+10,y-230,x,y,jag,3,'#9b3cf0',8);zigzag(g,x+10,y-230,x,y,jag,3,'#f6e6ff',3);
        zigzag(g,x-4,y-90,x-30,y-22,jag+3,2,'#d9a0ff',2);
        ring(g,x,y,e.radius*(.4+age*2),e.radius*(.4+age*2),'#f6e6ff',3);
        g.restore();
      }
    },
    broken:{
      duration:1.4,
      draw(view,g,t,e,age) {
        const at=view.pos.get('m'+e.id)||e,f=clamp(age/.5),{box}=pen(g);
        if(f>=1)return;
        g.save();g.globalAlpha=1-f;
        ring(g,at.x,at.y-22,10+34*f,10+34*f,'#ffe9a8',3);
        for(let i=0;i<10;i++) {
          const a=i*tau/10+.3,d=8+f*44;
          box(at.x+Math.cos(a)*d,at.y-22+Math.sin(a)*d*.75+f*f*18,3,5,i%2?'#d977ff':'#ffd65c');
        }
        g.restore();
      }
    },
    bell:{
      duration:.5,
      draw(view,g,t,e,age) {
        const at=view.pos.get('m'+e.id)||e,f=clamp(age/.5);
        g.save();g.globalAlpha=1-f;pen(g).glow(at.x,at.y-24,44,'#ffe08ac0');
        ring(g,at.x,at.y,26+30*f,10+12*f,'#ffd65c',2);g.restore();
      }
    },
    bellend:{
      duration:.6,
      draw(view,g,t,e,age) {
        const at=view.pos.get('m'+e.id)||e,f=clamp(age/.6),{box}=pen(g);
        g.save();g.globalAlpha=1-f;
        for(let i=0;i<12;i++) {
          const a=i*tau/12,px=at.x+Math.cos(a)*(22+f*20),py=at.y-24+Math.sin(a)*(24+f*10)+f*f*34;
          box(px-1,py-1,5,6,ink);box(px,py,3,4,i%3?'#ffd65c':'#fff5cc');
        }
        g.restore();
      }
    }
  };

  // Above everything: each cast's bar under the health bar, with the move's name, and the word for a
  // broken one. The gold stripe is the cast running out; the pale one what still holds it together.
  function casts(view,g,t,lang,onscreen) {
    const {box}=pen(g);
    for(const m of view.siege.game.enemies) {
      const cast=m.casting;
      if(!cast||!(m.hp>0))continue;
      const {x,y}=view.pos.get('m'+m.id)||m;
      if(!onscreen(x,y,150))continue;
      const top=round(y)-(art.pose[m.kind]?.[0]??40)-1,a=round(x)-25;
      box(a-1,top,52,10,ink);
      box(a,top+1,50,4,'#3a1d46');box(a,top+1,round(50*clamp(1-cast.left/cast.time)),4,gold);
      box(a,top+6,50,3,'#4a2a30');box(a,top+6,Math.ceil(50*clamp(cast.guard/cast.max)),3,'#e8f2ff');
      view.label(x,top+19,cast.name[lang],'#f0d0ff',11);
    }
    for(const e of view.effects)if(e.look==='broken') {
      const age=Math.max(0,t-e.start),at=view.pos.get('m'+e.id)||e;
      view.ui.globalAlpha=clamp((e.duration-age)*2.5);
      view.label(at.x,at.y-46-age*16,lang?'Interrupted!':'Phá chiêu!','#ffe27a',17);
      view.ui.globalAlpha=1;
    }
  }

  const looks=new Set(['dark-monk','sorcerer']);
  const stage=VK.stageArt,{has,floor,event,ground,draw}=stage,base=stage.figure;
  stage.has=kind=>looks.has(kind)||has(kind);
  stage.figure=(view,g,t,x,y,u)=>looks.has(u.kind)?figure(view,g,t,x,y,u):base(view,g,t,x,y,u);
  stage.floor=(view,g,t,enemies)=>{floor(view,g,t,enemies);marks(g,t,enemies)};
  stage.event=(view,e)=>{
    if(!Object.hasOwn(effects,e.type))return event(view,e);
    const start=second();
    view.effects.push({stage:true,look:e.type,id:e.id,x:e.x,y:e.y,radius:e.radius,start,duration:effects[e.type].duration,
      seed:Math.abs(round(e.x*7+e.y*13+start*60))});
    return true;
  };
  const hook=(own,below)=>(view,g,t,e)=>{
    if(!Object.hasOwn(effects,e.look))return own(view,g,t,e);
    effects[e.look][below]?.(view,g,t,e,Math.max(0,t-e.start));
  };
  stage.ground=hook(ground,'ground');
  stage.draw=hook(draw,'draw');
  const {over}=VK.siegeArt;
  VK.siegeArt.over=(view,g,t,lang,onscreen)=>{over(view,g,t,lang,onscreen);casts(view,g,t,lang,onscreen)};
})();
