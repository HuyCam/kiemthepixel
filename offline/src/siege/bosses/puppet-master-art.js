// Thiên Cơ Khôi Lỗi Sư, his wooden soldiers and his threads, seen. Stand-ins: the village elder in
// indigo and copper, and the brigand turned to jointed wood; the giant puppet at his back, the
// wheels and the threads are code-drawn. Uses `VK.bossArt`, see patriarch-art.js. Dev mode only.
(() => {
  const {art,surface,pen,monsters}=VK;
  const {add,ring,disc,ramp,demise,clamp}=VK.bossArt;
  const tau=2*Math.PI,round=Math.round;
  const ink='#1b1220',copper='#e0964a',silk='#ffe9b0',thread='#e8384a';
  const skin=(r,g,b)=>r>120&&g>70&&r-b>30&&g>r*.55&&g<r*.86;

  // A picture of the illustrated cast in hard pixels `h` tall, dyed, with an outline and a rim.
  const carved=(h,dye,rim,scale)=>(tile,{img,rect:[x,y,x2,y2],anchor})=>{
    const k=h/(y2-y),w=round((x2-x)*k),s=surface(w,h);
    s.imageSmoothingEnabled=true;s.imageSmoothingQuality='high';
    s.drawImage(img,x,y,x2-x,y2-y,0,0,w,h);
    const d=s.getImageData(0,0,w,h).data,out=surface(w+4,h+4),image=out.createImageData(w+4,h+4),o=image.data;
    const solid=(i,j)=>i>=0&&j>=0&&i<w&&j<h&&d[(j*w+i)*4+3]>110;
    const edged=(i,j)=>solid(i,j)||solid(i-1,j)||solid(i+1,j)||solid(i,j-1)||solid(i,j+1);
    for(let j=-2;j<h+2;j++)for(let i=-2;i<w+2;i++) {
      let c=null;
      if(solid(i,j)){const n=(j*w+i)*4;c=dye(d[n],d[n+1],d[n+2],j/h)}
      else if(edged(i,j))c=[27,14,20];
      else if(rim&&(edged(i-1,j)||edged(i+1,j)||edged(i,j-1)||edged(i,j+1)))c=rim;
      if(!c)continue;
      const at=((j+2)*(w+4)+i+2)*4;
      o[at]=c[0];o[at+1]=c[1];o[at+2]=c[2];o[at+3]=255;
    }
    out.putImageData(image,0,0);
    return {image:out.canvas,x:round((anchor-x)*k)+2,y:h+2,scale};
  };

  // The master: indigo robes, copper where the cloth was light, his white hair kept.
  const indigo=ramp(['#100c22','#1b1640','#2a2262','#3c3288','#5648a8','#7a6cc8']);
  art.skin('puppet-master','elder',carved(92,(r,g,b)=>{
    const light=(r*3+g*4+b)/8,grey=Math.max(r,g,b)-Math.min(r,g,b)<45;
    if(skin(r,g,b)&&light>105)return [round(r*.92),round(g*.88),round(b*.86)];
    if(light>145&&grey)return [round(light*1.08),round(light*1.08),Math.min(255,round(light*1.14))];
    if(light>165)return [255,round(light*.82),round(light*.4)];
    return indigo(light,28);
  },[224,150,74],.75));
  art.pose['puppet-master']=[69];

  // His soldiers: the same brigand in honey-coloured wood, a painted mask for a face, and dark
  // gaps at neck, waist and knees.
  const wood=ramp(['#3a220f','#5e3a1a','#855526','#ad7636','#cf9a4e','#ebc074']);
  art.skin('puppet','rogue',carved(40,(r,g,b,v)=>{
    const light=(r*3+g*4+b)/8;
    if(skin(r,g,b)&&v<.5)return [242,226,190];
    if([.36,.63,.83].some(at=>v>=at&&v<at+.035))return [42,24,12];
    if(r>105&&r>g*1.75)return [150,40,34];
    return wood(light+38,28);
  },null,.75));
  art.pose.puppet=[29];

  // A wheel of eight teeth, turned by `a`.
  function gear(g,x,y,r,a,c) {
    for(let i=0;i<8;i++) {
      const b=a+i*tau/8,u=x+Math.cos(b)*r,v=y+Math.sin(b)*r;
      g.fillStyle=ink;g.fillRect(u-3,v-3,6,6);g.fillStyle=c;g.fillRect(u-2,v-2,4,4);
    }
    ring(g,x,y,r,r,ink,6);ring(g,x,y,r,r,c,3);ring(g,x,y,r*.35,r*.35,c,2);
    g.strokeStyle=c;g.lineWidth=2;g.beginPath();
    for(let i=0;i<4;i++){const b=a+i*tau/4;g.moveTo(x,y);g.lineTo(x+Math.cos(b)*r,y+Math.sin(b)*r)}
    g.stroke();
  }
  function line(g,x,y,u,v,c,w) {g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
  // One limb of the great puppet: two sticks of wood with a brass joint between.
  function limb(g,x,y,a,b,long) {
    const ex=x+Math.cos(a)*long,ey=y+Math.sin(a)*long,hx=ex+Math.cos(b)*long,hy=ey+Math.sin(b)*long;
    for(const [c,w] of [[ink,9],['#a8702f',5],['#d9a457',1.5]]){line(g,x,y,ex,ey,c,w);line(g,ex,ey,hx,hy,c,w)}
    disc(g,ex,ey,4,ink);disc(g,ex,ey,2.5,copper);disc(g,hx,hy,4.5,ink);disc(g,hx,hy,3,'#ebc074');
    return [hx,hy];
  }
  // The giant wooden puppet that looms behind him, hung on threads.
  function giant(g,t,x,y,face,busy) {
    const {box}=pen(g),sway=Math.sin(t*(busy?6:2))*(busy?.3:.14),cx=x-face*30,top=y-112+Math.sin(t*2.2)*3;
    const block=(u,v,w,h,c)=>{box(u-1,v-1,w+2,h+2,ink);box(u,v,w,h,c)};
    const hands=[];
    for(const s of [-1,1])hands.push(limb(g,cx+s*17,top+30,Math.PI/2-s*(1+sway*s),Math.PI/2+s*(.3-sway)-(busy?s*1.6:0),19));
    block(cx-15,top+24,30,24,'#8a5a28');box(cx-15,top+24,30,3,'#d9a457');box(cx-1,top+27,2,21,'#5e3a1a');
    disc(g,cx,top+37,6,ink);disc(g,cx,top+37,4.5,busy?'#ff5a5a':copper);
    block(cx-11,top+51,22,9,'#6d451e');
    // Its head: a white opera mask under a black top knot.
    disc(g,cx,top+10,14,ink);disc(g,cx,top+10,12.5,'#f2e2be');
    disc(g,cx,top-3,6,ink);box(cx-9,top-1,18,3,'#b3202a');
    for(const s of [-1,1]){box(cx+s*5-3,top+7,6,2.5,ink);disc(g,cx+s*7,top+15,2.5,'#e0505a')}
    box(cx-4,top+17,8,2,'#8a1420');
    return {hands,cx,top};
  }

  function master(view,g,t,x,y,u) {
    const face=u.face<0?-1:1,move=u.move?.kind,tall=art.pose['puppet-master'][0];
    disc(g,x,y,28,'#3a2a7050',11);ring(g,x,y,30+Math.sin(t*3)*2,11,'#e0964a90',1.5);
    let dx=0,dy=u.moving?-round(Math.abs(Math.sin((t+u.id*.61)*6))*1.5):0;
    if(move)dy=-3-round(Math.sin(t*9)*1.5);
    if(u.charge>0)dx=-3*face;else if(u.sieging&&u.cd>1.15)dx=5*face;
    const {hands,cx,top}=giant(g,t,x+dx,y+dy,face,!!move);
    // The wheel of his craft, turning behind his shoulders, faster while he works.
    gear(g,x+dx-face*17,y+dy-48,13,t*(move?5:.8),copper);
    // Threads from his hand to the puppet's hands and head.
    const hx=x+dx+face*18,hy=y+dy-(move?64:44);
    for(const [u2,v] of [...hands,[cx,top-6]])line(g,hx,hy,u2,v,'#ffe9b0a0',.8);
    const faded=g.globalAlpha;
    if(u.hit>.08)g.globalAlpha=.64;
    art.paint(g,'puppet-master',x+dx,y+dy,tall,0,face<0);
    g.globalAlpha=faded;
    disc(g,hx,hy,move?5:3,'#ffe9b0c0');
    if(move)for(let i=0;i<5;i++){const a=t*4+i*tau/5;line(g,hx,hy,hx+Math.cos(a)*14,hy+Math.sin(a)*11,silk,1)}
  }

  // Under everyone: where his soldiers will rise, and the circle of the threads.
  function marks(g,t,x,y,m) {
    const move=m.move,def=monsters['puppet-master'];
    if(move?.kind==='call') {
      const full=clamp(move.t/def.puppets.wind);
      for(const s of move.spots) {
        disc(g,s.x,s.y,10*full,'#cf9a4e80',5*full);ring(g,s.x,s.y,11,5.5,'#2a180cd0',3);ring(g,s.x,s.y,11,5.5,'#ebc074',1.2);
      }
    } else if(move?.kind==='threads') {
      const {spot,radius}=move,full=clamp(move.t/def.threads.wind);
      disc(g,spot.x,spot.y,radius,'#d8243822');disc(g,spot.x,spot.y,radius*full,'#d8243848');
      ring(g,spot.x,spot.y,radius,radius,'#3a0610d0',5);ring(g,spot.x,spot.y,radius,radius,thread,2.5);
      for(let i=0;i<8;i++){const a=i*tau/8+t*2;line(g,spot.x,spot.y,spot.x+Math.cos(a)*radius,spot.y+Math.sin(a)*radius,'#e8384a80',1)}
    }
  }
  // A thread with a slow sag and a bead of light that runs down it.
  function strand(g,t,x,y,u,v,seed) {
    const mx=(x+u)/2+Math.sin(t*3+seed)*6,my=(y+v)/2+10;
    for(const [c,w] of [['#3a0610a0',3],[thread,1.2]]) {
      g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(mx,my,u,v);g.stroke();
    }
    const q=(t*1.3+seed*.37)%1,p=1-q;
    disc(g,p*p*x+2*p*q*mx+q*q*u,p*p*y+2*p*q*my+q*q*v,2,silk);
  }
  // Above everyone: the threads that hold our men, and how many times a puppet may still save him.
  function over(view,g,t,x,y,m) {
    const face=m.face<0?-1:1,hx=x+face*18,hy=y-48;
    for(const {a,owner} of view.siege.thralls??[])if(owner===m) {
      strand(g,t,hx,hy,a.x,a.y-30,a.id);
      // The bar the strings hang from, over his head.
      line(g,a.x-7,a.y-52,a.x+7,a.y-52,ink,4);line(g,a.x-7,a.y-52,a.x+7,a.y-52,'#d9a457',2);
      for(const s of [-1,1])line(g,a.x+s*6,a.y-52,a.x+s*9,a.y-20,'#ffe9b0a0',.8);
    }
    if(m.move?.kind==='threads') {
      const {spot}=m.move;
      for(let i=-2;i<=2;i++)strand(g,t,hx,hy,spot.x+i*14,spot.y-24,i+3);
    }
    const left=monsters['puppet-master'].swap.most-(m.swaps??0),{box}=pen(g);
    if(m.hp<VK.topOf(m))for(let i=0;i<left;i++) {
      const u=x-(left-1)*5+i*10,v=y-art.pose['puppet-master'][0]-38;
      disc(g,u,v,4,ink);disc(g,u,v,3,'#f2e2be');box(u-2,v-1,1.5,1.5,ink);box(u+.5,v-1,1.5,1.5,ink);
    }
  }
  // Splinters of wood that fly and fall.
  function splinters(g,x,y,f,n,reach) {
    const {box}=pen(g);
    for(let i=0;i<n;i++) {
      const a=i*2.4,d=(6+(i*13%reach))*Math.sqrt(f),up=Math.sin(f*Math.PI)*(8+i*7%18);
      box(x+Math.cos(a)*d,y-12+Math.sin(a)*d*.6-up+f*f*12,i%2?6:3,i%2?3:5,['#ebc074','#ad7636','#5e3a1a'][i%3]);
    }
  }
  const fading=(g,f,paint)=>{g.save();g.globalAlpha*=1-f*f;paint();g.restore()};
  add('puppet-master',{color:'#ffc978',figure:master,floor:marks,over,effects:{
    puppetcall:{duration:.6,draw(view,g,t,e,age) {
      const f=clamp(age/.6);
      fading(g,f,()=>{for(const s of e.spots){disc(g,s.x,s.y-6,6+10*f,'#d8c4a090',4+6*f);line(g,s.x,s.y-24,s.x,s.y-90-40*f,'#ffe9b0b0',1)}});
    }},
    threadtaken:{duration:.5,draw(view,g,t,e,age) {
      const f=clamp(age/.5);
      fading(g,f,()=>{ring(g,e.x,e.y-18,22-16*f,26-18*f,thread,2.5);ring(g,e.x,e.y-18,30-22*f,12-8*f,silk,1.5)});
    }},
    // The puppet takes the blow meant for him.
    substitute:{duration:.9,shake:.15,draw(view,g,t,e,age) {
      const f=clamp(age/.9),at=view.pos.get('m'+e.id)||e;
      fading(g,f,()=>{
        strand(g,t,at.x,at.y-34,e.tx,e.ty-14,1);
        for(const [u,v] of [[at.x,at.y-30],[e.tx,e.ty-10]])for(let i=0;i<7;i++){const a=i*tau/7;disc(g,u+Math.cos(a)*(6+22*f),v+Math.sin(a)*(5+16*f)-f*10,8-5*f,'#e8dcc4c0')}
        splinters(g,e.tx,e.ty,f,14,30);
        ring(g,at.x,at.y-30,18+26*f,24+30*f,silk,2);
      });
      view.label(at.x,at.y-art.pose['puppet-master'][0]-52,'⇄','#ffe9b0',16);
    }},
    puppetfall:{duration:.7,draw(view,g,t,e,age){const f=clamp(age/.7);fading(g,f,()=>splinters(g,e.x,e.y,f,7,18))}},
    demise:demise(['#ffc978','#ad7636','#5648a8','#f2e2be'])
  }});
})();
