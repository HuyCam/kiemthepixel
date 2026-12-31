// Độc Hạt Nữ Vương and her venom, seen. Stand-in: the Ngũ Độc hero in plum black and poison green,
// with a code-drawn scorpion tail that arches over her and two pincers; her scorpions are drawn
// here as well. Uses `VK.bossArt`, see patriarch-art.js. Dev mode only.
(() => {
  const {art,surface,pen,monsters}=VK;
  const {add,frames,frame,ring,disc,ramp,demise,clamp}=VK.bossArt;
  const tau=2*Math.PI,round=Math.round;
  const robe=ramp(['#14081c','#26102f','#3b1747','#562266','#763488','#9a52a8','#c884cc']);
  const venom='#8cf03c',pale='#e4ffb8',dark='#170a12',shell='#7c1c34',lit='#b4324a';

  frames('scorpion-queen','hero_venom',{cell:[55,68],foot:[26,64],run:8,cast:17},{rim:[130,220,50],scale:1.24,tall:68,
    dye(r,g,b,u,v) {
      const light=(r*3+g*4+b)/8,hi=Math.max(r,g,b),lo=Math.min(r,g,b);
      if(r>160&&g>100&&b>70&&r>g&&g>b&&r-b>38&&g<r*.9)return [round(r*.96),round(g*.9),round(b*.9)];
      // Silver and gold turn to venom green, hair stays black.
      if(light>165)return [round(light*.62),Math.min(255,round(light*1.1)),round(light*.3)];
      if(v<.5&&light<80&&hi-lo<40)return [round(light*.35),round(light*.2),round(light*.4)];
      return robe(light+10,30);
    }});

  // The tail: beads from behind her hips up over her head, the sting hanging before her. `jab`
  // from 0 to 1 throws it forward.
  function tail(g,t,x,y,face,jab) {
    const sway=Math.sin(t*2.6)*3;
    const at=q=>{
      const p0=[-8,-14],p1=[-52-jab*-6,-30],p2=[-34+jab*34,-104+jab*12+sway],p3=[14+jab*34,-78+jab*30+sway];
      const k=1-q,mix=i=>k*k*k*p0[i]+3*k*k*q*p1[i]+3*k*q*q*p2[i]+q*q*q*p3[i];
      return [x+face*mix(0),y+mix(1)];
    };
    const beads=9;
    for(const [c,grow] of [[dark,2],[shell,0],[lit,-3.4]])for(let i=0;i<beads;i++) {
      const [u,v]=at(i/beads),n=8.5-i*.45;
      disc(g,u,v-(grow<0?2:0),Math.max(1,n+grow),c);
    }
    const [u,v]=at(1),[pu,pv]=at(.9),a=Math.atan2(v-pv,u-pu);
    disc(g,u,v,9,dark);disc(g,u,v,7,lit);disc(g,u-1,v-2,3,'#e86478');
    // The barb turns down toward whoever stands before her.
    const b=a+face*.9;
    for(const [c,w] of [[dark,6],[venom,3]]) {
      g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(u+Math.cos(a)*5,v+Math.sin(a)*5);
      g.quadraticCurveTo(u+Math.cos(a)*16,v+Math.sin(a)*16,u+Math.cos(b)*19,v+Math.sin(b)*19);g.stroke();
    }
    const drip=(t*1.3)%1;
    disc(g,u+Math.cos(b)*19,v+Math.sin(b)*19+drip*22,2.4*(1-drip)+.6,venom);
  }
  // A pincer on a jointed arm.
  function pincer(g,x,y,face,side,open) {
    const sx=x+side*9,sy=y-28,ex=x+side*27,ey=y-20,hx=x+side*31+face*5,hy=y-33;
    for(const [c,w] of [[dark,7],[shell,4]]) {
      g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(sx,sy);g.lineTo(ex,ey);g.lineTo(hx,hy);g.stroke();
    }
    disc(g,hx,hy,7,dark);disc(g,hx,hy,5.5,lit);
    for(const k of [-1,1]) {
      const a=-Math.PI/2+side*.25+k*open;
      for(const [c,w] of [[dark,6],[lit,3]]) {
        g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(hx,hy-2);
        g.quadraticCurveTo(hx+Math.cos(a)*14+k*4,hy+Math.sin(a)*14,hx+Math.cos(a)*14-k*1,hy+Math.sin(a)*14-3);g.stroke();
      }
    }
  }
  function figure(view,g,t,x,y,u) {
    const move=u.move?.kind,face=u.face<0?-1:1,name='scorpion-queen',tall=art.pose[name][0];
    disc(g,x,y,30,'#245c0870',11);ring(g,x,y,31+Math.sin(t*4)*2,12,'#8cf03ca0',1.5);
    // Up in the leap of an execution.
    const hop=move==='execution'?Math.sin(clamp(u.move.hop||0)*Math.PI)*46:0;
    let dx=0,dy=-round(hop);
    if(u.moving&&!move)dy=-round(Math.abs(Math.sin((t+u.id*.61)*9)));
    if(move==='execution'&&!u.move.from)dy=3;
    if(u.charge>0)dx=-3*face;else if(u.sieging&&u.cd>1.15)dx=5*face;
    const jab=move==='spray'?clamp(u.move.t/monsters['scorpion-queen'].spray.wind*2-1):u.charge>0||u.sieging&&u.cd>1.15?.8:0;
    tail(g,t+u.id,x+dx,y+dy,face,jab);
    const faded=g.globalAlpha;
    if(u.hit>.08)g.globalAlpha=.64;
    art.paint(g,frame(t,u,name,8,move),x+dx,y+dy,tall,0,face<0);
    g.globalAlpha=faded;
    const open=.3+Math.abs(Math.sin(t*(move?9:3)))*.25;
    pincer(g,x+dx,y+dy,face,-face,open);pincer(g,x+dx,y+dy,face,face,open);
    if(move==='brood')for(let i=0;i<3;i++){const q=(t*1.3+i/3)%1;ring(g,x,y,20+q*60,8+q*24,venom,2.5*(1-q))}
  }

  // ---- The scorpions ----
  // Two steps of one small picture, facing right, at two pixels a world unit.
  function scorpion(step) {
    const s=surface(60,44),line=(c,w,points)=>{
      s.strokeStyle=c;s.lineWidth=w;s.beginPath();
      points.forEach(([u,v],i)=>s[i?'lineTo':'moveTo'](u,v));s.stroke();
    };
    disc(s,28,39,22,'#10040880',5);
    for(let i=0;i<4;i++) {
      const u=20+i*6,out=(i+step)%2?4:-3;
      line(dark,5,[[u,31],[u+out-2,25+i%2*2],[u+out,40]]);line(lit,2,[[u,31],[u+out-2,25+i%2*2],[u+out,39]]);
    }
    for(const [c,grow] of [[dark,2],[shell,0]]) {
      disc(s,28,31,13+grow,c,7+grow);disc(s,41,31,7+grow,c,6+grow);
      for(const [u,v,n] of [[17,28,6],[11,22,5.4],[10,15,4.8],[14,9,4.4],[21,6,4]])disc(s,u,v,n+grow,c);
    }
    disc(s,27,28,8,lit,3);
    // The sting and the pincers.
    line(dark,6,[[23,6],[31,8],[32,15]]);line(venom,3,[[23,6],[31,8],[32,14]]);
    for(const [v,k] of [[24,-1],[37,1]]) {
      line(dark,5,[[43,31],[50,v]]);line(shell,2.4,[[43,31],[50,v]]);
      disc(s,52,v,6,dark);disc(s,52,v,4,lit);line(dark,3,[[54,v-k*1],[59,v+k*1]]);
    }
    disc(s,43,29,1.6,pale);
    return {image:s.canvas,x:30,y:40,scale:.5};
  }
  art.skin('scorpion','rogue',()=>scorpion(0));
  art.skin('scorpion-step','rogue',()=>scorpion(1));
  art.pose.scorpion=art.pose['scorpion-step']=[18];
  const {raider}=VK.siegeArt;
  VK.siegeArt.raider=(view,g,key,u,t,x,y)=>
    raider(view,g,key==='scorpion'&&u.moving&&Math.floor((t+u.id*.13)*12)%2?'scorpion-step':key,u,t,x,y);

  // ---- The marks ----
  function wedge(g,e,r) {
    g.beginPath();g.moveTo(e.x,e.y);g.arc(e.x,e.y,Math.max(0,r),e.angle-e.spread,e.angle+e.spread);g.closePath();
  }
  function floor(g,t,x,y,m) {
    const move=m.move,def=monsters['scorpion-queen'];
    if(move?.kind!=='spray')return;
    const e={x:move.x,y:move.y,angle:move.angle,spread:def.spray.spread},full=clamp(move.t/def.spray.wind);
    g.fillStyle='#8cf03c30';wedge(g,e,move.reach);g.fill();
    g.strokeStyle=dark;g.lineWidth=4;g.stroke();g.strokeStyle=venom;g.lineWidth=2;g.stroke();
    g.fillStyle='#8cf03c58';wedge(g,e,move.reach*full);g.fill();
  }
  // Green dots over the head, one a stack; a red claw mark on whom she is about to take.
  const {over}=VK.siegeArt;
  VK.siegeArt.over=(view,g,t,lang,onscreen)=>{
    over(view,g,t,lang,onscreen);
    const {game}=view.siege;
    for(const m of game.enemies) {
      if(m.kind!=='scorpion-queen'||!(m.hp>0))continue;
      for(const {o,n} of m.stings??[]) {
        if(!onscreen(o.x,o.y))continue;
        const up=game.players.includes(o)?66:42;
        for(let i=0;i<n;i++) {
          const u=o.x+(i-(n-1)/2)*7,v=o.y-up-Math.sin(t*5+i)*1.2;
          disc(g,u,v,3.6,dark);disc(g,u,v,2.4,venom);
        }
      }
      const move=m.move;
      if(move?.kind!=='execution')continue;
      const full=clamp(move.t/monsters['scorpion-queen'].execution.wind),r=30-full*12,v=move.y-16;
      ring(g,move.x,v,r,r,dark,5);ring(g,move.x,v,r,r,'#ff4a5a',2.5);
      for(let i=0;i<4;i++) {
        const a=i*tau/4+t*3;
        g.strokeStyle='#ff4a5a';g.lineWidth=3;g.beginPath();
        g.moveTo(move.x+Math.cos(a)*(r+9),v+Math.sin(a)*(r+9));g.lineTo(move.x+Math.cos(a)*(r-4),v+Math.sin(a)*(r-4));g.stroke();
      }
    }
  };

  const puff=(n,far,color,duration=.5)=>({duration,draw(view,g,t,e,age) {
    const f=clamp(age/duration);
    g.save();g.globalAlpha=1-f;
    for(let i=0;i<n;i++){const a=i*2.4,d=far*Math.sqrt(f)*(.4+(i*29%60)/100);disc(g,e.x+Math.cos(a)*d,e.y-8-f*16+Math.sin(a)*d*.6,3+(i%3),color)}
    g.restore();
  }});
  add('scorpion-queen',{color:venom,figure,floor,effects:{
    brood:{duration:.7,draw(view,g,t,e,age) {
      const f=clamp(age/.7);
      g.save();g.globalAlpha=1-f;pen(g).glow(e.x,e.y-10,70,'#8cf03c90');ring(g,e.x,e.y,90*f,36*f,venom,4);g.restore();
    }},
    stingspray:{duration:.45,draw(view,g,t,e,age) {
      const f=clamp(age/.45);
      g.save();g.globalAlpha=1-f*f;
      for(let i=0;i<26;i++) {
        const a=e.angle+e.spread*((i*.618%1)*2-1),d=e.radius*clamp(f*1.6-(i%5)*.08),long=13;
        for(const [c,w] of [[dark,4],[i%2?venom:pale,2]]) {
          g.strokeStyle=c;g.lineWidth=w;g.beginPath();
          g.moveTo(e.x+Math.cos(a)*Math.max(0,d-long),e.y-14+Math.sin(a)*Math.max(0,d-long));
          g.lineTo(e.x+Math.cos(a)*d,e.y-14+Math.sin(a)*d);g.stroke();
        }
      }
      g.restore();
    }},
    execute:{duration:.7,shake:.2,draw(view,g,t,e,age) {
      const f=clamp(age/.7);
      g.save();g.globalAlpha=1-f;
      for(const k of [-9,0,9]) {
        for(const [c,w] of [[dark,7],['#ff5a6a',3.5]]) {
          g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(e.x+k+14,e.y-44);
          g.lineTo(e.x+k+14-28*clamp(f*4),e.y-44+40*clamp(f*4));g.stroke();
        }
      }
      // What she drinks goes back to her.
      const to=view.pos.get('m'+e.id);
      if(to)for(let i=0;i<8;i++) {
        const q=clamp(f*1.8-i*.07);
        disc(g,e.x+(to.x-e.x)*q,e.y-16+(to.y-40-e.y+16)*q-Math.sin(q*Math.PI)*24,3,pale);
      }
      g.restore();
    }},
    scorpiongone:puff(5,18,'#7c1c34',.4),
    demise:demise(['#8cf03c','#763488','#e4ffb8'])
  }});
})();
