// Bất Tử Hỏa Phượng seen: the phượng hoàng of East Asian art, with her crest, long neck and five
// streaming tail feathers, all code-drawn and baked once into hard pixels; her fires and her egg.
// Uses `VK.bossArt`, see patriarch-art.js. Dev mode only.
(() => {
  const {art,surface,pen,monsters}=VK;
  const {add,ring,disc,demise,clamp}=VK.bossArt;
  const KIND='ash-phoenix',tau=2*Math.PI,round=Math.round;
  const gold='#ffc93c',pale='#fff0a8',red='#d8201c';
  // Frames of one beat, the size of each, and the point of it that stands over her feet.
  const FRAMES=8,W=200,H=144,CX=122,CY=88,HIGH=92,HOVER=16;
  const inks={
    young:{deep:'#7a0a10',red:'#d8201c',warm:'#f4591c',gold:'#ffb528',pale:'#ffe47a'},
    reborn:{deep:'#a01008',red:'#ee3418',warm:'#ff8a20',gold:'#ffd83c',pale:'#fffbe0'}
  };

  // ---- The bird, facing right ----
  function path(s,c,points,w) {
    s.beginPath();s.moveTo(...points[0]);
    for(let i=1;i+2<points.length;i+=3)s.bezierCurveTo(...points[i],...points[i+1],...points[i+2]);
    if(w){s.strokeStyle=c;s.lineWidth=w;s.lineCap='round';s.stroke()}
    else{s.fillStyle=c;s.fill()}
  }
  const dot=(s,x,y,r,c)=>disc(s,x,y,r,c);
  // A wing from the shoulder: long flight feathers, then two layers of shorter ones. `lift` from -1
  // (down) to 1 (up).
  function wing(s,x,y,lift,c,far) {
    for(const [n,long,w,ink,tip] of [[8,64,7,far?c.deep:c.red,c.gold],[6,43,8,far?c.red:c.warm,null],[5,25,8,far?c.warm:c.gold,null]]) {
      for(let i=n-1;i>=0;i--) {
        const q=i/(n-1),a=-Math.PI/2-.35-q*1.25-(1-lift)*.75+(far?.3:0),reach=long*(1-q*.42);
        const u=x+Math.cos(a)*reach,v=y+Math.sin(a)*reach,mx=x+Math.cos(a+.3)*reach*.55,my=y+Math.sin(a+.3)*reach*.55;
        path(s,ink,[[x,y],[mx,my],[u,v],[u,v]],w);
        if(tip&&!far)path(s,tip,[[x+(u-x)*.74,y+(v-y)*.74],[x+(u-x)*.82,y+(v-y)*.82],[u,v],[u,v]],3);
      }
    }
  }
  // Five long plumes that wave behind her, each ending in an eye of gold.
  function tail(s,c,beat) {
    const plumes=[[-24,86,0],[-6,96,1.3],[12,90,2.6],[28,74,3.9],[-40,62,5]];
    for(const [drop,long,phase] of plumes) {
      const sway=Math.sin(beat+phase)*8,x=CX-10,y=CY+4,u=x-long,v=y+drop+sway;
      const points=[[x,y],[x-long*.35,y+drop*.1-sway],[x-long*.65,y+drop+sway*1.6],[u,v]];
      path(s,c.deep,points,6);path(s,c.red,points,4);path(s,c.gold,points,1.6);
      dot(s,u,v,7,c.gold);dot(s,u-1,v,4.6,c.red);dot(s,u-2,v,2.2,c.pale);
      for(const side of [-1,1])path(s,c.warm,[[u+14,v-drop*.1],[u+8,v+side*9],[u,v+side*10],[u-8,v+side*7]],2);
    }
  }
  function bird(s,c,beat) {
    const lift=Math.cos(beat);
    tail(s,c,beat);
    wing(s,CX+6,CY-12,lift,c,true);
    // Thin legs, drawn up as she hovers.
    for(const [x,dy] of [[CX-2,0],[CX+7,2]]) {
      path(s,c.gold,[[x,CY+10],[x-2,CY+18],[x-3,CY+20],[x-2,CY+25+dy]],2.4);
      for(const k of [-4,0,4])path(s,c.gold,[[x-2,CY+25+dy],[x,CY+27+dy],[x+k,CY+28+dy],[x+k,CY+30+dy]],1.6);
    }
    // Body and breast.
    path(s,c.red,[[CX-18,CY+4],[CX-10,CY-16],[CX+14,CY-18],[CX+21,CY-4],[CX+20,CY+12],[CX-4,CY+18],[CX-18,CY+4]]);
    path(s,c.gold,[[CX+4,CY-10],[CX+18,CY-10],[CX+22,CY+4],[CX+8,CY+13],[CX+2,CY+6],[CX+2,CY-4],[CX+4,CY-10]]);
    for(const [i,j] of [[10,-4],[15,0],[9,3],[14,7],[7,9]])dot(s,CX+i,CY+j,1.5,c.warm);
    // The long neck in an S, and the small head.
    const neck=[[CX+13,CY-8],[CX+34,CY-18],[CX+6,CY-30],[CX+24,CY-44]];
    path(s,c.red,neck,10);
    path(s,c.gold,[[CX+17,CY-7],[CX+37,CY-18],[CX+11,CY-30],[CX+26,CY-41]],3.4);
    dot(s,CX+27,CY-45,7.5,c.red);
    dot(s,CX+29,CY-43,4,c.warm);
    path(s,c.gold,[[CX+32,CY-49],[CX+41,CY-49],[CX+44,CY-45],[CX+43,CY-40],[CX+40,CY-43],[CX+36,CY-43],[CX+33,CY-42]]);
    dot(s,CX+30,CY-47,2.4,c.pale);dot(s,CX+31,CY-47,1.2,'#200408');
    // The wattle, and three crest plumes with a bead at each end.
    dot(s,CX+32,CY-38,2,c.warm);
    for(const [u,v,k] of [[10,-69,0],[-2,-62,1],[-7,-52,2]]) {
      const sway=Math.sin(beat+k)*2;
      path(s,c.gold,[[CX+25,CY-51],[CX+24,CY-62],[CX+u+9,CY+v-2],[CX+u+sway,CY+v+sway]],2.2);
      dot(s,CX+u+sway,CY+v+sway,3.2,c.red);dot(s,CX+u+sway,CY+v+sway,1.5,c.pale);
    }
    wing(s,CX-3,CY-6,lift,c,false);
    dot(s,CX-3,CY-5,6,c.gold);dot(s,CX-4,CY-6,3,c.pale);
  }
  // Drawn once, cut to hard pixels and given a dark outline.
  const made=new Map();
  function picture(name,k) {
    const key=name+k;
    let out=made.get(key);
    if(out)return out;
    const s=surface(W,H);
    bird(s,inks[name],k*tau/FRAMES);
    const d=s.getImageData(0,0,W,H).data,done=surface(W,H),image=done.createImageData(W,H),o=image.data;
    const solid=(i,j)=>i>=0&&j>=0&&i<W&&j<H&&d[(j*W+i)*4+3]>110;
    for(let j=0;j<H;j++)for(let i=0;i<W;i++) {
      const n=(j*W+i)*4;
      if(solid(i,j)){o[n]=d[n];o[n+1]=d[n+1];o[n+2]=d[n+2]}
      else if(solid(i-1,j)||solid(i+1,j)||solid(i,j-1)||solid(i,j+1)){o[n]=48;o[n+1]=6;o[n+2]=10}
      else continue;
      o[n+3]=255;
    }
    done.putImageData(image,0,0);
    made.set(key,out=done.canvas);
    return out;
  }
  // For anything that paints her by name.
  art.skin(KIND,'boss',()=>({image:picture('young',0),x:CX,y:CY+30,scale:1}));
  art.pose[KIND]=[HIGH];

  function flame(g,x,y,w,h,c) {
    g.fillStyle=c;g.beginPath();g.moveTo(x-w,y);
    g.quadraticCurveTo(x-w,y-h*.5,x,y-h);g.quadraticCurveTo(x+w,y-h*.5,x+w,y);
    g.quadraticCurveTo(x,y+w*.7,x-w,y);g.fill();
  }
  // Sparks that rise and go out.
  function embers(g,t,x,y,n,wide,high,seed) {
    const {box}=pen(g),faded=g.globalAlpha;
    for(let i=0;i<n;i++) {
      const q=(t*.7+i/n+seed*.13)%1;
      g.globalAlpha=faded*(1-q);
      box(x+((i*37+seed*11)%wide)-wide/2+Math.sin(t*3+i)*4,y-q*high,2,3+i%3,i%3?gold:pale);
    }
    g.globalAlpha=faded;
  }
  // The egg in its nest of fire; it cracks as its time runs out.
  function egg(view,g,t,x,y,u) {
    const spent=1-clamp(u.egg.left/monsters[KIND].egg.time),shake=spent>.7?Math.sin(t*40)*spent*2:0;
    disc(g,x,y,34,'#5a0c0890',13);ring(g,x,y,34,13,'#ff6a20',2);
    pen(g).glow(x,y-22,44+spent*26,'#ff8a20a0');
    for(let i=0;i<9;i++){const a=i*tau/9;if(Math.sin(a)<=0)flame(g,x+Math.cos(a)*27,y+Math.sin(a)*10,6,16+Math.sin(t*7+i*2)*5,'#f4591c')}
    const cx=x+shake,cy=y-24,shell=(rx,ry,c,up=0)=>{
      g.fillStyle=c;g.beginPath();g.moveTo(cx-rx,cy+4);
      g.bezierCurveTo(cx-rx,cy-ry*1.15+up,cx+rx,cy-ry*1.15+up,cx+rx,cy+4);
      g.bezierCurveTo(cx+rx,cy+ry*.9,cx-rx,cy+ry*.9,cx-rx,cy+4);g.fill();
    };
    shell(22,32,'#30060a');shell(20,29,u.hit>.08?'#fff0c0':'#b8181c');shell(14,23,u.hit>.08?'#ffffff':'#e8481c',3);
    disc(g,cx-6,cy-10,4,'#ffd060',7);
    // Bands of gold flame round the shell.
    for(let i=-2;i<=2;i++)flame(g,cx+i*8,cy+13-Math.abs(i)*2,3.6,13-Math.abs(i)*2,gold);
    const cracks=Math.floor(spent*6);
    for(let i=0;i<cracks;i++) {
      let px=cx+((i*13)%26)-13,py=cy-18+(i*17)%24;
      g.strokeStyle='#fff6c0';g.lineWidth=2;g.beginPath();g.moveTo(px,py);
      for(let k=0;k<3;k++){px+=((i+k)%2?6:-5);py+=5;g.lineTo(px,py)}
      g.stroke();
    }
    for(let i=0;i<9;i++){const a=i*tau/9;if(Math.sin(a)>0)flame(g,x+Math.cos(a)*27,y+Math.sin(a)*10,6,13+Math.sin(t*8+i*3)*5,i%2?'#ffb528':'#e8301c')}
    embers(g,t,x,y-8,10,48,66,u.id);
  }
  function phoenix(view,g,t,x,y,u) {
    if(u.egg)return egg(view,g,t,x,y,u);
    const move=u.move,face=u.face<0?-1:1,reborn=u.phase>1;
    const bob=Math.sin((t+u.id*.61)*(move?9:4))*(move?2:3),rise=HOVER+(move?8:0)+bob;
    disc(g,x,y,30-rise*.25,'#2a040870',11-rise*.12);
    ring(g,x,y,31+Math.sin(t*5)*2,12,reborn?'#ffd83cc0':'#f4591c90',1.5);
    pen(g).glow(x,y-rise-34,reborn?74:54,reborn?'#ffb52890':'#ff591c60');
    if(reborn)for(let i=0;i<7;i++) {
      const a=Math.PI+(i+.5)*Math.PI/7;
      flame(g,x+Math.cos(a)*44,y-rise-22+Math.sin(a)*46,6,20+Math.sin(t*9+i*2)*6,i%2?'#ffb528a0':'#ee3418a0');
    }
    const k=Math.floor((t*(move?13:8)+u.id)%FRAMES),faded=g.globalAlpha;
    g.save();g.imageSmoothingEnabled=false;
    g.translate(round(x),round(y-rise));g.scale(face,1);
    if(u.hit>.08)g.globalAlpha=faded*.64;
    g.drawImage(picture(reborn?'reborn':'young',k),-CX,-CY-16);
    g.restore();
    embers(g,t,x-face*34,y-rise+4,reborn?16:9,76,46,u.id);
  }

  function marks(g,t,x,y,m) {
    const s=m.strip,move=m.move,def=monsters[KIND];
    if(move?.kind==='burn') {
      const {x0,x1,y:mid,half}=move.strip,full=clamp(move.t/def.burn.wind);
      g.fillStyle='#ff8a202e';g.fillRect(x0,mid-half,x1-x0,half*2);
      g.fillStyle='#ffb5284c';g.fillRect(x1-(x1-x0)*full,mid-half,(x1-x0)*full,half*2);
      g.strokeStyle='#2a0806';g.lineWidth=5;g.strokeRect(x0,mid-half,x1-x0,half*2);
      g.strokeStyle=t*8%1<.5?pale:'#f4591c';g.lineWidth=2.5;g.strokeRect(x0,mid-half,x1-x0,half*2);
    } else if(move?.kind==='fall') {
      const full=clamp(move.t/def.fall.wind),r=move.radius;
      for(const p of move.spots) {
        disc(g,p.x,p.y,r,'#ff6a2030');disc(g,p.x,p.y,r*full,'#ff8a2060');
        ring(g,p.x,p.y,r,r,'#2a0806e0',4);ring(g,p.x,p.y,r,r,gold,2);
        for(let i=0;i<3;i++){const a=i*tau/3+t*3;ring(g,p.x,p.y,r*.55,r*.55,pale,1.5,a,a+1)}
      }
    }
    if(!s)return;
    const faded=g.globalAlpha;
    g.globalAlpha=faded*clamp(s.left*1.5);
    g.fillStyle='#4a0a0480';g.fillRect(s.x0,s.y-s.half,s.x1-s.x0,s.half*2);
    for(let j=0,row=s.y-s.half+20;row<=s.y+s.half;row+=30,j++)for(let i=0,cx=s.x0+12+(j%2)*15;cx<s.x1-6;cx+=30,i++) {
      const high=12+((t*1.5+i*.37+j*.61)%1)*16;
      flame(g,cx,row,7,high,'#e8301c');flame(g,cx,row,4,high*.65,gold);
    }
    g.globalAlpha=faded;
  }
  // Falling fire on its way down, and the egg's countdown.
  function above(view,g,t,x,y,m) {
    const move=m.move;
    if(m.egg) {
      const {left}=m.egg,share=clamp(left/monsters[KIND].egg.time),hurry=left<5&&t*4%1<.5;
      disc(g,x,y-84,15,'#200406e0');ring(g,x,y-84,15,15,'#5a1a10',4);
      ring(g,x,y-84,15,15,hurry?'#ffffff':gold,4,-Math.PI/2,-Math.PI/2+share*tau);
      view.label(x,y-79,String(Math.ceil(left)),hurry?'#ff6a48':pale,15);
      return;
    }
    if(move?.kind==='fall') {
      const left=monsters[KIND].fall.wind-move.t;
      if(left>.4)return;
      const high=left/.4*240;
      for(const p of move.spots) {
        flame(g,p.x+high*.1,p.y-high-8,11,-34,'#f4591ca0');
        disc(g,p.x+high*.1,p.y-high-8,11,'#e8301c');disc(g,p.x+high*.1,p.y-high-8,6,pale);
      }
    }
  }
  const burst=(g,x,y,r,f)=>{
    pen(g).glow(x,y-6,r*1.4,'#ff8a20c0');
    for(let i=0;i<7;i++){const a=i*tau/7;flame(g,x+Math.cos(a)*r*f,y+Math.sin(a)*r*f*.7,7*(1-f)+1,30*(1-f)+4,i%2?gold:red)}
    ring(g,x,y,r*(.4+f*.8),r*(.4+f*.8),pale,3);
  };
  // Feathers that fly out and drift down.
  const feathers=(g,x,y,f,n,far)=>{
    for(let i=0;i<n;i++) {
      const a=i*2.4,d=(20+(i*31)%far)*Math.sqrt(f),px=x+Math.cos(a)*d,py=y+Math.sin(a)*d*.6+f*f*30;
      g.strokeStyle=i%2?gold:red;g.lineWidth=3;g.beginPath();g.ellipse(px,py,7,3,a+f*5,0,Math.PI*1.3);g.stroke();
    }
  };
  add(KIND,{color:'#ffd060',figure:phoenix,floor:marks,over:above,effects:{
    phoenixfire:{duration:.7,shake:.3,draw(view,g,t,e,age) {
      const f=clamp(age/.7);
      g.save();g.globalAlpha=1-f;
      for(let i=0,px=e.x0+16;px<e.x1;px+=36,i++)flame(g,px,e.y+(i%2?30:-26),14,90*Math.sin(Math.min(1,f*2.5+i*.05)*Math.PI*.6),i%2?'#f4591c':gold);
      g.restore();
    }},
    phoenixfall:{duration:.6,shake:.3,
      ground(view,g,t,e,age) {
        g.save();g.globalAlpha=clamp((e.duration-age)/.4);
        for(const p of e.spots)disc(g,p.x,p.y,e.radius*.7,'#20060460',e.radius*.45);
        g.restore();
      },
      draw(view,g,t,e,age) {
        const f=clamp(age/.6);
        g.save();g.globalAlpha=1-f;
        for(const p of e.spots)burst(g,p.x,p.y,e.radius,f);
        g.restore();
      }
    },
    phoenixegg:{duration:1.4,shake:.4,draw(view,g,t,e,age) {
      const f=clamp(age/1.4);
      g.save();g.globalAlpha=1-f;pen(g).glow(e.x,e.y-40,90,'#ff591cd0');feathers(g,e.x,e.y-40,f,26,80);g.restore();
    }},
    // She bursts out of the shell in a pillar of fire.
    phoenixhatch:{duration:1.3,shake:.6,draw(view,g,t,e,age) {
      const f=clamp(age/1.3);
      g.save();g.globalAlpha=1-f;
      g.fillStyle='#ff8a2060';g.fillRect(e.x-30*(1-f),e.y-220,60*(1-f),220);
      pen(g).glow(e.x,e.y-40,70+f*80,'#ffd83cd0');
      for(let i=0;i<3;i++){const q=clamp(f*1.5-i*.2);ring(g,e.x,e.y,20+q*150,8+q*56,i%2?pale:'#ff591c',5*(1-q)+1)}
      feathers(g,e.x,e.y-40,f,20,110);
      g.restore();
    }},
    // Her phase is told by the screen; here it needs nothing more than the hatch.
    turning:{duration:.1},
    demise:demise([gold,red,'#6a5450'])
  }});
})();
