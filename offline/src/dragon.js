// Effects of Cái Bang Chưởng Pháp, all PixelLab art: the emerald dragons are in assets/dragon.png,
// palm wind, lightning, circles and torn ground in assets/palmfx.png. Only the soft glow is drawn in code.
(() => {
  const {pen,art}=VK,tau=2*Math.PI;
  // 8 looping frames a row: [y, width, height, pivot x, pivot y]. The pivot of the flying
  // three is the nose, the rising one stands on its lowest coil.
  const kinds={fly:[0,224,112,212,52],rise:[112,80,128,40,121],dive:[240,144,240,71,229],leave:[480,144,240,71,8]};
  function dragon(g,kind,frame,x,y,flip) {
    const [top,w,h,u,v]=kinds[kind];
    art.stamp(g,'dragon',Math.floor(frame)%8*w,top,w,h,u,v,x,y,flip);
  }
  // Pieces of the effect sheet: [left, top, width, height, pivot x, pivot y, frames].
  const parts={
    wind:[0,64,64,64,60,31,8],spark:[512,64,15,15,7,7,1],arc:[544,64,112,40,56,34,8],bolt:[0,128,64,208,31,187,7],
    circle:[448,128,288,188,143,93,1],seal:[736,128,176,116,87,57,1],crack:[912,128,208,48,0,22,1],
    shock:[0,336,168,112,80,55,7],swirl:[0,448,120,84,60,41,8]
  };
  function piece(g,name,frame,x,y,flip) {
    const [left,top,w,h,u,v,n]=parts[name];
    art.stamp(g,'palmfx',left+Math.max(0,Math.min(n-1,Math.floor(frame)))*w,top,w,h,u,v,x,y,flip);
  }
  // A circle on the ground opens from its middle; `open` runs from 0 to 1.
  function unfold(g,name,x,y,open) {
    const [,,w,h]=parts[name];
    g.save();g.beginPath();g.ellipse(x,y,w*.38*open,h*.38*open,0,0,tau);if(open<1)g.clip();
    piece(g,name,0,x,y);g.restore();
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
    const k=e.i-VK.den,age=Math.max(0,t-e.start),{glow}=pen(g);
    if(k<1)return;
    g.save();g.globalAlpha=fade(age,e.duration,.5);
    if(k===1&&e.type==='cast');
    else if(k===1) {
      // The dragon tears up the ground along its way.
      const far=Math.min(150,45+age*600);
      glow(e.x+Math.cos(e.angle)*far*.6,e.y+Math.sin(e.angle)*far*.6,62,'#ffc23a70');
      const [left,top,,h,,v]=parts.crack;
      g.translate(e.x,e.y);g.rotate(e.angle);
      art.stamp(g,'palmfx',left+8,top,Math.round((far-8)/.75),h,0,v,8,0);
    } else if(k===2) {
      const open=Math.min(1,age*4);
      glow(e.x,e.y,112*open,'#2fc98a70');glow(e.x,e.y,120*open,'#ffb52e50');
      // Fainter than the six dragons that rise out of it.
      g.globalAlpha*=.6;unfold(g,'circle',e.x,e.y,open);
    } else if(k===4) {
      const open=Math.min(1,age*5);
      unfold(g,'seal',e.tx,e.ty,open);
      if(age>.35)glow(e.tx,e.ty,76,'#ffb52ea0');
      for(let i=0;i<4;i++) {
        const f=(age-.35-i*.2)/.35;
        if(f>=0&&f<1)piece(g,'shock',f*7,e.tx,e.ty,i%2>0);
      }
    }
    g.restore();
  }
  function draw(g,t,e) {
    const k=e.i-VK.den,age=Math.max(0,t-e.start),{glow}=pen(g);
    if(k===1&&e.type==='cast')return;
    g.save();g.globalAlpha=fade(age,e.duration);
    if(e.i===0) {
      // Palm wind: a jade crescent leaves the open hand and tears apart at the end of its reach.
      const f=Math.min(1,age/e.duration),out=(f-.25)/.75;
      g.translate(e.x,e.y-22);g.rotate(e.angle);g.globalAlpha=1;
      if(out>=0)piece(g,'wind',out*8,28+22*Math.sqrt(out),0);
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
        // Golden lightning leaps between neighbours; its arch always points up.
        const a=i*2.1+Math.floor(t*12),at=q=>[Math.cos(q)*88,Math.sin(q)*54-30];
        let [p,q]=at(a),[u,v]=at(a+1.05);
        if(u<p)[p,q,u,v]=[u,v,p,q];
        g.save();g.translate(e.x+(p+u)/2,e.y+(q+v)/2);g.rotate(Math.atan2(v-q,u-p));
        piece(g,'arc',Math.floor(t*12+i*3)%8,0,0);g.restore();
      }
    } else if(k===4) {
      // It dives onto the marked spot; lightning strikes with each of the four blows.
      const y=e.ty+6-250*(1-Math.min(1,age/.35)**1.4);
      glow(e.tx,y-45,75,'#ffc23a80');glow(e.tx,y-120,60,'#ffc23a60');
      dragon(g,'dive',age*13,e.tx,y);
      for(let i=0;i<4;i++) {
        const f=age-.35-i*.2;
        if(f>=0&&f<.2)for(const s of [-1,1])piece(g,'bolt',f*35,e.tx+s*(30+i*7),e.ty+6,s*(i%2*2-1)>0);
      }
    }
    g.restore();
  }
  // A dragon flying away up the screen passes behind the hero.
  const behind=e=>e.i===VK.den+1&&Math.sin(e.angle)<-.8;
  // Triệt Y Thập Bát Điệp throws an attacker back; centred on (0, 0) at the hero's feet, `f` runs from 0 to 1.
  function repel(g,t,e,f) {
    // The first three frames are still closed in the middle and would hide the hero.
    piece(g,'swirl',3+f*5,0,-8);
  }
  // Over the head of a foe that cannot move; (x, y) is under its feet and `h` its height.
  function stunned(g,t,x,y,h) {
    for(let i=0;i<3;i++){const a=t*6+i*tau/3;piece(g,'spark',0,x+Math.cos(a)*10,y-h-1+Math.sin(a)*3.5)}
  }
  VK.dragon={repel,stunned,ground,draw,coil,lasts,behind};
})();
