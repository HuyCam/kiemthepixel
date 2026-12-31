// Where a skill meets a raider: a burst on every foe a blow of Thương Thiên Vương, Thương Thiên
// Nhẫn, Thiếu Lâm or Ngũ Độc strikes. Looks only: read from the `damage` events, which name the foe
// and the skill in dev mode. The stars, the lightning, the fire, the monk's star and the poison
// splashes are PixelLab art of their skills; the light, the sparks, the chips and the droplets are
// code. Dev mode only.
//
// Not here, because they have hits of their own: Liệt Hỏa Phần Tâm (37), Xích Diễm Hộ Thể (38,
// blaze.js), Thương Thiên Kiếm Vũ (96, kits/flame-art.js), Thất Tinh La Sát Côn (40) and the poison
// ball of a Ngũ Độc basic attack.
(() => {
  const {art,pen,surface}=VK,tau=2*Math.PI;
  const GOLD=['#fff8d8','#ffe07a','#ffb52e','#b8640f'],FIRE=['#fff3b4','#ffd75e','#f8700f','#8f1a0a'],BOLT=['#ffffff','#bfeaff','#3fa8ff','#1d5fd0'];
  const AMBER=['#fffdf0','#ffe07a','#e8a020','#8a4a08'],ACID=['#f4ffb0','#b6f04a','#6cbc22','#5a2088'];
  // What a blow looks like, by discipline and skill id; `burst` is the exploding fire lotus.
  // `art`: its sprite. `size`: against the sprite's own. `last`: seconds. `sparks`: how many fly off.
  const star={art:'star',tones:GOLD,light:'#ffc23ac0'},flame={art:'flame',tones:FIRE,light:'#ff8a2ac0'};
  const monk={art:'monkstar',tones:AMBER,light:'#ffe08ac0'},acid={art:'venomhit',tones:ACID,light:'#b6f04a90'};
  const looks={
    1:{0:{...star,size:.45,last:.24,sparks:4,wait:()=>.13},
      6:{...star,size:.52,last:.26,sparks:6,slash:true},
      8:{art:'bolt',tones:BOLT,light:'#8fdcffc0',size:.62,last:.24,sparks:5},
      10:{...star,size:.58,last:.3,sparks:6,dust:true}},
    3:{0:{...flame,size:.6,last:.28,sparks:4,wait:()=>.13},
      1:{...flame,size:.75,last:.34,sparks:7,wait:d=>.08+Math.max(0,d-20)/13*.035},
      2:{...flame,size:.7,last:.45,sparks:4,rise:true},
      burst:{art:'blast',tones:FIRE,light:'#ff8a2ac0',size:.5,last:.42,sparks:6}},
    6:{0:{...monk,size:.42,last:.26,chips:3,shock:true,wait:()=>.11},
      42:{...monk,size:.62,last:.32,wide:true,dust:true,stones:true},
      92:{...monk,size:.36,last:.3,crisp:true,out:true,dust:true}},
    9:{70:{...acid,size:.5,last:.3,crown:true,drops:4},
      72:{...acid,size:.52,last:.32,drip:true,smoke:true},
      32:{...acid,size:.38,last:.26,drops:3},
      cobra:{...acid,art:'venomsplash',size:.58,last:.34,fangs:true,drops:4},
      echo:{art:'pinch',tones:ACID,light:'#b266e0a0',size:.3,last:.18,pinch:true}}
  };
  // `wait`: seconds until the picture of the skill has come as far as the foe, here the spear
  // of a basic attack and the wall of fire of `wave` in view.js. The blow itself fell with the cast.
  // At most this many at once; blows of one moment closer together than `NEAR` share a burst.
  const MOST=28,NEAR=20,MOMENT=.07;
  const noise=(i,k=0)=>{const s=Math.sin(i*127.1+k*311.7)*43758.5453;return s-Math.floor(s)};
  const calm=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // One soft light a colour, painted once.
  const lights=new Map();
  function shine(g,c,x,y,r,alpha) {
    let made=lights.get(c);
    if(!made){const s=surface(64,64);pen(s).glow(32,32,32,c);lights.set(c,made=s.canvas)}
    const was=g.globalAlpha,mode=g.globalCompositeOperation;
    g.globalAlpha=was*alpha;g.globalCompositeOperation='lighter';
    g.drawImage(made,x-r,y-r,2*r,2*r);
    g.globalAlpha=was;g.globalCompositeOperation=mode;
  }
  // The sprites, with their middle on (0, 0); `q` runs from 0 to 1.
  const sprites={
    star(g,q){art.stamp(g,'kingfx',Math.min(6,Math.floor(q*7))*64,580,64,64,32,32,0,0)},
    flame(g,q) {
      // The star at the dragon's jaws in its thrust, without the tail on its left.
      const [n,left,u]=[[5,64,28],[6,64,27],[7,64,28],[8,60,31],[9,60,33]][Math.min(4,Math.floor(q*5))];
      art.stamp(g,'flamefx',n*120+left,64,120-left,72,u,37,0,0);
    },
    bolt(g,q){if(art.has('stormfx'))art.stamp(g,'stormfx',Math.min(5,Math.floor(q*6))*48,283,48,48,24,24,0,0);else sprites.star(g,q)},
    blast(g,q){art.stamp(g,'skyspear',Math.min(7,Math.floor(q*8))*160,224,160,128,77,92,0,0)},
    monkstar(g,q) {
      const s=.7+.5*Math.sin(Math.min(1,q*1.4)*Math.PI);
      g.scale(s,s);art.stamp(g,'monkfx',130,1433,48,48,24,24,0,0);
    },
    venomhit(g,q){art.stamp(g,'venomfx',Math.min(4,Math.floor(q*5))*64,112,64,64,32,31,0,0)},
    venomsplash(g,q){art.stamp(g,'venomfx',Math.min(6,Math.floor(q*7))*176,480,176,112,87,86,0,0)},
    pinch(){}
  };

  // What a view shows: those told and not yet drawn, and those on the field.
  const shown=new WeakMap();
  const of=view=>{let s=shown.get(view);if(!s)shown.set(view,s={told:[],live:[],n32:new Map()});return s};
  function event(view,e) {
    const s=of(view);
    // The palm's landing, so dust can fly out from its middle.
    if(e.type==='blow'&&e.i===92){s.palm={x:e.x,y:e.y};return}
    if(e.type!=='damage'||e.foe===undefined||e.ally||e.player)return;
    // Slow poison and the walking mark never burst. An echo is the effigy's own hit.
    if(e.kind&&e.kind!=='echo')return;
    if(s.told.length<4*MOST)s.told.push({foe:e.foe,via:e.via,x:e.x,y:e.y,crit:e.crit,start:performance.now()/1000});
  }
  function take(view,s,hero,t) {
    s.live=s.live.filter(h=>h.start+h.look.last>t);
    for(const h of s.told) {
      let look=looks[hero.school]?.[h.via];
      if(hero.school===9&&h.via===32) {
        const prev=s.n32.get(h.foe),n=prev&&h.start-prev.t<1.2?prev.n+1:1;
        s.n32.set(h.foe,{n,t:h.start});
        if(n>=5)look=looks[9].cobra;
      }
      if(!look||s.live.length>=MOST||h.start+look.last<=t)continue;
      if(s.live.some(o=>h.start-o.told<MOMENT&&o.look===look&&Math.abs(o.x-h.x)<NEAR&&Math.abs(o.y-h.y)<NEAR))continue;
      // The next blow of a flurry takes the place of the last one, so that the raider stays in sight.
      s.live=s.live.filter(o=>o.foe!==h.foe||o.via!==h.via);
      const at=view.pos.get('me')||hero;
      const from=look.out&&s.palm?s.palm:at;
      s.live.push({...h,told:h.start,start:h.start+(look.wait?.(Math.hypot(h.x-at.x,h.y-at.y))||0),look,
        seed:h.foe*7+Math.floor(h.start*50)%97,angle:Math.atan2(h.y-from.y,h.x-from.x)});
    }
    s.told.length=0;
  }
  function paint(g,h,t,tall,still) {
    const {look,seed,angle}=h,q=(t-h.start)/look.last,{box}=pen(g);
    // Not there yet, or a frame's clock behind the event.
    if(q<0||q>=1)return;
    // Large foes get large bursts.
    const size=look.size*(h.crit?1.3:1)*Math.min(1.8,Math.max(1,tall/42)),{x}=h,y=h.y-tall*.45;
    if(look.pinch) {
      shine(g,look.light,x,y,16*size,.7*(1-q));
      const r=14*size*(1-q);
      g.strokeStyle='#b6f04a';g.lineWidth=1.5;g.beginPath();g.ellipse(x,y,Math.max(0,r),Math.max(0,r*.7),0,0,tau);g.stroke();
      if(q<.25){const n=Math.round(5*size);box(x-n,y-1,2*n,2,'#e8c8ff');box(x-1,y-n,2,2*n,'#e8c8ff')}
      return;
    }
    if(look.rise)art.fire(g,x,h.y+2,.15+.85*q,seed%2>0,true);
    if(look.dust&&!still)for(let i=0;i<5;i++) {
      const way=look.out?Math.cos(angle+(noise(seed+i,5)-.5)*1.2):(i%2?1:-1);
      const w=q<.4?4:q<.7?3:2;
      box(x+way*(5+(8+14*noise(seed+i,5))*q),h.y-1-6*q*noise(seed+i,6),w,w-1,q<.5?'#e6cf9ccc':'#cbb07e80');
    }
    if(look.stones&&!still)for(let i=0;i<4;i++) {
      const way=i%2?1:-1,up=Math.sin(Math.min(1,q*1.6)*Math.PI)*10;
      box(x+way*(4+10*q+noise(seed+i,7)*6),h.y-2-up,2,2,q<.6?'#c4a46a':'#8a7040');
    }
    shine(g,look.light,x,y,(look.crisp?18:28)*size,(look.crisp?.45:.6)*(1-q));
    g.save();g.translate(x,y);
    if(look.art!=='blast'&&look.art!=='monkstar'&&look.art!=='venomhit'&&look.art!=='venomsplash')
      g.rotate(Math.floor(noise(seed)*8)*tau/8);
    if(look.wide)g.scale(size*1.35,size*.72);
    else if(look.art==='venomsplash')g.scale(size*.42,size*.42);
    else g.scale(size,size);
    sprites[look.art](g,q);g.restore();
    // The first moment is white: this is what makes it feel like a blow.
    if(q<.25){const r=Math.round((look.crisp?6:8)*size);box(x-r,y-1,2*r,2,'#fff');box(x-1,y-r,2,2*r,'#fff')}
    if(look.slash&&q<.5) {
      // The cut of the crescent, across the way of the spear.
      const a=angle+(seed%2?.9:-.9),far=26*size*(.5+q);
      for(let i=-6;i<=6;i++)box(x+Math.cos(a)*far*i/6,y+Math.sin(a)*far*i/6,Math.abs(i)<4?3:2,2,look.tones[Math.abs(i)<3?0:1]);
    }
    if(look.shock&&q<.45) {
      const far=18*size*(.4+q);
      for(let i=-5;i<=5;i++)box(x+Math.cos(angle)*far*i/5,y+Math.sin(angle)*far*i/5*.35,Math.abs(i)<3?3:2,2,look.tones[Math.abs(i)<2?0:1]);
    }
    if(look.fangs&&q<.4) {
      for(const side of [-1,1]) {
        const a=angle+side*.35,far=16*size;
        for(let i=0;i<5;i++)box(x+Math.cos(a)*far*i/5,y-4+Math.sin(a)*far*i/5,2,2,i<2?'#fffef4':'#e8f8a0');
      }
    }
    if(still)return;
    if(look.chips) {
      for(let i=0;i<look.chips;i++) {
        const d=angle+(noise(seed+i,2)-.5)*.8,far=(8+18*noise(seed+i,3))*size*(1-(1-q)**2);
        box(x+Math.cos(d)*far,y+Math.sin(d)*far*.5-6*q+14*q*q,2,2,look.tones[q<.4?0:q<.7?1:2]);
      }
      return;
    }
    if(look.drops) {
      for(let i=0;i<look.drops;i++) {
        const d=angle+(noise(seed+i,2)-.5)*1.4,far=(8+22*noise(seed+i,3))*size*(1-(1-q)**2);
        const dx=x+Math.cos(d)*far,dy=y+Math.sin(d)*far*.55-12*q+28*q*q;
        if(art.has('venomfx'))art.stamp(g,'venomfx',904,64,5,9,2,4,dx,dy);
        else box(dx,dy,2,3,look.tones[q<.5?1:2]);
      }
      if(look.smoke&&art.has('venomfx')) {
        g.globalAlpha=.7*(1-q);
        art.stamp(g,'venomfx',320+Math.min(7,Math.floor(q*8))*96,112,96,64,48,32,x,y-10-8*q);
        g.globalAlpha=1;
      }
      return;
    }
    if(look.crown||look.drip) {
      if(look.drip)for(let i=0;i<4;i++) {
        const dx=x+(i-1.5)*5*size,dy=y-6+22*q*q+i*2;
        box(dx,dy,2,3,look.tones[q<.4?0:1]);
      }
      return;
    }
    // Sparks fly on the way the blow went, and fall.
    for(let i=0;i<(look.sparks||0);i++) {
      const d=angle+(noise(seed+i,2)-.5)*2.2,far=(10+30*noise(seed+i,3))*size*(1-(1-q)**2),w=q<.5?2:1;
      box(x+Math.cos(d)*far,y+Math.sin(d)*far*.8-10*q+22*q*q,w+1,w,look.tones[q<.35?0:q<.6?1:q<.8?2:3]);
    }
  }
  // Over the characters and their effects. A burst stays on its foe while that lives.
  function draw(view,g,t,hero,enemies) {
    const s=shown.get(view);
    if(!s||!s.told.length&&!s.live.length)return;
    take(view,s,hero,t);
    if(!s.live.length)return;
    const foes=new Map(),still=calm();
    for(const h of s.live)foes.set(h.foe,null);
    for(const m of enemies)if(foes.has(m.id))foes.set(m.id,m);
    for(const h of s.live) {
      const m=foes.get(h.foe),at=m?.hp>0&&view.pos.get('m'+m.id);
      if(at){h.x=at.x;h.y=at.y}
      if(m)h.tall=art.pose[m.kind]?.[0];
      g.save();paint(g,h,t,h.tall||31,still);g.restore();
    }
  }
  VK.hits={event,draw,looks,MOST,count:view=>shown.get(view)?.live.length||0,
    live:view=>shown.get(view)?.live||[]};
})();
