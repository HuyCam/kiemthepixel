// Effects of Cái Bang Chưởng Pháp. The emerald dragons are PixelLab art in
// assets/dragon.png; the golden glow, the leaping bolts and the palm wind are drawn in code.
(() => {
  const {pen,art}=VK,tau=2*Math.PI;
  const deep='#0f6b4c',jade='#2fc98a',pale='#c8ffe0',gold='#ffd84f',amber='#d98a1c',white='#fff6b8';
  // 8 looping frames a row: [y, width, height, pivot x, pivot y]. The pivot of the flying
  // three is the nose, the rising one stands on its lowest coil.
  const kinds={fly:[0,224,112,212,52],rise:[112,80,128,40,121],dive:[240,144,240,71,229],leave:[480,144,240,71,8]};
  function dragon(g,kind,frame,x,y,flip) {
    const [top,w,h,u,v]=kinds[kind];
    art.stamp(g,'dragon',Math.floor(frame)%8*w,top,w,h,u,v,x,y,flip);
  }
  function band(g,x,y,rx,ry,c,w,from=0,to=tau) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),0,from,to);g.stroke();
  }
  // A jagged bolt that leaps to a new shape 12 times a second.
  function bolt(g,t,seed,x,y,u,v,w=1.5) {
    const {line}=pen(g),long=Math.hypot(u-x,v-y)||1,n=Math.max(4,Math.round(long/13)),beat=Math.floor(t*12)*7+seed*13;
    for(let i=1,p=x,q=y;i<=n;i++) {
      const off=i<n?(i%2?1:-1)*(3+8*Math.abs(Math.sin(beat*3.7+i*12.9)*437.5%1)):0;
      const a=x+(u-x)*i/n-off*(v-y)/long,b=y+(v-y)*i/n+off*(u-x)/long;
      line(p,q,a,b,amber,w+1);line(p,q,a,b,white,w);p=a;q=b;
    }
  }
  // One lap around the hero in 12 frames of 176x128, and where the nose is in each.
  const noses=[[166,104],[171,55],[154,26],[127,6],[79,7],[42,20],[20,31],[4,50],[19,91],[36,117],[72,124],[122,120]];
  // The lap ends on the frame whose head looks along the aim: 2 is up, 1 up and right, 0 right, 11 down and right, 9 down.
  function exit(angle) {
    const flip=Math.cos(angle)<0,s=Math.sin(angle);
    return {flip,k:s<-.8?2:s<-.35?1:s>.8?9:s>.35?11:0};
  }
  // The ring stands around the hero, so its far half (`front` false) is drawn before them.
  function coil(g,t,x,y,e,front) {
    const age=Math.max(0,t-e.start),{wind}=VK.palms[e.i-VK.den],{flip,k}=exit(e.angle),{glow}=pen(g);
    const gone=e.type==='cast'?0:age/.22,f=Math.min(.999,age/wind);
    if(gone>=1)return;
    const frame=gone?k:(k+Math.floor(f*12))%12,[u,v]=noses[frame],head=Math.atan2(v-60,u-87);
    g.save();g.translate(Math.round(x*2)/2,Math.round(y*2)/2-22);g.scale(flip?-1:1,1);
    g.globalAlpha=Math.min(1,(1-gone)*2.5);
    if(!front)glow(0,8,70,'#ffc23a60');
    g.beginPath();g.rect(-90,front?0:-90,180,90);g.clip();
    // The body follows the head out of the palm, and at the end runs out after it.
    const from=gone||e.type!=='cast'?head+(k<2?.55:1):head-.6,to=head+(e.type==='cast'?Math.min(1,.2+f*1.7):1-gone)*tau-.6;
    g.beginPath();g.moveTo(0,0);g.arc(0,0,140,from,Math.max(from,to));g.clip();
    art.stamp(g,'dragon',frame%6*176,720+(frame>5?128:0),176,128,87,60,0,0);
    g.restore();
  }
  // A dragon on its way out: solid from `edge` onwards, loose Qi nearer to the hand.
  // `along` is how far its nose is from the hero. The head is always solid.
  function emerge(g,kind,frame,along,edge) {
    const [top,w,h,u,v]=kinds[kind],col=Math.floor(frame)%8*w,alpha=g.globalAlpha,step=6;
    const wide=kind==='fly',up=kind==='leave',size=wide?w:h,nose=wide?u:v;
    const part=(a,b)=>{
      a=Math.max(0,a);b=Math.min(size,b);if(b<=a)return;
      if(up)[a,b]=[size-b,size-a];
      if(wide)art.stamp(g,'dragon',col+a,top,b-a,h,u-a,v,0,0);
      else art.stamp(g,'dragon',col,top+a,w,b-a,u,v-a,0,0);
    };
    const cut=Math.round((up?size-nose:nose)+(Math.min(edge,along-36)-along)/.75);
    part(cut,size);
    for(let i=0;i<8;i++){g.globalAlpha=alpha*(1-(i+1)/9);part(cut-step*(i+1),cut-step*i)}
    g.globalAlpha=alpha;
  }
  const lasts=[0,.7,1.35,0,1.4,0,0,0];
  const fade=(age,all,out=.3)=>Math.max(0,Math.min(1,(all-age)/out));
  function ground(g,t,e) {
    const k=e.i-VK.den,age=Math.max(0,t-e.start),{glow,box}=pen(g);
    if(k<1)return;
    g.save();g.globalAlpha=fade(age,e.duration,.5);
    if(k===1&&e.type==='cast');
    else if(k===1) {
      // The dragon tears up the ground along its way.
      const far=Math.min(150,45+age*600);
      glow(e.x+Math.cos(e.angle)*far*.6,e.y+Math.sin(e.angle)*far*.6,62,'#ffc23a70');
      for(let s=12;s<far;s+=9) {
        const w=Math.sin(s*7)*13;
        box(e.x+Math.cos(e.angle)*s-Math.sin(e.angle)*w,e.y+Math.sin(e.angle)*s+Math.cos(e.angle)*w,5,2,s%2?'#bfa46a':'#6d5a35');
      }
    } else if(k===2) {
      const open=Math.min(1,age*4);
      glow(e.x,e.y,112*open,'#2fc98a70');glow(e.x,e.y,120*open,'#ffb52e50');
      band(g,e.x,e.y,108*open,70*open,gold,2);band(g,e.x,e.y,100*open,64*open,jade,2);
      for(let i=0;i<6;i++){const a=i*tau/6-age;band(g,e.x,e.y,84*open,54*open,pale,3,a,a+.5)}
    } else if(k===4) {
      const open=Math.min(1,age*5);
      band(g,e.tx,e.ty,62*open,40*open,gold,1.5);
      if(age>.35)glow(e.tx,e.ty,76,'#ffb52ea0');
      for(let i=0;i<4;i++) {
        const f=(age-.35-i*.2)/.35;
        if(f>0&&f<1)band(g,e.tx,e.ty,62*Math.sqrt(f),40*Math.sqrt(f),i%2?pale:gold,4*(1-f)+1);
      }
    }
    g.restore();
  }
  function draw(g,t,e) {
    const k=e.i-VK.den,age=Math.max(0,t-e.start),{box,glow}=pen(g);
    if(k===1&&e.type==='cast')return;
    g.save();g.globalAlpha=fade(age,e.duration);
    if(e.i===0) {
      // Palm wind: three short crescents pushed out from the open hand.
      const f=Math.min(1,age/e.duration),far=16+30*Math.sqrt(f);
      g.translate(e.x,e.y-22);g.rotate(e.angle);g.globalAlpha=f<.25?0:1-f*f;
      for(const [i,q] of [deep,jade,pale].entries())band(g,far-24-i*3,0,20,17-i*3,q,4-i,-.95,.95);
      for(let i=0;i<5;i++)box(far-8-i*5,Math.sin(i*5)*11,5,1,pale);
    } else if(k===1) {
      // Let go, it leaves the ring by the nose and bends onto the line of the aim.
      // Aimed up or down it is seen from behind or in front.
      const c=Math.cos(e.angle),s=Math.sin(e.angle),upright=Math.abs(s)>.8,{flip,k:way}=exit(e.angle);
      const head=Math.min(158,45+age*600)+Math.max(0,age-.2)*30,m=Math.min(1,age/.14),bend=m*m*(3-2*m);
      const ox=(noses[way][0]-87)*(flip?-.75:.75),oy=(noses[way][1]-60)*.75-6;
      const x=ox+(c*head-ox)*bend,y=oy+(s*head-oy)*bend,along=x*c+y*s;
      g.translate(e.x+x,e.y-16+y);
      if(upright) {
        const d=Math.sign(s);
        g.rotate((e.angle-d*Math.PI/2)*bend);
        glow(0,-d*40,70,'#ffc23a70');emerge(g,d>0?'dive':'leave',age*14,along,d>0?48:40);
      } else {
        g.rotate(e.angle);g.scale(1,flip?-1:1);
        for(const back of [30,85,130])if(back<along)glow(-back,0,48,'#ffc23a60');
        emerge(g,'fly',age*14,along,40);
      }
    } else if(k===2) {
      // Six dragons rise out of the ring; the far ones are drawn first.
      const up=Math.min(1,age*3),turn=age*.8;
      const six=[0,1,2,3,4,5].map(i=>({i,a:i*tau/6+.52+turn})).sort((p,q)=>Math.sin(p.a)-Math.sin(q.a));
      for(const {i,a} of six) {
        const x=e.x+Math.cos(a)*88,y=e.y+Math.sin(a)*54;
        g.save();g.beginPath();g.rect(x-44,y-200,88,206);g.clip();
        glow(x,y-42*up,44,'#ffc23a60');dragon(g,'rise',age*12+i*3,x,y+95*(1-up)-age*10,Math.cos(a)<0);
        g.restore();
      }
      if(age>.25&&age<1)for(let i=0;i<3;i++) {
        const a=i*2.1+Math.floor(t*12),at=q=>[e.x+Math.cos(q)*88,e.y+Math.sin(q)*54-30];
        bolt(g,t,i,...at(a),...at(a+1.05));
      }
    } else if(k===4) {
      // It dives onto the marked spot; lightning strikes with each of the four blows.
      const y=e.ty+6-250*(1-Math.min(1,age/.35)**1.4);
      glow(e.tx,y-45,75,'#ffc23a80');glow(e.tx,y-120,60,'#ffc23a60');
      dragon(g,'dive',age*13,e.tx,y);
      for(let i=0;i<4;i++) {
        const f=age-.35-i*.2;
        if(f>=0&&f<.16)for(const s of [-1,1])bolt(g,t,i*2+s,e.tx+s*44,y-150,e.tx+s*(30+i*7),e.ty+6,2);
      }
    }
    g.restore();
  }
  // A dragon flying away up the screen passes behind the hero.
  const behind=e=>e.i===VK.den+1&&Math.sin(e.angle)<-.8;
  VK.dragon={ground,draw,coil,lasts,behind};
})();
