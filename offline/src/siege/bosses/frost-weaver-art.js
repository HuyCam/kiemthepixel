// Hàn Băng Tiên Tử and her ice, seen. Stand-in: the Nga Mi hero in white and ice blue with silver
// hair, floating, with code-drawn sashes, crystals and a crown of ice. Uses `VK.bossArt`, see
// patriarch-art.js. Dev mode only.
(() => {
  const {art,surface,pen,monsters}=VK;
  const {add,frames,frame,ring,disc,ramp,demise,clamp}=VK.bossArt;
  const tau=2*Math.PI,round=Math.round;
  const robe=ramp(['#1b2a52','#2b4a82','#4676b2','#6fa6d8','#a6d2f0','#d8f0ff','#ffffff']);
  const ice='#bfe8ff',white='#f2fbff',blue='#5fa8e0',night='#1c2c58';

  frames('frost-weaver','hero_lotus',{cell:[79,70],foot:[39,64],run:8,cast:17},{rim:[130,200,255],scale:1.22,tall:70,
    dye(r,g,b,u,v) {
      const light=(r*3+g*4+b)/8,hi=Math.max(r,g,b),lo=Math.min(r,g,b);
      if(r>160&&g>100&&b>70&&r>g&&g>b&&r-b>38&&g<r*.9)return [Math.min(255,round(r*.98)),round(g*1.04),Math.min(255,round(b*1.16))];
      // Her dark hair is silver.
      if(v<.55&&light>16&&light<90&&hi-lo<55){const q=Math.min(235,round(light*1.6+110));return [round(q*.9),round(q*.96),255]}
      return robe(light+6,36);
    }});

  // A diamond of ice.
  function shard(g,x,y,n,tall=n*2) {
    for(const [c,k] of [[night,1.45],[ice,1],[white,.4]]) {
      g.fillStyle=c;g.beginPath();g.moveTo(x,y-tall*k);g.lineTo(x+n*k,y);g.lineTo(x,y+tall*k*.6);g.lineTo(x-n*k,y);g.closePath();g.fill();
    }
  }
  // A long sash that trails behind her and waves.
  function sash(g,t,x,y,face,turn,c) {
    const point=i=>{const q=i/14;return [x-face*(6+q*46),y-44+q*(18+turn*16)+Math.sin(t*4-q*7+turn*2)*9*q]};
    for(const [color,w] of [[night,6],[c,3.4]]) {
      g.strokeStyle=color;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(...point(0));
      for(let i=1;i<=14;i++)g.lineTo(...point(i));
      g.stroke();
    }
    g.lineCap='butt';
  }
  function orbit(g,t,x,y,front) {
    for(let i=0;i<5;i++) {
      const a=t*1.4+i*tau/5;
      if((Math.sin(a)>0)===front)shard(g,x+Math.cos(a)*33,y-34+Math.sin(a)*11+Math.sin(t*2.6+i*2)*4,4);
    }
  }
  function figure(view,g,t,x,y,u) {
    const move=u.move?.kind,face=u.face<0?-1:1,name='frost-weaver',tall=art.pose[name][0];
    // She floats, so only a soft shadow and a ring of frost lie under her.
    const up=round(7+Math.sin(t*2.4+u.id)*2);
    disc(g,x,y,24,'#16305070',8);ring(g,x,y,27+Math.sin(t*3)*2,10,'#bfe8ffa0',1.5);
    for(let i=0;i<6;i++){const a=i*tau/6+t*.5;shard(g,x+Math.cos(a)*27,y+Math.sin(a)*10,2,3)}
    sash(g,t+u.id,x,y-up,face,0,'#9fd4ff');sash(g,t+u.id,x,y-up,face,1,white);
    orbit(g,t+u.id,x,y-up,false);
    let dx=0;
    if(u.charge>0)dx=-3*face;else if(u.sieging&&u.cd>1.15)dx=5*face;
    const faded=g.globalAlpha;
    if(u.hit>.08)g.globalAlpha=.64;
    art.paint(g,frame(t,u,name,8,move),x+dx,y-up,tall,0,face<0);
    g.globalAlpha=faded;
    // The crown.
    const top=y-up-tall+4;
    shard(g,x+dx+face*2,top-2,3,8);shard(g,x+dx+face*2-8,top+2,2.4,5);shard(g,x+dx+face*2+8,top+2,2.4,5);
    orbit(g,t+u.id,x,y-up,true);
    const {box}=pen(g);
    for(let i=0;i<10;i++){const q=(t*.45+i*.37+u.id)%1;box(x+((i*29)%64)-32+Math.sin(t*2+i)*4,y-80+q*76,2,2,i%3?white:ice)}
    if(move)for(let i=0;i<3;i++){const q=(t*1.4+i/3)%1;ring(g,x,y-q*70,34*(1-q*.4),12*(1-q*.4),ice,2)}
  }

  // The band of a strip, as a path: its points down the middle and `half` to both sides.
  function band(g,points,half) {
    g.beginPath();
    points.forEach((p,i)=>g[i?'lineTo':'moveTo'](p.x,p.y-half));
    for(let i=points.length-1;i>=0;i--)g.lineTo(points[i].x,points[i].y+half);
    g.closePath();
  }
  // Spots spread evenly over a strip.
  const scatter=(points,half,i)=>{
    const a=(i*.618)%1*(points.length-1),n=Math.floor(a),p=points[n],q=points[n+1]??p;
    return {x:p.x+(q.x-p.x)*(a-n),y:p.y+(q.y-p.y)*(a-n)+(((i*.377)%1)*2-1)*half*.9};
  };
  function floor(g,t,x,y,m,view) {
    const def=monsters['frost-weaver'],move=m.move;
    for(const z of m.frost??[]) {
      const faded=g.globalAlpha;
      g.globalAlpha=faded*clamp(z.left*2);
      g.fillStyle='#a8dcff6e';band(g,z.points,z.half);g.fill();
      g.strokeStyle='#e8f8ffd0';g.lineWidth=2.5;g.stroke();
      for(let i=1;i<=46;i++) {
        const o=scatter(z.points,z.half,i);
        if(i%3)shard(g,o.x,o.y,2+i%3,4+(i*5)%7);
        else{g.strokeStyle='#ffffffb0';g.lineWidth=1;g.beginPath();g.moveTo(o.x-9,o.y);g.lineTo(o.x-1,o.y-3);g.lineTo(o.x+10,o.y+1);g.stroke()}
      }
      // Ice at the foot of every tower it holds.
      for(const o of view.siege.defense?.structures??[])
        if(o.cls==='tower'&&o.iceAt>=view.siege.game.tick-1)for(let i=-2;i<=2;i++)shard(g,o.x+i*7,o.y+5-Math.abs(i),4,12-Math.abs(i)*2);
      g.globalAlpha=faded;
    }
    if(move?.kind==='road') {
      const {points,half}=move.band,full=clamp(move.t/def.road.wind);
      g.fillStyle='#6ab8ff30';band(g,points,half);g.fill();
      g.strokeStyle=night;g.lineWidth=4;g.stroke();g.strokeStyle=ice;g.lineWidth=2;g.stroke();
      g.fillStyle='#bfe8ff55';band(g,points.slice(0,Math.max(2,Math.ceil(full*points.length))),half);g.fill();
    } else if(move?.kind==='prison') {
      const full=clamp(move.t/def.prison.wind),r=move.radius;
      disc(g,move.x,move.y,r*full,'#6ab8ff55',r*full*.72);
      ring(g,move.x,move.y,r,r*.72,night,5);ring(g,move.x,move.y,r,r*.72,white,2.5);
      for(let i=0;i<6;i++){const a=i*tau/6;shard(g,move.x+Math.cos(a)*r,move.y+Math.sin(a)*r*.72,3,4+full*8)}
    } else if(move?.kind==='flowers') {
      const full=clamp(move.t/def.flowers.wind);
      for(const s of move.spots) {
        ring(g,s.x,s.y,move.radius,move.radius*.72,'#bfe8ffc0',2);
        disc(g,s.x,s.y,move.radius*full,'#6ab8ff30',move.radius*full*.72);
      }
    }
    // The reach of each flower, filling until it bursts.
    for(const f of view.siege.game.enemies) {
      if(f.kind!=='ice-flower'||f.of!==m.id||!(f.hp>0))continue;
      const full=clamp(1-f.left/def.flowers.time);
      disc(g,f.x,f.y,f.radius*full,'#7fc4ff38',f.radius*full*.72);
      ring(g,f.x,f.y,f.radius,f.radius*.72,full>.66&&Math.floor(t*10)%2?white:'#4f9adcd0',2);
    }
  }

  // A block of ice around a soldier.
  function block(g,x,y) {
    g.fillStyle='#9fd8ff78';g.strokeStyle='#e8f8ff';g.lineWidth=1.5;
    g.beginPath();g.moveTo(x-13,y+2);g.lineTo(x-14,y-28);g.lineTo(x-6,y-40);g.lineTo(x+9,y-37);g.lineTo(x+14,y-24);g.lineTo(x+12,y+3);g.closePath();
    g.fill();g.stroke();
    g.strokeStyle='#ffffffc0';g.beginPath();g.moveTo(x-9,y-26);g.lineTo(x-5,y-34);g.moveTo(x-9,y-18);g.lineTo(x-8,y-22);g.stroke();
    shard(g,x-13,y+1,3,6);shard(g,x+12,y+2,3,5);
  }
  // The shell around a hero, with what is left of it over him.
  function shell(g,q) {
    const {x,y}=q,left=clamp(q.hp/q.max),{box}=pen(g);
    g.fillStyle='#9fd8ff52';g.beginPath();g.ellipse(x,y-28,29,38,0,0,tau);g.fill();
    g.strokeStyle=white;g.lineWidth=2;g.stroke();
    ring(g,x,y-28,22,31,'#ffffff90',1.5,3.4,4.5);
    for(let i=0;i<7;i++){const a=i/6*Math.PI;shard(g,x+Math.cos(a)*27,y+2+Math.sin(a)*8,4,7+i%3*3)}
    // Cracks as it gives.
    g.strokeStyle=night;g.lineWidth=1.5;
    const cracks=left<.4?3:left<.7?2:left<1?1:0;
    for(let i=0;i<cracks;i++) {
      const u=x+[-16,13,1][i],v=y-[40,22,58][i];
      g.beginPath();g.moveTo(u,v);g.lineTo(u+7,v+6);g.lineTo(u+2,v+13);g.lineTo(u+9,v+20);g.stroke();
    }
    box(x-22,y-76,44,6,'#101b36');box(x-21,y-75,42*left,4,ice);
  }
  const {over}=VK.siegeArt;
  VK.siegeArt.over=(view,g,t,lang,onscreen)=>{
    over(view,g,t,lang,onscreen);
    for(const m of view.siege.game.enemies) {
      if(m.kind!=='frost-weaver'||!(m.hp>0))continue;
      for(const {a} of m.ice??[])if(a.iced&&onscreen(a.x,a.y))block(g,a.x,a.y);
      for(const q of m.prisons??[])if(onscreen(q.x,q.y))shell(g,q);
    }
  };

  // ---- The ice flower: a lotus of ice, small enough to be one of the crowd ----
  art.skin('ice-flower','rogue',()=>{
    const s=surface(68,60),x=34,y=48;
    const petal=(a,long,wide,c)=>{
      const u=Math.cos(a),v=Math.sin(a);
      s.fillStyle=c;s.beginPath();s.moveTo(x,y);
      s.quadraticCurveTo(x+u*long*.5-v*wide,y+v*long*.5+u*wide,x+u*long,y+v*long);
      s.quadraticCurveTo(x+u*long*.5+v*wide,y+v*long*.5-u*wide,x,y);
      s.fill();
    };
    disc(s,x,y+2,24,'#14305aa0',8);
    for(const [c,grow] of [[night,4],[blue,0]])for(const a of [-3.05,-2.35,-.8,-.1])petal(a,28+grow,11+grow*.6,c);
    for(const [c,grow] of [[night,4],[ice,0]])for(const a of [-2,-1.57,-1.14])petal(a,38+grow,10+grow*.6,c);
    petal(-1.57,26,6,white);disc(s,x,y-8,6,'#ffffff');disc(s,x,y-9,2.5,'#7fc4ff');
    return {image:s.canvas,x,y:y+4,scale:.5};
  });
  art.pose['ice-flower']=[24];

  const burst=(n,far,colors,duration=.5,up=20)=>({duration,draw(view,g,t,e,age) {
    const f=clamp(age/duration);
    g.save();g.globalAlpha=1-f;
    for(let i=0;i<n;i++) {
      const a=i*2.4,d=(e.radius??far)*f*(.45+(i*29%55)/100);
      shard(g,e.x+Math.cos(a)*d,e.y-up*(1-f)+Math.sin(a)*d*.72-Math.sin(f*Math.PI)*14,3,6);
    }
    ring(g,e.x,e.y,(e.radius??far)*f,(e.radius??far)*f*.72,colors,3);
    g.restore();
  }});
  add('frost-weaver',{color:ice,figure,floor,effects:{
    frostroad:{duration:.6,shake:.3,draw(view,g,t,e,age) {
      const f=clamp(age/.6);
      g.save();g.globalAlpha=1-f;
      for(let i=1;i<=34;i++){const o=scatter(e.points,e.half,i);shard(g,o.x,o.y-Math.sin(f*Math.PI)*(10+i%4*6),4,10+i%3*5)}
      g.restore();
    }},
    iceshell:burst(10,44,ice),
    icecrack:burst(6,30,white,.35,30),
    icecrumble:burst(12,42,white,.55,26),
    icebud:burst(6,22,ice,.4,6),
    iceburst:{...burst(18,40,white,.55,8),shake:.15},
    demise:demise(['#bfe8ff','#4676b2','#ffffff'])
  }});
})();
