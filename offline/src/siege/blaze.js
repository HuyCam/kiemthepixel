// Xích Diễm Hộ Thể, seen: a few of the discipline's flames circling the hero, the ring the coat
// burns within, and fire at the feet of those caught in it. Nothing is kept: it is all read from the
// hero's seconds of coat, so it ends when the coat does. No new art. Dev mode only.
(() => {
  const {art,pen,monsters,arcane,flame,gap}=VK;
  const tau=2*Math.PI,clamp=n=>Math.max(0,Math.min(1,n));
  // So many burning raiders get flames of their own; there can be hundreds close by.
  const MOST=12;
  const calm=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  // It flares up in the first moment and dies down over the last second.
  const power=p=>Math.min(clamp((arcane[38].time-p.coat)*4+.25),clamp(p.coat));

  // The flames on the far half of the circle (`near` false) or the near half. Those in front are
  // small and pass below the feet and beside them, so that the hero is never hidden.
  function circle(g,t,x,y,p,near) {
    const still=calm(),n=still?4:6,turn=still?.4:t*1.6,size=near?.5:.85;
    g.save();g.globalAlpha*=power(p)*(near?.9:1);
    for(let k=0;k<n;k++) {
      const a=turn+k*tau/n,s=Math.sin(a);
      if(s>0!==near)continue;
      // Each at its own point of the burst, kept between its first licks and its embers.
      const f=still?.24+.02*Math.sin(t*2+k):(t*.9+k*.37)%1;
      g.save();g.translate(x+Math.cos(a)*21,y+s*8+(near?4:0));g.scale(size,size);
      art.fire(g,0,0,f,k%2>0,true);
      g.restore();
    }
    g.restore();
  }
  function back(g,t,x,y,p) {
    g.save();g.globalAlpha*=power(p);g.globalCompositeOperation='lighter';
    pen(g).glow(x,y-22,calm()?32:32+3*Math.sin(t*5),'#ff5a1e50');
    g.restore();
    circle(g,t,x,y,p,false);
  }
  const front=(g,t,x,y,p)=>circle(g,t,x,y,p,true);
  // Under everyone, with the hero at `at`.
  function floor(view,g,t,at,p,enemies) {
    const {reach}=arcane[38],fade=power(p),still=calm();
    g.save();g.globalAlpha*=fade;
    g.strokeStyle='#ff7a2a70';g.lineWidth=1.5;g.beginPath();g.ellipse(at.x,at.y,reach,reach,0,0,tau);g.stroke();
    for(let i=0;i<16;i++) {
      const a=i*tau/16+(still?0:t*.5);
      g.strokeStyle='#ffc25aa0';g.beginPath();g.ellipse(at.x,at.y,reach,reach,0,a,a+.1);g.stroke();
    }
    let n=0;
    for(const m of enemies) {
      if(!(m.hp>0)||m.burn>0||gap(p,m)>reach)continue;
      const o=view.pos.get('m'+m.id)||m;
      flame.burning(g,still?0:t+m.id*.13,o.x,o.y,0,!!monsters[m.kind].large);
      if(++n>=MOST)break;
    }
    g.restore();
  }
  VK.blaze={back,front,floor};
})();
