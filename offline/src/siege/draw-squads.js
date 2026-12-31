// How squads.js looks: the seven soldiers in three tiers, their bolts and the healers' mending. Dev only,
// loaded after draw-defense.js. The golden army of army.png, dyed once for each unit and tier: the
// armor tells the tier (brown, silver, gold), the cloth is always teal, the weapon tells the unit.
(() => {
  const {looks}=VK.defenseArt,{CW,CH,PX,PY,rgb,made,stamp,shadow,bar,add,bowman,brushOf,teal,pale,ink,gold}=looks.tools;
  const {art,surface,pen,clamp}=VK,round=Math.round;
  // A horseman of the sheet: 8 frames of 144 x 112 from (0, 0), the feet at (72, 101).
  const HW=144,HH=112,HX=72,HY=101;
  // Seven steps from outline to glint.
  const ARMOR=[
    ['#1c0f0a','#3b2114','#59351d','#7a4a28','#9c6537','#c08a54','#e3bd8c'],
    ['#12151f','#353c4e','#566076','#838ea4','#b1bccd','#d9e2ec','#fbfeff'],
    ['#3a1f06','#6e440b','#a86e12','#dc9d1f','#f9c431','#ffdf6e','#fff8d0']
  ].map(ramp=>ramp.map(rgb));
  const CLOTH=['#061a1a','#0c3a35','#135a50','#1d8674','#2fae98','#7fdcc4','#d6fbef'].map(rgb);
  const COAT=['#120b0a','#24160f','#372217','#4c2f20','#63402b','#80583b','#c9ad8a'].map(rgb);
  const SKIN=[[244,198,156],[205,146,106]];
  const step=light=>light<95?0:light<130?1:light<175?2:light<207?3:light<224?4:light<242?5:6;
  const within=(v,a,b)=>v>=a&&v<=b;

  // `w` x `h` cells of `count` frames of army.png from the row at `top`, each pixel painted by `part`:
  // it names the ramp for pixel (x, y) of frame f. Also where the red tassel of each frame sat.
  function dyed(top,w,h,count,part) {
    const flat=surface(count*w,h);
    flat.drawImage(art.image('army'),0,top,count*w,h,0,0,count*w,h);
    const picture=flat.getImageData(0,0,count*w,h),d=picture.data;
    const scarlet=n=>d[n+3]>110&&d[n]>180&&d[n+1]<110;
    const heads=Array.from({length:count},(_,f)=>{
      let x=0,y=0,n=0;
      for(let j=0;j<22;j++)for(let i=0;i<w;i++)if(scarlet((j*count*w+f*w+i)*4)){x+=i;y+=j;n++}
      return n?[round(x/n),round(y/n)]:[37,8];
    });
    for(let j=0;j<h;j++)for(let i=0;i<count*w;i++) {
      const n=(j*count*w+i)*4;
      if(!d[n+3])continue;
      const [r,g,b]=[d[n],d[n+1],d[n+2]],light=(r*3+g*4+b)/8,f=Math.floor(i/w);
      const c=r>180&&g<110?CLOTH[light>110?4:3]:part(i%w,j,light,heads[f]);
      d[n]=c[0];d[n+1]=c[1];d[n+2]=c[2];
    }
    flat.putImageData(picture,0,0);
    return {flat,heads};
  }
  // Both ways a unit faces: row 0 to the east, row 1 mirrored.
  function both(count,w,h,paint) {
    const out=surface(count*w,2*h);
    for(let i=0;i<count;i++) {
      const one=surface(w,h);
      paint(one,i);
      out.drawImage(one.canvas,i*w,0);
      out.save();out.translate(i*w+w,h);out.scale(-1,1);out.drawImage(one.canvas,0,0);out.restore();
    }
    return out.canvas;
  }

  // ---- What each foot soldier carries ----
  // Drawn over a frame facing east; `[hx, hy]` is the head, `bob` the step, `hot` the striking frames.
  const front=(g,bob)=>g.clearRect(61,27+bob,CW-61,27);
  function cap(g,[x,y],cloth,band) {
    const {poly,box}=pen(g);
    poly([x-5,y+13,x-2,y+4,x+5,y,x+12,y+3,x+16,y+13],ink);
    poly([x-3,y+11,x-1,y+5,x+5,y+2,x+11,y+4,x+14,y+11],cloth);
    box(x-3,y+9,18,3,band);box(x-10,y+10,7,3,ink);box(x-9,y+11,6,1,cloth);
  }
  const gear={
    // Đao: a broad curved blade, raised, or swung down and forward.
    infantry:(g,head,bob,hot)=>{
      const {poly,box,line}=pen(g);
      front(g,bob);
      const blade=hot?[60,35,76,36,90,48,92,58,82,52,72,45,60,43]:[58,35,65,23,77,10,86,7,84,22,74,34,64,42];
      const at=blade.map((v,i)=>i%2?v+bob:v);
      poly(at,'#cfdbe6');
      for(let i=0;i<at.length;i+=2)line(at[i],at[i+1],at[(i+2)%at.length],at[(i+3)%at.length],ink,2);
      if(hot)line(63,37+bob,86,48+bob,'#ffffff',2);else line(64,31+bob,82,11+bob,'#ffffff',2);
      box(55,35+bob,9,9,ink);box(56,36+bob,7,7,gold);box(52,43+bob,5,7,ink);box(53,43+bob,3,6,teal);
    },
    // A round rattan shield rimmed in teal, a short blade over it when he strikes.
    shield:(g,head,bob,hot)=>{
      const {oval,line,box}=pen(g),x=hot?68:61,y=44+bob;
      front(g,bob);
      if(hot){line(x,y-14,x+25,y-10,ink,6);line(x,y-14,x+24,y-10,'#dfe8f0',3)}
      oval(x,y,14,20,ink);oval(x,y,12,18,teal);oval(x,y,9,15,'#c99a55');
      oval(x,y,7,11,'#8a5e2e');oval(x,y,5,8,'#d8ab64');oval(x,y,3,4,ink);oval(x,y,2,3,gold);
      for(const k of [-12,12])box(x-2,y+k-1,4,2,'#f3d493');
    },
    // A long spear carried high over the shoulder, levelled to thrust: no other weapon stands so tall.
    spear:(g,head,bob,hot)=>{
      const {poly,line,box}=pen(g);
      front(g,bob);
      const [ax,ay,bx,by]=hot?[30,39,82,39]:[44,56,76,10];
      line(ax,ay+bob,bx,by+bob,ink,6);line(ax,ay+bob,bx,by+bob,'#d29a52',3);
      const long=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/long,uy=(by-ay)/long,y=by+bob;
      const at=(a,s)=>[bx+ux*a-uy*s,y+uy*a+ux*s];
      poly([...at(0,0),...at(6,-6),...at(17,0),...at(6,6)],ink);poly([...at(2,0),...at(6,-4),...at(15,0),...at(6,4)],'#f2f8ff');
      poly([...at(1,0),...at(-12,10),...at(-6,0),...at(-12,-10)],teal);
      box(56,36+bob,7,7,ink);box(57,37+bob,5,5,'#f4c69c');
    },
    archer:(g,head,bob,hot)=>bowman(g,head,hot),
    // Nỏ: a heavy stock held level, short limbs across its head; the bolt is gone once loosed.
    crossbow:(g,head,bob,hot)=>{
      const {box,line}=pen(g),y=38+bob;
      front(g,bob);
      box(43,y-1,39,9,ink);box(44,y,37,7,'#9a6330');box(44,y,37,2,'#cf9552');box(50,y+7,6,7,ink);
      const limbs=[[68,y-13],[76,y-6],[79,y+3],[76,y+12],[68,y+19]];
      for(const [c,w] of [[ink,7],['#5b6478',4]])for(let i=1;i<limbs.length;i++)line(...limbs[i-1],...limbs[i],c,w);
      const nock=hot?76:60;
      line(68,y-13,nock,y,'#f3ead0',1);line(nock,y,68,y+19,'#f3ead0',1);
      if(!hot){box(60,y-4,30,4,ink);box(61,y-3,28,2,'#f3ead0');box(88,y-5,6,6,pale)}
      // A case of bolts on the hip.
      box(29,44+bob,11,17,ink);box(30,45+bob,9,15,'#22455a');
      for(const i of [31,35])box(i,39+bob,2,6,'#f3ead0');
      cap(g,head,'#1d8674',gold);
    },
    // Thầy thuốc: a great medicine gourd on the back, a green sash, a staff and a white cap.
    healer:(g,head,bob,hot)=>{
      const {box,line,oval}=pen(g);
      front(g,bob);
      oval(23,44+bob,13,13,ink);oval(23,28+bob,9,8,ink);
      oval(23,44+bob,11,11,'#e09a3e');oval(23,28+bob,7,6,'#e09a3e');
      oval(19,40+bob,4,4,'#ffd98a');oval(21,26+bob,2,2,'#ffd98a');
      box(18,33+bob,11,3,'#5fe06a');box(20,16+bob,7,6,ink);box(21,17+bob,5,5,'#8a5a30');
      line(31,27+bob,48,50+bob,ink,8);line(31,27+bob,48,50+bob,'#4fd062',5);
      box(62,10+bob,6,64,ink);box(63,11+bob,4,62,'#9a6b3a');
      oval(65,13+bob,7,7,ink);oval(65,13+bob,5,5,hot?'#d8ffd0':'#5fe06a');
      cap(g,head,'#eef7f2','#4fd062');
    }
  };

  function foot(unit,tier) {
    const key='squad-'+unit+tier;
    let out=made.get(key);
    if(out)return out;
    const armor=ARMOR[tier-1];
    const {flat,heads}=dyed(112,CW,CH,8,(x,y,light,[hx,hy])=>{
      const dx=x-hx,dy=y-hy;
      if(within(dx,4,11)&&within(dy,11,18)&&light>145)return SKIN[light>190?0:1];
      // The cape, the sash and the flap of cloth that hangs in front.
      const cloth=dx<=-17&&within(dy,13,40)||within(dx,-14,12)&&within(dy,32,36)||within(dx,-2,6)&&within(dy,39,50);
      return (cloth?CLOTH:armor)[step(light)];
    });
    out=both(16,CW,CH,(one,i)=>{
      const f=i%8,head=heads[f];
      one.drawImage(flat.canvas,f*CW,0,CW,CH,0,0,CW,CH);
      gear[unit](one,head,head[1]-8,i>7);
    });
    made.set(key,out);
    return out;
  }
  // The horse's cloths are teal like the rider's cape, its coat a dark chestnut.
  function horse(tier) {
    const key='squad-horse'+tier;
    let out=made.get(key);
    if(out)return out;
    const armor=ARMOR[tier-1];
    const {flat}=dyed(0,HW,HH,8,(x,y,light)=>{
      if(within(x,74,82)&&within(y,21,29)&&light>145)return SKIN[light>190?0:1];
      if(within(x,16,58)&&within(y,33,50)||within(y,58,83)&&(within(x,24,56)||within(x,78,104)))return CLOTH[step(light)];
      const coat=y>=80||x>=80&&y>=38||x<34&&y>=48||y>=52&&!within(x,54,76);
      return (coat?COAT:armor)[step(light)];
    });
    out=both(8,HW,HH,(one,i)=>one.drawImage(flat.canvas,i*HW,0,HW,HH,0,0,HW,HH));
    made.set(key,out);
    return out;
  }

  // ---- A man ----
  const tierOf=u=>VK.arsenal[u.item]?.tier||1;
  const frameOf=(g,sheet,column,face,x,y)=>g.drawImage(sheet,column*CW,face<0?CH:0,CW,CH,x-(face<0?CW-PX:PX)/2,y-PY/2,CW/2,CH/2);
  // How far a blow carries him forward.
  const LUNGE={infantry:7,shield:5,spear:11,healer:0};
  const paintMan=({g,t},p)=>{
    const u=p.u,unit=u.unit,face=u.face<0?-1:1,ranged=unit==='archer'||unit==='crossbow';
    const strike=u.attack>0?clamp(1-u.attack/.35,0,1):-1;
    let column=u.moving?Math.floor(t*13+u.id)%8:1,x=p.x,y=p.z;
    if(strike>=0) {
      if(ranged){column=strike<.55?9:1;x-=face*round(2*Math.sin(strike*Math.PI))}
      else{column=unit==='healer'?9:8;x+=face*round(LUNGE[unit]*Math.sin(strike*Math.PI))}
    } else if(!u.moving&&Math.sin(t*2.2+u.id*1.7)>.6)y-=.5;
    stamp(g,shadow('under-man',9,3),p.x,p.z);
    if(u.hit>.08)g.globalAlpha=.6;
    frameOf(g,foot(unit,tierOf(u)),column,face,x,y);
    g.globalAlpha=1;
    if(!ranged&&strike>.2&&strike<.75) {
      const {box}=brushOf(g),at=(a,b,w,h,c)=>box(face<0?x-a-w:x+a,y-b,w,h,c);
      if(unit==='spear'){at(20,20,30,1,'#e8fff9');at(34,22,14,1,'#8ff0dd');at(34,18,14,1,'#8ff0dd');at(50,21,3,3,'#ffffff')}
      else if(unit==='infantry'){at(17,31,5,2,'#e8fff9');at(21,29,4,5,'#e8fff9');at(23,24,3,8,'#8ff0dd');at(21,16,3,6,'#8ff0dd')}
      else if(unit==='shield'){at(19,29,2,4,'#e8fff9');at(22,24,2,9,'#8ff0dd');at(19,13,2,4,'#e8fff9')}
    }
    if(u.hp<u.max)bar(g,p.x,y-41,18,u.hp/u.max);
    if(u.stun>0)VK.dragon?.stunned(g,t,p.x,p.z,36);
  };
  const paintRider=({g,t},p)=>{
    const u=p.u,face=u.face<0?-1:1,strike=u.attack>0?clamp(1-u.attack/.35,0,1):-1;
    let column=u.moving?Math.floor(t*(u.ride>0?18:12)+u.id)%8:0,x=p.x;
    if(strike>=0)x+=face*round(8*Math.sin(strike*Math.PI));
    const {box}=brushOf(g);
    stamp(g,shadow('under-horse',20,5),p.x,p.z);
    // Dust behind a charge.
    if(u.ride>0&&u.moving)for(let i=0;i<4;i++) {
      const k=(t*3+i*.27+u.id*.13)%1,s=round(2+5*k);
      g.globalAlpha=.6*(1-k);box(p.x-face*(14+30*k)-s/2,p.z-4-i*2-s/2,s,s,'#d8c29a');
    }
    g.globalAlpha=u.hit>.08?.6:1;
    g.drawImage(horse(tierOf(u)),column*HW,face<0?HH:0,HW,HH,x-(face<0?HW-HX:HX)/2,p.z-HY/2,HW/2,HH/2);
    g.globalAlpha=1;
    if(strike>.2&&strike<.75){const a=face<0?x-58:x+34;box(a,p.z-37,24,1,'#e8fff9');box(a+4,p.z-39,14,1,'#8ff0dd');box(a+4,p.z-35,14,1,'#8ff0dd')}
    if(u.hp<u.max)bar(g,p.x,p.z-55,26,u.hp/u.max);
    if(u.stun>0)VK.dragon?.stunned(g,t,p.x,p.z,52);
  };
  // `body`: how he lies when he falls, in the colors of the first tier.
  for(const unit of ['infantry','shield','spear','archer','crossbow','healer'])
    looks.units[unit]={paint:paintMan,body:(g,face)=>frameOf(g,foot(unit,1),1,face,0,0)};
  looks.units.cavalry={paint:paintRider,body:(g,face)=>g.drawImage(horse(1),0,face<0?HH:0,HW,HH,-HW/4,-HY/2,HW/2,HH/2)};

  // ---- A bolt, short and thick, flying flat ----
  looks.shots.crossbow=(view,g,t,a,x,y,p)=>{
    const sx=a.x,sy=a.y-22,dx=a.tx-sx,dy=a.ty-18-sy,long=Math.hypot(dx,dy)||1,ux=dx/long,uy=dy/long,{line,box}=pen(g);
    const hx=sx+dx*p,hy=sy+dy*p,k=Math.min(13,long*p);
    line(hx-ux*(k+16),hy-uy*(k+16),hx-ux*k,hy-uy*k,'#c8fff260',2);
    line(hx-ux*k,hy-uy*k,hx,hy,ink,4);line(hx-ux*k,hy-uy*k,hx,hy,'#f3e2bc',2);
    box(hx-1,hy-1,3,3,'#ffffff');box(hx-ux*k-2,hy-uy*k-2,4,4,teal);
  };

  // ---- Mending: green motes rise from the one who is healed ----
  const LASTS=.8;
  looks.events.mend=(view,e)=>{
    const list=view.mends||(view.mends=[]);
    if(list.length<24)list.push({x:e.x,y:e.y,start:performance.now()/1000});
  };
  const paintMend=({g,t},p)=>{
    const u=p.u,f=clamp((t-u.start)/LASTS,0,1),{box}=brushOf(g);
    g.globalAlpha=1-f*f;
    looks.tools.ring(g,u.x,u.y,10+8*f,4+3*f,'#7dff8a',1.5);
    for(let i=0;i<6;i++) {
      const x=u.x+round(Math.sin(i*2.4)*11),y=u.y-6-f*(20+i*5);
      box(x-2,y-1,4,4,'#14401f');box(x-1,y,2,2,i%2?'#c8ffc0':'#5fe06a');
    }
    g.globalAlpha=1;
  };
  looks.fields.push((s,layers,onscreen)=>{
    const list=s.view.mends;
    if(!list)return;
    for(let i=list.length-1;i>=0;i--) {
      const o=list[i];
      if(s.t-o.start>LASTS)list.splice(i,1);
      else if(onscreen(o.x,o.y,80))add(s,layers,paintMend,o.x,o.y,o.y+1).u=o;
    }
  });
})();
