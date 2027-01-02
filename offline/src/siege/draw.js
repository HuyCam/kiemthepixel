// Pictures of the siege, dev mode only: the tinted bandit, the Hall under attack, the entries, a
// fallen hero and the roads on the maps. All of it is made from sheets the game already has, until
// the real art arrives. View calls these hooks when it has a `siege`; it works without this file.
(() => {
  const {art,surface,pen,monsters,clamp}=VK;
  const tau=2*Math.PI,round=Math.round;
  const teal='#3fc9b4',deep='#12403f',gold='#f0c35a',ink='#1b1627',red='#e2412f',dark='#33100f';
  const second=()=>performance.now()/1000;

  // The raiders are the brigand redrawn in the heroes' large hard pixels (.75 units each). The
  // bandit is red, the runner slim, leaning and ochre, the gate breaker broad, iron brown and under
  // a great hammer. Never teal: teal is ours.
  const reds=['#2b0c10','#561519','#8f221f','#c9382a','#ee6442'];
  const blacks=['#1c0f14','#33191d','#4f2a2a'];
  const looks={
    bandit:{cloth:reds,dark:blacks,scarf:[[246,205,98],[190,130,48]]},
    runner:{cloth:['#4a3208','#80580c','#bd8a12','#ecba22','#ffe16a'],dark:['#24180a','#46300f','#6b4a14'],
      scarf:[[255,246,205],[214,186,122]],wide:.78,lean:6},
    breaker:{cloth:['#1d1612','#33271f','#4b3a2e','#66503f','#8a7058'],dark:['#130f0e','#221b18','#332824'],
      scarf:[[150,156,170],[92,96,110]],wide:1.16,hammer:'shoulder'},
    'breaker-hit':{cloth:['#1d1612','#33271f','#4b3a2e','#66503f','#8a7058'],dark:['#130f0e','#221b18','#332824'],
      scarf:[[150,156,170],[92,96,110]],wide:1.16,hammer:'down'},
    // Without their own sheets: steel blue behind a round shield.
    'shield-guard':{cloth:['#141c28','#223044','#34496a','#4f6c94','#7f9cc0'],dark:blacks,scarf:[[246,205,98],[190,130,48]]},
    'archer-raider':{cloth:['#132016','#22341f','#365030','#4f7040','#80a060'],dark:blacks,scarf:[[222,190,130],[160,120,70]],wide:.86},
    drummer:{cloth:['#2a1030','#461a50','#66287a','#8c3ca0','#c070cc'],dark:blacks,scarf:[[255,246,205],[214,186,122]]}
  };
  function hex(c){return [1,3,5].map(i=>parseInt(c.slice(i,i+2),16))}
  // An iron-bound hammer in the raw pixels of a sprite: on the shoulder, or just brought down.
  function hammer(g,pose,ox,oy,w,h) {
    const {box,line}=pen(g);
    const [a,b,c,d]=pose==='down'?[ox+w*.45,oy+h*.55,ox+w+6,oy+h*.72]:[ox+w*.66,oy+h*.62,ox+w*.16,oy+h*.12];
    line(a-1,b-1,c-1,d-1,'#160d0c',4);line(a,b,c,d,'#a9793f',2);
    const x=round(c)-8,y=round(d)-(pose==='down'?11:8),bw=pose==='down'?13:19,bh=pose==='down'?20:14;
    box(x,y,bw,bh,'#120f12');box(x+1,y+1,bw-2,bh-2,'#6d7280');box(x+1,y+1,bw-2,3,'#b9bfcc');box(x+1,y+bh-4,bw-2,3,'#454955');
    if(pose==='down'){box(x+1,y+6,bw-2,2,'#2c2e36');box(x+1,y+13,bw-2,2,'#2c2e36')}
    else{box(x+5,y+1,2,bh-2,'#2c2e36');box(x+12,y+1,2,bh-2,'#2c2e36')}
  }
  const tinted=({cloth,dark,scarf,wide=1,lean=0,hammer:held})=>(tile,{img,rect:[x,y,x2,y2],anchor,height})=>{
    const h=round(height/.75),k=h/(y2-y),w=round((x2-x)*k*wide);
    const s=surface(w+2,h+2);
    s.imageSmoothingEnabled=true;s.imageSmoothingQuality='high';
    s.drawImage(img,x,y,x2-x,y2-y,1,1,w,h);
    const d=s.getImageData(0,0,w+2,h+2).data;
    // Room around the figure for a lean and a hammer.
    const side=held?14:lean,top=held?12:0;
    const out=surface(w+2+2*side,h+2+top),image=out.createImageData(w+2,h+2),o=image.data;
    const solid=(i,j)=>i>=0&&j>=0&&i<w+2&&j<h+2&&d[(j*(w+2)+i)*4+3]>110;
    for(let j=0;j<h+2;j++)for(let i=0;i<w+2;i++) {
      const n=(j*(w+2)+i)*4;
      let c=null;
      if(solid(i,j)) {
        const [r,g,b]=[d[n],d[n+1],d[n+2]],light=(r*3+g*4+b)/8;
        // The red scarf takes the trim colour; skin and blade keep theirs; all other cloth is dyed.
        if(r>105&&r>g*1.75)c=scarf[light>85?0:1];
        else if(r>125&&r-b>28&&g>75||light>125)c=[r,g,b].map(v=>Math.min(255,round(v*1.12/12)*12));
        // His purple wrap is the bright part, the black cloth below it stays nearly black.
        else c=hex(b>g+3||light>70?cloth[Math.min(4,1+Math.floor(light/21))]:dark[Math.min(2,Math.floor(light/30))]);
      } else if(solid(i-1,j)||solid(i+1,j)||solid(i,j-1)||solid(i,j+1))c=[26,9,12];
      if(c){o[n]=c[0];o[n+1]=c[1];o[n+2]=c[2];o[n+3]=255}
    }
    if(lean) {
      // The higher the row, the further forward: hard pixels, shifted whole.
      const flat=surface(w+2,h+2);flat.putImageData(image,0,0);
      for(let j=0;j<h+2;j++)out.drawImage(flat.canvas,0,j,w+2,1,side+round(lean*(1-j/(h+1))-lean/3),top+j,w+2,1);
    } else out.putImageData(image,side,top);
    if(held)hammer(out,held,side+1,top+1,w,h);
    return {image:out.canvas,x:round((anchor-x)*k*wide)+1+side,y:h+1+top,scale:.75};
  };
  for(const [key,look] of Object.entries(looks))art.skin(key,'rogue',tinted(look));
  art.pose['shield-guard']=[31];art.pose['archer-raider']=[31];art.pose.drummer=[31];
  // What tells the stand-ins apart, drawn over the figure; `face` is the way it looks.
  const held={
    'shield-guard'(box,x,y,face) {
      const a=round(x+face*8)-5;
      box(a+2,y-21,6,14,ink);box(a,y-19,10,10,ink);box(a+2,y-19,6,10,red);box(a+1,y-18,8,8,red);box(a+4,y-15,2,2,gold);
    },
    'archer-raider'(box,x,y,face) {
      for(let i=-9;i<=9;i++)box(x+face*(11-round(i*i/16))-1,y-15+i,3,1,ink);
      for(let i=-8;i<=8;i++)box(x+face*(11-round(i*i/16)),y-15+i,1,1,'#c99455');
    },
    drummer(box,x,y,face) {
      const a=round(x+face*7)-6;
      box(a,y-15,12,11,ink);box(a+1,y-14,10,2,'#f1e2bc');box(a+1,y-12,10,7,red);box(a+1,y-9,10,1,gold);
    }
  };
  // The same picture under one colour: `strength` 1 is a flat silhouette.
  const wash=(c,strength)=>tile=>{
    const {width,height}=tile.image,s=surface(width,height);
    s.drawImage(tile.image,0,0);s.globalCompositeOperation='source-atop';
    s.globalAlpha=strength;s.fillStyle=c;s.fillRect(0,0,width,height);
    return {...tile,image:s.canvas};
  };
  art.skin('hall-hit','hall',wash('#ffb08a',1));
  art.skin('hall-ash','hall',wash('#17131a',.62));
  art.skin('gate-shut','gate',wash('#1d2230',.5));

  // The house prop that stands for the siege's Hall, and a gate prop the map may have at an entry.
  const found=new WeakMap();
  function near(view,type,at,reach) {
    let best=null;
    for(const p of view.place.props)if(p.type===type&&VK.dist(p,at)<(best?VK.dist(best,at):reach))best=p;
    return best;
  }
  function placesOf(view) {
    const {siege}=view;
    if(!found.has(siege))found.set(siege,{hall:near(view,'hall',siege.hall,170),gates:siege.roads.map(r=>near(view,'gate',r.entry,170))});
    return found.get(siege);
  }

  // A cloth hanging from (x, y), its lower end stirred by the wind in whole pixels.
  function cloth(g,t,x,y,w,h,main,shade,trim) {
    const {box}=pen(g);
    for(let j=0;j<h;j+=2) {
      const sway=round(Math.sin(t*2.4-j*.16+x)*j/h*1.6);
      const cut=j>h-6?(j-h+6):0;
      box(x-w/2+sway-1,y+j,w+2,2,ink);
      box(x-w/2+sway,y+j,w,2,main);box(x+w/2+sway-2,y+j,2,2,shade);
      box(x-w/2+sway,y+j,1,2,trim);
      if(cut)box(x-cut/2+sway,y+j,cut,2,ink);
    }
    box(x-w/2-2,y-2,w+4,3,ink);box(x-w/2-1,y-2,w+2,1,trim);
  }
  // A pennant on a pole, flying to the left as the raiders march.
  function flag(g,t,x,y,h,main,shade) {
    const {box}=pen(g);
    box(x-1,y-h,3,h,ink);box(x,y-h,1,h,'#a9793f');box(x-1,y-h-2,3,3,gold);
    for(let i=0;i<20;i+=2) {
      const wave=round(Math.sin(t*5+i*.45+x)*i*.09),tall=13-Math.floor(i/3);
      box(x-3-i,y-h+1+wave,2,tall+2,ink);box(x-3-i,y-h+2+wave,2,tall,i%8<4?main:shade);
    }
  }

  // The Hall: teal cloth on both sides of its door, a flag on the roof, fire as it weakens.
  function prop(view,g,t,p) {
    if(p!==placesOf(view).hall)return;
    const {hall}=view.siege,[h,w]=art.size(p),k=h/91,{x,y}=p,left=hall.hp/hall.max;
    const shown=g.globalAlpha;
    if(!(hall.hp>0))art.paint(g,'hall-ash',x,y+1,h,w);
    else {
      for(const s of [-1,1])cloth(g,t+s,x+s*38*k,y-45*k,8*k,25*k,teal,'#279284',gold);
      const {box}=pen(g);
      for(const s of [-1,1]){const a=round(x+s*38*k),b=round(y-36*k);box(a-2,b,4,1,gold);box(a-3,b+1,2,3,gold);box(a-2,b+4,4,1,gold)}
      flag(g,t,x,y-88*k,14+8*k,teal,'#279284');
      // Under steady blows it blinks softly instead of staying lit.
      if(hall.hit>0&&t*5%1<.6){g.globalAlpha=shown*.3;art.paint(g,'hall-hit',x,y+1,h,w);g.globalAlpha=shown}
    }
    if(left<=.5) {
      const spots=[[-30,-50],[24,-44],[-6,-72],[44,-28],[-46,-24]].slice(0,left>.25?2:5);
      for(const [i,[a,b]] of spots.entries())art.fire(g,x+a*k,y+b*k,(t*.8+i*.37)%1,i%2>0,left>.25);
    }
  }

  // Entries: a gate at the far end with stakes across the road. Open: red flags and lit lanterns.
  // Closed: shut doors behind crossed beams, and no light.
  function doors(g,x,y,h,w) {
    const {box,line}=pen(g),a=round(x-w*.2),b=round(x+w*.2),top=round(y-h*.56),low=round(y-h*.045);
    box(a,top,b-a,low-top,'#160f12');
    for(let i=a+1;i<b-1;i+=6) {
      box(i,top+1,5,low-top-2,'#3c2a22');box(i,top+1,1,low-top-2,'#54392b');
    }
    for(const f of [.2,.75])box(a+1,top+(low-top)*f,b-a-2,3,'#1f1716');
    box(round(x)-1,top,2,low-top,'#160f12');
    for(const s of [-1,1]) {
      line(x-s*(b-a)*.44,top+5,x+s*(b-a)*.44,low-7,'#160f12',6);
      line(x-s*(b-a)*.44+1,top+6,x+s*(b-a)*.44+1,low-6,'#80593a',4);
      line(x-s*(b-a)*.44+1,top+6,x+s*(b-a)*.44+1,low-6,'#a87c50',1);
    }
  }
  function stakes(g,x,y,open) {
    const {box}=pen(g);
    box(x-5,y-1,12,3,'#17101a70');
    box(x-4,y-20,8,21,ink);box(x-3,y-19,6,19,open?'#6d4a33':'#494039');box(x-3,y-19,2,19,open?'#8f6442':'#5f544a');
    box(x-2,y-23,4,3,ink);box(x-1,y-22,2,3,open?'#a87c50':'#6f6459');box(x-3,y-9,6,2,open?red:'#2b2726');
  }
  function arrow(g,b) {
    const {line,box}=pen(g),long=Math.hypot(b.tx-b.fx,b.ty-b.fy)||1,x=round(b.x),y=round(b.y)-15;
    const u=(b.tx-b.fx)/long,v=(b.ty-b.fy)/long;
    line(x-u*10,y-v*10,x,y,ink,3);line(x-u*9,y-v*9,x,y,'#c99455',1);
    box(x-1,y-1,3,3,'#e8edf2');box(x-u*10-1,y-v*10-1,2,2,red);
  }
  // Over every raider, after the figure: two gold points while a war drum drives him, and around a
  // drummer the ring of each beat, out to where it is heard.
  function marks(g,u,x,y) {
    if(u.drum>0) {
      const {box}=brushOf(g),a=round(x)+9,b=round(y)-24;
      for(const d of [0,5]){box(a-1,b+d-1,5,3,ink);box(a+1,b+d-3,1,3,ink);box(a,b+d,3,1,gold);box(a+1,b+d-2,1,2,gold)}
    }
    const drum=u.kind==='drummer'&&monsters.drummer?.drum;
    if(!drum||u.beat===undefined)return;
    // Seconds since the beat.
    const age=drum.every-u.beat;
    if(age<0||age>=.45)return;
    const f=age/.45,r=drum.radius*(.2+.8*f);
    g.globalAlpha=1-f;
    arc(g,x,y,r,r*.6,gold,2,0,1);
    g.globalAlpha=1;
  }
  function things(view,g,t,onscreen) {
    const out=[],{gates}=placesOf(view);
    VK.heavenly?.layers?.(view,g,out);
    for(const b of view.siege.bolts??[])if(onscreen(b.x,b.y,30))out.push({y:b.y,draw:()=>arrow(g,b)});
    for(const [i,road] of view.siege.roads.entries()) {
      const own=gates[i],{entry}=road,x=own?own.x:entry.x+52,y=own?own.y:entry.y+14;
      if(!onscreen(x,y,240))continue;
      const [h,w]=own?art.size(own):[144,176],{open}=road;
      out.push({y:y+.1,draw(){
        if(!open)art.paint(g,'gate-shut',x,y+1,h,w);
        else if(!own)art.paint(g,'gate',x,y+1,h,w);
        if(!open){doors(g,x,y+1,h,w);return}
        cloth(g,t,x,y-h*.52,w*.17,h*.2,red,'#a02a22',gold);
        for(const s of [-1,1])flag(g,t+s,x+s*w*.44,y+4,h*.78,red,'#a02a22');
        g.save();g.globalCompositeOperation='lighter';
        for(const s of [-1,1])pen(g).glow(x+s*w*.37,y-h*.42,h*.2,'#ff5a2a50');
        g.restore();
      }});
      // The map may bring its own fence along with its own gate.
      if(!own)for(let d=-156;d<=156;d+=13) {
        const v=entry.y+d;
        if(Math.abs(v-y+20)>34)out.push({y:v,draw:()=>stakes(g,x+(d/13&1)*3,v,open)});
      }
    }
    return out;
  }

  // A brush kept for the canvas, so that the crowd makes none.
  let brush;
  const brushOf=g=>brush?.g===g?brush:brush=pen(g);
  // One of the crowd. Steps are out of time with its neighbours'; at the Hall or a gate it lunges
  // with each blow. One call to the canvas and no garbage, as there may be hundreds.
  function raider(view,g,key,u,t,x,y) {
    const {hall}=view.siege;
    let face=u.face||1,bounce=0,lunge=u.charge>0?2:0;
    if(u.sieging) {
      if(Math.abs(hall.x-u.x)>12)face=hall.x>u.x?1:-1;
      if(u.cd>1.2)x+=3*face;
    }
    if(u.moving)bounce=round(Math.sin((u.sieging?t:t+u.id*.61)*19)*1.5);
    if(key==='breaker') {
      // The hammer is down for a moment after each blow.
      if(u.sieging?u.cd>1.05:!(u.charge>0)&&u.cd>.7&&u.cd<=1.05)key='breaker-hit';
    } else if(key==='runner'&&u.moving) {
      // Dust kicked up behind, three puffs that drift and shrink.
      const {box}=brushOf(g);
      for(let i=0;i<3;i++) {
        const q=(t*3+u.id*.37+i/3)%1,n=q<.4?4:q<.7?3:2;
        box(x-face*(10+q*18),y-2-q*5-(i&1),n,n-1,q<.5?'#e6cf9ccc':'#cbb07e80');
      }
    }
    if(u.hit>.08)g.globalAlpha=.64;
    art.quick(g,key,x+lunge*face,y+bounce,face<0);
    g.globalAlpha=1;
    held[key]?.(brushOf(g).box,x+lunge*face,y+bounce,face);
    marks(g,u,x,y);
  }

  // A hero who fell lies faded; the ring empties over the seconds left.
  function fallen(view,g,t,x,y,p,figure) {
    const {oval}=pen(g),face=p.face||1,before=falls.get(p);
    // The hero's own object is left alone; a longer wait than last seen is a new fall.
    const wait=before&&p.down<=before.left?before.wait:p.down;
    falls.set(p,{wait,left:p.down});
    oval(x,y,21,6,'#17101a84');
    arc(g,x,y,26,10,'#12403fb0',3,0,1);arc(g,x,y,26,10,teal,2,0,p.down/wait);
    g.save();g.globalAlpha=.62;g.translate(x+face*20,y+5);g.rotate(-face*Math.PI/2);figure();g.restore();
    view.label(x,y-24,String(Math.ceil(p.down)),'#8ff0dd',26);
  }
  const falls=new WeakMap();
  function arc(g,x,y,rx,ry,c,w,from,to) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();
    g.ellipse(x,y,rx,ry,0,from*tau-Math.PI/2,to*tau-Math.PI/2);g.stroke();
  }
  // Just risen: a soft teal ring, thinner as the guard runs out.
  function guarded(g,t,x,y,p) {
    const {glow}=pen(g),f=clamp(p.guard/.5,0,1);
    g.save();g.globalAlpha=f;
    glow(x,y-10,30,'#3fc9b455');
    arc(g,x,y,20+Math.sin(t*6),8,'#12403f',3,0,1);arc(g,x,y,20+Math.sin(t*6),8,'#8ff0dd',1.5,0,1);
    g.restore();
  }

  // Blows on the Hall: chips where each lands, and one number a road for those close in time.
  function event(view,e) {
    if(e.type!=='hall'&&e.type!=='risen')return false;
    const start=second();
    if(e.type==='risen'){view.effects.push({siege:true,look:'risen',x:e.x,y:e.y,start,duration:.9});return true}
    let chips=0,sum=null;
    for(const o of view.effects)if(o.siege) {
      if(o.look==='chips'&&start-o.start<.3)chips++;
      if(o.look==='sum'&&o.road===e.road&&start-o.start<.5)sum=o;
    }
    if(chips<12)view.effects.push({siege:true,look:'chips',x:e.x,y:e.y,seed:round(e.x*7+e.y*13+start*60),start,duration:.35});
    if(sum)sum.amount+=e.amount;
    else view.effects.push({siege:true,look:'sum',road:e.road,x:e.x,y:e.y,amount:e.amount,start,duration:1});
    return true;
  }
  function ground(view,g,t,e) {
    if(e.look!=='risen')return;
    const f=clamp((t-e.start)/e.duration,0,1);
    g.save();g.globalAlpha=1-f;arc(g,e.x,e.y,10+34*f,4+14*f,teal,3,0,1);arc(g,e.x,e.y,6+24*f,3+9*f,'#d9fff5',1.5,0,1);g.restore();
  }
  function draw(view,g,t,e) {
    const f=clamp((t-e.start)/e.duration,0,1),{box,glow}=pen(g);
    if(e.look==='sum') {
      view.ui.globalAlpha=Math.min(1,(1-f)*3);
      view.label(e.x,e.y-26-f*18,'−'+Math.round(e.amount),'#ff9a6a',14);
      view.ui.globalAlpha=1;
    } else if(e.look==='chips') {
      for(let i=0;i<5;i++) {
        const a=(e.seed*(i+3)*37%100)/100*tau,d=4+f*(9+i*2);
        box(e.x+Math.cos(a)*d,e.y-12+Math.sin(a)*d*.6-f*(1-f)*26,2,2,['#ffd98a','#a87c50','#d8d2c0'][i%3]);
      }
      if(f<.35){box(e.x-4,e.y-12,9,1,'#fff1ce');box(e.x,e.y-16,1,9,'#fff1ce')}
    } else if(e.look==='risen') {
      g.save();g.globalAlpha=1-f*f;glow(e.x,e.y-20,34,'#3fc9b480');
      for(let j=0;j<16;j++)box(e.x+20*Math.sin(j*13),e.y-f*(22+(j*23)%50),2,6,j%3?teal:'#d9fff5');
      g.restore();
    }
  }
  function hallMarker(view) {
    const at=placesOf(view).hall;
    if(at&&VK.hallArt?.on(view.place))return {x:at.x,y:at.y-VK.hallArt.height('hall-intact')-17};
  }

  // Above everything: the Hall's health.
  function over(view,g,t,lang,onscreen) {
    const {hall}=view.siege,at=placesOf(view).hall,x=at?at.x:hall.x,base=at?at.y:hall.y;
    const marker=hallMarker(view),h=at?art.size(at)[0]:60;
    const width=marker?VK.hallArt.width('hall-intact'):at?art.size(at)[1]:140;
    const w=round(width*.56/10)*10,y=marker?.y??base-h-(h>110?34:26);
    const left=clamp(hall.hp/hall.max,0,1);
    if(!onscreen(x,y,150))return;
    // While manually panning, suppress the world meter if the roof is behind the HUD.
    if(marker&&(y-view.camera.y)*view.scale<view.hallMarkerClearance()-2)return;
    const {box}=pen(g),a=x-w/2;
    box(a-3,y-3,w+6,11,ink);box(a-2,y-2,w+4,9,'#8a662f');box(a-2,y-2,w+4,1,gold);box(a-1,y-1,w+2,7,ink);
    box(a,y,w,5,deep);
    const full=Math.ceil(w*left),c=left>.25?[teal,'#8ff0dd']:[red,'#ff9a6a'];
    if(full){box(a,y,full,5,c[0]);box(a,y,full,1,c[1])}
    for(let i=1;i<10;i++)box(a+w*i/10,y,1,5,'#1b162790');
    const name=view.place.zones?.hall?.[lang]||'';
    view.label(x,y-6,name+(hall.endless?'  ∞':hall.hp<hall.max?'  '+Math.ceil(hall.hp)+' / '+hall.max:''),'#c8fff2',view.w<600?11:13);
  }

  // The maps: closed roads darkened, entries, the Hall with its health, and raiders as red points.
  function chart(view,g,enemies,{ox,oy,sx,sy,w,h,full}) {
    const {siege}=view,{hall,roads}=siege,{right}=view.place.bounds;
    const box=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(round(x),round(y),round(a),round(b))};
    const u=full?clamp(round(w/300),1,3):1;
    // Where the closed roads leave the courtyard: the shortest road's first bend.
    const mouth=Math.max(...roads.map(r=>r.track(0)[1][0]))+10;
    for(const r of roads) {
      const ys=[r.track(0)[0][1],r.track(7)[0][1]],half=Math.abs(ys[1]-ys[0])/2+20;
      const x=ox+r.entry.x*sx,y=oy+r.y*sy,x0=ox+mouth*sx;
      if(!r.open)box(x0,y-half*sy,ox+right*sx-x0,2*half*sy,'#0a1018b8');
      const a=3*u,b=4*u;
      box(x-a-1,y-b-1,2*a+2,2*b+2,ink);
      if(r.open) {
        box(x-a,y-b,2*a,2*b,red);box(x-a,y-b,2*a,u,gold);box(x-u,y-u,2*u,b+u,dark);
      } else {
        box(x-a,y-b,2*a,2*b,'#59606b');
        for(let i=-2;i<=2;i++)for(const s of [-1,1])box(x+i*u-u/2,y+i*s*u-u/2,u,u,'#12151d');
      }
    }
    // Rims first, so that a dense group stays one shape with a dark edge.
    const live=enemies.filter(m=>m.hp>0&&monsters[m.kind].crowd),d=full?clamp(round(w/220),2,3):3;
    for(const [c,n] of [['#2a0b0d',d+2],['#ff5646',d]]) {
      g.fillStyle=c;
      for(const m of live)g.fillRect(round(ox+m.x*sx-n/2),round(oy+m.y*sy-n/2),n,n);
    }
    const x=round(ox+hall.x*sx),y=round(oy+hall.y*sy),left=clamp(hall.hp/hall.max,0,1),a=5*u;
    if(roads.some(r=>r.near>0)&&second()%.8<.4)box(x-a-2*u,y-a-2*u,2*a+4*u,2*a+3*u,red);
    box(x-a-1,y-3*u-1,2*a+2,7*u+2,ink);box(x-a,y-3*u,2*a,2*u,teal);box(x-3*u,y-4*u,6*u,u,teal);
    box(x-4*u,y-u,8*u,5*u,left>0?'#c9ece2':'#59606b');box(x-u,y+u,2*u,3*u,deep);
    const wide=full?Math.max(22,round(w*.075)):22,by=y+6*u;
    box(x-wide/2-1,by-1,wide+2,2*u+2,ink);box(x-wide/2,by,wide,2*u,deep);
    box(x-wide/2,by,Math.ceil(wide*left),2*u,left>.25?teal:red);
  }
  // What the camera shows, on a map of the whole field.
  function frame(view,g,{ox,oy,sx,sy}) {
    const {camera,canvas}=view,w=g.canvas.width,h=g.canvas.height;
    const x=Math.max(1.5,round(ox+camera.x*sx)+.5),y=Math.max(1.5,round(oy+camera.y*sy)+.5);
    const x1=Math.min(w-1.5,round(ox+(camera.x+canvas.width/2)*sx)+.5),y1=Math.min(h-1.5,round(oy+(camera.y+canvas.height/2)*sy)+.5);
    g.strokeStyle=ink;g.lineWidth=3;g.strokeRect(x,y,x1-x,y1-y);
    g.strokeStyle=view.free?gold:'#fff4d6';g.lineWidth=1;g.strokeRect(x,y,x1-x,y1-y);
  }
  VK.siegeArt={marks,event,prop,flag,hallMarker,things,raider,fallen,guarded,ground,draw,over,chart,frame};
})();
