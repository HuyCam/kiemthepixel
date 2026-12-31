// Xạ Nhật Thần Quân seen. Stand-in: the Cái Bang hero in moon white and night blue; the moon behind
// him, the crescent bow, the quiver and all arrows are code-drawn. Uses `VK.bossArt`, see
// patriarch-art.js. Dev mode only.
(() => {
  const {art,pen,monsters}=VK;
  const {add,frames,ring,disc,ramp,demise,clamp}=VK.bossArt;
  const KIND='moon-archer',tau=2*Math.PI,round=Math.round;
  const gold='#f5cf5a',pale='#fff6d0',deep='#3a2604',night='#1b2452';
  const moonlight=ramp(['#232c48','#3a466a','#5a688c','#8290b0','#aab8d2','#d2dcec','#f6f8ff']);
  const indigo=ramp(['#0a0c22','#121838','#1c2452','#2a356e','#3c4a8c','#5466aa']);

  frames(KIND,'palm',{cell:[61,73],foot:[31,66],run:5,cast:19},{rim:[245,205,90],scale:1.25,tall:70,
    dye(r,g,b,u,v) {
      const light=(r*3+g*4+b)/8;
      // The red band and sash turn to gold.
      if(r>130&&g<r*.45&&b<r*.6)return [Math.min(255,round(light*2.2+40)),round(light*1.7+30),round(light*.5)];
      if(r>160&&g>95&&r>g&&g>b&&r-b>38&&g<r*.9)return [round(r*.96),round(g*.93),round(b*.95)];
      // His vest and its cream edges are moonlight.
      if(g>=r*.95&&g>b*1.1||light>170)return moonlight(light,light>170?38:22);
      // Gold stays; hair and trousers go to night blue.
      if(r>150&&g>90&&b<g*.7)return [255,round(g*1.05),round(b*.8)];
      return indigo(light,20);
    }});

  function line(g,x,y,u,v,c,w) {g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
  // A golden arrow with its point at (x, y), flying at angle `a`.
  function arrow(g,x,y,a,long,glow) {
    const c=Math.cos(a),s=Math.sin(a),at=(d,side=0)=>[x-c*d-s*side,y-s*d+c*side];
    const shape=(fill,points)=>{g.fillStyle=fill;g.beginPath();points.forEach((p,i)=>g[i?'lineTo':'moveTo'](...p));g.closePath();g.fill()};
    if(glow){line(g,x,y,...at(long*1.6),glow,7)}
    line(g,...at(4),...at(long),deep,4);line(g,...at(4),...at(long),gold,2);
    shape(deep,[at(-3),at(9,5),at(7),at(9,-5)]);shape(pale,[at(-1),at(7,3),at(6),at(7,-3)]);
    for(const d of [long-7,long-2]) {
      shape(deep,[at(d),at(d+7,5),at(d+5),at(d+7,-5)]);
      shape('#e8f0ff',[at(d+1),at(d+6,3.5),at(d+5),at(d+6,-3.5)]);
    }
  }
  // The crescent bow held at (x, y), aimed at angle `a`, the string drawn back by `pull` (0 to 1).
  function bow(g,x,y,a,pull,nocked) {
    g.save();g.translate(x,y);g.rotate(a);
    const bend=12-pull*5,tip=30-pull*3,back=-pull*17-2;
    for(const [c,w] of [[deep,8],[gold,5],[pale,1.6]]) {
      g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(-bend+4,-tip);
      g.quadraticCurveTo(bend+10,-tip*.45,4,0);g.quadraticCurveTo(bend+10,tip*.45,-bend+4,tip);g.stroke();
    }
    for(const s of [-1,1]){disc(g,-bend+4,s*tip,3.4,deep);disc(g,-bend+4,s*tip,2,pale)}
    g.strokeStyle='#dfeaff';g.lineWidth=1.2;g.beginPath();g.moveTo(-bend+4,-tip);
    g.lineTo(pull?back:-bend+4,0);g.lineTo(-bend+4,tip);g.stroke();
    if(nocked)arrow(g,back+36,0,0,36);
    disc(g,4,0,3,'#2a356e');
    g.restore();
  }
  // The full moon at his back.
  function moon(g,t,x,y,r) {
    const faded=g.globalAlpha;
    pen(g).glow(x,y,r*1.9,'#cfe0ff50');
    g.globalAlpha=faded*.85;
    disc(g,x,y,r,'#e9efff');
    disc(g,x-r*.3,y-r*.2,r*.22,'#c2cce8');disc(g,x+r*.35,y+r*.25,r*.16,'#c2cce8');disc(g,x-r*.05,y+r*.5,r*.11,'#cdd6ee');
    ring(g,x,y,r,r,'#8a6a18',3);ring(g,x,y,r,r,gold,1.5);
    ring(g,x,y,r+5,r+5,'#f5cf5a90',1.2,t*.7,t*.7+2.2);ring(g,x,y,r+5,r+5,'#f5cf5a90',1.2,t*.7+Math.PI,t*.7+Math.PI+2.2);
    g.globalAlpha=faded;
  }
  // Where the bow points now, and how far it is drawn.
  function aim(view,m,x,y) {
    const move=m.move,face=m.face<0?-1:1,wind=monsters[KIND];
    if(move?.kind==='pierce')return {a:Math.atan2(move.line.uy,move.line.ux),pull:clamp(move.t/wind.pierce.wind*1.4),nocked:true};
    if(move?.kind==='rain')return {a:face>0?-1.15:Math.PI+1.15,pull:clamp(move.t/wind.rain.wind*1.3),nocked:true};
    if(move?.kind==='lock') {
      const p=move.aim??view.pos.get('p'+move.hero)??move.at;
      return {a:Math.atan2(p.y-y,p.x-x),pull:clamp(move.t/wind.lock.wind*1.6),nocked:true};
    }
    const level=face>0?0:Math.PI;
    if(!m.nock)return {a:level,pull:0,nocked:false};
    const {hero,thing}=m.nock.target;
    const o=hero!=null?view.siege.game.players.find(p=>p.id===hero):thing??view.siege.hall;
    return {a:o?Math.atan2(o.y-y,o.x-x):level,pull:clamp(m.nock.t/wind.shot.draw),nocked:true};
  }
  function archer(view,g,t,x,y,u) {
    const move=u.move,face=u.face<0?-1:1,tall=art.pose[KIND][0],walking=u.walking&&!move;
    const {a,pull,nocked}=aim(view,u,x,y),drawn=nocked;
    disc(g,x,y,26,'#1b245260',10);ring(g,x,y,28+Math.sin(t*3)*2,11,'#f5cf5ab0',1.5);
    const dy=walking?-round(Math.abs(Math.sin((t+u.id*.61)*8))):move?-2:0;
    moon(g,t,x-face*7,y+dy-49,27);
    // The quiver on his back.
    g.save();g.translate(x-face*14,y+dy-34);g.rotate(-face*.5);
    for(const i of [-4,0,4])arrow(g,i,6,Math.PI/2,26+Math.abs(i));
    g.fillStyle=deep;g.fillRect(-8,-8,16,28);g.fillStyle=night;g.fillRect(-6,-6,12,24);
    g.fillStyle=gold;g.fillRect(-6,-4,12,3);g.fillRect(-6,13,12,3);
    g.restore();
    const faded=g.globalAlpha;
    if(u.hit>.08)g.globalAlpha=.64;
    const name=drawn?KIND+'-cast':walking?KIND+'-run'+Math.floor((t+u.id*.61)*10)%5:KIND;
    art.paint(g,name,x,y+dy,tall,0,face<0);
    g.globalAlpha=faded;
    bow(g,x+face*16,y+dy-32,walking&&!drawn?(face>0?.35:Math.PI-.35):a,pull,nocked);
    if(move&&pull>.3)pen(g).glow(x+face*16+Math.cos(a)*14,y+dy-32+Math.sin(a)*14,8+pull*14,'#ffe890b0');
  }
  // Silver and gold motes drifting up round him.
  function motes(view,g,t,x,y,m) {
    const {box}=pen(g),faded=g.globalAlpha;
    for(let i=0;i<5;i++){const q=(t*.6+i*.2)%1;g.globalAlpha=faded*(1-q);box(x+((i*29)%46)-23,y-10-q*68,2,3,i%2?gold:'#e9efff')}
    g.globalAlpha=faded;
  }

  function marks(g,t,x,y,m) {
    const move=m.move,def=monsters[KIND];
    if(move?.kind==='pierce') {
      const {line:l}=move,full=clamp(move.t/def.pierce.wind),half=def.pierce.width/2;
      g.save();g.translate(l.x,l.y);g.rotate(Math.atan2(l.uy,l.ux));
      g.fillStyle='#ffd04038';g.fillRect(0,-half,l.long,half*2);
      g.fillStyle='#ffd04070';g.fillRect(0,-half,l.long*full,half*2);
      g.strokeStyle=deep;g.lineWidth=4;g.strokeRect(0,-half,l.long,half*2);
      g.strokeStyle=t*8%1<.5?pale:gold;g.lineWidth=2;g.strokeRect(0,-half,l.long,half*2);
      for(let d=40;d<l.long-10;d+=70){line(g,d-8,-7,d,0,pale,2);line(g,d,0,d-8,7,pale,2)}
      g.restore();
    } else if(move?.kind==='rain') {
      const full=clamp(move.t/def.rain.wind),r=move.radius;
      for(const s of move.spots) {
        disc(g,s.x,s.y,r,'#4a68d030');disc(g,s.x,s.y,r*full,'#6a90f055');
        ring(g,s.x,s.y,r,r,'#0a1030e0',4);ring(g,s.x,s.y,r,r,'#bcd0ff',2);
        line(g,s.x-7,s.y,s.x+7,s.y,'#e9efff',1.5);line(g,s.x,s.y-7,s.x,s.y+7,'#e9efff',1.5);
      }
    }
  }
  // His arrows in the air, the rain on its way down and the mark on a hero.
  function above(view,g,t,x,y,m) {
    for(const s of m.arrows??[]) {
      const q=clamp(s.t/s.life),px=s.x+(s.tx-s.x)*q,py=s.y-34+(s.ty-18-s.y+34)*q;
      arrow(g,px,py,Math.atan2(s.ty-18-s.y+34,s.tx-s.x),28,'#ffe89060');
    }
    motes(view,g,t,x,y,m);
    const move=m.move,def=monsters[KIND];
    if(move?.kind==='rain') {
      const left=def.rain.wind-move.t;
      if(left<.35) {
        const high=left/.35*230;
        for(const s of move.spots)for(const [i,j] of [[0,0],[-16,8],[15,-7]])arrow(g,s.x+i+high*.12,s.y+j-high,1.7,26,'#bcd0ff50');
      }
    } else if(move?.kind==='lock') {
      const p=move.aim??view.pos.get('p'+move.hero)??move.at,locked=!!move.aim,full=clamp(move.t/def.lock.wind);
      const c=locked?(t*14%1<.5?'#ffffff':'#ff3a28'):gold,r=34-full*18,px=p.x,py=p.y-18;
      g.save();
      if(!locked)g.setLineDash([9,7]);
      line(g,x,y-34,px,py,locked?'#ff3a28d0':'#f5cf5a90',locked?2.5:1.5);
      g.restore();
      ring(g,px,py,r,r,deep,5);ring(g,px,py,r,r,c,2.5);ring(g,px,py,r*.45,r*.45,c,1.5,t*4,t*4+4.4);
      for(let i=0;i<4;i++){const a=i*tau/4+t*(locked?0:2);line(g,px+Math.cos(a)*(r+9),py+Math.sin(a)*(r+9),px+Math.cos(a)*(r-7),py+Math.sin(a)*(r-7),c,3)}
      // The ground he has to leave, once the mark holds still.
      if(locked){const e=def.lock.escape;ring(g,p.x,p.y,e,e,'#ff3a28a0',2)}
      view.label(px,py-r-22,String(Math.max(1,Math.ceil(def.lock.wind-move.t))),c,14);
    }
  }
  const streak=(g,x,y,u,v,f,wide)=>{
    g.save();g.globalAlpha=1-f;
    line(g,x,y,u,v,'#ffd04070',wide*(1-f*.6));line(g,x,y,u,v,pale,wide*.25);
    g.restore();
  };
  add(KIND,{color:'#ffe890',figure:archer,floor:marks,over:above,effects:{
    archershot:{duration:.2,draw(view,g,t,e,age) {
      g.save();g.globalAlpha=1-clamp(age/.2);pen(g).glow(e.x,e.y-32,26,'#ffe890c0');g.restore();
    }},
    moonpierce:{duration:.6,shake:.3,draw(view,g,t,e,age) {
      const f=clamp(age/.6),go=clamp(age/.15),u=e.x+(e.tx-e.x)*go,v=e.y+(e.ty-e.y)*go;
      streak(g,e.x,e.y-30,u,v-30,f,26);
      g.save();g.globalAlpha=1-f;
      pen(g).glow(u,v-30,44,'#ffe890c0');
      arrow(g,u,v-30,Math.atan2(e.ty-e.y,e.tx-e.x),76,'#fff0b0a0');
      g.restore();
    }},
    moonrain:{duration:1.3,shake:.3,
      ground(view,g,t,e,age) {
        g.save();g.globalAlpha=clamp((e.duration-age)/.5);
        for(const s of e.spots){disc(g,s.x,s.y,e.radius*.6,'#10183040',e.radius*.35);for(const [i,j] of [[0,0],[-16,8],[15,-7]])arrow(g,s.x+i,s.y+j,1.7,18)}
        g.restore();
      },
      draw(view,g,t,e,age) {
        if(age>.3)return;
        const f=age/.3;
        g.save();g.globalAlpha=1-f;
        for(const s of e.spots){pen(g).glow(s.x,s.y-6,e.radius,'#bcd0ffa0');ring(g,s.x,s.y,e.radius*(.4+f*.6),e.radius*(.4+f*.6),'#e9efff',3)}
        g.restore();
      }
    },
    moonlock:{duration:.8,draw(view,g,t,e,age) {
      const f=clamp(age/.8),a=Math.atan2(e.ty-e.y,e.tx-e.x),ty=e.ty-(e.hit||e.blocked?18:0);
      streak(g,e.x,e.y-34,e.tx,ty,clamp(age/.35),12);
      g.save();g.globalAlpha=1-f*f;
      if(e.hit){pen(g).glow(e.tx,ty,40,'#ffb040d0');ring(g,e.tx,ty,10+f*40,10+f*40,'#ff6a40',4)}
      // Stopped by cover, it splinters; a miss sticks in the ground.
      else if(e.blocked)for(let i=0;i<8;i++){const b=i*tau/8;line(g,e.tx+Math.cos(b)*(6+f*14),ty+Math.sin(b)*(6+f*14),e.tx+Math.cos(b)*(12+f*24),ty+Math.sin(b)*(12+f*24),pale,3)}
      else arrow(g,e.tx,ty,a+(a>Math.PI/2||a<-Math.PI/2?-.6:.6),34);
      g.restore();
    }},
    demise:demise([gold,'#e9efff','#3c4a8c'])
  }});
})();
