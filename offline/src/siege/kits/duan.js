// Đoàn Thị in battle: its set and its two new skills. No DOM. Sword energy pierces whole ranks and
// stored shadows strike again; Lăng Ba Vi Bộ carries him out of harm's way, and Lục Kiếm Tề Phát
// looses six great swords in a fan. All numbers are drafts.
(() => {
  const {arcane,monsters,dist,dt}=VK;
  const {aim,pay,tell,start,grown}=VK.spells;
  const pct=v=>+(v*100).toFixed(1)+'%';

  // Lục Kiếm Tề Phát, shared with the picture. For `wind` seconds the six swords stand drawn up
  // around him with their points `lead` out; then they fly at `pace`, the middle pair first and each
  // pair outward `gap` later. Each points `turns` off the aim.
  const six={wind:.4,lead:110,pace:520,gap:.03};
  const DEG=Math.PI/180;
  // Fifty degrees in all, ten between neighbours. Toward a far foe the middle pair closes up, so
  // that it cannot pass on both sides of the one aimed at.
  six.turns=far=>{
    const mid=Math.min(5*DEG,Math.atan(arcane[30].lane*.8/Math.max(1,far)));
    return [-25*DEG,-15*DEG,-mid,mid,15*DEG,25*DEG];
  };
  // When sword `n` leaves, in seconds after the cast.
  six.leaves=n=>six.wind+six.gap*Math.floor(Math.abs(n-2.5));
  // How far the point of sword `n` is from where they were loosed, `age` seconds after the cast.
  six.head=(n,age)=>Math.min(arcane[30].reach,six.lead+six.pace*Math.max(0,age-six.leaves(n)));

  // The inner art is the two passives of the discipline.
  VK.battle.kits[7]=[{id:'six',name:['Lục Mạch','Six meridians'],
    line:['Đánh xa: kiếm khí xuyên cả hàng giặc, tích Sơ Ảnh để đánh bồi.',
      'Ranged: sword energy pierces whole ranks, and stored shadows strike again.'],
    main:[50,54,52,30],inner:[51,53],extra:29}];

  // Lăng Ba Vi Bộ: more dodge and quicker feet for a while. Both grow evenly from real rank 1 to 10.
  const dodge=r=>.24+.16*(r-1)/9,quick=r=>.12+.08*(r-1)/9;
  arcane[29]={name:['Lăng Ba Vi Bộ','Light steps over the waves'],school:7,max:10,cd:30,mp:45,reach:0,time:8,state:'sway',
    words:r=>['Khinh bộ '+arcane[29].time+' giây: né đòn thêm '+pct(dodge(r))+' và di chuyển nhanh hơn '+pct(quick(r))+'.',
      'Light steps for '+arcane[29].time+' seconds: '+pct(dodge(r))+' more dodge and '+pct(quick(r))+' more speed.'],
    cast(game,p,i,skill,rank) {
      pay(game,p,i,p.face===1?0:Math.PI,{follow:true});
      p.sway=skill.time;p.swayBy=dodge(rank);p.swayPace=quick(rank);
      return true;
    },
    step:()=>true
  };

  // `most` swords strike one foe: close by they overlap, and six would make a boss killer of it.
  arcane[30]={name:['Lục Kiếm Tề Phát','Six swords loosed at once'],school:7,max:10,cd:25,mp:80,reach:300,
    lane:16,power:3,most:3,
    words:r=>['Vận khí trong chớp mắt rồi phóng sáu thanh đại kiếm khí hình quạt, xuyên mọi kẻ địch trên đường. Mỗi kiếm đánh '+pct(grown(arcane[30].power,r))+' công, một kẻ địch trúng tối đa '+arcane[30].most+' kiếm.',
      'After a brief wind-up six great swords of energy fly out in a fan and pierce everything in their way. Each strikes for '+pct(grown(arcane[30].power,r))+' attack; one foe is struck by '+arcane[30].most+' swords at most.'],
    cast(game,p,i,skill,rank) {
      const {target,angle}=aim(game,p,i),turns=six.turns(target?dist(p,target):0);
      // `sect` and `k`: he thrusts two fingers, as for a skill of the discipline's list.
      pay(game,p,i,angle,{sect:'duke',k:-1,follow:true,turns});
      start(p,{i,angle,turns,target:target?.id,power:grown(skill.power,rank),struck:{}});
      return true;
    },
    step(game,p,a) {
      const {reach,lane,most}=arcane[a.i],{map}=game;
      a.age+=dt;
      if(!a.loose) {
        if(a.age<six.wind-.001)return false;
        if(map.peaceful(p.x,p.y))return true;
        // They are loosed from where the hero stands by then, at where the foe aimed at is by then.
        const t=game.enemies.find(m=>m.id===a.target&&m.hp>0);
        if(t&&map.visible(p,t)) {
          a.angle=Math.atan2(t.y-p.y,t.x-p.x);a.turns=six.turns(dist(p,t));
          p.face=Math.cos(a.angle)>=0?1:-1;
        }
        a.loose=true;a.x=p.x;a.y=p.y;
        tell(game,p,'loose',a.i,{angle:a.angle,turns:a.turns});
      }
      // From there on the hero may go where he likes: the swords hold their course.
      const swords=a.turns.map((turn,n)=>({c:Math.cos(a.angle+turn),s:Math.sin(a.angle+turn),
        // A sword still waiting for its turn strikes nobody.
        head:a.age>=six.leaves(n)-.001?six.head(n,a.age):-Infinity}));
      const struck=[];
      if(!map.peaceful(p.x,p.y))for(const m of game.enemies) {
        const x=m.x-a.x,y=m.y-a.y,b=monsters[m.kind].body||0,far=reach+lane+b+12;
        if(m.hp<=0||Math.abs(x)>far||Math.abs(y)>far)continue;
        // One bit for each sword that has struck this foe, and how many have.
        let hit=a.struck[m.id],seen,listed=false;
        for(let n=0;n<swords.length&&m.hp>0&&!(hit?.n>=most);n++) {
          const {c,s,head}=swords[n],ahead=x*c+y*s;
          // A little slack: the sum of the steps may fall a hair short.
          if(hit?.by&1<<n||ahead<-12-b||ahead>head+b+.5||Math.abs(y*c-x*s)>lane+b)continue;
          if(!(seen??=map.visible(a,m)))break;
          hit??=a.struck[m.id]={n:0,by:0};
          if(!listed){listed=true;struck.push({id:m.id,x:m.x,y:m.y,boss:!!monsters[m.kind].large})}
          hit.n++;hit.by|=1<<n;
          game.strike(p,m,a.power,a.i);
        }
      }
      if(struck.length)tell(game,p,'blow',a.i,{struck});
      return a.turns.every((_,n)=>six.head(n,a.age)>=reach-.5);
    }
  };
  VK.sixSwords=six;
})();
