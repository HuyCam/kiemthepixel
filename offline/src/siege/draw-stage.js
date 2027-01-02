// Phản Tướng, Thiết Giáp Bá Vương and their moves, seen. Both are tinted copies of pictures the
// game has; the rest is code-drawn. What lasts (the aura, the iron body, the stomp's circle) is read
// from the raiders, so it stands still with the game; what happens once is an effect. Dev mode only.
(() => {
  const {art,surface,pen,monsters}=VK;
  const tau=2*Math.PI,round=Math.round;
  const clamp=n=>Math.max(0,Math.min(1,n));
  const ink='#1b1627',gold='#f0c35a';
  // The reach of the general's banner and of the stomp, in world units, where the rules name none.
  const AURA=150,STOMP=110;
  const second=()=>performance.now()/1000;
  const has=kind=>kind==='war-general'||kind==='overlord';

  const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
  const ramp=list=>{const out=list.map(rgb);return (light,step)=>out[Math.min(out.length-1,Math.floor(light/step))]};
  const blood=ramp(['#26060a','#450a10','#661016','#8c151a','#b82320','#e0492f']);
  const black=ramp(['#08070a','#100d12','#1a151c','#262029','#373039','#4d434c']);
  const iron=ramp(['#121318','#23262e','#383d49','#525866','#707889','#959db0','#c3cbda','#eef2fa']);
  const bronze=ramp(['#2b1a0c','#4e3014','#7a4d1f','#a86f2c','#d29a45','#f2c870','#fff0b8']);
  // Red cloth, and the warm metal of armor, told by their colour.
  const isRed=(r,g)=>r>55&&r>g*1.7;
  const isGold=(r,g,b)=>r>95&&g>60&&g>b*1.2&&r>b*1.5;

  // Phản Tướng: the armoured spearman in the raiders' large hard pixels, black armour and blood red
  // cloth. A thin ember rim outside the outline tells him from the red bandits around him.
  function commander(tile,{img,rect:[x,y,x2,y2],anchor,height}) {
    const h=round(height/.75),k=h/(y2-y),w=round((x2-x)*k);
    const s=surface(w+2,h+2);
    s.imageSmoothingEnabled=true;s.imageSmoothingQuality='high';
    s.drawImage(img,x,y,x2-x,y2-y,1,1,w,h);
    const d=s.getImageData(0,0,w+2,h+2).data;
    // One more pixel all round, for the rim.
    const W=w+4,H=h+4;
    const out=surface(W,H),image=out.createImageData(W,H),o=image.data;
    const solid=(i,j)=>i>=0&&j>=0&&i<w+2&&j<h+2&&d[(j*(w+2)+i)*4+3]>110;
    const edged=(i,j)=>solid(i,j)||solid(i-1,j)||solid(i+1,j)||solid(i,j-1)||solid(i,j+1);
    for(let j=-1;j<h+3;j++)for(let i=-1;i<w+3;i++) {
      const n=(j*(w+2)+i)*4,at=((j+1)*W+i+1)*4;
      let c=null;
      if(solid(i,j)) {
        const [r,g,b]=[d[n],d[n+1],d[n+2]],light=(r*3+g*4+b)/8;
        // Where this pixel comes from in the sheet: only there is warm colour a face.
        const u=x+(i-.5)/k,v=y+(j-.5)/k,face=u>590&&u<642&&v>54&&v<106;
        if(face&&r>130&&g>80)c=[r,g,b].map(q=>Math.min(255,round(q/12)*12));
        // The spear head stays steel.
        else if(light>135&&b>=r-22)c=iron(light,32);
        else if(isRed(r,g))c=blood(light,20);
        // Only the brightest of the gold on his armor turns red; the rest is near black.
        else if(isGold(r,g,b)&&light>128)c=blood(light,32);
        else c=black(light,28);
      } else if(edged(i,j))c=[10,3,5];
      else if(edged(i-1,j)||edged(i+1,j)||edged(i,j-1)||edged(i,j+1))c=[255,120,64];
      if(c){o[at]=c[0];o[at+1]=c[1];o[at+2]=c[2];o[at+3]=255}
    }
    out.putImageData(image,0,0);
    return {image:out.canvas,x:round((anchor-x)*k)+2,y:h+2,scale:.75};
  }
  // A copy of a finished picture with every solid pixel passed through `paint(r,g,b,u,v)`, where
  // (u, v) is its place in the picture, 0 to 1. The dark rim stays.
  function repaint(tile,paint) {
    const {width,height}=tile.image,s=surface(width,height);
    s.drawImage(tile.image,0,0);
    const picture=s.getImageData(0,0,width,height),d=picture.data;
    for(let n=0;n<d.length;n+=4) {
      if(d[n+3]<=200)continue;
      const c=paint(d[n],d[n+1],d[n+2],(n/4%width)/width,Math.floor(n/4/width)/height);
      if(c){d[n]=c[0];d[n+1]=c[1];d[n+2]=c[2]}
    }
    s.putImageData(picture,0,0);
    return {...tile,image:s.canvas};
  }
  // Thiết Giáp Bá Vương: the Oni King with iron for red and bronze for gold.
  function ironclad(r,g,b,u,v) {
    const light=(r*3+g*4+b)/8;
    if(u>.44&&u<.56&&v>.13&&v<.23&&r>110&&g>60&&g<r*.8)return null;
    if(isGold(r,g,b)&&light>70)return bronze(light-20,32);
    return iron(light,26);
  }
  art.skin('war-general','warlord',commander);
  art.skin('overlord','boss',tile=>repaint(tile,ironclad));
  // Under iron body: the same, pale as polished steel.
  art.skin('overlord-iron','boss',tile=>repaint(tile,(r,g,b,u,v)=>{
    const c=ironclad(r,g,b,u,v)||[r,g,b];
    return [c[0]*.45+128,c[1]*.45+140,c[2]*.4+153].map(q=>Math.min(255,round(q)));
  }));

  function ring(g,x,y,rx,ry,c,w,from=0,to=tau) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(x,y,rx,ry,0,from,to);g.stroke();
  }
  function disc(g,x,y,r,c) {g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,r,0,0,tau);g.fill()}
  // Whether a circle on the ground touches the picture.
  const seen=(view,x,y,r)=>{
    const {camera,canvas}=view;
    return x+r>camera.x&&x-r<camera.x+canvas.width/2&&y+r>camera.y&&y-r<camera.y+canvas.height/2;
  };

  // Under everyone: how far the general's banner reaches, and the circle a stomp will strike.
  function floor(view,g,t,enemies) {
    VK.heavenly?.floor?.(view,g);
    for(const m of enemies) {
      const general=m.kind==='war-general';
      if(!general&&!(m.stomp>0)||!(m.hp>0))continue;
      const def=monsters[m.kind],{x,y}=view.pos.get('m'+m.id)||m,r=general?def.aura||AURA:def.stomp?.radius||STOMP;
      if(!seen(view,x,y,r))continue;
      if(general) {
        disc(g,x,y,r,'#e2412f0b');ring(g,x,y,r,r,'#e2412f38',4);
        for(let i=0;i<20;i++){const a=i*tau/20+t*.25;ring(g,x,y,r,r,'#ff6a4a80',1,a,a+.13)}
        ring(g,x,y,21,8,'#2b0a0ec0',4);ring(g,x,y,21,8,'#ff5a3cd0',1.5);
      } else {
        const full=clamp(1-m.stomp/(m.stompAll||1.1));
        disc(g,x,y,r,'#e2301c26');disc(g,x,y,r*full,'#f0432852');
        ring(g,x,y,r,r,'#30080ac0',4);ring(g,x,y,r,r,'#ff6a45',2);ring(g,x,y,r*full,r*full,'#ffc59a',1.5);
      }
    }
  }

  // The small red mark over a raider the general leads; (x, y) is its point.
  let chevron;
  function led(g,x,y) {
    if(!chevron) {
      const s=surface(9,7),{box}=pen(s);
      for(let j=0;j<4;j++)box(j,j,9-2*j,3,ink);
      for(let j=0;j<3;j++)box(j+1,j+1,7-2*j,1,j?'#d92d20':'#ff7a5c');
      chevron=s.canvas;
    }
    g.drawImage(chevron,round(x)-4,round(y)-6);
  }

  // His banner stands at his back and flies away from where he faces.
  function banner(g,t,x,y,face) {
    const {box}=pen(g),a=x-face*13;
    box(a-1,y-70,3,66,ink);box(a,y-70,1,66,'#8a5a30');box(a-2,y-75,5,6,ink);box(a-1,y-74,3,4,gold);box(a,y-76,1,2,gold);
    for(let j=0;j<32;j+=2) {
      // The lower edge is torn into two tongues.
      const sway=round(Math.sin(t*2.8-j*.22)*j/20),w=18,left=(face>0?a-w-1:a+2)+sway,torn=j>25?(j-25)*2:0;
      box(left-1,y-68+j,w+2,2,ink);box(left,y-68+j,w,2,j<4?'#e0492f':'#8c151a');
      box(left+3,y-68+j,w-6,2,j>5&&j<23?'#100d12':'#8c151a');
      if(torn)box(left+w/2-torn/2,y-68+j,torn,2,ink);
    }
    const mid=(face>0?a-10:a+11);
    box(mid-3,y-60,6,3,'#ee4a32');box(mid-1,y-57,2,8,'#ee4a32');box(mid-3,y-53,6,2,'#ee4a32');
  }

  // The elite or the boss among the characters, its feet at (x, y).
  function figure(view,g,t,x,y,u) {
    const boss=u.kind==='overlord',face=u.face<0?-1:1,tall=art.pose[u.kind][0];
    let dx=0,dy=u.moving?-round(Math.abs(Math.sin((t+u.id*.61)*(boss?6:11)))*(boss?2.5:1.5)):0;
    // It draws back while winding up, and lunges with each blow at a gate or the Hall.
    if(u.charge>0)dx=-3*face;
    else if(u.sieging&&u.cd>1.15)dx=4*face;
    // Rising for the stomp: up, and down with the blow.
    if(u.stomp>0){dx=0;dy=-round(9*Math.sqrt(clamp(1-u.stomp/(u.stompAll||1.1))))}
    const flip=face<0;
    if(u.iron>0) {
      const beat=(Math.sin(t*7)+1)/2;
      ring(g,x,y,27+beat*7,10+beat*3,'#141821c0',5);ring(g,x,y,27+beat*7,10+beat*3,'#cfe0f8',2);
      ring(g,x,y,39-beat*5,15-beat*2,'#9fb8dc80',1);
    }
    if(!boss)banner(g,t+u.id,x+dx,y+dy,face);
    const faded=g.globalAlpha;
    if(u.hit>.08)g.globalAlpha=.64;
    art.paint(g,u.kind,x+dx,y+dy,tall,0,flip);
    g.globalAlpha=faded;
    if(!(u.iron>0))return;
    // The metal sheen: the whole body pales, and a bright band runs across it.
    g.save();g.globalAlpha=.32+.14*Math.sin(t*7);art.paint(g,'overlord-iron',x+dx,y+dy,tall,0,flip);g.restore();
    const at=x+dx-50+(t*1.4%1)*100,top=y+dy-tall-4;
    g.save();g.beginPath();g.moveTo(at+14,top);g.lineTo(at+27,top);g.lineTo(at-3,y+dy+4);g.lineTo(at-16,y+dy+4);g.closePath();g.clip();
    art.paint(g,'overlord-iron',x+dx,y+dy,tall,0,flip);g.restore();
    const {box}=pen(g),n=Math.floor(t*6),gx=x+dx+(n*37%31)-15,gy=y+dy-12-(n*53%(tall-24));
    box(gx-3,gy,7,1,'#ffffff');box(gx,gy-3,1,7,'#ffffff');
  }

  function event(view,e) {
    const look={stomp:'stomp',crush:'crush',bossfall:'fall',iron:'iron'}[e.type];
    // The stomp's circle is drawn from the boss himself, and his coming is the screen's news.
    if(!look)return e.type==='stomping'||e.type==='boss';
    const start=second(),duration={stomp:2.2,crush:.9,fall:2.6,iron:.6}[look];
    view.effects.push({stage:true,look,id:e.id,x:e.x,y:e.y,radius:e.radius||STOMP,start,duration,
      seed:Math.abs(round((e.x||0)*7+(e.y||0)*13+start*60))});
    if(look==='stomp'||look==='fall')view.quake={x:e.x,y:e.y,start,duration:look==='fall'?.6:.4};
    return true;
  }
  const calm=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  // How far the picture is thrown this frame by a blow on the ground near it, or null.
  function shake(view,t) {
    const q=view.quake;
    if(!q)return null;
    const age=t-q.start;
    if(age>=q.duration){view.quake=null;return null}
    if(!seen(view,q.x,q.y,STOMP)||calm())return null;
    const a=4.5*(1-clamp(age/q.duration));
    return [round(Math.sin(age*95)*a),round(Math.cos(age*73)*a*.7)];
  }

  // Cracks in the ground from (x, y), `reach` long.
  function cracks(g,x,y,reach,seed,light='#8a6a48') {
    for(const [c,w] of [['#2a1a12',3],[light,1]]) {
      g.strokeStyle=c;g.lineWidth=w;g.beginPath();
      for(let i=0;i<9;i++) {
        let a=i*tau/9+(seed+i*37)%10/14,px=x,py=y;
        g.moveTo(px,py);
        for(let j=1;j<=4;j++) {
          const bend=a+((seed+i*13+j*29)%11-5)/9,step=reach*((seed+i*7)%3+4)/22;
          px+=Math.cos(bend)*step;py+=Math.sin(bend)*step*.7;g.lineTo(px,py);
        }
      }
      g.stroke();
    }
  }
  const rand=(seed,i,k)=>((seed+1)*(i*k+7)%97)/97;
  // Dust in a ring that runs outward, and stones thrown up from it.
  function burst(g,x,y,reach,age,seed,dust,stones) {
    const {box,glow}=pen(g),f=clamp(age/.9,0,1);
    if(f>=1)return;
    g.save();g.globalAlpha=1-f*f;
    for(let i=0;i<dust;i++) {
      const a=i*tau/dust+rand(seed,i,17),d=reach*(.2+.8*Math.sqrt(clamp(f*2.2,0,1)))*(.7+rand(seed,i,31)*.3);
      glow(x+Math.cos(a)*d,y+Math.sin(a)*d*.75-5-f*12,11+f*15,'#dcc596f4');
    }
    for(let i=0;i<stones;i++) {
      const a=rand(seed,i,41)*tau,d=reach*(.25+rand(seed,i,23)*.7)*f,up=(18+rand(seed,i,11)*34)*4*f*(1-f),n=2+i%3;
      const px=x+Math.cos(a)*d,py=y+Math.sin(a)*d*.75-up;
      box(px-1,py-1,n+2,n+2,ink);box(px,py,n,n,['#9aa0a8','#8a7058','#c3b394'][i%3]);
    }
    g.restore();
  }
  // Under the characters.
  function ground(view,g,t,e) {
    const age=Math.max(0,t-e.start),{x,y,look,radius,seed}=e;
    if(look!=='stomp'&&look!=='fall')return;
    g.save();g.globalAlpha=clamp((e.duration-age)/.9);
    cracks(g,x,y,look==='fall'?60:radius*.8,seed);
    if(look==='stomp'&&age<.4) {
      const r=radius*(.2+.8*Math.sqrt(age/.4));
      g.globalAlpha=1-age/.4;ring(g,x,y,r,r,'#f6e2b8',6);ring(g,x,y,r*.82,r*.82,'#c9a46a',2);
    }
    g.restore();
  }
  // Over the characters.
  function draw(view,g,t,e) {
    const age=Math.max(0,t-e.start),{x,y,look,radius,seed}=e;
    if(look==='stomp')burst(g,x,y,radius,age,seed,18,22);
    else if(look==='crush')burst(g,x,y-10,46,age,seed,7,16);
    else if(look==='iron') {
      const at=view.pos.get('m'+e.id),f=clamp(age/e.duration,0,1);
      if(!at)return;
      g.save();g.globalAlpha=1-f;
      ring(g,at.x,at.y-36,58-30*f,58-30*f,'#e8f2ff',3);pen(g).glow(at.x,at.y-36,56,'#bcd4ff90');
      g.restore();
    } else if(look==='fall') {
      // He topples where he stood, and the dust takes him.
      const tip=clamp(age/.55,0,1);
      g.save();g.globalAlpha=clamp((e.duration-age)/1.1,0,1);
      g.translate(x,y);g.rotate(-tip*tip*1.45);
      art.paint(g,'overlord',0,0,art.pose.overlord[0],0);
      g.restore();
      if(age>.45)burst(g,x-34,y,70,age-.45,seed,14,20);
      if(age<.25){g.save();g.globalAlpha=1-age/.25;pen(g).glow(x,y-36,70,'#ffe6b0c0');g.restore()}
    }
  }
  VK.stageArt={cracks,burst,has,figure,floor,led,event,shake,ground,draw,AURA,STOMP};
})();
