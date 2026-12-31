// The supplies, seen: what lies on the ground (mines, burning powder, the reinforcements' flag),
// what happens as each is used, and the wind at a quick hero's heels. Code-drawn, no new images.
// Frozen and dazed raiders show as they always do, see view.js.
(() => {
  const art=VK.defenseArt;
  if(!art)return;
  const {looks}=art,{pen}=VK,{sprite,stamp,add,ring,pennant,teal,pale,deep,gold,ink}=looks.tools;
  const tau=2*Math.PI,UNDER=-1e9+1;

  // A squat iron pot with a brass band, its match cord and a teal tag.
  const mine=()=>sprite('mine',24,20,12,14,({box,oval,line})=>{
    oval(12,15,11,4,'#17101a80');
    oval(12,11,9,7,ink);oval(12,11,8,6,'#3d3a46');oval(10,9,4,2,'#7a7688');
    box(4,11,16,2,gold);box(9,3,6,4,ink);box(10,4,4,2,'#8a5a30');
    line(12,4,16,1,'#e8dcc0',1);box(16,0,2,2,'#ffb04a');
    box(17,12,4,6,ink);box(18,13,2,4,teal);
  });
  const paintMine=({g,t},p)=>{
    stamp(g,mine(),p.x,p.z);
    // The cord glows now and then, so that a mine is found again.
    if((t+p.x*.013)%1.4<.2)pen(g).box(p.x+3,p.z-15,3,3,'#fff2a8');
  };
  // Burning ground: a scorched round with tongues of fire all over it.
  const paintPowder=({g,t},p)=>{
    const f=p.u,r=f.radius,{box,oval,glow,poly}=pen(g),fade=Math.min(1,f.time);
    g.save();g.globalAlpha=fade;
    oval(p.x,p.z,r,r,'#2a120a80');
    glow(p.x,p.z,r,'#ff7a2450');
    for(let i=0;i<22;i++) {
      // Spread evenly by the golden angle.
      const a=i*2.4,d=r*.92*Math.sqrt((i+.5)/22),x=p.x+Math.cos(a)*d,y=p.z+Math.sin(a)*d;
      const beat=(t*2.3+i*.37)%1,h=(9+(i%3)*5)*(1-beat*.6),w=4+(i%2)*2;
      poly([x-w,y,x+(i%2?2:-2),y-h-4,x+w,y],'#c2361c');
      poly([x-w*.6,y,x,y-h,x+w*.6,y],'#ff8c2a');
      poly([x-w*.3,y,x,y-h*.6,x+w*.3,y],'#ffe08a');
      if(i%3===0)box(x,y-h-8-beat*14,2,2,'#ffd27a');
    }
    ring(g,p.x,p.z,r,r,'#ff9a3c90',2);
    g.restore();
  };
  const paintRelief=({g,t},p)=>{
    const {box,oval}=pen(g);
    oval(p.x,p.z,9,4,'#17101a70');
    box(p.x-2,p.z-56,4,57,ink);box(p.x-1,p.z-55,2,55,'#a9793f');box(p.x-2,p.z-59,4,4,gold);
    pennant(g,t,p.x+2,p.z-54,20);
  };
  // Three short streaks behind the hero's heels.
  const paintHaste=({g,t},p)=>{
    const h=p.u,{box}=pen(g),back=h.face<0?1:-1;
    g.save();
    for(let i=0;i<3;i++) {
      const beat=(t*3+i/3)%1,x=p.x+back*(8+beat*26),y=p.z-4-i*9;
      g.globalAlpha=.85*(1-beat);
      box(back>0?x:x-14,y,14,2,i%2?pale:teal);
    }
    g.restore();
  };

  // ---- What happens in a moment ----
  const shows={'mine':.55,'fire-powder':.6,'ice-charm':1.1,'thunder-charm':.55,'repair-order':.9,'reinforce-order':.8,'haste-charm':.6,leave:.6};
  const lists=new WeakMap();
  function burst(view,look,e,radius=0) {
    let list=lists.get(view);
    if(!list)lists.set(view,list=[]);
    if(list.length<16)list.push({look,x:e.x,y:e.y,radius,at:null});
  }
  looks.events['mine-burst']=(view,e)=>burst(view,'mine',e,VK.supplies.mine.radius);
  looks.events['relief-left']=(view,e)=>burst(view,'leave',e,30);
  looks.events.supply=(view,e)=>{
    // A mine just laid shows itself; its burst is for later.
    if(e.item!=='mine')burst(view,e.item,e,VK.supplies[e.item].radius);
  };
  // The paper charm that falls before its spell: yellow with a red seal script.
  function charm(g,x,y,f) {
    if(f>.45)return;
    const {box}=pen(g),top=y-90+f*150;
    box(x-7,top-1,14,28,ink);box(x-6,top,12,26,'#f4d35e');box(x-6,top,12,3,'#c2361c');
    for(const [a,b,w] of [[-3,6,6],[-1,9,2],[-4,13,8],[-2,17,4],[-3,21,6]])box(x+a,top+b,w,2,'#b02a18');
  }
  function paintBurst({g},p) {
    const {f,look,radius:r,x,y}=p.u,{box,glow,line}=pen(g);
    g.save();g.globalAlpha=1-f*f;
    if(look==='mine'||look==='fire-powder') {
      const out=r*(.3+.7*Math.sqrt(f));
      glow(x,y-10,out,'#ffb04ad0');
      ring(g,x,y,out,out,'#ffe2a0',3);
      for(let i=0;i<16;i++) {
        const a=i/16*tau,d=out*(.5+(i%3)*.2);
        box(x+Math.cos(a)*d,y+Math.sin(a)*d-40*f*(1-f)*(1+i%2),4,4,['#ffe08a','#ff8c2a','#3d3a46'][i%3]);
      }
    } else if(look==='ice-charm') {
      const out=r*Math.min(1,f*3);
      glow(x,y,out,'#9fe8ff70');ring(g,x,y,out,out,'#e8fbff',3);ring(g,x,y,out*.8,out*.8,'#6fc9e8',2);
      for(let i=0;i<18;i++) {
        const a=i/18*tau,d=out*(i%2?.95:.6),u=x+Math.cos(a)*d,v=y+Math.sin(a)*d,h=10+(i%3)*6;
        line(u,v,u,v-h,'#6fc9e8',5);line(u,v,u,v-h,'#e8fbff',2);
      }
      charm(g,x,y,f);
    } else if(look==='thunder-charm') {
      glow(x,y,r*(1+f),'#fff2a8a0');ring(g,x,y,r*(.6+.6*f),r*(.6+.6*f),'#fff6cf',3);
      if(f<.6) {
        let u=x+18,v=y-240;
        for(let i=1;i<=7;i++) {
          const a=i===7?x:x+((i*37+(f*20|0)*13)%29-14),b=y-240+i*240/7;
          line(u,v,a,b,'#e8b23a',8);line(u,v,a,b,'#fffbe0',3);u=a;v=b;
        }
      }
    } else if(look==='repair-order') {
      charm(g,x,y-20,f);
      for(let i=0;i<14;i++)box(x+((i*29)%52)-26,y-((i*17)%90)-f*40,2,6,i%3?teal:pale);
    } else {
      // Soldiers coming or going, and the hero's sudden speed: a teal ring and rising sparks.
      const out=(r||24)*(.4+.8*f);
      ring(g,x,y,out,out*.6,teal,3);ring(g,x,y,out*.8,out*.48,pale,1.5);
      for(let i=0;i<10;i++)box(x+((i*23)%40)-20,y-f*(20+(i*19)%40),2,6,i%3?teal:deep);
    }
    g.restore();
  }

  looks.fields.push((s,layers,onscreen)=>{
    for(const f of s.view.siege.defense.fields) {
      if(!onscreen(f.x,f.y,120))continue;
      if(f.kind==='mine')add(s,layers,paintMine,f.x,f.y,UNDER);
      else if(f.kind==='powder')add(s,layers,paintPowder,f.x,f.y,UNDER).u=f;
      else if(f.kind==='relief')add(s,layers,paintRelief,f.x,f.y);
    }
    const p=s.hero;
    if(p?.haste>0&&!(p.down>0))add(s,layers,paintHaste,p.x,p.y,p.y-1).u=p;
    const list=lists.get(s.view);
    if(!list?.length)return;
    for(let i=list.length-1;i>=0;i--) {
      const b=list[i];
      b.at??=s.t;
      b.f=(s.t-b.at)/shows[b.look];
      if(!(b.f<1)||b.f<0){list.splice(i,1);continue}
      if(onscreen(b.x,b.y,260))add(s,layers,paintBurst,b.x,b.y,b.y+40).u=b;
    }
  });
})();
