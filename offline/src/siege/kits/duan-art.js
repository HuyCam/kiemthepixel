// The pictures of the two new battle skills of Đoàn Thị. Dev mode only. No new art: the great
// sword, bursts and torn wake of assets/dukefx.png and the hero's own running figure; soft glows
// and ripples are drawn in code. Timing and angles come from the rules.
(() => {
  const {art,pen,surface,arcane,sixSwords:six}=VK;
  const tau=2*Math.PI,clamp=n=>Math.max(0,Math.min(1,n));
  const calm=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const age=(t,e)=>Math.max(0,t-e.start);
  const glow=(g,x,y,r,c)=>pen(g).glow(x,y,Math.max(1,r),c);
  // A radius below nothing is an error to a canvas. `flat` is the slant of the ground.
  function ring(g,x,y,r,c,w=1,flat=.45) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(x,y,Math.max(0,r),Math.max(0,r*flat),0,0,tau);g.stroke();
  }

  // Cells of dukefx.png: left, top, width, height and the pivot. The sword points east, its pivot at
  // the point; the frames after the second break it apart.
  const cells={great:[0,64,240,96,228,49],burst:[512,352,64,64,31,31],trail:[992,352,192,88,160,43]};
  function put(g,name,x,y,frame=0,size=1) {
    const [left,top,w,h,u,v]=cells[name];
    g.save();g.translate(x,y);g.scale(size,size);
    art.stamp(g,'dukefx',left+Math.floor(frame)*w,top,w,h,u,v,0,0);
    g.restore();
  }

  // ---- Lục Kiếm Tề Phát ----
  // A sword is drawn this much smaller than the cell: about 80 long and narrower than its lane, so
  // that the six stay apart.
  // It flies at the height of his chest.
  const SIZE=.55,LONG=80,LIFT=16,BREAK=.24,FLASH=.2,MOST=24;
  const swords=arcane[30];
  // When the last sword is at the end of its course, seconds after the cast.
  const ENDS=six.leaves(0)+(swords.reach-six.lead)/six.pace;
  // One sword with its point `head` out from the hero's (x, y) toward `angle`.
  function sword(g,x,y,angle,head,frame) {
    const c=Math.cos(angle);
    g.save();g.translate(x+c*head,y+Math.sin(angle)*head-LIFT);g.rotate(angle);
    // Flying west it is mirrored, so that its flames stay on top.
    g.scale(1,c<0?-1:1);
    put(g,'great',0,0,frame,SIZE);
    g.restore();
  }
  // Where a sword stands among the characters: by the middle of its blade. Still close to him and
  // not coming toward the viewer, it passes behind him.
  function depth(y,angle,head) {
    const s=Math.sin(angle),mid=y+s*(head-LONG/2);
    return head<six.lead+30&&s<.5?Math.min(mid,y-1):mid;
  }
  // The wind-up: the six are drawn up around him, sliding out to where they will leave from.
  function drawn(view,g,t,e) {
    const a=age(t,e);
    // Once they are loosed the other picture has them.
    if(a>=six.wind+.1||view.effects.some(o=>o.spell===30&&o.type==='loose'&&o.id===e.id&&o.start>=e.start))return [];
    const still=calm(),out=still?1:clamp(a/.16),head=six.lead-18*(1-out)*(1-out);
    return e.turns.map(turn=>{
      const angle=e.angle+turn;
      return {y:depth(e.y,angle,head),draw() {
        g.save();g.globalAlpha*=clamp(a*9+.35);
        sword(g,e.x,e.y,angle,head,!still&&a<.12?1:0);
        // The flash at each point as it appears.
        if(!still&&a<.18)put(g,'burst',e.x+Math.cos(angle)*head,e.y+Math.sin(angle)*head-LIFT,a/.06,.6);
        g.restore();
      }};
    });
  }
  // In flight: every point is where the rules have it; at the end of its course the sword breaks.
  function flying(g,t,e) {
    const still=calm(),now=six.wind+age(t,e),list=[];
    e.turns.forEach((turn,n)=>{
      const angle=e.angle+turn,head=six.head(n,now);
      const over=now-(six.leaves(n)+(swords.reach-six.lead)/six.pace);
      if(over>=BREAK)return;
      const frame=over>0?still?0:2+Math.min(2,Math.floor(over/BREAK*3)):!still&&Math.floor(t*16+n)%2?1:0;
      list.push({y:depth(e.y,angle,head),draw() {
        g.save();
        if(over>0)g.globalAlpha*=1-over/BREAK;
        sword(g,e.x,e.y,angle,head,frame);
        g.restore();
      }});
    });
    return list;
  }
  // Under everyone: a flash of light at his feet as the swords are drawn up and as they leave, and
  // the wake each tears into the ground.
  function swordGround(g,t,e) {
    const a=age(t,e),still=calm();
    if(e.type==='cast') {
      const open=still?1:clamp(a/.2);
      g.globalAlpha=clamp(a*10+.4)*clamp((six.wind+.1-a)*6);
      glow(g,e.x,e.y-6,46+14*open,a<.14&&!still?'#fff6c0b0':'#ffd45a60');
      ring(g,e.x,e.y,20+26*open,'#ffe08a',1.5);
      ring(g,e.x,e.y,14+18*open,'#3fe0b0');
      return;
    }
    const now=six.wind+a,fade=clamp((e.duration-a)/.2);
    if(a<.12&&!still){g.globalAlpha=1-a/.12;glow(g,e.x,e.y-8,56,'#fff6c0a0')}
    e.turns.forEach((turn,n)=>{
      const head=six.head(n,now),from=Math.max(18,head-150),long=head-from;
      if(long<20)return;
      const [left,top,, h,u,v]=cells.trail;
      g.save();g.translate(e.x,e.y);g.rotate(e.angle+turn);g.translate(head,0);
      g.globalAlpha=fade*(still?.3:.55);
      g.scale(long/(u*.75),.32);
      art.stamp(g,'dukefx',left,top,u,h,u,v,0,0);
      g.restore();
    });
  }
  // A burst on those a step of flight has struck; only so many of a crowd.
  function hits(g,t,e) {
    const a=age(t,e);
    if(e.type!=='blow'||a>=.18)return;
    for(const f of e.struck.slice(0,calm()?MOST/2:MOST))put(g,'burst',f.x,f.y-(f.boss?28:14),a/.06,f.boss?.8:.5);
  }

  // ---- Lăng Ba Vi Bộ ----
  const steps=arcane[29];
  const WATER='#c9f6ef',DEEP='#4fc9c4';
  // The hero's sheet washed to the colour of water, made the first time it is needed. Cells, foot
  // and the row of each heading are those of sects/duke.js.
  const ways=[[2,1],[1,1],[0,1],[1,-1],[2,-1],[4,1],[3,1],[4,-1]];
  let wet=null;
  function washed() {
    if(wet||!art.has('hero_duke'))return wet;
    const g=surface(1254,450);
    g.drawImage(art.image('hero_duke'),0,0);
    g.globalCompositeOperation='source-atop';g.globalAlpha=.62;g.fillStyle='#7fe4e0';g.fillRect(0,0,1254,450);
    return wet=g.canvas;
  }
  // One running frame in water colours, its feet at (x, y).
  function echo(g,t,way,x,y) {
    const sheet=washed();
    if(!sheet)return;
    const [row,flip]=ways[way];
    g.save();g.translate(x,y);g.scale(.75*flip,.75);
    g.drawImage(sheet,(8+Math.floor(t*13)%8)*57,row*70,57,70,-27,-64,57,70);
    g.restore();
  }
  // A ring on the water and a smaller one inside it, `q` from 0 to 1 as it spreads and dies.
  function ripple(g,x,y,q,alpha) {
    g.globalAlpha=alpha*(1-q);
    ring(g,x,y,5+17*q,WATER,1.5);
    if(q>.2)ring(g,x,y,2+11*(q-.2),DEEP,1);
  }
  // Where each hero has just been, for the picture alone; a jump or a pause starts afresh.
  const ran=new WeakMap();
  const WAKE=.7,LAG=[.22,.11];
  function memory(p,at,t) {
    let m=ran.get(p);
    const last=m?.path.at(-1);
    if(!m||t<last.t||t-last.t>.5||Math.hypot(at.x-last.x,at.y-last.y)>80)ran.set(p,m={path:[],marks:[],step:{x:at.x,y:at.y,t:-Infinity},left:false});
    m.path.push({x:at.x,y:at.y,t});
    while(t-m.path[0].t>.35)m.path.shift();
    const dx=at.x-m.step.x,dy=at.y-m.step.y,far=Math.hypot(dx,dy);
    // A foot comes down every 22 units, left and right by turns; standing, now and then.
    if(far>=22||t-m.step.t>=.9) {
      const side=far>1?(m.left?4:-4)/far:0;
      m.left=!m.left;m.step={x:at.x,y:at.y,t};
      m.marks.push({x:at.x-dy*side,y:at.y+dx*side,t});
    }
    while(m.marks.length&&t-m.marks[0].t>=WAKE)m.marks.shift();
    return m;
  }
  // All of it lies under everyone, so it never hides him or a raider.
  function floor(view,g,t,at,p) {
    const fade=clamp((steps.time-p.sway)*3+.3)*clamp(p.sway);
    g.save();
    const whole=g.globalAlpha*fade;
    g.globalAlpha=whole*.35;g.save();g.translate(at.x,at.y);g.scale(1,.45);glow(g,0,0,24,'#6fe0d880');g.restore();
    if(calm()) {
      g.globalAlpha=whole*.6;ring(g,at.x,at.y,17,WATER,1.5);ring(g,at.x,at.y,11,DEEP,1);
      g.restore();
      return;
    }
    const m=memory(p,at,t);
    for(const mark of m.marks)ripple(g,mark.x,mark.y,clamp((t-mark.t)/WAKE),whole*.9);
    if(p.moving) {
      const way=view.headings.get(p.id)??(p.face===-1?4:0);
      for(const [n,lag] of LAG.entries()) {
        const was=m.path.findLast(o=>o.t<=t-lag);
        if(!was||Math.hypot(at.x-was.x,at.y-was.y)<6)continue;
        g.globalAlpha=whole*(n?.34:.18);
        echo(g,t-lag,way,was.x,was.y);
      }
    }
    g.restore();
  }
  (VK.worn??=[]).push({on:p=>p.school===7&&p.sway>0,floor});

  VK.spellArt??={};
  // As he begins, three rings spread from his feet.
  VK.spellArt[29]={
    duration:e=>e.type==='cast'?.6:0,
    ground(view,g,t,e) {
      const a=age(t,e),still=calm();
      for(let n=0;n<(still?1:3);n++) {
        const q=still?.4:clamp((a-n*.1)/.4);
        if(!still&&a<n*.1)continue;
        // Wider than a footstep's, so that the start is seen.
        g.globalAlpha=still?clamp((.6-a)*4)*.8:1-q;
        ring(g,e.x,e.y,14+28*q,WATER,2);ring(g,e.x,e.y,9+20*q,DEEP,1);
      }
    }
  };
  VK.spellArt[30]={
    duration:e=>e.type==='cast'?six.wind+.15:e.type==='loose'?ENDS-six.wind+BREAK:e.type==='blow'?FLASH:0,
    ground:(view,g,t,e)=>{if(e.type!=='blow')swordGround(g,t,e)},
    pieces:(view,g,t,e)=>e.type==='cast'?drawn(view,g,t,e):e.type==='loose'?flying(g,t,e):[],
    draw:(view,g,t,e)=>hits(g,t,e)
  };

  // ---- Icons ----
  function card(back,light,paint) {
    const g=surface(64,64);
    g.fillStyle=back;g.fillRect(0,0,64,64);
    glow(g,32,34,36,light);
    paint(g);
    return g.canvas;
  }
  Object.assign(VK.arcaneIcons??={},{29:'duanSteps',30:'duanSwords'});
  VK.spellIcons??={};
  // He runs across the water, two pale selves behind him.
  VK.spellIcons.duanSteps=()=>card('#08262c','#3fd0c890',g=>{
    ripple(g,40,56,.45,1);ripple(g,22,57,.6,.9);ripple(g,8,56,.75,.8);
    g.globalAlpha=.4;echo(g,0,0,14,54);
    g.globalAlpha=.65;echo(g,0,0,26,55);
    g.globalAlpha=1;
    if(art.has('hero_duke'))g.drawImage(art.image('hero_duke'),8*57,2*70,57,70,18,4,47,58);
  });
  // Six great swords fanning out from one hand.
  VK.spellIcons.duanSwords=()=>card('#2c1c06','#ffd45ab0',g=>{
    if(!art.has('dukefx'))return;
    const [left,top,w,h,u,v]=cells.great;
    six.turns(0).forEach((turn,n)=>{
      g.save();g.translate(3,61);g.rotate(-Math.PI/4+turn*1.75);
      g.drawImage(art.image('dukefx'),left,top,w,h,66-u*.24,-v*.24,w*.24,h*.24);
      g.restore();
    });
    glow(g,9,55,13,'#fff6c0e0');
  });
})();
