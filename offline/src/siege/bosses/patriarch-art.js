// Huyết Ma Lão Tổ seen, and `VK.bossArt`, what he and sword-demon-art.js share. Stand-in: the Đoàn
// Thị hero in blood red with white hair and a beard; the rest is code-drawn. What lasts is read from
// the raiders; what happens once is an effect. Dev mode only.
(() => {
  const {art,surface,pen,monsters}=VK;
  const tau=2*Math.PI,round=Math.round;
  const clamp=n=>Math.max(0,Math.min(1,n));
  const second=()=>performance.now()/1000;

  const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
  const ramp=list=>{const out=list.map(rgb);return (light,step)=>out[Math.min(out.length-1,Math.floor(light/step))]};
  function ring(g,x,y,rx,ry,c,w,from=0,to=tau) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),0,from,to);g.stroke();
  }
  function disc(g,x,y,rx,c,ry=rx) {g.fillStyle=c;g.beginPath();g.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),0,0,tau);g.fill()}

  // A boss's frames from a hero sheet's side view, in hard pixels: `name` standing, `name-run0`.. and
  // `name-cast`. Each pixel is dyed, `touch` may add to it, then a dark outline and a `rim` go around.
  function frames(name,from,{cell:[w,h],foot:[fx,fy],run,cast},{dye,rim,scale,tall,touch}) {
    const make=column=>(tile,{img})=>{
      const s=surface(w,h);
      s.imageSmoothingEnabled=false;
      s.drawImage(img,column*w,2*h,w,h,0,0,w,h);
      const d=s.getImageData(0,0,w,h).data,body=new Array(w*h).fill(null);
      for(let j=0;j<h;j++)for(let i=0;i<w;i++) {
        const n=(j*w+i)*4;
        if(d[n+3]>110)body[j*w+i]=dye(d[n],d[n+1],d[n+2],i/w,j/h);
      }
      touch?.(body,d,w,h);
      const W=w+4,H=h+4,out=surface(W,H),image=out.createImageData(W,H),o=image.data;
      const solid=(i,j)=>i>=0&&j>=0&&i<w&&j<h&&!!body[j*w+i];
      const edged=(i,j)=>solid(i,j)||solid(i-1,j)||solid(i+1,j)||solid(i,j-1)||solid(i,j+1);
      for(let j=-2;j<h+2;j++)for(let i=-2;i<w+2;i++) {
        const c=solid(i,j)?body[j*w+i]:edged(i,j)?[20,6,12]:edged(i-1,j)||edged(i+1,j)||edged(i,j-1)||edged(i,j+1)?rim:null;
        if(!c)continue;
        const at=((j+2)*W+i+2)*4;
        o[at]=c[0];o[at+1]=c[1];o[at+2]=c[2];o[at+3]=255;
      }
      out.putImageData(image,0,0);
      return {image:out.canvas,x:fx+2,y:fy+2,scale};
    };
    const add=(key,column)=>{art.skin(key,from,make(column));art.pose[key]=[tall]};
    add(name,0);add(name+'-cast',cast);
    for(let k=0;k<run;k++)add(name+'-run'+k,8+k);
  }
  const frame=(t,u,name,run,casting)=>casting?name+'-cast':u.moving?name+'-run'+Math.floor((t+u.id*.61)*10)%run:name;

  // ---- Hooks, wrapped once around draw-stage.js and draw.js for every kind that is `add`ed ----
  // `look`: {color, figure(view,g,t,x,y,u), floor(g,t,x,y,m,view), over(view,g,t,x,y,m), effects}, where
  // `effects[type]` is {duration, shake?, ground?(view,g,t,e,age), draw?(view,g,t,e,age)}.
  const looks=new Map(),effects={};
  // `demise` and `turning`, at a boss's fall and at his new phase, are each kind's own.
  const add=(kind,look)=>{
    looks.set(kind,look);
    for(const [type,effect] of Object.entries(look.effects))
      effects[type==='demise'||type==='turning'?type+':'+kind:type]=effect;
  };
  const stage=VK.stageArt,{has,figure,floor,event,ground,draw}=stage;
  stage.has=kind=>looks.has(kind)||has(kind);
  stage.figure=(view,g,t,x,y,u)=>looks.has(u.kind)?looks.get(u.kind).figure(view,g,t,x,y,u):figure(view,g,t,x,y,u);
  stage.floor=(view,g,t,enemies)=>{
    floor(view,g,t,enemies);
    for(const m of enemies) {
      const look=looks.get(m.kind);
      if(!look||!(m.hp>0))continue;
      const at=view.pos.get('m'+m.id)||m;
      look.floor?.(g,t,at.x,at.y,m,view);
    }
  };
  stage.event=(view,e)=>{
    // Their fall is their own: draw-stage.js would topple the Ironclad Overlord.
    const own=e.type==='bossfall'?'demise':e.type==='phase'?'turning':null;
    const type=own?(looks.has(e.kind)?own+':'+e.kind:null):e.type;
    if(!type||!Object.hasOwn(effects,type))return event(view,e);
    const {duration,shake}=effects[type],start=second();
    view.effects.push({...e,stage:true,look:type,start,duration});
    if(shake)view.quake={x:e.x??0,y:e.y??0,start,duration:shake};
    // `phase` is also news for the screen.
    return own==='turning'?event(view,e):true;
  };
  const hook=(below,under)=>(view,g,t,e)=>{
    if(!Object.hasOwn(effects,e.look))return below(view,g,t,e);
    effects[e.look][under]?.(view,g,t,e,Math.max(0,t-e.start));
  };
  stage.ground=hook(ground,'ground');
  stage.draw=hook(draw,'draw');
  const {over}=VK.siegeArt;
  VK.siegeArt.over=(view,g,t,lang,onscreen)=>{
    over(view,g,t,lang,onscreen);
    for(const m of view.siege.game.enemies) {
      const look=looks.get(m.kind);
      if(!look||!(m.hp>0))continue;
      const {x,y}=view.pos.get('m'+m.id)||m;
      if(!onscreen(x,y,320))continue;
      look.over?.(view,g,t,x,y,m);
      // A big move tells its name over his head.
      if(m.move?.label)view.label(x,y-art.pose[m.kind][0]-21,m.move.label[lang],look.color,13);
    }
  };
  // Motes that fly out and fade: the end of a boss.
  const demise=(colors)=>({duration:1.8,shake:.5,draw(view,g,t,e,age) {
    const f=clamp(age/e.duration),{box,glow}=pen(g),{x,y}=e;
    g.save();g.globalAlpha=1-f;
    if(age<.3)glow(x,y-30,70,colors[0]+'c0');
    for(let i=0;i<34;i++) {
      const a=i*2.4,d=(10+(i*29%55))*Math.sqrt(f),up=(i*17%40)*f;
      box(x+Math.cos(a)*d-2,y-28+Math.sin(a)*d*.8-up,4,6,colors[i%colors.length]);
    }
    ring(g,x,y,90*f,34*f,colors[0],3);
    g.restore();
  }});
  VK.bossArt={add,frames,frame,ring,disc,ramp,demise,clamp};

  // ---- Huyết Ma Lão Tổ ----
  const blood=ramp(['#1c0208','#38040e','#5c0814','#861018','#b41a1e','#de3028','#ff6048']);
  const crimson=ramp(['#2a0006','#520410','#8a0a14','#c01418','#ee2c20','#ff6038','#ffa060']);
  const skin=(r,g,b)=>r>160&&g>100&&b>70&&r>g&&g>b&&r-b>38&&g<r*.9;
  const dye=(cloth,white)=>(r,g,b,u,v)=>{
    const light=(r*3+g*4+b)/8,hi=Math.max(r,g,b),lo=Math.min(r,g,b);
    if(skin(r,g,b))return [round(r*.86),round(g*.72),round(b*.72)];
    // His black hair is white with age, or red in a rage.
    if(v<.62&&light>22&&light<88&&hi-lo<45)return white(light);
    // The gold trim stays.
    if(r>150&&g>100&&b<g*.62)return [255,round(g*.95),round(b*.6)];
    // Cream turns to blood, teal to black.
    if(light>150&&r>=b)return cloth(light,40);
    if(g>r*1.15||b>r*1.15)return [round(light*.3),round(light*.14),round(light*.2)];
    return cloth(light,48);
  };
  // A long beard and drooping brows, hung under the face of the side view, which looks right.
  const beard=(c,shade)=>(body,d,w,h)=>{
    let left=w,right=0,top=h;
    // Only where the head is, so that a raised hand does not count.
    for(let j=8;j<26;j++)for(let i=24;i<38;i++) {
      const n=(j*w+i)*4;
      if(d[n+3]>110&&skin(d[n],d[n+1],d[n+2])){top=Math.min(top,j);if(j<top+7){left=Math.min(left,i);right=Math.max(right,i)}}
    }
    if(!right)return;
    const chin=top+6,mid=round((left+right)/2)+1;
    for(let k=0;k<11;k++) {
      const half=k<3?2:k<8?1:0;
      for(let i=mid-half;i<=mid+half;i++)body[(chin+k)*w+i]=i===mid-half?shade:c;
    }
    for(let i=mid-2;i<=right+1;i++)body[(top+1)*w+i]=c;
    body[(top+2)*w+right+1]=body[(top+3)*w+right+1]=c;
    body[(top+2)*w+right-1]=[255,40,30];
  };
  const duke={cell:[57,70],foot:[27,64],run:8,cast:18};
  frames('patriarch','hero_duke',duke,{rim:[200,30,40],scale:1.22,tall:68,
    dye:dye(blood,l=>{const q=Math.min(250,round(l*2+92));return [q,q,round(q*.96)]}),touch:beard([238,232,226],[176,164,170])});
  frames('patriarch-rage','hero_duke',duke,{rim:[255,110,70],scale:1.3,tall:73,
    dye:dye(crimson,l=>[Math.min(255,round(l*3+60)),round(l*.4),round(l*.3)]),touch:beard([255,190,170],[190,70,70])});

  // A drop of blood, round end down.
  function drop(g,x,y,n) {
    disc(g,x,y,n+1,'#22000a');disc(g,x,y,n,'#d0141e');
    g.fillStyle='#d0141e';g.fillRect(x-1,y-n*2.2,2,n*1.6);g.fillStyle='#ff9a8a';g.fillRect(x-n*.5,y-1,1.5,1.5);
  }
  function orbit(g,t,x,y,rage,front) {
    const n=rage?7:4,r=rage?38:30;
    for(let i=0;i<n;i++) {
      const a=t*(rage?2.6:1.3)+i*tau/n;
      if((Math.sin(a)>0)===front)drop(g,x+Math.cos(a)*r,y-34+Math.sin(a)*10+Math.sin(t*3+i)*3,rage?4:3);
    }
  }
  // A ribbon of blood that winds up around him.
  function ribbon(g,t,x,y,c,w,turn) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();
    for(let i=0;i<=24;i++) {
      const q=i/24,a=t*3.4+q*9+turn,r=30*(1-q*.45);
      g[i?'lineTo':'moveTo'](x+Math.cos(a)*r,y-q*74+Math.sin(a)*7);
    }
    g.stroke();
  }
  function patriarch(view,g,t,x,y,u) {
    const rage=u.phase>1,move=u.move?.kind,turning=move==='rage',name=rage?'patriarch-rage':'patriarch';
    const tall=art.pose[name][0],face=u.face<0?-1:1;
    disc(g,x,y,rage?36:28,'#6a000c70',rage?13:10);ring(g,x,y,(rage?36:28)+Math.sin(t*4)*2,rage?13:10,'#c01420a0',1.5);
    if(rage){ribbon(g,t,x,y,'#5a000aa0',5,0);ribbon(g,t,x,y,'#ff3a2ab0',2,Math.PI)}
    orbit(g,t+u.id,x,y,rage,false);
    let dy=0,dx=0;
    if(u.moving&&!move)dy=-round(Math.abs(Math.sin((t+u.id*.61)*7)));
    if(move)dy=-4-round(Math.sin(t*9)*2);
    if(u.charge>0)dx=-3*face;else if(u.sieging&&u.cd>1.15)dx=5*face;
    const faded=g.globalAlpha;
    if(u.hit>.08)g.globalAlpha=.64;
    art.paint(g,frame(t,u,name,8,move),x+dx,y+dy,tall,0,face<0);
    g.globalAlpha=faded;
    orbit(g,t+u.id,x,y,rage,true);
    if(!turning)return;
    // The change: a column of blood, rings running up it.
    const f=clamp(u.move.t/monsters.patriarch.rage.time),{box}=pen(g);
    g.fillStyle='#a0061650';g.fillRect(x-24*f,y-150,48*f,150);
    for(let i=0;i<4;i++){const q=(t*1.6+i/4)%1;ring(g,x,y-q*110,40*(1-q*.5),13*(1-q*.5),'#ff4030',3)}
    for(let i=0;i<14;i++){const q=(t*1.3+i*.37)%1;box(x+((i*23)%52)-26,y-q*130,3,7,i%2?'#ff6a50':'#d0101c')}
  }
  function poolsOn(g,t,x,y,m) {
    for(const z of m.pools??[]) {
      const faded=g.globalAlpha;
      g.globalAlpha=faded*clamp(z.time);
      // An uneven edge of dark discs, then the surface and its bubbles.
      for(let i=0;i<9;i++){const a=i*tau/9+z.x;disc(g,z.x+Math.cos(a)*z.radius*.7,z.y+Math.sin(a)*z.radius*.7,z.radius*.32,'#3c0008c0')}
      disc(g,z.x,z.y,z.radius*.82,'#70000ed0');disc(g,z.x-6,z.y-4,z.radius*.5,'#980a16b0');
      ring(g,z.x,z.y,z.radius,z.radius,'#e8283090',1.5);
      for(let i=0;i<5;i++) {
        const q=(t*.9+i*.31)%1,a=i*2.4+z.y,d=z.radius*(.2+(i*13%6)/10);
        ring(g,z.x+Math.cos(a)*d,z.y+Math.sin(a)*d,2+q*5,1.4+q*3,'#ff6a60',1.2);
      }
      g.globalAlpha=faded;
    }
    const move=m.move,def=monsters.patriarch;
    if(move?.kind==='pools') {
      const full=clamp(move.t/def.pool.wind);
      for(const s of move.spots) {
        disc(g,s.x,s.y,move.radius,'#b0101c30');disc(g,s.x,s.y,move.radius*full,'#d0182460');
        ring(g,s.x,s.y,move.radius,move.radius,'#2a0006d0',4);ring(g,s.x,s.y,move.radius,move.radius,'#ff4a4a',2);
      }
    } else if(move?.kind==='drain'&&!move.taken) {
      // The reach of the threads closes on him.
      const full=clamp(move.t/def.drain.wind),r=def.drain.reach;
      ring(g,x,y,r,r,'#ff3a3ab0',2);ring(g,x,y,r*(1-full*.7),r*(1-full*.7),'#d0182490',4);
    }
  }
  function threads(view,g,t,x,y,m) {
    for(const a of m.move?.threads??[]) {
      const x0=x,y0=y-40,u=a.x,v=a.y-18,long=Math.hypot(u-x0,v-y0)||1,nx=-(v-y0)/long,ny=(u-x0)/long;
      const point=q=>{const s=Math.sin(q*Math.PI)*Math.sin(q*14-t*10+a.id)*5;return [x0+(u-x0)*q+nx*s,y0+(v-y0)*q+ny*s]};
      for(const [c,w] of [['#30000890',4],['#ff2430',1.6]]) {
        g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);
        for(let i=1;i<=12;i++)g.lineTo(...point(i/12));
        g.stroke();
      }
      // What he takes flows back to him.
      for(let i=0;i<3;i++){const [px,py]=point(1-(t*1.4+i/3)%1);disc(g,px,py,2.4,'#ff6a5a')}
      ring(g,a.x,a.y,9,4,'#ff2430',1.5);
    }
  }
  add('patriarch',{color:'#ff8a80',figure:patriarch,floor:poolsOn,over:threads,effects:{
    drain:{duration:.5,draw(view,g,t,e,age) {
      const f=clamp(age/.5);
      g.save();g.globalAlpha=1-f;pen(g).glow(e.x,e.y-36,60,'#ff3030a0');ring(g,e.x,e.y-36,12+f*40,12+f*40,'#ff5a50',3);g.restore();
    }},
    bloodpool:{duration:.5,draw(view,g,t,e,age) {
      const f=clamp(age/.5);
      g.save();g.globalAlpha=1-f;
      for(let i=0;i<10;i++){const a=i*tau/10;drop(g,e.x+Math.cos(a)*e.radius*f,e.y+Math.sin(a)*e.radius*f-Math.sin(f*Math.PI)*30,3)}
      g.restore();
    }},
    turning:{duration:1,shake:.35,draw(view,g,t,e,age) {
      const at=view.pos.get('m'+e.id);
      if(!at)return;
      const f=clamp(age);
      g.save();g.globalAlpha=1-f;pen(g).glow(at.x,at.y-36,90,'#ff2020b0');
      ring(g,at.x,at.y,30+150*f,12+56*f,'#ff4030',5);g.restore();
    }},
    demise:demise(['#ff3028','#8a0a14','#f0e8e4'])
  }});
})();
