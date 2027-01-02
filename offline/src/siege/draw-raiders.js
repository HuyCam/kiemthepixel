// The common raiders in their own art, dev mode only: Sơn Tặc, Phi Tặc, Phá Thành Binh, Thuẫn Tặc,
// Cung Tặc and Chiến Cổ Binh. A sheet
// is 4 x 2 frames of 48 x 48: two runs, the blow and the fall, facing left, a costume a row. The
// runner has four runs and six columns. The bandit has six runs and twelve columns. Looks
// only: everything here is read from the raider. Without the sheets the tinted brigand stays.
(() => {
  const {art,surface,pen,monsters}=VK;
  const round=Math.round,CELL=48,FOOT=[24,46];
  // `scale`: world units a sheet pixel, .75 as for the heroes; the breaker is drawn larger so that
  // he still towers. `step`: milliseconds a running frame. `rows`: the costumes in use; the
  // breaker's second one wears horns, and the shield guard's has a closed visored helmet that looks
  // Western. The art style forbids both. `tall`: for the health bar and
  // for clicking; above 36 is what makes the breaker broad. `run`: running frames, two unless
  // given. `stride`: world units of ground a frame, for a run that keeps step with the raider's
  // speed, slowed or not; without it the frames change by the clock.
  const looks={
    bandit:{sheet:'raiderBandit',scale:.75,run:6,stride:8.5,columns:12,rows:2,tall:29},
    runner:{sheet:'raiderRunner',scale:.75,run:4,stride:13,rows:2,tall:27},
    breaker:{sheet:'raiderBreaker',scale:1,step:175,rows:1,tall:37},
    'shield-guard':{sheet:'raiderShield',scale:.75,step:155,rows:1,tall:31},
    'archer-raider':{sheet:'raiderArcher',scale:.75,step:135,rows:2,tall:30},
    drummer:{sheet:'raiderDrummer',scale:.75,step:145,rows:2,tall:30}
  };
  // Seconds: how long the blow is held, and how long the fallen lie before and while fading.
  const HOLD=.3,LIE=1.2,FADE=.4,MOST=150;
  // Which costume raider `id` wears, scattered so that neighbours and roads do not match up.
  const costume=(id,rows)=>(Math.imul(id,2654435761)>>>29)%rows;

  // What the picture remembers of a raider, to see the moment of its blow.
  const memory=new WeakMap();
  // Whether raider `u` has just struck. At a hero or a soldier the blow falls as the wind-up ends;
  // at a gate or the Hall it falls as the wait for the next one starts anew.
  function striking(u) {
    let m=memory.get(u);
    if(!m)memory.set(u,m={cd:u.cd,charge:u.charge,sieging:u.sieging,from:-9});
    else {
      const stopped=u.stun>0||u.held>0||u.frozen>0;
      if(!stopped&&(m.charge>0&&!(u.charge>0)&&u.cd>.6||m.sieging&&u.sieging&&u.cd>m.cd+.5))m.from=u.cd;
      // A later wait has begun: that blow is over.
      else if(u.cd>m.cd+1e-6)m.from=-9;
      m.cd=u.cd;m.charge=u.charge;m.sieging=u.sieging;
    }
    return !(u.charge>0)&&u.cd>m.from-HOLD&&u.cd<=m.from;
  }

  const runs=look=>look.run||2,columns=look=>look.columns??(runs(look)+2);
  // The ground raider `u` has covered since first drawn. A jump is a move, not a run.
  const trail=new WeakMap();
  function covered(u) {
    let m=trail.get(u);
    if(!m)trail.set(u,m={x:u.x,y:u.y,far:0});
    else {
      const d=Math.hypot(u.x-m.x,u.y-m.y);
      if(d<40)m.far+=d;
      m.x=u.x;m.y=u.y;
    }
    return m.far;
  }

  // Columns 6–9: ready, wind-up, impact and recovery. Read the same cooldown
  // as striking(), including the short warning before a gate or Hall blow.
  function banditPose(u,struck,run) {
    if(u.stun>0||u.held>0||u.frozen>0)return 6;
    if(struck)return memory.get(u).from-u.cd<HOLD/2-1e-6?8:9;
    if(u.charge>0||u.sieging&&u.cd<=.3)return 7;
    return u.moving?run:6;
  }

  function blit(g,sheet,look,column,row,x,y,flip) {
    // The mirrored sheet holds the same cells in the opposite order.
    const sx=(flip?columns(look)-1-column:column)*CELL,k=look.scale;
    g.drawImage(flip?sheet.mirror:sheet.image,sx,row*CELL,CELL,CELL,
      x-(flip?CELL-FOOT[0]:FOOT[0])*k,y-FOOT[1]*k,CELL*k,CELL*k);
  }
  function register() {
    const sheets={};
    for(const [kind,look] of Object.entries(looks)) {
      art.sheet(look.sheet,{[look.sheet]:[0,0,columns(look)*CELL,2*CELL]});
      art.pose[kind]=[look.tall];
    }
    // One mirrored copy a sheet, made at the first use.
    function sheetOf(look) {
      let s=sheets[look.sheet];
      if(s)return s;
      const image=art.image(look.sheet),m=surface(image.width,image.height);
      m.translate(image.width,0);m.scale(-1,1);m.drawImage(image,0,0);
      return sheets[look.sheet]={image,mirror:m.canvas};
    }
    // Who was drawn in the last picture, and in each battle those who have fallen.
    const drawn=new Map(),battles=new WeakMap();
    const fallen=siege=>{let list=battles.get(siege);if(!list)battles.set(siege,list=[]);return list};

    const tinted=VK.siegeArt.raider;
    // One call to the canvas a raider, from a sheet: there may be hundreds.
    VK.siegeArt.raider=(view,g,key,u,t,x,y)=>{
      const offset=VK.heavenly?.offset(u);
      if(offset){x+=offset.x;y+=offset.y}
      const look=looks[u.kind];
      if(!look)return tinted(view,g,key,u,t,x,y);
      // A map without a battle has no Hall.
      const hall=view.siege?.hall;
      let face=u.face||1;
      if(u.sieging&&hall&&Math.abs(hall.x-u.x)>12)face=hall.x>u.x?1:-1;
      // The sheet faces left.
      const flip=face>0,row=costume(u.id,look.rows),struck=striking(u);
      // An archer holds his shot while he draws and just after he looses; a drummer strikes no blow,
      // and shows his sticks down for a moment at each beat.
      const blow=u.kind==='drummer'?u.beat>monsters.drummer.drum.every-HOLD:struck||u.nock>0||u.loosed>0;
      // Each id starts its steps at its own point of the cycle, so no wave marches in step.
      const n=runs(look),far=look.stride?covered(u)/look.stride:t*1000/look.step;
      const run=Math.floor(far+u.id*1.236)%n;
      const column=u.kind==='bandit'?banditPose(u,struck,run):blow?n:u.moving?run:0;
      if(u.kind==='runner'&&u.moving) {
        // Dust kicked up behind, three puffs that drift and shrink.
        const {box}=brushOf(g);
        for(let i=0;i<3;i++) {
          const q=(t*3+u.id*.37+i/3)%1,n=q<.4?4:q<.7?3:2;
          box(x-face*(10+q*18),y-2-q*5-(i&1),n,n-1,q<.5?'#e6cf9ccc':'#cbb07e80');
        }
      }
      if(u.hit>.08)g.globalAlpha=.64;
      blit(g,sheetOf(look),look,column,row,x,y,flip);
      g.globalAlpha=1;
      VK.siegeArt.marks(g,u,x,y);
      let o=drawn.get(u);
      if(!o)drawn.set(u,o={});
      o.x=x;o.y=y;o.flip=flip;o.row=row;o.seen=view.now;
    };

    // The fallen lie under everyone. A raider killed in battle is gone from the list of foes, so
    // it is read here, once, from those drawn last; one cleared away leaves nothing.
    const {floor}=VK.stageArt;
    VK.stageArt.floor=(view,g,t,enemies)=>{
      floor(view,g,t,enemies);
      // Without a battle there are no fallen to keep.
      if(!view.siege){drawn.clear();return}
      const list=fallen(view.siege);
      for(const [u,o] of drawn) {
        if(u.hp<=0&&u.slain) {
          if(list.length>=MOST)list.shift();
          list.push({flight:VK.heavenly?.flight.get(u),kind:u.kind,x:o.x,y:o.y,row:o.row,flip:o.flip,start:t});
          drawn.delete(u);
        } else if(!(u.hp>0)||t-o.seen>.25)drawn.delete(u);
      }
      let n=0;
      const {camera,canvas}=view;
      for(const c of list) {
        const age=t-c.start;
        if(age<0||age>=LIE+FADE)continue;
        list[n++]=c;
        if(c.x<camera.x-40||c.x>camera.x+canvas.width/2+40||c.y<camera.y-20||c.y>camera.y+canvas.height/2+50)continue;
        const look=looks[c.kind];
        if(age>LIE)g.globalAlpha=1-(age-LIE)/FADE;
        const column=c.kind==='bandit'&&age<.12?10:columns(look)-1;
        const d=c.flight&&VK.heavenly.offset(null,c.flight);
        blit(g,sheetOf(look),look,column,c.row,c.x+(d?.x||0),c.y+(d?.y||0),c.flip);
        g.globalAlpha=1;
      }
      list.length=n;
    };
  }
  // A brush kept for the canvas, so that the crowd makes none.
  let brush;
  const brushOf=g=>brush?.g===g?brush:brush=pen(g);

  VK.raiderArt={looks,costume,striking,covered,register};
  // web/sheets.js has run by now in the game; without all the sheets the old look stays.
  if(Object.values(looks).every(look=>VK.sheets?.[look.sheet]))register();
})();
