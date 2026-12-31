// Ngũ Độc (school 9): poison palm, flute and snake. Sheets assets/venom.png and assets/venomfx.png.
// Both are PixelLab art; only the soft glows, the thread of the effigy and the zone rings are code.
// Rules and timing are in `sects` in game.js.
(() => {
  const {addSect,sectKit,sects,gift,poison,pen,art,clamp}=VK,{age,fade,ring,glow,part}=sectKit,tau=2*Math.PI;
  const skills=sects[9].skills,green='#9fe04a',purple='#b266e0';
  // Cells of venomfx.png below the icons: [left, top, width, height, pivot x, pivot y, frames].
  const cells={
    ball:[0,64,80,48,58,25,8],mark:[640,64,24,24,12,12,1],moth:[664,64,24,24,12,12,6],
    bubble:[960,64,16,16,8,8,8],drop:[904,64,5,9,2,4,1],loop:[920,64,36,12,18,2,1],
    hit:[0,112,64,64,32,31,5],smoke:[320,112,96,64,48,32,8],snake:[40,176,88,64,68,29,8,128],
    doll:[0,240,48,60,24,58,9],fall:[576,240,48,60,24,58,9],
    palm:[0,320,128,160,64,96,8],print:[1024,320,144,98,70,46,1],
    splash:[0,480,176,112,87,86,7],wave:[0,592,144,224,114,111,8]
  };
  // Frame `n` of a cell with its pivot on (x, y).
  function cell(g,name,n,x,y) {
    // `apart` is the step from frame to frame where only a part of each is shown.
    const [left,top,w,h,u,v,frames,apart=w]=cells[name],k=clamp(Math.floor(n),0,frames-1);
    art.stamp(g,'venomfx',left+k*apart,top,w,h,u,v,x,y);
  }
  // A picture drawn facing east, turned to `a`. One heading west is mirrored so that it stays the right way up.
  function turned(g,name,n,x,y,a,size=1) {
    g.save();g.translate(x,y);g.rotate(a);g.scale(size,Math.cos(a)<-.01?-size:size);cell(g,name,n,0,0);g.restore();
  }
  // Glowing butterflies rise in a spiral from the caster.
  function butterflies(g,t,x,y,a,long) {
    if(a>=long)return;
    g.globalAlpha=Math.min(1,a*8,(long-a)*4);
    for(let i=0;i<3;i++) {
      const turn=i*tau/3+a*4,r=16+a*12,u=x+Math.cos(turn)*r,v=y-20-a*24-i*5+Math.sin(turn)*r*.4;
      glow(g,u,v,9,'#d8ff5050');
      cell(g,'moth',(t*18+i*2)%6,u,v);
    }
    g.globalAlpha=1;
  }
  // k0: one wave of poison wind for each blow, its front near full reach when the blow lands. The crests
  // lie solid under the characters and only thinly over them, so the foes stay in view.
  const gust=skills[0],riders=[[-.8,0,.8],[-.95,-.32,.55]];
  function wind(g,t,e,n,over) {
    const own=age(t,e)-gust.delay-n*gust.every;
    if(own<-.17||own>.3)return;
    const r=e.reach*(own<0?.2+.65*(own+.17)/.17:.85+.17*Math.min(1,own/.16));
    const frame=Math.floor(t*20),show=own<.1?1:clamp((.3-own)/.2,0,1),near=r<e.reach*.5;
    g.save();g.translate(e.x,e.y-10);g.scale(1,.85);g.globalAlpha=show*(over?.28:1);
    if(near) {
      turned(g,'wave',frame%8,Math.cos(e.angle)*r,Math.sin(e.angle)*r,e.angle,.5);
    } else {
      // Three crests side by side close the whole cone; the middle one leads.
      for(const [turn,back,late] of [[-.6,.92,3],[.6,.92,5],[0,1,0]]) {
        g.save();g.rotate(e.angle+turn);g.scale(1,n%2?-1:1);cell(g,'wave',(frame+late)%8,r*back,0);g.restore();
      }
    }
    // Spirit snakes strike ahead of the crest.
    if(over&&!near) {
      g.globalAlpha=show;
      riders[n%2].forEach((turn,i)=>{
        const a=e.angle+turn*Math.min(1,.4+r/e.reach*.6),far=r+(i%2?4:14);
        turned(g,'snake',(frame+i*3)%8,Math.cos(a)*far,Math.sin(a)*far,a);
      });
    }
    g.restore();
  }
  // Where the smoke stays after each of the two waves: [turn from the aim, part of the reach].
  const spots=[[[-.75,.72],[0,.55],[.7,.8],[.05,.95]],[[-.35,.86],[.38,.6],[1,.55],[-1,.5]]];
  const palm=skills[2];
  function ground(g,t,e) {
    const a=age(t,e);
    if(e.type==='cast'&&e.k===0) {
      if(a<gust.delay){g.globalAlpha=Math.min(1,a*12)*.85;cell(g,'smoke',a*14%4,e.x,e.y);g.globalAlpha=1}
      // Smoke lies a moment where each wave has passed, under the crests that follow.
      for(let n=0;n<gust.hits;n++) {
        const own=a-gust.delay-n*gust.every;
        if(own<0||own>1)continue;
        g.globalAlpha=clamp((1-own)/.4,0,1)*.65;
        for(const [turn,far] of spots[n%2]) {
          const s=e.angle+turn;
          cell(g,'smoke',own<.4?own*10%4:3+(own-.4)/.6*5,e.x+Math.cos(s)*e.reach*far,e.y+Math.sin(s)*e.reach*far*.85);
        }
      }
      g.globalAlpha=1;
      for(let n=0;n<gust.hits;n++)wind(g,t,e,n,false);
    } else if(e.type==='cast'&&e.k===2&&a<palm.delay) {
      // The shadow of the falling palm.
      const q=a/palm.delay;
      g.globalAlpha=q;glow(g,e.tx,e.ty,e.area*(.45+.55*q),'#2c0c4ac0');
      ring(g,e.tx,e.ty,e.area,e.area*.72,purple,1.5);
    } else if(e.type==='blow'&&e.k===2) {
      g.globalAlpha=fade(t,e,.5);
      cell(g,'print',0,e.x,e.y);
      // The crown of poison bursts up and falls back to drops.
      g.globalAlpha=1;
      if(a<.36)cell(g,'splash',[0,1,2,3,6,6][Math.floor(a/.06)],e.x,e.y+4);
    } else if(e.type==='effigy') {
      g.globalAlpha=1-a/e.duration;
      for(const [x,y] of [[e.x,e.y],[e.tx,e.ty]])ring(g,x,y,8+a*30,(8+a*30)*.6,purple,2);
    }
  }
  function draw(g,t,e) {
    const a=age(t,e);
    if(e.type==='cast'&&e.k<0) {
      // A ball of poisoned sand flies from the palm and bursts.
      const flight=.12,q=a/flight,x0=e.x+Math.cos(e.angle)*14,y0=e.y-18+Math.sin(e.angle)*10,x1=e.tx,y1=e.ty-14;
      if(q<1)turned(g,'ball',t*24%8,x0+(x1-x0)*q,y0+(y1-y0)*q,Math.atan2(y1-y0,x1-x0));
      else cell(g,'hit',(a-flight)/.2*5,x1,y1);
    } else if(e.type==='cast'&&e.k===0) {
      for(let n=0;n<gust.hits;n++)wind(g,t,e,n,true);
      butterflies(g,t,e.x,e.y,a,.9);
    } else if(e.type==='cast'&&e.k===2) {
      // A great ghostly palm falls, lands with the blow, rests and is gone.
      const q=Math.min(1,a/palm.delay),after=a-palm.delay;
      g.globalAlpha=Math.min(1,a*12)*(after<.1?1:clamp(1-(after-.1)/.25,0,1));
      glow(g,e.tx,e.ty-24-90*(1-q*q),48,'#b266e050');
      cell(g,'palm',t*14%8,e.tx,e.ty-24-90*(1-q*q)+(after>0?Math.min(4,after*60):0));
      butterflies(g,t,e.x,e.y,a,.7);
    } else if(e.type==='cast'&&e.k===3) {
      butterflies(g,t,e.x,e.y,a,.8);
    } else if(e.type==='blow') {
      // A splash of poison on everyone the blow struck, open in the middle so they stay in sight.
      // In a siege the hit burst is that splash, so this one stays off.
      if(!VK.hits&&a<.2)for(const f of e.struck)cell(g,'hit',2+a/.2*3,f.x,f.y-(f.boss?28:14));
    } else if(e.type==='effigy') {
      // Violet smoke where the effigy lands and around the one it stands for.
      g.globalAlpha=fade(t,e,.2);
      cell(g,'smoke',2+a/e.duration*6,e.x,e.y-6);
      cell(g,'smoke',2+a/e.duration*6,e.tx,e.ty-8);
    }
  }
  // The straw effigy of this hero, as `things` last saw it; `foe` ties the thread to its target.
  let doll=null;
  // The picture stands a little further out than the rule's spot, so that its target is not hidden.
  const spot=()=>doll.z.x+(doll.side||0)*18;
  // The straw effigy stands for as long as the rules keep it, and falls apart in its last half second.
  function things(g,t,u) {
    const z=u.effigy;
    if(!z){doll=null;return []}
    const key=z.target+':'+z.x+':'+z.y;
    if(doll?.key!==key)doll={key,hp:null,shake:-9};
    doll.z=z;
    return [{y:z.y,draw() {
      const {y,left}=z,x=spot(),up=skills[3].effigy-left,shake=t-doll.shake;
      g.save();
      // How far the echo carries.
      g.globalAlpha=.3*Math.min(1,left*2);ring(g,x,y,z.radius,z.radius*.72,purple,1);
      g.globalAlpha=1;pen(g).oval(x,y,11,4,'#17101a84');
      if(left<.5) {
        g.globalAlpha=Math.min(1,left*6);
        cell(g,'fall',(.5-left)/.5*9,x,y+1);
      } else {
        const drop=up<.2?(1-up/.2)**2*24:0;
        glow(g,x,y-18,22,shake<.4?'#c060ff90':'#9040d048');
        cell(g,'doll',shake<.4?shake/.4*9:0,x,y+1-drop);
      }
      g.restore();
    }}];
  }
  // A violet thread of light from the effigy to the one it stands for, with pale beads running along it.
  function thread(g,t,x0,y0,x1,y1) {
    const n=Math.max(8,Math.ceil(Math.hypot(x1-x0,y1-y0)/1.5));
    for(let i=0;i<=n;i++) {
      const q=i/n,bead=((q*2-t*2)%1+1)%1<.16,w=bead?3.5:2;
      const x=x0+(x1-x0)*q,y=y0+(y1-y0)*q-Math.sin(q*Math.PI)*(14+Math.sin(t*5+q*9)*2);
      g.fillStyle='#3a1060';g.fillRect(x-w/2-.5,y-w/2+.75,w+1,w);
      g.fillStyle=bead?'#f8eaff':'#cf7cff';g.fillRect(x-w/2,y-w/2,w,w);
    }
  }
  // Poison, the bone-melting mark, the hold and the thread, on a foe whose feet are at (x, y).
  function foe(g,t,x,y,m,h) {
    if(m.venom>0) {
      const seed=(+m.id||0)*.37;
      for(const [side,late] of [[-1,0],[0,.33],[1,.66]]) {
        const q=(t*1.1+late+seed)%1;
        cell(g,'bubble',q<.65?q*8%3:3+(q-.65)/.35*5,x+side*(h*.2+4)+Math.sin(q*7)*1.5,y-h*.2-q*h*.6);
      }
      const d=(t*1.7+seed)%1;
      cell(g,'drop',0,x+Math.sin(seed*5)*4,y-h*.45+d*d*h*.45);
    }
    if(m.held>0) {
      g.globalAlpha=Math.min(1,m.held*4);
      for(const v of [h*.55,h*.24])cell(g,'loop',0,x,y-v);
      g.globalAlpha=1;
    }
    if(doll&&m.id!==undefined&&m.id===doll.z.target) {
      doll.side??=doll.z.x>=x?1:-1;
      // A wound felt here shakes the effigy.
      if(m.hp<doll.hp)doll.shake=t;
      doll.hp=m.hp;
      thread(g,t,spot(),doll.z.y-21,x,y-h*.45);
    }
    if(m.mark>0) {
      // It beats when moving has just hurt its bearer.
      const beat=m.markWait>.3,v=y-h-25+(beat?0:Math.sin(t*4)*1.5);
      if(beat){glow(g,x,v,18,'#d070ffc0');ring(g,x,v,12,12,green,1.5)}
      g.save();g.translate(x,v);if(beat)g.scale(1.4,1.4);cell(g,'mark',0,0,0);g.restore();
    }
  }
  addSect('venom',{
    // Rows south, south-east, east, north, north-east; the western headings are mirrored.
    hero:{size:[1210,440],cell:[55,68],foot:[26,64],run:[7,8,8,7,6],idle:8,go:8,strike:16,
      ways:[[2,1],[1,1],[0,1],[1,-1],[2,-1],[4,-1],[3,1],[4,1]],portrait:[0,340,100,440],height:46},
    fx:{size:[1248,816]},
    gear:{name:['Sáo Độc','Poison flute'],icon(g) {
      const {line,glow,box}=pen(g);
      // A black flute with silver ends.
      glow(16,16,19,'#5a9a28');line(5,26,26,5,'#0a0c10',5);line(5,26,26,5,'#4a5268',3);
      line(5,26,9,22,'#cfe0ea',3);line(22,9,26,5,'#cfe0ea',3);
      for(let n=0;n<4;n++)box(11+n*3,19-n*3,2,2,'#0a0c10');
    }},
    words:[
      (r,s,hero)=>{const tick=part(poison.share*(1+gift.sinews(hero.arts?.venom?.[1]||0).venom));return ['Luồng gió độc phía trước đánh '+s.hits+' lần. Trúng độc '+poison.time+' giây, mỗi giây mất '+tick+' công.','A foul gust ahead strikes '+s.hits+' times. It poisons for '+poison.time+' seconds, '+tick+' of your attack each second.']},
      r=>{const v=gift.sinews(r);return ['Công +'+part(v.atk)+', sát thương độc +'+part(v.venom)+'.','Attack +'+part(v.atk)+', poison damage +'+part(v.venom)+'.']},
      (r,s)=>['Chưởng độc giáng xuống, gây độc và đánh dấu '+s.mark+' giây: cứ di chuyển '+s.markStep+' bước lại mất '+part(s.markShare)+' công, tối đa '+1/s.markWait+' lần mỗi giây.','A poisoned palm falls, poisoning and marking for '+s.mark+' seconds: every '+s.markStep+' units a marked foe moves costs it '+part(s.markShare)+' of your attack, at most '+1/s.markWait+' times a second.'],
      (r,s)=>['Giữ chân một kẻ địch '+s.hold+' giây và dựng hình nhân rơm '+s.effigy+' giây. '+part(gift.echo(r))+' mỗi đòn bạn gây ra quanh hình nhân dội sang kẻ đó. Quỷ Vương không bị giữ chân.','Hold one foe for '+s.hold+' seconds and stand a straw effigy for '+s.effigy+' seconds. '+part(gift.echo(r))+' of every wound you deal near it is felt again by that foe. The Oni King is not held.']
    ],
    basic:.32,lasts:[1.6,0,.75,.8],after:{blow:1.3,effigy:.6},
    ground,draw,foe,things
  });
})();
