// Kim Chung Cuồng Tăng and his bell, seen. Stand-in: the Thiếu Lâm hero, larger, bronze-skinned and
// wild-bearded in a saffron robe; the great bell on his back, his beads, the golden bell around him
// and its rings are code-drawn. Uses `VK.bossArt`, see patriarch-art.js. Dev mode only.
(() => {
  const {art,pen,monsters}=VK;
  const {add,frames,frame,ring,disc,ramp,demise,clamp}=VK.bossArt;
  const tau=2*Math.PI,round=Math.round;
  const ink='#1d1008',gold='#ffd65c',pale='#fff3c4';
  const saffron=ramp(['#2e0e04','#551a06','#86300a','#b84c0e','#e06f14','#f79a2a']);
  const skin=(r,g,b)=>r>150&&g>90&&b>60&&r>g&&g>b&&r-b>38&&g<r*.88&&g>r*.52;

  // A bushy black beard under the face of the side view, which looks right, and a red eye.
  function beard(body,d,w,h) {
    let left=w,right=0,top=h;
    // Only the head: the first skin from above, not a hand on the staff.
    for(let j=2;j<34&&top===h;j++)for(let i=24;i<50;i++) {
      const n=(j*w+i)*4;
      if(d[n+3]>110&&skin(d[n],d[n+1],d[n+2])){top=j;break}
    }
    for(let j=top;j<Math.min(h,top+10);j++)for(let i=24;i<50;i++) {
      const n=(j*w+i)*4;
      if(d[n+3]>110&&skin(d[n],d[n+1],d[n+2])){left=Math.min(left,i);right=Math.max(right,i)}
    }
    if(!right)return;
    const chin=top+8,mid=round((left+right)/2)+2;
    [3,4,5,5,4,4,2,1].forEach((half,k)=>{
      for(let i=mid-half;i<=mid+half;i++)body[(chin+k)*w+i]=(i+k)%3?[38,22,18]:[84,52,36];
    });
    for(let i=mid-2;i<=right;i++)body[(top+3)*w+i]=[38,22,18];
    body[(top+4)*w+right-2]=body[(top+4)*w+right-1]=[255,52,30];
  }
  frames('bell-tyrant','hero_monk',{cell:[74,64],foot:[37,61],run:8,cast:19},{rim:[255,196,70],scale:1.34,tall:74,
    dye(r,g,b) {
      const light=(r*3+g*4+b)/8;
      // His skin is cast bronze, as the bell's art has made it.
      if(skin(r,g,b))return [round(Math.min(255,r*.92)),round(g*.76),round(b*.42)];
      // Gold trim to dark maroon, red robe to saffron, brown trousers kept dark.
      if(r>160&&g>110&&b<g*.62)return [118,22,30];
      if(r>90&&g<r*.55)return saffron(light+18,28);
      return [round(light*.62),round(light*.5),round(light*.42)];
    },touch:beard});

  // The shape of a temple bell, `w` half its width at the lip and `h` tall, its lip at (x, y).
  function shape(g,x,y,w,h) {
    g.beginPath();g.moveTo(x-w,y);
    g.bezierCurveTo(x-w*.68,y-h*.22,x-w*.82,y-h,x,y-h);
    g.bezierCurveTo(x+w*.82,y-h,x+w*.68,y-h*.22,x+w,y);
  }
  // The great bronze bell he carries.
  function carried(g,t,x,y,swing,lit) {
    g.save();g.translate(x,y-58);g.rotate(swing);
    shape(g,0,58,27,58);g.closePath();g.fillStyle=lit?'#d9a63c':'#8a6326';g.fill();g.strokeStyle=ink;g.lineWidth=4;g.stroke();
    g.strokeStyle=lit?pale:'#c99a46';g.lineWidth=2;shape(g,-5,52,16,45);g.stroke();
    for(const [v,w] of [[56,25],[42,19],[18,16]]){ring(g,0,v,w,4,ink,4,0,Math.PI);ring(g,0,v,w,4,'#e8bd5c',1.5,0,Math.PI)}
    for(let j=0;j<2;j++)for(let i=-2;i<=2;i++){disc(g,i*7,25+j*8,2.6,ink);disc(g,i*7,25+j*8,1.6,'#f0c866')}
    ring(g,0,-4,6,6,ink,5);ring(g,0,-4,6,6,'#e8bd5c',2);
    g.restore();
  }
  function tyrant(view,g,t,x,y,u) {
    const face=u.face<0?-1:1,move=u.move?.kind,dashing=move==='charge'&&u.move.path,tall=art.pose['bell-tyrant'][0];
    disc(g,x,y,31,'#6a3a0860',12);ring(g,x,y,33+Math.sin(t*3)*2,12,'#ffc040a0',1.5);
    let dx=0,dy=u.moving?-round(Math.abs(Math.sin((t+u.id*.61)*5))*2):0;
    if(move&&!dashing)dy=-4-round(Math.sin(t*9)*1.5);
    if(u.charge>0)dx=-4*face;else if(u.sieging&&u.cd>1.15)dx=6*face;
    const faded=g.globalAlpha;
    // The wake of the charge.
    if(dashing)for(let i=3;i>0;i--){g.globalAlpha=faded*.35/i;art.paint(g,'bell-tyrant-run'+i,x-face*i*24,y,tall,0,face<0)}
    g.globalAlpha=faded;
    const swing=(u.moving?Math.sin((t+u.id*.61)*5)*.08:0)+(move==='toll'?Math.sin(t*26)*.13:0);
    carried(g,t,x+dx-face*23,y+dy,swing-face*.12,move==='toll'||u.bell>0);
    if(u.hit>.08)g.globalAlpha=faded*.64;
    art.paint(g,frame(t,u,'bell-tyrant',8,move),x+dx,y+dy,tall,0,face<0);
    g.globalAlpha=faded;
    // Heavy prayer beads slung across his chest.
    for(let i=0;i<=10;i++) {
      const q=i/10,u2=x+dx-face*13+face*q*27,v=y+dy-52+Math.sin(q*Math.PI)*19;
      disc(g,u2,v,3.6,ink);disc(g,u2,v,2.6,i===5?gold:'#6b2410');
    }
  }

  // Under everyone: how near one must stand to hurt him through the bell, and where the next moves go.
  function marks(g,t,x,y,m) {
    const move=m.move,def=monsters['bell-tyrant'];
    if(m.bell>0||move?.kind==='bell') {
      const full=m.bell>0?1:clamp(move.t/def.bell.wind),r=def.bell.near;
      disc(g,x,y,r,'#ffd65c14');
      for(let i=0;i<20;i++){const a=i*tau/20+t*.5;ring(g,x,y,r,r,'#4a2c08c0',4.5,a,a+.2*full);ring(g,x,y,r,r,gold,2,a,a+.2*full)}
    }
    if(move?.kind==='toll') {
      const {radius,wind}=def.toll;
      if(!move.r) {
        const full=clamp(move.t/wind);
        disc(g,x,y,radius,'#ff9a2014');disc(g,x,y,radius*full,'#ff9a2026');
        ring(g,x,y,radius,radius,'#3a1a04d0',5);ring(g,x,y,radius,radius,'#ffb03a',2.5);
      }
    } else if(move?.kind==='charge') {
      const full=move.path?1:clamp(move.t/def.charge.wind),{to}=move,a=Math.atan2(to.y-y,to.x-x),long=Math.hypot(to.x-x,to.y-y);
      g.save();g.translate(x,y);g.rotate(a);
      g.fillStyle='#ff8a1e30';g.fillRect(0,-22,long,44);g.fillStyle='#ff8a1e60';g.fillRect(0,-22,long*full,44);
      g.strokeStyle='#3a1a04d0';g.lineWidth=4;g.strokeRect(0,-22,long,44);g.strokeStyle='#ffb03a';g.lineWidth=1.5;g.strokeRect(0,-22,long,44);
      g.lineWidth=4;
      for(let d=(t*90)%34+8;d<long;d+=34){g.beginPath();g.moveTo(d-9,-13);g.lineTo(d,0);g.lineTo(d-9,13);g.stroke()}
      g.restore();
    }
  }
  // The ring of the toll, as it runs.
  function wave(g,x,y,r,alpha) {
    if(!(r>0))return;
    const faded=g.globalAlpha;
    g.globalAlpha=faded*alpha;
    ring(g,x,y,r,r,'#5a3206',9);ring(g,x,y,r,r,gold,5);ring(g,x,y,r,r,pale,1.5);ring(g,x,y,r*.88,r*.88,'#ffd65c80',3);
    g.globalAlpha=faded;
  }
  // The golden bell that shields him, much larger than a dark monk's.
  function shield(g,t,x,y,left) {
    const faded=g.globalAlpha,h=art.pose['bell-tyrant'][0]+44,w=56,low=y+7,top=low-h;
    if(left<1&&t*9%1<.45)g.globalAlpha=faded*.3;
    shape(g,x,low,w,h);g.fillStyle='#ffcf4a34';g.fill();
    g.strokeStyle='#4a2c08';g.lineWidth=6;g.stroke();g.strokeStyle=gold;g.lineWidth=3;g.stroke();
    ring(g,x,low,w,13,'#4a2c08',5);ring(g,x,low,w,13,gold,2.5);
    ring(g,x,low-17,w*.78,10,'#ffe9a8a0',1.5,0,Math.PI);ring(g,x,top+28,w*.56,7,'#ffe9a8a0',1.5,0,Math.PI);
    ring(g,x,top-7,8,8,'#4a2c08',5);ring(g,x,top-7,8,8,gold,2.5);
    // Seals that circle on its face.
    for(let i=0;i<10;i++) {
      const a=t*.9+i*tau/10;
      if(Math.sin(a)<0)continue;
      const u=x+Math.cos(a)*w*.72,v=low-h*.34+Math.sin(a)*9;
      g.strokeStyle=pale;g.lineWidth=1.2;g.strokeRect(u-3.5,v-4.5,7,9);disc(g,u,v,1.5,pale);
    }
    const {box}=pen(g),a=t*2.2%tau;
    box(x+Math.cos(a)*w*.55-1,top+20+Math.sin(a)*6,3,12,'#fffbe0');
    g.globalAlpha=faded;
  }
  function over(view,g,t,x,y,m) {
    const move=m.move;
    if(m.bell>0)shield(g,t,x,y,m.bell);
    else if(move?.kind==='bell') {
      const f=clamp(move.t/monsters['bell-tyrant'].bell.wind),{box}=pen(g);
      ring(g,x,y,100-44*f,40-27*f,'#4a2c08',5);ring(g,x,y,100-44*f,40-27*f,gold,2.5);
      for(let i=0;i<9;i++){const q=(t*1.8+i/9)%1;box(x+Math.cos(i*tau/9)*40,y-q*110+Math.sin(i*tau/9)*10,3,6,pale)}
    }
    if(move?.kind==='toll') {
      if(move.r)wave(g,x,y,move.r,1-.5*move.r/monsters['bell-tyrant'].toll.radius);
      // The sound gathers at the bell on his back.
      else for(let i=0;i<3;i++){const q=(t*3+i/3)%1;ring(g,x,y-62,20+q*34,20+q*34,'#ffd65c90',2.5-q*2)}
    }
  }
  const fading=(g,f,paint)=>{g.save();g.globalAlpha*=1-f*f;paint();g.restore()};
  add('bell-tyrant',{color:gold,figure:tyrant,floor:marks,over,effects:{
    bellraise:{duration:.6,shake:.2,draw(view,g,t,e,age) {
      const at=view.pos.get('m'+e.id)||e,f=clamp(age/.6);
      fading(g,f,()=>{pen(g).glow(at.x,at.y-44,90,'#ffe08ac0');ring(g,at.x,at.y,56+60*f,20+24*f,gold,4)});
    }},
    belldrop:{duration:.7,draw(view,g,t,e,age) {
      const at=view.pos.get('m'+e.id)||e,f=clamp(age/.7),{box}=pen(g);
      fading(g,f,()=>{for(let i=0;i<18;i++){const a=i*tau/18,px=at.x+Math.cos(a)*(44+f*26),py=at.y-46+Math.sin(a)*(48+f*14)+f*f*50;box(px-1,py-1,6,8,ink);box(px,py,4,6,i%3?gold:pale)}});
    }},
    // A blow from afar: it rings off the bell and flies back.
    bellclang:{duration:.35,draw(view,g,t,e,age) {
      const at=view.pos.get('m'+e.id)||e,f=clamp(age/.35);
      const a=Math.atan2(e.ty-at.y,e.tx-at.x),x=at.x+Math.cos(a)*44,y=at.y-40+Math.sin(a)*34;
      fading(g,f,()=>{
        ring(g,x,y,5+14*f,5+14*f,pale,2.5);
        for(let i=0;i<6;i++){const b=i*tau/6,d=6+16*f;pen(g).box(x+Math.cos(b)*d-1,y+Math.sin(b)*d-1,3,3,gold)}
        if(e.tower)return;
        const u=x+(e.tx-x)*f,v=y+(e.ty-18-y)*f,q=Math.max(0,f-.3),u2=x+(e.tx-x)*q,v2=y+(e.ty-18-y)*q;
        for(const [c,w] of [['#4a2c08',5],[gold,2.5]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(u2,v2);g.lineTo(u,v);g.stroke()}
      });
    }},
    belltoll:{duration:.7,shake:.4,draw(view,g,t,e,age) {
      const f=clamp(age/.7);
      fading(g,f,()=>pen(g).glow(e.x,e.y-56,70+60*f,'#ffd65ca0'));
    }},
    bellcharge:{duration:.5,draw(view,g,t,e,age) {
      const f=clamp(age/.5);
      fading(g,f,()=>{for(let i=0;i<6;i++){const q=i/5;disc(g,e.x+(e.tx-e.x)*q,e.y+(e.ty-e.y)*q-4,7+14*f,'#dcc596b0',5+8*f)}});
    }},
    demise:demise(['#ffd65c','#e06f14','#8a6326','#fff3c4'])
  }});
})();
