// Nga Mi (school 8): sword and lotus palm. Sheets assets/lotus.png and assets/lotusfx.png.
// Both sheets are PixelLab art; her strike is an open palm, the sword low at her side. Only the soft
// glows and one ring of light are drawn in code. Rules and timing are in `sects` in game.js.
(() => {
  const {addSect,sectKit,sects,gift,pen,art}=VK,{age,fade,ring,glow,part}=sectKit,tau=2*Math.PI;
  const skills=sects[8].skills,at=(k,n)=>skills[k].delay+n*skills[k].every,last=k=>at(k,skills[k].hits-1);
  const gold='#ffdf8a';
  // A picture starts one game step after its rule, so bursts and thrusts are drawn that much early.
  const lead=.04;
  const clamp=n=>Math.max(0,Math.min(1,n));
  // Pieces of lotusfx.png: [left, top, width, height, pivot x, pivot y, frames].
  const parts={
    // The wave of petals and frost: two frames rising, then the full burst, then it scatters.
    wave:[0,64,208,152,104,140,9],side:[0,216,104,76,52,70,9],
    pop:[1040,292,64,64,32,32,5],seat:[1360,292,64,40,32,20,4],
    lotus:[0,292,168,116,84,58,4],petal:[672,292,24,24,12,12,8],
    bud:[880,292,48,48,24,24,1],halo:[944,292,32,32,16,16,1],jian:[992,292,32,64,15,60,1],
    circle:[0,408,256,176,128,88,6],
    // The wheel of light: four frames unfolding, four turning.
    wheel:[0,584,128,128,64,64,8]
  };
  // One cell with its pivot on (x, y), `size` times as large as it was drawn.
  function piece(g,name,frame,x,y,size=1,flip=false) {
    const [left,top,w,h,u,v,n]=parts[name],k=Math.max(0,Math.min(n-1,Math.floor(frame)));
    g.save();g.translate(x,y);g.scale(flip?-size:size,size);art.stamp(g,'lotusfx',left+k*w,top,w,h,u,v,0,0);g.restore();
  }
  // A number from 0 to 1 that stays the same for the same `n`.
  const chance=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};

  // k0: the frame of a wave `own` seconds after its blow; the full burst is on screen as it lands.
  const surge=own=>own<-.07||own>=.33?-1:own<-.035?0:own<0?1:own<.05?2:3+Math.floor((own-.05)/.047);
  // The great lotus is drawn for the area without ranks.
  const widen=e=>(e.area||skills[0].area)/skills[0].area;
  // k4: the swords rest close around her, and drive out to the full reach at every blow.
  const rest=28,drive=.09,hold=.03;
  function swing(a,reach) {
    for(let n=0;n<skills[4].hits;n++) {
      const own=a-at(4,n)+lead,after=n<skills[4].hits-1?.11:9;
      if(own<-drive||own>=after)continue;
      if(own<0){const q=1+own/drive;return {r:rest+(reach-rest)*q*(2-q),out:true,own}}
      if(own<hold||n===skills[4].hits-1)return {r:reach,out:false,own};
      const q=(own-hold)/(after-hold);
      return {r:reach-(reach-rest)*q,out:false,own};
    }
    return {r:rest*clamp(a/.16),out:false,own:-1};
  }

  // Marks on the ground, under the characters.
  function ground(g,t,e) {
    if(e.type!=='cast')return;
    const a=age(t,e);
    if(e.k===0) {
      const size=widen(e),show=fade(t,e,.25);
      g.globalAlpha=show;
      glow(g,e.tx,e.ty,e.area*1.2*clamp(a*8),'#ff7fb860');
      piece(g,'lotus',a/.05,e.tx,e.ty,size);
      for(let n=0;n<skills[0].hits;n++) {
        const own=a-at(0,n)+lead;
        if(own<0||own>=.16)continue;
        g.globalAlpha=(1-own/.16)*show;glow(g,e.tx,e.ty,e.area*.9,'#fff2d0d0');
      }
    } else if(e.k===2) {
      // The light goes out to everyone it reaches, petals riding on its edge.
      const q=clamp(a/.6),r=e.reach*q*(2-q);
      g.globalAlpha=(1-q)*.8;ring(g,e.x,e.y,r,r*.72,gold,3);
      g.globalAlpha=fade(t,e,.35);
      glow(g,e.x,e.y,56,'#ffdf8a60');
      for(let n=0;n<12;n++) {
        const b=n*tau/12;
        piece(g,'petal',n%4,e.x+Math.cos(b)*r,e.y+Math.sin(b)*r*.72,1,n%2>0);
      }
    } else if(e.k===4) {
      // Pale light lying under everyone, gone soon after the last blow.
      const open=clamp(a*5),show=clamp((last(4)+.24-a)/.2),size=e.reach/96;
      g.globalAlpha=show*.55;
      glow(g,e.x,e.y,e.reach*open,'#ffdf8a30');
      g.save();g.beginPath();g.ellipse(e.x,e.y,Math.max(0,e.reach*1.1*open),Math.max(0,e.reach*.76*open),0,0,tau);
      if(open<1)g.clip();
      piece(g,'circle',(a*14)%6,e.x,e.y,size);
      g.restore();
      for(let n=0;n<skills[4].hits;n++) {
        const own=a-at(4,n)+lead;
        if(own<0||own>=.18)continue;
        g.globalAlpha=(1-own/.18)*show*.55;
        glow(g,e.x,e.y,e.reach,'#ffe9b050');
        const r=e.reach*(.92+own);ring(g,e.x,e.y,r,r*.72,gold,1.5);
      }
    }
  }
  // Things that stand or fly among the characters: each has its own depth `y`.
  function pieces(g,t,e) {
    const list=[],a=age(t,e);
    const put=(y,draw)=>list.push({y,draw(){g.save();draw();g.restore()}});
    if(e.type!=='cast')return list;
    if(e.k===0) {
      const size=widen(e),x=e.tx,y=e.ty;
      for(let n=0;n<skills[0].hits;n++) {
        const own=a-at(0,n)+lead,frame=surge(own),big=n===skills[0].hits-1;
        // The wave from the heart of the blossom stands behind whoever is in the circle.
        if(frame>=0)put(y-e.area*.75,()=>{
          if(own>=0&&own<.12)glow(g,x,y-18,54*size,'#ffd6e8a0');
          piece(g,'wave',frame,x,y+6,size*(big?1.2:1),n%2>0);
        });
        // Smaller ones leap from its petals, a moment later.
        const late=surge(own-.025);
        if(late<0)continue;
        for(let i=0;i<3;i++) {
          const b=i*tau/3+n*1.05+.5,px=x+Math.cos(b)*e.area*.95,py=y+Math.sin(b)*e.area*.65;
          put(py,()=>piece(g,'side',late,px,py+3,big?1.15:1,(i+n)%2>0));
        }
      }
    } else if(e.k===4) {
      const {r,out,own}=swing(a,e.reach),show=Math.min(clamp(a*10),fade(t,e,.22));
      for(let i=0;i<8;i++) {
        const b=i*tau/8+a*1.6,c=Math.cos(b),s=Math.sin(b)*.7,lift=8+Math.sin(t*7+i*2)*1.5;
        const x=e.x+c*r,y=e.y+s*r;
        put(y+1,()=>{
          g.globalAlpha=show;
          // Two fading copies follow a sword on its way out.
          if(out)for(let n=2;n>0;n--) {
            const back=Math.max(rest,r-n*15);
            g.globalAlpha=show*(n>1?.2:.42);piece(g,'jian',0,e.x+c*back,e.y+s*back-lift);
          }
          g.globalAlpha=show;
          glow(g,x,y-lift-24,24,'#ffc46a90');glow(g,x,y-lift-24,13,'#ff9fcac0');
          piece(g,'jian',0,x,y-lift);
          if(own>=0&&own<.1) {
            g.globalAlpha=show*(1-own/.1);glow(g,x,y-lift,16,'#fff2c0f0');
            piece(g,'petal',i%4,x+c*9,y+s*9-lift,1,c<0);
          }
        });
      }
    }
    return list;
  }
  function draw(g,t,e) {
    const a=age(t,e);
    if(e.type==='cast'&&e.k<0) {
      // A lotus gathers in her open palm, flies, and bursts into petals.
      const leave=.05,land=.14;
      const x0=e.x+Math.cos(e.angle)*15,y0=e.y-23+Math.sin(e.angle)*9,x1=e.tx,y1=e.ty-15;
      if(a<land) {
        const q=clamp((a-leave)/(land-leave)),x=x0+(x1-x0)*q,y=y0+(y1-y0)*q;
        glow(g,x,y,18,'#ffdf8ab0');
        for(let n=1;n<4;n++) {
          const p=q-n*.17;
          if(p>0)piece(g,'petal',n%4,x0+(x1-x0)*p,y0+(y1-y0)*p+Math.sin(n*9+a*30)*3,.75,n%2>0);
        }
        piece(g,'bud',0,x,y,a<leave*.5?.75:1);
      } else {
        const own=a-land;
        g.globalAlpha=1-clamp(own/.12);glow(g,x1,y1,26,'#ffe6f4e0');g.globalAlpha=1;
        piece(g,'pop',own/.048,x1,y1);
      }
    } else if(e.type==='cast'&&e.k===0) {
      // Petals and frost that the waves threw up sink back down.
      for(let i=0;i<24;i++) {
        const own=a-at(0,i%3)-.07,life=.34+chance(i)*.2;
        if(own<0||own>life)continue;
        const q=own/life,b=chance(i+40)*tau,r=e.area*(.3+.8*chance(i+7))*(.45+.55*q);
        const high=(30+55*chance(i+13))*(q<.4?1-(1-q/.4)**2:1-.55*(q-.4)/.6);
        g.globalAlpha=clamp((1-q)*3);
        piece(g,'petal',i%8,e.tx+Math.cos(b)*r+Math.sin(own*14+i)*3,e.ty+Math.sin(b)*r*.6-high,1,chance(i+3)<.5);
      }
    } else if(e.type==='blow'&&e.k===4&&e.struck.length) {
      // Petals burst on those the swords reached, and their light heals her.
      if(a<.18)for(const f of e.struck)piece(g,'pop',1+a/.06,f.x,f.y-(f.boss?26:14));
      g.globalAlpha=fade(t,e,e.duration);
      glow(g,e.x,e.y-20,32,'#ffe2a080');
      for(let i=0;i<4;i++)piece(g,'petal',i,e.x+(i-1.5)*9,e.y-8-a*70-chance(i+e.n)*18,.75,i%2>0);
    }
  }
  // Buddha light on a hero: at the cast a wheel unfolds behind the one who calls it; while it lasts,
  // a ring of lotus underfoot and a small halo behind the head.
  function buffs(g,t,x,y,u,front) {
    if(front||!(u.halo>0)||!(u.hp>0))return;
    const lit=Math.min(1,u.halo),since=skills[2].time-u.halo;
    if(u.school===8&&since<1.4) {
      const show=clamp((1.4-since)/.4);
      g.globalAlpha=show;glow(g,x,y-30,66,'#ffdf8a90');
      g.globalAlpha=show*.95;piece(g,'wheel',since<.16?since/.04:4+Math.floor(since*12)%4,x,y-31);
    }
    g.globalAlpha=lit*.6;glow(g,x,y,30,'#ffdf8a50');
    g.globalAlpha=lit*.85;piece(g,'seat',Math.floor(t*3)%4,x,y+1);
    g.globalAlpha=lit*.45;glow(g,x,y-41,15,'#ffdf8a80');
    g.globalAlpha=lit*.85;piece(g,'halo',0,x,y-41);
    g.globalAlpha=1;
  }
  addSect('lotus',{
    hero:{size:[1738,450],cell:[79,70],foot:[39,64],run:[8,8,8,8,8],idle:8,go:8,strike:16,
      ways:[[2,1],[1,1],[0,1],[1,-1],[2,-1],[4,1],[3,1],[4,-1]],portrait:[0,350,100,450],height:46},
    fx:{size:[1872,712]},
    gear:{name:['Kiếm','Sword'],icon(g) {
      const {line,glow,box}=pen(g);
      glow(16,16,19,'#e06a9c');line(11,21,26,6,'#3a1428',5);line(12,20,26,6,'#f4ecff',3);
      line(7,19,15,27,'#ffd87a',3);line(5,28,10,23,'#8a2a52',3);box(3,27,4,4,'#ff9fca');
    }},
    words:[
      (r,s)=>['Đóa sen lớn nở dưới mục tiêu, cánh sen và mảnh sương đánh '+s.hits+' lần vào mọi kẻ địch trong vùng.','A great lotus opens under the target; its petals and frost shards strike everyone in the circle '+s.hits+' times.'],
      r=>{const v=gift.allBuddhas(r);return ['Công +'+part(v.atk)+', chí mạng +'+v.crit+'%.','Attack +'+part(v.atk)+', critical chance +'+v.crit+'%.']},
      (r,s)=>['Trong '+s.time+' giây, bạn và đồng đội ở gần thêm '+part(gift.halo(r))+' công và hồi '+part(gift.haloMend(r))+' sinh lực mỗi giây.','For '+s.time+' seconds you and allies nearby gain '+part(gift.halo(r))+' attack and recover '+part(gift.haloMend(r))+' health each second.'],
      r=>{const v=gift.underLeaves(r);return ['Tầm đánh và vùng đánh của chiêu chủ động Nga Mi +'+part(v.span)+'.','Reach and area of active Emei skills +'+part(v.span)+'.']},
      (r,s)=>['Kiếm ảnh xoay quanh người, đánh '+s.hits+' lần. Mỗi lần trúng địch hồi '+part(s.heal)+' sinh lực.','Sword shadows circle you and strike '+s.hits+' times. Each blow that hits heals you '+part(s.heal)+' of your health.']
    ],
    basic:.4,lasts:[last(0)+.55,0,.9,0,last(4)+.35],after:{blow:.4},
    ground,pieces,draw,buffs
  });
})();
