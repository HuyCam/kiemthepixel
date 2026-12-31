// Effects of the heavenly spear, all PixelLab art. The war cry and the star streak are in
// assets/heaven.png, the dragon ring and the bell in guard.png, the thunder dragon, the
// spear of light, its lightning and the skill icons in kingfx.png.
(() => {
  const {pen,art}=VK;
  const tau=2*Math.PI;
  // The spear of light, tip at (x, 0) and pointing along +x; nothing shows left of `from`.
  // Frames 0 to 2 blaze, 3 to 8 break up from the tail.
  function spear(g,frame,x,from) {
    const cut=Math.max(0,Math.ceil(69-(x-from)/.75));
    if(cut<69)art.stamp(g,'kingfx',frame*69+cut,552,69-cut,28,69-cut,14,x,0);
  }
  // A star of light bursting around (x, 0): whole, hollow, then shards (frames 0 to 8).
  const flash=(g,frame,x)=>art.stamp(g,'kingfx',frame*64,580,64,64,32,32,x,0);
  const lasts=[1.3,0,.95,0,1.25,1.6,1.8];
  // Marks on the ground, under the characters. A frame's clock can run a moment
  // behind the cast, so ages never go below zero.
  function ground(g,t,e) {
    const k=e.i-4,age=Math.max(0,t-e.start),f=age/e.duration,{glow}=pen(g),open=Math.min(1,age*5);
    g.save();g.globalAlpha=1-f*f;
    if(k===0) {
      // Two gold rings; light sweeps round the eight trigrams between them.
      glow(e.x,e.y,98*open,'#ffb52e70');g.translate(e.x,e.y);g.scale(open,open);
      art.stamp(g,'heaven',0,240,216,136,107.5,67,0,0);
      g.beginPath();
      for(const a of [t*5,t*5+Math.PI]){g.moveTo(0,0);for(let i=0;i<5;i++)g.lineTo(Math.cos(a+i*.35)*120,Math.sin(a+i*.35)*70)}
      g.clip();art.stamp(g,'heaven',216,240,216,136,107.5,67,0,0);
    } else if(k===5) {
      // A dragon circles the ring; light runs down its body from head to tail.
      const n=Math.floor(age*10)%8;
      glow(e.x,e.y,98*open,'#5ea8ff50');g.translate(e.x,e.y);g.scale(open,open);
      art.stamp(g,'guard',n%4*200,Math.floor(n/4)*134,200,134,99,70,0,0);
    } else if(k===6) {
      glow(e.x,e.y,120*open,'#ffb52e60');
    } else if(k===4) {
      // The thunder dragon coils round the hero; light runs along its body.
      const n=Math.floor(age*14)%8;
      glow(e.x,e.y,110*open,'#ffc23a60');g.translate(e.x,e.y);g.scale(open,open);
      art.stamp(g,'kingfx',n%4*224,64+Math.floor(n/4)*164,224,164,118,85,0,0);
    }
    g.restore();
  }
  function draw(g,t,e) {
    const k=e.i-4,age=Math.max(0,t-e.start),f=age/e.duration,{glow}=pen(g),x=e.x,y=e.y-14;
    g.save();g.globalAlpha=1-f*f;
    if(k===2) {
      // Chasing stars: with every blow the moon rides the tip of a new streak of light.
      glow(x+Math.cos(e.angle)*50,y+Math.sin(e.angle)*50,48,'#ffc93a70');
      for(let i=0;i<5;i++) {
        const own=age-i*.15;
        if(own<0||own>.26)continue;
        const shown=Math.max(8,Math.round(160*Math.min(1,own/.07)));
        g.save();g.globalAlpha=1-Math.max(0,own-.1)/.16;
        g.translate(x,y);g.rotate(e.angle+[0,-.3,.26,-.14,.12][i]);
        art.stamp(g,'heaven',160-shown,160,shown,80,-8,39,0,0);g.restore();
      }
    } else if(k===4) {
      // Thunder dragon: ten blows to all sides, a spear of light and a bolt from heaven each.
      for(let i=0;i<10;i++) {
        const own=age-i*.1;
        if(own<0||own>.36)continue;
        const a=e.angle+i*2.4,u=Math.cos(a)*88,v=Math.sin(a)*60+8,far=Math.hypot(u,v);
        const frame=own<.18?Math.floor(own/.06):Math.min(8,3+Math.floor((own-.18)/.03));
        g.globalAlpha=1;g.save();g.translate(x,y);g.rotate(Math.atan2(v,u));
        spear(g,frame,Math.max(24,far*Math.min(1,own/.07)),12);g.restore();
        if(own<.05)continue;
        const bolt=Math.min(5,Math.floor((own-.05)*20));
        g.globalAlpha=1-bolt/6;glow(x+u,y+v,30,'#9fd4ff90');
        g.globalAlpha=1;art.stamp(g,'kingfx',bolt*80,392,80,160,39,146,x+u,y+v,i%2);
      }
    } else if(k===5) {
      // Feathers of light rise around the ring and draw in.
      const show=g.globalAlpha;
      for(let i=0;i<7;i++) {
        const a=i*tau/7+t,q=(age*.9+i*3%7/7)%1;
        g.globalAlpha=show*Math.min(1,q*6,(1-q)*3);
        art.stamp(g,'kingfx',640,552,26,28,13,26,x+Math.cos(a)*78*(1-q*.3),e.y+Math.sin(a)*48*(1-q*.3)-q*58,i%2);
      }
    }
    g.restore();
  }
  // War spirit: a golden heavenly king rises behind the hero. He stands among the
  // characters, so whoever is nearer hides him.
  function spirit(g,t,e) {
    const age=Math.max(0,t-e.start),f=Math.min(.999,age/e.duration);
    g.save();g.globalAlpha=.9*Math.min(1,age*6)*(1-Math.max(0,f-.72)/.28);
    art.stamp(g,'heaven',Math.floor(f*9)*128,0,128,160,66,158,e.x,e.y+3+24*(1-Math.min(1,age/.3))**2);
    g.restore();
  }
  // Pillars of light shoot up one after another around the ring. Each has its own depth.
  const pillars=(g,t,e)=>Array.from({length:10},(_,i)=>{
    const a=(i+.5)*tau/10,x=e.x+Math.cos(a)*74,y=e.y+Math.sin(a)*43;
    return {y,draw() {
      const own=t-e.start-.08-i*7%10*.045,f=own/.7;
      if(f<0||f>=1)return;
      const cut=Math.round(88*(1-Math.min(1,own/.12)));
      g.save();g.globalAlpha=1-f*f;art.stamp(g,'heaven',0,376+cut,32,96-cut,16,91-cut,x,y);g.restore();
    }};
  });
  // Sparks climb without end: the sheet scrolls up and fades at its head and foot.
  function sparks(g,t,x,y,at,rate,power) {
    const shift=Math.floor(t*rate)%104;
    for(let i=0;i<13;i++) {
      const v=i*8,from=(v+shift)%104,first=Math.min(8,104-from);
      g.globalAlpha=power*Math.min(1,(v+4)/28,(108-v)/20);
      art.stamp(g,'heaven',at,378+from,96,first,48,104-v,x,y+2);
      if(first<8)art.stamp(g,'heaven',at,378,96,8-first,48,104-v-first,x,y+2);
    }
  }
  // Cells of army.png by view: width, height, top and the pivot under the feet.
  const views={
    side:[[144,112,0,72,101],[96,80,112,44,74]],
    up:[[96,128,192,46,122],[80,96,448,39,85]],
    down:[[96,128,320,47,121],[80,96,544,38,90]]
  };
  // The golden army, one entry per soldier, each at its own depth and with two ghosts
  // behind. It fades in behind the hero and out at the end of its reach.
  const host=(g,t,e)=>VK.army.map((s,j)=>{
    const age=Math.max(0,t-e.start),run=VK.ranAt(s,age),c=Math.cos(e.angle),n=Math.sin(e.angle),left=c<0;
    // The soldiers show their backs going up and their faces coming down.
    const view=Math.abs(n)<=Math.abs(c)?'side':n<0?'up':'down',flip=view==='side'?left:j%2>0;
    // Lanes keep their side of the screen when the charge turns left.
    const lane=left?-s.lane:s.lane,at=d=>[e.x+c*d-n*lane,e.y+n*d+c*lane];
    return {y:at(run)[1],draw() {
      const [w,h,sy,u,v]=views[view][s.horse?0:1];
      const power=Math.min(1,age*6)*Math.max(0,Math.min(1,(VK.heaven[6].reach+45-run)/60));
      if(!power)return;
      const frame=Math.floor(age*(s.horse?15:17)+j*3)%8;
      g.save();
      for(const [back,a] of [[30,.14],[15,.28],[0,.96]]) {
        const [x,y]=at(run-back);
        g.globalAlpha=power*a;art.stamp(g,'army',frame*w,sy,w,h,u,v,x,y,flip);
      }
      g.restore();
    }};
  });
  const zeal=u=>u.zeal>0?Math.min(1,u.zeal):0;
  // Behind a hero with the war cry: faint wisps and half of the sparks.
  function back(g,t,x,y,u) {
    const power=zeal(u);if(!power)return;
    g.save();g.globalAlpha=power*(.34+.12*Math.sin(t*3));
    art.stamp(g,'heaven',224,376,96,112,48,104,x,y+2,Math.floor(t*1.5)%2);
    sparks(g,t,x,y,32,30,power*.9);g.restore();
  }
  // A bell of light drops over everyone the march protects, then stays as a faint shell
  // that flares up when a blow lands on it.
  function bell(g,t,x,y,u) {
    const age=Math.max(0,VK.heaven[5].time-u.march),fall=70*(1-Math.min(1,age/.22))**2;
    const bright=Math.max(0,1-Math.max(0,age-.9)/.5),struck=u.hit>0?.35:0;
    const power=Math.min(1,age*7,u.march*2)*Math.min(1,.3+.7*bright+struck);
    g.save();g.globalAlpha=power;art.stamp(g,'guard',800,0,112,144,56,134,x,y+6-fall);
    // A gleam slides down it.
    const at=Math.floor(t*90)%260,h=Math.min(14,144-at);
    if(h>0){g.globalAlpha=Math.min(1,power*1.6);art.stamp(g,'guard',800,at,112,h,56,134-at,x,y+6-fall)}
    g.restore();
  }
  // Passing effects on a hero's own feet and shoulders.
  function buffs(g,t,x,y,u) {
    if(u.zeal>0){g.save();sparks(g,t,x,y,128,44,zeal(u));g.restore()}
    if(u.march>0&&u.hp>0)bell(g,t,x,y,u);
  }
  // The basic attack, along +x from the chest; `f` runs from 0 to 1. Sparks gather, the
  // spear of light shoots out, bursts at the foe and breaks up. Both halves mirror each
  // other, so it needs no flip when it points left.
  function thrust(g,f) {
    f=Math.max(0,Math.min(.999,f));
    if(f<.22)flash(g,5-Math.floor(f/.22*4),16);
    else if(f<.5) {
      const k=(f-.22)/.28;
      spear(g,Math.floor(k*3),26+34*Math.min(1,k*2),4);
    } else {
      // The burst holds for a moment, then all of it scatters.
      const beat=Math.floor(f<.76?(f-.5)/.26*3:3+(f-.76)/.24*3);
      spear(g,3+beat,60,4);flash(g,beat,50);
    }
  }
  VK.king={thrust,ground,draw,spirit,pillars,host,back,buffs,lasts};
})();
