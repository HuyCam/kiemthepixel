// The pictures of the three new battle skills of Thúy Yên. Dev mode only. No new art: the war fan is
// cut from her own sheet assets/frost.png, snow, shards and bursts from assets/frostfx.png; the
// circles and the wind are drawn in code. Timing and reach come from `arcane`.
(() => {
  const {art,pen,surface,arcane}=VK;
  const tau=2*Math.PI,clamp=n=>Math.max(0,Math.min(1,n)),part=n=>n-Math.floor(n);
  const calm=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const age=(t,e)=>Math.max(0,t-e.start);
  const fade=(t,e,out)=>clamp((e.duration-age(t,e))/out);
  const glow=(g,x,y,r,c)=>pen(g).glow(x,y,Math.max(1,r),c);
  // Circles are true circles, so that the edge is where the blows end. A radius below nothing is an
  // error to a canvas.
  function ring(g,x,y,r,c,w,from=0,to=tau) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(x,y,Math.max(0,r),Math.max(0,r),0,from,to);g.stroke();
  }
  function disc(g,x,y,r,c) {
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,Math.max(0,r),Math.max(0,r),0,0,tau);g.fill();
  }

  // Cells of frostfx.png: [left, top, width, height, pivot x, pivot y]; frames lie side by side.
  const cells={boom:[0,192,128,128,64,64],spike:[448,320,40,48,20,42],patch:[576,576,96,64,48,31],
    pane:[0,416,48,64,23,58],lines:[336,416,48,64,23,58],flake:[784,576,16,16,8,8],
    // Two single shards out of the breaking cluster.
    white:[90,320,8,22,4,11],green:[151,341,8,17,4,8]};
  function cell(g,name,frame,x,y,flip) {
    const [left,top,w,h,u,v]=cells[name];
    art.stamp(g,'frostfx',left+frame*w,top,w,h,u,v,x,y,flip);
  }

  // Her war fan, as she holds it in one of the rows of her sheet, without the hand and the sleeve.
  const FAN=[44,214,32,34],HUB=[16,15];
  const EDGE=[1.5,3, 3,1.5, 7,2, 12,1, 15,2, 20,5, 24,9, 27,14, 28,19, 28,24, 27,28, 26,32, 23,32, 17,27, 12,23, 9,21, 8,19, 6,14, 3,9, 1.5,5];
  // Its middle on (x, y); `way` is where its open side points.
  function fan(g,x,y,way,size) {
    g.save();g.translate(x,y);g.rotate(way+.75);g.scale(size,size);
    g.beginPath();
    for(let i=0;i<EDGE.length;i+=2)g[i?'lineTo':'moveTo']((EDGE[i]-HUB[0])*.75,(EDGE[i+1]-HUB[1])*.75);
    g.clip();
    art.stamp(g,'hero_frost',...FAN,...HUB,0,0);
    g.restore();
  }

  // ---- Hàn Băng Phiến Vũ ----
  const dance=arcane[93],LAST=dance.delay+dance.every*(dance.hits-1),BACK=.25;
  // How far out the middle of the fan flies, so that its outer edge is at the reach; how high.
  const ORBIT=dance.reach-15,HIGH=16;
  // Where the fan is `a` seconds after the cast: it leaves her hand, goes round once for each blow,
  // passing toward the foe as the blow lands, and comes back.
  function flight(e,a) {
    const turn=(a-dance.delay)/dance.every;
    const out=Math.min(clamp(a/(dance.delay-.03)),1-clamp((a-LAST)/BACK));
    return {way:e.angle+turn*tau,r:12+(ORBIT-12)*Math.sin(out*Math.PI/2)};
  }
  const spot=(e,way,r)=>[e.x+Math.cos(way)*r,e.y+Math.sin(way)*r];
  // In the calm picture it does not fly: it stands a quarter further round for each blow.
  function stands(e,a) {
    const n=Math.max(0,Math.min(dance.hits-1,Math.floor((a-dance.delay)/dance.every+.5)));
    return {way:e.angle+n*tau/4,r:ORBIT};
  }
  function danceGround(g,t,e) {
    if(e.type==='blow') {
      const q=1-age(t,e)/e.duration;
      g.globalAlpha=q*.85;ring(g,e.x,e.y,dance.reach-1,'#eafff8',3);
      g.globalAlpha=q*.14;disc(g,e.x,e.y,dance.reach,'#a8f4e4');
      return;
    }
    const show=Math.min(1,.4+age(t,e)*6)*fade(t,e,.2);
    g.globalAlpha=show*.5;ring(g,e.x,e.y,dance.reach,'#62d8c4',1.5);
  }
  // The fan, its shadow and the snow behind it stand among the characters: behind her on the far
  // side of the circle, before her on the near side.
  function danceFan(g,t,e) {
    if(e.type!=='cast')return [];
    const a=age(t,e),still=calm(),list=[];
    const put=(y,draw)=>list.push({y,draw(){g.save();draw();g.restore()}});
    const {way,r}=still?stands(e,a):flight(e,a),[x,y]=spot(e,way,r);
    const show=fade(t,e,.08);
    put(y,()=>{
      g.globalAlpha=show*.3;disc(g,x,y,7,'#0c1430');
      // The sweep it has just flown.
      if(!still&&r>30) {
        g.globalAlpha=show*.3;ring(g,e.x,e.y-HIGH,r,'#a8f4e4',7,way-1,way);
        g.globalAlpha=show*.7;ring(g,e.x,e.y-HIGH,r+4,'#eafff8',2,way-.7,way);
      }
      g.globalAlpha=show;glow(g,x,y-HIGH,24,'#8ff0dc80');
      fan(g,x,y-HIGH,way,1.4);
    });
    if(still)return list;
    // Snow that the fan leaves behind, falling slowly.
    for(let n=1;n<=11;n++) {
      const past=a-n*.014;
      if(past<0)break;
      const q=flight(e,past),[u,v]=spot(e,q.way,q.r+(n%2?5:-6));
      put(v,()=>{g.globalAlpha=show*(1-n/13);cell(g,'flake',n%2,u,v-HIGH+n*.7)});
    }
    return list;
  }

  // ---- Băng Phong Ngưng Khí ----
  const RACE=.24,BREATH=.95;
  function breathGround(g,t,e) {
    const a=age(t,e),still=calm(),f=still?1:1-(1-clamp(.12+a/RACE))**2,r=e.radius*f,show=fade(t,e,.4);
    g.globalAlpha=show*.17;disc(g,e.x,e.y,r,'#c8fff2');
    g.globalAlpha=show;ring(g,e.x,e.y,r,'#eafff8',3);ring(g,e.x,e.y,r*.93,'#62d8c4',2);
    // Shards of the burst, a ring of them that grows out to the full reach.
    if(!still&&a<.4) {
      const size=e.radius/48*(.4+.6*f);
      g.globalAlpha=1-clamp((a-.24)/.16)*.6;g.translate(e.x,e.y);g.scale(size,size);
      cell(g,'boom',3+Math.floor(a/.4*4),0,0);
    }
  }
  // Ice that breaks through the ground where the ring ends, stands a moment and shatters.
  function breathIce(g,t,e) {
    const a=age(t,e),still=calm(),list=[],arrive=still?0:RACE*.6,stay=.55;
    if(a<arrive)return list;
    for(let n=0;n<18;n++) {
      const way=(n+.5)*tau/18,x=e.x+Math.cos(way)*(e.radius-5),y=e.y+Math.sin(way)*(e.radius-5);
      const gone=a-stay-n%3*.04,frame=still||gone<0?0:1+Math.floor(gone/.3*5);
      if(frame>5)continue;
      list.push({y,draw(){g.save();g.globalAlpha=fade(t,e,.25);cell(g,'spike',frame,x,y,n%2>0);g.restore()}});
    }
    return list;
  }

  // ---- Thiên Lý Băng Phong ----
  const storm=arcane[95],ENDS=storm.delay+storm.every*(storm.hits-1)+.45,FALL=.3;
  // The wind blows to the right and down: a shard falls from this far up and to the left.
  const WIND=[46,104],LEAN=-Math.atan2(WIND[0],WIND[1]),SHARDS=6;
  // Patches of frost, as shares of the radius from the middle.
  const patches=[[0,0],[.55,.1],[-.5,.25],[.1,-.56],[-.3,-.42],[.32,.52],[-.62,-.14],[-.12,.62],[.48,-.38]];
  function stormGround(g,t,e) {
    const x=e.type==='cast'?e.tx:e.x,y=e.type==='cast'?e.ty:e.y,R=e.radius;
    if(e.type==='blow') {
      g.globalAlpha=(1-age(t,e)/e.duration)*.7;ring(g,x,y,R-1,'#ffffff',3);
      return;
    }
    const a=age(t,e),out=fade(t,e,.35),spread=calm()?1:Math.min(1,.2+a/.7);
    g.globalAlpha=out*.2;disc(g,x,y,R*spread,'#c8fff2');
    for(const [n,[u,v]] of patches.entries()) {
      const far=Math.hypot(u,v);
      if(far>spread)continue;
      g.globalAlpha=out*clamp((spread-far)*4+.2)*.38;cell(g,'patch',0,x+u*R,y+v*R,n%2>0);
    }
    // The edge is there from the start.
    g.globalAlpha=out*.9;ring(g,x,y,R,'#0c5a66',3.5);ring(g,x,y,R,'#d8fff4',1.5);
  }
  // Slanting shards, a handful for each blow, that strike the ground as it lands.
  function stormShards(g,t,e) {
    if(e.type!=='cast')return [];
    const a=age(t,e),still=calm(),list=[];
    for(let n=0;n<storm.hits;n++) {
      const own=a-storm.delay-storm.every*n;
      if(own<(still?0:-FALL)||own>=.24)continue;
      for(let k=0;k<SHARDS;k++) {
        const way=n*2.4+k*tau/SHARDS,far=e.radius*.95*Math.sqrt(part((n*SHARDS+k)*.618+.13));
        const x=e.tx+Math.cos(way)*far,y=e.ty+Math.sin(way)*far;
        list.push({y,draw(){
          g.save();
          if(own<0) {
            const left=-own/FALL;
            g.translate(x-WIND[0]*left,y-WIND[1]*left);g.rotate(LEAN);
            g.globalAlpha=clamp((1-left)*4)*.55;g.fillStyle='#e8fffa';g.fillRect(-1,-38,2,28);
            g.globalAlpha=clamp((1-left)*4);g.scale(2.1,2.1);
            cell(g,k%3?'white':'green',0,0,0);
          } else {
            g.globalAlpha=clamp((.24-own)/.1);
            cell(g,'spike',still?4:2+Math.floor(own/.24*4),x,y,k%2>0);
          }
          g.restore();
        }});
      }
    }
    return list;
  }
  // Snow and streaks of wind across the circle, thin enough to see the raiders through.
  function stormSnow(g,t,e) {
    if(e.type!=='cast')return;
    const a=age(t,e),still=calm(),R=e.radius,out=Math.min(1,a*5)*fade(t,e,.35),go=still?0:a;
    const at=(n,pace)=>{
      const x=(part(n*.618+go*pace)*2-1)*R,y=(part(n*.381+go*pace*.6)*2-1)*R;
      return x*x+y*y<R*R?[e.tx+x,e.ty+y-18]:null;
    };
    for(let n=0;n<34;n++) {
      const q=at(n+1,.85+n%3*.2);
      if(!q)continue;
      g.globalAlpha=out*(n%3?.85:.6);cell(g,'flake',n%2,q[0],q[1]);
    }
    if(still)return;
    g.globalAlpha=out*.4;g.strokeStyle='#e8fffa';g.lineWidth=1;g.beginPath();
    for(let n=0;n<12;n++) {
      const q=at(n+40,1.6);
      if(q){g.moveTo(q[0],q[1]);g.lineTo(q[0]-20,q[1]-9)}
    }
    g.stroke();
  }

  (VK.spellArt??={})[93]={
    duration:e=>e.type==='cast'?LAST+BACK:e.type==='blow'?.22:0,
    ground:(view,g,t,e)=>danceGround(g,t,e),
    pieces:(view,g,t,e)=>danceFan(g,t,e)
  };
  VK.spellArt[94]={
    duration:e=>e.type==='cast'?BREATH:0,
    ground:(view,g,t,e)=>breathGround(g,t,e),
    pieces:(view,g,t,e)=>breathIce(g,t,e)
  };
  VK.spellArt[95]={
    duration:e=>e.type==='cast'?ENDS:e.type==='blow'?.2:0,
    ground:(view,g,t,e)=>stormGround(g,t,e),
    pieces:(view,g,t,e)=>stormShards(g,t,e),
    draw:(view,g,t,e)=>stormSnow(g,t,e)
  };

  // ---- Icons ----
  function card(back,light,paint) {
    const g=surface(64,64);
    g.fillStyle=back;g.fillRect(0,0,64,64);
    glow(g,32,34,36,light);
    if(art.has('frostfx')&&art.has('hero_frost'))paint(g);
    return g.canvas;
  }
  Object.assign(VK.arcaneIcons,{93:'icefan',94:'icebreath',95:'blizzard'});
  VK.spellIcons??={};
  // The fan in flight at the end of its round path, snow behind it.
  VK.spellIcons.icefan=()=>card('#0a2430','#2a9a94c0',g=>{
    ring(g,32,34,24,'#62d8c4',3,.3,4.4);ring(g,32,34,24,'#eafff8',1,2.2,4.4);
    fan(g,39,23,-.7,1.6);
    for(const [n,[x,y]] of [[9,36],[14,49],[28,57],[46,54],[54,44]].entries())cell(g,'flake',n%2,x,y);
  });
  // A block of ice, such as seals a foe, inside rings of frost.
  VK.spellIcons.icebreath=()=>card('#122046','#8ff0dcb0',g=>{
    ring(g,32,46,28,'#eafff8',2);ring(g,32,46,21,'#62d8c4',2);
    g.save();g.translate(32,52);g.scale(1.25,1.25);cell(g,'pane',0,0,0);cell(g,'lines',0,0,0);g.restore();
    for(const [n,[x,y]] of [[10,14],[54,16],[12,34],[52,36]].entries())cell(g,'flake',n%2,x,y);
  });
  // Shards driven slantwise into frozen ground.
  VK.spellIcons.blizzard=()=>card('#081834','#3a7ac0c0',g=>{
    cell(g,'patch',0,32,50);
    for(const [x,y,size,name] of [[17,22,1.7,'white'],[36,33,2.3,'white'],[52,19,1.5,'green'],[24,45,1.4,'green'],[47,48,1.5,'white']]) {
      g.save();g.translate(x,y);g.rotate(LEAN);g.fillStyle='#e8fffa80';g.fillRect(-.5,-10*size-8,1,8*size);
      g.scale(size,size);cell(g,name,0,0,0);g.restore();
    }
    for(const [n,[x,y]] of [[8,12],[29,10],[57,36],[10,38],[44,8]].entries())cell(g,'flake',n%2,x,y);
  });
})();
