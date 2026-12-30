// Thiếu Lâm in battle: its set and its three new skills. No DOM. He stands inside the crowd: Kim
// Chung Tráo takes part of every wound, Sư Tử Hống stuns those around him and rouses the soldiers,
// and Như Lai Thần Chưởng falls on a whole group and throws it apart. All numbers are drafts.
(() => {
  const {arcane,sects,gift,monsters,gap,dist,rankOf,dt}=VK;
  const {aim,pay,tell,start,grown}=VK.spells;
  const pct=v=>+(v*100).toFixed(1)+'%',secs=v=>+v.toFixed(1);
  // Even from the first real rank to the tenth.
  const even=(a,b)=>r=>a+(b-a)*(r-1)/9;

  VK.battle.kits[6]=[{id:'bell',name:['Kim Chung','Golden bell'],
    line:['Cận chiến: chuông vàng hộ thân, sư tử hống trấn giặc, chưởng Phật giáng xuống cả bầy.',
      'Melee: a golden bell shields him, a lion’s roar stuns the raiders and Buddha’s palm falls on whole groups.'],
    main:[40,90,42,92],inner:[41,43],extra:91}];

  // The price, and Phong Ma Côn Pháp: the discipline's own skills come back sooner by it, and so
  // do these three.
  function spend(game,p,i,angle,info) {
    pay(game,p,i,angle,info);
    p.cd[i]*=1-gift.madDemon(rankOf(p,43)).cdr;
  }
  const facing=p=>p.face===1?0:Math.PI;
  // `sect` and `k` give him a gesture of the discipline: `k` 3 is a passive, so that sects/monk.js
  // draws nothing of its own for it.
  const gesture={sect:sects[6].key,k:3};

  const guard=even(.24,.4);
  arcane[90]={name:['Kim Chung Tráo','Golden bell shield'],school:6,max:10,cd:30,mp:45,reach:0,time:10,state:'aegis',
    words:r=>['Chuông vàng hộ thể '+arcane[90].time+' giây: bớt '+pct(guard(r))+' sát thương phải chịu.',
      'A golden bell guards him for '+arcane[90].time+' seconds: '+pct(guard(r))+' fewer wounds.'],
    cast(game,p,i,skill,rank) {
      spend(game,p,i,facing(p),{...gesture,follow:true});
      p.aegis=skill.time;p.aegisBy=guard(rank);
      return true;
    },
    step:()=>true
  };

  const hold=even(.9,1.5),call=even(.09,.15);
  arcane[91]={name:['Sư Tử Hống','Lion’s roar'],school:6,max:10,cd:25,mp:40,reach:120,far:160,rouse:8,
    words:r=>['Gầm vang làm giặc quanh mình choáng '+secs(hold(r))+' giây. Lính ta ở gần đánh mạnh thêm '+pct(call(r))+' trong '+arcane[91].rouse+' giây. Trùm giặc không bị choáng.',
      'Stuns the raiders around him for '+secs(hold(r))+' seconds. Soldiers nearby strike '+pct(call(r))+' harder for '+arcane[91].rouse+' seconds. Bosses are not stunned.'],
    // Auto mode keeps it for a crowd, or for a foe that is more than a common raider.
    wanted(game,p) {
      const {reach}=arcane[91],{map}=game;
      if(map.peaceful(p.x,p.y))return false;
      let n=0;
      return game.enemies.some(m=>m.hp>0&&gap(p,m)<=reach&&map.visible(p,m)&&(++n>=3||!monsters[m.kind].crowd));
    },
    cast(game,p,i,skill,rank) {
      const {foes,angle}=aim(game,p,i),stun=hold(rank),share=call(rank),stunned=[],roused=[];
      for(const m of foes) {
        const before=m.stun;
        game.afflict(p,m,{stun},angle);
        // Only those it took hold of, for the picture.
        if(m.stun===stun&&before!==stun)stunned.push({x:m.x,y:m.y});
      }
      for(const a of game.siege?.defense?.allies||[])if(a.hp>0&&!(a.down>0)&&dist(p,a)<=skill.far) {
        a.rally=skill.rouse;a.rallyBy=share;
        roused.push({x:a.x,y:a.y});
      }
      // The rings stay where he roared (`cx`, `cy`), the lion goes with him.
      spend(game,p,i,angle,{...gesture,follow:true,cx:p.x,cy:p.y,radius:skill.reach,far:skill.far,stunned,roused});
      return true;
    },
    step:()=>true
  };

  arcane[92]={name:['Như Lai Thần Chưởng','Buddha’s divine palm'],school:6,max:10,cd:25,mp:80,reach:150,
    power:8,area:110,delay:.7,push:20,
    words:r=>['Một bàn tay Phật khổng lồ giáng xuống: mọi kẻ địch trong vùng rộng chịu '+pct(grown(arcane[92].power,r))+' công và bị đẩy bật ra.',
      'A giant palm of Buddha falls: everyone in a wide circle takes '+pct(grown(arcane[92].power,r))+' attack and is pushed outward.'],
    // Aimed as Vạn Kiếm Quy Tông is: at the chosen foe, else the nearest, else a little ahead. The
    // place is fixed now.
    cast(game,p,i,skill,rank) {
      const {target,angle}=aim(game,p,i);
      const x=target?target.x:p.x+Math.cos(angle)*90,y=target?target.y:p.y+Math.sin(angle)*90;
      spend(game,p,i,angle,{...gesture,tx:x,ty:y,radius:skill.area});
      start(p,{i,x,y,power:grown(skill.power,rank)});
      return true;
    },
    step(game,p,a) {
      const skill=arcane[a.i];
      a.age+=dt;
      if(a.age<skill.delay-.001)return false;
      // Nothing strikes while the hero is in the village.
      if(game.map.peaceful(p.x,p.y))return true;
      tell(game,p,'blow',a.i,{x:a.x,y:a.y,radius:skill.area});
      for(const m of game.enemies)if(m.hp>0&&gap(a,m)<=skill.area) {
        game.strike(p,m,a.power,a.i);
        if(m.hp>0)game.afflict(p,m,{push:skill.push},Math.atan2(m.y-a.y,m.x-a.x));
      }
      return true;
    }
  };
})();
