// Effects of Võ Đang, all PixelLab art in assets/swordfx.png and
// assets/avatar.png (the giant spirit); only the soft glow is drawn in code.
// Blows land when VK.swords says: the first after `delay`, the rest `every` so often.
(() => {
  const {pen,art}=VK,tau=2*Math.PI;
  // Pieces of the sheet: [left, top, width, height, pivot x, pivot y, frames, frames a row].
  const parts={
    disc:[0,64,132,132,66,66,12,12],circle:[0,196,232,144,116,72,12,6],ring:[1088,484,272,168,136,84,1,1],
    great:[1392,196,64,240,32,234,1,1],jian:[1456,196,32,80,16,77,1,1],orb:[1392,440,24,24,12,12,8,8],
    wave:[0,484,64,64,60,30,8,8],spark:[512,484,64,64,31,30,3,3],surge:[704,484,96,160,46,146,4,4],
    shell:[0,652,96,112,46,53,8,8],moon:[768,652,128,128,40,99,6,6],burst:[0,780,168,112,80,55,6,6]
  };
  function piece(g,name,frame,x,y,flip,cut=0) {
    const [left,top,w,h,u,v,n,row]=parts[name],k=Math.max(0,Math.min(n-1,Math.floor(frame)));
    // `cut` leaves out that many sprite pixels at the foot: a blade in the ground, a surge still rising.
    const tall=h-cut;
    if(tall>0)art.stamp(g,'swordfx',left+k%row*w,top+Math.floor(k/row)*h,w,tall,u,v,x,y,flip);
  }
  const at=(skill,n)=>skill.delay+n*skill.every;
  const lasts=VK.swords.map((s,k)=>s.hits?at(s,s.hits-1)+[.35,0,.6,0,.85,.75][k]:s.time?1:0);
  // The strike pose holds the blade out from .1 s on; the light leaves its tip then. A basic hit
  // needs `flight` to the foe and is over after `basic` seconds.
  const out=.1,flight=.07,basic=.36;
  // The tip of the drawn blade from the hero's feet, by heading, clockwise from east.
  const tips=[[31,-34],[29,3],[1,13],[-29,3],[-31,-34],[-29,-49],[17,-51],[29,-49]];
  const tip=e=>{const [x,y]=tips[art.heading(e.angle)];return [e.x+x,e.y+y]};
  const clamp=n=>Math.max(0,Math.min(1,n));
  const fade=(age,all,out=.3)=>clamp((all-age)/out);
  const ageOf=(t,e)=>Math.max(0,t-e.start);
  // A circle on the ground opens from its middle; `open` runs from 0 to 1.
  function unfold(g,name,frame,x,y,open) {
    const [,,w,h]=parts[name];
    g.save();g.beginPath();g.ellipse(x,y,w*.38*open,h*.38*open,0,0,tau);if(open<1)g.clip();
    piece(g,name,frame,x,y);g.restore();
  }
  // The flash of a blow opens into a ring; it lives .3 s.
  const shock=(g,own,x,y)=>{if(own>=0&&own<.3)piece(g,'burst',own*20,x,y)};

  // The rain: every blow brings `each` swords down, spread evenly over the area. Offsets from the target.
  const rain=VK.swords[4],each=6,golden=2.39996;
  const falls=Array.from({length:rain.hits*each},(_,i)=>{
    // Neighbours on the spiral go to different blows, so each blow strikes all over the area.
    const n=i*7%(rain.hits*each),r=rain.area*.97*Math.sqrt((n+.5)/(rain.hits*each)),a=n*golden;
    return {blow:Math.floor(i/each),x:Math.cos(a)*r,y:Math.sin(a)*r*.72,high:112+i*37%56,flip:i%2>0,wait:i*.006};
  });
  const drop=.14,sunk=12;

  // Man and sword as one: a giant spirit of the hero rises behind him and mirrors his slashes. Each
  // sends a crescent of light round over the ground, and lightning leaps between those it strikes.
  const oneness=VK.swords[5],turn=n=>n%2?-1:1,grown=[.85,.95,1.15];
  // The rows of the sheet by heading, as for the heroes: [row, mirror, the feet's middle, how solid].
  const ways=[[2,1],[1,1],[0,1],[1,-1],[2,-1],[4,-1],[3,1],[4,1]],feet=[120,105,115,98,110],solid=[.84,.84,.84,.55,.6];
  // [seconds, column]: rising, then each slash; the second one swings back the way the first came.
  const poses=[[0,0],[.2,1],[.33,2],[.46,3]];
  for(let n=0;n<oneness.hits;n++)
    for(const [own,k] of turn(n)>0?[[-.1,4],[-.04,5],[.04,6],[.13,7],[.25,8],[.4,9]]:[[-.1,6],[-.04,5],[.04,4],[.12,3],[.26,2]])
      poses.push([at(oneness,n)+own,k]);
  function spirit(g,age,e) {
    const rise=clamp(age/.42),show=Math.min(rise,fade(age,e.duration,.35));
    if(show<=0)return;
    const [row,flip]=ways[art.heading(e.angle)],k=poses.findLast(([from],i)=>!i||age>=from)[1];
    const x=e.x-flip*6,y=e.y+3+(1-rise)*26+Math.round(Math.sin(age*5)*1.5),{glow}=pen(g);
    g.globalAlpha=show;glow(x,e.y-60,92,'#2f8cff60');glow(x,e.y-82,50,'#7fd4ff48');
    const cell=(k,alpha)=>{g.globalAlpha=show*alpha;art.stamp(g,'avatar',k*256,row*176,256,176,feet[row],172,x,y,flip<0)};
    // An echo of the wound-up body in the instant of a slash.
    if(k===5)cell(4,.3);
    cell(k,solid[row]);
  }
  // Seconds a crescent stays; it grows out to the reach of the skill and breaks up on the way.
  const stays=n=>n===oneness.hits-1?.6:.42;
  function crescent(g,e,n,own) {
    const stay=stays(n),sweep=clamp((own+.03)/.15),dir=turn(n),R=104.5*.75,flat=.68;
    if(own<-.03||own>stay)return;
    const k=own<stay*.45?Math.floor(Math.max(0,own)*18)%4:Math.min(8,4+Math.floor((own/stay-.45)/.55*5));
    const q=clamp(own/stay),size=grown[n]+(oneness.reach/R-grown[n])*(1-(1-q)*(1-q)),from=-dir*2.1,to=from+dir*4.2*sweep;
    g.translate(e.x,e.y-10);g.scale(1,flat);g.rotate(e.angle);
    if(sweep<1){g.beginPath();g.moveTo(0,0);g.arc(0,0,300,Math.min(from,to),Math.max(from,to));g.closePath();g.clip()}
    g.globalAlpha=clamp((stay-own)/.12);g.scale(size,size*dir);
    // The pivot is the middle of the circle that the crescent is part of.
    art.stamp(g,'avatar',k*176,880,176,256,68.5,124.5,0,0);
  }
  const chance=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
  function fork(g,x0,y0,x1,y1,seed,thick) {
    const far=Math.hypot(x1-x0,y1-y0);
    if(far<2)return;
    g.save();g.translate(x0,y0);g.rotate(Math.atan2(y1-y0,x1-x0));g.scale(far/120,chance(seed)<.5?-thick:thick);
    art.stamp(g,'avatar',1584,976,160,48,0,26,0,0);g.restore();
  }
  // Lightning of the slashes that struck someone: a burst on each foe, then forks from one to the next.
  function thunder(g,t,e) {
    const beat=Math.floor(t*16);
    for(const {n,at:from,foes} of e.marks||[]) {
      const own=Math.max(0,t-from),last=n===oneness.hits-1,stay=last?.62:.26,chest=f=>f.y-(f.boss?28:15);
      if(own>stay)continue;
      for(const f of foes)if(own<.24) {
        g.save();g.translate(f.x,chest(f));const s=last?.66:.5;g.scale(s,s);
        art.stamp(g,'avatar',1584+Math.min(6,Math.floor(own/.24*7))*96,880,96,96,48,48,0,0);g.restore();
      }
      if(own<.05)continue;
      g.globalAlpha=clamp((stay-own)/.12);
      const line=[...foes].sort((a,b)=>a.y-b.y||a.x-b.x);
      line.forEach((f,i)=>{
        const next=line[i+1],seed=beat*3+i;
        if(next&&Math.hypot(next.x-f.x,next.y-f.y)<150&&chance(seed)<.85)fork(g,f.x,chest(f),next.x,chest(next),seed,last?.8:.55);
        if(chance(beat+i*7)<.55)fork(g,f.x,chest(f),f.x+(chance(beat*5+i)-.5)*60,chest(f)+8+chance(beat+i)*28,seed+1,.4);
      });
      g.globalAlpha=1;
    }
  }
  // The hero's own strike pose while his spirit `e` is there: he makes every slash at the same moment.
  function mirrored(t,u,e) {
    if(!e)return null;
    const age=ageOf(t,e);
    let n=oneness.hits-1;
    while(n>0&&age<at(oneness,n)-.12)n--;
    const own=age-at(oneness,n);
    // Between two slashes he may run.
    if(own>.3||u.moving&&own<-.12)return null;
    return {angle:e.angle,f:turn(n)>0?Math.max(.05,Math.min(.99,.34+own*1.7)):Math.max(.05,Math.min(.6,.36-own*2))};
  }

  // Marks on the ground, under the characters.
  function ground(g,t,e) {
    const k=e.i-VK.sworn,skill=VK.swords[k],age=ageOf(t,e),{glow}=pen(g);
    if(!skill)return;
    g.save();g.globalAlpha=fade(age,e.duration,.4);
    const show=g.globalAlpha;
    if(k===0) {
      for(let n=0;n<skill.hits;n++) {
        const own=age-at(skill,n);
        if(own>=0&&own<.3){g.globalAlpha=show*(1-own/.3);glow(e.tx,e.ty,60,'#4fb8ffa0');g.globalAlpha=show*.8;shock(g,own,e.tx,e.ty)}
      }
    } else if(k===1) {
      const open=Math.min(1,age*4);
      glow(e.x,e.y,96*open,'#6cc8ff70');g.globalAlpha=show*.7;unfold(g,'ring',0,e.x,e.y,open);
    } else if(k===2) {
      const open=Math.min(1,age*3.4);
      glow(e.tx,e.ty,108*open,'#4fb8ff70');
      g.globalAlpha=show*.9;unfold(g,'circle',age*8,e.tx,e.ty,open);
      for(let n=0;n<skill.hits;n++) {
        const own=age-at(skill,n);
        if(own>=0&&own<.35){g.globalAlpha=show*(1-own/.35);glow(e.tx,e.ty,100,'#bfeaffc0')}
      }
    } else if(k===4) {
      const open=Math.min(1,age*3);
      glow(e.tx,e.ty,124*open,'#3f9cf080');
      g.globalAlpha=show*.85;unfold(g,'ring',0,e.tx,e.ty,open);
      const end=age-at(skill,skill.hits-1);
      if(end>=0&&end<.45){g.globalAlpha=1-end/.45;glow(e.tx,e.ty,120,'#d8f2ffd0');g.globalAlpha=1;shock(g,end*.7,e.tx,e.ty)}
    } else if(k===5) {
      const open=Math.min(1,age*3.2);
      glow(e.x,e.y,118*open,'#1f6cff68');
      g.save();g.translate(e.x,e.y);g.scale(.62,.62);unfold(g,'circle',age*8,0,0,open);g.restore();
      for(let n=0;n<skill.hits;n++) {
        const own=age-at(skill,n);
        if(own>=0&&own<.3){g.globalAlpha=1-own/.3;glow(e.x+Math.cos(e.angle)*50,e.y+Math.sin(e.angle)*34,104,'#5cc0ff80')}
      }
    }
    g.restore();
  }

  // Where a sword wave is `q` of its way to the target (1 is the blow), and its heading.
  // It leaves the blade to one side and bends in, so that the two waves cross on the spot.
  function path(e,side,q) {
    const dx=e.tx-e.x,dy=e.ty-e.y,far=Math.hypot(dx,dy),way=e.angle+side*.65;
    const c=Math.cos(way),s=Math.sin(way),mx=e.tx-c*far*.55,my=e.ty-s*far*.55;
    if(q>=1)return {x:e.tx+c*(q-1)*60,y:e.ty+s*(q-1)*60,way};
    // The picture is lifted 12 off the ground, so the start is lowered by as much.
    const [x0,h0]=tip(e),y0=h0+12,a=(1-q)*(1-q),b=2*q*(1-q),d=q*q;
    const u=2*(1-q)*(mx-x0)+2*q*(e.tx-mx),v=2*(1-q)*(my-y0)+2*q*(e.ty-my);
    return {x:a*x0+b*mx+d*e.tx,y:a*y0+b*my+d*e.ty,way:Math.hypot(u,v)>1?Math.atan2(v,u):way};
  }
  // Things that stand or fly among the characters: each has its own depth `y`.
  function pieces(g,t,e) {
    const k=e.i-VK.sworn,skill=VK.swords[k],age=ageOf(t,e),list=[];
    const put=(y,draw)=>list.push({y,draw(){g.save();draw();g.restore()}});
    if(e.i===0) {
      // The damage is done at the cast, so the crescent needs only a blink from the blade to the foe.
      const own=age-out,q=Math.min(1,own/flight),frame=q<1?own*28:3+(own-flight)/(basic-out-flight)*5;
      if(own<0||frame>=8)return list;
      const c=Math.cos(e.angle),s=Math.sin(e.angle),x1=e.tx,y1=e.ty-14;
      // Its leading edge starts a little ahead of the tip, so the wisps do not cover the hero.
      let [x0,y0]=tip(e);x0+=c*18;y0+=s*18;
      // A foe closer than the tip: it is hit from just before the chest.
      if((x1-x0)*c+(y1-y0)*s<12){x0=x1-c*12;y0=y1-s*12}
      const x=x0+(x1-x0)*q,y=y0+(y1-y0)*q;
      put(e.y+(e.ty-e.y)*q+1,()=>{
        pen(g).glow(x-c*12,y-s*12,26,'#5cc0ff70');
        g.translate(x,y);g.rotate(Math.atan2(y1-y0,x1-x0));piece(g,'wave',frame,0,0);
      });
    } else if(k===5) {
      // The crescents pass behind the foes they cut, so nobody is hidden.
      for(let n=0;n<skill.hits;n++)put(e.y-60,()=>crescent(g,e,n,age-at(skill,n)));
      // The wave leaves the ground crescent at the slash position, even if the hero moves.
      e.waves?.forEach(({x,y},n)=>{
        const qi=VK.battle.qi,time=age-at(skill,n)-qi.delay;
        if(time<0||time>=qi.duration[n])return;
        const {frame}=qi.rim(n,time),size=qi.scale[n];
        put(y-60,()=>{
          g.translate(x,y-10);g.rotate(e.angle);g.scale(size,size*turn(n));
          g.globalAlpha=clamp((1-time/qi.duration[n])*4);
          art.stamp(g,'qiwave',frame%4*320,Math.floor(frame/4)*192,320,192,12,96,0,0);
        });
      });
      put(e.y-1,()=>spirit(g,age,e));
    } else if(k===0) {
      for(let n=0;n<skill.hits;n++) {
        const own=age-at(skill,n);
        const fly=Math.min(.2,at(skill,n)-out);
        if(own<-fly||own>.28)continue;
        const p=path(e,n%2?1:-1,own<0?1+own/fly:1+own/.28);
        put(p.y+2,()=>{
          pen(g).glow(p.x,p.y-12,46,'#4fb8ff80');
          // Drawn with its belly to the lower left; that side leads.
          g.translate(p.x,p.y-12);g.rotate(p.way-Math.PI*3/4);
          piece(g,'moon',own<0?0:own/.28*6,0,0);
        });
      }
    } else if(k===2) {
      // A ring of sword light and one tall burst in its middle, the second ring between the first.
      for(let n=0;n<skill.hits;n++) {
        const own=age-at(skill,n)+.04;
        if(own<0||own>.42)continue;
        const rise=Math.round(146*(1-Math.min(1,own/.07))**2),frame=own<.17?0:1+(own-.17)/.08;
        for(let i=0;i<9;i++) {
          const a=(i+n*.5)*tau/8,r=i<8?skill.area*.72:0,x=e.tx+Math.cos(a)*r,y=e.ty+Math.sin(a)*r*.62;
          // The outer ones sink deeper into the ground, so they stay lower than the middle one.
          const low=i<8?44+i%2*18:0;
          put(y+1,()=>{
            if(i>7)pen(g).glow(x,y-40,60,'#5cc0ff90');
            g.beginPath();g.rect(x-40,y-130,80,132);g.clip();
            piece(g,'surge',frame,x,y+(rise+low)*.75,i%2>0);
          });
        }
      }
    } else if(k===4) {
      const last=at(skill,skill.hits-1);
      falls.forEach(f=>{
        const own=age-at(skill,f.blow),x=e.tx+f.x,y=e.ty+f.y,shown=clamp((age-f.wait)*8);
        if(!shown||own>.5)return;
        put(y+1,()=>{
          if(own<-drop) {
            // Waiting in the sky, trembling a little.
            g.globalAlpha=shown;piece(g,'jian',0,x,y-f.high-10*(1-shown)+Math.sin(t*9+f.x)*1.2,f.flip);
          } else if(own<0) {
            const q=1+own/drop,h=f.high*(1-q*q);
            g.globalAlpha=.3;piece(g,'jian',0,x,y-h-26,f.flip);g.globalAlpha=1;piece(g,'jian',0,x,y-h,f.flip);
          } else {
            g.globalAlpha=clamp((.5-own)*5);piece(g,'jian',0,x,y+sunk*.75,f.flip,sunk+3);
            g.globalAlpha=1;if(own<.18)piece(g,'spark',own/.06,x,y-2);
          }
        });
      });
      // The last blow is one great sword in the middle.
      const own=age-last,q=clamp(1+own/.2);
      if(own>-.75)put(e.ty+2,()=>{
        const h=own<0?170*(1-q*q):0;
        g.globalAlpha=Math.min(clamp((own+.75)*4),fade(age,e.duration,.3));
        pen(g).glow(e.tx,e.ty-h-70,64,'#6cc8ff80');
        if(own>-.2&&own<0){const a=g.globalAlpha;g.globalAlpha=a*.3;piece(g,'great',0,e.tx,e.ty-h-40);g.globalAlpha=a}
        piece(g,'great',0,e.tx,e.ty-h+(own<0?0:21),false,own<0?0:34);
      });
    }
    return list;
  }
  // Sparks of a blow, over everything.
  function draw(g,t,e) {
    const k=e.i-VK.sworn,skill=VK.swords[k],age=ageOf(t,e);
    g.save();
    if(e.i===0) {
      const own=age-out-flight;
      if(own>=0&&own<.18)piece(g,'spark',own/.06,e.tx,e.ty-14);
    } else if(k===0)for(let n=0;n<skill.hits;n++) {
      const own=age-at(skill,n);
      if(own>=0&&own<.18)piece(g,'spark',own/.06,e.tx,e.ty-14);
    } else if(k===5)thunder(g,t,e);
    g.restore();
  }

  // Pure yang on a hero `u`, in two halves: the bagua disc and the far yin-yangs behind, the shell in front.
  function shield(g,t,x,y,u,front) {
    if(!(u.ward>0)||!(u.hp>0))return;
    const age=Math.max(0,VK.swords[1].time-u.ward),left=Math.min(1,u.ward);
    const fresh=clamp((1-age)/.35),power=Math.min(1,age*6,left);
    g.save();
    if(!front&&fresh) {
      // The cast: a disc of light opens and turns behind the hero.
      const open=Math.min(1,age*5);
      g.globalAlpha=fresh*.9;pen(g).glow(x,y-24,64*open,'#8fd8ff90');
      g.save();g.beginPath();g.arc(x,y-24,51*open,0,tau);g.clip();piece(g,'disc',age*12,x,y-24);g.restore();
    }
    if(front) {
      g.globalAlpha=power*Math.min(1,.42+.5*fresh+(u.hit>0?.4:0));
      piece(g,'shell',t*9%8,x,y-24);
    }
    // Two yin-yangs circle the waist.
    for(const turn of [0,Math.PI]) {
      const a=t*2.4+turn;
      if(Math.sin(a)>=0!==front)continue;
      g.globalAlpha=power*.85;piece(g,'orb',t*8%8,x+Math.cos(a)*27,y-12+Math.sin(a)*8);
    }
    g.restore();
  }
  // Wudang nine suns: a flash and a yin-yang on a foe the moment it is stunned; (x, y) is under its feet.
  // The rules store no cause, only the seconds left, so the first .3 s of a full stun are taken.
  function stunned(g,t,x,y,h,left) {
    const own=VK.swords[3].stun-left;
    if(own<0||own>=.3)return;
    g.save();piece(g,'spark',own*10,x,y-h*.55);
    g.globalAlpha=1-own/.3;piece(g,'orb',own*26,x,y-h-8-own*20);g.restore();
  }
  VK.sword={ground,draw,pieces,shield,stunned,lasts,basic,mirrored};
})();
