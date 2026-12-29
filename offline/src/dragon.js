// Effects of Cái Bang Chưởng Pháp. The emerald dragons are PixelLab art in
// assets/dragon.png; the golden glow, the leaping bolts and the palm wind are drawn in code.
(() => {
  const {pen,art}=VK,tau=2*Math.PI;
  const deep='#0f6b4c',jade='#2fc98a',pale='#c8ffe0',gold='#ffd84f',amber='#d98a1c',white='#fff6b8';
  // 8 looping frames a row: [y, width, height, pivot x, pivot y]. The pivot of the flying
  // three is the nose, the rising one stands on its lowest coil.
  const kinds={fly:[0,224,112,212,52],rise:[112,80,128,40,121],dive:[240,144,240,71,229],leave:[480,144,240,71,8]};
  function dragon(g,kind,frame,x,y,flip) {
    const [top,w,h,u,v]=kinds[kind];
    art.stamp(g,'dragon',Math.floor(frame)%8*w,top,w,h,u,v,x,y,flip);
  }
  function band(g,x,y,rx,ry,c,w,from=0,to=tau) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),0,from,to);g.stroke();
  }
  // A jagged bolt that leaps to a new shape 12 times a second.
  function bolt(g,t,seed,x,y,u,v,w=1.5) {
    const {line}=pen(g),long=Math.hypot(u-x,v-y)||1,n=Math.max(4,Math.round(long/13)),beat=Math.floor(t*12)*7+seed*13;
    for(let i=1,p=x,q=y;i<=n;i++) {
      const off=i<n?(i%2?1:-1)*(3+8*Math.abs(Math.sin(beat*3.7+i*12.9)*437.5%1)):0;
      const a=x+(u-x)*i/n-off*(v-y)/long,b=y+(v-y)*i/n+off*(u-x)/long;
      line(p,q,a,b,amber,w+1);line(p,q,a,b,white,w);p=a;q=b;
    }
  }
  const lasts=[0,.85,1.35,0,1.4,0,0,0];
  const fade=(age,all,out=.3)=>Math.max(0,Math.min(1,(all-age)/out));
  function ground(g,t,e) {
    const k=e.i-VK.den,age=Math.max(0,t-e.start),{glow,box}=pen(g);
    if(k<1)return;
    g.save();g.globalAlpha=fade(age,e.duration,.5);
    if(k===1) {
      // The dragon tears up the ground along its way.
      const far=Math.min(150,age*600);
      glow(e.x+Math.cos(e.angle)*far*.6,e.y+Math.sin(e.angle)*far*.6,62,'#ffc23a70');
      for(let s=12;s<far;s+=9) {
        const w=Math.sin(s*7)*13;
        box(e.x+Math.cos(e.angle)*s-Math.sin(e.angle)*w,e.y+Math.sin(e.angle)*s+Math.cos(e.angle)*w,5,2,s%2?'#bfa46a':'#6d5a35');
      }
    } else if(k===2) {
      const open=Math.min(1,age*4);
      glow(e.x,e.y,112*open,'#2fc98a70');glow(e.x,e.y,120*open,'#ffb52e50');
      band(g,e.x,e.y,108*open,70*open,gold,2);band(g,e.x,e.y,100*open,64*open,jade,2);
      for(let i=0;i<6;i++){const a=i*tau/6-age;band(g,e.x,e.y,84*open,54*open,pale,3,a,a+.5)}
    } else if(k===4) {
      const open=Math.min(1,age*5);
      band(g,e.tx,e.ty,62*open,40*open,gold,1.5);
      if(age>.35)glow(e.tx,e.ty,76,'#ffb52ea0');
      for(let i=0;i<4;i++) {
        const f=(age-.35-i*.2)/.35;
        if(f>0&&f<1)band(g,e.tx,e.ty,62*Math.sqrt(f),40*Math.sqrt(f),i%2?pale:gold,4*(1-f)+1);
      }
    }
    g.restore();
  }
  function draw(g,t,e) {
    const k=e.i-VK.den,age=Math.max(0,t-e.start),{box,glow}=pen(g);
    g.save();g.globalAlpha=fade(age,e.duration);
    if(e.i===0) {
      // Palm wind: three short crescents pushed out from the open hand.
      const f=Math.min(1,age/e.duration),far=16+30*Math.sqrt(f);
      g.translate(e.x,e.y-22);g.rotate(e.angle);g.globalAlpha=f<.25?0:1-f*f;
      for(const [i,q] of [deep,jade,pale].entries())band(g,far-24-i*3,0,20,17-i*3,q,4-i,-.95,.95);
      for(let i=0;i<5;i++)box(far-8-i*5,Math.sin(i*5)*11,5,1,pale);
    } else if(k===1) {
      // It bursts out of the palm. Aimed up or down it is seen from behind or in front.
      const head=Math.min(158,24+age*600)+Math.max(0,age-.22)*30,s=Math.sin(e.angle),upright=Math.abs(s)>.8;
      g.translate(e.x,e.y-16);g.rotate(upright?e.angle-Math.sign(s)*Math.PI/2:e.angle);g.beginPath();
      if(upright) {
        const d=Math.sign(s);
        g.rect(-90,d>0?8:-330,180,d>0?330:326);g.clip();
        glow(0,d*(head-40),70,'#ffc23a70');dragon(g,d>0?'dive':'leave',age*14,0,d*head);
      } else {
        g.scale(1,Math.cos(e.angle)<0?-1:1);g.rect(6,-90,400,180);g.clip();
        for(const back of [30,85,130])glow(head-back,0,48,'#ffc23a60');
        dragon(g,'fly',age*14,head,0);
      }
    } else if(k===2) {
      // Six dragons rise out of the ring; the far ones are drawn first.
      const up=Math.min(1,age*3),turn=age*.8;
      const six=[0,1,2,3,4,5].map(i=>({i,a:i*tau/6+.52+turn})).sort((p,q)=>Math.sin(p.a)-Math.sin(q.a));
      for(const {i,a} of six) {
        const x=e.x+Math.cos(a)*88,y=e.y+Math.sin(a)*54;
        g.save();g.beginPath();g.rect(x-44,y-200,88,206);g.clip();
        glow(x,y-42*up,44,'#ffc23a60');dragon(g,'rise',age*12+i*3,x,y+95*(1-up)-age*10,Math.cos(a)<0);
        g.restore();
      }
      if(age>.25&&age<1)for(let i=0;i<3;i++) {
        const a=i*2.1+Math.floor(t*12),at=q=>[e.x+Math.cos(q)*88,e.y+Math.sin(q)*54-30];
        bolt(g,t,i,...at(a),...at(a+1.05));
      }
    } else if(k===4) {
      // It dives onto the marked spot; lightning strikes with each of the four blows.
      const y=e.ty+6-250*(1-Math.min(1,age/.35)**1.4);
      glow(e.tx,y-45,75,'#ffc23a80');glow(e.tx,y-120,60,'#ffc23a60');
      dragon(g,'dive',age*13,e.tx,y);
      for(let i=0;i<4;i++) {
        const f=age-.35-i*.2;
        if(f>=0&&f<.16)for(const s of [-1,1])bolt(g,t,i*2+s,e.tx+s*44,y-150,e.tx+s*(30+i*7),e.ty+6,2);
      }
    }
    g.restore();
  }
  // A dragon flying away up the screen passes behind the hero.
  const behind=e=>e.i===VK.den+1&&Math.sin(e.angle)<-.8;
  VK.dragon={ground,draw,lasts,behind};
})();
