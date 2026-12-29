// Đoàn Thị (school 7): finger sword energy. Sheets assets/duke.png and assets/dukefx.png.
// Hero and effects are PixelLab art; only soft glows and a few motes are drawn in code.
// Rules and timing are in `sects` in game.js.
(() => {
  const {addSect,sectKit,sects,gift,pen,art}=VK,{age,fade,stroke,glow,stance,part}=sectKit,tau=2*Math.PI;
  const skills=sects[7].skills;
  // Cells of the effect sheet: left, top, width, height and the pivot that is set on a spot.
  // The beams point east, their pivot at the tip.
  const cells={
    great:[0,64,240,96,228,49],blade:[0,160,192,48,178,24],camellia:[0,208,144,144,72,71],
    gather:[0,352,64,64,31,31],burst:[512,352,64,64,31,31],bolt:[704,352,64,32,52,15],
    blossom:[768,352,24,24,12,12],shock:[800,352,64,96,48,48],ring:[864,352,128,88,63,44],
    trail:[992,352,192,88,160,43]
  };
  // Rows of the hero sheet by heading, and of the shadow twin, its teal copy in the effect sheet.
  const ways=[[2,1],[1,1],[0,1],[1,-1],[2,-1],[4,1],[3,1],[4,-1]];
  // The two fingertips of the strike frame from the hero's feet, by heading, clockwise from east.
  const tips=[[21,-33],[17,-23],[-12,-17],[-17,-23],[-21,-33],[-16,-41],[10,-42],[16,-41]];
  // The fingertip as the blow lands: the strike has lunged the figure ahead by then.
  function finger(x,y,angle) {
    const [u,v]=tips[art.heading(angle)];
    return [x+u+Math.cos(angle)*8,y+v+Math.sin(angle)*5.6];
  }
  function put(g,name,x,y,frame=0,size=1) {
    const [left,top,w,h,u,v]=cells[name];
    g.save();g.translate(x,y);g.scale(size,size);
    art.stamp(g,'dukefx',left+Math.floor(frame)*w,top,w,h,u,v,0,0);
    g.restore();
  }
  // A beam that leaves (x, y) toward `angle`, its tip `head` units out. Only what has left the
  // finger is drawn: the columns of the cell from `back` pixels behind the tip.
  function shoot(g,name,frame,x,y,angle,head,back,wide,high) {
    const [left,top,w,h,u,v]=cells[name],show=Math.max(1,Math.min(back,Math.round(head/wide/.75)));
    g.save();g.translate(x+Math.cos(angle)*head,y+Math.sin(angle)*head);g.rotate(angle);g.scale(wide,high);
    art.stamp(g,'dukefx',left+frame*w+u-show,top,Math.min(w-u+show,show+10),h,show,v,0,0);
    g.restore();
  }
  // From the fingertip to the body of whoever stands at full reach: [x, y, angle, length].
  function path(e,heading,lift) {
    const [x,y]=finger(e.x,e.y,heading);
    const u=e.x+Math.cos(e.angle)*e.reach-x,v=e.y+Math.sin(e.angle)*e.reach-lift-y;
    return [x,y,Math.atan2(v,u),Math.hypot(u,v)];
  }
  const chest=f=>f.y-(f.boss?28:14);
  function burst(g,x,y,own,size,each=.06) {
    if(own>=0&&own<each*3)put(g,'burst',x,y,own/each,size);
  }
  // The heading of each hero's latest beam cast: the figure keeps it through all six blows.
  const aims=new Map();

  function ground(g,t,e) {
    const a=age(t,e);
    if(e.type==='cast'&&e.k===4) {
      // A ring of camellias opens on the spot.
      const open=Math.min(1,a/.14);
      g.globalAlpha=fade(t,e,.25);glow(g,e.tx,e.ty,e.area,'#ff5a4a50');
      g.beginPath();g.ellipse(e.tx,e.ty,50*open,36*open,0,0,tau);g.clip();put(g,'ring',e.tx,e.ty);
    } else if(e.type==='blow'&&e.k===2) {
      // The wake torn into the ground along the lane.
      const head=e.reach*Math.min(1,.4+a/.09),[left,top,w,h,u,v]=cells.trail,show=Math.min(u,Math.round((head-30)/.75));
      g.globalAlpha=fade(t,e,.35);glow(g,e.x+Math.cos(e.angle)*head*.6,e.y+Math.sin(e.angle)*head*.6,70,'#ffd45a60');
      g.translate(e.x,e.y);g.rotate(e.angle);
      art.stamp(g,'dukefx',left+u-show,top,show,h,show,v,head,0);
    }
  }
  function basic(g,e,a) {
    let [x,y]=finger(e.x,e.y,e.angle);
    const c=Math.cos(e.angle),s=Math.sin(e.angle),x1=e.tx,y1=e.ty-14;
    // A foe closer than the finger is struck from just before the chest.
    if((x1-x)*c+(y1-y)*s<14){x=x1-c*14;y=y1-s*14}
    const q=(a-.1)/.07;
    if(q>=0&&q<1) {
      const u=x+(x1-x)*q,v=y+(y1-y)*q;
      glow(g,u,v,13,'#ffd45a90');
      g.save();g.translate(u,v);g.rotate(Math.atan2(y1-y,x1-x));put(g,'bolt',0,0);g.restore();
    }
    burst(g,x,y,a-.1,.5,.04);burst(g,x1,y1,a-.17,.5);
  }
  // Energy gathers at the fingers before the first beam.
  function charge(g,e,a) {
    const wait=skills[e.k].delay;
    aims.set(e.id,e.angle);
    if(a>=wait)return;
    const [x,y]=finger(e.x,e.y,e.angle),q=a/wait,big=e.k===2;
    glow(g,x,y,big?14+26*q:12,'#ffe08ab0');
    put(g,'gather',x,y,Math.floor(a*24)%8,big?q<.4?.5:q<.75?.75:1:.5);
    if(big) {
      g.fillStyle='#fff6c0';
      for(let n=0;n<8;n++) {
        const far=(1-(q*2.2+n*.37)%1)*46,b=n*tau/8+q;
        g.fillRect(x+Math.cos(b)*far-1,y+Math.sin(b)*far*.8-1,2,2);
      }
    }
  }
  // One of the six meridian swords: it leaves the finger at this blow's angle and breaks to shards.
  function meridian(g,e,a) {
    const heading=aims.get(e.id)??e.angle,[x,y,way,long]=path(e,heading,16);
    const frame=a<.14?0:1+Math.floor((a-.14)/.055);
    if(frame<6) {
      if(a<.14){glow(g,x+Math.cos(way)*long,y+Math.sin(way)*long,20,'#ffd45a90');glow(g,x+Math.cos(way)*long*.55,y+Math.sin(way)*long*.55,26,'#3fe0b038')}
      shoot(g,'blade',frame,x,y,way,long*Math.min(1,.5+a/.06),168,Math.max(1,long/126),1.1);
    }
    if(a<.15){glow(g,x,y,16,'#fff2b0c0');burst(g,x,y,a,.5,.05)}
    for(const f of e.struck)burst(g,f.x,chest(f),a,e.n===5?1:.6);
  }
  // The one great sword, as wide as its lane, with a shock front ahead of it.
  function heaven(g,e,a) {
    const heading=aims.get(e.id)??e.angle,[x,y,way,long]=path(e,heading,16),c=Math.cos(way),s=Math.sin(way);
    const head=long*Math.min(1,.35+a/.09),wide=long/114;
    const frame=a<.18?0:1+Math.floor((a-.18)/.075);
    if(frame<5) {
      if(a<.3){g.globalAlpha=Math.min(1,(.3-a)/.1);for(const q of [.3,.6,.95])glow(g,x+c*head*q,y+s*head*q,44,'#ffd45a80');g.globalAlpha=1}
      shoot(g,'great',frame,x,y,way,head,frame?168:154,wide,1.45);
    }
    if(a<.24) {
      const far=head-6+Math.max(0,a-.07)*40;
      g.save();g.globalAlpha=a<.16?1:.6;g.translate(x+c*far,y+s*far);g.rotate(way);put(g,'shock',0,0);g.restore();
    }
    if(a<.18){glow(g,x,y,30,'#fffbe0d0');burst(g,x,y,a,1)}
    // Those struck are flung back: the flash follows them to where they land.
    const push=skills[2].push;
    for(const f of e.struck) {
      burst(g,f.x,chest(f),a,f.boss?.75:.5,.07);
      if(!f.boss)for(const n of [1,2])burst(g,f.x+Math.cos(e.angle)*push*n/2,chest(f)+Math.sin(e.angle)*push*n/2,a-n*.07,.5);
    }
  }
  function draw(g,t,e) {
    const a=age(t,e);
    if(e.type==='cast') {
      if(e.k<0)basic(g,e,a);else if(e.k===0||e.k===2)charge(g,e,a);
    } else if(e.type==='blow') {
      if(e.k===0)meridian(g,e,a);
      else if(e.k===2)heaven(g,e,a);
      else if(e.k===4) {
        // The camellia bursts where the shadow strikes.
        // A step past the middle of the spot, so that the shadow stays in sight.
        if(a<.42)put(g,'camellia',e.x+Math.cos(e.angle)*8,e.y-18+Math.sin(e.angle)*6,a/.06);
        for(const f of e.struck)burst(g,f.x,chest(f),a-.05,.6);
      }
    } else if(e.type==='charge') {
      // A blossom opens as a shadow is stored, and scatters as one is spent.
      const b=t*2.4+(e.gain?e.n-1:e.n)*tau/3,x=e.x+Math.cos(b)*24,y=e.y-16+Math.sin(b)*8;
      if(a<.4) {
        if(e.gain) {
          glow(g,x,y,16,'#ffd45ac0');burst(g,x,y,a,.5);
          put(g,'blossom',x,y,0,a<.1?1.4:a<.2?1.2:1);
        } else put(g,'camellia',x,y,3+a/.14,.5);
      }
    }
  }
  // The shadow of the hero steps out beside the target and strikes.
  function pieces(g,t,e) {
    if(e.type!=='cast'||e.k!==4)return [];
    const a=age(t,e),f=Math.max(0,Math.min(.99,(a-skills[4].delay+.12)/.32));
    const lunge=f<.22?-4*Math.sin(f/.22*Math.PI/2):f<.36?-4+12*(f-.22)/.14:f<.7?8:8-6*(f-.7)/.3;
    const x=e.tx-Math.cos(e.angle)*(42-lunge),y=e.ty-Math.sin(e.angle)*(32-lunge*.7);
    const beat=[.22,.3,.5,.76,.9].findIndex(end=>f<end),column=beat<0?5:beat,[row,flip]=ways[art.heading(e.angle)];
    return [{y,draw() {
      g.save();g.globalAlpha=Math.min(1,a*10)*fade(t,e,.2);
      glow(g,x,y-22,32,'#2fd8b070');
      art.stamp(g,'dukefx',column*57,448+row*70,57,70,27,64,x,y,flip<0?1:0);
      g.restore();
    }}];
  }
  // One camellia circles him for each stored shadow.
  function buffs(g,t,x,y,u,front) {
    if(u.school!==7||!(u.shade>0))return;
    for(let n=0;n<u.shade;n++) {
      const a=t*2.4+n*tau/3;
      if(Math.sin(a)>=0!==front)continue;
      const u0=x+Math.cos(a)*24,v=y-16+Math.sin(a)*8;
      glow(g,u0,v,11,'#ff8a7080');put(g,'blossom',u0,v);
    }
  }
  // While the light gathers for the great sword he draws his hand back.
  function pose(t,u,effects) {
    const e=effects.findLast(e=>e.type==='cast');
    if(e?.k===2&&t-e.start<skills[2].delay-.12)return {angle:e.angle,f:t-e.start<.1?.05:.25};
    return stance(t,u,effects);
  }
  addSect('duke',{
    // Rows S, SE, E, N, NW. The strike is the bare arm thrust out with two fingers; the fan stays low.
    hero:{size:[1254,450],cell:[57,70],foot:[27,64],run:[8,8,8,8,8],idle:8,go:8,strike:16,
      ways,portrait:[0,350,100,450],height:46},
    fx:{size:[1200,798]},
    gear:{name:['Quạt Ngọc','Jade fan'],icon(g) {
      // The hero's dark wooden fan, half open, with gold along the rim and a jade pendant.
      const {poly,line,glow,box}=pen(g);
      glow(16,16,19,'#2a9a6a');poly([15,26,2,14,8,6,16,4,24,6,30,14],'#140806');
      poly([15,24,4,14,9,8,16,6,23,8,28,14],'#5a2a1e');
      for(const [x,y] of [[6,13],[11,8],[16,6],[21,8],[26,13]])line(15,25,x,y,'#8a4a2c');
      line(4,13,9,7,'#f6bf35');line(9,7,16,5,'#f6bf35');line(16,5,23,7,'#f6bf35');line(23,7,28,13,'#f6bf35');
      box(13,24,5,4,'#ffd87a');box(18,26,3,3,'#6fe0ac');line(20,28,22,31,'#d0021b');
    }},
    words:[
      (r,s)=>['Phóng liên tiếp '+s.hits+' đạo kiếm khí, xuyên mọi kẻ địch trên đường. Trúng địch thì tích 1 Sơ Ảnh.','Fire '+s.hits+' sword beams one after another, piercing everyone on the way. A hit stores 1 Sparse Shadow.'],
      r=>{const v=gift.duanSword(r);return ['Công +'+part(v.atk)+', chí mạng +'+v.crit+'%.','Attack +'+part(v.atk)+', critical chance +'+v.crit+'%.']},
      (r,s)=>['Một kiếm khí khổng lồ xuyên cả hàng địch và đẩy lùi chúng. Trúng địch thì tích 1 Sơ Ảnh. Quỷ Vương không bị đẩy lùi.','One huge beam pierces the whole line and pushes foes back. A hit stores 1 Sparse Shadow. The Oni King is not pushed.'],
      (r,s)=>['Đòn thường trúng địch có '+part(s.chance)+' cơ hội tích 1 Sơ Ảnh.','A basic attack that hits has a '+part(s.chance)+' chance to store 1 Sparse Shadow.'],
      (r,s,hero)=>['Tiêu 1 Sơ Ảnh: bóng của bạn hiện ra đánh vào mục tiêu. Tích tối đa '+skills[4].store+', đang có '+(hero.shade||0)+'.','Spend 1 Sparse Shadow: a shadow of you strikes at the target. Stores up to '+skills[4].store+', you hold '+(hero.shade||0)+'.']
    ],
    basic:.4,lasts:[.8,0,.6,0,.7],after:{blow:.75,charge:.45},
    ground,draw,pieces,buffs,pose
  });
})();
