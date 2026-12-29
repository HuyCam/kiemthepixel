// Effects of the heavenly spear: gold blades of light and heaven's lightning.
(() => {
  const {pen,rng,aura}=VK;
  const tau=2*Math.PI,pale='#fffbe0',gold='#ffd84f',amber='#d98a1c',deep='#7a3b10',sky='#9fd4ff';
  // A blade of light from (x, y): four flat colours, drawn in chunky steps.
  function lance(g,x,y,a,length,width,tail=0) {
    const {poly}=pen(g),u=Math.cos(a),v=Math.sin(a);
    const at=(l,w)=>[x+u*l-v*w,y+v*l+u*w];
    for(const [c,k] of [[deep,1],[amber,.78],[gold,.55],[pale,.26]])
      poly([...at(tail,0),...at(length*.62,-width*k),...at(length*(.9+.1*k),0),...at(length*.62,width*k)],c);
  }
  function spark(g,x,y,r,turn=0) {
    for(let i=0;i<8;i++)lance(g,x,y,turn+i*tau/8,r*(i%2?.62:1),r*.13);
  }
  function band(g,x,y,rx,ry,c,w,gaps=0,turn=0) {
    g.strokeStyle=c;g.lineWidth=w;
    for(let i=0;i<(gaps||1);i++) {
      g.beginPath();g.ellipse(x,y,rx,ry,0,turn+i*tau/(gaps||1),turn+(i+(gaps?.72:1))*tau/(gaps||1));g.stroke();
    }
  }
  const lasts=[.42,0,.5,0,.5,0,1.3,0,.95,0,1.25,1.6];
  // Marks on the ground, under the characters. A frame's clock can run a moment
  // behind the cast, so ages never go below zero.
  function ground(g,t,e) {
    const k=e.i-4,age=Math.max(0,t-e.start),f=age/e.duration,{glow}=pen(g),open=Math.min(1,age*5);
    g.save();g.globalAlpha=1-f*f;
    if(k===6||k===11) {
      const c=k===6?gold:sky,r=78*open;
      glow(e.x,e.y,r*1.25,k===6?'#ffb52e70':'#5ea8ff70');
      band(g,e.x,e.y,r,r*.62,deep,5);band(g,e.x,e.y,r,r*.62,c,3);
      band(g,e.x,e.y,r*.84,r*.52,k===6?amber:'#4a7fd8',3,8,t*1.4);band(g,e.x,e.y,r*.6,r*.37,c,1.5,4,-t*2);
    } else if(k===10) {
      glow(e.x,e.y,110,'#ffc23a60');
      for(let i=0;i<2;i++){const q=(f*3+i*.5)%1;band(g,e.x,e.y,100*q,64*q,i?sky:gold,3)}
    }
    g.restore();
  }
  function draw(g,t,e) {
    const k=e.i-4,age=Math.max(0,t-e.start),f=age/e.duration,{box,glow}=pen(g),x=e.x,y=e.y-14;
    g.save();g.globalAlpha=1-f*f;
    if(k===0||k===4) {
      // Two geese, or three beams of the sun: one blade for every foe struck.
      const marks=e.marks?.length?e.marks.map(([u,v])=>[u,v-12]):[[x+Math.cos(e.angle)*55,y+Math.sin(e.angle)*55]];
      marks.forEach(([u,v],i)=>{
        const q=Math.min(1,Math.max(0,age-i*.05)/.12),a=Math.atan2(v-y,u-x),d=Math.hypot(u-x,v-y)+14;
        if(!q)return;
        if(k===4)glow(u,v,30,'#ffcf4a90');
        lance(g,x,y,a,d*q,k===4?7:5,d*Math.max(0,f*1.4-.4));
        if(q===1)spark(g,u,v,(k===4?21:15)*(.7+.5*f),i*.4+f);
      });
    } else if(k===2) {
      const d=Math.hypot(e.tx-x,e.ty-e.y),a=e.angle,u=Math.cos(a),v=Math.sin(a);
      for(const s of [-1,0,1])lance(g,x-v*s*7,y+u*s*7,a,d+(s?6:24),s?2.5:6,d*Math.min(.85,f*1.3));
      const hx=e.tx+u*22,hy=e.ty-14+v*22;
      if(age>.06){spark(g,hx,hy,20+10*f,a);band(g,hx,hy+12,9+22*f,5+12*f,gold,2)}
    } else if(k===6) {
      // War spirit: pillars of golden light climb around the ring.
      for(let i=0;i<14;i++) {
        const a=i*tau/14,q=(age*1.5+(i*5%14)/14)%1,h=26*(1-q);
        const u=x+Math.cos(a)*74,v=e.y+Math.sin(a)*46-q*44;
        box(u-1,v-h,3,h,amber);box(u,v-h-4,1,h+4,pale);
      }
      lance(g,x,e.y-26,-Math.PI/2,46*Math.min(1,age*6),6);
    } else if(k===8) {
      // Chasing stars: a fan of quick thrusts, a new one with every blow.
      glow(x+Math.cos(e.angle)*50,y+Math.sin(e.angle)*50,48,'#ffc93a70');
      for(let i=0;i<15;i++) {
        const own=age-i*.05;
        if(own<0||own>.24)continue;
        const a=e.angle+[0,-.34,.26,-.14,.42,-.44,.12][i%7],d=i%3?76:92;
        g.globalAlpha=1-own/.24;lance(g,x,y,a,d*Math.min(1,own/.05),i%3?5:8,d*own*2);
        spark(g,x+Math.cos(a)*d*.94,y+Math.sin(a)*d*.94,i%3?11:18,i);
      }
    } else if(k===10) {
      // Thunder dragon: ten blows to all sides, each with its own bolt.
      for(let i=0;i<20;i++) {
        const own=age-i*.05;
        if(own<0||own>.3)continue;
        const a=e.angle+i*2.4,u=x+Math.cos(a)*88,v=y+Math.sin(a)*60,pick=rng(Math.floor(t*22)*13+i);
        g.globalAlpha=1-own/.3;
        lance(g,x,y,Math.atan2(v-y,u-x),Math.hypot(u-x,v-y)*Math.min(1,own/.06),8,own*180);
        if(i%2){glow(u,v,30,'#9fd4ff90');aura.bolt(g,pick,u+(pick()-.5)*30,v-115,u,v+8)}
        spark(g,u,v+6,i%2?22:14,i);
      }
    } else if(k===11) {
      for(let i=0;i<18;i++) {
        const a=i*tau/18+t,q=(age*.9+(i*7%18)/18)%1;
        box(x+Math.cos(a)*78*(1-q*.3),e.y+Math.sin(a)*48*(1-q*.3)-q*58,2,5,i%3?sky:pale);
      }
      band(g,x,y-6,30+4*Math.sin(t*9),38,sky,2);band(g,x,y-6,27,35,pale,1,3,t*3);
    }
    g.restore();
  }
  // Heaven-breaking thunder: a golden bell around a hero who nearly fell.
  function bell(g,t,x,y,f) {
    const pick=rng(Math.floor(t*14)),{glow}=pen(g);
    g.save();g.globalAlpha=1-f*f;
    glow(x,y-20,48,'#ffd04a90');
    for(const [r,c,w] of [[27,deep,4],[27,gold,2],[23,pale,1]])band(g,x,y-20,r,r*1.3,c,w);
    aura.bolt(g,pick,x+(pick()-.5)*40,y-130,x,y-50);
    g.restore();
  }
  // Passing effects on a hero's own feet and shoulders.
  function buffs(g,t,x,y,u) {
    const {box}=pen(g);
    if(u.zeal>0)for(let i=0;i<6;i++){const k=(t*.8+i/6)%1;box(x+Math.cos(i*2.1+t)*13,y-k*46,2,3,i%2?gold:pale)}
    if(u.march>0)band(g,x,y,17,7,sky,2,4,t*3);
    if(u.guard>0)band(g,x,y-20,20,27,u.ward>0?pale:gold,u.ward>0?3:1.5,u.ward>0?0:5,t*4);
  }
  VK.king={ground,draw,bell,buffs,lasts};
})();
