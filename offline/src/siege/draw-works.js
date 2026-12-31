// How works.js looks. Dev only, loaded after draw-defense.js. No new images: the two better gates
// are the wooden one's pictures dyed once and hooped, the towers and their shots are code-drawn.
(() => {
  const {looks}=VK.defenseArt;
  const {CW,PX,sprite,stamp,shadow,pennant,bar,add,wooden,troops,hides,brushOf,teal,pale,gold,ink}=looks.tools;
  const round=Math.round,tau=2*Math.PI;

  // ---- The gates ----
  const rgb=c=>parseInt(c.slice(1),16);
  // A pair is a colour of the wooden gate and what takes its place: timber (light, middle, dim, cut
  // point), lashing, then the roof tiles.
  const FROM=['#c2945c','#96673a','#6b4529','#d8ba84','#d9c48a','#55627c','#3a4357','#272d3d','#8b96ae'].map(rgb);
  const dyed=list=>new Map(list.map((c,i)=>[FROM[i],rgb(c)]));
  // Stones under a timber whose foot is at (x, y).
  const stone=({box},x,y,w,h)=>{
    box(x-1,y-h-1,w+2,h+2,ink);box(x,y-h,w,h,'#8d9488');box(x,y-h,w,2,'#c3c9bb');box(x+(w>>1),y-h+2,1,h-2,'#5f665c');
  };
  const metals={
    // Dark iron on timber: two hoops and their studs.
    'iron-gate':{dye:dyed(['#7a5c46','#57402f','#3a2a20','#aab4c4','#8b96ae','#59606e','#3b404c','#282c35','#8b96ae']),
      hoop:['#262b36','#a9b5c8','#e8eef8'],feet:false},
    // Bronze and gold, on stone.
    'vajra-gate':{dye:dyed(['#f6d272','#c8932f','#8a5c1c','#fff4bc','#3fc9b4','#d9a441','#a9742a','#6f4a18','#ffe39a']),
      hoop:['#5c3a10','#ffe9a0','#6ff0d8'],feet:true}
  };
  // A hoop `w` wide at (x, y), studded.
  function hoop({box},[dark,lit,stud],x,y,w) {
    box(x,y,w,5,dark);box(x,y,w,1,lit);
    for(let i=3;i<w-2;i+=6)box(x+i,y+2,2,2,stud);
  }
  // Where the hoops lie on each picture of the wooden gate, and where its stones go.
  const piece=(stake,inner=true)=>({
    hoops:(p,c)=>{for(const v of [22,37])hoop(p,c,26,v,14);if(inner)hoop(p,c,7,36,11);p.box(10,19,18,2,c[0])},
    feet:p=>{if(stake)stone(p,26,51,14,stake);stone(p,7,51,10,5)}
  });
  const post=ys=>({hoops:(p,c)=>{for(const v of ys)hoop(p,c,5,v,18)},feet:p=>stone(p,4,73,20,9)});
  const house={hoops:(p,c)=>{for(const x of [3,27])for(const v of [75,91])hoop(p,c,x,v,10);hoop(p,c,3,63,34)},
    feet:p=>{for(const x of [1,26])stone(p,x,108,13,10)}};
  const places={
    wall:piece(8),spiked:piece(8),cracked:piece(8),holed:piece(8),snapped:piece(8),smashed:piece(5),gap:piece(8),stump:piece(3,false),
    fallen:{hoops:(p,c)=>{for(const x of [9,26])hoop(p,c,x,5,5)}},
    askew:{hoops:({line},c)=>{line(10,13,17,5,c[0],4);line(22,21,29,13,c[0],4)}},
    post:post([35,47]),broken:post([52]),house,torn:house
  };
  function forge(item,kind) {
    const base=wooden[kind](),{dye,hoop:metal,feet}=metals[item],{width:w,height:h}=base.image;
    return sprite(item+':'+kind,w,h,base.x,base.y,(p,g)=>{
      g.drawImage(base.image,0,0);
      const picture=g.getImageData(0,0,w,h),d=picture.data;
      for(let n=0;n<d.length;n+=4) {
        const c=d[n+3]&&dye.get(d[n]<<16|d[n+1]<<8|d[n+2]);
        if(c!==undefined&&c!==0){d[n]=c>>16;d[n+1]=c>>8&255;d[n+2]=c&255}
      }
      g.putImageData(picture,0,0);
      // The hoops lie only on what still stands of the wood.
      g.globalCompositeOperation='source-atop';
      places[kind].hoops(p,metal);
      g.globalCompositeOperation='source-over';
      if(feet)places[kind].feet?.(p);
    });
  }
  for(const item in metals) {
    const made={};
    looks.gates[item]=Object.fromEntries(Object.keys(places).map(kind=>[kind,()=>made[kind]||(made[kind]=forge(item,kind))]));
  }

  // ---- The towers ----
  // Fire: a squat stone furnace with a bronze cauldron of flames.
  const furnace=()=>sprite('fire-tower',68,96,34,88,({box,line,poly,oval})=>{
    poly([9,91,59,91,51,36,17,36],ink);poly([11,89,57,89,49,37,19,37],'#8a7a70');
    poly([11,89,26,89,29,37,19,37],'#ab9a8c');poly([46,89,57,89,49,37,42,37],'#635650');
    for(let y=48;y<88;y+=10) {
      const in_=round((89-y)*.15);
      box(12+in_,y,44-2*in_,1,'#4a3f3b');
      for(let x=20+(y%20?6:0);x<50;x+=13)box(x,y+1,1,9,'#4a3f3b');
    }
    // The mouth of the furnace.
    oval(34,72,10,10,ink);box(24,72,21,18,ink);
    oval(34,73,8,8,'#c8431c');box(26,73,17,16,'#c8431c');oval(34,80,6,8,'#ff9a2e');oval(34,84,3,5,'#ffe27a');
    box(14,54,40,7,ink);box(15,55,38,5,teal);box(15,59,38,1,'#279284');box(31,54,6,7,gold);
    // The cauldron.
    poly([4,23,64,23,54,42,14,42],ink);poly([7,25,61,25,52,40,16,40],'#a5702c');poly([7,25,24,25,28,40,16,40],'#d29a48');
    box(3,19,62,8,ink);box(4,20,60,6,'#c08a38');box(4,20,60,2,'#ffdb8a');
    for(const x of [13,31,49])box(x,30,6,5,'#5c3a10');
  });
  // Flames as stacked bars, their height flickering.
  function flame(g,t,x,y,w,h,seed) {
    const {box}=brushOf(g),tall=h*(.75+.25*Math.sin(t*11+seed*2.3));
    for(let j=0;j<tall;j+=3) {
      const u=j/tall,half=Math.max(1,w*(1-u)),lean=Math.sin(t*7+seed+u*3)*u*4;
      box(x-half+lean,y-j-3,2*half,3,u<.35?'#ffe27a':u<.7?'#ff9a2e':'#d9481c');
    }
  }
  // Frost: a slender spire of pale tiers with a crystal hanging over it.
  const spire=()=>sprite('frost-tower',60,96,30,88,({box,line,poly})=>{
    const roof=(y,half)=>{
      poly([30-half-3,y+3,30-half+6,y-8,30+half-6,y-8,30+half+3,y+3],ink);
      poly([30-half,y+1,30-half+7,y-6,30+half-7,y-6,30+half,y+1],'#6fa8e0');box(30-half+7,y-6,2*half-14,2,pale);
      box(30-half-3,y+1,2*half+6,3,'#dff3ff');
      // Icicles under the eaves.
      for(let x=30-half;x<30+half;x+=7){const n=4+(x*5+y)%6;box(x,y+4,3,n,ink);box(x+1,y+4,1,n-1,'#dff6ff')}
    };
    box(8,82,44,9,ink);box(9,83,42,7,'#7d93ab');box(9,83,42,2,'#c6dcee');
    box(17,30,26,54,ink);box(18,31,24,52,'#b7d6ee');box(18,31,8,52,'#e2f4ff');box(35,31,7,52,'#7fa6cc');
    box(24,64,12,19,ink);box(25,65,10,17,'#2b4a72');
    box(18,56,24,5,teal);box(18,60,24,1,'#279284');
    roof(50,21);roof(27,17);
    box(24,10,12,11,ink);box(25,11,10,9,'#b7d6ee');
  });
  // A crystal whose middle is (x, y).
  function crystal(g,x,y) {
    const {box}=brushOf(g);
    for(let j=-17;j<=17;j+=2) {
      const half=Math.max(1,round(9*(1-Math.abs(j)/18)));
      box(x-half-1,y+j,2*half+2,2,ink);box(x-half,y+j,half,2,j<0?'#f2fdff':'#a9e2ff');box(x,y+j,half,2,j<0?'#8fd0ff':'#4f8fd8');
    }
  }
  // Watch: tall thin legs, a railed platform and a wide straw hat of a roof.
  const lookoutLegs=()=>sprite('watchtower',68,150,34,142,({box,line})=>{
    const beam=(a,b,c,d,w=4)=>{line(a-1,b-1,c-1,d-1,ink,w+2);line(a,b,c,d,'#8fa04a',w);line(a,b,c,d,'#c9d478',1)};
    for(const [a,b] of [[22,26],[44,40]]){line(a,138,b,60,ink,5);line(a,138,b,60,'#66742f',3)}
    for(const y of [74,100,124]){beam(17,y,49,y-18,2);beam(17,y-18,49,y,2)}
    beam(10,142,20,58);beam(56,142,46,58);
    for(const x of [13,50])beam(x,62,x,28,3);
  });
  const lookoutHat=()=>sprite('watch-hat',68,150,34,142,({box,line,poly})=>{
    // The floor and the rail, in front of the man who stands watch.
    box(7,57,54,8,ink);box(8,58,52,6,'#96673a');box(8,58,52,2,'#c2945c');
    box(9,46,50,4,ink);box(10,47,48,2,'#c9d478');
    for(let x=11;x<58;x+=11){box(x,49,4,9,ink);box(x+1,49,2,9,'#8fa04a')}
    box(25,49,18,12,ink);box(26,50,16,10,teal);box(31,52,6,5,gold);
    poly([0,33,34,3,68,33],ink);poly([4,31,34,6,64,31],'#d9b45c');poly([4,31,34,6,30,31],'#f2d486');
    for(const k of [13,21])line(34-k,k+6,34+k,k+6,'#a5813a');
    for(let x=3;x<64;x+=5){box(x,30,4,6+(x%3),ink);box(x+1,30,2,4+(x%3),'#d9b45c')}
  });
  // `art` is the still part, `live` what moves on it, `top` where the health bar goes.
  const towers={
    'fire-tower':{art:furnace,top:96,live(g,t,x,y,o) {
      for(let i=0;i<5;i++)flame(g,t,x-20+i*10,y-66,i%2?6:7,i===2?30:i%2?22:15,i+o.id);
    }},
    'frost-tower':{art:spire,top:122,live(g,t,x,y,o) {
      const up=round(Math.sin(t*2+o.id)*3),{box}=brushOf(g);
      crystal(g,x,y-96+up);
      for(let i=0;i<4;i++) {
        const a=t*1.4+i*tau/4+o.id;
        box(x+Math.cos(a)*19,y-94+up+Math.sin(a)*7,2,2,'#e8faff');
      }
    }},
    watchtower:{art:lookoutLegs,top:152,live(g,t,x,y,o) {
      // Only his head and shoulders show over the rail; he looks one way, then the other.
      g.drawImage(troops('infantry'),CW,Math.sin(t*.7+o.id)<0?80:0,CW,54,x-(Math.sin(t*.7+o.id)<0?CW-PX:PX)/2,y-122,CW/2,27);
      stamp(g,lookoutHat(),x,y);
      pennant(g,t+o.id,x,y-154,24);
    }}
  };
  // A tower turns faint while one of ours stands behind it, as the arrow tower does.
  const paintWork=(s,p)=>{
    const {g,t}=s,o=p.u,{art,live,top}=towers[o.item],x=p.x+(o.hit>.08?(Math.floor(t*30)&1?1:-1):0),y=p.z;
    stamp(g,shadow('under-tower',34,9),x,y-4);
    if(hides(o,s.hero)||s.view.siege.defense.allies.some(u=>hides(o,u)))g.globalAlpha=.4;
    stamp(g,art(),x,y);
    live(g,t,x,y,o);
    g.globalAlpha=1;
    if(o.hp<o.max)bar(g,x,y-top,40,o.hp/o.max,3);
  };
  for(const item in towers)looks.towers[item]=paintWork;

  // ---- What they throw ----
  // A clay pot with a burning wick, lobbed high.
  looks.shots['fire-tower']=(view,g,t,a,x,y,p)=>{
    const {box}=brushOf(g),v=y-Math.sin(p*Math.PI)*34;
    flame(g,t,x,v-4,4,13,a.id);
    box(x-5,v-4,11,9,ink);box(x-3,v-6,7,13,ink);box(x-4,v-3,9,7,'#a5502c');box(x-3,v-5,7,2,'#7a3418');box(x-3,v-2,3,3,'#d98050');
  };
  // A long shard of ice, point first.
  looks.shots['frost-tower']=(view,g,t,a,x,y)=>{
    const {box,line}=brushOf(g),dx=a.tx-a.x,dy=a.ty-a.y,long=Math.hypot(dx,dy)||1,ux=dx/long,uy=dy/long;
    line(x-ux*14-2,y-uy*14-2,x-2,y-2,ink,6);line(x-ux*14-1,y-uy*14-1,x-1,y-1,'#9fdcff',4);line(x-ux*8,y-uy*8,x,y,'#f2fdff',2);
    for(const k of [20,27])box(x-ux*k,y-uy*k,2,2,'#dff6ff');
  };

  // ---- Where they come down, and who burns ----
  const LAST=.45,bursts=new WeakMap();
  const burst=ice=>(view,e)=>{
    let list=bursts.get(view);
    if(!list)bursts.set(view,list=[]);
    if(list.length<24)list.push({x:e.x,y:e.y,radius:e.radius,ice,start:performance.now()/1000});
  };
  looks.events.firepot=burst(false);looks.events.icebreak=burst(true);
  const done=(t,b)=>Math.min(1,Math.max(0,(t-b.start)/LAST));
  // The ring on the ground, as wide as what it reaches.
  const paintRing=({g,t},p)=>{
    const b=p.u,f=done(t,b),r=b.radius*(.5+.5*Math.sqrt(f));
    g.globalAlpha=1-f*f;
    g.fillStyle=b.ice?'#bfe9ff55':'#ff7a1e55';g.strokeStyle=b.ice?'#e8faff':'#ffb03a';g.lineWidth=2;
    g.beginPath();g.ellipse(b.x,b.y,r,r*.62,0,0,tau);g.fill();g.stroke();
    g.globalAlpha=1;
  };
  // Flames or spikes of ice that stand up out of it.
  const paintBurst=({g,t},p)=>{
    const b=p.u,f=done(t,b),{box}=brushOf(g);
    g.globalAlpha=1-f*f;
    for(let i=0;i<8;i++) {
      const a=i*tau/8+.4,d=i%2?b.radius*.75:b.radius*.35,x=b.x+Math.cos(a)*d*(.6+.4*f),y=b.y+Math.sin(a)*d*.62;
      if(!b.ice){flame(g,t,x,y,5,22*(1-f)+6,i);continue}
      const tall=(i%2?16:24)*Math.min(1,f*4);
      for(let j=0;j<tall;j+=3) {
        const half=Math.max(1,round(4*(1-j/tall)));
        box(x-half-1,y-j-3,2*half+2,3,ink);box(x-half,y-j-3,half,3,'#f2fdff');box(x,y-j-3,half,3,'#7fc4f5');
      }
    }
    g.globalAlpha=1;
  };
  // Small flames on a raider that fire has caught, whoever set it.
  const paintAblaze=({g,t},p)=>{
    const m=p.u;
    flame(g,t,p.x-6,p.z-4,3,11,m.id);flame(g,t,p.x+5,p.z-10,3,13,m.id+2);
  };
  looks.fields.push((s,layers,onscreen)=>{
    const list=bursts.get(s.view);
    if(list)for(let i=list.length-1;i>=0;i--) {
      const b=list[i];
      if(s.t-b.start>=LAST){list.splice(i,1);continue}
      if(!onscreen(b.x,b.y,80))continue;
      add(s,layers,paintRing,b.x,b.y,-1e8).u=b;
      add(s,layers,paintBurst,b.x,b.y,b.y+18).u=b;
    }
    const {defense,game}=s.view.siege;
    if(!defense.fires.size)return;
    for(const m of game.enemies)
      if(m.hp>0&&defense.fires.has(m.id)&&onscreen(m.x,m.y,40))add(s,layers,paintAblaze,m.x,m.y,m.y+.5).u=m;
  });
})();
