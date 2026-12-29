(() => {
  const {art,pen,surface,rail,propSprite,monsters,river,dist,rng,clamp,aura,king,dragon,sword,flame}=VK;
  const tau=2*Math.PI;
  const round=Math.round;
  function ring(g,x,y,rx,ry,c,w=1,start=0,end=tau) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(x,y,rx,ry,0,start,end);g.stroke();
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
  // Glow and picture of what lies on the ground.
  const tierGlow=['#dee7dc','#9ef6a4','#71ceff','#db9cff','#ffc45b'];
  const goods={potions:['potion','#ff7561'],elixirs:['elixir','#6fb4ff'],coins:['coin','#ffda4d']};
  const weaponIcon=school=>VK.sects[school]?'w:'+VK.sects[school].key:['s0','spear','staff','spear','palm','item0'][school];
  // How far a skill on a key goes: a passive of a later sect may widen the active ones.
  function reachOf(p,i) {
    if(!i)return VK.schools[p.school].range;
    const skill=VK.skillOf(p,i),sect=VK.sects[p.school];
    const span=skill.power&&sect?sect.skills.reduce((n,s,k)=>n+(s.gives?.(p.arts?.[sect.key]?.[k]||0).span||0),0):0;
    return skill.reach*(1+span);
  }
  // The map at half size, whatever its bounds.
  function minimapBase(land,place) {
    const {left,right,top,bottom}=place.bounds;
    const m=surface(Math.round((right-left)/2),Math.round((bottom-top)/2));
    m.imageSmoothingEnabled=true;
    m.drawImage(land,(place.left-left)/2,(place.top-top)/2,land.width/2,land.height/2);
    for(const p of place.props) {
      const x=(p.x-left)/2,y=(p.y-top)/2;
      m.fillStyle=({hall:'#db9c5a',stall:'#f5ba58',forge:'#c17647',tent:'#bb4745',bloom:'#c0556a',pine:'#174837',bamboo:'#346646'})[p.type];
      if(!['hall','stall','forge','tent','bloom','pine','bamboo'].includes(p.type))continue;
      m.beginPath();m.ellipse(x,y,p.w*.4+4,p.h*.3+4,0,0,tau);m.fill();
    }
    return m.canvas;
  }
  class View {
    constructor(canvas,labels,mini,map=VK.maps.ferry) {
      this.place=map;
      this.canvas=canvas;this.g=canvas.getContext('2d',{alpha:false});
      this.ui=labels.getContext('2d');this.mini=mini.getContext('2d');
      this.land=map.ground();this.atlas=minimapBase(this.land,map);
      this.effects=[];this.pos=new Map();this.headings=new Map();this.auras=new Map();this.blessed=new Map();
      this.camera={x:0,y:0};this.hits=[];this.last=0;
      if(map.river){this.rail=surface(160,40);this.rail.translate(-122,0);rail(this.rail,27)}
      this.zoom=1;
      this.loot=[];this.icons=new Map();
      this.debug={reach:false,bodies:false,targets:false,numbers:false};
    }
    // Loot lies flat, under the characters.
    drawLoot(t,p,onscreen) {
      const g=this.g,{oval,glow}=pen(g);
      for(const o of this.loot) {
        if(!onscreen(o.x,o.y))continue;
        const [id,c]=o.give?goods[o.give]:[o.slot?'item'+o.slot:weaponIcon(p.school),tierGlow[o.tier-1]];
        if(!this.icons.has(id))this.icons.set(id,VK.icon(id));
        glow(o.x,o.y-3,13+Math.sin(t*3+o.x),c+'90');
        oval(o.x,o.y+2,6,2,'#17101a84');
        g.drawImage(this.icons.get(id),o.x-7,o.y-11,14,14);
      }
    }
    // What a tester may switch on: reach of the four keys and the basic attack, bodies, and who is after whom.
    drawDebug(p,me,enemies,lang) {
      const g=this.g,{reach,bodies,targets}=this.debug;
      if(reach) {
        const ids=new Set([...VK.bindsOf(p),0]);ids.delete(null);
        [...ids].forEach((i,n)=>{
          const skill=VK.skillOf(p,i),r=skill&&reachOf(p,i);
          if(!(r>0))return;
          const c=['#fff1ce','#9ffaff','#ff9cf3','#ffaf34','#a8e85a'][n%5],a=-Math.PI/2+n*.45;
          ring(g,me.x,me.y,r,r,c);
          this.label(me.x+Math.cos(a)*r,me.y+Math.sin(a)*r-2,(i?skill.name:VK.schools[p.school].attack)[lang],c,11);
        });
      }
      if(bodies||targets)for(const m of enemies) {
        const at=m.hp>0&&this.pos.get('m'+m.id);
        if(!at)continue;
        if(bodies){const r=monsters[m.kind].body||3;ring(g,at.x,at.y,r,r,'#7dffb0')}
        if(targets&&m.aggro===p.id) {
          g.strokeStyle='#ff785fb0';g.lineWidth=1;g.beginPath();g.moveTo(at.x,at.y);g.lineTo(me.x,me.y);g.stroke();
        }
      }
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
      // A death ends what the hero's sect skills were showing.
      if(e.type==='death')this.effects=this.effects.filter(o=>!(o.sect&&o.id===e.to));
      // Every event of a later sect goes to that sect's own file, as an effect of its own.
      if(e.sect) {
        const duration=VK.sectArt[e.sect].duration(e);
        if(e.type==='cast')this.headings.set(e.id,art.heading(e.angle));
        if(duration>0)this.effects.push({...e,start:performance.now()/1000,duration});
        return;
      }
      // Who a slash of the giant spirit struck: its picture is already on the way.
      if(e.type==='slash') {
        const o=this.effects.findLast(o=>o.type==='cast'&&o.id===e.id&&o.i===e.i);
        if(o)(o.marks??=[]).push({n:e.n,at:performance.now()/1000,foes:e.marks});
        return;
      }
      const duration={cast:.35,launch:.7,damage:.8,level:1.1,strike:.3,heal:.75,walk:.55,lotus:4,burst:.6,dodge:.8,repel:.35}[e.type];
      const flames=e.type==='cast'&&e.school===3;
      // `spear` marks a lunge. Its pose always lasts .32 s, the flames may last longer.
      const royal=e.type==='cast'&&e.school===1&&e.i>=4,skill=royal&&VK.heaven[e.i-4];
      // Kháng Long Hữu Hối coils first; the palm strikes when the dragon is let go.
      const fist=e.school===4&&(e.type==='cast'||e.type==='launch'),wind=e.type==='cast'&&fist&&VK.palms[e.i-VK.den]?.wind;
      const blade=e.type==='cast'&&e.school===5&&(e.i?VK.swords[e.i-VK.sworn]:VK.skills[0]);
      const spear=flames||fist&&!wind||!!blade?.power&&!blade.sweep||e.type==='cast'&&e.i===0&&e.school===1||royal&&!!skill.power;
      if(e.type==='cast'||fist)this.headings.set(e.id,art.heading(e.angle));
      if(flames&&e.i===2)this.blessed.set(e.id,performance.now()/1000+5.5);
      if(duration)this.effects.push({...e,spear,start:performance.now()/1000,royal,fist,sage:!!blade,flurry:skill?.every,pose:skill?.hits*skill?.every||.32,
        duration:blade?e.i?sword.lasts[e.i-VK.sworn]:sword.basic:royal?king.lasts[e.i-4]:wind?wind+.15:fist&&e.i?dragon.lasts[e.i-VK.den]:flames?[.32,.9,2,e.form===1?1.6:2.3][e.i]:spear?.32:duration});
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
        if(e.sect) {
          const paint=VK.sectArt[e.sect][below?'ground':'draw'];
          if(paint){g.save();paint(g,t,e);g.restore()}
          continue;
        }
        if(e.sage){sword[below?'ground':'draw'](g,t,e);continue}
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
            e.player?'#ff7561':{venom:'#a8e85a',mark:'#d2a4ff',echo:'#ffc27a'}[e.kind]||(e.crit?'#ffda4d':'#ffeed4'),e.crit?23:17);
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
            g.translate(0,-4);g.rotate(e.angle);g.globalAlpha=1;(e.school===3?flame:king).thrust(g,f,t,e);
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
          flame.explode(g,t,e,f);
        } else if(type==='repel') {
          dragon.repel(g,t,e,f);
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
    map(g,p,enemies,full=false) {
      const w=g.canvas.width,h=g.canvas.height;
      const {left,right,top,bottom}=this.place.bounds;
      const scale=full?w/(right-left):w/500;
      const ox=full?-left*scale:w/2-p.x*scale,oy=full?-top*scale:h/2-p.y*scale;
      g.fillStyle='#0d2124';g.fillRect(0,0,w,h);
      g.drawImage(this.atlas,ox+left*scale,oy+top*scale,(right-left)*scale,(bottom-top)*scale);
      g.fillStyle='#04112535';g.fillRect(0,0,w,h);
      function mark(a,c,r) {
        const x=ox+a.x*scale,y=oy+a.y*scale;
        g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=c;g.fill();g.strokeStyle='#121622';g.lineWidth=1.6;g.stroke();
      }
      for(const m of enemies)if(m.hp>0)mark(m,'#fa6555',monsters[m.kind].large?8:3);
      for(const n of this.place.npcs??[])mark(n,'#f8e099',4);
      const dest=VK.objective(p,enemies,this.place);
      if(dest)ring(g,ox+dest.x*scale,oy+dest.y*scale,8,8,'#ffca32',2);
      mark(p,'#66fff3',6);
      if(p.route.length)mark(p.route[p.route.length-1],'#fffae4',4);
    }
    draw(t,p,enemies,lang) {
      const g=this.g,W=g.canvas.width/2,H=g.canvas.height/2;
      const {box,glow,oval,line}=pen(g);
      const place=this.place,npcs=place.npcs??[];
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
      g.drawImage(this.land,place.left,place.top);
      // Water glints, ripples and drifting koi.
      if(place.river)for(let i=0;i<66;i++){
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
      for(const prop of place.props) {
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
      if(place.river)layer(28,()=>g.drawImage(this.rail.canvas,122,0));
      this.hits=[];
      const dest=VK.objective(p,enemies,place);
      // The later sects. Each may mark foes, dress heroes in its buffs and leave things standing.
      const looks=Object.values(VK.sectArt);
      const dress=(hook,...args)=>{for(const look of looks)if(look[hook]){g.save();look[hook](g,t,...args);g.restore()}};
      const drawUnit=(u,type,at,name,c,selected=false)=>{
        const {x,y}=at;
        const monster=!!u.kind,hero=type==='hero',boss=monster&&!!monsters[u.kind].large;
        const costume=VK.sects[u.school]?.key||(u.school===5?'sage':u.school===4?'palm':u.school===3?'flame':u.school===1?'spear':u.school===2?'staff':type);
        // A training dummy is the prop of that name, the same one at every frame.
        const doll=u.kind==='dummy'&&{type:'dummy',x,y,seed:u.id*997%65536};
        const h=doll?art.size(doll)[0]:art.pose[costume][0];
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
          const cast=(costume==='spear'||costume==='flame'||costume==='palm'||costume==='sage')&&
            this.effects.findLast(e=>e.spear&&e.id===u.id&&t<e.start+e.pose);
          // The flame spear warrior burns like a god for 6 s after casting Burning lotus.
          // The aura flares up in .2 s and dies down over the last half second.
          const was=this.auras.get(u.id)||0;
          const divine=costume!=='flame'||!(u.hp>0)?0:t<(this.blessed.get(u.id)||0)?Math.min(1,was+elapsed*5):Math.max(0,was-elapsed*2);
          if(!monster)this.auras.set(u.id,divine);
          const seed=divine?[...String(u.id)].reduce((n,c)=>(n*31+c.charCodeAt())%97,0):0;
          if(divine)aura.back(g,t,x,y,seed,divine);
          if(!monster)king.back(g,t,x,y,u);
          if(!monster)sword.shield(g,t,x,y,u,false);
          if(!monster)dress('buffs',x,y,u,false);
          const coil=costume==='palm'&&u.hp>0&&this.effects.findLast(e=>e.fist&&e.i===VK.den+1&&e.id===u.id);
          if(coil)dragon.coil(g,t,x,y,coil,false);
          const echo=!cast&&costume==='sage'&&sword.mirrored(t,u,this.effects.findLast(e=>e.sage&&e.id===u.id&&e.i===VK.sworn+5));
          // A later sect poses its own hero, and may fade one who is hidden.
          const look=VK.sectArt[costume],stance=look?.pose(t,u,this.effects.filter(e=>e.sect===costume&&e.id===u.id));
          g.globalAlpha=monster?1:looks.reduce((a,o)=>a*(o.alpha?.(u)??1),1);
          if(doll){if(u.hit>.08)g.globalAlpha=.64;art.object(g,doll,t)}
          else art.figure(g,costume,u,t,x,y,echo||stance||cast&&{angle:cast.angle,f:cast.flurry?.22+.54*((t-cast.start)/cast.flurry%1):clamp((t-cast.start)/.32,0,1)},stance?.way??this.headings.get(u.id),divine);
          g.globalAlpha=1;
          if(divine)aura.front(g,t,x,y,seed,divine);
          if(coil)dragon.coil(g,t,x,y,coil,true);
          if(!monster)king.buffs(g,t,x,y,u);
          if(!monster)sword.shield(g,t,x,y,u,true);
          if(!monster)dress('buffs',x,y,u,true);
          else dress('foe',x,y,u,h,boss);
          if(u.burn>0)flame.burning(g,t,x,y,h,boss);
          if(u.stun>0)dragon.stunned(g,t,x,y,h,boss);
          // Only a hero who knows Võ Đang Cửu Dương stuns this way.
          if(u.stun>0&&p.school===5&&p.swords?.[3]>0)sword.stunned(g,t,x,y,h,u.stun);
          if(!name)return;
          const showBar=monster||hero&&!place.peaceful(p.x,p.y);
          // Keep a close target's name clear of the player and their weapon.
          const ny=y-h-(showBar?8:3);
          const crowded=!hero && Math.abs(x-me.x)<38 && ny>me.y-62 && ny<me.y+6;
          const labelX=crowded?me.x+(x<me.x?-1:1)*(boss?48:39):x;
          if(showBar){
            const width=boss?68:30, hp=monster?VK.topOf(u):VK.stats(u).hp;
            box(labelX-width/2-1,y-h-6,width+2,4,'#1b1627');
            box(labelX-width/2,y-h-5,Math.ceil(width*u.hp/hp),2,monster?'#ff6854':'#55e8c2');
          }
          this.label(labelX,ny,name,c,this.w<600?12:14);
          if(this.debug.numbers&&(monster||hero))this.label(x,y+13,Math.ceil(u.hp)+' / '+(monster?VK.topOf(u):VK.stats(u).hp),'#fff',11);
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
      drawUnit(p,'hero',me,p.name,'#ffdf6d');
      // Foes that left the game leave no smoothed position behind.
      if(this.pos.size>enemies.length+1) {
        const live=new Set(enemies.map(m=>'m'+m.id));
        for(const key of this.pos.keys())if(key!=='me'&&!live.has(key))this.pos.delete(key);
      }
      // Sect effects vanish with a new discipline; those that stay around the hero go along.
      this.effects=this.effects.filter(e=>!(e.sect&&e.id===p.id&&e.school!==p.school));
      for(const e of this.effects)if(e.sect&&e.follow&&e.id===p.id){e.x=me.x;e.y=me.y}
      // The giant spirit goes where its hero goes, and vanishes with them. Its lightning follows the foes.
      this.effects=this.effects.filter(e=>!(e.sage&&e.i===VK.sworn+5&&e.id===p.id)||p.hp>0&&p.school===5);
      for(const e of this.effects)if(e.sage&&e.i===VK.sworn+5) {
        if(e.id===p.id){e.x=me.x;e.y=me.y}
        for(const {foes} of e.marks||[])for(const f of foes) {
          const at=enemies.some(m=>m.id===f.id&&m.hp>0)&&this.pos.get('m'+f.id);
          if(at){f.x=at.x;f.y=at.y}
        }
      }
      this.drawEffects(t,true);
      if(this.loot.length)this.drawLoot(t,p,onscreen);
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
      for(const e of this.effects)if(e.sage)for(const o of sword.pieces(g,t,e))layer(o.y,o.draw);
      for(const e of this.effects)if(e.sect)for(const o of VK.sectArt[e.sect].pieces?.(g,t,e)||[])layer(o.y,o.draw);
      for(const look of looks)for(const o of look.things?.(g,t,p)||[])layer(o.y,o.draw);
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
      const {reach,bodies,targets}=this.debug;
      if(reach||bodies||targets)this.drawDebug(p,me,enemies,lang);
      g.restore();
      this.map(this.mini,p,enemies);
    }
  }
  VK.View=View;
})();
