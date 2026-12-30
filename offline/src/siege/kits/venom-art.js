// The pictures of the two new battle skills of Ngũ Độc. Dev mode only. Smoke, bubbles, splashes, the
// ball of poison and the snake are from assets/venomfx.png; the other four creatures are small pixel
// art made here in its colours. Timing comes from `arcane`; the fog is read from the hero's own act.
(() => {
  const {art,pen,surface,arcane}=VK;
  const tau=2*Math.PI,clamp=n=>Math.max(0,Math.min(1,n));
  const calm=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const age=(t,e)=>Math.max(0,t-e.start);
  const GREEN='#d9ff00',VIOLET='#b454fa';
  // The rules measure a true circle, so it is drawn as one: the edge shows just what is covered.
  function ring(g,x,y,r,c,w,from=0,to=tau) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(x,y,Math.max(0,r),Math.max(0,r),0,from,to);g.stroke();
  }
  // Short green dashes round an edge, turned by `turn`.
  function dashes(g,x,y,r,turn,n) {
    for(let i=0;i<n;i++)ring(g,x,y,r,GREEN,2,turn+i*tau/n,turn+i*tau/n+tau/n*.35);
  }

  // Cells of venomfx.png: [left, top, width, height, pivot x, pivot y, frames].
  const cells={
    ball:[0,64,80,48,58,25,8],bubble:[960,64,16,16,8,8,8],
    smoke:[320,112,96,64,48,32,8],splash:[0,480,176,112,87,86,7]
  };
  // Frame `n` of a cell with its pivot on (x, y), `size` times its usual size.
  function cell(g,name,n,x,y,size=1) {
    const [left,top,w,h,u,v,frames]=cells[name],k=Math.max(0,Math.min(frames-1,Math.floor(n)));
    g.save();g.translate(x,y);g.scale(size,size);
    art.stamp(g,'venomfx',left+k*w,top,w,h,u,v,0,0);
    g.restore();
  }

  // ---- The creatures ----
  // Colours of the effect sheet: 1 outline, 2 to 4 violet dark to light, 5 to 8 poison green.
  const INK=[null,'#12041c','#420f68','#8b41c2','#b454fa','#74820d','#9ec800','#d9ff00','#f7fe8a'];
  // A small drawing made of parts, each laid over the last with a dark line round it.
  function drawing(w,h,paint) {
    const all=new Uint8Array(w*h);
    function part(fill) {
      const own=new Uint8Array(w*h);
      const dot=(x,y,c)=>{
        x=Math.round(x);y=Math.round(y);
        if(x>0&&y>0&&x<w-1&&y<h-1)own[y*w+x]=c;
      };
      const oval=(cx,cy,rx,ry,c)=>{
        for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++)
          if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1)dot(x,y,c);
      };
      // A limb through the points, `a` thick at its start and `b` at its end.
      const limb=(points,a,b,c)=>{
        for(let k=1;k<points.length;k++) {
          const [x,y]=points[k-1],[u,v]=points[k],n=Math.ceil(Math.hypot(u-x,v-y))||1;
          for(let i=0;i<=n;i++) {
            const q=(k-1+i/n)/(points.length-1),r=(a+(b-a)*q)/2;
            oval(x+(u-x)*i/n,y+(v-y)*i/n,Math.max(.6,r),Math.max(.6,r),c);
          }
        }
      };
      fill({dot,oval,limb});
      for(let i=0;i<own.length;i++)
        if(own[i])all[i]=own[i];
        else if(own[i-1]||own[i+1]||own[i-w]||own[i+w])all[i]=1;
    }
    paint(part);
    const g=surface(w,h);
    all.forEach((c,i)=>{if(c){g.fillStyle=INK[c];g.fillRect(i%w,Math.floor(i/w),1,1)}});
    return g.canvas;
  }
  const sides=[-1,1];

  // All seen from above and heading east, `f` the step of four. [width, height, pivot, painter]
  const bodies={
    // Two great claws in front, and the tail curled up to its sting.
    scorpion:[90,70,[47,39],(part,f)=>{
      const y=41,swing=[0,3,0,-3][f];
      for(const s of sides)for(let i=0;i<4;i++) {
        const x=36+i*6,d=i%2===(s>0?0:1)?swing:-swing;
        part(p=>p.limb([[x,y+s*6],[x-5+i*3+d,y+s*17],[x-10+i*5+d*1.5,y+s*23]],3,2,3));
      }
      for(const s of sides) {
        const open=f%2;
        part(p=>p.limb([[54,y+s*6],[61,y+s*16],[69,y+s*15]],6,5,3));
        part(p=>{p.oval(72,y+s*15,8,7,3);p.oval(71,y+s*15-2,5,3,4)});
        part(p=>p.limb([[76,y+s*19],[83,y+s*(19+open)],[87,y+s*13]],5,1,4));
        part(p=>p.limb([[78,y+s*11],[83,y+s*(9-open)],[86,y+s*(8-open)]],4,1,4));
      }
      part(p=>{
        p.oval(40,y,14,10,3);p.oval(39,y-3,9,4,4);
        for(const x of [34,40,46])p.limb([[x,y-7],[x,y+7]],1,1,2);
      });
      part(p=>{p.oval(54,y,8,9,3);p.oval(54,y-3,5,4,4);p.oval(59,y-3,1.5,1.5,7);p.oval(59,y+3,1.5,1.5,7)});
      const bob=f%2;
      [[29,0],[20,-1],[13,-7],[12,-17],[18,-25],[27,-28]].forEach(([x,v],i)=>
        part(p=>{p.oval(x,y+v-bob*(i>2),6.5-i*.4,6.5-i*.4,3);p.oval(x-1,y+v-2-bob*(i>2),3,2,4)}));
      part(p=>{p.oval(36,y-27-bob,6,5,6);p.oval(35,y-29-bob,3,2,8)});
      part(p=>p.limb([[40,y-26-bob],[46,y-22-bob],[47,y-15-bob]],4,1,7));
    }],
    // A long chain of segments that winds as it runs, a pair of bright legs on each.
    centipede:[98,44,[50,22],(part,f)=>{
      const y=22,turn=f*tau/4,bend=i=>y+Math.sin(i*.75-turn)*3.5;
      for(let i=0;i<10;i++)for(const s of sides) {
        const x=18+i*6.4,d=Math.sin(i*1.7-turn+(s>0?Math.PI:0))*3;
        part(p=>p.limb([[x,bend(i)+s*5],[x+d,bend(i)+s*11],[x-3+d*1.4,bend(i)+s*16]],2.5,1,7));
      }
      for(const s of sides)part(p=>p.limb([[16,bend(0)+s*2],[9,bend(0)+s*7],[2,bend(0)+s*8]],3,1,7));
      for(let i=0;i<10;i++)part(p=>{
        p.oval(18+i*6.4,bend(i),5,7,i%2?3:2);p.oval(17+i*6.4,bend(i)-2.5,3,2.5,i%2?4:3);
      });
      const h=bend(10);
      for(const s of sides) {
        part(p=>p.limb([[86,h+s*5],[91,h+s*13],[96,h+s*(15+f%2)]],2,1,8));
        part(p=>p.limb([[85,h+s*4],[92,h+s*6],[93,h+s*(2-f%2)]],4,1,7));
      }
      part(p=>{p.oval(83,h,7,8,6);p.oval(82,h-3,4,3,7);p.oval(86,h-3,1.5,1.5,1);p.oval(86,h+3,1.5,1.5,1)});
    }],
    // Eight long bent legs round a small head and a big marked belly.
    spider:[78,74,[40,37],(part,f)=>{
      const y=37,swing=[0,3,0,-3][f];
      // Knee and foot of each leg, front to back.
      const legs=[[[60,20],[74,24]],[[52,30],[60,34]],[[34,31],[24,34]],[[22,23],[6,29]]];
      for(const s of sides)legs.forEach(([[kx,ky],[x,v]],i)=>{
        const d=i%2===(s>0?0:1)?swing:-swing;
        part(p=>{p.limb([[46-i*3,y+s*4],[kx+d,y+s*ky],[x+d*1.5,y+s*v]],4,1.5,3);p.oval(kx+d,y+s*ky,1.5,1.5,4)});
      });
      part(p=>{p.oval(25,y,15,13,2);p.oval(23,y-4,9,5,3);p.oval(21,y,3,6,7);p.oval(28,y,3,2,7);p.oval(33,y,2,4,7)});
      for(const s of sides)part(p=>p.limb([[53,y+s*3],[59,y+s*4],[61,y+s*(1+f%2)]],3,1,8));
      part(p=>{
        p.oval(47,y,9,8,3);p.oval(46,y-3,5,3,4);
        for(const s of sides){p.oval(53,y+s*2.5,1.5,1.5,7);p.oval(50,y+s*5,1,1,7)}
      });
    }],
    // A broad warty back, bulging eyes and long hind legs that push it on. `f`: crouch, push, leap, land.
    toad:[76,64,[42,32],(part,f)=>{
      const y=32,s=[0,.6,1,.3][f];
      for(const k of sides) {
        const knee=[50-24*s,y+k*(24-3*s)],ankle=[30-19*s,y+k*(23-5*s)];
        for(const [u,v] of [[-9,5],[-10,0],[-7,-5]])
          part(p=>p.limb([ankle,[ankle[0]+u,ankle[1]+k*v]],2.5,1.5,7));
        part(p=>p.limb([knee,ankle],8,4,5));
        part(p=>{p.limb([[36,y+k*11],knee],12,8,6);p.oval(knee[0],knee[1],2,2,3)});
        for(const [u,v] of [[68,25],[70,20],[68,16]])part(p=>p.limb([[61,y+k*20],[u,y+k*v]],2.5,1.5,7));
        part(p=>p.limb([[48,y+k*12],[54,y+k*20],[62,y+k*20]],7,4,6));
      }
      part(p=>{p.oval(40,y,18,16,6);p.oval(39,y-4,12,8,7);p.limb([[25,y],[50,y]],2,2,5)});
      part(p=>{p.oval(55,y,11,13,6);p.oval(54,y-3,7,6,7);p.limb([[61,y-7],[65,y],[61,y+7]],1,1,5)});
      for(const [x,v,r] of [[31,-8,3],[42,-10,2],[33,7,2.5],[45,8,3],[27,1,2],[47,-3,1.5]])
        part(p=>{p.oval(x,y+v,r,r,3);p.oval(x-1,y+v-1,1,1,4)});
      for(const k of sides)part(p=>{p.oval(58,y+k*10,6,6,8);p.oval(60,y+k*10,1.8,3.5,1)});
    }]
  };
  const made={};
  const frames=name=>made[name]??=[0,1,2,3].map(f=>drawing(bodies[name][0],bodies[name][1],part=>bodies[name][3](part,f)));
  // The order they come in; the snake is the one the sheet already has.
  const five=['snake','scorpion','centipede','spider','toad'];
  // Creature `name` at step `f` with its middle on (x, y), heading `way`. One going west is mirrored
  // so that it stays the right way up.
  function creature(g,name,f,x,y,way,size=1) {
    g.save();g.translate(x,y);g.rotate(way);g.scale(size,Math.cos(way)<-.01?-size:size);
    if(name==='snake')art.stamp(g,'venomfx',40+f%8*128,176,88,64,46,29,0,0);
    else {
      const [,,[u,v]]=bodies[name];
      g.scale(.75,.75);g.drawImage(frames(name)[f%4],-u,-v);
    }
    g.restore();
  }

  // ---- Ngũ Độc Triều Tông ----
  const rite=arcane[32];
  // Seconds of a creature's run, of its bite, and of the splash it leaves.
  const RUN=.5,STAY=.4,SPLASH=.9;
  const arrives=n=>rite.delay+rite.every*n;
  const ENDS=arrives(rite.hits-1)+STAY;
  // Five sides, taken across from one another. `far` from the middle on that side.
  const side=n=>-Math.PI/2+n*2*tau/5;
  const toward=(x,y,n,far)=>({x:x+Math.cos(side(n))*far,y:y+Math.sin(side(n))*far});
  const STOP=32;

  // Under everyone: the edge of the circle from the cast on, and at each bite a splash and a puddle.
  function riteGround(g,t,e) {
    const still=calm(),a=age(t,e);
    if(e.type==='cast') {
      const show=Math.min(1,.4+a*6)*clamp((e.duration-a)/.35);
      g.globalAlpha=show*.7;ring(g,e.tx,e.ty,e.radius,VIOLET,1.5);
      dashes(g,e.tx,e.ty,e.radius,still?0:a*.8,10);
      return;
    }
    const {x,y}=toward(e.x,e.y,e.n,STOP-8),show=clamp((e.duration-a)/.35),{oval}=pen(g);
    g.globalAlpha=show*.75;
    oval(x,y,15,7,'#74820d');oval(x-2,y-1,9,4,'#9ec800');oval(x+14,y+5,4,2,'#74820d');oval(x-15,y-4,3,2,'#74820d');
    g.globalAlpha=show;
    if(!still&&a<.3)cell(g,'splash',a/.06,x,y+4,.55);
    // All within are struck: one quick ring says so.
    if(a<.25) {
      g.globalAlpha=(1-a/.25)*.8;
      ring(g,e.x,e.y,e.radius*(still?1:.4+.6*a/.25),GREEN,2);
    }
  }
  // Each runs in from the edge in time with its blow, bites, and is gone. They stand among the
  // characters, but never in front of the hero.
  function riteBeasts(view,g,t,e) {
    if(e.type!=='cast')return [];
    const still=calm(),a=age(t,e),list=[];
    five.forEach((name,n)=>{
      const hit=arrives(n),from=Math.max(0,hit-RUN);
      if(a<from||a>=hit+STAY)return;
      const q=clamp((a-from)/(hit-from)),late=a-hit;
      let far=still?STOP:e.radius+30+(STOP-e.radius-30)*q*q;
      if(!still&&late>0)far-=Math.sin(Math.min(1,late/.16)*Math.PI)*14;
      const at=toward(e.tx,e.ty,n,far);
      // The toad comes in two hops; the others run.
      const leap=name==='toad'&&!still&&late<0?Math.abs(Math.sin(q*tau)):0;
      const step=still?0:name==='toad'?(late>0?3:Math.floor(q*8)%4):Math.floor(t*16);
      // One that would cover the hero passes behind.
      const high=at.y-leap*14,covers=Math.abs(at.x-e.x)<44&&at.y>e.y-24&&high<e.y+56;
      list.push({y:covers?Math.min(at.y+6,e.y-1):at.y+6,draw() {
        g.save();
        g.globalAlpha=Math.min(1,.3+(a-from)*10)*clamp((STAY-late)/.2);
        pen(g).oval(at.x,at.y+9,17-leap*4,6-leap*2,'#17101a70');
        creature(g,name,step,at.x,high,side(n)+Math.PI);
        g.restore();
      }});
    });
    return list;
  }

  // ---- Độc Vụ Trận ----
  const fog=arcane[31];
  // It rises in the first moment and thins over the last second.
  const thick=a=>clamp(.25+a.age*2.5)*clamp(fog.lasts-a.age);
  // Low on the road, under everyone, so that those inside stay plain to see.
  function lie(g,t,a) {
    const still=calm(),{x,y,radius:r}=a,clock=still?0:t,show=thick(a),{glow}=pen(g);
    g.save();
    const base=g.globalAlpha*show;
    g.globalAlpha=base*.3;g.fillStyle='#420f68';g.beginPath();g.ellipse(x,y,r,r,0,0,tau);g.fill();
    g.globalAlpha=base;glow(x,y,r*.95,'#9ec80040');
    // Slow swirls of smoke, an inner ring turning against the outer one.
    for(let i=0;i<9;i++) {
      const outer=i>2,turn=i*tau/(outer?6:3)+clock*(outer?.22:-.34),far=r*(outer?.66:.28);
      g.globalAlpha=base*(outer?.42:.34);
      cell(g,'smoke',(clock*1.6+i*1.7)%4,x+Math.cos(turn)*far,y+Math.sin(turn)*far,.62);
    }
    // Bubbles that swell and burst, each on a spot of its own.
    // Small and pale beside those on the poisoned themselves.
    g.globalAlpha=base*.7;
    for(let i=0;i<10;i++) {
      const q=still?.4:(t*.7+i*.37)%1,turn=i*2.4,far=r*.86*Math.sqrt((i+.5)/10);
      cell(g,'bubble',q<.7?q/.7*4:4+(q-.7)/.3*4,x+Math.cos(turn)*far,y+Math.sin(turn)*far-q*5,.7);
    }
    // Its edge, plain to see.
    g.globalAlpha=base*.8;ring(g,x,y,r,VIOLET,2);
    g.globalAlpha=base*.35;ring(g,x,y,r-4,'#8b41c2',3);
    g.globalAlpha=base*.85;dashes(g,x,y,r,clock*.25,14);
    g.restore();
  }
  (VK.worn??=[]).push({
    on:p=>p.school===9&&!!p.spells?.some(a=>a.i===31),
    floor(view,g,t,at,p){for(const a of p.spells)if(a.i===31)lie(g,t,a)}
  });
  // Thúy Yên's picture puts frost on anything slowed. Poison is what slows these, so they get none;
  // a foe that is truly frozen still has its ice.
  const frost=VK.sectArt?.frost,chill=frost?.foe;
  if(chill)frost.foe=(g,t,x,y,m,h)=>{if(m.frozen>0||!(m.venom>0))chill(g,t,x,y,m,h)};
  // The ball of poison flies from the hand and bursts into smoke where the fog lies.
  const THROW=.16,BURST=.4;
  function lay(g,t,e) {
    const a=age(t,e),still=calm();
    if(!still&&a<THROW) {
      const q=a/THROW,x0=e.x+Math.cos(e.angle)*14,y0=e.y-18,u=x0+(e.tx-x0)*q,v=y0+(e.ty-y0)*q-Math.sin(q*Math.PI)*22;
      g.save();g.translate(u,v);g.rotate(Math.atan2(e.ty-y0,e.tx-x0));cell(g,'ball',t*24%8,0,0);g.restore();
      return;
    }
    const q=clamp((a-(still?0:THROW))/BURST);
    g.globalAlpha=(1-q)*(still?.5:.8);
    cell(g,'smoke',still?2:2+q*5,e.tx,e.ty-6,still?1:.9+q*.6);
  }

  (VK.spellArt??={})[31]={
    duration:e=>e.type==='cast'?THROW+BURST:0,
    draw:(view,g,t,e)=>lay(g,t,e)
  };
  VK.spellArt[32]={
    duration:e=>e.type==='cast'?ENDS:e.type==='blow'?SPLASH:0,
    ground:(view,g,t,e)=>riteGround(g,t,e),
    pieces:riteBeasts
  };

  // ---- Icons ----
  function card(back,light,paint) {
    const g=surface(64,64);
    g.fillStyle=back;g.fillRect(0,0,64,64);
    pen(g).glow(32,34,36,light);
    if(art.has('venomfx'))paint(g);
    return g.canvas;
  }
  Object.assign(VK.arcaneIcons??={},{31:'mist',32:'homage'});
  VK.spellIcons??={};
  // A bank of fog on its ring, bubbles coming up.
  VK.spellIcons.mist=()=>card('#10200c','#9ec80080',g=>{
    g.strokeStyle=VIOLET;g.lineWidth=2;g.beginPath();g.ellipse(32,44,29,16,0,0,tau);g.stroke();
    for(const [n,x,y] of [[1,20,28],[2,45,30],[0,32,44]])cell(g,'smoke',n,x,y,.68);
    for(const [n,x,y,size] of [[2,14,48,1],[4,52,46,1.2],[1,32,13,1],[3,47,11,.9]])cell(g,'bubble',n,x,y,size);
  });
  // The five of them, all turned to the middle.
  VK.spellIcons.homage=()=>card('#240c34','#b454fac0',g=>{
    pen(g).oval(32,33,7,5,'#9ec800');pen(g).oval(31,32,4,3,'#d9ff00');
    five.forEach((name,n)=>{
      const {x,y}=toward(32,33,n,21);
      creature(g,name,0,x,y,side(n)+Math.PI,.46);
    });
  });
})();
