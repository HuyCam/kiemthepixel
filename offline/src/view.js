(() => {
  const {art,ground,pen,surface,rail,propSprite,props,npcs,monsters,objective,river,dist,rng,bounds,clamp,aura,king,dragon}=VK;
  const tau=2*Math.PI;
  const round=Math.round;
  function ring(g,x,y,rx,ry,c,w=1,start=0,end=tau) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(x,y,rx,ry,0,start,end);g.stroke();
  }
  // Spear thrust: spark, flame streak, starburst, wisps. Drawn along +x from the
  // chest, so the caller rotates it to the target. Beats are fractions of the cast.
  const thrustBeats=[.22,.5,.76];
  function flame(g,x,y,angle,length,width,c) {
    const a=Math.cos(angle),b=Math.sin(angle);
    const at=(u,v)=>[x+a*u-b*v,y+b*u+a*v];
    g.fillStyle=c;g.beginPath();g.moveTo(x,y);
    g.quadraticCurveTo(...at(length*.78,-width),...at(length,0));
    g.quadraticCurveTo(...at(length*.78,width),x,y);g.fill();
  }
  function star(g,x,y,r,spikes) {
    // Every colour is laid down for all spikes before the next, hotter one.
    for(const [size,wide,c] of [[1,5.6,'#f8651dd0'],[.88,4.6,'#ffa324'],[.76,3.8,'#ffe534'],[.24,2,'#fff68a']]){
      for(const [a,l] of spikes){
        const u=Math.cos(a),v=Math.sin(a),w=wide*r/27;
        g.fillStyle=c;g.beginPath();g.moveTo(x-v*w,y+u*w);
        g.lineTo(x+u*l*r*size,y+v*l*r*size);g.lineTo(x+v*w,y-u*w);
        g.lineTo(x-u*w,y-v*w);g.fill();
      }
    }
  }
  const spark=[[0,.7],[.8,1],[1.6,.65],[2.4,1.05],[3.2,.6],[4,.9],[4.8,.6],[5.6,1.15]];
  const burst=[[.08,1.02],[.5,.55],[.8,1.12],[1.2,.5],[1.62,1],[2.05,.58],[2.5,.86],[3.02,1.2],
    [3.7,.6],[4.25,.7],[4.62,1.38],[5.02,.66],[5.42,1.08],[5.84,.52]];
  const shards=[[-1.15,24],[-.55,31],[.3,29],[.95,26],[1.5,23],[-1.9,25]];
  function thrust(g,f) {
    const [aim,drive,hit]=thrustBeats;
    if(f<aim){
      const k=f/aim;
      star(g,6,-2,9+3*k,spark);
      for(const [w,c] of [[5,'#f8651dd0'],[3.4,'#ffa52a'],[1.8,'#ffe53d']]){
        flame(g,9,-1,0,25+9*k,w,c);flame(g,21+5*k,0,-2.5,8,w*.6,c);flame(g,21+5*k,0,2.5,8,w*.6,c);
      }
    } else if(f<drive){
      const k=Math.min(1,(f-aim)/(drive-aim)*2.2),tip=42+20*k;
      const tongues=[[-20,-5,.09,-22,.5],[-9,5,-.05,-13,.42],[4,-7,.1,-20,.34],[10,6,-.13,-6,.36]];
      for(const [w,c,back] of [[9.5,'#f8651dd0',-26],[7,'#ffa324',-20],[4.8,'#ffe534',-7],[1.4,'#fff68a',14]]){
        flame(g,back,0,0,tip-back,w,c);
        if(w<2)continue;
        for(const [x,y,a,end,size] of tongues)flame(g,x,y,a,tip+end-x,w*size,c);
        // Barbs swept back from the head of the streak.
        flame(g,tip-9,-2,-2.62,20,w*.36,c);flame(g,tip-16,3,2.78,17,w*.32,c);
      }
      flame(g,14,-13,.04,16,1.3,'#ffa52a');flame(g,4,12,-.04,14,1.3,'#ffa52a');
    } else if(f<hit){
      const k=(f-drive)/(hit-drive),x=33;
      for(const [w,c] of [[8.5,'#f8651dd0'],[6,'#ffa324'],[3.4,'#ffe534']]){
        flame(g,-22+10*k,-3,.06,x+22-10*k,w,c);flame(g,-12+8*k,6,-.13,x+10-8*k,w*.5,c);
        flame(g,-8+8*k,-9,.2,x+4-8*k,w*.4,c);
        flame(g,x,0,.05,30,w*.7,c);
      }
      star(g,x,0,23+5*Math.sqrt(k),burst);
      for(const [a,d] of shards){
        const r=d+7*k;
        flame(g,x+Math.cos(a)*r,Math.sin(a)*r,a,7,1.7,'#f8651d');
        flame(g,x+Math.cos(a)*r,Math.sin(a)*r,a,5,1,'#ffd83c');
      }
    } else {
      const k=(f-hit)/(1-hit);
      g.globalAlpha=.85*(1-k);
      g.lineCap='round';
      for(const [y,bend,reach,w,c] of [[-5,7,47,2.2,'#e9a530'],[-3,5,40,1.2,'#ffe672'],[3,-3,34,1,'#e9a530'],[-12,3,22,1,'#ffd83c']]){
        g.strokeStyle=c;g.lineWidth=w*(1-.6*k);
        g.beginPath();g.moveTo(6+14*k,y);g.quadraticCurveTo(20+8*k,y+bend,reach+4*k,y*.3+bend*.4);g.stroke();
      }
    }
  }
  const tongue=[['#c22a12d0',1],['#f8651d',.8],['#ffa324',.58],['#ffe98a',.3]];
  // A standing flame: full near its root, drawn out to a point.
  function blaze(g,x,y,angle,length,width) {
    const a=Math.cos(angle),b=Math.sin(angle);
    for(const [c,k] of tongue) {
      const l=length*(.45+.55*k),w=width*k,at=(u,v)=>[x+a*u-b*v,y+b*u+a*v];
      g.fillStyle=c;g.beginPath();g.moveTo(...at(-w*.35,0));
      g.bezierCurveTo(...at(-w*.3,-w*1.5),...at(l*.45,-w*1.25),...at(l,0));
      g.bezierCurveTo(...at(l*.45,w*1.25),...at(-w*.3,w*1.5),...at(-w*.35,0));g.fill();
    }
  }
  // Both forms of the ultimate happen at the target, not at the caster.
  const ultimate=e=>e.type==='cast'&&e.school===3&&e.i===3;
  // Heart-searing spear: a burning spear drops from the sky and stands in its target
  // while the dragon uncoils from the shaft, then burns away.
  const landing=.16;
  function skyspear(g,t,e) {
    const age=t-e.start,stuck=age-landing,x=e.tx,y=e.ty+3;
    const tip=y-(stuck<0?270*(1-(age/landing)**2):0);
    // The fire around the shaft is the E aura's, dying down before the dragon uncoils.
    g.save();g.globalAlpha=clamp((.55-stuck)*3.5,0,1);
    for(const [k,[dx,up]] of [[-2,102],[3,64],[-2,26]].entries())
      art.stamp(g,'aura',(Math.floor(t*14)+k*3)%8*96,0,96,112,48,101,x+dx,tip-up,k===1);
    g.restore();
    const blast=Math.floor(stuck/.07);
    if(stuck>=0&&blast<8)art.stamp(g,'skyspear',blast*160,224,160,128,77,105,x,y+2);
    const frame=stuck<.3?0:1+Math.floor((stuck-.3)/.085);
    if(frame<13)art.stamp(g,'skyspear',frame*64,0,64,224,33,219,x,tip);
  }
  // A tight ring of flames, because only one foe is hit.
  function scorch(e,t) {
    const out=[];
    for(let j=0;j<9;j++) {
      const a=(j+.5)/9*tau,f=(t-e.start-landing-(j*4%9)*.02)/.8;
      if(f>=0&&f<1)out.push({x:e.tx+Math.cos(a)*36,y:e.ty+Math.sin(a)*20+4,f,flip:j%2>0,low:j%2>0});
    }
    return out;
  }
  // Skybreak inferno: a demon of fire rises from the cracked ground, roars, then burns away.
  function crater(g,t,e) {
    const age=t-e.start,show=clamp(Math.min(age*6,(e.duration-age)*1.6),0,1);
    const draw=()=>art.stamp(g,'demon',1120,0,216,156,109,73,e.tx,e.ty);
    g.save();g.globalAlpha=show;draw();
    g.globalCompositeOperation='lighter';g.globalAlpha=show*(.25+.2*Math.sin(t*9));draw();
    pen(g).glow(e.tx,e.ty,84,'#e8380f90');
    g.restore();
  }
  function demon(g,t,e) {
    const age=t-e.start-.1;
    if(age<0)return;
    // It climbs for .26 s, cut off at the ground; its eyes flash and it roars; then it burns away.
    const up=clamp(age/.26,0,1),rise=1-(1-up)*(1-up),late=age-1.2;
    const frame=late>=0?9+Math.floor(late/.09):age<.26?0:Math.min(4,1+Math.floor((age-.26)/.08));
    if(frame>13)return;
    const n=frame===4?4+Math.floor((age-.5)*11)%5:frame,h=Math.max(1,Math.round(160*rise));
    const shake=n>0&&n<9?(Math.floor(age*30)%2-.5):0;
    art.stamp(g,'demon',n%7*160,Math.floor(n/7)*160,160,h,79,h,e.tx+shake,e.ty+4);
  }
  // Its ring of fire: every flame burns twice, the second time from another point.
  function pyre(e,t) {
    const out=[];
    for(let j=0;j<44;j++) {
      const a=(j%22)/22*tau+(j>21?.14:0),r=j%2?1:.8,f=(t-e.start-(j*7%22)*.014-(j>21?.62:0))/.75;
      if(f>=0&&f<1)out.push({x:e.tx+Math.cos(a)*72*r,y:e.ty+Math.sin(a)*48*r+4,f,flip:j%2>0,low:j%3===0});
    }
    return out;
  }
  // Mountain breaker: below the top rank, two widening rows of fire that roll away from the caster.
  // Each flame burns for .65 s and starts .035 s after the one before it.
  function wave(e,t) {
    const out=[];
    // At the top rank: five single lines that fan out.
    if(e.lines)for(const [n,turn] of e.lines.entries())for(let j=n?2:0;j<8;j++) {
      const f=(t-e.start-j*.035)/.65,a=Math.cos(e.angle+turn),b=Math.sin(e.angle+turn);
      const d=20+j*13,off=j%2?2.5:-2.5;
      if(f>=0&&f<1)out.push({x:e.x+a*d-b*off,y:e.y+b*d+a*off+3,f,flip:(j+n)%2===1,low:j<2});
    }
    if(e.lines)return out;
    const a=Math.cos(e.angle),b=Math.sin(e.angle);
    for(let j=0;j<8;j++)for(const s of j?[-1,1]:[0]) {
      const f=(t-e.start-j*.035)/.65,d=20+j*13+(s>0?5:0),off=s*(5+j*1.9);
      if(f>=0&&f<1)out.push({x:e.x+a*d-b*off,y:e.y+b*d+a*off+3,f,flip:(j+(s>0))%2===1,low:j<2});
    }
    return out;
  }
  function minimapBase(land) {
    const m=surface(768,352);
    m.imageSmoothingEnabled=true;
    m.drawImage(land,VK.left/2+208,VK.top/2+176,land.width/2,land.height/2);
    for(const p of props) {
      const x=(p.x+416)/2,y=(p.y+352)/2;
      m.fillStyle=({hall:'#db9c5a',stall:'#f5ba58',forge:'#c17647',tent:'#bb4745',bloom:'#c0556a',pine:'#174837',bamboo:'#346646'})[p.type];
      if(!['hall','stall','forge','tent','bloom','pine','bamboo'].includes(p.type))continue;
      m.beginPath();m.ellipse(x,y,p.w*.4+4,p.h*.3+4,0,0,tau);m.fill();
    }
    return m.canvas;
  }
  class View {
    constructor(canvas,labels,mini) {
      this.canvas=canvas;this.g=canvas.getContext('2d',{alpha:false});
      this.ui=labels.getContext('2d');this.mini=mini.getContext('2d');
      this.land=ground();this.atlas=minimapBase(this.land);
      this.effects=[];this.pos=new Map();this.headings=new Map();this.auras=new Map();this.blessed=new Map();
      this.camera={x:0,y:0};this.hits=[];this.last=0;
      this.rail=surface(160,40);this.rail.translate(-122,0);rail(this.rail,27);
      this.zoom=1;
    }
    resize(w,h) {
      this.w=w;this.h=h;
      const z=clamp(Math.min(w/742,h/439),1.45,2.6);
      this.scale=(w<650&&h>560?1.6:z)*this.zoom;
      this.canvas.width=2*Math.ceil(w/this.scale);this.canvas.height=2*Math.ceil(h/this.scale);
      this.ui.canvas.width=w;this.ui.canvas.height=h;
      this.g.imageSmoothingEnabled=false;
    }
    world(x,y) {
      return {x:x/this.scale+this.camera.x,y:y/this.scale+this.camera.y};
    }
    pick(x,y) {
      const point=this.world(x,y);
      return this.hits.find(t=>Math.abs(t.x-point.x)<20&&point.y<t.y+7&&point.y>t.y-t.h);
    }
    event(e) {
      const duration={cast:.35,launch:.7,damage:.8,level:1.1,strike:.3,heal:.75,walk:.55,lotus:4,burst:.6,dodge:.8,repel:.35}[e.type];
      const flames=e.type==='cast'&&e.school===3;
      // `spear` marks a lunge. Its pose always lasts .32 s, the flames may last longer.
      const royal=e.type==='cast'&&e.school===1&&e.i>=4,skill=royal&&VK.heaven[e.i-4];
      // Kháng Long Hữu Hối coils first; the palm strikes when the dragon is let go.
      const fist=e.school===4&&(e.type==='cast'||e.type==='launch'),wind=e.type==='cast'&&fist&&VK.palms[e.i-VK.den]?.wind;
      const spear=flames||fist&&!wind||e.type==='cast'&&e.i===0&&e.school===1||royal&&!!skill.power;
      if(e.type==='cast'||fist)this.headings.set(e.id,art.heading(e.angle));
      // From the cast itself, because teammates' buffs are not sent in co-op.
      if(flames&&e.i===2)this.blessed.set(e.id,performance.now()/1000+5.5);
      if(duration)this.effects.push({...e,spear,start:performance.now()/1000,royal,fist,flurry:skill?.every,pose:skill?.hits*skill?.every||.32,
        duration:royal?king.lasts[e.i-4]:wind?wind+.15:fist&&e.i?dragon.lasts[e.i-VK.den]:flames?[.32,.9,2,e.form===1?1.6:2.3][e.i]:spear?.32:duration});
    }
    label(x,y,text,color='#fff1ce',size=13) {
      const u=this.ui;
      const a=round((x-this.camera.x)*this.scale),b=round((y-this.camera.y)*this.scale);
      u.font='bold '+size+'px Arial, "DejaVu Sans", sans-serif';u.textAlign='center';
      u.lineJoin='round';u.strokeStyle='#1a100ee8';u.lineWidth=2.8;u.strokeText(text,a,b);
      u.fillStyle=color;u.fillText(text,a,b);
    }
    // The burning lotus lies on the ground (`below`), under the characters.
    drawEffects(t,below=false,lang=0) {
      const g=this.g,{box,glow,line}=pen(g);
      this.effects=this.effects.filter(e=>e.start+e.duration>t);
      for(const e of this.effects){
        const {x,y,type}=e;
        if(type==='cast'&&e.school===3&&e.i===1)continue;
        if(e.royal){king[below?'ground':'draw'](g,t,e);continue}
        if(e.fist){if(below)dragon.ground(g,t,e);else if(!dragon.behind(e))dragon.draw(g,t,e);continue}
        if(below!==(type==='lotus'||type==='burst'||type==='cast'&&e.school===3&&e.i===2||ultimate(e)))continue;
        if(ultimate(e)) {
          if(e.form!==1)crater(g,t,e);
          else if(t-e.start>landing) {
            g.save();g.globalCompositeOperation='lighter';g.globalAlpha=clamp((e.duration-t+e.start)*1.2,0,1);
            glow(e.tx,e.ty,52,'#ff7a2ab0');g.restore();
          }
          continue;
        }
        if(type==='cast'&&e.school===3&&e.i===2) {
          // From level 12 the lotus itself draws the circle, for longer.
          if(!this.effects.some(o=>o.type==='lotus'&&o.x===x&&o.y===y&&Math.abs(o.start-e.start)<.2))aura.circle(g,t,x,y,t-e.start,e.duration);
          continue;
        }
        const f=clamp((t-e.start)/e.duration,0,1);
        if(type==='damage') {
          this.ui.globalAlpha=Math.min(1,(1-f)*3);
          this.label(x+Math.sin(e.start*3)*6,y-34-f*25,(e.player?'−':'')+e.amount+(e.crit?'!':''),
            e.player?'#ff7561':e.crit?'#ffda4d':'#ffeed4',e.crit?23:17);
          this.ui.globalAlpha=1;
          continue;
        }
        if(type==='dodge') {
          this.ui.globalAlpha=Math.min(1,(1-f)*3);this.label(x,y-34-f*25,lang?'Dodge':'Né','#c8ffe0',17);this.ui.globalAlpha=1;
          continue;
        }
        g.save();g.translate(round(x),round(y));g.globalAlpha=1-f*f;
        if(type==='cast') {
          const c=['#9ffaff','#5acaff','#ff9cf3','#ffaf34'][e.i];
          g.translate(0,-12);
          if(e.i===0 && e.school===2){
            g.rotate(e.angle);
            const length=96*Math.sqrt(f);
            line(5,0,length,0,'#c48cff',2);line(7,1,length,1,'#fff');
            glow(length,0,12,'#fc92ffeb');
          } else if(e.spear){
            g.translate(0,-4);g.rotate(e.angle);g.globalAlpha=1;thrust(g,f);
          } else if(e.i===0) {
            g.rotate(e.angle);
            for(let i=0;i<5;i++)ring(g,0,0,23+f*16-i,20+f*12-i,i?c:'white',1,-2.6+f*2,2*f+.45);
          } else if(e.i===1){
            g.rotate(e.angle);glow(73,0,40,'#31deff6a');
            for(let j=-3;j<=3;j++)line(12,j,127-Math.abs(j)*5,0,j?c:'white',2);
            for(let j=0;j<14;j++)box(j*8,Math.sin(j*7)*14*f,5,2,c);
          } else {
            const r=(e.i===2?78:146)*Math.sqrt(f);
            glow(0,0,r*.9,c+'70');
            for(let i=0;i<10;i++){
              const a=i*tau/10+f;
              ring(g,0,0,r,r*.8,c,4,a,a+.53);
              ring(g,0,0,r*.92,r*.72,'#fff5cd',1,a+.1,a+.59);
              glow(Math.cos(a)*r*.84,Math.sin(a)*r*.68,17,c+'cf');
              line(Math.cos(a)*r*.62,Math.sin(a)*r*.54,Math.cos(a+.15)*r,Math.sin(a+.15)*r*.8,c,2);
            }
          }
        } else if(type==='lotus') {
          aura.circle(g,t,0,0,t-e.start,e.duration);g.globalAlpha=1;
          ring(g,0,0,e.radius*f,e.radius*.72*f,'#fff0a0',1);
        } else if(type==='burst') {
          glow(0,0,e.radius,'#ff7a2ab0');star(g,0,-4,e.radius*(.5+.5*Math.sqrt(f)),burst);
          ring(g,0,0,e.radius*Math.sqrt(f),e.radius*.72*Math.sqrt(f),'#ffe07a',3);
        } else if(type==='repel') {
          for(const [k,c] of [[1,'#2fc98a'],[.8,'#c8ffe0']])ring(g,0,-8,44*k*Math.sqrt(f),30*k*Math.sqrt(f),c,3);
        } else if(type==='strike'||type==='walk'){
          ring(g,0,0,5+(e.radius||10)*f,3+(e.radius||10)*f*.78,type==='strike'?'#ff643b':'#ffec94',2);
        } else {
          const c=type!=='heal'?'#ffdb69':e.mana?'#6fb4ff':'#55ffc5';
          glow(0,-18,36,c+'a0');ring(g,0,0,28*f,15*f,c,2);
          for(let j=0;j<18;j++)box(24*Math.sin(j*13),-f*(20+(j*23)%56),1,6,c);
        }
        g.restore();
      }
    }
    map(g,p,players,enemies,full=false) {
      const w=g.canvas.width,h=g.canvas.height;
      const scale=full?w/1536:w/500;
      const ox=full?416*scale:w/2-p.x*scale,oy=full?352*scale:h/2-p.y*scale;
      g.fillStyle='#0d2124';g.fillRect(0,0,w,h);
      g.drawImage(this.atlas,ox-416*scale,oy-352*scale,1536*scale,704*scale);
      g.fillStyle='#04112535';g.fillRect(0,0,w,h);
      function mark(a,c,r) {
        const x=ox+a.x*scale,y=oy+a.y*scale;
        g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=c;g.fill();g.strokeStyle='#121622';g.lineWidth=1.6;g.stroke();
      }
      for(const m of enemies)if(m.hp>0)mark(m,'#fa6555',m.kind==='boss'?8:3);
      for(const n of npcs)mark(n,'#f8e099',4);
      const dest=objective(p,enemies);
      ring(g,ox+dest.x*scale,oy+dest.y*scale,8,8,'#ffca32',2);
      for(const player of players)mark(player,player.id===p.id?'#66fff3':'#c0a3ff',6);
      if(p.route.length)mark(p.route[p.route.length-1],'#fffae4',4);
    }
    draw(t,p,players,enemies,lang) {
      const g=this.g,W=g.canvas.width/2,H=g.canvas.height/2;
      const {box,glow,oval,line}=pen(g);
      const elapsed=Math.min(.1,Math.max(0,t-this.last));this.last=t;
      const track=(key,u)=>{
        let last=this.pos.get(key);
        if(!last||dist(last,u)>65)last={x:u.x,y:u.y};
        const dx=u.x-last.x,dy=u.y-last.y;
        if((u.school===1||u.school>2)&&u.moving&&!(u.attack>0)&&Math.hypot(dx,dy)>.6)
          this.headings.set(u.id,art.heading(Math.atan2(dy,dx),this.headings.get(u.id)));
        const f=1-Math.exp(-elapsed*23);
        last.x+=(u.x-last.x)*f;last.y+=(u.y-last.y)*f;this.pos.set(key,last);
        return {x:round(last.x),y:round(last.y)};
      };
      const me=track('me',p);
      const cx=me.x-Math.floor(W*.5),cy=me.y-Math.floor(H*.53);
      this.camera={x:cx,y:cy};
      const onscreen=(x,y,r=80)=>x>cx-r&&x<cx+W+r&&y>cy-15&&y<cy+H+r+55;
      this.ui.clearRect(0,0,this.w,this.h);
      g.fillStyle='#373c2a';g.fillRect(0,0,W*2,H*2);
      g.save();g.scale(2,2);g.translate(-cx,-cy);
      g.drawImage(this.land,VK.left,VK.top);
      // Water glints, ripples and drifting koi.
      for(let i=0;i<66;i++){
        const y=((i*93+t*5)%900)-450,x=river(y)+Math.sin(i*32)*33;
        if(Math.abs(y)<33||!onscreen(x,y))continue;
        if(i%15===0){
          oval(x,y,2,5,'#ed7040');box(x-1,y-2,3,3,'#fee2aa');box(x+Math.sin(t*8)*2,y-6,2,3,'#f89544');
        }
        box(x,y,3+Math.sin(t*2+i)*3,1,'#8ec2c25e');
      }
      for(let i=0;i<p.route.length;i++){
        const a=p.route[i-1]||me,b=p.route[i],d=dist(a,b);
        for(let j=(t*25)%12;j<d;j+=12)box(a.x+(b.x-a.x)*j/d,a.y+(b.y-a.y)*j/d,2,2,'#ffec97bc');
      }
      const layers=[],lamps=[];
      const layer=(y,draw)=>layers.push({y,draw});
      for(const prop of props) {
        const {type,x,y}=prop;
        if(!onscreen(x,y,100))continue;
        if(type==='light'||type==='fire')lamps.push([x,y-(type==='fire'?8:19)]);
        if(type==='lamp')lamps.push([x+(prop.seed%2?-14:14),y-30]);
        if(type==='hall')for(const s of [-1,1])lamps.push([x+s*43,y-37]);
        if(type==='forge')lamps.push([x-15,y-21]);
        layer(y,()=>{
          const [h,w]=art.size(prop);
          const fade=me.y<y && me.y>y-h-12 && Math.abs(me.x-x)<w*.48+6 &&
            !['lotus','bush','sign'].includes(type);
          if(fade)g.globalAlpha=.28;
          if(art.has(type))art.object(g,prop,t);
          else propSprite(g,prop,t);
          g.globalAlpha=1;
        });
      }
      layer(28,()=>g.drawImage(this.rail.canvas,122,0));
      this.hits=[];
      const dest=objective(p,enemies);
      const drawUnit=(u,type,at,name,c,selected=false)=>{
        const {x,y}=at;
        const monster=!!u.kind,hero=type==='hero',boss=type==='boss';
        const costume=u.school===4?'palm':u.school===3?'flame':u.school===1?'spear':u.school===2?'staff':type==='friend'?'hero':type;
        const h=art.pose[costume][0];
        if(!onscreen(x,y))return;
        if(monster||u===dest||npcs.includes(u))this.hits.push({id:u.id,x,y,h:h+16});
        layer(y+(hero ? .5 : 0),()=>{
          oval(x,y,boss?21:hero?12:10,boss?6:3,'#17101a84');
          if(hero||selected) {
            ring(g,x,y,hero?13:15,hero?4:5,hero?'#edce795e':'#ffad53',.75);

          }
          if(u.charge>0){
            const rad=u.burst?74:boss?44:32;
            oval(x,y,rad,rad,'#fd331947');ring(g,x,y,rad,rad,'#ff8850',1.5);
          }
          const cast=(costume==='spear'||costume==='flame'||costume==='palm')&&
            this.effects.findLast(e=>e.spear&&e.id===u.id&&t<e.start+e.pose);
          // The flame spear warrior burns like a god for 6 s after casting Burning lotus.
          // The aura flares up in .2 s and dies down over the last half second.
          const was=this.auras.get(u.id)||0;
          const divine=costume!=='flame'||!(u.hp>0)?0:t<(this.blessed.get(u.id)||0)?Math.min(1,was+elapsed*5):Math.max(0,was-elapsed*2);
          if(!monster)this.auras.set(u.id,divine);
          const seed=divine?[...String(u.id)].reduce((n,c)=>(n*31+c.charCodeAt())%97,0):0;
          if(divine)aura.back(g,t,x,y,seed,divine);
          if(!monster)king.back(g,t,x,y,u);
          const coil=costume==='palm'&&u.hp>0&&this.effects.findLast(e=>e.fist&&e.i===VK.den+1&&e.id===u.id);
          if(coil)dragon.coil(g,t,x,y,coil,false);
          art.figure(g,costume,u,t,x,y,cast&&{angle:cast.angle,f:cast.flurry?.22+.54*((t-cast.start)/cast.flurry%1):clamp((t-cast.start)/.32,0,1)},this.headings.get(u.id),divine);
          if(divine)aura.front(g,t,x,y,seed,divine);
          if(coil)dragon.coil(g,t,x,y,coil,true);
          if(!monster)king.buffs(g,t,x,y,u);
          if(u.burn>0)for(let i=0;i<4;i++) {
            const rise=(t*1.6+i*.27)%1;
            blaze(g,x+Math.sin(i*2.4)*(boss?15:8),y-2-rise*h*.55,-Math.PI/2+Math.sin(t*9+i)*.25,(boss?17:11)*(1-rise*.6),3);
          }
          if(u.stun>0)for(let i=0;i<3;i++) {
            const a=t*6+i*tau/3;box(x+Math.cos(a)*9-1,y-h-1+Math.sin(a)*3,3,3,'#ffe27a');
          }
          if(!name)return;
          const showBar=monster||type==='friend'||hero&&p.x>=270;
          // Keep a close target's name clear of the player and their weapon.
          const ny=y-h-(showBar?8:3);
          const crowded=!hero && Math.abs(x-me.x)<38 && ny>me.y-62 && ny<me.y+6;
          const labelX=crowded?me.x+(x<me.x?-1:1)*(boss?48:39):x;
          if(showBar){
            const width=boss?68:30, hp=monster?monsters[u.kind].hp:VK.stats(u).hp;
            box(labelX-width/2-1,y-h-6,width+2,4,'#1b1627');
            box(labelX-width/2,y-h-5,Math.ceil(width*u.hp/hp),2,monster?'#ff6854':'#55e8c2');
          }
          this.label(labelX,ny,name,c,this.w<600?12:14);
          if(u===dest) {
            const my=ny-13+Math.sin(t*4)*1.5;
            glow(labelX,my,13,'#ffb41796');
            for(let i=-1;i<=1;i++) {
              line(labelX-5,my-2+i,labelX,my+3+i,i===0?'#fff89d':'#dd781e');
              line(labelX+5,my-2+i,labelX,my+3+i,i===0?'#fff89d':'#dd781e');
            }
          }
        });
      };
      for(const n of npcs)drawUnit(n,n.id,n,n.name[lang],n.id==='elder'?'#ffe379':'#7de8c3',p.focus===n.id);
      for(const m of enemies)if(m.hp>0)drawUnit(m,m.kind,track('m'+m.id,m),monsters[m.kind].name[lang],'#ffbe9e',p.focus===m.id);
      for(const other of players)if(other.id!==p.id)drawUnit(other,'friend',track('p'+other.id,other),other.name,'#f3ceff');
      drawUnit(p,'hero',me,p.name,'#ffdf6d');
      this.drawEffects(t,true);
      // The wave, the ultimates and their fire stand among the characters, so nearer ones hide it and it hides others.
      for(const e of this.effects)if(e.type==='cast'&&e.school===3&&(e.i===1||e.i===3)) {
        for(const q of (e.i===1?wave:e.form===1?scorch:pyre)(e,t))layer(q.y,()=>art.fire(g,q.x,q.y,q.f,q.flip,q.low));
        if(e.i===3)e.form===1?layer(e.ty+1,()=>skyspear(g,t,e)):layer(e.ty-6,()=>demon(g,t,e));
      }
      for(const e of this.effects)if(e.royal&&e.i===10)for(const o of king.host(g,t,e))layer(o.y,o.draw);
      for(const e of this.effects)if(e.royal&&e.i===4) {
        layer(e.y-1,()=>king.spirit(g,t,e));
        for(const o of king.pillars(g,t,e))layer(o.y,o.draw);
      }
      for(const e of this.effects)if(e.fist&&dragon.behind(e))layer(e.y-1,()=>dragon.draw(g,t,e));
      layers.sort((a,b)=>a.y-b.y).forEach(o=>o.draw());
      g.globalCompositeOperation='lighter';
      for(const [x,y] of lamps)glow(x,y,17+Math.sin(t*3+y)*2,'#fb76233e');
      g.globalCompositeOperation='source-over';
      this.drawEffects(t,false,lang);
      const random=rng(1692);
      for(let i=0;i<22;i++){
        const x=cx+(random()*W+t*(i%2?8:13)+Math.cos(t+i)*5)%W;
        const y=cy+(random()*H+t*(i%2?10:3)+Math.sin(t+i)*4)%H;
        if(i%2){box(x,y,2,1,'#e59146cc');box(x+1,y-1,1,1,'#e56b459c')}
        else if(Math.sin(t*2+i)>.2){glow(x,y,4,'#fdec6b88');box(x,y,1,1,'#fffdb7')}
      }
      g.restore();
      this.map(this.mini,p,players,enemies);
    }
  }
  VK.View=View;
})();
