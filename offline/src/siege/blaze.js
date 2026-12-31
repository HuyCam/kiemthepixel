// Xích Diễm Hộ Thể, seen: burning talisman tablets and round fire seals circling the hero, a ring
// of runes at his feet, a burst where the coat strikes and fire at the feet of those caught in it.
// Nothing is kept: it is all read from the hero's seconds of coat, so it ends when the coat does.
// The tablets and seals are PixelLab's (assets/scarletcoat.png). Dev mode only.
(() => {
  const {art,pen,monsters,arcane,flame,gap}=VK;
  const tau=2*Math.PI,clamp=n=>Math.max(0,Math.min(1,n));
  // So many burning raiders get flames of their own; there can be hundreds close by.
  const MOST=12;
  // So many of them get a burst when the coat strikes, for this share of a second.
  const BURSTS=6,FLASH=.3;
  // The ring the tablets ride, about the middle of the hero: as wide as the coat's reach.
  const WIDE=60,DEEP=35,DROP=-4;
  // Two rows of the sheet, 8 flickering frames of 48 px: the tablet, then the seal. Drawn at the
  // heroes' scale.
  const FRAMES=8,CELL=48,SIZE=CELL*.75;
  art.sheet('scarletcoat',{scarletcoat:[0,0,FRAMES*CELL,2*CELL]});
  const calm=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  // It flares up in the first moment and dies down over the last second.
  const power=p=>Math.min(clamp((arcane[38].time-p.coat)*4+.25),clamp(p.coat));

  // One picture of the sheet, with its point (u, v) on the pen's origin.
  function put(g,row,frame,u,v) {
    if(art.has('scarletcoat'))g.drawImage(art.image('scarletcoat'),frame*CELL,row*CELL,CELL,CELL,-u*.75,-v*.75,SIZE,SIZE);
  }

  // What rides the ring on the far half (`near` false) or the near half: a stream of embers, the
  // seals and the tablets. Those in front pass below the feet and beside them, never over the hero.
  function circle(g,t,x,y,p,near) {
    const still=calm(),frame=still?0:Math.floor(t*9),turn=still?0:t*.5;
    const {box}=pen(g);
    g.save();g.globalAlpha*=power(p);
    for(let i=0;i<48;i++) {
      const a=i*tau/48+turn*1.8,s=Math.sin(a);
      if(s>0!==near)continue;
      const flick=still?0:Math.sin(t*11+i*1.7),px=x+Math.cos(a)*WIDE,py=y+DROP-8+s*DEEP+flick*1.5;
      if(i%4<3)box(px-1,py-1,3,2,i%2?'#f8700f':'#d43a0c');
      if(i%6===0)box(px,py-4-flick*2,1,2,'#ffd75e');
    }
    for(let k=0;k<4;k++) {
      const a=k*tau/4-tau/4-turn*.8,s=Math.sin(a);
      if(s>0!==near)continue;
      g.save();g.translate(x+Math.cos(a)*46,y-20+s*36);
      put(g,1,(frame+k*2)%FRAMES,24,30);
      g.restore();
    }
    const n=still?4:6;
    for(let k=0;k<n;k++) {
      // Level with the hero at rest, so that he stands clear between them.
      const a=k*tau/n+turn,c=Math.cos(a),s=Math.sin(a);
      if(s>0!==near)continue;
      g.save();g.translate(x+c*WIDE,y+DROP+s*DEEP);
      // It leans along the ring and narrows as it turns edge on.
      g.transform(1,.55*c*s,0,1,0,0);g.scale(.7+.3*Math.abs(s),near?1:.92);
      put(g,0,(frame+k*3)%FRAMES,24,44);
      g.restore();
    }
    g.restore();
  }
  function back(g,t,x,y,p) {
    g.save();g.globalAlpha*=power(p);g.globalCompositeOperation='lighter';
    pen(g).glow(x,y-20,calm()?40:40+3*Math.sin(t*5),'#ff5a1e50');
    g.restore();
    circle(g,t,x,y,p,false);
  }
  const front=(g,t,x,y,p)=>circle(g,t,x,y,p,true);

  // The ring of runes the hero stands in.
  function runes(g,t,x,y) {
    const turn=calm()?0:t*.6,{box}=pen(g);
    for(const [rx,width,colour] of [[42,3,'#d43a0c90'],[42,1,'#ffc25a'],[28,1,'#ff9a2ec0']]) {
      g.strokeStyle=colour;g.lineWidth=width;g.beginPath();g.ellipse(x,y,rx,rx*.42,0,0,tau);g.stroke();
    }
    for(let i=0;i<14;i++) {
      const a=i*tau/14+turn,px=x+Math.cos(a)*35,py=y+Math.sin(a)*35*.42;
      box(px-2,py,4,1,'#ffd75e');box(px+(i%2?-1:1),py-2,1,4,'#ffa726');
    }
  }
  // A star of sparks, `q` from 0 to 1 through its life.
  function burst(g,x,y,q) {
    const {box,line}=pen(g),long=12+16*q;
    g.save();g.globalAlpha*=1-q*q;
    for(let i=0;i<8;i++) {
      const a=i*tau/8+.3,r=long*(i%2?.55:1),c=Math.cos(a),s=Math.sin(a);
      line(x+c*3,y+s*3,x+c*r,y+s*r,i%2?'#f8700f':'#ffd75e',i%2?1:2);
    }
    const core=Math.round(7*(1-q));
    box(x-core,y-1,2*core,3,'#fff3b4');box(x-1,y-core,3,2*core,'#fff3b4');box(x-2,y-2,5,5,'#ffffff');
    g.restore();
  }
  // Under everyone, with the hero at `at`; `layer` puts a burst in front of the raider it strikes.
  function floor(view,g,t,at,p,enemies,layer) {
    const {reach,time}=arcane[38],still=calm();
    // Just after one of the coat's strikes, how far through the burst it is; otherwise 1 or more.
    const q=time-p.coat>=.99?(1-p.coatNext)/FLASH:1;
    g.save();g.globalAlpha*=power(p);
    runes(g,t,at.x,at.y);
    let n=0;
    for(const m of enemies) {
      if(!(m.hp>0)||gap(p,m)>reach)continue;
      const o=view.pos.get('m'+m.id)||m;
      if(q>=0&&q<1&&n<BURSTS&&!still) {
        const x=o.x+(at.x-o.x)*.25,y=o.y+(at.y-o.y)*.25-18;
        layer(o.y+1,()=>burst(g,x,y,q));
      }
      // One already burning has its flames from the view.
      if(!(m.burn>0))flame.burning(g,still?0:t+m.id*.13,o.x,o.y,0,!!monsters[m.kind].large);
      if(++n>=MOST)break;
    }
    g.restore();
  }
  VK.blaze={back,front,floor};
})();
