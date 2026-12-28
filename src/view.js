(() => {
  const {actor,ground,pen,surface,rail,propSprite,props,npcs,monsters,objective,river,dist,rng,bounds,clamp}=VK;
  const tau=2*Math.PI;
  const round=Math.round;
  function ring(g,x,y,rx,ry,c,w=1,start=0,end=tau) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(x,y,rx,ry,0,start,end);g.stroke();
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
      this.sprites=new Map();this.effects=[];this.pos=new Map();
      this.camera={x:0,y:0};this.hits=[];this.last=0;
      this.rail=surface(160,40);this.rail.translate(-122,0);rail(this.rail,27);
      this.zoom=1;
    }
    resize(w,h) {
      this.w=w;this.h=h;
      const z=clamp(round(Math.min(w/600,h/365)),1,3);
      this.scale=(w<650&&h>560?1.6:z)*this.zoom;
      this.canvas.width=Math.ceil(w/this.scale);this.canvas.height=Math.ceil(h/this.scale);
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
      const duration={cast:.35,damage:.8,level:1.1,strike:.3,heal:.75,walk:.55}[e.type];
      if(duration)this.effects.push({...e,start:performance.now()/1000,duration});
    }
    label(x,y,text,color='#fff1ce',size=13) {
      const u=this.ui;
      const a=round((x-this.camera.x)*this.scale),b=round((y-this.camera.y)*this.scale);
      u.font='bold '+size+'px Arial, "DejaVu Sans", sans-serif';u.textAlign='center';
      u.lineJoin='round';u.strokeStyle='#101222';u.lineWidth=3;u.strokeText(text,a,b);
      u.fillStyle=color;u.fillText(text,a,b);
    }
    drawEffects(t) {
      const g=this.g,{box,glow,line}=pen(g);
      this.effects=this.effects.filter(e=>e.start+e.duration>t);
      for(const e of this.effects){
        const f=clamp((t-e.start)/e.duration,0,1);
        const {x,y,type}=e;
        if(type==='damage') {
          this.ui.globalAlpha=Math.min(1,(1-f)*3);
          this.label(x+Math.sin(e.start*3)*6,y-34-f*25,(e.player?'−':'')+e.amount+(e.crit?'!':''),
            e.player?'#ff7561':e.crit?'#ffda4d':'#ffeed4',e.crit?23:17);
          this.ui.globalAlpha=1;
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
          } else if(e.i===0&&e.school===1){
            g.rotate(e.angle);
            for(let k=0;k<5;k++)ring(g,0,0,32+f*23-k,30+f*20-k,k?'#ff8e39':'#ffefa3',1,-1.6,3*f-1.5);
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
        } else if(type==='strike'||type==='walk'){
          ring(g,0,0,5+(e.radius||10)*f,3+(e.radius||10)*f*.78,type==='strike'?'#ff643b':'#ffec94',2);
        } else {
          const c=type==='heal'?'#55ffc5':'#ffdb69';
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
      const g=this.g,W=g.canvas.width,H=g.canvas.height;
      const {box,glow,oval,line}=pen(g);
      const elapsed=Math.min(.1,Math.max(0,t-this.last));this.last=t;
      const track=(key,u)=>{
        let last=this.pos.get(key);
        if(!last||dist(last,u)>65)last={x:u.x,y:u.y};
        const f=1-Math.exp(-elapsed*23);
        last.x+=(u.x-last.x)*f;last.y+=(u.y-last.y)*f;this.pos.set(key,last);
        return {x:round(last.x),y:round(last.y)};
      };
      const me=track('me',p);
      const cx=me.x-Math.floor(W*.5),cy=me.y-Math.floor(H*.53);
      this.camera={x:cx,y:cy};
      const onscreen=(x,y,r=80)=>x>cx-r&&x<cx+W+r&&y>cy-15&&y<cy+H+r+55;
      this.ui.clearRect(0,0,this.w,this.h);
      g.fillStyle='#183533';g.fillRect(0,0,W,H);
      g.save();g.translate(-cx,-cy);
      g.drawImage(this.land,VK.left,VK.top);
      // Water glints, ripples and drifting koi.
      for(let i=0;i<100;i++){
        const y=((i*93+t*5)%900)-450,x=river(y)+Math.sin(i*32)*33;
        if(Math.abs(y)<33||!onscreen(x,y))continue;
        if(i%15===0){
          oval(x,y,2,5,'#ed7040');box(x-1,y-2,3,3,'#fee2aa');box(x+Math.sin(t*8)*2,y-6,2,3,'#f89544');
        }
        box(x,y,3+Math.sin(t*2+i)*3,1,'#7cfff5a0');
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
        if(type==='light'||type==='fire')lamps.push([x,y-(type==='fire'?8:27)]);
        if(type==='hall'||type==='forge')for(const s of [-1,1])lamps.push([x+s*(prop.w-13),y-(type==='hall'?29:23)]);
        layer(y,()=>{
          const variation=['pine','bloom','bush','bamboo','rock'].includes(type)?prop.seed%5:0;
          const key=type+'-'+(prop.variant||0)+'-'+variation;
          if(!this.sprites.has(key))this.sprites.set(key,propSprite(prop));
          const fade=me.y<y && me.y>y-84 && Math.abs(me.x-x)<Math.max(36,prop.w+10)
            && ['hall','forge','pine','bloom','gate','bamboo','tent'].includes(type);
          if(fade)g.globalAlpha=.45;
          g.drawImage(this.sprites.get(key),x-100,y-147);g.globalAlpha=1;
        });
      }
      layer(28,()=>g.drawImage(this.rail.canvas,122,0));
      this.hits=[];
      const dest=objective(p,enemies);
      const drawUnit=(u,type,at,name,c,selected=false)=>{
        const {x,y}=at;
        const monster=!!u.kind,hero=type==='hero',cat=type==='cat',boss=type==='boss';
        const h=boss?62:cat||type==='fox'?24:40;
        if(!onscreen(x,y))return;
        if(monster||u===dest||npcs.includes(u))this.hits.push({id:u.id,x,y,h:h+16});
        layer(y+(hero ? .5 : 0),()=>{
          oval(x,y,cat?8:13,4,'#0b0e246d');
          if(hero||selected) {
            ring(g,x,y,hero?17:15,hero?7:6,hero?'#93ffee':'#ffad53',1);
            if(hero)glow(x,y-6,26,'#7afff63d');
          }
          if(u.charge>0){
            const rad=u.burst?74:boss?44:32;
            oval(x,y,rad,rad,'#fd331947');ring(g,x,y,rad,rad,'#ff8850',1.5);
          }
          const frame=u.attack>0?(u.attack>.16?9:10):u.moving?2+Math.floor(t*14)%7:Math.floor(t*2+x*.5)&1;
          g.save();g.translate(x,y);const z=boss?1.55:1;
          g.scale((u.face||1)*z,z);
          if(u.hit>.08)g.globalAlpha=.52;
          const costume=u.school===1?'spear':u.school===2?'staff':type;
          g.drawImage(actor(costume,frame),-32,-53);g.restore();
          if(!name)return;
          const showBar=monster||type==='friend'||hero&&p.x>=270;
          if(showBar){
            const width=boss?68:30, hp=monster?monsters[u.kind].hp:VK.stats(u).hp;
            box(x-width/2-1,y-h-6,width+2,4,'#1b1627');
            box(x-width/2,y-h-5,Math.ceil(width*u.hp/hp),2,monster?'#ff6854':'#55e8c2');
          }
          const ny=y-h-(showBar?8:3);
          this.label(x,ny,name,c,this.w<600?12:14);
          if(u===dest) {
            const my=ny-13+Math.sin(t*4)*1.5;
            glow(x,my,13,'#ffb41796');
            for(let i=-1;i<=1;i++) {
              line(x-5,my-2+i,x,my+3+i,i===0?'#fff89d':'#dd781e');
              line(x+5,my-2+i,x,my+3+i,i===0?'#fff89d':'#dd781e');
            }
          }
        });
      };
      drawUnit({face:Math.cos(t*.5)>0?1:-1,moving:true},'cat',{x:round(-44+13*Math.sin(t*.5)),y:round(3+5*Math.cos(t*.6))});
      for(const n of npcs)drawUnit(n,n.id,n,n.name[lang],'#ffdc80',p.focus===n.id);
      for(const m of enemies)if(m.hp>0)drawUnit(m,m.kind,track('m'+m.id,m),monsters[m.kind].name[lang],'#ffbe9e',p.focus===m.id);
      for(const other of players)if(other.id!==p.id)drawUnit(other,'friend',track('p'+other.id,other),other.name,'#f3ceff');
      drawUnit(p,'hero',me,p.name,'#9fffea');
      layers.sort((a,b)=>a.y-b.y).forEach(o=>o.draw());
      g.globalCompositeOperation='lighter';
      for(const [x,y] of lamps)glow(x,y,26+Math.sin(t*3+y)*2,'#ff73253e');
      g.globalCompositeOperation='source-over';
      this.drawEffects(t);
      const random=rng(1692);
      for(let i=0;i<70;i++){
        const x=cx+(random()*W+t*(i%2?8:13)+Math.cos(t+i)*5)%W;
        const y=cy+(random()*H+t*(i%2?10:3)+Math.sin(t+i)*4)%H;
        if(i%2){box(x,y,2,1,'#ffb5b4de');box(x+1,y-1,1,1,'#ffdfc4ba')}
        else if(Math.sin(t*2+i)>.2){glow(x,y,4,'#fdec6b88');box(x,y,1,1,'#fffdb7')}
      }
      g.restore();
      this.map(this.mini,p,players,enemies);
    }
  }
  VK.View=View;
})();
