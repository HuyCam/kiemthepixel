// How generals.js looks. Dev only, loaded after draw-defense.js. The six are stand-ins: the side view
// of a hero sheet with other cloth, tinted once with hard pixels, under the teal banner.
(() => {
  const {art,surface,pen,clamp,arsenal}=VK;
  const {looks}=VK.defenseArt,{add,stamp,shadow,banner,bar,brushOf,ring,rgb,ink,teal}=looks.tools;
  const tau=2*Math.PI,round=Math.round,STRIKE=.35,SCALE=.75;
  const ramp=(...list)=>list.map(rgb);

  // ---- Who they are ----
  const red=(r,g,b)=>r>80&&g<r*.45&&b<r*.6;
  // Each takes row 2 of a sheet: 8 frames standing, `run` of 8 running and 6 striking, in cells of
  // `w` x `h` with the feet at (`x`, `y`). `flip`: that row faces west. `cloth` names the ramp of a
  // pixel, or nothing to leave it. `cry`: what is called out with the ultimate.
  const HEROES={
    'thiet-son':{sheet:'hero_monk',w:74,h:64,x:37,y:61,run:8,glow:'#8fd0d4',cry:['Thiết Bích!','Iron Wall!'],
      cloth:(r,g,b)=>red(r,g,b)&&iron},
    'han-tuyet':{sheet:'hero_frost',w:78,h:69,x:39,y:62,run:8,glow:'#bfe8ff',cry:['Băng Phong!','Ice Seal!'],
      cloth:(r,g,b)=>g>r+24&&b>r+10&&ice},
    'xich-viem':{sheet:'ember',w:84,h:89,x:42,y:76,run:6,flip:true,glow:'#ffb040',cry:['Liệt Hỏa!','Raging Fire!'],
      // Red becomes flame gold, the black coat below the face deep teal.
      cloth:(r,g,b,x,y)=>red(r,g,b)?amber:y>44&&Math.max(r,g,b)-Math.min(r,g,b)<30&&r>24&&r<95&&deep},
    'than-tien':{sheet:'hero_duke',w:57,h:70,x:27,y:64,run:8,glow:'#ffe58a',cry:['Ngũ Tinh Liên Châu!','Five Star Volley!'],bow:true,
      cloth:(r,g,b)=>r+g>170&&r>=g&&g>=b-4&&r-g<26&&r-b>10&&forest},
    'bach-lien':{sheet:'hero_lotus',w:79,h:70,x:39,y:64,run:8,glow:'#c8ffe4',cry:['Liên Hoa Hộ Mệnh!','Lotus Grace!'],
      cloth:(r,g,b)=>r>110&&r>g+28&&b>g+4&&jade},
    'loi-chan':{sheet:'palm',w:61,h:73,x:31,y:66,run:5,glow:'#c9d6ff',cry:['Chấn Địa Lôi!','Earth Thunder!'],
      cloth:(r,g,b)=>red(r,g,b)?amber:g>r+12&&g>b?storm:b>g+18&&r>g&&deep}
  };
  const iron=ramp('#0a1c24','#17404c','#256272','#3b8a96','#86c4c8');
  const ice=ramp('#23406e','#3f72ac','#6da8da','#a8d8f4','#eafaff');
  const amber=ramp('#4a2205','#8a4408','#c8700e','#f0a020','#ffd868');
  const deep=ramp('#072220','#0e3b37','#175a52','#22796d','#39a593');
  const forest=ramp('#0e2a1a','#1c4a2c','#2c6b3c','#479155','#93c88a');
  const jade=ramp('#0f4038','#1f7a68','#35ab92','#86e0c4','#ddfff1');
  const storm=ramp('#121a4c','#20317c','#314fb6','#5288e2','#aed6ff');

  const made=new Map();
  // All 22 frames to the east, and under them mirrored to the west.
  function frames(unit) {
    let out=made.get(unit);
    if(out)return out;
    const hero=HEROES[unit],{w,h,flip}=hero,flat=surface(22*w,h);
    flat.drawImage(art.image(hero.sheet),0,2*h,22*w,h,0,0,22*w,h);
    const picture=flat.getImageData(0,0,22*w,h),d=picture.data;
    for(let n=0;n<d.length;n+=4) {
      if(!d[n+3])continue;
      const [r,g,b]=[d[n],d[n+1],d[n+2]],light=(r*3+g*4+b)/8,i=n/4;
      const to=hero.cloth(r,g,b,i%w,Math.floor(i/(22*w)));
      if(!to)continue;
      const c=to[light<40?0:light<70?1:light<110?2:light<165?3:4];
      d[n]=c[0];d[n+1]=c[1];d[n+2]=c[2];
    }
    flat.putImageData(picture,0,0);
    out=surface(22*w,2*h);
    for(let i=0;i<22;i++) {
      const one=surface(w,h);
      if(flip){one.translate(w,0);one.scale(-1,1)}
      one.drawImage(flat.canvas,i*w,0,w,h,0,0,w,h);
      if(hero.bow)bow(one,i>=16);
      out.drawImage(one.canvas,i*w,0);
      out.save();out.translate(i*w+w,h);out.scale(-1,1);out.drawImage(one.canvas,0,0);out.restore();
    }
    made.set(unit,out.canvas);
    return out.canvas;
  }
  // A long bow in the front hand and a quiver on the back: nobody takes him for the fan bearer.
  function bow(g,drawn) {
    const {box,line}=pen(g);
    for(const [i,up] of [[0,6],[3,9],[6,5]]){box(11+i,27-up,3,up+2,ink);box(12+i,28-up,1,up,'#f4ecc8')}
    box(10,27,11,17,ink);box(11,28,9,15,'#8a5a30');box(11,33,9,3,'#f0c35a');
    const x=drawn?46:41,y=drawn?33:40;
    const arc=[[x-4,y-22],[x+4,y-13],[x+7,y],[x+4,y+13],[x-4,y+22]];
    for(const [c,wide] of [[ink,5],['#e0a84e',3]])for(let i=1;i<arc.length;i++)
      line(arc[i-1][0],arc[i-1][1],arc[i][0],arc[i][1],c,wide);
    const pull=drawn?x-14:x-4;
    line(x-4,y-22,pull,y,'#f6f0d8');line(pull,y,x-4,y+22,'#f6f0d8');
    if(drawn){box(pull,y-2,x+12-pull,4,ink);box(pull+1,y-1,x+10-pull,2,'#ffe58a');box(x+10,y-3,5,6,'#ffffff')}
  }
  // Frame `column` with its feet at (x, y).
  function figure(g,unit,column,face,x,y) {
    const {w,h,x:px,y:py,flip}=HEROES[unit],foot=flip?w-px:px;
    g.drawImage(frames(unit),column*w,face<0?h:0,w,h,x-(face<0?w-foot:foot)*SCALE,y-py*SCALE,w*SCALE,h*SCALE);
  }

  // ---- In the field ----
  const paint=({view,g,t,lang},p)=>{
    const u=p.u,hero=HEROES[u.unit],face=u.face<0?-1:1,x=p.x,y=p.z,{oval}=pen(g);
    const strike=u.attack>0?clamp(1-u.attack/STRIKE,0,1):-1;
    const column=strike>=0?16+Math.min(5,Math.floor(strike*6)):u.moving?8+Math.floor(t*13)%hero.run:Math.floor(t*6)%8;
    stamp(g,shadow('under-general',13,4),x,y);
    oval(x,y,18,6,hero.glow+'4a');
    banner(g,t,x,y,face);
    if(u.hit>.08)g.globalAlpha=.64;
    figure(g,u.unit,column,face,x,y);
    g.globalAlpha=1;
    // Iron body: a golden bell stands over him.
    if(u.iron>0) {
      g.save();g.globalAlpha=.65+.25*Math.sin(t*9);
      ring(g,x,y-22,24,34,'#ffd35a',3,Math.PI,tau);ring(g,x,y,24,8,'#ffd35a',3);
      ring(g,x,y-22,20,29,'#fff6cf',1,Math.PI,tau);
      for(const side of [-24,24])ring(g,x+side,y-11,1,11,'#ffd35a',3);
      g.restore();
    }
    const top=u.unit==='xich-viem'?64:58,hurt=u.hp<u.max;
    if(hurt)bar(g,x,y-top,34,u.hp/u.max,3);
    if(u.stun>0)VK.dragon?.stunned(g,t,x,y,48);
    view.label(x,y-top-(hurt?4:0),arsenal[u.item].name[lang],'#8ff0dd',view.w<600?12:13);
  };
  // Fallen: faded on the ground at his station, with the seconds until he rises.
  const down=({view,g},p)=>{
    const u=p.u;
    g.save();g.globalAlpha=.45;g.translate(p.x+20,p.z+3);g.rotate(-Math.PI/2);
    figure(g,u.unit,0,1,0,0);
    g.restore();
    view.label(p.x,p.z-20,String(Math.ceil(u.down)),'#8ff0dd',20);
  };
  for(const unit of Object.keys(HEROES))looks.units[unit]={paint,down,body:g=>figure(g,unit,0,1,0,0)};

  // ---- Arrows and lotus light ----
  looks.shots['than-tien']=(view,g,t,a,x,y)=>{
    const long=Math.hypot(a.tx-a.x,a.ty-a.y)||1,u=(a.tx-a.x)/long,v=(a.ty-a.y)/long;
    for(const [c,w,back] of [['#ffb02060',7,30],[ink,4,18],['#ffe58a',2,18]]) {
      g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x-u*back,y-v*back);g.lineTo(x,y);g.stroke();
    }
    const {box}=brushOf(g);
    box(x-2,y-2,5,5,'#fff8d8');
  };
  looks.shots['bach-lien']=(view,g,t,a,x,y)=>{
    const {oval}=pen(g);
    oval(x,y,8,8,'#8ff0c850');oval(x,y,4,3,'#ffd0e8');oval(x,y,2,2,'#ffffff');
  };

  // ---- Ultimates ----
  const LASTS=1;
  const casts=new WeakMap();
  const second=()=>performance.now()/1000;
  looks.events.ultimate=(view,e)=>{
    if(!HEROES[e.unit])return;
    let list=casts.get(view);
    if(!list)casts.set(view,list=[]);
    list.push({x:e.x,y:e.y,unit:e.unit,radius:e.radius,start:second(),f:0});
  };
  const FLAT=.62;
  // On the ground, under everyone.
  const under=({g,t},p)=>{
    const c=p.u,{x,y,unit,radius,f}=c,grow=Math.sqrt(Math.min(1,f*2)),r=radius*grow,{oval,poly,line,box}=pen(g);
    g.save();g.globalAlpha=1-f*f;
    if(unit==='thiet-son') {
      // The shout: gold rings running out.
      ring(g,x,y,r,r*FLAT,'#ffd35a60',12);ring(g,x,y,r,r*FLAT,'#ffd35a',3);ring(g,x,y,r*.7,r*.7*FLAT,'#fff6cf',2);
    } else if(unit==='han-tuyet') {
      oval(x,y,r,r*FLAT,'#9fd8ff38');ring(g,x,y,r,r*FLAT,'#dff4ff',3);
      for(let i=0;i<14;i++) {
        const a=i*tau/14+.2,k=i%2?.95:.6,u=x+Math.cos(a)*r*k,v=y+Math.sin(a)*r*k*FLAT,tall=(i%2?24:16)*grow;
        poly([u-6,v,u,v-tall,u+6,v],'#3f72ac');poly([u-4,v-1,u,v-tall+3,u+1,v-1],'#eafaff');
      }
    } else if(unit==='xich-viem') {
      oval(x,y,r,r*FLAT,'#ff7a1a40');ring(g,x,y,r,r*FLAT,'#ffb040',4);
    } else if(unit==='than-tien') {
      ring(g,x,y,30+14*f,(30+14*f)*FLAT,'#ffe58a',2);
      for(let i=0;i<5;i++) {
        const a=i*tau/5-Math.PI/2,b=a+tau*2/5,k=40*grow;
        line(x+Math.cos(a)*k,y+Math.sin(a)*k*FLAT,x+Math.cos(b)*k,y+Math.sin(b)*k*FLAT,'#ffe58a',2);
      }
    } else if(unit==='bach-lien') {
      oval(x,y,r,r*FLAT,'#8ff0c828');ring(g,x,y,r,r*FLAT,'#c8ffe4',3);
      for(let i=0;i<8;i++) {
        const a=i*tau/8,u=x+Math.cos(a)*46*grow,v=y+Math.sin(a)*46*grow*FLAT;
        poly([x,y,u-9,v-4,u+Math.cos(a)*16,v+Math.sin(a)*10,u+9,v+4],'#ffc4e070');
      }
    } else {
      oval(x,y,r*.6,r*.6*FLAT,'#dce6ff50');ring(g,x,y,r,r*FLAT,'#8fb0ff',5);ring(g,x,y,r*.9,r*.9*FLAT,'#ffffff',2);
      // Torn ground.
      for(let i=0;i<9;i++){const a=i*tau/9;box(x+Math.cos(a)*r*.8-3,y+Math.sin(a)*r*.8*FLAT-2,7,4,'#2a1c16')}
    }
    g.restore();
  };
  // Over the characters, with the name of the art called out.
  const above=({view,g,t,lang},p)=>{
    const c=p.u,{x,y,unit,radius,f}=c,{box,line,glow}=pen(g),hero=HEROES[unit];
    g.save();g.globalAlpha=1-f*f;
    if(unit==='xich-viem') {
      for(let i=0;i<12;i++) {
        const a=i*tau/12,k=i%2?.9:.5,when=clamp(f*1.3-(i%3)*.1,0,.99);
        art.fire(g,x+Math.cos(a)*radius*k,y+Math.sin(a)*radius*k*FLAT,when,i%4<2);
      }
    } else if(unit==='loi-chan') {
      for(let i=0;i<5;i++) {
        const a=i*tau/5+.4,u=x+Math.cos(a)*radius*.7,v=y+Math.sin(a)*radius*.7*FLAT;
        if(f>.6||(Math.floor(t*24)+i)%4===0)continue;
        let px=u+((i*13)%21)-10,py=v-110;
        for(let k=1;k<=4;k++) {
          const nx=k===4?u:u+((i*31+k*17+Math.floor(t*20)*7)%25)-12,ny=v-110+k*27.5;
          line(px,py,nx,ny,'#5a78e8',5);line(px,py,nx,ny,'#ffffff',2);px=nx;py=ny;
        }
        glow(u,v,16,'#c9d6ffc0');
      }
    } else if(unit==='bach-lien'||unit==='han-tuyet') {
      // Petals rise, snow falls.
      const up=unit==='bach-lien';
      for(let i=0;i<22;i++) {
        const a=i*2.4,k=((i*37)%100)/100*radius,u=x+Math.cos(a)*k,v=y+Math.sin(a)*k*FLAT;
        const h=up?10+f*(30+(i*7)%40):60-f*56+(i*11)%20;
        box(u,v-h,up?5:3,3,up?i%3?'#ffc4e0':'#eafff5':i%3?'#eafaff':'#9fd8ff');
      }
    } else glow(x,y-24,36,hero.glow+'90');
    g.restore();
    view.ui.globalAlpha=Math.min(1,(1-f)*2.5);
    view.label(x,y-78-f*14,hero.cry[lang],hero.glow,view.w<600?13:15);
    view.ui.globalAlpha=1;
  };
  looks.fields.push((s,layers,onscreen)=>{
    const list=casts.get(s.view);
    if(!list?.length)return;
    const now=second();
    for(let i=list.length-1;i>=0;i--) {
      const c=list[i];
      c.f=Math.max(0,(now-c.start)/LASTS);
      if(c.f>=1){list.splice(i,1);continue}
      if(!onscreen(c.x,c.y,c.radius+120))continue;
      add(s,layers,under,c.x,c.y,-1e8).u=c;
      // Before those who stand in the near half of it.
      add(s,layers,above,c.x,c.y,c.y+c.radius/2).u=c;
    }
  });
})();
