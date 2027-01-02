// Frame cells and foot anchors from reference/hidden-skill/pack_game.py.
(() => {
  const H=VK.heavenly,unit=n=>Math.max(0,Math.min(1,n)),tau=Math.PI*2;
  const cells={
    spin:[0,128,128,64,95],raise:[128,128,128,64,95],slam:[256,128,128,64,95],
    drift:[384,224,216,112,205],point:[600,256,212,106,203],command:[812,256,212,106,203],
    rise:[1024,128,128,54,109],hold:[1152,120,104,50,90],flag:[1256,92,144,66,130],
    silk:[1400,156,232,78,220],blast:[1632,224,144,112,92],seal:[1776,208,88,104,44],
    qi:[1864,112,196,56,182],flash:[2060,176,112,88,103],recover:[2172,128,128,64,95]
  };
  let sheet;
  H.load=url=>{sheet=new Image();sheet.src=url};
  function stamp(g,name,i,x,y,alpha=1,side=1,size=.75,sy=size) {
    if(!sheet?.naturalWidth||alpha<=0)return;
    const [top,w,h,u,v]=cells[name];
    g.save();g.globalAlpha*=unit(alpha);g.translate(Math.round(x*2)/2,Math.round(y*2)/2);
    g.scale(side*size,sy);g.drawImage(sheet,i*w,top,w,h,-u,-v,w,h);g.restore();
  }
  function ring(g,x,y,r,f) {
    g.save();g.globalAlpha*=unit(1-f);g.beginPath();
    g.ellipse(x,y,r,r*.48,0,0,tau);
    g.strokeStyle='#ff9e24';g.lineWidth=4;g.stroke();g.strokeStyle='#fff9af';g.lineWidth=1.5;g.stroke();g.restore();
  }
  function bolt(g,x,y,f,width=1) {
    g.save();g.translate(x,y);g.scale(width,1);
    VK.art.stamp(g,'kingfx',Math.floor(f*20)%6*80,392,80,160,39,146,0,0,false);
    g.restore();
  }
  // Use the continuous sweep from the generated turns, then the two pinned poses.
  const sweep=[0,1,2,7,8,5,3,4,14,6,12,9,2,8,5,3,11,14,16];
  function hero(g,x,y,t) {
    const {glow}=VK.pen(g);
    if(t>=3.3)stamp(g,'recover',Math.min(6,Math.round((t-3.3)*20)),x,y);
    else if(t<.9) {
      stamp(g,'spin',sweep[Math.round(t*20)],x,y);
      if(t===0)return;
      const angle=2.35-t/.9*3*Math.PI;
      for(let i=0;i<22;i++) {
        const a=angle+i*.09,f=1-i/22;
        g.beginPath();g.arc(x,y-23,27,a,a+.105);g.strokeStyle=i<5?'#fffad4':'#ffc330';
        g.lineWidth=.3+3*f;g.stroke();
      }
      glow(x+27*Math.cos(angle),y-23+27*Math.sin(angle),10,'#ffe861cb');
    } else if(t<1.4) {
      glow(x,y-36,42,'#ffad2277');
      stamp(g,'raise',Math.min(6,Math.round((t-.9)*20)),x,y);
      glow(x,y-62,14,'#fff584fe');g.save();g.translate(x,y);g.scale(1,.55);bolt(g,0,-6,t,.32);g.restore();
      for(let i=0;i<12;i++)glow(x+Math.sin(i*8)*17,y-(i*17+t*84)%52,3,'#fff5a2eb');
    } else stamp(g,'slam',Math.min(6,Math.round((t-1.4)*30)),x,y);
  }
  // Release control at impact. Walking or attacking immediately takes over from the recovery.
  function posing(p) {
    const a=H.active.get(p);
    return a&&p.school===1&&!p.down&&(H.locked(p)||a.age<3.6&&!p.moving&&!p.attack);
  }
  (VK.worn??=[]).unshift({on:posing,hold:(_,p)=>({draw:(g,x,y)=>hero(g,x,y,H.active.get(p).age)})});
  if(VK.stageArt) {
    const figure=VK.stageArt.figure;
    VK.stageArt.figure=(view,g,t,x,y,m)=>{
      const d=H.offset(m);
      figure(view,g,t,x+(d?.x||0),y+(d?.y||0),m);
    };
  }
  H.floor=(view,g)=>{
    for(const a of view.siege?.summons||[]) {
      const t=a.age-1.6;
      if(t<0||a.cancelled)continue;
      g.save();
      if(t<.9) {
        ring(g,a.x,a.y,94*Math.sqrt(t/.7),t/.7);
        VK.stageArt.cracks(g,a.x,a.y,38,7,'#ffc85a');
        VK.stageArt.burst(g,a.x,a.y,55,t,7,9,8);
      }
      if(a.hit) {
        const {x,y}=a.at,d=a.age-3.3;
        g.globalAlpha=unit((3.2-d)/1.1);
        VK.stageArt.cracks(g,x,y,135*unit(.16+d*5),12,d<1?'#fff492':d<1.8?'#ffab28':'#a74412');
        ring(g,x,y,145*Math.sqrt(d/.46),d/.46);
        VK.stageArt.burst(g,x,y,122,d,21,24,19);
      }
      g.restore();
    }
  };
  H.stand=(a,view)=>{
    const side=a.side||1,want=244;
    const W=(view.canvas?.width||1200)/2,cam=view.camera?.x??a.x-W/2;
    const left=cam+6,right=cam+W-6,kingR=81,guardR=48;
    let s=want;
    const guards=()=>Array.from({length:8},(_,j)=>{
      const back=j<4,k=j%4;
      return a.x+side*((back?42:55)+k*26-s);
    });
    const box=()=>{
      const kx=a.x+side*(9-s),gs=guards();
      const xs=[kx-kingR,kx+kingR,...gs.flatMap(x=>[x-guardR,x+guardR])];
      return {shift:s,king:kx,guards:gs,lo:Math.min(...xs),hi:Math.max(...xs)};
    };
    for(let i=0;i<90;i++){
      const b=box();
      const cover=side>0?b.hi>a.x-14:b.lo<a.x+14;
      if(b.lo>=left&&b.hi<=right&&!cover)return b;
      if(s<=0)return b;
      s=Math.max(0,s-3);
    }
    return box();
  };
  function army(a,g,out,view) {
    const t=a.age,side=a.side,fade=unit((5-t)/.7)*(a.opacity??1);
    if(t<1.6||t>=5)return;
    const place=H.stand(a,view),x=place.king,y=a.y-23,up=unit((t-1.6)/.67);
    out.push({y:y-20,king:1,x,draw(){
      const py=y+26*(1-up)**2;
      const [name,i]=t<2.6?['drift',Math.round((t-1.6)*8)]:
        t<3.1?['point',Math.round((t-2.6)*16)]:['command',Math.floor((t-3.1)*8)%8];
      g.save();g.globalAlpha=fade*up;
      const {glow}=VK.pen(g);
      for(let j=0;j<8;j++)glow(x+Math.sin(t+j)*48,py-8+Math.cos(t*3+j)*6,26,'#a363ff88');
      stamp(g,name,i,x,py,.86,side,.72);
      g.restore();
    }});
    for(let j=0;j<8;j++) {
      const age=t-1.7-j*.06;
      if(age<0)continue;
      const back=j<4,k=j%4,px=place.guards[j],py=a.y+(back?-31:22)-k*2;
      const idle=Math.floor(t*9+j*2.7)%8,alpha=fade*unit(.25+age*6);
      // Streamers fly behind the pointing arm. The men stand in front of it.
      if(back&&k>0)out.push({y:y-21,draw:()=>stamp(g,'flag',idle,px-side*6,py,alpha*.81,side,.9)});
      out.push({y:py,guard:j,x:px,draw(){
        g.save();g.globalAlpha=alpha*(back?.86:.9);
        if(t<2.6)stamp(g,'rise',Math.round(8*unit((2.6-t)/.3)),px,py,1,side,.65);
        else stamp(g,'hold',idle,px,py,1,side,.65);
        if(Math.abs(t-2.6)<.12)VK.pen(g).glow(px+side*36,py-19,10,'#f9ceffed');
        g.restore();
      }});
    }
    if(t>=4.3)out.push({y:a.y+20,draw(){
      g.save();g.globalAlpha=fade;
      for(let j=0;j<58;j++){
        g.fillStyle=j%2?'#eabaff':'#a45bff';
        g.fillRect(x+side*((j*71)%200-58),y+30-(j*41)%108-(t-4.3)*72,1+j%2,2);
      }
      g.restore();
    }});
  }
  function spear(a,g,out) {
    if(!a.at||a.age>=5)return;
    const {x,y}=a.at,t=a.age,open=unit((t-2.6)*2),fade=unit((5-t)/.7)*(a.opacity??1);
    out.push({y:y-100,draw(){
      g.save();g.globalAlpha=fade;
      stamp(g,'seal',0,x,y-99,open,1,.72*open,.66*open);
      const {glow}=VK.pen(g);
      for(let i=0;i<3;i++){
        const angle=t*4+i*tau/3;
        const u=x+Math.cos(angle)*70*open;
        glow(u,y-99+Math.sin(angle)*25*open,9,'#fff69aff');
        if(open>.55&&t<3.3)bolt(g,u,y,t+i,.45);
      }
      g.restore();
    }});
    if(t<3.1)return;
    const d=t-3.3,tip=y-103*(1-unit((t-3.1)*5)**3);
    out.push({y:y-40,draw(){
      g.save();g.globalAlpha=fade;
      const {glow}=VK.pen(g);
      glow(x,tip-58,64,'#ffc11f7a');
      stamp(g,'qi',0,x,tip,.68,1,.92+.1*Math.sin(10*t),.78);
      stamp(g,'silk',Math.round(3*unit(d*2)),x,tip,.96,1,.7);
      if(d>=0&&d<.45)stamp(g,'blast',Math.min(8,Math.floor(d*20)),x,y,1,1,.9);
      if(d>=0&&d<.15){glow(x,y,111,'#fff7c6ff');stamp(g,'flash',0,x,y,1-d/.15)}
      g.restore();
    }});
  }
  H.layers=(view,g,out)=>{
    for(const a of view.siege.summons||[]){army(a,g,out,view);spear(a,g,out)}
  };
})();
