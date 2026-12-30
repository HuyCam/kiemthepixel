// Kiếm Khí Tung Hoành (skill 39), seen: a ring of lightning closes round one foe, eight swords of qi
// cross through it from all sides and a great sword ends it. All PixelLab art, packed into
// assets/stormfx.png; only the soft glow is drawn in code. The picture follows the living foe;
// the rules name a new one with `storm` when the first falls. Dev mode only.
(() => {
  const {art,pen}=VK,pi=Math.PI,tau=2*pi;
  const clamp=n=>Math.max(0,Math.min(1,n)),lerp=(a,b,q)=>a+(b-a)*q;
  const noise=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
  // Pieces of the sheet: [left, top, width, height, frames in a row].
  const parts={ring:[0,0,128,122,8],great:[0,122,161,45,6],spark:[0,167,96,96,7],qi:[0,263,81,20,8],
    hit:[0,283,48,48,6],bolt:[288,283,55,33,1],arc:[343,283,33,19,1]};
  // The cell after them is the icon of the skill.
  art.sheet('qiwave',{qiwave:[0,0,1280,768]});
  art.sheet('stormfx',{stormfx:[0,0,1024,347]});

  // Seconds after the cast at which each blade crosses the foe, and how long the whole of it lasts.
  const hits=[0,1,2,3,4,5,6,7].map(n=>.3+n*.13).concat(1.7),ENDS=2.2,FINAL=1.7;
  // Where each small sword comes from, from the line between hero and foe.
  const turns=[0,pi+.55,1.15,pi-1.25,-.5,pi-.9,.85,pi+.1];

  // A piece with its middle on (x, y), turned to `a`. One sprite pixel is .75 world units.
  function put(g,name,frame,x,y,a=0,{alpha=1,scale=1,sx=1,sy=1,flip}={}) {
    const [left,top,w,h,n]=parts[name],k=(Math.floor(frame)%n+n)%n,s=.75*scale;
    if(alpha<=0)return;
    g.save();g.globalAlpha*=Math.min(1,alpha);g.translate(x,y);g.rotate(a);
    g.scale(s*sx,s*sy*((flip??Math.cos(a)<-.01)?-1:1));
    g.drawImage(art.image('stormfx'),left+k*w,top,w,h,-w/2,-h/2,w,h);g.restore();
  }
  const glow=(g,x,y,r,c,alpha=1)=>{if(alpha<=0)return;g.save();g.globalAlpha*=Math.min(1,alpha);pen(g).glow(x,y,r,c);g.restore()};
  // Lightning from one point to another, out of the one bolt picture.
  function bolt(g,x0,y0,x1,y1,seed,alpha=1,thick=.55) {
    const d=Math.hypot(x1-x0,y1-y0);if(d<2)return;
    const n=Math.max(1,Math.round(d/34)),a=Math.atan2(y1-y0,x1-x0),w=parts.bolt[2];
    for(let i=0;i<n;i++) {
      const q=(i+.5)/n;
      put(g,'bolt',0,lerp(x0,x1,q),lerp(y0,y1,q),a,{sx:d/n/(w*.75)*1.04,sy:thick,flip:noise(seed+i)<.5,alpha});
    }
  }
  // Small arcs still jumping over the foe, new places many times a second.
  function crackle(g,f,s,amount,n) {
    const tick=Math.floor(s*14);
    for(let i=0;i<n;i++) {
      if(noise(tick*7+i)>.75)continue;
      const x=f.cx+(noise(tick+i*13)-.5)*f.w,y=f.cy+(noise(tick*3+i*5)-.5)*f.hh;
      put(g,'arc',0,x,y,noise(tick*11+i)*tau,{sy:.7,flip:noise(tick+i)<.5,alpha:amount});
    }
  }
  // Impact: a small spark, or with `big` the whole burst breaking apart.
  function impact(g,x,y,own,big) {
    if(own<0||own>(big?.3:.14))return;
    if(big){glow(g,x,y,58*big,'#8fdcffd0',1-own/.34);put(g,'spark',own/.34*6,x,y,0,{scale:big})}
    else{glow(g,x,y,18,'#bfeaff70',1-own/.14);put(g,'hit',1+own/.14*3.5,x,y,noise(x+y)*pi,{scale:.65})}
  }
  // A sword that runs in a straight line through the foe: it waits, crosses and fades on the far side,
  // with two echoes behind it. Distances are along heading `a` from the foe's middle.
  function pass(g,f,frame,a,own) {
    const go=.2,form=.08,linger=.11;
    if(own<-go/2-form||own>go/2+linger)return;
    const q=clamp((own+go/2)/go),d=lerp(-54,54,q*q*(3-2*q));
    const c=Math.cos(a),v=Math.sin(a),x=f.cx+c*d,y=f.cy+v*d;
    const alpha=own<-go/2?clamp((own+go/2+form)/form):clamp((go/2+linger-own)/linger);
    glow(g,x,y,27,'#3fa8ff60',alpha);
    if(q>0&&q<1)for(let i=2;i>0;i--)put(g,'qi',frame,x-c*i*14,y-v*i*14,a,{alpha:alpha*(.55-i*.18)});
    put(g,'qi',frame,x,y,a,{alpha});
    if(own<-go/2)put(g,'arc',0,x+c*20,y+v*20,a,{alpha:alpha*(Math.floor(own*30)%2?1:.3),sy:.8});
  }

  // Where the foe stands, its middle and size, and the way there from the hero's hand.
  function frame(e) {
    const tall=e.tall||31,cy=e.ty-tall*.5;
    return {cx:e.tx,cy,w:tall*.6,hh:tall*.75,way:Math.atan2(cy-(e.y-24),e.tx-e.x)};
  }
  const age=(t,e)=>Math.max(0,t-e.start);
  // All of it dims together when the blows are lost: the foe fell and no other stood near.
  const fading=(g,t,e)=>{if(e.lost)g.globalAlpha*=clamp((e.start+e.duration-t)/.25)};

  // The light on the ground under the foe and, at the cast, at the hero.
  function ground(view,g,t,e) {
    const s=age(t,e);
    g.save();fading(g,t,e);
    glow(g,e.tx,e.ty,46,'#3f9cf070',Math.min(clamp(s/.2),clamp((ENDS-s)/.3)));
    for(const at of hits) {
      const own=s-at,strong=at===FINAL;
      if(own>=0&&own<.22&&!(e.lost&&at>e.lost))glow(g,e.tx,e.ty,strong?90:36,strong?'#d8f2ffd0':'#6cc8ff80',1-own/.22);
    }
    if(s<.3)glow(g,e.x,e.y-22,46,'#9fdcffb0',1-s/.3);
    g.restore();
  }
  // Behind the foe: the ring and the blades, so that one going through it is hidden inside it.
  function back(g,t,e) {
    const s=age(t,e),f=frame(e),open=clamp(s/.18),gone=clamp((1.52-s)/.14);
    g.save();fading(g,t,e);
    if(gone>0) {
      glow(g,f.cx,f.cy,62*open,'#2f7ee880',gone);
      put(g,'ring',s*16,f.cx,f.cy,0,{scale:(.45+.45*open)*(1+.03*Math.sin(s*40)),alpha:gone*.7,flip:false});
    }
    turns.forEach((turn,n)=>pass(g,f,s*16+n*2,f.way+turn,s-hits[n]));
    const own=s-FINAL;
    if(own>-.3&&own<.5) {
      // One great sword of lightning, from above and behind the hero's side.
      const a=pi/2-(Math.cos(f.way)>=0?.66:-.66),q=clamp((own+.09)/.11),d=lerp(-70,-2,q*q);
      const x=f.cx+Math.cos(a)*d,y=f.cy+Math.sin(a)*d,alpha=Math.min(clamp((own+.3)/.1),clamp((.5-own)/.15));
      glow(g,x,y,74,'#5cc0ffa0',alpha);
      if(q>0&&own<.12)for(const i of [3,2,1])put(g,'great',s*14,x-Math.cos(a)*i*15,y-Math.sin(a)*i*15,a,{alpha:alpha*(.5-i*.13)});
      put(g,'great',s*14,x,y,a,{alpha});
      if(own<0)bolt(g,x-Math.cos(a)*48,y-Math.sin(a)*48,x+Math.cos(a)*48,y+Math.sin(a)*48,Math.floor(s*24),.55*alpha,.6);
    }
    g.restore();
  }
  function pieces(view,g,t,e) {
    // Behind the foe and behind the hero, whichever stands higher.
    return [{y:Math.min(e.ty,e.y)-1,draw:()=>back(g,t,e)}];
  }
  // Over everything: the arcs, the sparks and the last burst.
  function draw(view,g,t,e) {
    const s=age(t,e),f=frame(e),open=clamp(s/.18),gone=clamp((1.52-s)/.14),tick=Math.floor(s*14);
    g.save();fading(g,t,e);
    // Arcs from the ball of lightning in to the foe.
    if(gone>0&&open>.6)for(let i=0;i<2;i++) {
      const a=noise(tick*5+i)*tau,c=Math.cos(a),v=Math.sin(a);
      if(noise(tick+i*9)<.6)bolt(g,f.cx+c*42,f.cy+v*40,f.cx+c*9,f.cy+v*9,tick+i,gone*.9,.45);
    }
    for(const at of hits)if(at!==FINAL&&!(e.lost&&at>e.lost))impact(g,f.cx,f.cy,s-at);
    const own=s-FINAL;
    if(!e.lost) {
      if(own>=0&&own<.36)put(g,'ring',s*20,f.cx,f.cy,0,{scale:.4+own*3.2,alpha:clamp((.36-own)/.18),flip:false});
      impact(g,f.cx,f.cy+6,own,.9);
    }
    if(s>.3)crackle(g,f,s,clamp((2.15-s)/.2),s>FINAL?6:2);
    g.restore();
  }

  // Once a frame: the picture goes where its foe goes. A blow that is due and was never told,
  // with the foe fallen, is lost, and the rest with it.
  function follow(view,t,e,enemies) {
    const m=enemies.find(m=>m.id===e.target&&m.hp>0);
    if(m) {
      const at=view.pos.get('m'+m.id)||m;
      e.tx=at.x;e.ty=at.y;e.tall=art.pose[m.kind]?.[0]||31;
      return;
    }
    const due=hits[e.blows],now=t-e.start;
    if(e.target==null||e.lost||due===undefined||now<=due+.2)return;
    e.lost=now;e.duration=Math.min(e.duration,now+.25);
  }
  function event(view,e) {
    if(e.type==='storm') {
      const o=view.effects.findLast(o=>o.storm&&o.id===e.id);
      if(!o)return true;
      // Blows are numbered from 0, so one that was missed is still counted.
      o.blows=e.n+1;
      if(e.target!=null)o.target=e.target;
      if(Number.isFinite(e.x)&&Number.isFinite(e.y)){o.tx=e.x;o.ty=e.y}
      return true;
    }
    if(e.type!=='cast'||e.i!==39)return false;
    const angle=e.angle??Math.atan2(e.ty-e.y,e.tx-e.x);
    view.headings.set(e.id,art.heading(angle));
    // `spear` and `pose`: the hero strikes as for any blade.
    view.effects.push({...e,storm:true,spear:true,pose:.32,angle,blows:0,start:performance.now()/1000,duration:ENDS});
    return true;
  }
  VK.storm={event,follow,ground,pieces,draw,hits,parts};
})();
