// Độc Cô Kiếm Ma and his sword moves, seen. Stand-in: the Võ Đang hero in ash and ink with silver
// hair; the swords are code-drawn. Uses `VK.bossArt`, see patriarch-art.js. Dev mode only.
(() => {
  const {art,pen,monsters}=VK;
  const {add,frames,frame,ring,disc,ramp,demise,clamp}=VK.bossArt;
  const tau=2*Math.PI,round=Math.round;
  const ink=ramp(['#0c0a12','#15121f','#1f1b2e','#2c2742','#3d3758','#554e74','#766f96']);
  const violet='#b48cff',pale='#e8dcff';

  frames('sword-demon','sage',{cell:[78,87],foot:[39,74],run:6,cast:19},{rim:[160,110,255],scale:1.08,tall:70,
    dye(r,g,b,u,v) {
      const light=(r*3+g*4+b)/8,hi=Math.max(r,g,b),lo=Math.min(r,g,b);
      if(r>160&&g>100&&r>g&&g>b&&r-b>38&&g<r*.9)return [round(r*.8),round(g*.76),round(b*.82)];
      // His black hair is silver.
      if(v<.6&&light>22&&light<90&&hi-lo<45){const q=Math.min(245,round(light*2+105));return [q,q,Math.min(255,q+10)]}
      // Blue cloth turns to ink, its light folds still told apart; white to ash.
      if(b>r*1.3)return ink(light,28);
      if(light>170&&hi-lo<40)return [round(light*.5),round(light*.47),round(light*.58)];
      // Gold to dried blood.
      if(r>150&&g>90&&b<g*.7)return [176,34,52];
      return [round(light*.6),round(light*.55),round(light*.75)];
    }});

  // A straight double-edged sword from the pommel at (x, y), pointing at `a`, `long` from end to end.
  function sword(g,x,y,a,long,glow) {
    const k=long/40;
    g.save();g.translate(x,y);g.rotate(a);g.scale(k,k);
    const shape=(c,points)=>{
      g.fillStyle=c;g.beginPath();
      points.forEach(([u,v],i)=>g[i?'lineTo':'moveTo'](u,v));
      g.closePath();g.fill();
    };
    if(glow)shape(glow,[[9,-6],[34,-5],[46,0],[34,5],[9,6]]);
    shape('#171024',[[9,-4],[34,-3.5],[42,0],[34,3.5],[9,4]]);
    shape('#cfc6ee',[[11,-2.6],[33,-2.2],[39,0],[11,0]]);
    shape('#8f84b8',[[11,0],[39,0],[33,2.2],[11,2.6]]);
    shape('#171024',[[5,-7],[10,-7],[10,7],[5,7]]);
    shape('#c0283c',[[6,-6],[9,-6],[9,6],[6,6]]);
    shape('#171024',[[-2,-2.5],[5,-2.5],[5,2.5],[-2,2.5]]);
    shape('#d9b45a',[[-2,-1.5],[1,-1.5],[1,1.5],[-2,1.5]]);
    g.restore();
  }
  function demon(view,g,t,x,y,u) {
    const move=u.move,face=u.face<0?-1:1,tall=art.pose['sword-demon'][0];
    disc(g,x,y,26,'#2a105850',10);ring(g,x,y,27+Math.sin(t*3)*2,10,'#9a6cff90',1.5);
    // Gone into the sword: nothing of him but the blade and its wake.
    if(move?.kind==='flight'&&move.path) {
      const a=Math.atan2(move.to.y-move.from.y,move.to.x-move.from.x);
      for(let i=3;i>0;i--) {
        g.save();g.globalAlpha=.5/i;sword(g,x-Math.cos(a)*(34+i*24),y-28-Math.sin(a)*(34+i*24),a,76,'#8a50ff');g.restore();
      }
      pen(g).glow(x,y-28,46,'#b48cffa0');
      sword(g,x-Math.cos(a)*44,y-28-Math.sin(a)*44,a,96,'#a070ffc0');
      return;
    }
    let dx=0,dy=u.moving?-round(Math.abs(Math.sin((t+u.id*.61)*8))):0;
    if(move)dy=-3-round(Math.sin(t*10));
    if(u.charge>0)dx=-3*face;else if(u.sieging&&u.cd>1.15)dx=5*face;
    // Three swords that float at his back, points up, fanned.
    for(let i=-1;i<=1;i++) {
      const bob=Math.sin(t*2.4+i*2+u.id)*3,a=-Math.PI/2-face*(.45-i*.42);
      sword(g,x+dx-face*(16-i*7),y+dy-34+bob+Math.abs(i)*4,a,34,'#7a48e060');
    }
    const faded=g.globalAlpha;
    if(u.hit>.08)g.globalAlpha=.64;
    art.paint(g,frame(t,u,'sword-demon',6,move),x+dx,y+dy,tall,0,face<0);
    g.globalAlpha=faded;
    // Wisps of sword qi rising off him.
    const {box}=pen(g);
    for(let i=0;i<5;i++){const q=(t*.8+i*.21)%1;g.globalAlpha=faded*(1-q);box(x+dx+((i*19)%34)-17,y+dy-8-q*56,2,6,i%2?violet:pale)}
    g.globalAlpha=faded;
    // What he gathers over his head, or before him, before a move.
    if(move?.kind==='rain')sword(g,x,y-tall-4-18*clamp(move.t/.6),-Math.PI/2,40,'#a070ffa0');
    else if(move?.kind==='sweep') {
      const a=Math.PI-2.2+clamp(move.t/monsters['sword-demon'].sweep.wind)*4.4;
      sword(g,x+Math.cos(a)*14,y-34+Math.sin(a)*14,a,58,'#a070ffa0');
    } else if(move?.kind==='flight')sword(g,x+face*8,y-28,face>0?0:Math.PI,56,'#a070ffa0');
  }

  // A line down the middle of a band `wide`, over `points`.
  function band(g,points,wide,c,cap='butt') {
    g.save();g.strokeStyle=c;g.lineWidth=wide;g.lineCap=cap;g.lineJoin='round';g.beginPath();
    points.forEach(({x,y},i)=>g[i?'lineTo':'moveTo'](x,y));
    g.stroke();g.restore();
  }
  function marks(g,t,x,y,m) {
    const move=m.move,def=monsters['sword-demon'];
    if(move?.kind==='rain') {
      for(const s of move.spots.slice(move.fallen)) {
        const full=clamp(move.t/s.at),r=move.radius;
        disc(g,s.x,s.y,r,'#6a2ad030');disc(g,s.x,s.y,r*full,'#8c50f060');
        ring(g,s.x,s.y,r,r,'#14082ae0',4);ring(g,s.x,s.y,r,r,violet,2);
        ring(g,s.x,s.y,r*.55,r*.55,pale,1,t*3,t*3+2);
      }
    } else if(move?.kind==='sweep') {
      const {points,half}=move.band,full=clamp(move.t/def.sweep.wind);
      band(g,points,half*2,'#7030d030');band(g,points,half*2*full,'#9050f045');
      for(const side of [-half,half])band(g,points.map(p=>({x:p.x,y:p.y+side})),2.5,violet);
      const end=points.at(-1);
      g.fillStyle=t*6%1<.5?pale:violet;g.fillRect(end.x-2,end.y-half,4,half*2);
    } else if(move?.kind==='flight'&&!move.path) {
      const line=[{x,y},move.to];
      band(g,line,def.flight.width*2,'#7030d038','round');band(g,line,3,violet);
      ring(g,move.to.x,move.to.y,def.flight.width,def.flight.width,violet,2);
    }
  }
  // The blades of the rain on their way down.
  function falling(view,g,t,x,y,m) {
    const move=m.move;
    if(move?.kind!=='rain')return;
    for(const s of move.spots.slice(move.fallen)) {
      const left=s.at-move.t;
      if(left>.3)continue;
      const high=left/.3*220;
      g.fillStyle='#b48cff50';g.fillRect(s.x-3,s.y-high-110,6,60);
      sword(g,s.x,s.y-high-56,Math.PI/2,56,'#a070ffb0');
    }
  }
  add('sword-demon',{color:'#d8c0ff',figure:demon,floor:marks,over:falling,effects:{
    bladefall:{duration:1.2,shake:.15,
      ground(view,g,t,e,age) {
        g.save();g.globalAlpha=clamp((e.duration-age)/.6);
        disc(g,e.x,e.y,e.radius*.45,'#1a102860',e.radius*.25);
        for(let i=0;i<5;i++) {
          const a=i*tau/5+e.x;
          band(g,[{x:e.x,y:e.y},{x:e.x+Math.cos(a)*e.radius*.8,y:e.y+Math.sin(a)*e.radius*.5}],2,'#2a1a40');
        }
        g.restore();
      },
      // It stands in the ground a while.
      draw(view,g,t,e,age) {
        g.save();g.globalAlpha=clamp((e.duration-age)/.5);
        sword(g,e.x,e.y-38,Math.PI/2,42);
        if(age<.25){g.globalAlpha=1-age/.25;pen(g).glow(e.x,e.y-8,e.radius*1.3,'#c8a0ffd0');ring(g,e.x,e.y,e.radius*(.4+age*2.4),e.radius*(.4+age*2.4),pale,3)}
        g.restore();
      }
    },
    roadcut:{duration:.6,shake:.35,draw(view,g,t,e,age) {
      const f=clamp(age/.6),{points,half}=e;
      g.save();g.globalAlpha=1-f;
      band(g,points,half*2,'#a070ff40');
      // A crescent of sword qi that runs to the far end.
      const k=Math.min(points.length-1,Math.floor(clamp(age/.22)*points.length)),at=points[k];
      for(const [c,w] of [['#8a50ff',16],[pale,6]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(at.x+30,at.y,44,half,0,Math.PI*.62,Math.PI*1.38);g.stroke()}
      band(g,points,5,pale);
      g.restore();
    }},
    swordflight:{duration:.7,draw(view,g,t,e,age) {
      g.save();g.globalAlpha=1-clamp(age/.7);
      const line=[{x:e.x,y:e.y-28},{x:e.tx,y:e.ty-28}];
      band(g,line,12,'#8a50ff70','round');band(g,line,3,pale,'round');
      g.restore();
    }},
    demise:demise(['#b48cff','#e8dcff','#3d3758'])
  }});
})();
