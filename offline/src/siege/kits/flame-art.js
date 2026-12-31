// Thương Thiên Kiếm Vũ, seen: he rises in ribbons of fire and hovers with his spear drawn back while
// ranks of lance Qi rush past him. A dragon lance takes shape above; at `volley.great` he thrusts his
// spear forward and it goes where he points. The lances, ribbons and rings are pixel art made here. He
// himself is PixelLab's (assets/emberstorm.png), as are the dragon lance, bursts, flames and broken ground. Timing comes from `volley`. Dev mode only.
(() => {
  const {art,pen,surface,arcane,volley}=VK;
  const ID=96,tau=2*Math.PI,round=Math.round;
  const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),ease=q=>{q=clamp(q);return q*q*(3-2*q)};
  const noise=(n,k=0)=>{const s=Math.sin(n*127.1+k*311.7+7.3)*43758.5453;return s-Math.floor(s)};
  const calm=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const age=(t,e)=>Math.max(0,t-e.start);
  const HIGH=34,FRAMES=4;
  // From the dark rim of a flame to its white heart.
  const FIRE=['#4a0d08','#8f1a0a','#d43a0c','#f8700f','#ffa726','#ffd75e','#fff3b4','#ffffff'];

  // ---- Lance Qi ----
  // One lance pointing right, in sprite pixels: a leaf blade with two hooked wings, and behind it a
  // tail of fire torn into tongues. Hard pixels, painted once for each frame.
  const L=132,H=46,TIP=L-3,NECK=L-40;
  const made=new Map();
  const once=(key,make)=>{if(!made.has(key))made.set(key,make());return made.get(key)};
  function heatAt(x,y,frame) {
    const v=y-H/2+.5,far=Math.abs(v);
    // The blade: narrow at the point, widest behind it, drawn in to the neck.
    if(x>=NECK&&x<=TIP) {
      const q=(TIP-x)/(TIP-NECK),w=q<.62?8.6*Math.sin(q/.62*Math.PI/2):8.6-5.6*(q-.62)/.38;
      if(far<=w)return far<1?7:far<w*.5?6:far<w-1.6?5:3;
    }
    // Wings that sweep forward from the neck, like the hooks of a halberd.
    const u=x-(NECK-4),wing=8+Math.sqrt(Math.max(0,u))*2.4;
    if(u>=0&&u<17&&far>7&&Math.abs(far-wing)<2.7-u*.13)return Math.abs(far-wing)<1.1?6:4;
    if(x>NECK+3)return -1;
    // The tail. `s` is 0 at its end and 1 at the neck.
    const s=x/(NECK+3),sway=Math.sin(x*.13+frame*tau/FRAMES)*2.6*(1-s);
    const tongue=1+.34*Math.sin(x*.31+frame*tau/FRAMES+(v>0?2:0))+.2*Math.sin(x*.83-frame*tau/FRAMES*2);
    const w=(1.2+10.5*Math.pow(s,.8))*tongue,d=Math.abs(v-sway)/w;
    if(d>1)return -1;
    // Torn open toward the end.
    if(s<.45&&noise(Math.floor((x+frame*9)/5),Math.floor(y/2))>.35+s*1.4)return -1;
    return clamp(Math.floor((1-d)*(2.5+5.6*s)+s*.9),0,7);
  }
  const lances=()=>once('lances',()=>Array.from({length:FRAMES},(_,frame)=>{
    const g=surface(L,H);
    for(let y=0;y<H;y++)for(let x=0;x<L;x++) {
      const h=heatAt(x,y,frame);
      if(h>=0){g.fillStyle=FIRE[h];g.fillRect(x,y,1,1);continue}
      // A dark red line round all of it keeps it clear on grass and on the road.
      if(heatAt(x-1,y,frame)>1||heatAt(x+1,y,frame)>1||heatAt(x,y-1,frame)>1||heatAt(x,y+1,frame)>1){g.fillStyle=FIRE[0];g.fillRect(x,y,1,1)}
    }
    return g.canvas;
  }));
  // One soft light, painted once: a gradient for each of so many lances would be slow.
  const light=()=>once('light',()=>{const g=surface(96,96);pen(g).glow(48,48,48,'#ff8a2ac0');return g.canvas});
  function shine(g,x,y,r,alpha=1,ry=r) {
    if(alpha<=0)return;
    const was=g.globalAlpha,mode=g.globalCompositeOperation;
    g.globalAlpha=was*Math.min(1,alpha);g.globalCompositeOperation='lighter';
    g.drawImage(light(),x-r,y-ry,2*r,2*ry);
    g.globalAlpha=was;g.globalCompositeOperation=mode;
  }
  // A lance with its point on (x, y), heading `angle`.
  function lance(g,x,y,angle,frame,size=1,alpha=1) {
    if(alpha<=0)return;
    const c=Math.cos(angle),s=Math.sin(angle);
    shine(g,x-c*26*size,y-s*26*size,40*size,.5*alpha,22*size+18*size*Math.abs(s));
    g.save();g.globalAlpha*=Math.min(1,alpha);g.translate(x,y);g.rotate(angle);
    g.scale(.72*size,.72*size*(c<0?-1:1));
    g.drawImage(lances()[(frame%FRAMES+FRAMES)%FRAMES],-TIP,-H/2);
    g.restore();
  }

  // ---- The hero ----
  // His own seconds since the cast, smooth between two steps of the rules.
  const seen=new WeakMap();
  const own=p=>p.spells?.find(a=>a.i===ID);
  function since(t,a) {
    let o=seen.get(a);
    if(!o)seen.set(a,o={age:a.age,at:t});
    else if(o.age!==a.age){o.age=a.age;o.at=t}
    return a.age+clamp(t-o.at,0,.05);
  }
  // He stays up there, pointing, until the blast is spent, which is after the rules are done with it.
  const DOWN=volley.lands+.35,END=DOWN+.3,last=new WeakMap();
  const lift=s=>HIGH*ease(s/.34)*(1-ease((s-DOWN)/(END-DOWN)));
  // {a, s, up, free}: the cast, his seconds in it, how high he is, and whether he has let go of the pose.
  function state(t,p) {
    const a=own(p),bob=s=>calm()?0:lift(s)+Math.sin(s*7)*1.6*clamp((s-.3)*4)*clamp((DOWN-s)*4);
    if(a) {
      const s=since(t,a);
      last.set(p,{a,s,t});
      return {a,s,up:bob(s)};
    }
    const l=last.get(p);
    if(!l)return null;
    const s=l.s+t-l.t;
    // Broken off before its end, or he has fallen, or it is over.
    if(l.s<volley.lands-.15||!(p.hp>0)||s>=END||s<l.s){last.delete(p);return null}
    // He may already walk or strike again: then he drops to the ground at once.
    if(p.moving||p.attack>0)l.left??=t;
    if(l.left===undefined)return {a:l.a,s,up:bob(s)};
    const q=(t-l.left)/.12;
    if(q>=1){last.delete(p);return null}
    return {a:l.a,s,up:bob(s)*(1-q),free:true};
  }

  // ---- His own pictures ----
  // Five rows and three mirrored ones, as in atlas.js. Columns: 5 to rise, 4 with the spear drawn back,
  // 5 of the thrust. `tip` is where the blade ends in the thrust, from his feet, unmirrored.
  const body={w:84,h:89,x:42,y:74,ways:[[2,-1],[1,1],[0,1],[1,-1],[2,1],[4,1],[3,1],[4,-1]],
    tip:[[0,4],[29,-9],[-28,-25],[0,-48],[-26,-42]]};
  art.sheet('emberstorm',{emberstorm:[0,0,1176,445]});
  art.sheet('skystake',{skystake:[0,0,190,225]});
  function column(s) {
    const c=s-volley.great;
    if(c>=0)return c<.05?9:c<.1?10:c<.16?11:12+Math.floor(c*8)%2;
    if(s<.36)return Math.min(4,Math.floor(s/.36*5));
    return 5+[0,1,2,3,2,1][Math.floor((s-.36)*9)%6];
  }
  // How far along his aim he leans: back before the thrust, then hard forward.
  function reachOut(s) {
    const c=s-volley.great;
    return c<0?-6*ease((c+.3)/.26):c<.06?-6+18*c/.06:12-5*ease((c-.06)/.3);
  }
  const flat=c=>once('flat'+c,()=>{
    const img=art.image('emberstorm'),g=surface(1176,445);
    g.drawImage(img,0,0);g.globalCompositeOperation='source-in';g.fillStyle=c;g.fillRect(0,0,1176,445);
    return g.canvas;
  });
  const place=(s,angle)=>{const n=reachOut(s);return [Math.cos(angle)*n,Math.sin(angle)*n*.7]};
  function hero(g,s,angle,x,y,shine) {
    const [row,flip]=body.ways[art.heading(angle)],{w,h}=body,col=column(s),c=s-volley.great;
    const put=(img,px,py,i=0,j=0)=>{
      g.save();g.translate(round(px*2)/2,round(py*2)/2);g.scale(.75*flip,.75);
      g.drawImage(img,col*w,row*h,w,h,i-body.x,j-body.y,w,h);g.restore();
    };
    const [dx,dy]=place(s,angle),was=g.globalAlpha;
    // Burning shapes of himself are left behind by the thrust.
    if(c>=0&&c<.24&&!calm())for(let k=3;k>0;k--) {
      g.globalAlpha=was*(1-c/.24)*(.55-k*.13);
      put(flat(k>1?'#d43a0c':'#ffa726'),x+dx-Math.cos(angle)*k*9,y+dy-Math.sin(angle)*k*6);
    }
    g.globalAlpha=was*shine;
    for(const [n,colour] of [[2,'#ff9a2e90'],[1,'#fff0a8']])for(const [i,j] of [[n,0],[-n,0],[0,n],[0,-n]])put(flat(colour),x+dx,y+dy,i,j);
    g.globalAlpha=was;
    put(art.image('emberstorm'),x+dx,y+dy);
  }
  // The point of his spear once it is out.
  function point(s,angle,x,y) {
    const [row,flip]=body.ways[art.heading(angle)],[u,v]=body.tip[row],[dx,dy]=place(s,angle);
    return [x+u*flip+dx,y+v+dy];
  }
  function hold(t,p) {
    const o=state(t,p);
    if(!o)return null;
    if(o.free)return {up:o.up};
    const {angle}=o.a,shine=clamp(o.s*5)*clamp((END-o.s)*4);
    return {angle,way:art.heading(angle),up:o.up,shine,draw:(g,x,y)=>hero(g,o.s,angle,x,y,shine)};
  }
  // Ribbons of fire that wind up around him and open out above. `near` is the half in front.
  function ribbons(g,s,x,y,near) {
    const still=calm(),grow=ease(s/.42),gone=clamp((s-volley.wind+.05)/.24),show=1-gone;
    if(show<=0)return;
    const {box}=pen(g),turn=still?0:s*8,top=112*grow,out=[];
    g.save();g.globalAlpha*=show;
    for(let k=0;k<3;k++)for(let i=0;i<150;i++) {
      const q=i/149,a=turn+k*tau/3-q*7.6,side=Math.sin(a);
      if(side>0!==near)continue;
      const rise=q*top,wide=(17+10*Math.sin(q*3)+30*q*q*q)*(1+gone*1.4);
      const px=x+Math.cos(a)*wide,py=y+2+side*wide*.34-rise;
      // Thick in the middle of its length, thin at both ends.
      const w=1+4.4*Math.sin(Math.PI*clamp(q*1.06))*(.75+.25*side);
      out.push([px,py,w]);
    }
    // First the red edge of all of it, then the gold, then the white heart, so that it reads as cloth.
    for(const [px,py,w] of out)box(px-w/2-1,py-w/2-1,w+2,w+1.5,FIRE[2]);
    for(const [px,py,w] of out)box(px-w/2,py-w/2,w,w-.5,FIRE[4]);
    for(const [px,py,w] of out)if(w>2)box(px-w/4,py-w/4,w/2,w/2,FIRE[6]);
    g.restore();
  }
  // Sparks drawn up into him.
  function embers(g,s,x,y) {
    if(calm()||s>volley.wind+.2)return;
    const {box}=pen(g);
    for(let i=0;i<16;i++) {
      const q=(s*1.7+noise(i))%1,a=noise(i,2)*tau,r=(1-q)*62;
      box(x+Math.cos(a)*r,y-18+Math.sin(a)*r*.6-q*18,q>.6?1:2,q>.6?1:2,FIRE[4+i%3]);
    }
  }
  // Where the lances wait behind him, in a fan: [across, back, seconds at which each appears].
  const fan=[0,-1,1,-2,2,-3,3].map((n,i)=>[n*17,30+Math.abs(n)*7,.1+i*.05]);
  function waiting(g,s,x,y,angle) {
    const c=Math.cos(angle),v=Math.sin(angle),go=Math.max(0,s-volley.wind),run=go*volley.pace*1.1;
    if(run>arcane[ID].reach)return;
    for(const [i,[across,back,from]] of fan.entries()) {
      const show=clamp((s-from)/.12)*clamp((arcane[ID].reach-run)/60);
      if(show<=0)continue;
      const ahead=run-back+(1-show)*-14,bob=calm()?0:Math.sin(s*13+i)*1.4*(go?0:1);
      lance(g,x+c*ahead-v*across,y-24+v*ahead+c*across*.8-Math.abs(across)*.16+bob,angle,Math.floor(s*16)+i,.62+.1*show,show*.95);
    }
  }
  // The dragon lance takes shape high behind him before he points; `course` below takes it on.
  const FORM=.42;
  function forming(g,t,s,x,y,angle) {
    const q=(s-volley.great+FORM)/FORM;
    if(q<=0||q>=1)return;
    const at=course({x,y,angle,...guess(x,y,angle)},0),back=(1-ease(q))*-26,shake=calm()?0:Math.sin(s*60)*q;
    dragonLance(g,at.x+Math.cos(at.angle)*back+shake,at.y+Math.sin(at.angle)*back,at.angle,t,ease(q*1.2)*.95);
  }
  (VK.worn??=[]).push({on:p=>p.school===3&&(!!own(p)||last.has(p)),hold,
    back(g,t,x,y,p) {
      const o=state(t,p);
      if(!o||o.free)return;
      const {a,s,up}=o;
      shine(g,x,y-22-up,58,clamp(s*4)*clamp((END-s)*4)*.8);
      waiting(g,s,x,y-up*.6,a.angle);
      ribbons(g,s,x,y-up*.35,false);
    },
    front(g,t,x,y,p) {
      const o=state(t,p);
      if(!o||o.free)return;
      const {a:{angle},s,up}=o,c=s-volley.great;
      ribbons(g,s,x,y-up*.35,true);
      embers(g,s,x,y-up);
      forming(g,t,s,x,y,angle);
      if(c<0||c>.3)return;
      // The thrust: a white star at the point of the spear, and rings of fire driven out ahead of it.
      const [px,py]=point(s,angle,x,y-up),q=c/.3,{box}=pen(g);
      shine(g,px,py,46*(1-q*.4),1.3*(1-q));
      if(q<.4){const n=round(20*(1-q));box(px-n,py-1,2*n,2,FIRE[7]);box(px-1,py-n,2,2*n,FIRE[7]);box(px-4,py-4,8,8,FIRE[7])}
      if(calm())return;
      for(let n=0;n<3;n++) {
        const k=(c-n*.05)/.2;
        if(k<=0||k>=1)continue;
        g.save();g.translate(px+Math.cos(angle)*46*k,py+Math.sin(angle)*37*k);g.rotate(angle);g.globalAlpha*=1-k;
        for(const [colour,w] of [[FIRE[2],4],[FIRE[5],2]]){g.strokeStyle=colour;g.lineWidth=w;g.beginPath();g.ellipse(0,0,5+6*k,11+22*k,0,0,tau);g.stroke()}
        g.restore();
      }
    }});

  // ---- The volley ----
  // Every rank has its lances at other places across the lane: [across, ahead or behind, size].
  const ranks=Array.from({length:volley.waves},(_,n)=>Array.from({length:7},(_,i)=>{
    const {lane}=arcane[ID];
    return [((i+.5)/7*2-1)*(lane-2)+(noise(n*9+i,3)-.5)*13,(noise(n*9+i,5)-.5)*46,.72+.28*noise(n*9+i,7)];
  }));
  const PAST=54;
  function flying(t,e) {
    const s=volley.wind+age(t,e),c=Math.cos(e.angle),v=Math.sin(e.angle),{reach}=arcane[ID],out=[];
    for(let n=0;n<volley.waves;n++) {
      const front=volley.front(n,s);
      if(front<-volley.behind||front>reach+PAST+30)continue;
      for(const [i,[across,off,size]] of ranks[n].entries()) {
        const head=front+off,show=clamp((head+volley.behind+10)/70)*clamp((reach+PAST-head)/PAST);
        if(show<=0)continue;
        // They come down from above his head to the height of a chest.
        const high=16+30*clamp((40-head)/(volley.behind+40));
        out.push({x:e.x+c*head-v*across,y:e.y+v*head+c*across,high,size,show,frame:Math.floor(t*18)+i+n});
      }
    }
    return out;
  }
  const lasts=(arcane[ID].reach+PAST+30+volley.behind)/volley.pace+volley.every*(volley.waves-1);

  // ---- Where they strike ----
  // The starburst of the discipline's thrust, five frames, with sparks that fly on.
  function burst(g,x,y,a,angle,seed) {
    const q=a/.34;
    if(q>=1)return;
    shine(g,x,y,34,.75*(1-q));
    g.save();g.translate(x,y);g.rotate(noise(seed)*tau);
    const size=.72+.3*noise(seed,1);g.scale(size,size);
    // The star alone: the dragon's tail in the left half of these frames would lie about like chains.
    const [n,left,u]=[[5,64,26],[6,64,27],[7,52,42],[8,52,38],[9,60,32]][Math.min(4,Math.floor(q*5))];
    art.stamp(g,'flamefx',n*120+left,64,120-left,72,u,37,0,0);
    g.restore();
    if(q<.3){const {box}=pen(g);box(x-9,y-1,18,2,'#fff');box(x-1,y-9,2,18,'#fff')}
    if(calm())return;
    const {box}=pen(g);
    for(let i=0;i<7;i++) {
      const d=angle+(noise(seed+i,2)-.5)*2,far=(14+46*noise(seed+i,3))*(1-(1-q)**2),w=q<.5?2:1;
      box(x+Math.cos(d)*far,y+Math.sin(d)*far+q*q*12,w+1,w,FIRE[q<.4?6:q<.7?4:2]);
    }
  }

  // ---- The dragon lance ----
  // PixelLab's spear with the dragon round it, laid along its way in a sheath of fire.
  function dragonLance(g,x,y,angle,t,alpha) {
    const c=Math.cos(angle),v=Math.sin(angle);
    shine(g,x-c*50,y-v*50,84,alpha*.6,60);
    for(let i=3;i>0;i--)lance(g,x-c*i*24,y-v*i*24,angle,Math.floor(t*20)+i,2-i*.17,alpha*(.6-i*.14));
    lance(g,x+c*9,y+v*9,angle,Math.floor(t*20),2,alpha*.95);
    g.save();g.globalAlpha*=alpha;g.translate(x,y);g.rotate(angle-Math.PI/2);
    if(c<0)g.scale(-1,1);
    art.stamp(g,'skyspear',(1+Math.floor(t*14)%4)*64,0,64,224,33,219,0,0);
    g.restore();
  }
  // After it lands: the picture already has the landing angle and level dirt.
  function plantedLance(g,x,y,angle,alpha) {
    g.save();g.globalAlpha*=alpha;
    art.stamp(g,'skystake',0,0,190,225,133,220,x,y,Math.cos(angle)<0);
    g.restore();
  }
  // Where its point is `q` of the way: from high behind him down into the ground at the target.
  function course(e,q) {
    // High enough, and to one side when he faces up or down, to pass clear of him as he points.
    const c=Math.cos(e.angle),v=Math.sin(e.angle);
    const from={x:e.x-c*62-(c<0?-95:95)*Math.abs(v),y:e.y-154+Math.min(0,v)*70};
    // It hangs there aimed at the open road, and swings to its mark as it starts.
    const to=guess(e.x,e.y,e.angle),aim=o=>Math.atan2(o.ty+3-from.y,o.tx-from.x),was=aim(to),now=aim(e);
    const turn=Math.atan2(Math.sin(now-was),Math.cos(now-was))*ease(q/.12);
    return {x:from.x+(e.tx-from.x)*q,y:from.y+(e.ty+3-from.y)*q,angle:was+turn};
  }
  // Where it would fall with nobody ahead, as in the rules.
  function guess(x,y,angle){const n=arcane[ID].reach*.55;return {tx:x+Math.cos(angle)*n,ty:y+Math.sin(angle)*n}}

  // ---- The great burst ----
  // A ring of force on the ground, broken into hard pieces.
  function ring(g,x,y,r,width,c,seed) {
    if(r<=0||width<=0)return;
    const n=Math.max(16,round(r*1.5)),{box}=pen(g);
    for(let i=0;i<n;i++) {
      if(noise(Math.floor(i/5),seed)<.16)continue;
      const a=i/n*tau,w=width*(.6+.7*noise(i,seed+1));
      box(x+Math.cos(a)*r-w,y+Math.sin(a)*r*.64-w*.4,w*2,Math.max(1,w*.9),c);
    }
  }
  const BOOM=1.35;
  function broken(g,e,a) {
    const show=clamp(a*14)*clamp((BOOM-a)/.5),{x,y,radius}=e;
    g.save();g.globalAlpha*=show;
    pen(g).glow(x,y,radius*1.25,'#ff5a14a0');
    art.stamp(g,'demon',1120,0,216,156,109,73,x,y);
    // Its cracks glow white hot at first.
    g.globalCompositeOperation='lighter';g.globalAlpha*=clamp(1-a/.7);
    art.stamp(g,'demon',1120,0,216,156,109,73,x,y);
    g.restore();
    for(const [from,far,w,c] of [[0,1.95,6,FIRE[2]],[0,1.9,4,FIRE[4]],[0,1.84,2,FIRE[7]],[.14,1.4,4,FIRE[3]],[.14,1.36,2,FIRE[6]]]) {
      const q=(a-from)/.5;
      if(q<=0||q>=1)continue;
      g.save();g.globalAlpha*=1-q*q;ring(g,x,y,radius*far*(1-(1-q)**2.4),w*(1-q*.6),c,far*10);g.restore();
    }
  }
  function boom(view,g,t,e) {
    const a=age(t,e),{x,y}=e,still=calm(),{box,poly}=pen(g);
    if(!still&&a<.1&&!view.quake)view.quake={x,y,start:e.start,duration:.5};
    // The flash, then long blades of light.
    if(a<.3)shine(g,x,y-18,150*(1-a),1.5*(1-a/.3),110*(1-a));
    if(a<.2) {
      const q=a/.2;
      g.save();g.globalAlpha*=1-q;
      for(let i=0;i<11;i++) {
        const d=-Math.PI*(i+.5)/11+(noise(i,11)-.5)*.2,far=(76+66*noise(i,12))*(.5+.5*q),w=5*(1-q)+1,c=Math.cos(d),v=Math.sin(d);
        poly([x-v*w,y-14+c*w,x+c*far,y-14+v*far,x+v*w,y-14-c*w].map(round),i%3?FIRE[6]:FIRE[7]);
      }
      g.restore();
    }
    // PixelLab's blast, twice over: the large one, then a second at its heart.
    for(const [from,size,step] of [[0,1.75,.075],[.13,1.1,.065]]) {
      const n=Math.floor((a-from)/step);
      if(a<from||n>7)continue;
      g.save();g.translate(x,y+4);g.scale(size,size);art.stamp(g,'skyspear',n*160,224,160,128,77,105,0,0);g.restore();
    }
    if(still)return;
    // Splinters of the lance, each on its own arc with a tail behind it, and sparks that float up.
    for(let i=0;i<30;i++) {
      const life=.45+.5*noise(i,13),q=a/life;
      if(q>=1)continue;
      const d=noise(i,14)*tau,far=(44+92*noise(i,15))*(1-(1-q)**2),up=q*(1-q)*4*(20+58*noise(i,16));
      for(let k=0;k<3;k++) {
        const b=Math.max(0,1-k*.09),w=(i%4?2:3)-k*.7;
        box(x+Math.cos(d)*far*b,y-8*(1-q)+Math.sin(d)*far*.62*b-up*b,w,w,FIRE[clamp(7-k*2-Math.floor(q*4),1,7)]);
      }
    }
    for(let i=0;i<18;i++) {
      const q=(a-.15-.3*noise(i,17))/.85;
      if(q<=0||q>=1)continue;
      box(x+(noise(i,18)-.5)*130+Math.sin(q*7+i)*4,y+(noise(i,19)-.5)*60-q*64,q<.6?2:1,q<.6?2:1,FIRE[q<.4?6:q<.7?4:2]);
    }
  }
  // Pillars of flame all round it, from the middle outward.
  function pillars(e,a) {
    const out=[];
    for(let j=0;j<26;j++) {
      const inner=j>17,n=inner?8:18,b=(j%18+.5*(j%2))/n*tau,r=inner?.45:.95-.12*(j%2),f=(a-(inner?.05:.12)-noise(j,21)*.12)/(.6+.25*noise(j,22));
      if(f>0&&f<1)out.push({x:e.x+Math.cos(b)*e.radius*r,y:e.y+Math.sin(b)*e.radius*r*.66+4,f,flip:j%2>0,low:!inner&&j%3===0});
    }
    return out;
  }

  // Once it lands the dragon lance stays planted, then fades. Rules end at the blow.
  const STAY=3,FADE=.4;
  const lasting={loose:lasts+.05,pierce:.36,lance:volley.fly+STAY+FADE,blow:BOOM};
  VK.spellArt??={};
  VK.spellArt[ID]={
    duration:e=>e.type==='cast'?volley.wind+.35:lasting[e.type]||0,
    ground(view,g,t,e) {
      const a=age(t,e);
      if(e.type==='cast') {
        // The lotus circle of the discipline opens under him.
        const show=clamp(a*6)*clamp((e.duration-a)/.3),at=view.pos.get('me')||e;
        g.globalAlpha*=show;pen(g).glow(at.x,at.y,70,'#ff6a1e90');
        art.stamp(g,'aura',Math.min(6,Math.floor(a/.08))*216,112,216,156,109,80,at.x,at.y);
      } else if(e.type==='loose') {
        // Light on the grass under each lance.
        for(const o of flying(t,e))shine(g,o.x-Math.cos(e.angle)*16,o.y,24,.5*o.show,9);
      } else if(e.type==='lance'&&a<volley.fly) {
        const q=clamp(a/volley.fly);
        g.globalAlpha*=q;pen(g).glow(e.tx,e.ty,30+44*q,'#ff5a14a0');
        ring(g,e.tx,e.ty,arcane[ID].area*(1.5-.5*q),2,FIRE[4],3);
      } else if(e.type==='blow')broken(g,e,a);
    },
    pieces(view,g,t,e) {
      if(e.type==='loose')return flying(t,e).map(o=>({y:o.y,draw:()=>lance(g,o.x,o.y-o.high,e.angle,o.frame,o.size,o.show)}));
      if(e.type==='blow')return pillars(e,age(t,e)).map(o=>({y:o.y,draw:()=>art.fire(g,o.x,o.y,o.f,o.flip,o.low)}));
      return [];
    },
    draw(view,g,t,e) {
      const a=age(t,e);
      if(e.type==='pierce')e.hits.forEach(([x,y],n)=>burst(g,x,y-16,a-(n%4)*.02<0?0:a-(n%4)*.02,e.angle,Math.floor(x*3+y)+n));
      else if(e.type==='lance') {
        const q=clamp(a/volley.fly),at=course(e,calm()||a>=volley.fly?1:Math.pow(q,1.15));
        const fade=a<=volley.fly+STAY?1:clamp((volley.fly+STAY+FADE-a)/FADE);
        if(a>=volley.fly)plantedLance(g,at.x,at.y,at.angle,fade);
        else dragonLance(g,at.x,at.y,at.angle,t,fade);
      } else if(e.type==='blow')boom(view,g,t,e);
    }
  };

  // Its icon: three lances falling across a burning sky.
  (VK.spellIcons??={}).lancestorm=()=>{
    const g=surface(64,64),{glow,box}=pen(g);
    box(0,0,64,64,'#2a0806');glow(40,42,44,'#ff6a1ee0');glow(46,48,20,'#ffe08ac0');
    const one=(x,y,size)=>{g.save();g.translate(x,y);g.rotate(.8);g.scale(size,size);g.drawImage(lances()[0],-TIP,-H/2);g.restore()};
    one(30,60,.5);one(61,28,.5);one(57,57,.82);
    return g.canvas;
  };
  Object.assign(VK.arcaneIcons??={},{[ID]:'lancestorm'});
})();
