// Thúy Yên (school 10): ice and war fan. Sheets assets/frost.png and assets/frostfx.png.
// The effects are PixelLab art in assets/frostfx.png; only soft glows and rings are drawn in code.
// Rules and timing are in `sects` in game.js.
(() => {
  const {addSect,sectKit,sects,gift,pen,art,clamp}=VK,{age,fade,ring,glow,missile,part}=sectKit,tau=2*Math.PI;
  const skills=sects[10].skills;
  // Cells of the sheet: [left, top, width, height, pivot x, pivot y]; frames lie side by side.
  // The crane's pivot is the tip of its beak, so that the beak is the head of the wave.
  const cells={
    crane:[0,64,128,128,123,64],boom:[0,192,128,128,64,64],crystal:[0,320,64,96,32,84],spike:[448,320,40,48,20,42],
    pane:[0,416,48,64,23,58],lines:[336,416,48,64,23,58],vortex:[0,480,80,96,40,90],butterfly:[640,480,32,32,16,16],
    burst:[0,576,64,64,32,32],wheel:[384,576,48,48,24,24],patch:[576,576,96,64,48,31],ice:[672,576,64,48,32,24],
    feet:[736,576,48,32,24,16],flake:[784,576,16,16,8,8]
  };
  // `cut` leaves out that many sprite rows at the foot: ice still coming out of the ground.
  function cell(g,name,frame,x,y,flip,cut=0) {
    const [left,top,w,h,u,v]=cells[name];
    if(h>cut)art.stamp(g,'frostfx',left+frame*w,top,w,h-cut,u,v-cut,x,y,...(flip?[1]:[]));
  }
  // The crane and its wave: seconds from leaving until it reaches the end of its way, and how high it flies.
  const arrives=e=>e.reach/e.pace,high=14;
  const along=(e,far,side=0,up=0)=>[e.x+Math.cos(e.angle)*far-Math.sin(e.angle)*side,e.y-up+Math.sin(e.angle)*far+Math.cos(e.angle)*side];
  // Ice that bursts from the ground behind the crane: [share of the reach, side of the lane, small].
  const spires=[[.17,1,true],[.25,-1,true],[.37,-1],[.5,1],[.57,-1,true],[.64,-1],[.72,1,true],[.78,1],[.92,-1],[.97,1]];
  // One cluster of ice `own` seconds after it broke through: it rises, stands and shatters.
  const stands=.46,shards=.36;
  function cluster(g,name,own,x,y,flip,stay=stands) {
    if(own<0||own>=stay+shards)return;
    if(own<stay) {
      const rise=clamp(own/.08,0,1);
      cell(g,name,0,x,y,flip,Math.round((1-rise*rise*(3-2*rise))*cells[name][5]));
    } else {
      g.save();g.globalAlpha*=clamp((stay+shards-own)/.12,0,1);
      cell(g,name,1+Math.floor((own-stay)/shards*(name==='crystal'?6:5)),x,y,flip);
      g.restore();
    }
  }
  // The spikes that ring her when the ice bursts.
  const around=Array.from({length:12},(_,n)=>(n+.5)*tau/12);
  function ground(g,t,e) {
    const a=age(t,e);
    if(e.type==='cast'&&e.k===2) {
      // Frost under her feet, and a ring that runs out to the allies it hides.
      g.globalAlpha=fade(t,e,.3)*.75;cell(g,'patch',0,e.x,e.y);
      const f=Math.min(1,a/.5);
      g.globalAlpha=1-f;ring(g,e.x,e.y,e.reach*f,e.reach*.72*f,'#eafff8',3);ring(g,e.x,e.y,e.reach*f*.9,e.reach*.65*f,'#62d8c4',2);
    } else if(e.type==='blow'&&e.k===0) {
      // A path of ice freezes on the ground as the crane passes over.
      for(const [n,at] of [.16,.32,.48,.64,.8,.95].entries()) {
        const far=e.reach*at,own=a-far/e.pace;
        if(own<0)continue;
        g.globalAlpha=Math.min(1,own*12)*fade(t,e,.4)*.55;
        const [x,y]=along(e,far,n%2?5:-5);cell(g,'patch',0,x,y,n%3===1);
      }
      if(a<arrives(e)){const [x,y]=along(e,e.pace*a);g.globalAlpha=1;glow(g,x,y,42,'#8ff0dc80')}
    } else if(e.type==='shatter') {
      g.globalAlpha=fade(t,e,.3);glow(g,e.x,e.y,e.radius*1.25,'#a8f4e490');
      g.save();g.translate(e.x,e.y);g.scale(2,2);g.globalAlpha=fade(t,e,.3)*.6;cell(g,'patch',0,0,0);g.restore();
      // A flat shock of shards out to the edge of the burst.
      if(a<.36){g.globalAlpha=1;g.translate(e.x,e.y);g.scale(e.radius/48,e.radius/48*.72);cell(g,'boom',1+Math.floor(a/.36*6),0,0)}
    }
  }
  function draw(g,t,e) {
    const a=age(t,e);
    if(e.type==='cast'&&e.k<0) {
      // A small whirl of snow from the fan, which bursts on the foe.
      missile(g,t,e,.12,(x,y,way)=>{
        glow(g,x,y,16,'#8ff0dc90');
        for(let n=1;n<=3;n++){g.globalAlpha=1-n*.25;cell(g,'flake',n%2,x-Math.cos(way)*n*10+Math.sin(way)*(n%2?5:-5),y-Math.sin(way)*n*10-Math.cos(way)*(n%2?5:-5))}
        g.globalAlpha=1;cell(g,'wheel',Math.floor(a*48)%4,x,y);
      });
      if(a>=.12){g.globalAlpha=fade(t,e,.08);cell(g,'burst',Math.min(5,Math.floor((a-.12)/.2*6)),e.tx,e.ty-14)}
    } else if(e.type==='cast'&&e.k===0&&a<skills[0].delay) {
      // The snow gathers at the fan before the crane leaves it.
      const x=e.x+Math.cos(e.angle)*14,y=e.y-18+Math.sin(e.angle)*10;
      glow(g,x,y,10+a*110,'#c8fff0c0');cell(g,'wheel',Math.floor(a*40)%4,x,y);
    } else if(e.type==='cast'&&e.k===2) {
      // She goes up in a swirl of snow.
      g.globalAlpha=Math.min(1,a*10)*fade(t,e,.3);cell(g,'vortex',Math.floor(a*18)%8,e.x,e.y+4);
    } else if(e.type==='blow'&&e.k===0) {
      const head=Math.min(e.reach,e.pace*a),end=arrives(e),frame=Math.floor(a*20)%8;
      // Snow left in the air behind her.
      for(let n=0;n<14;n++) {
        const far=(n+.5)/14*e.reach,own=a-far/e.pace;
        if(own<0||own>.45)continue;
        const [x,y]=along(e,far,Math.sin(n*2.4)*e.lane,high+Math.cos(n*3.7)*9-own*22);
        g.globalAlpha=1-own/.45;cell(g,'flake',n%2,x,y);
      }
      if(a<end+.09) {
        const [x,y]=along(e,head,0,high);
        g.save();g.translate(x,y);g.rotate(e.angle);
        // It comes out of the fan: nothing of it shows behind the hero.
        g.beginPath();g.rect(14-head,-70,head+18,140);g.clip();
        // Its wings are as wide as the lane that it strikes.
        g.scale(.75,.75);
        const show=clamp((end+.09-a)/.09,0,1);
        g.globalAlpha=show;glow(g,-30,0,46,'#d8fff480');
        // An after-image for speed, then the bird itself.
        g.globalAlpha=show*.35;cell(g,'crane',(frame+6)%8,-28,0);
        g.globalAlpha=show;cell(g,'crane',frame,0,0);
        g.restore();
      }
      const own=a-end;
      if(own>=0&&own<.42) {
        const [x,y]=along(e,e.reach-14,0,high);
        g.globalAlpha=clamp((.42-own)*5,0,1)*.9;cell(g,'boom',1+Math.floor(own/.42*6),x,y);
      }
    } else if(e.type==='shatter') {
      g.globalAlpha=1;
      if(a<.2)cell(g,'burst',Math.floor(a/.2*6),e.x,e.y-20);
    }
  }
  // The ice stands among the characters, so nearer ones hide it and it hides those behind.
  function pieces(g,t,e) {
    const a=age(t,e),list=[];
    const put=(y,draw)=>list.push({y,draw(){g.save();draw();g.restore()}});
    if(e.type==='blow'&&e.k===0) {
      for(const [n,[at,side,small]] of spires.entries()) {
        const far=e.reach*at,own=a-far/e.pace;
        if(own<0)continue;
        // Tall ice on the near side would hide the foes on the lane, so it stays low there.
        const low=small||Math.cos(e.angle)*side>.6,[x,y]=along(e,far,side*e.lane*(small?.8:1.1));
        put(y,()=>{
          cluster(g,low?'spike':'crystal',own,x,y,n%2>0);
          if(!low&&own<.2){g.globalAlpha=.9;cell(g,'burst',Math.floor(own/.2*6),x,y-8)}
        });
      }
    } else if(e.type==='shatter') {
      for(const [n,b] of around.entries()) {
        const x=e.x+Math.cos(b)*e.radius*.93,y=e.y+Math.sin(b)*e.radius*.68;
        put(y,()=>cluster(g,'spike',a-n%2*.03,x,y,Math.cos(b)<0,.24));
      }
      // Taller ice behind her, where it cannot hide her.
      for(const b of [-2.3,-1.57,-.84]) {
        const x=e.x+Math.cos(b)*e.radius*.72,y=e.y+Math.sin(b)*e.radius*.55;
        put(y,()=>cluster(g,'crystal',a-.04,x,y,b<-1.6,.22));
      }
    }
    return list;
  }
  // Frozen in a block of clear ice that cracks as it ends, or slowed with frost at the feet.
  const cracks=.3;
  function foe(g,t,x,y,m,h) {
    if(m.frozen>0) {
      const frame=m.frozen<cracks?Math.min(6,1+Math.floor((cracks-m.frozen)/cracks*6)):0;
      // A small foe gets a lower block: rows are left out of its middle.
      const cut=clamp(Math.round(57-(h+10)/.75),0,20),up=30-(cut>>1),down=up+cut;
      for(const [name,alpha] of [['pane',.42],['lines',.95]]) {
        const [left,top,w,tall,u,v]=cells[name],sx=left+frame*w;
        g.globalAlpha=alpha;
        art.stamp(g,'frostfx',sx,top,w,up,u,v-down+up,x,y+2);
        art.stamp(g,'frostfx',sx,top+down,w,tall-down,u,v-down,x,y+2);
      }
      g.globalAlpha=1;
    } else if(m.slow>0) {
      cell(g,'feet',0,x,y+1);
      const b=t*3+x;
      cell(g,'flake',1,x+Math.cos(b)*11,y-5+Math.sin(b)*3);
    }
  }
  // Round a hidden hero: a ring of ice at the feet, snowflakes, and butterflies as she vanishes.
  function buffs(g,t,x,y,u,front) {
    if(!(u.veil>0)||!(u.hp>0))return;
    if(!front){g.globalAlpha=Math.min(1,u.veil*2)*.85;cell(g,'ice',0,x,y+1)}
    for(let n=0;n<5;n++) {
      const b=t*1.7+n*tau/5;
      if(Math.sin(b)>=0!==front)continue;
      g.globalAlpha=Math.min(1,u.veil*2);
      cell(g,'flake',n%2,x+Math.cos(b)*19,y-8-(n*7+t*9)%34+Math.sin(b)*5);
    }
    const since=skills[2].time-u.veil;
    if(since>=0&&since<.9)for(let n=0;n<7;n++) {
      const b=n*tau/7+since*3.4,r=8+since*44;
      if(Math.sin(b)>=0!==front)continue;
      g.globalAlpha=clamp((.9-since)*3,0,1);
      cell(g,'butterfly',Math.floor(t*16+n*3)%8,x+Math.cos(b)*r,y-22-since*(18+n%3*14)+Math.sin(b)*r*.45,n%2>0);
    }
  }
  addSect('frost',{
    // Rows S, SE, E, N and NE; NW, W and SW are mirrored. The fan is in her right hand in the drawn rows.
    hero:{size:[1716,445],cell:[78,69],foot:[39,62],run:[8,8,8,8,8],idle:8,go:8,strike:16,
      ways:[[2,1],[1,1],[0,1],[1,-1],[2,-1],[4,-1],[3,1],[4,1]],portrait:[0,345,100,445],height:45},
    fx:{size:[1024,656]},
    // The teal fan of the hero: white tips, a crane, navy ribs.
    gear:{name:['Quạt Băng','Ice fan'],icon(g) {
      const {poly,line,glow,box}=pen(g);
      glow(16,16,19,'#2a9a94');poly([16,29,1,15,3,8,9,9,11,3,16,6,21,3,23,9,29,8,31,15],'#0c1430');
      poly([16,26,3,15,5,10,10,11,12,5,16,8,20,5,22,11,27,10,29,15],'#40d6b6');
      poly([16,23,8,16,11,13,16,12,21,13,24,16],'#0a8288');
      for(const [x,y] of [[5,12],[10,8],[16,8],[22,8],[27,12]]){line(16,27,x,y+3,'#1a2a64');box(x-1,y-1,2,2,'#f4ffff')}
      poly([8,13,13,11,16,14,19,11,24,13,19,14,16,18,13,14],'#f4ffff');box(16,12,2,2,'#c83a3a');
      box(14,25,5,4,'#2e508c');box(15,29,2,3,'#8fa8ff');
    }},
    words:[
      (r,s)=>['Đợt băng bay tới, xuyên mọi kẻ địch và làm chậm '+part(s.slow)+' trong '+s.slowFor+' giây. Quỷ Vương không bị làm chậm.','A wave of ice flies ahead, piercing everyone and slowing them by '+part(s.slow)+' for '+s.slowFor+' seconds. The Oni King is not slowed.'],
      r=>{const v=gift.clouds(r);return ['Công +'+part(v.atk)+', chí mạng +'+v.crit+'%.','Attack +'+part(v.atk)+', critical chance +'+v.crit+'%.']},
      (r,s)=>['Ẩn thân '+s.time+' giây cùng đồng đội ở gần: địch không thấy, công +'+part(gift.veil(r))+'. Hạ được địch khi đang ẩn thêm '+s.extend+' giây, tối đa '+s.most+' giây.','Hide for '+s.time+' seconds with allies nearby: foes cannot see you, attack +'+part(gift.veil(r))+'. A kill while hidden adds '+s.extend+' second, up to '+s.most+'.'],
      (r,s)=>['Khi trúng đòn có '+part(gift.shatter(r))+' cơ hội bùng băng: '+part(s.shatter*(1+.05*(r-1)))+' công lên kẻ địch quanh người và đóng băng '+s.freeze+' giây. Nhiều nhất 1 lần mỗi '+s.rest+' giây. Quỷ Vương không bị đóng băng.','When wounded, a '+part(gift.shatter(r))+' chance to burst into ice: '+part(s.shatter*(1+.05*(r-1)))+' attack to everyone near, freezing them for '+s.freeze+' second. At most once every '+s.rest+' second. The Oni King is not frozen.']
    ],
    basic:.32,lasts:[.4,0,.8,0],after:{blow:1.3,shatter:.65},
    ground,draw,pieces,foe,buffs,
    // The hidden are seen through.
    alpha:u=>u.veil>0?.45:1
  });
})();
